-- Migration: 20261115000006_stage1_security_hardening.sql
-- Description: Comprehensive Security Hardening and Database Fixes for Stage 1 Audit
-- Addresses all 15 audit vectors: PII protection, search_path safety, privilege escalation prevention,
-- coordinate privacy, immutable ledger enforcement, pending capacity expiration, and RPC grants.
-- Target: PostgreSQL 15+ / Supabase

-- ============================================================================
-- 1. SECURITY DEFINER SEARCH_PATH HARDENING (CVE / CWE-426 MITIGATION)
-- Fixes search_path hijacking across all security definer functions
-- ============================================================================

CREATE OR REPLACE FUNCTION public.has_role(p_user_id UUID, p_role TEXT)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = p_user_id AND role = p_role
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public, pg_temp;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN public.has_role(auth.uid(), 'admin');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public, pg_temp;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, avatar_url, phone_number)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(COALESCE(NEW.email, 'User'), '@', 1)),
    NEW.raw_user_meta_data->>'avatar_url',
    NEW.phone
  );

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'customer')
  ON CONFLICT DO NOTHING;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

CREATE OR REPLACE FUNCTION public.recalculate_host_rating()
RETURNS TRIGGER AS $$
DECLARE
  v_host_id UUID;
  v_avg NUMERIC(3,2);
  v_count INT;
BEGIN
  SELECT host_id INTO v_host_id FROM public.listings WHERE id = NEW.listing_id;
  
  IF v_host_id IS NOT NULL THEN
    SELECT COALESCE(ROUND(AVG(r.rating)::NUMERIC, 2), 0.00), COUNT(r.id)
    INTO v_avg, v_count
    FROM public.reviews r
    JOIN public.listings l ON l.id = r.listing_id
    WHERE l.host_id = v_host_id AND r.is_public = true;
    
    UPDATE public.host_profiles
    SET rating_average = v_avg, total_reviews = v_count, updated_at = NOW()
    WHERE id = v_host_id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;


-- ============================================================================
-- 2. PUBLIC PROFILE DATA EXPOSURE FIX (PII LEAK MITIGATION)
-- Restricts profiles table so email and phone_number are not scrapeable.
-- Provides public_profiles view for marketplace cards.
-- ============================================================================

-- Drop overly permissive public select policies
DROP POLICY IF EXISTS "Public profiles are viewable by authenticated users" ON public.profiles;
DROP POLICY IF EXISTS "Public profiles are viewable by anon" ON public.profiles;

-- Users can only view their own private profile or admin can view all
CREATE POLICY "Users can view own full profile"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id OR public.is_admin());

-- Create sanitized public view that excludes email and phone_number
CREATE OR REPLACE VIEW public.public_profiles WITH (security_invoker = false) AS
SELECT
  id,
  full_name,
  avatar_url,
  bio,
  is_verified,
  created_at
FROM public.profiles;

GRANT SELECT ON public.public_profiles TO authenticated, anon;


-- ============================================================================
-- 3. ADMINISTRATOR PRIVILEGE ESCALATION PREVENTION
-- Prevents hosts from self-verifying KYC or modifying ratings/reviews directly.
-- Prevents hosts from marking listings as published or featured without approval.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.check_host_profile_update()
RETURNS TRIGGER AS $$
BEGIN
  IF NOT public.is_admin() THEN
    -- Host cannot self-verify or change KYC status directly
    IF NEW.kyc_status IS DISTINCT FROM OLD.kyc_status THEN
      RAISE EXCEPTION 'UNAUTHORIZED: Only administrators can modify host kyc_status.' USING ERRCODE = 'P0008';
    END IF;
    IF NEW.verified_at IS DISTINCT FROM OLD.verified_at THEN
      RAISE EXCEPTION 'UNAUTHORIZED: Only administrators can modify verified_at timestamp.' USING ERRCODE = 'P0008';
    END IF;
    -- Host cannot forge automated ratings or review counts
    IF NEW.rating_average IS DISTINCT FROM OLD.rating_average OR NEW.total_reviews IS DISTINCT FROM OLD.total_reviews THEN
      RAISE EXCEPTION 'UNAUTHORIZED: Rating and review counts are calculated automatically by the platform.' USING ERRCODE = 'P0008';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

DROP TRIGGER IF EXISTS trigger_check_host_profile_update ON public.host_profiles;
CREATE TRIGGER trigger_check_host_profile_update
  BEFORE UPDATE ON public.host_profiles
  FOR EACH ROW EXECUTE FUNCTION public.check_host_profile_update();

