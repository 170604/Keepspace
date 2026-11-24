-- Migration: 20261115000004_payments_ledger_and_operations.sql
-- Description: Razorpay payments, double-entry financial ledger, reviews, disputes, notifications, and audit logs
-- Target: PostgreSQL 15+ / Supabase

-- 1. Payments Table (Razorpay Orders & Transactions)
CREATE TABLE public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE RESTRICT,
  renter_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  amount_paise BIGINT NOT NULL CHECK (amount_paise > 0),
  currency TEXT NOT NULL DEFAULT 'INR' CHECK (currency = 'INR'),
  
  razorpay_order_id TEXT NOT NULL UNIQUE,
  razorpay_payment_id TEXT UNIQUE,
  razorpay_signature TEXT,
  
  status TEXT NOT NULL DEFAULT 'created' CHECK (
    status IN ('created', 'authorized', 'captured', 'failed', 'refunded')
  ),
  idempotency_key TEXT UNIQUE,
  error_code TEXT,
  error_description TEXT,
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_payments_booking_id ON public.payments(booking_id);
CREATE INDEX idx_payments_renter_id ON public.payments(renter_id);
CREATE INDEX idx_payments_order_id ON public.payments(razorpay_order_id);
CREATE INDEX idx_payments_status ON public.payments(status);

CREATE TRIGGER trigger_payments_updated_at
  BEFORE UPDATE ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 2. Refunds Table
CREATE TABLE public.refunds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id UUID NOT NULL REFERENCES public.payments(id) ON DELETE RESTRICT,
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE RESTRICT,
  amount_paise BIGINT NOT NULL CHECK (amount_paise > 0),
  currency TEXT NOT NULL DEFAULT 'INR' CHECK (currency = 'INR'),
  razorpay_refund_id TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processed', 'failed')),
  reason TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_refunds_payment ON public.refunds(payment_id);
CREATE INDEX idx_refunds_booking ON public.refunds(booking_id);

-- 3. Host Payouts Table
CREATE TABLE public.payouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  host_id UUID NOT NULL REFERENCES public.host_profiles(id) ON DELETE RESTRICT,
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE RESTRICT,
  amount_paise BIGINT NOT NULL CHECK (amount_paise > 0),
  currency TEXT NOT NULL DEFAULT 'INR' CHECK (currency = 'INR'),
  razorpay_payout_id TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'processing', 'completed', 'failed')),
  scheduled_for TIMESTAMPTZ NOT NULL,
  processed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_payouts_host ON public.payouts(host_id);
CREATE INDEX idx_payouts_booking ON public.payouts(booking_id);

-- 4. Immutable Financial Ledger (Double-Entry Bookkeeping)
CREATE TABLE public.ledger_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID REFERENCES public.bookings(id) ON DELETE RESTRICT,
  account_type TEXT NOT NULL CHECK (
    account_type IN ('escrow_deposit', 'host_payable', 'platform_fee', 'gst_liability', 'renter_refund')
  ),
  entry_type TEXT NOT NULL CHECK (entry_type IN ('credit', 'debit')),
  amount_paise BIGINT NOT NULL CHECK (amount_paise > 0),
  currency TEXT NOT NULL DEFAULT 'INR' CHECK (currency = 'INR'),
  description TEXT NOT NULL,
  reference_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_ledger_booking ON public.ledger_entries(booking_id);
CREATE INDEX idx_ledger_account ON public.ledger_entries(account_type);

-- 5. Webhook Events (Deduplication & Idempotent Auditing)
CREATE TABLE public.webhook_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id TEXT NOT NULL UNIQUE,
  event_type TEXT NOT NULL,
  payload JSONB NOT NULL,
  status TEXT NOT NULL DEFAULT 'received' CHECK (status IN ('received', 'processed', 'ignored', 'failed')),
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  processed_at TIMESTAMPTZ
);

CREATE INDEX idx_webhook_events_id ON public.webhook_events(event_id);
CREATE INDEX idx_webhook_events_status ON public.webhook_events(status);

-- 6. Reviews & Ratings
CREATE TABLE public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL UNIQUE REFERENCES public.bookings(id) ON DELETE RESTRICT,
  author_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  listing_id UUID NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  cleanliness_rating INT CHECK (cleanliness_rating BETWEEN 1 AND 5),
  security_rating INT CHECK (security_rating BETWEEN 1 AND 5),
  accessibility_rating INT CHECK (accessibility_rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL,
  host_reply TEXT,
  is_public BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_reviews_listing ON public.reviews(listing_id);
CREATE INDEX idx_reviews_author ON public.reviews(author_id);

CREATE TRIGGER trigger_reviews_updated_at
  BEFORE UPDATE ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Trigger to recalculate host average rating upon new review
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
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trigger_review_aggregate
  AFTER INSERT OR UPDATE ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.recalculate_host_rating();

-- 7. Disputes Table
CREATE TABLE public.disputes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE RESTRICT,
  raised_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  dispute_category TEXT NOT NULL CHECK (
    dispute_category IN ('damaged_goods', 'unauthorized_access', 'host_unresponsive', 'space_mismatch', 'overstay', 'billing', 'other')
  ),
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'under_investigation', 'resolved', 'closed')),
  evidence_urls TEXT[] DEFAULT ARRAY[]::TEXT[],
  resolution_notes TEXT,
  resolved_by UUID REFERENCES auth.users(id),
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_disputes_booking ON public.disputes(booking_id);
CREATE INDEX idx_disputes_status ON public.disputes(status);

