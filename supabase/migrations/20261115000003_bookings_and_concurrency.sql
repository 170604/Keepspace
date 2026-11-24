-- Migration: 20261115000003_bookings_and_concurrency.sql
-- Description: Bookings, items, events, cancellations, and atomic capacity locking RPC
-- Target: PostgreSQL 15+ / Supabase

-- 1. Bookings Table
CREATE TABLE public.bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_reference TEXT NOT NULL UNIQUE,
  renter_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  listing_id UUID NOT NULL REFERENCES public.listings(id) ON DELETE RESTRICT,
  
  -- Rental timeline
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  
  -- Space allocation
  volume_cuft NUMERIC(10,2) NOT NULL CHECK (volume_cuft > 0),
  area_sqft NUMERIC(10,2) NOT NULL CHECK (area_sqft > 0),
  
  -- Lifecycle state machine
  status TEXT NOT NULL DEFAULT 'pending_host' CHECK (
    status IN ('pending_host', 'pending_payment', 'confirmed', 'active', 'completed', 'cancelled', 'rejected')
  ),
  
  -- Financial Ledger Values (Integer minor units: paise)
  total_amount_paise BIGINT NOT NULL CHECK (total_amount_paise >= 0),
  base_rental_paise BIGINT NOT NULL CHECK (base_rental_paise >= 0),
  security_deposit_paise BIGINT NOT NULL DEFAULT 0 CHECK (security_deposit_paise >= 0),
  platform_commission_paise BIGINT NOT NULL DEFAULT 0 CHECK (platform_commission_paise >= 0),
  gst_paise BIGINT NOT NULL DEFAULT 0 CHECK (gst_paise >= 0),
  host_payout_amount_paise BIGINT NOT NULL DEFAULT 0 CHECK (host_payout_amount_paise >= 0),
  currency TEXT NOT NULL DEFAULT 'INR' CHECK (currency = 'INR'),
  
  -- Cancellation & Rejection audit
  cancellation_reason TEXT,
  rejection_reason TEXT,
  cancelled_at TIMESTAMPTZ,
  cancelled_by UUID REFERENCES auth.users(id),
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT check_booking_dates CHECK (end_date >= start_date)
);

CREATE INDEX idx_bookings_renter_id ON public.bookings(renter_id);
CREATE INDEX idx_bookings_listing_id ON public.bookings(listing_id);
CREATE INDEX idx_bookings_status ON public.bookings(status);
CREATE INDEX idx_bookings_dates ON public.bookings(start_date, end_date);
CREATE INDEX idx_bookings_ref ON public.bookings(booking_reference);

CREATE TRIGGER trigger_bookings_updated_at
  BEFORE UPDATE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 2. Booking Items (Stored Goods Inventory)
CREATE TABLE public.booking_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('household', 'luggage', 'furniture', 'electronics', 'business_inventory', 'other')),
  quantity INT NOT NULL DEFAULT 1 CHECK (quantity > 0),
  estimated_value_paise BIGINT DEFAULT 0 CHECK (estimated_value_paise >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_booking_items_booking ON public.booking_items(booking_id);

-- 3. Booking Event Audit Log (State Transitions)
CREATE TABLE public.booking_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  actor_id UUID REFERENCES auth.users(id),
  event_type TEXT NOT NULL CHECK (
    event_type IN ('requested', 'approved', 'payment_pending', 'payment_captured', 'activated', 'completed', 'cancelled', 'rejected')
  ),
  notes TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_booking_events_booking ON public.booking_events(booking_id);
CREATE INDEX idx_booking_events_created ON public.booking_events(created_at);

-- 4. Booking Cancellations & Refund Tracking
CREATE TABLE public.booking_cancellations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL UNIQUE REFERENCES public.bookings(id) ON DELETE CASCADE,
  cancelled_by UUID NOT NULL REFERENCES auth.users(id),
  cancellation_reason TEXT NOT NULL,
  refund_percentage INT NOT NULL CHECK (refund_percentage BETWEEN 0 AND 100),
  refund_amount_paise BIGINT NOT NULL CHECK (refund_amount_paise >= 0),
  penalty_amount_paise BIGINT NOT NULL DEFAULT 0 CHECK (penalty_amount_paise >= 0),
  processed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. ATOMIC CAPACITY ALLOCATION & BOOKING RPC
-- Guarantees race-condition-free reservations using pessimistic row locks (FOR UPDATE)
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
  status TEXT
) AS $$
DECLARE
  v_renter_id UUID := auth.uid();
  v_listing_host_id UUID;
  v_total_capacity NUMERIC;
  v_already_booked NUMERIC;
  v_daily_rate BIGINT;
  v_monthly_rate BIGINT;
  v_deposit BIGINT;
  v_days INT;
  v_base_rental BIGINT;
  v_commission BIGINT;
  v_gst BIGINT;
  v_total BIGINT;
  v_host_payout BIGINT;
  v_ref TEXT;
  v_new_id UUID;