-- Restrict listing status and featured flags
CREATE OR REPLACE FUNCTION public.check_listing_update()
RETURNS TRIGGER AS $$
BEGIN
  IF NOT public.is_admin() THEN
    -- Host cannot set is_featured
    IF NEW.is_featured IS DISTINCT FROM OLD.is_featured THEN
      RAISE EXCEPTION 'UNAUTHORIZED: Only administrators can feature listings.' USING ERRCODE = 'P0009';
    END IF;
    -- Host cannot directly publish without verified KYC
    IF NEW.status = 'published' AND OLD.status != 'published' THEN
      IF NOT EXISTS (
        SELECT 1 FROM public.host_profiles
        WHERE id = NEW.host_id AND kyc_status = 'verified'
      ) THEN
        RAISE EXCEPTION 'UNVERIFIED_HOST: Host KYC must be verified by administrators before publishing.' USING ERRCODE = 'P0010';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

DROP TRIGGER IF EXISTS trigger_check_listing_update ON public.listings;
CREATE TRIGGER trigger_check_listing_update
  BEFORE UPDATE ON public.listings
  FOR EACH ROW EXECUTE FUNCTION public.check_listing_update();


-- ============================================================================
-- 4. RESIDENTIAL COORDINATE PRIVACY & ANTI-TRILATERATION
-- Protects exact street address and coordinates of residential hosts.
-- Distance rounded to nearest 100 meters to prevent exact triangulation.
-- ============================================================================

-- Drop overly permissive table select policy
DROP POLICY IF EXISTS "Published listings are viewable by all" ON public.listings;

-- Exact listing rows viewable ONLY by listing host, admin, or renter with confirmed booking
CREATE POLICY "Listings viewable by host, admin, or confirmed renter"
  ON public.listings FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.host_profiles hp
      WHERE hp.id = listings.host_id AND hp.user_id = auth.uid()
    )
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.bookings b
      WHERE b.listing_id = listings.id
        AND b.renter_id = auth.uid()
        AND b.status IN ('confirmed', 'active')
    )
  );

-- Create public listings view with obfuscated location for catalog browsing
CREATE OR REPLACE VIEW public.public_listings WITH (security_invoker = false) AS
SELECT
  l.id,
  l.host_id,
  l.category_id,
  l.title,
  l.description,
  l.storage_type,
  -- Obfuscate exact street lines in public view
  l.city,
  l.state,
  l.postal_code,
  l.country,
  ROUND(ST_Y(l.location::geometry)::NUMERIC, 2)::DOUBLE PRECISION AS approx_latitude,
  ROUND(ST_X(l.location::geometry)::NUMERIC, 2)::DOUBLE PRECISION AS approx_longitude,
  l.total_volume_cuft,
  l.total_area_sqft,
  l.ceiling_height_ft,
  l.access_type,
  l.security_features,
  l.amenities,
  l.status,
  l.is_featured,
  l.created_at
FROM public.listings l
WHERE l.status = 'published';

GRANT SELECT ON public.public_listings TO authenticated, anon;

-- Update search_listings_nearby with anti-trilateration jitter (nearest 100m)
CREATE OR REPLACE FUNCTION public.search_listings_nearby(
  p_latitude DOUBLE PRECISION,
  p_longitude DOUBLE PRECISION,
  p_radius_meters INT DEFAULT 20000,
  p_category_slug TEXT DEFAULT NULL,
  p_storage_type TEXT DEFAULT NULL,
  p_min_price_paise BIGINT DEFAULT NULL,
  p_max_price_paise BIGINT DEFAULT NULL,
  p_min_volume_cuft NUMERIC DEFAULT NULL,
  p_limit INT DEFAULT 20,
  p_offset INT DEFAULT 0
)
RETURNS TABLE (
  id UUID,
  title TEXT,
  description TEXT,
  storage_type TEXT,
  category_name TEXT,
  category_slug TEXT,
  city TEXT,
  state TEXT,
  postal_code TEXT,
  approx_latitude DOUBLE PRECISION,
  approx_longitude DOUBLE PRECISION,
  distance_meters INT,
  total_volume_cuft NUMERIC,
  total_area_sqft NUMERIC,
  access_type TEXT,
  security_features TEXT[],
  cover_image_url TEXT,
  monthly_rate_paise BIGINT,
  daily_rate_paise BIGINT,
  security_deposit_paise BIGINT,
  host_rating NUMERIC,
  host_type TEXT,
  created_at TIMESTAMPTZ
) AS $$
DECLARE
  v_user_geo GEOGRAPHY := ST_SetSRID(ST_MakePoint(p_longitude, p_latitude), 4326)::geography;
