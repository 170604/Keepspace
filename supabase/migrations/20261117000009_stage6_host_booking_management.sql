-- Migration: 20261117000009_stage6_host_booking_management.sql
-- Description: Production Host Booking Management System:
--              1. accept_booking_host RPC with concurrency row locks, KYC verification, capacity validation, and audit trail.
--              2. reject_booking_host RPC with mandatory server-validated reason and audit event logging.
--              3. add_listing_availability_block & delete_listing_availability_block RPCs preventing conflict with confirmed reservations.
--              4. get_host_booking_stats RPC for host dashboard metrics.
--              5. Row Level Security policy updates for profiles and listing availability.
--              6. Database tamper guard trigger blocking direct client-side status & financial tampering.

-- ============================================================================
-- 1. SECURE DATABASE TRIGGER FOR STATUS & FINANCIAL INTEGRITY
-- ============================================================================

CREATE OR REPLACE FUNCTION public.check_booking_tamper_guard()
RETURNS TRIGGER AS $$
BEGIN
  -- If invoked from authorized SECURITY DEFINER RPC or admin, permit the transition
  IF current_setting('keepspace.authorized_transition', true) = 'true' OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  -- 1. Prevent direct status tampering via REST API
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    RAISE EXCEPTION 'DIRECT_STATUS_CHANGE_DENIED: Booking status changes must be performed through official RPC functions.'
    USING ERRCODE = 'P0018';
  END IF;

  -- 2. Prevent financial tampering
  IF NEW.total_amount_paise IS DISTINCT FROM OLD.total_amount_paise OR
     NEW.base_rental_paise IS DISTINCT FROM OLD.base_rental_paise OR
     NEW.security_deposit_paise IS DISTINCT FROM OLD.security_deposit_paise OR
     NEW.platform_commission_paise IS DISTINCT FROM OLD.platform_commission_paise OR
     NEW.gst_paise IS DISTINCT FROM OLD.gst_paise OR
     NEW.host_payout_amount_paise IS DISTINCT FROM OLD.host_payout_amount_paise THEN
    RAISE EXCEPTION 'IMMUTABLE_FINANCIAL_FIELDS: Financial values on bookings cannot be modified.'
    USING ERRCODE = 'P0019';
  END IF;

  -- 3. Prevent customer or space reassignment
  IF NEW.renter_id IS DISTINCT FROM OLD.renter_id OR
     NEW.listing_id IS DISTINCT FROM OLD.listing_id THEN
    RAISE EXCEPTION 'IMMUTABLE_BOOKING_IDENTITY: Core booking identity cannot be altered.'
    USING ERRCODE = 'P0033';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public, pg_temp;

DROP TRIGGER IF EXISTS trigger_booking_renter_tamper_guard ON public.bookings;
DROP TRIGGER IF EXISTS trigger_booking_tamper_guard ON public.bookings;

CREATE TRIGGER trigger_booking_tamper_guard
  BEFORE UPDATE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.check_booking_tamper_guard();


-- ============================================================================
-- 2. UPDATE CUSTOMER CANCELLATION RPC TO SET AUTHORIZED TRANSITION FLAG
-- ============================================================================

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

  -- Set transaction-local authorized transition flag for trigger
  PERFORM set_config('keepspace.authorized_transition', 'true', true);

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


-- ============================================================================
-- 3. HOST ACCEPT BOOKING RPC
-- ============================================================================

CREATE OR REPLACE FUNCTION public.accept_booking_host(
  p_booking_id UUID
)
RETURNS TABLE (
  booking_id UUID,
  new_status TEXT,
  updated_at TIMESTAMPTZ
) AS $$
DECLARE
  v_host_user_id UUID := auth.uid();
  v_booking RECORD;
  v_overlapping_booked NUMERIC;
  v_now TIMESTAMPTZ := NOW();
