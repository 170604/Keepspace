-- Migration: 20261117000008_stage5_customer_bookings.sql
-- Description: Customer Booking System, atomic booking creation with customer notes,
--              host KYC verification enforcement, customer cancellation RPC,
--              listing availability check RPC, and RLS defense-in-depth protections.

-- 1. Add customer_notes to public.bookings if not already present
ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS customer_notes TEXT;

-- 2. Drop legacy overload of create_booking_atomic to allow new signature with notes
DROP FUNCTION IF EXISTS public.create_booking_atomic(UUID, DATE, DATE, NUMERIC, NUMERIC);
DROP FUNCTION IF EXISTS public.create_booking_atomic(UUID, DATE, DATE, NUMERIC, NUMERIC, TEXT);

-- 3. Production Atomic Booking Creation RPC
CREATE OR REPLACE FUNCTION public.create_booking_atomic(
  p_listing_id UUID,
  p_start_date DATE,
  p_end_date DATE,
  p_volume_cuft NUMERIC,
  p_area_sqft NUMERIC,
  p_customer_notes TEXT DEFAULT NULL
)
RETURNS TABLE (
  booking_id UUID,
  booking_ref TEXT,
  total_paise BIGINT,
  deposit_paise BIGINT,
  status TEXT,
  expires_at TIMESTAMPTZ
) AS $$
DECLARE
  v_renter_id UUID := auth.uid();
  v_listing_host_id UUID;
  v_host_kyc_status TEXT;
  v_total_capacity NUMERIC;
  v_total_area NUMERIC;
  v_already_booked NUMERIC;
  v_daily_rate BIGINT;
  v_monthly_rate BIGINT;
  v_deposit BIGINT;
  v_min_duration INT;
  v_commission_pct NUMERIC;
  v_gst_pct NUMERIC;
  v_expiry_mins INT;
  v_days INT;
  v_base_rental BIGINT;
  v_commission BIGINT;
  v_gst BIGINT;
  v_total BIGINT;
  v_host_payout BIGINT;
  v_ref TEXT;
  v_expires_at TIMESTAMPTZ;
  v_new_id UUID;