BEGIN
  RETURN QUERY
  SELECT
    l.id,
    l.title,
    l.description,
    l.storage_type,
    c.name AS category_name,
    c.slug AS category_slug,
    l.city,
    l.state,
    l.postal_code,
    -- Obfuscate coordinates to ~1km grid
    ROUND(ST_Y(l.location::geometry)::NUMERIC, 2)::DOUBLE PRECISION AS approx_latitude,
    ROUND(ST_X(l.location::geometry)::NUMERIC, 2)::DOUBLE PRECISION AS approx_longitude,
    -- Anti-trilateration: round distance to nearest 100 meters
    ((ROUND(ST_Distance(l.location, v_user_geo) / 100.0) * 100))::INT AS distance_meters,
    l.total_volume_cuft,
    l.total_area_sqft,
    l.access_type,
    l.security_features,
    COALESCE(img.image_url, '') AS cover_image_url,
    r.monthly_rate_paise,
    r.daily_rate_paise,
    r.security_deposit_paise,
    hp.rating_average AS host_rating,
    hp.host_type,
    l.created_at
  FROM public.listings l
  JOIN public.storage_categories c ON c.id = l.category_id
  JOIN public.host_profiles hp ON hp.id = l.host_id
  JOIN public.listing_rates r ON r.listing_id = l.id
  LEFT JOIN LATERAL (
    SELECT image_url FROM public.listing_images
    WHERE listing_id = l.id AND is_cover = true
    LIMIT 1
  ) img ON true
  WHERE l.status = 'published'
    AND ST_DWithin(l.location, v_user_geo, p_radius_meters)
    AND (p_category_slug IS NULL OR c.slug = p_category_slug)
    AND (p_storage_type IS NULL OR l.storage_type = p_storage_type)
    AND (p_min_price_paise IS NULL OR r.monthly_rate_paise >= p_min_price_paise)
    AND (p_max_price_paise IS NULL OR r.monthly_rate_paise <= p_max_price_paise)
    AND (p_min_volume_cuft IS NULL OR l.total_volume_cuft >= p_min_volume_cuft)
  ORDER BY distance_meters ASC
  LIMIT p_limit OFFSET p_offset;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, pg_temp;


-- ============================================================================
-- 5. CONFIGURABLE PLATFORM SETTINGS (COMMISSION & GST)
-- Removes hardcoded tax rates and commission percentages from code.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.platform_settings (
  key TEXT PRIMARY KEY,
  value_numeric NUMERIC(8,2) NOT NULL,
  description TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Platform settings viewable by authenticated users"
  ON public.platform_settings FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Platform settings manageable only by admins"
  ON public.platform_settings FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

INSERT INTO public.platform_settings (key, value_numeric, description) VALUES
  ('platform_commission_percent', 10.00, 'Marketplace commission percentage deducted from host rental earnings'),
  ('gst_rate_percent', 18.00, 'Goods and Services Tax (GST) applied to platform fee'),
  ('pending_host_expiry_minutes', 120.00, 'Duration in minutes before an unresponded host booking request expires (default 2 hours)'),
  ('pending_payment_expiry_minutes', 30.00, 'Duration in minutes for customer to complete payment after host approval (default 30 mins)')
ON CONFLICT (key) DO NOTHING;


-- ============================================================================
-- 6. BOOKING EXPIRATION, ATOMIC CAPACITY LOCKING & ANTI-FORGERY
-- Adds expires_at to prevent permanent capacity exhaustion by abandoned requests.
-- Blocks direct table inserts/updates by customers to prevent price tampering.
-- ============================================================================

-- Add expiration timestamp to bookings
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ;

-- Drop insecure direct insert policy that allowed price and status forgery
DROP POLICY IF EXISTS "Customers can insert bookings" ON public.bookings;
DROP POLICY IF EXISTS "Parties can update booking state" ON public.bookings;

-- Parties can only update non-financial fields, or updates are routed via RPC
CREATE POLICY "Parties can view bookings"
  ON public.bookings FOR SELECT
  TO authenticated
  USING (
    renter_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.listings l
      JOIN public.host_profiles hp ON hp.id = l.host_id
      WHERE l.id = bookings.listing_id AND hp.user_id = auth.uid()
    )
    OR public.is_admin()
  );

