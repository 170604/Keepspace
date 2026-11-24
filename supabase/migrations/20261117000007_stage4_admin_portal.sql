-- Migration: 20261117000007_stage4_admin_portal.sql
-- Description: Administrative Operations, Host Verification, Listing Moderation, Audit Logging, and Dashboard Stats
-- Target: PostgreSQL 15+ / Supabase

-- ============================================================================
-- 1. AUDIT LOGS POLICY EXTENSION
-- Allow verified administrators to insert audit log records
-- (UPDATE and DELETE are already permanently blocked by trigger_audit_logs_immutable)
-- ============================================================================

DROP POLICY IF EXISTS "Admins can insert audit logs" ON public.audit_logs;
CREATE POLICY "Admins can insert audit logs"
  ON public.audit_logs FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

-- Reusable RPC to record audit logs securely
CREATE OR REPLACE FUNCTION public.admin_record_audit_log(
  p_action TEXT,
  p_resource_type TEXT,
  p_resource_id TEXT,
  p_metadata JSONB DEFAULT '{}'::jsonb
)
RETURNS UUID AS $$
DECLARE
  v_admin_id UUID := auth.uid();
  v_log_id UUID;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'UNAUTHORIZED: Administrative privileges required to write audit records.'
    USING ERRCODE = 'P0008';
  END IF;

  INSERT INTO public.audit_logs (
    actor_id,
    action,
    resource_type,
    resource_id,
    ip_address,
    metadata
  ) VALUES (
    v_admin_id,
    p_action,
    p_resource_type,
    p_resource_id,
    NULL,
    COALESCE(p_metadata, '{}'::jsonb)
  ) RETURNING id INTO v_log_id;

  RETURN v_log_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;


-- ============================================================================
-- 2. ATOMIC HOST VERIFICATION WORKFLOW (ADMIN REVIEW)
-- Handles atomic host verification approval and rejection with audit logging
-- Prevents host self-approval and mandates rejection reasons.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.admin_verify_host_kyc(
  p_host_id UUID,
  p_decision TEXT,
  p_rejection_reason TEXT DEFAULT NULL
)
RETURNS TABLE (
  host_id UUID,
  new_kyc_status TEXT,
  verified_at TIMESTAMPTZ,
  audit_log_id UUID
) AS $$
DECLARE
  v_admin_id UUID := auth.uid();
  v_host_user_id UUID;
  v_host_type TEXT;
  v_current_status TEXT;
  v_new_status TEXT;
  v_verified_at TIMESTAMPTZ := NULL;
  v_audit_id UUID;
BEGIN
  -- 1. Verify administrative privileges
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'UNAUTHORIZED: Only verified administrators can review host verification.'
    USING ERRCODE = 'P0008';
  END IF;

  -- 2. Validate decision argument
  IF p_decision NOT IN ('approved', 'rejected') THEN
    RAISE EXCEPTION 'INVALID_DECISION: Decision must be either "approved" or "rejected".'
    USING ERRCODE = 'P0002';
  END IF;

  -- 3. Lock host profile row and verify existence
  SELECT user_id, host_type, kyc_status
  INTO v_host_user_id, v_host_type, v_current_status
  FROM public.host_profiles
  WHERE id = p_host_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'HOST_NOT_FOUND: Host profile % does not exist.', p_host_id
    USING ERRCODE = 'P0003';
  END IF;

  -- 4. Anti-Self-Approval: Admin cannot approve or reject their own host profile
  IF v_host_user_id = v_admin_id THEN
    RAISE EXCEPTION 'CANNOT_SELF_VERIFY: Administrators are strictly forbidden from approving or modifying their own host verification.'
    USING ERRCODE = 'P0004';
  END IF;

  -- 5. Process decision
  IF p_decision = 'approved' THEN
    v_new_status := 'verified';
    v_verified_at := NOW();

    -- Update host profile
    UPDATE public.host_profiles
    SET kyc_status = 'verified',
        verified_at = v_verified_at,
        kyc_rejection_reason = NULL,
        updated_at = NOW()
    WHERE id = p_host_id;

    -- Update user profile verification flag
    UPDATE public.profiles
    SET is_verified = true,
        updated_at = NOW()
    WHERE id = v_host_user_id;

    -- Update all pending verification documents for this host
    UPDATE public.verification_documents
    SET status = 'approved',
        verified_by = v_admin_id,
        verified_at = v_verified_at,
        rejection_reason = NULL
    WHERE host_profile_id = p_host_id;

    -- Record immutable audit log
    INSERT INTO public.audit_logs (
      actor_id,
      action,
      resource_type,
      resource_id,
      metadata
    ) VALUES (
      v_admin_id,
      'host_kyc_approved',
      'host_profile',
      p_host_id::TEXT,
      jsonb_build_object(
        'host_user_id', v_host_user_id,
        'host_type', v_host_type,
        'previous_status', v_current_status,
        'reviewed_at', v_verified_at
      )
    ) RETURNING id INTO v_audit_id;

  ELSE
    -- Rejection requires mandatory non-empty reason
    IF p_rejection_reason IS NULL OR TRIM(p_rejection_reason) = '' OR LENGTH(TRIM(p_rejection_reason)) < 5 THEN
      RAISE EXCEPTION 'REJECTION_REASON_REQUIRED: A meaningful rejection reason of at least 5 characters must be provided.'
      USING ERRCODE = 'P0002';
    END IF;

    v_new_status := 'rejected';

    -- Update host profile
    UPDATE public.host_profiles
    SET kyc_status = 'rejected',
        kyc_rejection_reason = TRIM(p_rejection_reason),
        verified_at = NULL,
        updated_at = NOW()
    WHERE id = p_host_id;

    -- Update user profile verification flag
    UPDATE public.profiles
    SET is_verified = false,
        updated_at = NOW()
    WHERE id = v_host_user_id;

    -- Update all pending verification documents for this host
    UPDATE public.verification_documents
    SET status = 'rejected',
        rejection_reason = TRIM(p_rejection_reason),
        verified_by = v_admin_id,
        verified_at = NOW()
    WHERE host_profile_id = p_host_id;

    -- Record immutable audit log
    INSERT INTO public.audit_logs (
      actor_id,
      action,
      resource_type,
      resource_id,
      metadata
    ) VALUES (
      v_admin_id,
      'host_kyc_rejected',
      'host_profile',
      p_host_id::TEXT,
      jsonb_build_object(
        'host_user_id', v_host_user_id,
        'host_type', v_host_type,
        'previous_status', v_current_status,
        'rejection_reason', TRIM(p_rejection_reason),
        'reviewed_at', NOW()
      )
    ) RETURNING id INTO v_audit_id;

  END IF;

  RETURN QUERY SELECT p_host_id, v_new_status, v_verified_at, v_audit_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;


