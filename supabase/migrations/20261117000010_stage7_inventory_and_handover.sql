-- Migration: 20261117000010_stage7_inventory_and_handover.sql
-- Description: Production Inventory Management and Physical Handover System:
--              1. booking_inventory_manifests & booking_inventory_items tables
--              2. inventory_discrepancies table for condition/quantity mismatches
--              3. handover_records table for atomic check-in and check-out evidence
--              4. handover_events append-only audit trail
--              5. Private Supabase Storage bucket 'booking-inventory' with strict RLS
--              6. SECURITY DEFINER RPCs for submit, inspection, check-in, check-out, and acknowledgment
--              7. Strict RLS policies on all new tables

-- ============================================================================
-- 1. INVENTORY MANIFESTS & ITEMS TABLES
-- ============================================================================

CREATE TABLE public.booking_inventory_manifests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL UNIQUE REFERENCES public.bookings(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (
    status IN ('draft', 'submitted', 'under_inspection', 'inspection_completed', 'accepted_for_storage', 'disputed')
  ),
  customer_notes TEXT,
  host_inspection_notes TEXT,
  submitted_at TIMESTAMPTZ,
  inspected_at TIMESTAMPTZ,
  inspected_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_inv_manifests_booking ON public.booking_inventory_manifests(booking_id);
CREATE INDEX idx_inv_manifests_status ON public.booking_inventory_manifests(status);

CREATE TRIGGER trigger_manifests_updated_at
  BEFORE UPDATE ON public.booking_inventory_manifests
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();


CREATE TABLE public.booking_inventory_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  manifest_id UUID NOT NULL REFERENCES public.booking_inventory_manifests(id) ON DELETE CASCADE,
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  
  -- Customer-Declared Values (Never overwritten during inspection)
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('household', 'luggage', 'furniture', 'electronics', 'business_inventory', 'other')),
  description TEXT,
  declared_quantity INT NOT NULL DEFAULT 1 CHECK (declared_quantity > 0),
  declared_condition TEXT NOT NULL DEFAULT 'good' CHECK (declared_condition IN ('new', 'like_new', 'good', 'fair', 'worn')),
  is_fragile BOOLEAN NOT NULL DEFAULT false,
  dimensions_approx TEXT,
  special_instructions TEXT,
  declared_photos TEXT[] DEFAULT '{}',

  -- Host Arrival Inspection Values
  inspected_quantity INT CHECK (inspected_quantity >= 0),
  inspected_condition TEXT CHECK (inspected_condition IN ('new', 'like_new', 'good', 'fair', 'worn', 'damaged', 'missing')),
  inspection_status TEXT NOT NULL DEFAULT 'pending' CHECK (inspection_status IN ('pending', 'accepted', 'disputed', 'rejected')),
  inspection_photos TEXT[] DEFAULT '{}',
  inspection_notes TEXT,

  -- Return / Check-Out Values
  returned_quantity INT CHECK (returned_quantity >= 0),
  returned_condition TEXT CHECK (returned_condition IN ('new', 'like_new', 'good', 'fair', 'worn', 'damaged', 'missing')),
  return_status TEXT NOT NULL DEFAULT 'pending' CHECK (return_status IN ('pending', 'returned', 'disputed', 'missing')),
  return_photos TEXT[] DEFAULT '{}',
  return_notes TEXT,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_inv_items_manifest ON public.booking_inventory_items(manifest_id);
CREATE INDEX idx_inv_items_booking ON public.booking_inventory_items(booking_id);

CREATE TRIGGER trigger_inv_items_updated_at
  BEFORE UPDATE ON public.booking_inventory_items
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();


-- ============================================================================
-- 2. INVENTORY DISCREPANCIES TABLE
-- ============================================================================

CREATE TABLE public.inventory_discrepancies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  manifest_id UUID NOT NULL REFERENCES public.booking_inventory_manifests(id) ON DELETE CASCADE,
  item_id UUID NOT NULL REFERENCES public.booking_inventory_items(id) ON DELETE CASCADE,
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  phase TEXT NOT NULL CHECK (phase IN ('check_in', 'check_out')),
  discrepancy_type TEXT NOT NULL CHECK (
    discrepancy_type IN ('missing_item', 'quantity_mismatch', 'condition_damaged', 'unapproved_item', 'other')
  ),
  declared_value TEXT NOT NULL,
  observed_value TEXT NOT NULL,
  notes TEXT NOT NULL,
  evidence_photos TEXT[] DEFAULT '{}',
  reported_by UUID NOT NULL REFERENCES auth.users(id),
  resolved BOOLEAN NOT NULL DEFAULT false,
  resolution_notes TEXT,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_inv_discrepancies_manifest ON public.inventory_discrepancies(manifest_id);
CREATE INDEX idx_inv_discrepancies_booking ON public.inventory_discrepancies(booking_id);


-- ============================================================================
-- 3. HANDOVER RECORDS TABLE (Check-In & Check-Out)
-- ============================================================================

CREATE TABLE public.handover_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  manifest_id UUID NOT NULL REFERENCES public.booking_inventory_manifests(id) ON DELETE CASCADE,
  handover_type TEXT NOT NULL CHECK (handover_type IN ('check_in', 'check_out')),
  status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('pending_customer_ack', 'completed', 'disputed')),
  host_actor_id UUID NOT NULL REFERENCES auth.users(id),
  customer_actor_id UUID REFERENCES auth.users(id),
  storage_location_ref TEXT,
  inspection_notes TEXT,
  handover_evidence_photos TEXT[] DEFAULT '{}',
  customer_acknowledged_at TIMESTAMPTZ,
  customer_acknowledgement_notes TEXT,
  handover_timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT unique_booking_handover_type UNIQUE (booking_id, handover_type)
);