BEGIN
  -- A. Authentication requirement
  IF v_renter_id IS NULL THEN
    RAISE EXCEPTION 'UNAUTHENTICATED: Authentication required to create a booking reservation.' USING ERRCODE = 'P0001';
  END IF;

  -- B. Automatically expire stale pending bookings to immediately free unconfirmed capacity
  PERFORM public.expire_stale_bookings();

  -- C. Validate date inputs
  IF p_start_date < CURRENT_DATE THEN
    RAISE EXCEPTION 'START_DATE_IN_PAST: Booking start date cannot be in the past.' USING ERRCODE = 'P0017';
  END IF;

  IF p_end_date < p_start_date THEN
    RAISE EXCEPTION 'INVALID_DATE_RANGE: End date cannot be prior to start date.' USING ERRCODE = 'P0002';
  END IF;

  -- D. Validate capacity inputs
  IF p_volume_cuft <= 0 OR p_area_sqft <= 0 THEN
    RAISE EXCEPTION 'INVALID_CAPACITY: Volume and area must be greater than zero.' USING ERRCODE = 'P0011';
  END IF;

  -- E. Pessimistic Row Lock on Listing row (serializes concurrent transactions for this space)
  SELECT l.host_id, l.total_volume_cuft, l.total_area_sqft, hp.kyc_status
  INTO v_listing_host_id, v_total_capacity, v_total_area, v_host_kyc_status
  FROM public.listings l
  JOIN public.host_profiles hp ON hp.id = l.host_id
  WHERE l.id = p_listing_id AND l.status = 'published'
  FOR UPDATE OF l;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'LISTING_NOT_AVAILABLE: Listing is not published or does not exist.' USING ERRCODE = 'P0003';
  END IF;

  -- F. Enforce Host KYC verification
  IF v_host_kyc_status != 'verified' THEN
    RAISE EXCEPTION 'HOST_NOT_VERIFIED: Host KYC must be verified before listing can accept bookings.' USING ERRCODE = 'P0016';
  END IF;

  -- G. Check capacity limits
  IF p_volume_cuft > v_total_capacity OR p_area_sqft > v_total_area THEN
    RAISE EXCEPTION 'CAPACITY_EXCEEDED: Requested volume or area exceeds total listing space.' USING ERRCODE = 'P0012';
  END IF;

  -- H. Anti-Self-Booking: Host cannot rent own space
  IF EXISTS (
    SELECT 1 FROM public.host_profiles
    WHERE id = v_listing_host_id AND user_id = v_renter_id
  ) THEN
    RAISE EXCEPTION 'CANNOT_BOOK_OWN_LISTING: Hosts cannot book their own listings.' USING ERRCODE = 'P0004';
  END IF;

  -- I. Check for host calendar blackout blocks
  IF EXISTS (
    SELECT 1 FROM public.listing_availability_blocks
    WHERE listing_id = p_listing_id
      AND daterange(start_date, end_date, '[]') && daterange(p_start_date, p_end_date, '[]')
  ) THEN
    RAISE EXCEPTION 'DATES_BLOCKED_BY_HOST: One or more requested dates are unavailable.' USING ERRCODE = 'P0005';
  END IF;

  -- J. Calculate Booked Capacity with Expiration Check (Anti-DoS)
  SELECT COALESCE(SUM(volume_cuft), 0)
  INTO v_already_booked
  FROM public.bookings
  WHERE listing_id = p_listing_id
    AND daterange(start_date, end_date, '[]') && daterange(p_start_date, p_end_date, '[]')
    AND (
      status IN ('confirmed', 'active')
      OR (status IN ('pending_host', 'pending_payment') AND (expires_at IS NULL OR expires_at > NOW()))
    );

  IF (v_already_booked + p_volume_cuft) > v_total_capacity THEN
    RAISE EXCEPTION 'INSUFFICIENT_STORAGE_CAPACITY: The requested volume exceeds remaining capacity for these dates.' USING ERRCODE = 'P0006';
  END IF;

  -- K. Fetch Rates and Minimum Duration
  SELECT daily_rate_paise, monthly_rate_paise, security_deposit_paise, minimum_duration_days
  INTO v_daily_rate, v_monthly_rate, v_deposit, v_min_duration
  FROM public.listing_rates
  WHERE listing_id = p_listing_id;

  IF v_daily_rate IS NULL OR v_daily_rate <= 0 THEN
    RAISE EXCEPTION 'RATES_NOT_CONFIGURED: Valid pricing rates have not been configured for this listing.' USING ERRCODE = 'P0014';
  END IF;

  v_days := (p_end_date - p_start_date) + 1;

  IF v_days < COALESCE(v_min_duration, 1) THEN
    RAISE EXCEPTION 'MINIMUM_DURATION_NOT_MET: Minimum booking duration is % day(s).', v_min_duration USING ERRCODE = 'P0013';
  END IF;

  -- L. Dynamically Fetch Configurable Platform Fees and GST
  SELECT COALESCE(MAX(value_numeric), 10.00) INTO v_commission_pct
  FROM public.platform_settings WHERE key = 'platform_commission_percent';

  SELECT COALESCE(MAX(value_numeric), 18.00) INTO v_gst_pct
  FROM public.platform_settings WHERE key = 'gst_rate_percent';

  -- Pricing computation in integer minor units (paise)
  IF v_days >= 30 AND v_monthly_rate > 0 THEN
    v_base_rental := ((v_days::NUMERIC / 30.0) * v_monthly_rate)::BIGINT;
  ELSE
    v_base_rental := v_daily_rate * v_days;
  END IF;

  v_commission := ((v_base_rental::NUMERIC * v_commission_pct) / 100.0)::BIGINT;
  v_gst := ((v_commission::NUMERIC * v_gst_pct) / 100.0)::BIGINT;
  v_total := v_base_rental + v_deposit + v_gst;
  v_host_payout := v_base_rental - v_commission;

  -- Configurable pending_host expiration (default 120 minutes)
  SELECT COALESCE(MAX(value_numeric), 120.00)::INT INTO v_expiry_mins
  FROM public.platform_settings WHERE key = 'pending_host_expiry_minutes';

  v_expires_at := NOW() + (v_expiry_mins || ' minutes')::INTERVAL;
  v_ref := 'KS-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || UPPER(SUBSTRING(gen_random_uuid()::TEXT, 1, 6));

  -- M. Insert the booking record atomically
  INSERT INTO public.bookings (
    booking_reference,
    renter_id,
    listing_id,
    start_date,
    end_date,
    volume_cuft,
    area_sqft,
    status,
    total_amount_paise,
    base_rental_paise,
    security_deposit_paise,
    platform_commission_paise,
    gst_paise,
    host_payout_amount_paise,
    customer_notes,
    expires_at
  ) VALUES (
    v_ref,
    v_renter_id,
    p_listing_id,
    p_start_date,
    p_end_date,
    p_volume_cuft,
    p_area_sqft,
    'pending_host',
    v_total,
    v_base_rental,
    v_deposit,
    v_commission,
    v_gst,
    v_host_payout,
    TRIM(p_customer_notes),
    v_expires_at
  ) RETURNING id INTO v_new_id;

  -- N. Record audit event in booking_events
  INSERT INTO public.booking_events (
    booking_id,
    actor_id,
    event_type,
    notes,
    metadata
  ) VALUES (
    v_new_id,
    v_renter_id,
    'requested',
    COALESCE(NULLIF(TRIM(p_customer_notes), ''), 'Customer initiated booking request'),
    jsonb_build_object(
      'days', v_days,
      'volume_cuft', p_volume_cuft,
      'area_sqft', p_area_sqft,
      'total_paise', v_total,
      'deposit_paise', v_deposit,
      'expires_at', v_expires_at
    )
  );

  RETURN QUERY SELECT v_new_id, v_ref, v_total, v_deposit, 'pending_host'::TEXT, v_expires_at;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;


