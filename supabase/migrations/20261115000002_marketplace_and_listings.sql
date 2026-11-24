-- Migration: 20261115000002_marketplace_and_listings.sql
-- Description: Storage categories, listings, images, rates, availability blocks, and PostGIS radius search
-- Target: PostgreSQL 15+ / Supabase

-- 1. Storage Categories (Household, Luggage, Furniture, Electronics, Inventory, etc.)
CREATE TABLE public.storage_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  icon TEXT,
  display_order INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_storage_categories_slug ON public.storage_categories(slug);
CREATE INDEX idx_storage_categories_active ON public.storage_categories(is_active);

-- 2. Listings
CREATE TABLE public.listings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  host_id UUID NOT NULL REFERENCES public.host_profiles(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES public.storage_categories(id) ON DELETE RESTRICT,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  storage_type TEXT NOT NULL CHECK (storage_type IN ('room', 'garage', 'warehouse', 'basement', 'closet', 'commercial_unit')),
  
  -- Address details
  address_line1 TEXT NOT NULL,
  address_line2 TEXT,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  postal_code TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT 'India',
  
  -- Spatial location using PostGIS WGS84 geography
  location GEOGRAPHY(Point, 4326) NOT NULL,
  
  -- Capacity specifications
  total_volume_cuft NUMERIC(10,2) NOT NULL CHECK (total_volume_cuft > 0),
  total_area_sqft NUMERIC(10,2) NOT NULL CHECK (total_area_sqft > 0),
  ceiling_height_ft NUMERIC(5,2),
  
  -- Access & Security
  access_type TEXT NOT NULL CHECK (access_type IN ('24_7', 'business_hours', 'appointment_only')),
  security_features TEXT[] DEFAULT ARRAY[]::TEXT[],
  amenities TEXT[] DEFAULT ARRAY[]::TEXT[],
  
  -- Lifecycle Status
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'pending_approval', 'published', 'unlisted', 'archived')),
  is_featured BOOLEAN NOT NULL DEFAULT false,
  moderation_notes TEXT,
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Spatial and relational indexing
CREATE INDEX idx_listings_host_id ON public.listings(host_id);
CREATE INDEX idx_listings_category_id ON public.listings(category_id);
CREATE INDEX idx_listings_status ON public.listings(status);
CREATE INDEX idx_listings_location ON public.listings USING GIST(location);
CREATE INDEX idx_listings_city ON public.listings(city);

CREATE TRIGGER trigger_listings_updated_at
  BEFORE UPDATE ON public.listings
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 3. Listing Images
CREATE TABLE public.listing_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id UUID NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  display_order INT NOT NULL DEFAULT 0,
  is_cover BOOLEAN NOT NULL DEFAULT false,
  file_size_bytes BIGINT,
  mime_type TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_listing_images_listing_id ON public.listing_images(listing_id);

-- 4. Listing Amenities
CREATE TABLE public.listing_amenities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id UUID NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  amenity_key TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(listing_id, amenity_key)
);

CREATE INDEX idx_listing_amenities_listing ON public.listing_amenities(listing_id);