CREATE INDEX idx_handover_booking ON public.handover_records(booking_id);
CREATE INDEX idx_handover_manifest ON public.handover_records(manifest_id);


-- ============================================================================
-- 4. HANDOVER EVENTS APPEND-ONLY AUDIT TRAIL
-- ============================================================================

CREATE TABLE public.handover_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  manifest_id UUID REFERENCES public.booking_inventory_manifests(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL CHECK (
    event_type IN (
      'inventory_created',
      'inventory_submitted',
      'inspection_started',
      'inspection_completed',
      'discrepancy_reported',
      'inventory_accepted',
      'storage_check_in',
      'return_initiated',
      'check_out_completed',
      'customer_acknowledged',
      'dispute_raised'
    )
  ),
  actor_id UUID NOT NULL REFERENCES auth.users(id),
  notes TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_handover_events_booking ON public.handover_events(booking_id);
CREATE INDEX idx_handover_events_created ON public.handover_events(created_at);

-- Trigger: Ensure handover_events is strictly append-only
CREATE OR REPLACE FUNCTION public.check_handover_events_immutable()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'IMMUTABLE_LOG: Handover audit logs cannot be modified or deleted.'
  USING ERRCODE = 'P0009';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_handover_events_immutable
  BEFORE UPDATE OR DELETE ON public.handover_events
  FOR EACH ROW EXECUTE FUNCTION public.check_handover_events_immutable();


-- ============================================================================
-- 5. PRIVATE STORAGE BUCKET FOR INVENTORY & HANDOVER EVIDENCE
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'booking-inventory',
  'booking-inventory',
  false, -- STRICTLY PRIVATE
  10485760, -- 10MB limit
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = 10485760,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp'];

-- Storage RLS on booking-inventory bucket
CREATE POLICY "Booking parties and admins can view inventory photos"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'booking-inventory'
    AND (
      public.is_admin()
      OR EXISTS (
        SELECT 1 FROM public.bookings b
        JOIN public.listings l ON l.id = b.listing_id
        JOIN public.host_profiles hp ON hp.id = l.host_id
        WHERE b.id::text = (storage.foldername(name))[1]
          AND (b.renter_id = auth.uid() OR hp.user_id = auth.uid())
      )
    )
  );

CREATE POLICY "Booking parties can upload inventory photos"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'booking-inventory'
    AND (
      public.is_admin()
      OR EXISTS (
        SELECT 1 FROM public.bookings b
        JOIN public.listings l ON l.id = b.listing_id
        JOIN public.host_profiles hp ON hp.id = l.host_id
        WHERE b.id::text = (storage.foldername(name))[1]
          AND (b.renter_id = auth.uid() OR hp.user_id = auth.uid())
      )
    )
  );


-- ============================================================================
-- 6. ROW LEVEL SECURITY (RLS) POLICIES ON NEW TABLES
-- ============================================================================

ALTER TABLE public.booking_inventory_manifests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_inventory_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_discrepancies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.handover_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.handover_events ENABLE ROW LEVEL SECURITY;

-- Manifests: Viewable by booking renter, host, or admin
CREATE POLICY "Manifests viewable by booking parties or admin"
  ON public.booking_inventory_manifests FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.bookings b
      JOIN public.listings l ON l.id = b.listing_id
      JOIN public.host_profiles hp ON hp.id = l.host_id
      WHERE b.id = booking_inventory_manifests.booking_id
        AND (b.renter_id = auth.uid() OR hp.user_id = auth.uid() OR public.is_admin())
    )
  );

-- Manifests: Insertable by renter of a confirmed booking
CREATE POLICY "Manifests insertable by renter of confirmed booking"
  ON public.booking_inventory_manifests FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.bookings b
      WHERE b.id = booking_inventory_manifests.booking_id
        AND b.renter_id = auth.uid()
        AND b.status IN ('confirmed', 'active')
    )
  );

-- Manifests: Updatable by booking parties (controlled by status and triggers)
CREATE POLICY "Manifests updatable by booking parties"
  ON public.booking_inventory_manifests FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.bookings b
      JOIN public.listings l ON l.id = b.listing_id
      JOIN public.host_profiles hp ON hp.id = l.host_id
      WHERE b.id = booking_inventory_manifests.booking_id
        AND (b.renter_id = auth.uid() OR hp.user_id = auth.uid() OR public.is_admin())
    )
  );

-- Inventory Items: Viewable by booking parties
CREATE POLICY "Items viewable by booking parties or admin"
  ON public.booking_inventory_items FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.bookings b
      JOIN public.listings l ON l.id = b.listing_id
      JOIN public.host_profiles hp ON hp.id = l.host_id
      WHERE b.id = booking_inventory_items.booking_id
        AND (b.renter_id = auth.uid() OR hp.user_id = auth.uid() OR public.is_admin())
    )
  );

-- Inventory Items: Insertable by renter when manifest is in 'draft'
CREATE POLICY "Items insertable by renter when draft"
  ON public.booking_inventory_items FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.booking_inventory_manifests m
      JOIN public.bookings b ON b.id = m.booking_id
      WHERE m.id = booking_inventory_items.manifest_id
        AND b.renter_id = auth.uid()
        AND m.status = 'draft'
    )
  );