-- ============================================================================
-- 3. ATOMIC LISTING MODERATION WORKFLOW (ADMIN REVIEW)
-- Handles approval, rejection, and suspension of listings with audit logging
-- Prevents host self-approval and verifies host KYC before publication.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.admin_moderate_listing(
  p_listing_id UUID,
  p_action TEXT,
  p_reason TEXT DEFAULT NULL
)
RETURNS TABLE (
  listing_id UUID,
  new_status TEXT,
  moderation_notes TEXT,
  audit_log_id UUID
) AS $$
DECLARE
  v_admin_id UUID := auth.uid();
  v_host_id UUID;
  v_host_user_id UUID;
  v_host_kyc TEXT;
  v_current_status TEXT;
  v_new_status TEXT;
  v_notes TEXT := NULL;
  v_audit_id UUID;
BEGIN
  -- 1. Verify administrative privileges
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'UNAUTHORIZED: Only verified administrators can moderate listings.'
    USING ERRCODE = 'P0008';
  END IF;

  -- 2. Validate action argument
  IF p_action NOT IN ('approve', 'reject', 'suspend') THEN
    RAISE EXCEPTION 'INVALID_ACTION: Action must be "approve", "reject", or "suspend".'
    USING ERRCODE = 'P0002';
  END IF;

  -- 3. Lock listing row and join host profile
  SELECT l.host_id, hp.user_id, hp.kyc_status, l.status
  INTO v_host_id, v_host_user_id, v_host_kyc, v_current_status
  FROM public.listings l
  JOIN public.host_profiles hp ON hp.id = l.host_id
  WHERE l.id = p_listing_id
  FOR UPDATE OF l;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'LISTING_NOT_FOUND: Listing % does not exist.', p_listing_id
    USING ERRCODE = 'P0003';
  END IF;

  -- 4. Anti-Self-Moderation: Admin cannot approve/moderate their own listings
  IF v_host_user_id = v_admin_id THEN
    RAISE EXCEPTION 'CANNOT_SELF_MODERATE: Administrators are strictly forbidden from approving or moderating their own listings.'
    USING ERRCODE = 'P0004';
  END IF;

  -- 5. Process moderation action
  IF p_action = 'approve' THEN
    -- Host MUST have verified KYC to publish a listing
    IF v_host_kyc != 'verified' THEN
      RAISE EXCEPTION 'UNVERIFIED_HOST: Cannot approve listing. Host KYC status is "%". Host must be verified first.', v_host_kyc
      USING ERRCODE = 'P0010';
    END IF;

    v_new_status := 'published';
    v_notes := NULL;

    UPDATE public.listings
    SET status = 'published',
        moderation_notes = NULL,
        updated_at = NOW()
    WHERE id = p_listing_id;

    -- Record audit log
    INSERT INTO public.audit_logs (
      actor_id,
      action,
      resource_type,
      resource_id,
      metadata
    ) VALUES (
      v_admin_id,
      'listing_approved',
      'listing',
      p_listing_id::TEXT,
      jsonb_build_object(
        'host_id', v_host_id,
        'previous_status', v_current_status,
        'new_status', 'published'
      )
    ) RETURNING id INTO v_audit_id;

  ELSIF p_action = 'reject' THEN
    IF p_reason IS NULL OR TRIM(p_reason) = '' OR LENGTH(TRIM(p_reason)) < 5 THEN
      RAISE EXCEPTION 'REASON_REQUIRED: A rejection reason of at least 5 characters must be provided.'
      USING ERRCODE = 'P0002';
    END IF;

    v_new_status := 'draft';
    v_notes := TRIM(p_reason);

    UPDATE public.listings
    SET status = 'draft',
        moderation_notes = v_notes,
        updated_at = NOW()
    WHERE id = p_listing_id;

    -- Record audit log
    INSERT INTO public.audit_logs (
      actor_id,
      action,
      resource_type,
      resource_id,
      metadata
    ) VALUES (
      v_admin_id,
      'listing_rejected',
      'listing',
      p_listing_id::TEXT,
      jsonb_build_object(
        'host_id', v_host_id,
        'previous_status', v_current_status,
        'rejection_reason', v_notes
      )
    ) RETURNING id INTO v_audit_id;

  ELSE -- suspend
    IF p_reason IS NULL OR TRIM(p_reason) = '' OR LENGTH(TRIM(p_reason)) < 5 THEN
      RAISE EXCEPTION 'REASON_REQUIRED: A suspension reason of at least 5 characters must be provided.'
      USING ERRCODE = 'P0002';
    END IF;

    v_new_status := 'unlisted';
    v_notes := TRIM(p_reason);

    UPDATE public.listings
    SET status = 'unlisted',
        moderation_notes = v_notes,
        updated_at = NOW()
    WHERE id = p_listing_id;

    -- Record audit log
    INSERT INTO public.audit_logs (
      actor_id,
      action,
      resource_type,
      resource_id,
      metadata
    ) VALUES (
      v_admin_id,
      'listing_suspended',
      'listing',
      p_listing_id::TEXT,
      jsonb_build_object(
        'host_id', v_host_id,
        'previous_status', v_current_status,
        'suspension_reason', v_notes
      )
    ) RETURNING id INTO v_audit_id;

  END IF;

  RETURN QUERY SELECT p_listing_id, v_new_status, v_notes, v_audit_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;