-- 4. Customer-Side Cancellation RPC
CREATE OR REPLACE FUNCTION public.cancel_booking_customer(
  p_booking_id UUID,
  p_cancellation_reason TEXT
)
RETURNS TABLE (
  booking_id UUID,
  new_status TEXT,
  cancelled_at TIMESTAMPTZ
) AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_booking RECORD;
  v_cancelled_at TIMESTAMPTZ := NOW();
  v_trimmed_reason TEXT := TRIM(p_cancellation_reason);
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'UNAUTHENTICATED: Authentication required to cancel a booking.' USING ERRCODE = 'P0001';
  END IF;

  IF LENGTH(v_trimmed_reason) < 5 THEN
    RAISE EXCEPTION 'INVALID_REASON: Cancellation reason must be at least 5 characters long.' USING ERRCODE = 'P0020';
  END IF;

  -- Lock booking row for cancellation
  SELECT id, renter_id, status, start_date, total_amount_paise, security_deposit_paise
  INTO v_booking
  FROM public.bookings
  WHERE id = p_booking_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'BOOKING_NOT_FOUND: The specified booking does not exist.' USING ERRCODE = 'P0021';
  END IF;

  -- Only the renter who created the booking (or admin) can cancel
  IF v_booking.renter_id != v_user_id AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'UNAUTHORIZED: You can only cancel your own bookings.' USING ERRCODE = 'P0022';
  END IF;

  -- Validate lifecycle eligibility for customer cancellation
  IF v_booking.status = 'cancelled' THEN
    RAISE EXCEPTION 'ALREADY_CANCELLED: This booking has already been cancelled.' USING ERRCODE = 'P0023';
  END IF;

  IF v_booking.status IN ('completed', 'rejected') THEN
    RAISE EXCEPTION 'CANNOT_CANCEL: Bookings in status "%" cannot be cancelled.', v_booking.status USING ERRCODE = 'P0024';
  END IF;

  IF v_booking.status = 'confirmed' AND v_booking.start_date <= CURRENT_DATE THEN
    RAISE EXCEPTION 'CANNOT_CANCEL_ACTIVE: Confirmed reservations that have already begun cannot be cancelled online. Please contact support.' USING ERRCODE = 'P0025';
  END IF;

  -- Update booking state atomically
  UPDATE public.bookings
  SET status = 'cancelled',
      cancellation_reason = v_trimmed_reason,
      cancelled_at = v_cancelled_at,
      cancelled_by = v_user_id,
      updated_at = v_cancelled_at
  WHERE id = p_booking_id;

  -- Record audit event
  INSERT INTO public.booking_events (
    booking_id,
    actor_id,
    event_type,
    notes,
    metadata
  ) VALUES (
    p_booking_id,
    v_user_id,
    'cancelled',
    'Customer cancelled booking: ' || v_trimmed_reason,
    jsonb_build_object(
      'previous_status', v_booking.status,
      'cancelled_at', v_cancelled_at,
      'reason', v_trimmed_reason
    )
  );

  -- Record cancellation entry for refund tracking
  INSERT INTO public.booking_cancellations (
    booking_id,
    cancelled_by,
    cancellation_reason,
    refund_percentage,
    refund_amount_paise,
    penalty_amount_paise,
    processed_at
  ) VALUES (
    p_booking_id,
    v_user_id,
    v_trimmed_reason,
    100, -- Full refund since payments are currently deferred
    v_booking.total_amount_paise,
    0,
    v_cancelled_at
  ) ON CONFLICT (booking_id) DO NOTHING;

  RETURN QUERY SELECT p_booking_id, 'cancelled'::TEXT, v_cancelled_at;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;