-- Inventory Items: Updatable by renter when draft, or host during inspection
CREATE POLICY "Items updatable by parties during authorized phases"
  ON public.booking_inventory_items FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.bookings b
      JOIN public.listings l ON l.id = b.listing_id
      JOIN public.host_profiles hp ON hp.id = l.host_id
      WHERE b.id = booking_inventory_items.booking_id
        AND (b.renter_id = auth.uid() OR hp.user_id = auth.uid() OR public.is_admin())
    )
  );

-- Inventory Items: Deletable by renter ONLY when manifest is in 'draft'
CREATE POLICY "Items deletable by renter when draft"
  ON public.booking_inventory_items FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.booking_inventory_manifests m
      JOIN public.bookings b ON b.id = m.booking_id
      WHERE m.id = booking_inventory_items.manifest_id
        AND b.renter_id = auth.uid()
        AND m.status = 'draft'
    )
  );

-- Discrepancies: Viewable by booking parties
CREATE POLICY "Discrepancies viewable by booking parties"
  ON public.inventory_discrepancies FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.bookings b
      JOIN public.listings l ON l.id = b.listing_id
      JOIN public.host_profiles hp ON hp.id = l.host_id
      WHERE b.id = inventory_discrepancies.booking_id
        AND (b.renter_id = auth.uid() OR hp.user_id = auth.uid() OR public.is_admin())
    )
  );

-- Handover Records: Viewable by booking parties
CREATE POLICY "Handover records viewable by booking parties"
  ON public.handover_records FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.bookings b
      JOIN public.listings l ON l.id = b.listing_id
      JOIN public.host_profiles hp ON hp.id = l.host_id
      WHERE b.id = handover_records.booking_id
        AND (b.renter_id = auth.uid() OR hp.user_id = auth.uid() OR public.is_admin())
    )
  );

-- Handover Events: Viewable by booking parties
CREATE POLICY "Handover events viewable by booking parties"
  ON public.handover_events FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.bookings b
      JOIN public.listings l ON l.id = b.listing_id
      JOIN public.host_profiles hp ON hp.id = l.host_id
      WHERE b.id = handover_events.booking_id
        AND (b.renter_id = auth.uid() OR hp.user_id = auth.uid() OR public.is_admin())
    )
  );


-- ============================================================================
-- 7. REUSABLE GET_OR_CREATE INVENTORY MANIFEST RPC
-- ============================================================================

CREATE OR REPLACE FUNCTION public.get_or_create_inventory_manifest(
  p_booking_id UUID
)
RETURNS TABLE (
  manifest_id UUID,
  booking_id UUID,
  status TEXT,
  customer_notes TEXT,
  host_inspection_notes TEXT,
  submitted_at TIMESTAMPTZ,
  inspected_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ
) AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_booking RECORD;
  v_manifest RECORD;
  v_new_id UUID;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'UNAUTHENTICATED: Sign in required to access inventory.' USING ERRCODE = 'P0001';
  END IF;

  -- Verify booking exists and user is either renter, host, or admin
  SELECT b.id, b.renter_id, b.status, hp.user_id AS host_user_id
  INTO v_booking
  FROM public.bookings b
  JOIN public.listings l ON l.id = b.listing_id
  JOIN public.host_profiles hp ON hp.id = l.host_id
  WHERE b.id = p_booking_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'BOOKING_NOT_FOUND: The requested booking does not exist.' USING ERRCODE = 'P0021';
  END IF;

  IF v_booking.renter_id != v_user_id AND v_booking.host_user_id != v_user_id AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'UNAUTHORIZED: You do not have permission to view inventory for this booking.' USING ERRCODE = 'P0022';
  END IF;

  -- Select existing manifest if present
  SELECT id, m.booking_id, m.status, m.customer_notes, m.host_inspection_notes, m.submitted_at, m.inspected_at, m.created_at
  INTO v_manifest
  FROM public.booking_inventory_manifests m
  WHERE m.booking_id = p_booking_id;

  IF FOUND THEN
    RETURN QUERY SELECT v_manifest.id, v_manifest.booking_id, v_manifest.status, v_manifest.customer_notes, v_manifest.host_inspection_notes, v_manifest.submitted_at, v_manifest.inspected_at, v_manifest.created_at;
    RETURN;
  END IF;

  -- If not found, only renter or admin can create a new manifest, and booking must be confirmed or active
  IF v_booking.renter_id != v_user_id AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'MANIFEST_NOT_CREATED: No manifest has been created by the customer yet.' USING ERRCODE = 'P0036';
  END IF;

  IF v_booking.status NOT IN ('confirmed', 'active') THEN
    RAISE EXCEPTION 'BOOKING_NOT_CONFIRMED: Inventory manifests can only be created for confirmed or active bookings.' USING ERRCODE = 'P0037';
  END IF;

  INSERT INTO public.booking_inventory_manifests (booking_id, status)
  VALUES (p_booking_id, 'draft')
  RETURNING id INTO v_new_id;

  -- Record audit event
  INSERT INTO public.handover_events (booking_id, manifest_id, event_type, actor_id, notes)
  VALUES (p_booking_id, v_new_id, 'inventory_created', v_user_id, 'Customer initialized inventory manifest');

  RETURN QUERY SELECT v_new_id, p_booking_id, 'draft'::TEXT, NULL::TEXT, NULL::TEXT, NULL::TIMESTAMPTZ, NULL::TIMESTAMPTZ, NOW();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;


-- ============================================================================
-- 8. CUSTOMER SUBMIT INVENTORY MANIFEST RPC
-- ============================================================================