-- ============================================================================
-- 4. DISPUTE RESOLUTION WORKFLOW (ADMIN REVIEW)
-- Allows administrators to update dispute status and resolution notes with audit log
-- ============================================================================

CREATE OR REPLACE FUNCTION public.admin_resolve_dispute(
  p_dispute_id UUID,
  p_status TEXT,
  p_resolution_notes TEXT
)
RETURNS TABLE (
  dispute_id UUID,
  new_status TEXT,
  resolved_at TIMESTAMPTZ,
  audit_log_id UUID
) AS $$
DECLARE
  v_admin_id UUID := auth.uid();
  v_booking_id UUID;
  v_raised_by UUID;
  v_resolved_at TIMESTAMPTZ := NULL;
  v_audit_id UUID;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'UNAUTHORIZED: Only verified administrators can resolve disputes.'
    USING ERRCODE = 'P0008';
  END IF;

  IF p_status NOT IN ('under_investigation', 'resolved', 'closed') THEN
    RAISE EXCEPTION 'INVALID_STATUS: Status must be "under_investigation", "resolved", or "closed".'
    USING ERRCODE = 'P0002';
  END IF;

  IF p_resolution_notes IS NULL OR TRIM(p_resolution_notes) = '' THEN
    RAISE EXCEPTION 'RESOLUTION_NOTES_REQUIRED: Resolution notes cannot be empty.'
    USING ERRCODE = 'P0002';
  END IF;

  SELECT booking_id, raised_by
  INTO v_booking_id, v_raised_by
  FROM public.disputes
  WHERE id = p_dispute_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'DISPUTE_NOT_FOUND: Dispute % does not exist.', p_dispute_id
    USING ERRCODE = 'P0003';
  END IF;

  IF p_status IN ('resolved', 'closed') THEN
    v_resolved_at := NOW();
  END IF;

  UPDATE public.disputes
  SET status = p_status,
      resolution_notes = TRIM(p_resolution_notes),
      resolved_by = v_admin_id,
      resolved_at = v_resolved_at,
      updated_at = NOW()
  WHERE id = p_dispute_id;

  -- Record audit log
  INSERT INTO public.audit_logs (
    actor_id,
    action,
    resource_type,
    resource_id,
    metadata
  ) VALUES (
    v_admin_id,
    'dispute_' || p_status,
    'dispute',
    p_dispute_id::TEXT,
    jsonb_build_object(
      'booking_id', v_booking_id,
      'raised_by', v_raised_by,
      'resolution_notes', TRIM(p_resolution_notes)
    )
  ) RETURNING id INTO v_audit_id;

  RETURN QUERY SELECT p_dispute_id, p_status, v_resolved_at, v_audit_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;