-- 5. Read-Only Listing Availability & Pricing Quote Check RPC
CREATE OR REPLACE FUNCTION public.check_listing_availability(
  p_listing_id UUID,
  p_start_date DATE,
  p_end_date DATE,
  p_volume_cuft NUMERIC DEFAULT 1,
  p_area_sqft NUMERIC DEFAULT 1
)
RETURNS TABLE (
  is_available BOOLEAN,
  reason TEXT,
  total_volume_cuft NUMERIC,
  available_volume_cuft NUMERIC,
  minimum_duration_days INT,
  daily_rate_paise BIGINT,
  monthly_rate_paise BIGINT,
  security_deposit_paise BIGINT,
  estimated_base_paise BIGINT,
  estimated_deposit_paise BIGINT,
  estimated_tax_paise BIGINT,
  estimated_total_paise BIGINT
) AS $$
DECLARE
  v_listing RECORD;
  v_rates RECORD;
  v_already_booked NUMERIC := 0;
  v_available_volume NUMERIC := 0;
  v_days INT;
  v_base BIGINT := 0;
  v_comm BIGINT := 0;
  v_tax BIGINT := 0;
  v_tot BIGINT := 0;
  v_comm_pct NUMERIC := 10.0;
  v_gst_pct NUMERIC := 18.0;