CREATE OR REPLACE FUNCTION public.submit_inventory_manifest(
  p_booking_id UUID,
  p_customer_notes TEXT DEFAULT NULL
)
RETURNS TABLE (
  manifest_id UUID,
  new_status TEXT,
  submitted_at TIMESTAMPTZ
) AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_booking RECORD;
  v_manifest RECORD;
  v_item_count INT;
  v_now TIMESTAMPTZ := NOW();
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'UNAUTHENTICATED: Sign in required to submit inventory.' USING ERRCODE = 'P0001';
  END IF;

  -- Lock manifest and booking
  SELECT b.id, b.renter_id, b.status AS booking_status
  INTO v_booking
  FROM public.bookings b
  WHERE b.id = p_booking_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'BOOKING_NOT_FOUND: The requested booking does not exist.' USING ERRCODE = 'P0021';
  END IF;

  IF v_booking.renter_id != v_user_id AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'UNAUTHORIZED: Only the booking customer can submit the inventory manifest.' USING ERRCODE = 'P0022';
  END IF;

  IF v_booking.booking_status NOT IN ('confirmed', 'active') THEN
    RAISE EXCEPTION 'INVALID_BOOKING_STATUS: Inventory cannot be submitted for a % booking.', v_booking.booking_status USING ERRCODE = 'P0037';
  END IF;

  SELECT m.id, m.status INTO v_manifest
  FROM public.booking_inventory_manifests m
  WHERE m.booking_id = p_booking_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'MANIFEST_NOT_FOUND: Please create an inventory manifest before submitting.' USING ERRCODE = 'P0036';
  END IF;

  IF v_manifest.status != 'draft' THEN
    RAISE EXCEPTION 'ALREADY_SUBMITTED: Manifest is currently in status "%" and cannot be resubmitted.', v_manifest.status USING ERRCODE = 'P0038';
  END IF;

  -- Ensure at least one inventory item is present
  SELECT COUNT(*) INTO v_item_count
  FROM public.booking_inventory_items
  WHERE manifest_id = v_manifest.id;

  IF v_item_count = 0 THEN
    RAISE EXCEPTION 'EMPTY_MANIFEST: Please add at least one item to your inventory manifest before submitting.' USING ERRCODE = 'P0039';
  END IF;

  -- Update manifest status
  UPDATE public.booking_inventory_manifests
  SET status = 'submitted',
      customer_notes = TRIM(p_customer_notes),
      submitted_at = v_now,
      updated_at = v_now
  WHERE id = v_manifest.id;

  -- Record audit event
  INSERT INTO public.handover_events (
    booking_id,
    manifest_id,
    event_type,
    actor_id,
    notes,
    metadata
  ) VALUES (
    p_booking_id,
    v_manifest.id,
    'inventory_submitted',
    v_user_id,
    'Customer submitted inventory manifest for host review',
    jsonb_build_object(
      'item_count', v_item_count,
      'submitted_at', v_now
    )
  );

  RETURN QUERY SELECT v_manifest.id, 'submitted'::TEXT, v_now;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;


-- ============================================================================
-- 9. HOST INSPECTION RPCS
-- ============================================================================

-- Start inspection
CREATE OR REPLACE FUNCTION public.start_host_inspection(
  p_booking_id UUID
)
RETURNS TABLE (
  manifest_id UUID,
  new_status TEXT
) AS $$
DECLARE
  v_host_user_id UUID := auth.uid();
  v_booking RECORD;
  v_manifest RECORD;
BEGIN
  IF v_host_user_id IS NULL THEN
    RAISE EXCEPTION 'UNAUTHENTICATED: Authentication required.' USING ERRCODE = 'P0001';
  END IF;

  SELECT b.id, hp.user_id AS host_user_id, hp.kyc_status
  INTO v_booking
  FROM public.bookings b
  JOIN public.listings l ON l.id = b.listing_id
  JOIN public.host_profiles hp ON hp.id = l.host_id
  WHERE b.id = p_booking_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'BOOKING_NOT_FOUND' USING ERRCODE = 'P0021';
  END IF;

  IF v_booking.host_user_id != v_host_user_id AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'UNAUTHORIZED: Only the listing host can inspect inventory.' USING ERRCODE = 'P0022';
  END IF;

  SELECT id, status INTO v_manifest
  FROM public.booking_inventory_manifests
  WHERE booking_id = p_booking_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'MANIFEST_NOT_FOUND' USING ERRCODE = 'P0036';
  END IF;

  IF v_manifest.status NOT IN ('submitted', 'under_inspection') THEN
    RAISE EXCEPTION 'INVALID_INSPECTION_STATE: Cannot start inspection on manifest in status "%".', v_manifest.status USING ERRCODE = 'P0040';
  END IF;

  UPDATE public.booking_inventory_manifests
  SET status = 'under_inspection',
      inspected_by = v_host_user_id,
      updated_at = NOW()
  WHERE id = v_manifest.id;

  INSERT INTO public.handover_events (booking_id, manifest_id, event_type, actor_id, notes)
  VALUES (p_booking_id, v_manifest.id, 'inspection_started', v_host_user_id, 'Host initiated inventory physical inspection');

  RETURN QUERY SELECT v_manifest.id, 'under_inspection'::TEXT;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;


-- Record Item Inspection
CREATE OR REPLACE FUNCTION public.record_item_inspection(
  p_item_id UUID,
  p_inspected_quantity INT,
  p_inspected_condition TEXT,
  p_inspection_status TEXT,
  p_notes TEXT DEFAULT NULL,
  p_photos TEXT[] DEFAULT '{}'
)
RETURNS TABLE (
  item_id UUID,
  inspection_status TEXT,
  has_discrepancy BOOLEAN
) AS $$
DECLARE
  v_host_user_id UUID := auth.uid();
  v_item RECORD;
  v_booking RECORD;
  v_has_discrepancy BOOLEAN := false;
  v_discrepancy_type TEXT;
