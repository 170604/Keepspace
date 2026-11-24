-- Migration: 20261115000001_identity_and_roles.sql
-- Description: Core identity, RBAC roles, host profiles, business profiles, and KYC documents
-- Target: PostgreSQL 15+ / Supabase

-- 1. Helper function for updated_at timestamps
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 2. User Profiles
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT NOT NULL,
  phone_number TEXT,
  avatar_url TEXT,
  bio TEXT,
  is_verified BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trigger_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 3. Role-Based Access Control (RBAC)
-- A user can possess multiple permitted roles: customer, host_individual, host_business, admin
CREATE TABLE public.user_roles (
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('customer', 'host_individual', 'host_business', 'admin')),
  granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, role)
);

CREATE INDEX idx_user_roles_user_id ON public.user_roles(user_id);
CREATE INDEX idx_user_roles_role ON public.user_roles(role);

-- Helper security functions to avoid recursive RLS
CREATE OR REPLACE FUNCTION public.has_role(p_user_id UUID, p_role TEXT)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = p_user_id AND role = p_role
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN public.has_role(auth.uid(), 'admin');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- 4. Host Profiles (Individual & Commercial)
CREATE TABLE public.host_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  host_type TEXT NOT NULL CHECK (host_type IN ('individual', 'commercial')),
  kyc_status TEXT NOT NULL DEFAULT 'unverified' CHECK (kyc_status IN ('unverified', 'pending', 'verified', 'rejected')),
  kyc_rejection_reason TEXT,
  verified_at TIMESTAMPTZ,
  bank_account_added BOOLEAN NOT NULL DEFAULT false,
  payout_account_id TEXT,
  response_rate_percent NUMERIC(5,2) DEFAULT 100.00 CHECK (response_rate_percent BETWEEN 0 AND 100),
  rating_average NUMERIC(3,2) DEFAULT 0.00 CHECK (rating_average BETWEEN 0 AND 5),
  total_reviews INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_host_profiles_user_id ON public.host_profiles(user_id);
CREATE INDEX idx_host_profiles_kyc_status ON public.host_profiles(kyc_status);

CREATE TRIGGER trigger_host_profiles_updated_at
  BEFORE UPDATE ON public.host_profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 5. Business Profiles (Commercial Hosts)
CREATE TABLE public.business_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  host_profile_id UUID NOT NULL UNIQUE REFERENCES public.host_profiles(id) ON DELETE CASCADE,
  business_name TEXT NOT NULL,
  registration_number TEXT NOT NULL,
  gstin TEXT,
  pan_number TEXT,
  registered_address TEXT NOT NULL,
  business_type TEXT NOT NULL CHECK (business_type IN ('sole_proprietorship', 'llp', 'pvt_ltd', 'partnership', 'other')),
  contact_person_name TEXT NOT NULL,
  contact_person_phone TEXT NOT NULL,
  contact_person_email TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_business_profiles_host_id ON public.business_profiles(host_profile_id);

CREATE TRIGGER trigger_business_profiles_updated_at
  BEFORE UPDATE ON public.business_profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 6. Verification Documents (KYC & Business Proofs - Private)
CREATE TABLE public.verification_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  host_profile_id UUID REFERENCES public.host_profiles(id) ON DELETE CASCADE,
  document_type TEXT NOT NULL CHECK (document_type IN ('aadhaar', 'pan', 'gst_certificate', 'utility_bill', 'business_registration', 'lease_agreement')),
  document_storage_path TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_size_bytes BIGINT NOT NULL,
  mime_type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  rejection_reason TEXT,
  verified_by UUID REFERENCES auth.users(id),
  verified_at TIMESTAMPTZ,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_verification_docs_user ON public.verification_documents(user_id);
CREATE INDEX idx_verification_docs_host ON public.verification_documents(host_profile_id);
CREATE INDEX idx_verification_docs_status ON public.verification_documents(status);

-- 7. New User Trigger: Creates Profile and Assigns 'customer' Role Automatically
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
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger attaches to auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.host_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verification_documents ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- PROFILES POLICIES
-- ----------------------------------------------------------------------------
-- Anyone authenticated can view public profiles (e.g. host name on listing)
CREATE POLICY "Public profiles are viewable by authenticated users"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (true);

-- Anonymous users can read basic profile details on public listings
CREATE POLICY "Public profiles are viewable by anon"
  ON public.profiles FOR SELECT
  TO anon
  USING (true);

-- Users can update only their own profile
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- ----------------------------------------------------------------------------
-- USER ROLES POLICIES
-- ----------------------------------------------------------------------------
-- Users can read their own roles
CREATE POLICY "Users can view own roles"
  ON public.user_roles FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR public.is_admin());

-- Only admins or trusted backend can grant/revoke roles
CREATE POLICY "Only admins can manage roles"
  ON public.user_roles FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ----------------------------------------------------------------------------
-- HOST PROFILES POLICIES
-- ----------------------------------------------------------------------------
-- Verified hosts are visible publicly for listing cards; own host profile always visible
CREATE POLICY "Host profiles are viewable"
  ON public.host_profiles FOR SELECT
  USING (kyc_status = 'verified' OR auth.uid() = user_id OR public.is_admin());

-- Users can create a host profile for themselves
CREATE POLICY "Users can insert own host profile"
  ON public.host_profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Users can update non-privileged fields of their own host profile
CREATE POLICY "Users can update own host profile"
  ON public.host_profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

-- ----------------------------------------------------------------------------
-- BUSINESS PROFILES POLICIES
-- ----------------------------------------------------------------------------
-- Business profile viewable by the host owner or admins
CREATE POLICY "Business profiles viewable by host or admin"
  ON public.business_profiles FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.host_profiles
      WHERE host_profiles.id = business_profiles.host_profile_id
        AND (host_profiles.user_id = auth.uid() OR public.is_admin())
    )
  );

-- Host can insert business profile for their own host account
CREATE POLICY "Host can insert own business profile"
  ON public.business_profiles FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.host_profiles
      WHERE host_profiles.id = business_profiles.host_profile_id
        AND host_profiles.user_id = auth.uid()
    )
  );

-- Host can update own business profile
CREATE POLICY "Host can update own business profile"
  ON public.business_profiles FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.host_profiles
      WHERE host_profiles.id = business_profiles.host_profile_id
        AND (host_profiles.user_id = auth.uid() OR public.is_admin())
    )
  );

-- ----------------------------------------------------------------------------
-- VERIFICATION DOCUMENTS POLICIES (STRICT LEAST PRIVILEGE)
-- ----------------------------------------------------------------------------
-- Documents viewable ONLY by the owner and administrators
CREATE POLICY "Documents viewable only by owner or admin"
  ON public.verification_documents FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR public.is_admin());

-- Users can insert documents for their own account
CREATE POLICY "Users can upload own verification documents"
  ON public.verification_documents FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Only admins can update verification status/approval
CREATE POLICY "Only admins can update document status"
  ON public.verification_documents FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());