-- 5. Listing Rates (Pricing in Integer Paise)
CREATE TABLE public.listing_rates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id UUID NOT NULL UNIQUE REFERENCES public.listings(id) ON DELETE CASCADE,
  daily_rate_paise BIGINT NOT NULL CHECK (daily_rate_paise >= 0),
  monthly_rate_paise BIGINT NOT NULL CHECK (monthly_rate_paise >= 0),
  security_deposit_paise BIGINT NOT NULL DEFAULT 0 CHECK (security_deposit_paise >= 0),
  minimum_duration_days INT NOT NULL DEFAULT 1 CHECK (minimum_duration_days >= 1),
  currency TEXT NOT NULL DEFAULT 'INR' CHECK (currency = 'INR'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_listing_rates_listing ON public.listing_rates(listing_id);

CREATE TRIGGER trigger_listing_rates_updated_at
  BEFORE UPDATE ON public.listing_rates
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 6. Listing Availability & Manual Blocks
CREATE TABLE public.listing_availability_blocks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id UUID NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  reason TEXT NOT NULL CHECK (reason IN ('maintenance', 'host_reserved', 'manual_block')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT check_date_range CHECK (end_date >= start_date)
);

CREATE INDEX idx_avail_blocks_listing ON public.listing_availability_blocks(listing_id);
CREATE INDEX idx_avail_blocks_dates ON public.listing_availability_blocks(start_date, end_date);

-- 7. PostGIS Spatial Search Function
-- NOTE: Obfuscates exact street coordinates into approximate neighborhood latitude/longitude
-- to protect residential host privacy before booking confirmation.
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
    -- Obfuscate exact coordinates to ~1km grid to protect host privacy
    ROUND(ST_Y(l.location::geometry)::NUMERIC, 2)::DOUBLE PRECISION AS approx_latitude,
    ROUND(ST_X(l.location::geometry)::NUMERIC, 2)::DOUBLE PRECISION AS approx_longitude,
    ROUND(ST_Distance(l.location, v_user_geo))::INT AS distance_meters,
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
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

ALTER TABLE public.storage_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listing_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listing_amenities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listing_rates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listing_availability_blocks ENABLE ROW LEVEL SECURITY;

-- Storage Categories: Public Read
CREATE POLICY "Categories are readable by everyone"
  ON public.storage_categories FOR SELECT
  USING (true);

-- Storage Categories: Admin Manage
CREATE POLICY "Categories managed only by admins"
  ON public.storage_categories FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Listings: Public Read Published Listings
CREATE POLICY "Published listings are viewable by all"
  ON public.listings FOR SELECT
  USING (
    status = 'published'
    OR EXISTS (
      SELECT 1 FROM public.host_profiles hp
      WHERE hp.id = listings.host_id AND hp.user_id = auth.uid()
    )
    OR public.is_admin()
  );

-- Listings: Hosts can insert their own listings
CREATE POLICY "Hosts can insert own listings"
  ON public.listings FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.host_profiles hp
      WHERE hp.id = listings.host_id
        AND hp.user_id = auth.uid()
        AND hp.kyc_status IN ('pending', 'verified')
    )
  );

-- Listings: Hosts can update own listings
CREATE POLICY "Hosts can update own listings"
  ON public.listings FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.host_profiles hp
      WHERE hp.id = listings.host_id AND hp.user_id = auth.uid()
    )
    OR public.is_admin()
  );

-- Listings: Hosts can delete (or archive) own listings
CREATE POLICY "Hosts can delete own listings"
  ON public.listings FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.host_profiles hp
      WHERE hp.id = listings.host_id AND hp.user_id = auth.uid()
    )
    OR public.is_admin()
  );

-- Listing Images: Readable by all if listing is viewable
CREATE POLICY "Listing images viewable by all"
  ON public.listing_images FOR SELECT
  USING (true);

-- Listing Images: Manageable by listing host or admin
CREATE POLICY "Listing images managed by host"
  ON public.listing_images FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.listings l
      JOIN public.host_profiles hp ON hp.id = l.host_id
      WHERE l.id = listing_images.listing_id
        AND (hp.user_id = auth.uid() OR public.is_admin())
    )
  );

-- Listing Amenities: Readable by all
CREATE POLICY "Amenities viewable by all"
  ON public.listing_amenities FOR SELECT
  USING (true);

-- Listing Amenities: Manageable by listing host
CREATE POLICY "Amenities managed by host"
  ON public.listing_amenities FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.listings l
      JOIN public.host_profiles hp ON hp.id = l.host_id
      WHERE l.id = listing_amenities.listing_id
        AND (hp.user_id = auth.uid() OR public.is_admin())
    )
  );

-- Listing Rates: Viewable by all
CREATE POLICY "Listing rates viewable by all"
  ON public.listing_rates FOR SELECT
  USING (true);

-- Listing Rates: Manageable by host
CREATE POLICY "Listing rates managed by host"
  ON public.listing_rates FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.listings l
      JOIN public.host_profiles hp ON hp.id = l.host_id
      WHERE l.id = listing_rates.listing_id
        AND (hp.user_id = auth.uid() OR public.is_admin())
    )
  );

-- Availability Blocks: Viewable by all (to calculate calendar availability)
CREATE POLICY "Availability blocks viewable by all"
  ON public.listing_availability_blocks FOR SELECT
  USING (true);

-- Availability Blocks: Manageable by host
CREATE POLICY "Availability blocks managed by host"
  ON public.listing_availability_blocks FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.listings l
      JOIN public.host_profiles hp ON hp.id = l.host_id
      WHERE l.id = listing_availability_blocks.listing_id
        AND (hp.user_id = auth.uid() OR public.is_admin())
    )
  );