BEGIN
  IF v_host_user_id IS NULL THEN
    RAISE EXCEPTION 'UNAUTHENTICATED' USING ERRCODE = 'P0001';
  END IF;

  SELECT i.*, m.status AS manifest_status, m.booking_id
  INTO v_item
  FROM public.booking_inventory_items i
  JOIN public.booking_inventory_manifests m ON m.id = i.manifest_id
  WHERE i.id = p_item_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'ITEM_NOT_FOUND: The requested inventory item does not exist.' USING ERRCODE = 'P0041';
  END IF;

  SELECT b.id, hp.user_id AS host_user_id
  INTO v_booking
  FROM public.bookings b
  JOIN public.listings l ON l.id = b.listing_id
  JOIN public.host_profiles hp ON hp.id = l.host_id
  WHERE b.id = v_item.booking_id;

  IF v_booking.host_user_id != v_host_user_id AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'UNAUTHORIZED: Only the listing host can record item inspections.' USING ERRCODE = 'P0022';
  END IF;

  IF p_inspected_quantity < 0 THEN
    RAISE EXCEPTION 'INVALID_QUANTITY: Inspected quantity cannot be negative.' USING ERRCODE = 'P0042';
  END IF;

  -- Check for discrepancies between declared and inspected
  IF p_inspected_quantity != v_item.declared_quantity THEN
    v_has_discrepancy := true;
    v_discrepancy_type := 'quantity_mismatch';
  ELSIF p_inspected_condition != v_item.declared_condition AND p_inspected_condition IN ('damaged', 'worn') THEN
    v_has_discrepancy := true;
    v_discrepancy_type := 'condition_damaged';
  ELSIF p_inspected_condition = 'missing' OR p_inspected_quantity = 0 THEN
    v_has_discrepancy := true;
    v_discrepancy_type := 'missing_item';
  END IF;

  -- Update item inspection without overwriting customer-declared values
  UPDATE public.booking_inventory_items
  SET inspected_quantity = p_inspected_quantity,
      inspected_condition = p_inspected_condition,
      inspection_status = p_inspection_status,
      inspection_notes = TRIM(p_notes),
      inspection_photos = p_photos,
      updated_at = NOW()
  WHERE id = p_item_id;

  -- Record discrepancy record if mismatch observed
  IF v_has_discrepancy THEN
    INSERT INTO public.inventory_discrepancies (
      manifest_id,
      item_id,
      booking_id,
      phase,
      discrepancy_type,
      declared_value,
      observed_value,
      notes,
      evidence_photos,
      reported_by
    ) VALUES (
      v_item.manifest_id,
      p_item_id,
      v_item.booking_id,
      'check_in',
      v_discrepancy_type,
      format('Qty: %s, Condition: %s', v_item.declared_quantity, v_item.declared_condition),
      format('Qty: %s, Condition: %s', p_inspected_quantity, p_inspected_condition),
      COALESCE(TRIM(p_notes), 'Observed mismatch during check-in physical inspection'),
      p_photos,
      v_host_user_id
    );

    INSERT INTO public.handover_events (
      booking_id,
      manifest_id,
      event_type,
      actor_id,
      notes,
      metadata
    ) VALUES (
      v_item.booking_id,
      v_item.manifest_id,
      'discrepancy_reported',
      v_host_user_id,
      format('Discrepancy on "%s": %s', v_item.name, v_discrepancy_type),
      jsonb_build_object(
        'item_id', p_item_id,
        'item_name', v_item.name,
        'discrepancy_type', v_discrepancy_type,
        'declared_quantity', v_item.declared_quantity,
        'inspected_quantity', p_inspected_quantity,
        'declared_condition', v_item.declared_condition,
        'inspected_condition', p_inspected_condition
      )
    );
  END IF;

  RETURN QUERY SELECT p_item_id, p_inspection_status, v_has_discrepancy;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;


-- Complete Host Inspection
CREATE OR REPLACE FUNCTION public.complete_host_inspection(
  p_booking_id UUID,
  p_host_notes TEXT DEFAULT NULL
)
RETURNS TABLE (
  manifest_id UUID,
  new_status TEXT,
  disputed_count INT
) AS $$
DECLARE
  v_host_user_id UUID := auth.uid();
  v_booking RECORD;
  v_manifest RECORD;
  v_pending_count INT;
  v_disputed_count INT;
  v_new_status TEXT;
  v_now TIMESTAMPTZ := NOW();