BEGIN
  -- Validate date bounds
  IF p_start_date < CURRENT_DATE THEN
    RETURN QUERY SELECT FALSE, 'Start date cannot be in the past.'::TEXT, 0::NUMERIC, 0::NUMERIC, 1, 0::BIGINT, 0::BIGINT, 0::BIGINT, 0::BIGINT, 0::BIGINT, 0::BIGINT, 0::BIGINT;
    RETURN;
  END IF;

  IF p_end_date < p_start_date THEN
    RETURN QUERY SELECT FALSE, 'End date cannot be prior to start date.'::TEXT, 0::NUMERIC, 0::NUMERIC, 1, 0::BIGINT, 0::BIGINT, 0::BIGINT, 0::BIGINT, 0::BIGINT, 0::BIGINT, 0::BIGINT;
    RETURN;
  END IF;

  -- Fetch listing and host KYC
  SELECT l.id, l.status, l.total_volume_cuft, l.total_area_sqft, hp.kyc_status
  INTO v_listing
  FROM public.listings l
  JOIN public.host_profiles hp ON hp.id = l.host_id
  WHERE l.id = p_listing_id;

  IF NOT FOUND OR v_listing.status != 'published' THEN
    RETURN QUERY SELECT FALSE, 'Listing is not currently published.'::TEXT, 0::NUMERIC, 0::NUMERIC, 1, 0::BIGINT, 0::BIGINT, 0::BIGINT, 0::BIGINT, 0::BIGINT, 0::BIGINT, 0::BIGINT;
    RETURN;
  END IF;

  IF v_listing.kyc_status != 'verified' THEN
    RETURN QUERY SELECT FALSE, 'Host verification is pending.'::TEXT, v_listing.total_volume_cuft, 0::NUMERIC, 1, 0::BIGINT, 0::BIGINT, 0::BIGINT, 0::BIGINT, 0::BIGINT, 0::BIGINT, 0::BIGINT;
    RETURN;
  END IF;

  -- Fetch rates
  SELECT daily_rate_paise, monthly_rate_paise, security_deposit_paise, minimum_duration_days
  INTO v_rates
  FROM public.listing_rates
  WHERE listing_id = p_listing_id;

  IF NOT FOUND OR v_rates.daily_rate_paise IS NULL OR v_rates.daily_rate_paise <= 0 THEN
    RETURN QUERY SELECT FALSE, 'Rates are not configured for this space.'::TEXT, v_listing.total_volume_cuft, 0::NUMERIC, 1, 0::BIGINT, 0::BIGINT, 0::BIGINT, 0::BIGINT, 0::BIGINT, 0::BIGINT, 0::BIGINT;
    RETURN;
  END IF;

  v_days := (p_end_date - p_start_date) + 1;
  IF v_days < COALESCE(v_rates.minimum_duration_days, 1) THEN
    RETURN QUERY SELECT FALSE, format('Minimum rental duration is %s day(s).', v_rates.minimum_duration_days)::TEXT,
      v_listing.total_volume_cuft, v_listing.total_volume_cuft, v_rates.minimum_duration_days,
      v_rates.daily_rate_paise, v_rates.monthly_rate_paise, v_rates.security_deposit_paise,
      0::BIGINT, 0::BIGINT, 0::BIGINT, 0::BIGINT;
    RETURN;
  END IF;

  -- Check blackout dates
  IF EXISTS (
    SELECT 1 FROM public.listing_availability_blocks
    WHERE listing_id = p_listing_id
      AND daterange(start_date, end_date, '[]') && daterange(p_start_date, p_end_date, '[]')
  ) THEN
    RETURN QUERY SELECT FALSE, 'Dates conflict with host calendar blackout.'::TEXT,
      v_listing.total_volume_cuft, 0::NUMERIC, v_rates.minimum_duration_days,
      v_rates.daily_rate_paise, v_rates.monthly_rate_paise, v_rates.security_deposit_paise,
      0::BIGINT, 0::BIGINT, 0::BIGINT, 0::BIGINT;
    RETURN;
  END IF;

  -- Calculate remaining capacity
  SELECT COALESCE(SUM(volume_cuft), 0)
  INTO v_already_booked
  FROM public.bookings
  WHERE listing_id = p_listing_id
    AND daterange(start_date, end_date, '[]') && daterange(p_start_date, p_end_date, '[]')
    AND (
      status IN ('confirmed', 'active')
      OR (status IN ('pending_host', 'pending_payment') AND (expires_at IS NULL OR expires_at > NOW()))
    );

  v_available_volume := GREATEST(0, v_listing.total_volume_cuft - v_already_booked);

  IF (v_already_booked + p_volume_cuft) > v_listing.total_volume_cuft THEN
    RETURN QUERY SELECT FALSE, 'Requested volume exceeds remaining capacity for these dates.'::TEXT,
      v_listing.total_volume_cuft, v_available_volume, v_rates.minimum_duration_days,
      v_rates.daily_rate_paise, v_rates.monthly_rate_paise, v_rates.security_deposit_paise,
      0::BIGINT, 0::BIGINT, 0::BIGINT, 0::BIGINT;
    RETURN;
  END IF;

  -- Calculate estimated pricing
  SELECT COALESCE(MAX(value_numeric), 10.00) INTO v_comm_pct
  FROM public.platform_settings WHERE key = 'platform_commission_percent';

  SELECT COALESCE(MAX(value_numeric), 18.00) INTO v_gst_pct
  FROM public.platform_settings WHERE key = 'gst_rate_percent';

  IF v_days >= 30 AND v_rates.monthly_rate_paise > 0 THEN
    v_base := ((v_days::NUMERIC / 30.0) * v_rates.monthly_rate_paise)::BIGINT;
  ELSE
    v_base := v_rates.daily_rate_paise * v_days;
  END IF;

  v_comm := ((v_base::NUMERIC * v_comm_pct) / 100.0)::BIGINT;
  v_tax := ((v_comm::NUMERIC * v_gst_pct) / 100.0)::BIGINT;
  v_tot := v_base + v_rates.security_deposit_paise + v_tax;

  RETURN QUERY SELECT
    TRUE,
    'Available for reservation'::TEXT,
    v_listing.total_volume_cuft,
    v_available_volume,
    v_rates.minimum_duration_days,
    v_rates.daily_rate_paise,
    v_rates.monthly_rate_paise,
    v_rates.security_deposit_paise,
    v_base,
    v_rates.security_deposit_paise,
    v_tax,
    v_tot;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, pg_temp;