-- ============================================================================
-- 5. REAL DATABASE-BACKED DASHBOARD STATISTICS RPC
-- Single round-trip aggregation of real database metrics
-- ============================================================================

CREATE OR REPLACE FUNCTION public.admin_get_dashboard_stats()
RETURNS JSONB AS $$
DECLARE
  v_total_users BIGINT;
  v_individual_hosts BIGINT;
  v_commercial_hosts BIGINT;
  v_verified_hosts BIGINT;
  v_pending_hosts BIGINT;
  v_rejected_hosts BIGINT;
  v_total_listings BIGINT;
  v_published_listings BIGINT;
  v_pending_listings BIGINT;
  v_unlisted_listings BIGINT;
  v_draft_listings BIGINT;
  v_open_disputes BIGINT;
  v_total_categories BIGINT;
  v_total_audit_logs BIGINT;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'UNAUTHORIZED: Administrative privileges required to read system statistics.'
    USING ERRCODE = 'P0008';
  END IF;

  SELECT COUNT(*) INTO v_total_users FROM public.profiles;
  SELECT COUNT(*) INTO v_individual_hosts FROM public.host_profiles WHERE host_type = 'individual';
  SELECT COUNT(*) INTO v_commercial_hosts FROM public.host_profiles WHERE host_type = 'commercial';
  SELECT COUNT(*) INTO v_verified_hosts FROM public.host_profiles WHERE kyc_status = 'verified';
  SELECT COUNT(*) INTO v_pending_hosts FROM public.host_profiles WHERE kyc_status = 'pending';
  SELECT COUNT(*) INTO v_rejected_hosts FROM public.host_profiles WHERE kyc_status = 'rejected';

  SELECT COUNT(*) INTO v_total_listings FROM public.listings;
  SELECT COUNT(*) INTO v_published_listings FROM public.listings WHERE status = 'published';
  SELECT COUNT(*) INTO v_pending_listings FROM public.listings WHERE status = 'pending_approval';
  SELECT COUNT(*) INTO v_unlisted_listings FROM public.listings WHERE status = 'unlisted';
  SELECT COUNT(*) INTO v_draft_listings FROM public.listings WHERE status = 'draft';

  SELECT COUNT(*) INTO v_open_disputes FROM public.disputes WHERE status IN ('open', 'under_investigation');
  SELECT COUNT(*) INTO v_total_categories FROM public.storage_categories;
  SELECT COUNT(*) INTO v_total_audit_logs FROM public.audit_logs;

  RETURN jsonb_build_object(
    'total_users', v_total_users,
    'individual_hosts', v_individual_hosts,
    'commercial_hosts', v_commercial_hosts,
    'verified_hosts', v_verified_hosts,
    'pending_hosts', v_pending_hosts,
    'rejected_hosts', v_rejected_hosts,
    'total_listings', v_total_listings,
    'published_listings', v_published_listings,
    'pending_listings', v_pending_listings,
    'unlisted_listings', v_unlisted_listings,
    'draft_listings', v_draft_listings,
    'open_disputes', v_open_disputes,
    'total_categories', v_total_categories,
    'total_audit_logs', v_total_audit_logs
  );
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, pg_temp;


-- ============================================================================
-- 6. RPC EXECUTION PERMISSIONS
-- ============================================================================

REVOKE EXECUTE ON FUNCTION public.admin_record_audit_log(TEXT, TEXT, TEXT, JSONB) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.admin_verify_host_kyc(UUID, TEXT, TEXT) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.admin_moderate_listing(UUID, TEXT, TEXT) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.admin_resolve_dispute(UUID, TEXT, TEXT) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.admin_get_dashboard_stats() FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.admin_record_audit_log(TEXT, TEXT, TEXT, JSONB) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.admin_verify_host_kyc(UUID, TEXT, TEXT) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.admin_moderate_listing(UUID, TEXT, TEXT) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.admin_resolve_dispute(UUID, TEXT, TEXT) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.admin_get_dashboard_stats() TO authenticated, service_role;