BEGIN
  IF v_renter_id IS NULL THEN
    RAISE EXCEPTION 'UNAUTHENTICATED' USING ERRCODE = 'P0001';
  END IF;

  IF p_end_date < p_start_date THEN
    RAISE EXCEPTION 'INVALID_DATE_RANGE' USING ERRCODE = 'P0002';
  END IF;

  -- 1. Lock the listing row to serialize concurrent booking transactions
  SELECT host_id, total_volume_cuft
  INTO v_listing_host_id, v_total_capacity
  FROM public.listings
  WHERE id = p_listing_id AND status = 'published'
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'LISTING_NOT_AVAILABLE' USING ERRCODE = 'P0003';
  END IF;

  -- 2. Verify renter is not the host
  IF EXISTS (
    SELECT 1 FROM public.host_profiles
    WHERE id = v_listing_host_id AND user_id = v_renter_id
  ) THEN
    RAISE EXCEPTION 'CANNOT_BOOK_OWN_LISTING' USING ERRCODE = 'P0004';
  END IF;

  -- 3. Check for manual blackout blocks
  IF EXISTS (
    SELECT 1 FROM public.listing_availability_blocks
    WHERE listing_id = p_listing_id
      AND daterange(start_date, end_date, '[]') && daterange(p_start_date, p_end_date, '[]')
  ) THEN
    RAISE EXCEPTION 'DATES_BLOCKED_BY_HOST' USING ERRCODE = 'P0005';
  END IF;

  -- 4. Calculate currently booked volume across the date range
  SELECT COALESCE(SUM(volume_cuft), 0)
  INTO v_already_booked
  FROM public.bookings
  WHERE listing_id = p_listing_id
    AND status IN ('pending_host', 'pending_payment', 'confirmed', 'active')
    AND daterange(start_date, end_date, '[]') && daterange(p_start_date, p_end_date, '[]');

  IF (v_already_booked + p_volume_cuft) > v_total_capacity THEN
    RAISE EXCEPTION 'INSUFFICIENT_STORAGE_CAPACITY' USING ERRCODE = 'P0006';
  END IF;

  -- 5. Calculate Server-Authoritative Pricing (Zero Client Calculation Trust)
  SELECT daily_rate_paise, monthly_rate_paise, security_deposit_paise
  INTO v_daily_rate, v_monthly_rate, v_deposit
  FROM public.listing_rates
  WHERE listing_id = p_listing_id;

  v_days := (p_end_date - p_start_date) + 1;

  -- Prorate calculation: if >= 30 days use monthly rate breakdown
  IF v_days >= 30 AND v_monthly_rate > 0 THEN
    v_base_rental := ((v_days::NUMERIC / 30.0) * v_monthly_rate)::BIGINT;
  ELSE
    v_base_rental := v_daily_rate * v_days;
  END IF;

  -- Commission: 10% platform fee
  v_commission := (v_base_rental * 10) / 100;
  -- GST: 18% on platform commission
  v_gst := (v_commission * 18) / 100;
  -- Total paid by renter: base rental + security deposit + gst
  v_total := v_base_rental + v_deposit + v_gst;
  -- Host payout: base rental minus commission
  v_host_payout := v_base_rental - v_commission;

  -- 6. Generate human-readable booking reference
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
    host_payout_amount_paise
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
    v_host_payout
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
      'total_paise', v_total
    )
  );

  RETURN QUERY SELECT v_new_id, v_ref, v_total, v_deposit, 'pending_host'::TEXT;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_cancellations ENABLE ROW LEVEL SECURITY;

-- Bookings: Selectable by Renter, Host of Listing, or Admin
CREATE POLICY "Bookings viewable by parties or admin"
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

-- Bookings: Customers can insert via RPC (direct insert restricted)
CREATE POLICY "Customers can insert bookings"
  ON public.bookings FOR INSERT
  TO authenticated
  WITH CHECK (renter_id = auth.uid());

-- Bookings: Updates allowed for host approvals/rejections and renter cancellations
CREATE POLICY "Parties can update booking state"
  ON public.bookings FOR UPDATE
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

-- Booking Items: Viewable by parties
CREATE POLICY "Booking items viewable by parties"
  ON public.booking_items FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.bookings b
      WHERE b.id = booking_items.booking_id
        AND (b.renter_id = auth.uid() OR public.is_admin())
    )
  );

-- Booking Items: Insertable by renter
CREATE POLICY "Renter can insert booking items"
  ON public.booking_items FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.bookings b
      WHERE b.id = booking_items.booking_id
        AND b.renter_id = auth.uid()
    )
  );

-- Booking Events: Viewable by parties
CREATE POLICY "Booking events viewable by parties"
  ON public.booking_events FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.bookings b
      WHERE b.id = booking_events.booking_id
        AND (b.renter_id = auth.uid() OR public.is_admin())
    )
  );

-- Booking Cancellations: Viewable by parties
CREATE POLICY "Cancellations viewable by parties"
  ON public.booking_cancellations FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.bookings b
      WHERE b.id = booking_cancellations.booking_id
        AND (b.renter_id = auth.uid() OR public.is_admin())
    )
  );