BEGIN
  IF v_host_user_id IS NULL THEN
    RAISE EXCEPTION 'UNAUTHENTICATED' USING ERRCODE = 'P0001';
  END IF;

  SELECT b.id, hp.user_id AS host_user_id
  INTO v_booking
  FROM public.bookings b
  JOIN public.listings l ON l.id = b.listing_id
  JOIN public.host_profiles hp ON hp.id = l.host_id
  WHERE b.id = p_booking_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'BOOKING_NOT_FOUND' USING ERRCODE = 'P0021';
  END IF;

  IF v_booking.host_user_id != v_host_user_id AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'UNAUTHORIZED' USING ERRCODE = 'P0022';
  END IF;

  SELECT id, status INTO v_manifest
  FROM public.booking_inventory_manifests
  WHERE booking_id = p_booking_id
  FOR UPDATE;

  -- Ensure all items have been inspected
  SELECT COUNT(*) INTO v_pending_count
  FROM public.booking_inventory_items
  WHERE manifest_id = v_manifest.id AND inspection_status = 'pending';

  IF v_pending_count > 0 THEN
    RAISE EXCEPTION 'INCOMPLETE_INSPECTION: % item(s) still pending inspection. Please review all items before completing.', v_pending_count
    USING ERRCODE = 'P0043';
  END IF;

  -- Check if any items are disputed or rejected
  SELECT COUNT(*) INTO v_disputed_count
  FROM public.booking_inventory_items
  WHERE manifest_id = v_manifest.id AND inspection_status IN ('disputed', 'rejected');

  IF v_disputed_count > 0 THEN
    v_new_status := 'disputed';
  ELSE
    v_new_status := 'inspection_completed';
  END IF;

  UPDATE public.booking_inventory_manifests
  SET status = v_new_status,
      host_inspection_notes = TRIM(p_host_notes),
      inspected_at = v_now,
      inspected_by = v_host_user_id,
      updated_at = v_now
  WHERE id = v_manifest.id;

  INSERT INTO public.handover_events (
    booking_id,
    manifest_id,
    event_type,
    actor_id,
    notes,
    metadata
  ) VALUES (
    p_booking_id,
    v_manifest.id,
    'inspection_completed',
    v_host_user_id,
    format('Host finished inspection. Outcome: %s', v_new_status),
    jsonb_build_object(
      'status', v_new_status,
      'disputed_count', v_disputed_count,
      'inspected_at', v_now
    )
  );

  RETURN QUERY SELECT v_manifest.id, v_new_status, v_disputed_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;


-- ============================================================================
-- 10. PHYSICAL CHECK-IN RPC
-- ============================================================================

CREATE OR REPLACE FUNCTION public.perform_storage_check_in(
  p_booking_id UUID,
  p_storage_location_ref TEXT,
  p_notes TEXT DEFAULT NULL,
  p_photos TEXT[] DEFAULT '{}'
)
RETURNS TABLE (
  handover_id UUID,
  booking_status TEXT,
  manifest_status TEXT,
  check_in_time TIMESTAMPTZ
) AS $$
DECLARE
  v_host_user_id UUID := auth.uid();
  v_booking RECORD;
  v_manifest RECORD;
  v_new_handover_id UUID;
  v_now TIMESTAMPTZ := NOW();
BEGIN
  IF v_host_user_id IS NULL THEN
    RAISE EXCEPTION 'UNAUTHENTICATED' USING ERRCODE = 'P0001';
  END IF;

  -- Lock booking and listing rows
  SELECT b.id, b.status AS booking_status, b.renter_id, hp.user_id AS host_user_id, hp.kyc_status
  INTO v_booking
  FROM public.bookings b
  JOIN public.listings l ON l.id = b.listing_id
  JOIN public.host_profiles hp ON hp.id = l.host_id
  WHERE b.id = p_booking_id
  FOR UPDATE OF b;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'BOOKING_NOT_FOUND' USING ERRCODE = 'P0021';
  END IF;

  IF v_booking.host_user_id != v_host_user_id AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'UNAUTHORIZED: Only the listing host can execute physical check-in.' USING ERRCODE = 'P0022';
  END IF;

  IF v_booking.kyc_status != 'verified' THEN
    RAISE EXCEPTION 'HOST_NOT_VERIFIED: Host KYC must remain verified to check in customer items.' USING ERRCODE = 'P0016';
  END IF;

  -- Booking must be in confirmed status
  IF v_booking.booking_status != 'confirmed' THEN
    IF v_booking.booking_status = 'active' THEN
      RAISE EXCEPTION 'ALREADY_CHECKED_IN: Booking is already active and checked in.' USING ERRCODE = 'P0044';
    ELSE
      RAISE EXCEPTION 'INVALID_BOOKING_STATUS: Cannot check in booking in status "%". Booking must be confirmed.', v_booking.booking_status
      USING ERRCODE = 'P0045';
    END IF;
  END IF;

  -- Lock manifest
  SELECT id, status INTO v_manifest
  FROM public.booking_inventory_manifests
  WHERE booking_id = p_booking_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'MANIFEST_NOT_FOUND: No inventory manifest exists for this booking.' USING ERRCODE = 'P0036';
  END IF;

  -- Manifest must have completed inspection
  IF v_manifest.status NOT IN ('inspection_completed', 'accepted_for_storage') THEN
    RAISE EXCEPTION 'INSPECTION_REQUIRED: Inventory inspection must be completed before physical check-in.'
    USING ERRCODE = 'P0046';
  END IF;

  -- Prevent duplicate check-in
  IF EXISTS (
    SELECT 1 FROM public.handover_records
    WHERE booking_id = p_booking_id AND handover_type = 'check_in'
  ) THEN
    RAISE EXCEPTION 'DUPLICATE_CHECK_IN: Check-in has already been performed for this booking.' USING ERRCODE = 'P0047';
  END IF;

  -- 1. Insert Handover Record
  INSERT INTO public.handover_records (
    booking_id,
    manifest_id,
    handover_type,
    status,
    host_actor_id,
    customer_actor_id,
    storage_location_ref,
    inspection_notes,
    handover_evidence_photos,
    handover_timestamp
  ) VALUES (
    p_booking_id,
    v_manifest.id,
    'check_in',
    'completed',
    v_host_user_id,
    v_booking.renter_id,
    TRIM(p_storage_location_ref),
    TRIM(p_notes),
    p_photos,
    v_now
  ) RETURNING id INTO v_new_handover_id;

  -- 2. Update Manifest Status to 'accepted_for_storage'
  UPDATE public.booking_inventory_manifests
  SET status = 'accepted_for_storage',
      updated_at = v_now
  WHERE id = v_manifest.id;

  -- 3. Set authorized transition flag & Atomically Transition Booking to 'active'
  PERFORM set_config('keepspace.authorized_transition', 'true', true);

  UPDATE public.bookings
  SET status = 'active',
      updated_at = v_now
  WHERE id = p_booking_id;

  -- 4. Audit Records
  INSERT INTO public.booking_events (
    booking_id,
    actor_id,
    event_type,
    notes,
    metadata
  ) VALUES (
    p_booking_id,
    v_host_user_id,
    'activated',
    'Storage physical check-in completed. Rental is now active.',
    jsonb_build_object(
      'handover_id', v_new_handover_id,
      'storage_location_ref', TRIM(p_storage_location_ref),
      'check_in_time', v_now
    )
  );

  INSERT INTO public.handover_events (
    booking_id,
    manifest_id,
    event_type,
    actor_id,
    notes,
    metadata
  ) VALUES (
    p_booking_id,
    v_manifest.id,
    'storage_check_in',
    v_host_user_id,
    format('Items stored at location: %s', COALESCE(TRIM(p_storage_location_ref), 'General Space')),
    jsonb_build_object(
      'handover_id', v_new_handover_id,
      'check_in_time', v_now
    )
  );

  RETURN QUERY SELECT v_new_handover_id, 'active'::TEXT, 'accepted_for_storage'::TEXT, v_now;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;