-- Direct update on status or financial columns blocked; must use approved RPC workflows
CREATE OR REPLACE FUNCTION public.check_booking_direct_update()
RETURNS TRIGGER AS $$
BEGIN
  IF NOT public.is_admin() THEN
    -- Direct mutation of financial ledger columns is strictly forbidden
    IF NEW.total_amount_paise IS DISTINCT FROM OLD.total_amount_paise
       OR NEW.base_rental_paise IS DISTINCT FROM OLD.base_rental_paise
       OR NEW.security_deposit_paise IS DISTINCT FROM OLD.security_deposit_paise
       OR NEW.platform_commission_paise IS DISTINCT FROM OLD.platform_commission_paise
       OR NEW.gst_paise IS DISTINCT FROM OLD.gst_paise
       OR NEW.host_payout_amount_paise IS DISTINCT FROM OLD.host_payout_amount_paise THEN
      RAISE EXCEPTION 'TAMPER_ATTEMPT: Financial ledger values on bookings are immutable.' USING ERRCODE = 'P0016';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

DROP TRIGGER IF EXISTS trigger_check_booking_direct_update ON public.bookings;
CREATE TRIGGER trigger_check_booking_direct_update
  BEFORE UPDATE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.check_booking_direct_update();

-- Hardened create_booking_atomic RPC with volume/area limits, expiration, and configurable fees
CREATE OR REPLACE FUNCTION public.create_booking_atomic(
  p_listing_id UUID,
  p_start_date DATE,
  p_end_date DATE,
  p_volume_cuft NUMERIC,
  p_area_sqft NUMERIC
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
  IF v_renter_id IS NULL THEN
    RAISE EXCEPTION 'UNAUTHENTICATED: Authentication required to create a booking reservation.' USING ERRCODE = 'P0001';
  END IF;

  -- Automatically clean up expired pending bookings to free up capacity
  PERFORM public.expire_stale_bookings();

  IF p_end_date < p_start_date THEN
    RAISE EXCEPTION 'INVALID_DATE_RANGE: End date cannot be prior to start date.' USING ERRCODE = 'P0002';
  END IF;

  IF p_volume_cuft <= 0 OR p_area_sqft <= 0 THEN
    RAISE EXCEPTION 'INVALID_CAPACITY: Volume and area must be greater than zero.' USING ERRCODE = 'P0011';
  END IF;

  -- 1. Pessimistic Row Lock on Listing row (serializes concurrent transactions for this space)
  SELECT host_id, total_volume_cuft, total_area_sqft
  INTO v_listing_host_id, v_total_capacity, v_total_area
  FROM public.listings
  WHERE id = p_listing_id AND status = 'published'
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'LISTING_NOT_AVAILABLE: Listing is not published or does not exist.' USING ERRCODE = 'P0003';
  END IF;

  IF p_volume_cuft > v_total_capacity OR p_area_sqft > v_total_area THEN
    RAISE EXCEPTION 'CAPACITY_EXCEEDED: Requested volume or area exceeds total listing space.' USING ERRCODE = 'P0012';
  END IF;

  -- 2. Anti-Self-Booking: Host cannot rent own space
  IF EXISTS (
    SELECT 1 FROM public.host_profiles
    WHERE id = v_listing_host_id AND user_id = v_renter_id
  ) THEN
    RAISE EXCEPTION 'CANNOT_BOOK_OWN_LISTING: Hosts cannot book their own listings.' USING ERRCODE = 'P0004';
  END IF;

  -- 3. Check for host calendar blackout blocks
  IF EXISTS (
    SELECT 1 FROM public.listing_availability_blocks
    WHERE listing_id = p_listing_id
      AND daterange(start_date, end_date, '[]') && daterange(p_start_date, p_end_date, '[]')
  ) THEN
    RAISE EXCEPTION 'DATES_BLOCKED_BY_HOST: One or more requested dates are unavailable.' USING ERRCODE = 'P0005';
  END IF;

  -- 4. Calculate Booked Capacity with Expiration Check (Anti-DoS)
  -- Abandoned/expired pending bookings are automatically ignored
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

  -- 5. Fetch Rates and Minimum Duration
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

  -- 6. Dynamically Fetch Configurable Platform Fees and GST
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

  -- Configurable pending_host expiration (default 2 hours / 120 minutes)
  SELECT COALESCE(MAX(value_numeric), 120.00)::INT INTO v_expiry_mins
  FROM public.platform_settings WHERE key = 'pending_host_expiry_minutes';

  v_expires_at := NOW() + (v_expiry_mins || ' minutes')::INTERVAL;
  v_ref := 'KS-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || UPPER(SUBSTRING(gen_random_uuid()::TEXT, 1, 6));

  -- 7. Insert the booking record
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
    v_expires_at
  ) RETURNING id INTO v_new_id;

  -- 8. Record audit event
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
    'Customer initiated booking request',
    jsonb_build_object(
      'days', v_days,
      'volume_cuft', p_volume_cuft,
      'area_sqft', p_area_sqft,
      'total_paise', v_total,
      'expires_at', v_expires_at
    )
  );

  RETURN QUERY SELECT v_new_id, v_ref, v_total, v_deposit, 'pending_host'::TEXT, v_expires_at;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;