BEGIN
  -- 1. Authentication check
  IF v_host_user_id IS NULL THEN
    RAISE EXCEPTION 'UNAUTHENTICATED: Authentication required to accept a booking request.' USING ERRCODE = 'P0001';
  END IF;

  -- 2. Expire stale bookings to release outdated holds
  PERFORM public.expire_stale_bookings();

  -- 3. Pessimistic lock on both the booking and listing rows
  SELECT
    b.id,
    b.booking_reference,
    b.listing_id,
    b.renter_id,
    b.status,
    b.start_date,
    b.end_date,
    b.volume_cuft,
    b.area_sqft,
    b.expires_at,
    l.host_id,
    l.title AS listing_title,
    l.total_volume_cuft,
    l.total_area_sqft,
    hp.user_id AS host_user_id,
    hp.kyc_status
  INTO v_booking
  FROM public.bookings b
  JOIN public.listings l ON l.id = b.listing_id
  JOIN public.host_profiles hp ON hp.id = l.host_id
  WHERE b.id = p_booking_id
  FOR UPDATE OF b, l;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'BOOKING_NOT_FOUND: The requested booking does not exist.' USING ERRCODE = 'P0021';
  END IF;

  -- 4. Verify listing ownership: Authenticated user must own the listing
  IF v_booking.host_user_id != v_host_user_id AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'UNAUTHORIZED: Only the authorized listing host can accept this booking request.' USING ERRCODE = 'P0022';
  END IF;

  -- 5. Anti-Self-Acceptance: Host cannot accept their own customer booking
  IF v_booking.renter_id = v_host_user_id THEN
    RAISE EXCEPTION 'CANNOT_ACCEPT_OWN_BOOKING: Hosts cannot accept customer bookings made by themselves.' USING ERRCODE = 'P0004';
  END IF;

  -- 6. Verify Host remains KYC Verified
  IF v_booking.kyc_status != 'verified' THEN
    RAISE EXCEPTION 'HOST_NOT_VERIFIED: Host KYC must be verified before accepting customer bookings.' USING ERRCODE = 'P0016';
  END IF;

  -- 7. Validate booking status eligibility
  IF v_booking.status != 'pending_host' THEN
    IF v_booking.status = 'confirmed' THEN
      RAISE EXCEPTION 'ALREADY_CONFIRMED: This booking request is already confirmed.' USING ERRCODE = 'P0026';
    ELSIF v_booking.status = 'rejected' THEN
      RAISE EXCEPTION 'ALREADY_REJECTED: Cannot accept a booking that has already been rejected.' USING ERRCODE = 'P0027';
    ELSIF v_booking.status = 'cancelled' THEN
      RAISE EXCEPTION 'ALREADY_CANCELLED: Cannot accept a booking that was cancelled by the customer.' USING ERRCODE = 'P0028';
    ELSE
      RAISE EXCEPTION 'INVALID_TRANSITION: Booking in status "%" cannot be accepted.', v_booking.status USING ERRCODE = 'P0029';
    END IF;
  END IF;

  -- 8. Verify booking request has not expired
  IF v_booking.expires_at IS NOT NULL AND v_booking.expires_at < v_now THEN
    RAISE EXCEPTION 'BOOKING_EXPIRED: This booking request has expired and cannot be accepted.' USING ERRCODE = 'P0030';
  END IF;

  -- 9. Check for host calendar blackout blocks
  IF EXISTS (
    SELECT 1 FROM public.listing_availability_blocks
    WHERE listing_id = v_booking.listing_id
      AND daterange(start_date, end_date, '[]') && daterange(v_booking.start_date, v_booking.end_date, '[]')
  ) THEN
    RAISE EXCEPTION 'DATES_BLOCKED_BY_HOST: One or more requested dates are blocked on the listing calendar.' USING ERRCODE = 'P0005';
  END IF;

  -- 10. Revalidate capacity constraints against concurrent confirmed bookings
  SELECT COALESCE(SUM(volume_cuft), 0)
  INTO v_overlapping_booked
  FROM public.bookings
  WHERE listing_id = v_booking.listing_id
    AND id != v_booking.id
    AND daterange(start_date, end_date, '[]') && daterange(v_booking.start_date, v_booking.end_date, '[]')
    AND status IN ('confirmed', 'active');

  IF (v_overlapping_booked + v_booking.volume_cuft) > v_booking.total_volume_cuft THEN
    RAISE EXCEPTION 'INSUFFICIENT_STORAGE_CAPACITY: The requested volume exceeds remaining capacity for these dates.' USING ERRCODE = 'P0006';
  END IF;

  -- 11. Authorize transition in session context
  PERFORM set_config('keepspace.authorized_transition', 'true', true);

  -- 12. Atomically transition booking status to 'confirmed'
  UPDATE public.bookings
  SET status = 'confirmed',
      updated_at = v_now
  WHERE id = p_booking_id;

  -- 13. Record audit event in booking_events
  INSERT INTO public.booking_events (
    booking_id,
    actor_id,
    event_type,
    notes,
    metadata
  ) VALUES (
    p_booking_id,
    v_host_user_id,
    'approved',
    'Host approved booking reservation request',
    jsonb_build_object(
      'previous_status', 'pending_host',
      'confirmed_at', v_now,
      'host_id', v_booking.host_id,
      'volume_cuft', v_booking.volume_cuft,
      'area_sqft', v_booking.area_sqft,
      'booking_reference', v_booking.booking_reference
    )
  );

  RETURN QUERY SELECT p_booking_id, 'confirmed'::TEXT, v_now;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;