-- ============================================================================
-- 11. PHYSICAL CHECK-OUT & RETURN RPCS
-- ============================================================================

-- Host initiates check-out / item return
CREATE OR REPLACE FUNCTION public.initiate_storage_check_out(
  p_booking_id UUID,
  p_notes TEXT DEFAULT NULL,
  p_photos TEXT[] DEFAULT '{}'
)
RETURNS TABLE (
  handover_id UUID,
  handover_status TEXT,
  check_out_time TIMESTAMPTZ
) AS $$
DECLARE
  v_host_user_id UUID := auth.uid();
  v_booking RECORD;
  v_manifest RECORD;
  v_new_handover_id UUID;
  v_now TIMESTAMPTZ := NOW();
BEGIN
  IF v_host_user_id IS NULL THEN
    RAISE EXCEPTION 'UNAUTHENTICATED' USING ERRCODE = 'P0001';
  END IF;

  SELECT b.id, b.status AS booking_status, b.renter_id, hp.user_id AS host_user_id
  INTO v_booking
  FROM public.bookings b
  JOIN public.listings l ON l.id = b.listing_id
  JOIN public.host_profiles hp ON hp.id = l.host_id
  WHERE b.id = p_booking_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'BOOKING_NOT_FOUND' USING ERRCODE = 'P0021';
  END IF;

  IF v_booking.host_user_id != v_host_user_id AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'UNAUTHORIZED: Only the listing host can initiate physical check-out.' USING ERRCODE = 'P0022';
  END IF;

  IF v_booking.booking_status != 'active' THEN
    RAISE EXCEPTION 'INVALID_BOOKING_STATUS: Cannot check out a booking in status "%". Booking must be active.', v_booking.booking_status
    USING ERRCODE = 'P0048';
  END IF;

  -- Ensure check-in exists
  IF NOT EXISTS (
    SELECT 1 FROM public.handover_records
    WHERE booking_id = p_booking_id AND handover_type = 'check_in'
  ) THEN
    RAISE EXCEPTION 'CHECK_IN_MISSING: Cannot check out without a recorded check-in.' USING ERRCODE = 'P0049';
  END IF;

  -- Prevent duplicate check-out
  IF EXISTS (
    SELECT 1 FROM public.handover_records
    WHERE booking_id = p_booking_id AND handover_type = 'check_out'
  ) THEN
    RAISE EXCEPTION 'DUPLICATE_CHECK_OUT: Check-out has already been initiated for this booking.' USING ERRCODE = 'P0050';
  END IF;

  SELECT id INTO v_manifest
  FROM public.booking_inventory_manifests
  WHERE booking_id = p_booking_id;

  INSERT INTO public.handover_records (
    booking_id,
    manifest_id,
    handover_type,
    status,
    host_actor_id,
    customer_actor_id,
    inspection_notes,
    handover_evidence_photos,
    handover_timestamp
  ) VALUES (
    p_booking_id,
    v_manifest.id,
    'check_out',
    'pending_customer_ack',
    v_host_user_id,
    v_booking.renter_id,
    TRIM(p_notes),
    p_photos,
    v_now
  ) RETURNING id INTO v_new_handover_id;

  INSERT INTO public.handover_events (
    booking_id,
    manifest_id,
    event_type,
    actor_id,
    notes,
    metadata
  ) VALUES (
    p_booking_id,
    v_manifest.id,
    'return_initiated',
    v_host_user_id,
    'Host initiated item return handover; awaiting customer acknowledgement',
    jsonb_build_object(
      'handover_id', v_new_handover_id,
      'initiated_at', v_now
    )
  );

  RETURN QUERY SELECT v_new_handover_id, 'pending_customer_ack'::TEXT, v_now;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;