CREATE TRIGGER trigger_disputes_updated_at
  BEFORE UPDATE ON public.disputes
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 8. Transactional Notifications (Web & Mobile Push Targets)
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  notification_type TEXT NOT NULL,
  resource_type TEXT,
  resource_id TEXT,
  data JSONB DEFAULT '{}'::jsonb,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX idx_notifications_unread ON public.notifications(user_id, is_read);

-- 9. Immutable Administrative Audit Logs
CREATE TABLE public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id TEXT NOT NULL,
  ip_address TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_actor ON public.audit_logs(actor_id);
CREATE INDEX idx_audit_logs_created ON public.audit_logs(created_at);
CREATE INDEX idx_audit_logs_resource ON public.audit_logs(resource_type, resource_id);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.refunds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ledger_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.webhook_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.disputes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Payments: Viewable by the renter or admin
CREATE POLICY "Payments viewable by renter or admin"
  ON public.payments FOR SELECT
  TO authenticated
  USING (renter_id = auth.uid() OR public.is_admin());

-- Refunds: Viewable by booking renter or admin
CREATE POLICY "Refunds viewable by booking parties or admin"
  ON public.refunds FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.bookings b
      WHERE b.id = refunds.booking_id AND (b.renter_id = auth.uid() OR public.is_admin())
    )
  );

-- Payouts: Viewable by host or admin
CREATE POLICY "Payouts viewable by host or admin"
  ON public.payouts FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.host_profiles hp
      WHERE hp.id = payouts.host_id AND (hp.user_id = auth.uid() OR public.is_admin())
    )
  );

-- Ledger Entries: Privileged internal records, viewable ONLY by administrators
CREATE POLICY "Ledger entries viewable only by admin"
  ON public.ledger_entries FOR SELECT
  TO authenticated
  USING (public.is_admin());

-- Webhook Events: Internal service records, viewable ONLY by administrators
CREATE POLICY "Webhook events viewable only by admin"
  ON public.webhook_events FOR SELECT
  TO authenticated
  USING (public.is_admin());

-- Reviews: Public read for published reviews
CREATE POLICY "Reviews viewable by everyone"
  ON public.reviews FOR SELECT
  USING (is_public = true);

-- Reviews: Insertable by renter of completed booking
CREATE POLICY "Renters can review completed bookings"
  ON public.reviews FOR INSERT
  TO authenticated
  WITH CHECK (
    author_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.bookings b
      WHERE b.id = reviews.booking_id
        AND b.renter_id = auth.uid()
        AND b.status = 'completed'
    )
  );

-- Reviews: Host can update host_reply
CREATE POLICY "Hosts can reply to reviews"
  ON public.reviews FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.listings l
      JOIN public.host_profiles hp ON hp.id = l.host_id
      WHERE l.id = reviews.listing_id AND hp.user_id = auth.uid()
    )
    OR public.is_admin()
  );

-- Disputes: Viewable by involved parties or admin
CREATE POLICY "Disputes viewable by parties or admin"
  ON public.disputes FOR SELECT
  TO authenticated
  USING (
    raised_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.bookings b
      JOIN public.listings l ON l.id = b.listing_id
      JOIN public.host_profiles hp ON hp.id = l.host_id
      WHERE b.id = disputes.booking_id AND (hp.user_id = auth.uid() OR b.renter_id = auth.uid())
    )
    OR public.is_admin()
  );

-- Disputes: Insertable by booking parties
CREATE POLICY "Parties can raise disputes"
  ON public.disputes FOR INSERT
  TO authenticated
  WITH CHECK (
    raised_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.bookings b
      WHERE b.id = disputes.booking_id AND b.renter_id = auth.uid()
    )
  );

-- Disputes: Moderated by admins
CREATE POLICY "Admins can update disputes"
  ON public.disputes FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Notifications: Strictly private to recipient
CREATE POLICY "Users can view own notifications"
  ON public.notifications FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can mark own notifications read"
  ON public.notifications FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Audit Logs: Viewable only by admins
CREATE POLICY "Audit logs viewable only by admin"
  ON public.audit_logs FOR SELECT
  TO authenticated
  USING (public.is_admin());