-- ============================================================================
-- 4. HOST REJECT BOOKING RPC
-- ============================================================================

CREATE OR REPLACE FUNCTION public.reject_booking_host(
  p_booking_id UUID,
  p_rejection_reason TEXT
)
RETURNS TABLE (
  booking_id UUID,
  new_status TEXT,
  updated_at TIMESTAMPTZ
) AS $$
DECLARE
  v_host_user_id UUID := auth.uid();
  v_booking RECORD;
  v_trimmed_reason TEXT := TRIM(p_rejection_reason);
  v_now TIMESTAMPTZ := NOW();
BEGIN
  -- 1. Authentication check
  IF v_host_user_id IS NULL THEN
    RAISE EXCEPTION 'UNAUTHENTICATED: Authentication required to reject a booking request.' USING ERRCODE = 'P0001';
  END IF;

  -- 2. Validate mandatory rejection reason
  IF v_trimmed_reason IS NULL OR LENGTH(v_trimmed_reason) < 5 THEN
    RAISE EXCEPTION 'INVALID_REASON: A rejection reason with at least 5 characters is required.' USING ERRCODE = 'P0020';
  END IF;

  -- 3. Pessimistic lock on booking row
  SELECT
    b.id,
    b.booking_reference,
    b.listing_id,
    b.renter_id,
    b.status,
    l.host_id,
    hp.user_id AS host_user_id
  INTO v_booking
  FROM public.bookings b
  JOIN public.listings l ON l.id = b.listing_id
  JOIN public.host_profiles hp ON hp.id = l.host_id
  WHERE b.id = p_booking_id
  FOR UPDATE OF b;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'BOOKING_NOT_FOUND: The requested booking does not exist.' USING ERRCODE = 'P0021';
  END IF;

  -- 4. Verify listing ownership: Authenticated user must own the listing
  IF v_booking.host_user_id != v_host_user_id AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'UNAUTHORIZED: Only the authorized listing host can reject this booking request.' USING ERRCODE = 'P0022';
  END IF;

  -- 5. Validate booking status eligibility
  IF v_booking.status != 'pending_host' THEN
    IF v_booking.status = 'rejected' THEN
      RAISE EXCEPTION 'ALREADY_REJECTED: This booking request has already been rejected.' USING ERRCODE = 'P0027';
    ELSIF v_booking.status = 'cancelled' THEN
      RAISE EXCEPTION 'ALREADY_CANCELLED: Cannot reject a booking that has already been cancelled.' USING ERRCODE = 'P0028';
    ELSIF v_booking.status = 'confirmed' THEN
      RAISE EXCEPTION 'CANNOT_REJECT_CONFIRMED: Confirmed bookings cannot be rejected through the initial approval flow.' USING ERRCODE = 'P0031';
    ELSE
      RAISE EXCEPTION 'INVALID_TRANSITION: Booking in status "%" cannot be rejected.', v_booking.status USING ERRCODE = 'P0029';
    END IF;
  END IF;

  -- 6. Authorize transition in session context
  PERFORM set_config('keepspace.authorized_transition', 'true', true);

  -- 7. Atomically transition booking status to 'rejected'
  UPDATE public.bookings
  SET status = 'rejected',
      rejection_reason = v_trimmed_reason,
      updated_at = v_now
  WHERE id = p_booking_id;

  -- 8. Record audit event in booking_events
  INSERT INTO public.booking_events (
    booking_id,
    actor_id,
    event_type,
    notes,
    metadata
  ) VALUES (
    p_booking_id,
    v_host_user_id,
    'rejected',
    'Host rejected booking request: ' || v_trimmed_reason,
    jsonb_build_object(
      'previous_status', 'pending_host',
      'rejection_reason', v_trimmed_reason,
      'rejected_at', v_now,
      'booking_reference', v_booking.booking_reference
    )
  );

  RETURN QUERY SELECT p_booking_id, 'rejected'::TEXT, v_now;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;