-- ============================================================================
-- 7. IMMUTABLE FINANCIAL LEDGER & AUDIT LOG TRIGGERS
-- Enforces append-only guarantees. Any UPDATE or DELETE is rejected by trigger.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.enforce_immutable_record()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'IMMUTABLE_RECORD: Rows in this table are append-only audit/ledger records and cannot be modified or deleted.'
  USING ERRCODE = 'P0015';
END;
$$ LANGUAGE plpgsql SET search_path = public, pg_temp;

DROP TRIGGER IF EXISTS trigger_ledger_entries_immutable ON public.ledger_entries;
CREATE TRIGGER trigger_ledger_entries_immutable
  BEFORE UPDATE OR DELETE ON public.ledger_entries
  FOR EACH ROW EXECUTE FUNCTION public.enforce_immutable_record();

DROP TRIGGER IF EXISTS trigger_audit_logs_immutable ON public.audit_logs;
CREATE TRIGGER trigger_audit_logs_immutable
  BEFORE UPDATE OR DELETE ON public.audit_logs
  FOR EACH ROW EXECUTE FUNCTION public.enforce_immutable_record();

-- Double-entry balance verification helper
CREATE OR REPLACE FUNCTION public.verify_ledger_balance(p_booking_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
  v_credits BIGINT;
  v_debits BIGINT;
BEGIN
  SELECT COALESCE(SUM(amount_paise), 0) INTO v_credits
  FROM public.ledger_entries
  WHERE booking_id = p_booking_id AND entry_type = 'credit';

  SELECT COALESCE(SUM(amount_paise), 0) INTO v_debits
  FROM public.ledger_entries
  WHERE booking_id = p_booking_id AND entry_type = 'debit';

  RETURN v_credits = v_debits;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, pg_temp;

-- Automatic expiration cleanup for unresponded host requests and unpaid bookings
CREATE OR REPLACE FUNCTION public.expire_stale_bookings()
RETURNS INT AS $$
DECLARE
  v_count INT := 0;
BEGIN
  WITH expired_rows AS (
    UPDATE public.bookings
    SET status = 'cancelled',
        cancellation_reason = 'EXPIRED_AUTOMATICALLY: Booking expired before host response or payment.',
        cancelled_at = NOW(),
        updated_at = NOW()
    WHERE status IN ('pending_host', 'pending_payment')
      AND expires_at IS NOT NULL
      AND expires_at <= NOW()
    RETURNING id, renter_id
  )
  INSERT INTO public.booking_events (booking_id, actor_id, event_type, notes)
  SELECT id, renter_id, 'cancelled', 'Booking automatically expired due to timeout'
  FROM expired_rows;

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;


-- ============================================================================
-- 8. RPC EXECUTION PERMISSIONS & LEAST PRIVILEGE REVOCATIONS
-- Revokes default PUBLIC execute privileges on sensitive internal functions.
-- ============================================================================

REVOKE EXECUTE ON FUNCTION public.has_role(UUID, TEXT) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.create_booking_atomic(UUID, DATE, DATE, NUMERIC, NUMERIC) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.has_role(UUID, TEXT) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.create_booking_atomic(UUID, DATE, DATE, NUMERIC, NUMERIC) TO authenticated;
GRANT EXECUTE ON FUNCTION public.search_listings_nearby(DOUBLE PRECISION, DOUBLE PRECISION, INT, TEXT, TEXT, BIGINT, BIGINT, NUMERIC, INT, INT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.verify_ledger_balance(UUID) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.expire_stale_bookings() TO authenticated, service_role;