-- 6. Trigger to Prevent Unauthorized Direct Renter Modifications on Bookings
CREATE OR REPLACE FUNCTION public.check_booking_renter_update_restriction()
RETURNS TRIGGER AS $$
BEGIN
  -- If the user updating is the renter and not an admin
  IF auth.uid() = OLD.renter_id AND NOT public.is_admin() THEN
    -- Prevent direct status tampering via REST API without RPC
    IF NEW.status != OLD.status AND NEW.status != 'cancelled' THEN
      RAISE EXCEPTION 'DIRECT_STATUS_CHANGE_DENIED: Renter cannot directly set status to "%". Use official cancellation RPC.', NEW.status
      USING ERRCODE = 'P0018';
    END IF;

    -- Prevent financial manipulation
    IF NEW.total_amount_paise != OLD.total_amount_paise OR
       NEW.base_rental_paise != OLD.base_rental_paise OR
       NEW.security_deposit_paise != OLD.security_deposit_paise OR
       NEW.platform_commission_paise != OLD.platform_commission_paise OR
       NEW.gst_paise != OLD.gst_paise OR
       NEW.host_payout_amount_paise != OLD.host_payout_amount_paise THEN
      RAISE EXCEPTION 'IMMUTABLE_FINANCIAL_FIELDS: Financial fields on bookings cannot be modified by renters.'
      USING ERRCODE = 'P0019';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public, pg_temp;

DROP TRIGGER IF EXISTS trigger_booking_renter_tamper_guard ON public.bookings;
CREATE TRIGGER trigger_booking_renter_tamper_guard
  BEFORE UPDATE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.check_booking_renter_update_restriction();


-- 7. Grant Permissions
REVOKE EXECUTE ON FUNCTION public.create_booking_atomic(UUID, DATE, DATE, NUMERIC, NUMERIC, TEXT) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.cancel_booking_customer(UUID, TEXT) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.check_listing_availability(UUID, DATE, DATE, NUMERIC, NUMERIC) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.create_booking_atomic(UUID, DATE, DATE, NUMERIC, NUMERIC, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_booking_customer(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.check_listing_availability(UUID, DATE, DATE, NUMERIC, NUMERIC) TO anon, authenticated;