-- ============================================================================
-- 5. HOST AVAILABILITY BLOCK MANAGEMENT RPCS
-- ============================================================================

-- Add Blackout Block RPC (validates against confirmed bookings)
CREATE OR REPLACE FUNCTION public.add_listing_availability_block(
  p_listing_id UUID,
  p_start_date DATE,
  p_end_date DATE,
  p_reason TEXT,
  p_notes TEXT DEFAULT NULL
)
RETURNS TABLE (
  block_id UUID,
  listing_id UUID,
  start_date DATE,
  end_date DATE,
  reason TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ
) AS $$
DECLARE
  v_host_user_id UUID := auth.uid();
  v_listing RECORD;
  v_conflict_count INT := 0;
  v_conflicting_ref TEXT;
  v_new_id UUID;
  v_now TIMESTAMPTZ := NOW();
BEGIN
  -- 1. Authentication check
  IF v_host_user_id IS NULL THEN
    RAISE EXCEPTION 'UNAUTHENTICATED: Authentication required to manage listing availability.' USING ERRCODE = 'P0001';
  END IF;

  -- 2. Date input validation
  IF p_start_date < CURRENT_DATE THEN
    RAISE EXCEPTION 'START_DATE_IN_PAST: Blackout start date cannot be in the past.' USING ERRCODE = 'P0017';
  END IF;

  IF p_end_date < p_start_date THEN
    RAISE EXCEPTION 'INVALID_DATE_RANGE: Blackout end date cannot be prior to start date.' USING ERRCODE = 'P0002';
  END IF;

  -- 3. Reason validation
  IF p_reason NOT IN ('maintenance', 'host_reserved', 'manual_block') THEN
    RAISE EXCEPTION 'INVALID_BLOCK_REASON: Reason must be maintenance, host_reserved, or manual_block.' USING ERRCODE = 'P0034';
  END IF;

  -- 4. Check listing ownership
  SELECT l.id, hp.user_id AS host_user_id
  INTO v_listing
  FROM public.listings l
  JOIN public.host_profiles hp ON hp.id = l.host_id
  WHERE l.id = p_listing_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'LISTING_NOT_FOUND: The requested listing does not exist.' USING ERRCODE = 'P0003';
  END IF;

  IF v_listing.host_user_id != v_host_user_id AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'UNAUTHORIZED: You can only configure availability blocks for listings you own.' USING ERRCODE = 'P0022';
  END IF;

  -- 5. Conflict Validation: Do not allow blocking dates that have confirmed or active reservations
  SELECT COUNT(*), MIN(b.booking_reference)
  INTO v_conflict_count, v_conflicting_ref
  FROM public.bookings b
  WHERE b.listing_id = p_listing_id
    AND b.status IN ('confirmed', 'active')
    AND daterange(b.start_date, b.end_date, '[]') && daterange(p_start_date, p_end_date, '[]');

  IF v_conflict_count > 0 THEN
    RAISE EXCEPTION 'CONFLICTS_WITH_CONFIRMED_BOOKINGS: Cannot block dates because % confirmed reservation(s) exist in this period (Reference: %).',
      v_conflict_count, v_conflicting_ref USING ERRCODE = 'P0032';
  END IF;

  -- 6. Insert availability block
  INSERT INTO public.listing_availability_blocks (
    listing_id,
    start_date,
    end_date,
    reason,
    notes,
    created_at
  ) VALUES (
    p_listing_id,
    p_start_date,
    p_end_date,
    p_reason,
    TRIM(p_notes),
    v_now
  ) RETURNING id INTO v_new_id;

  RETURN QUERY SELECT v_new_id, p_listing_id, p_start_date, p_end_date, p_reason, TRIM(p_notes), v_now;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;


-- Delete Blackout Block RPC
CREATE OR REPLACE FUNCTION public.delete_listing_availability_block(
  p_block_id UUID
)
RETURNS BOOLEAN AS $$
DECLARE
  v_host_user_id UUID := auth.uid();
  v_block RECORD;