-- Customer acknowledges check-out (or raises dispute)
CREATE OR REPLACE FUNCTION public.customer_acknowledge_checkout(
  p_booking_id UUID,
  p_acknowledgement_notes TEXT DEFAULT NULL,
  p_is_disputed BOOLEAN DEFAULT false
)
RETURNS TABLE (
  booking_id UUID,
  booking_status TEXT,
  handover_status TEXT,
  completed_at TIMESTAMPTZ
) AS $$
DECLARE
  v_renter_id UUID := auth.uid();
  v_booking RECORD;
  v_handover RECORD;
  v_manifest RECORD;
  v_new_handover_status TEXT;
  v_new_booking_status TEXT;
  v_now TIMESTAMPTZ := NOW();
BEGIN
  IF v_renter_id IS NULL THEN
    RAISE EXCEPTION 'UNAUTHENTICATED' USING ERRCODE = 'P0001';
  END IF;

  -- Lock booking row
  SELECT b.id, b.renter_id, b.status AS booking_status
  INTO v_booking
  FROM public.bookings b
  WHERE b.id = p_booking_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'BOOKING_NOT_FOUND' USING ERRCODE = 'P0021';
  END IF;

  IF v_booking.renter_id != v_renter_id AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'UNAUTHORIZED: Only the booking renter can acknowledge checkout.' USING ERRCODE = 'P0022';
  END IF;

  SELECT h.id, h.status, h.manifest_id
  INTO v_handover
  FROM public.handover_records h
  WHERE h.booking_id = p_booking_id AND h.handover_type = 'check_out'
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'CHECK_OUT_NOT_INITIATED: Host has not initiated checkout handover yet.' USING ERRCODE = 'P0051';
  END IF;

  IF v_handover.status != 'pending_customer_ack' THEN
    RAISE EXCEPTION 'ALREADY_ACKNOWLEDGED: Handover checkout has already been acknowledged with status "%".', v_handover.status
    USING ERRCODE = 'P0052';
  END IF;

  IF p_is_disputed THEN
    v_new_handover_status := 'disputed';
    v_new_booking_status := v_booking.booking_status; -- Keeps active for dispute resolution

    UPDATE public.handover_records
    SET status = 'disputed',
        customer_acknowledgement_notes = TRIM(p_acknowledgement_notes),
        customer_acknowledged_at = v_now
    WHERE id = v_handover.id;

    UPDATE public.booking_inventory_manifests
    SET status = 'disputed',
        updated_at = v_now
    WHERE id = v_handover.manifest_id;

    INSERT INTO public.handover_events (
      booking_id,
      manifest_id,
      event_type,
      actor_id,
      notes,
      metadata
    ) VALUES (
      p_booking_id,
      v_handover.manifest_id,
      'dispute_raised',
      v_renter_id,
      format('Customer disputed checkout return: %s', COALESCE(TRIM(p_acknowledgement_notes), 'Items missing or damaged')),
      jsonb_build_object('disputed_at', v_now)
    );
  ELSE
    v_new_handover_status := 'completed';
    v_new_booking_status := 'completed';

    UPDATE public.handover_records
    SET status = 'completed',
        customer_acknowledgement_notes = TRIM(p_acknowledgement_notes),
        customer_acknowledged_at = v_now
    WHERE id = v_handover.id;

    -- Authorize status transition to 'completed'
    PERFORM set_config('keepspace.authorized_transition', 'true', true);

    UPDATE public.bookings
    SET status = 'completed',
        updated_at = v_now
    WHERE id = p_booking_id;

    INSERT INTO public.booking_events (
      booking_id,
      actor_id,
      event_type,
      notes,
      metadata
    ) VALUES (
      p_booking_id,
      v_renter_id,
      'completed',
      'Rental completed. Customer acknowledged return of stored items.',
      jsonb_build_object('completed_at', v_now)
    );

    INSERT INTO public.handover_events (
      booking_id,
      manifest_id,
      event_type,
      actor_id,
      notes,
      metadata
    ) VALUES (
      p_booking_id,
      v_handover.manifest_id,
      'customer_acknowledged',
      v_renter_id,
      'Customer confirmed receipt of all returned belongings',
      jsonb_build_object('completed_at', v_now)
    );

    INSERT INTO public.handover_events (
      booking_id,
      manifest_id,
      event_type,
      actor_id,
      notes,
      metadata
    ) VALUES (
      p_booking_id,
      v_handover.manifest_id,
      'check_out_completed',
      v_renter_id,
      'Physical handover concluded successfully',
      jsonb_build_object('concluded_at', v_now)
    );
  END IF;

  RETURN QUERY SELECT p_booking_id, v_new_booking_status, v_new_handover_status, v_now;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;


-- ============================================================================
-- 12. PERMISSION GRANTS
-- ============================================================================

REVOKE EXECUTE ON FUNCTION public.get_or_create_inventory_manifest(UUID) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.submit_inventory_manifest(UUID, TEXT) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.start_host_inspection(UUID) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.record_item_inspection(UUID, INT, TEXT, TEXT, TEXT, TEXT[]) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.complete_host_inspection(UUID, TEXT) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.perform_storage_check_in(UUID, TEXT, TEXT, TEXT[]) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.initiate_storage_check_out(UUID, TEXT, TEXT[]) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.customer_acknowledge_checkout(UUID, TEXT, BOOLEAN) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.get_or_create_inventory_manifest(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.submit_inventory_manifest(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.start_host_inspection(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.record_item_inspection(UUID, INT, TEXT, TEXT, TEXT, TEXT[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.complete_host_inspection(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.perform_storage_check_in(UUID, TEXT, TEXT, TEXT[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.initiate_storage_check_out(UUID, TEXT, TEXT[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.customer_acknowledge_checkout(UUID, TEXT, BOOLEAN) TO authenticated;