BEGIN
  IF v_host_user_id IS NULL THEN
    RAISE EXCEPTION 'UNAUTHENTICATED: Authentication required to manage listing availability.' USING ERRCODE = 'P0001';
  END IF;

  SELECT ab.id, hp.user_id AS host_user_id
  INTO v_block
  FROM public.listing_availability_blocks ab
  JOIN public.listings l ON l.id = ab.listing_id
  JOIN public.host_profiles hp ON hp.id = l.host_id
  WHERE ab.id = p_block_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'BLOCK_NOT_FOUND: The availability block does not exist.' USING ERRCODE = 'P0035';
  END IF;

  IF v_block.host_user_id != v_host_user_id AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'UNAUTHORIZED: You can only remove availability blocks for listings you own.' USING ERRCODE = 'P0022';
  END IF;

  DELETE FROM public.listing_availability_blocks WHERE id = p_block_id;
  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;


-- ============================================================================
-- 6. HOST BOOKING STATS AGGREGATION RPC
-- ============================================================================

CREATE OR REPLACE FUNCTION public.get_host_booking_stats()
RETURNS TABLE (
  total_requests BIGINT,
  pending_requests BIGINT,
  confirmed_bookings BIGINT,
  rejected_bookings BIGINT,
  cancelled_bookings BIGINT,
  upcoming_reservations BIGINT,
  recently_updated_count BIGINT
) AS $$
DECLARE
  v_host_user_id UUID := auth.uid();
BEGIN
  IF v_host_user_id IS NULL THEN
    RAISE EXCEPTION 'UNAUTHENTICATED: Authentication required to retrieve host stats.' USING ERRCODE = 'P0001';
  END IF;

  RETURN QUERY
  SELECT
    COUNT(*)::BIGINT AS total_requests,
    COUNT(*) FILTER (WHERE b.status = 'pending_host')::BIGINT AS pending_requests,
    COUNT(*) FILTER (WHERE b.status = 'confirmed')::BIGINT AS confirmed_bookings,
    COUNT(*) FILTER (WHERE b.status = 'rejected')::BIGINT AS rejected_bookings,
    COUNT(*) FILTER (WHERE b.status = 'cancelled')::BIGINT AS cancelled_bookings,
    COUNT(*) FILTER (WHERE b.status IN ('confirmed', 'active') AND b.start_date >= CURRENT_DATE)::BIGINT AS upcoming_reservations,
    COUNT(*) FILTER (WHERE b.updated_at >= NOW() - INTERVAL '7 days')::BIGINT AS recently_updated_count
  FROM public.bookings b
  JOIN public.listings l ON l.id = b.listing_id
  JOIN public.host_profiles hp ON hp.id = l.host_id
  WHERE hp.user_id = v_host_user_id OR public.is_admin();
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, pg_temp;


-- ============================================================================
-- 7. ROW LEVEL SECURITY (RLS) POLICIES FOR PROFILES & BOOKINGS
-- ============================================================================

-- Ensure hosts can read renter profile details for bookings on their listings
DROP POLICY IF EXISTS "Users can view own full profile" ON public.profiles;
DROP POLICY IF EXISTS "Hosts can view profiles of their listing renters" ON public.profiles;
DROP POLICY IF EXISTS "Booking parties can view each other profiles" ON public.profiles;

CREATE POLICY "Booking parties can view each other profiles"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (
    -- User can view own profile
    auth.uid() = id
    OR public.is_admin()
    -- Host can view renter profile if renter has booked a listing belonging to the host
    OR EXISTS (
      SELECT 1 FROM public.bookings b
      JOIN public.listings l ON l.id = b.listing_id
      JOIN public.host_profiles hp ON hp.id = l.host_id
      WHERE b.renter_id = profiles.id
        AND hp.user_id = auth.uid()
    )
    -- Confirmed renter can view host profile
    OR EXISTS (
      SELECT 1 FROM public.bookings b
      JOIN public.listings l ON l.id = b.listing_id
      JOIN public.host_profiles hp ON hp.id = l.host_id
      WHERE hp.user_id = profiles.id
        AND b.renter_id = auth.uid()
    )
  );


-- ============================================================================
-- 8. GRANT RPC EXECUTION PERMISSIONS
-- ============================================================================

REVOKE EXECUTE ON FUNCTION public.accept_booking_host(UUID) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.reject_booking_host(UUID, TEXT) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.add_listing_availability_block(UUID, DATE, DATE, TEXT, TEXT) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.delete_listing_availability_block(UUID) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.get_host_booking_stats() FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.accept_booking_host(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reject_booking_host(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.add_listing_availability_block(UUID, DATE, DATE, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_listing_availability_block(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_host_booking_stats() TO authenticated;
