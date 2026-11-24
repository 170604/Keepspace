import { supabase } from '../lib/supabase';
import type {
  Database,
  StorageType,
  AccessType,
  ListingFilterInput,
} from '@keepspace/shared';
import {
  DEMO_CATEGORIES,
  DEMO_LISTINGS,
  type DemoListingItem,
} from '@keepspace/shared';

export type CategoryRow = Database['public']['Tables']['storage_categories']['Row'];
export type PublicListingRow = Database['public']['Views']['public_listings']['Row'];
export type PublicProfileRow = Database['public']['Views']['public_profiles']['Row'];
export type ListingRateRow = Database['public']['Tables']['listing_rates']['Row'];
export type ListingImageRow = Database['public']['Tables']['listing_images']['Row'];

export interface MarketplaceCardItem {
  id: string;
  title: string;
  description: string;
  storageType: StorageType;
  categoryName?: string;
  city: string;
  state: string;
  postalCode: string;
  approxLatitude: number;
  approxLongitude: number;
  totalVolumeCuft: number;
  totalAreaSqft: number;
  accessType: AccessType;
  securityFeatures: string[];
  coverImageUrl?: string;
  dailyRatePaise?: number;
  monthlyRatePaise?: number;
  securityDepositPaise?: number;
  hostRating?: number;
  isFeatured?: boolean;
  distanceMeters?: number;
}

export interface PublicListingDetail extends PublicListingRow {
  images: ListingImageRow[];
  rates: ListingRateRow | null;
  category: CategoryRow | null;
  host: {
    fullName: string;
    avatarUrl: string | null;
    bio: string | null;
    ratingAverage: number;
    totalReviews: number;
    isVerified: boolean;
  } | null;
}

function mapDemoToCard(item: DemoListingItem): MarketplaceCardItem {
  return {
    id: item.id,
    title: item.title,
    description: item.description,
    storageType: item.storageType,
    categoryName: item.categoryName,
    city: item.city,
    state: item.state,
    postalCode: item.postalCode,
    approxLatitude: item.approxLatitude,
    approxLongitude: item.approxLongitude,
    totalVolumeCuft: item.totalVolumeCuft,
    totalAreaSqft: item.totalAreaSqft,
    accessType: item.accessType,
    securityFeatures: item.securityFeatures,
    coverImageUrl: item.coverImageUrl,
    dailyRatePaise: item.dailyRatePaise,
    monthlyRatePaise: item.monthlyRatePaise,
    securityDepositPaise: item.securityDepositPaise,
    hostRating: item.host.ratingAverage,
    isFeatured: item.isFeatured,
  };
}

function mapDemoToDetail(item: DemoListingItem): PublicListingDetail {
  return {
    id: item.id,
    host_id: item.hostId,
    category_id: item.categoryId,
    title: item.title,
    description: item.description,
    storage_type: item.storageType,
    city: item.city,
    state: item.state,
    postal_code: item.postalCode,
    country: item.country,
    approx_latitude: item.approxLatitude,
    approx_longitude: item.approxLongitude,
    total_volume_cuft: item.totalVolumeCuft,
    total_area_sqft: item.totalAreaSqft,
    ceiling_height_ft: item.ceilingHeightFt,
    access_type: item.accessType,
    security_features: item.securityFeatures,
    amenities: item.amenities,
    status: item.status,
    is_featured: item.isFeatured,
    created_at: item.createdAt,
    images: item.galleryImages.map((url, idx) => ({
      id: `img-${item.id}-${idx}`,
      listing_id: item.id,
      image_url: url,
      storage_path: `public/images/${url.replace('/images/', '')}`,
      display_order: idx,
      is_cover: idx === 0,
      file_size_bytes: 520000,
      mime_type: 'image/jpeg',
      created_at: item.createdAt,
    })),
    rates: {
      id: `rate-${item.id}`,
      listing_id: item.id,
      currency: 'INR',
      daily_rate_paise: item.dailyRatePaise,
      monthly_rate_paise: item.monthlyRatePaise,
      security_deposit_paise: item.securityDepositPaise,
      minimum_duration_days: 1,
      created_at: item.createdAt,
      updated_at: item.createdAt,
    },
    category: {
      id: item.categoryId,
      name: item.categoryName,
      slug: item.categorySlug,
      description: item.categoryName,
      icon: null,
      display_order: 1,
      is_active: true,
      created_at: item.createdAt,
    },
    host: {
      fullName: item.host.fullName,
      avatarUrl: item.host.avatarUrl,
      bio: item.host.bio,
      ratingAverage: item.host.ratingAverage,
      totalReviews: item.host.totalReviews,
      isVerified: item.host.isVerified,
    },
  };
}

function getDemoSearchResults(filters: ListingFilterInput): MarketplaceCardItem[] {
  let list = DEMO_LISTINGS;

  if (filters.storageType) {
    list = list.filter((i) => i.storageType === filters.storageType);
  }

  if (filters.categorySlug) {
    list = list.filter((i) => i.categorySlug === filters.categorySlug);
  }

  if (filters.city && filters.city !== 'All Cities') {
    const q = filters.city.toLowerCase();
    list = list.filter(
      (i) => i.city.toLowerCase().includes(q) || i.locality.toLowerCase().includes(q)
    );
  }

  if (filters.minPricePaise) {
    list = list.filter((i) => i.monthlyRatePaise >= filters.minPricePaise!);
  }

  if (filters.maxPricePaise) {
    list = list.filter((i) => i.monthlyRatePaise <= filters.maxPricePaise!);
  }

  if (filters.minVolumeCuft) {
    list = list.filter((i) => i.totalVolumeCuft >= filters.minVolumeCuft!);
  }

  const offset = filters.offset || 0;
  const limit = filters.limit || 20;

  return list.slice(offset, offset + limit).map(mapDemoToCard);
}

export const marketplaceService = {
  /**
   * Fetch all active storage categories
   */
  async getCategories(): Promise<CategoryRow[]> {
    try {
      const { data, error } = await supabase
        .from('storage_categories')
        .select('*')
        .eq('is_active', true)
        .order('display_order', { ascending: true });

      if (error || !data || data.length === 0) {
        return DEMO_CATEGORIES.map((c) => ({
          id: c.id,
          name: c.name,
          slug: c.slug,
          description: c.description,
          icon: c.icon,
          display_order: c.display_order,
          is_active: c.is_active,
          created_at: c.created_at,
        }));
      }

      return data;
    } catch {
      return DEMO_CATEGORIES.map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        description: c.description,
        icon: c.icon,
        display_order: c.display_order,
        is_active: c.is_active,
        created_at: c.created_at,
      }));
    }
  },

  /**
   * Search and browse public listings with spatial proximity or catalog filters
   */
  async searchListings(filters: ListingFilterInput): Promise<MarketplaceCardItem[]> {
    try {
      // 1. Proximity search if coordinates provided
      if (filters.latitude !== undefined && filters.longitude !== undefined) {
        const { data, error } = await supabase.rpc('search_listings_nearby', {
          p_latitude: filters.latitude,
          p_longitude: filters.longitude,
          p_radius_meters: filters.radiusMeters || 25000,
          p_category_slug: filters.categorySlug || null,
          p_storage_type: filters.storageType || null,
          p_min_price_paise: filters.minPricePaise || null,
          p_max_price_paise: filters.maxPricePaise || null,
          p_min_volume_cuft: filters.minVolumeCuft || null,
          p_limit: filters.limit || 20,
          p_offset: filters.offset || 0,
        });

        if (error || !data || data.length === 0) {
          return getDemoSearchResults(filters);
        }

        return (data || []).map((item) => ({
          id: item.id,
          title: item.title,
          description: item.description,
          storageType: item.storage_type,
          categoryName: item.category_name,
          city: item.city,
          state: item.state,
          postalCode: item.postal_code,
          approxLatitude: item.approx_latitude,
          approxLongitude: item.approx_longitude,
          totalVolumeCuft: item.total_volume_cuft,
          totalAreaSqft: item.total_area_sqft,
          accessType: item.access_type,
          securityFeatures: item.security_features,
          coverImageUrl: item.cover_image_url,
          dailyRatePaise: item.daily_rate_paise,
          monthlyRatePaise: item.monthly_rate_paise,
          securityDepositPaise: item.security_deposit_paise,
          hostRating: item.host_rating,
          distanceMeters: item.distance_meters,
        }));
      }

      // 2. Standard catalog query on public_listings view
      let query = supabase
        .from('public_listings')
        .select(`
          *,
          category:storage_categories(id, name, slug),
          rates:listing_rates(daily_rate_paise, monthly_rate_paise, security_deposit_paise),
          images:listing_images(image_url, is_cover, display_order),
          host:host_profiles(rating_average, total_reviews)
        `)
        .eq('status', 'published')
        .order('created_at', { ascending: false })
        .range(filters.offset || 0, (filters.offset || 0) + (filters.limit || 20) - 1);

      if (filters.storageType) {
        query = query.eq('storage_type', filters.storageType);
      }

      if (filters.city && filters.city !== 'All Cities') {
        query = query.ilike('city', `%${filters.city}%`);
      }

      const { data, error } = await query;

      if (error || !data || data.length === 0) {
        return getDemoSearchResults(filters);
      }

      return (data || []).map((item: any) => {
        const coverImg =
          (item.images || []).find((img: any) => img.is_cover)?.image_url ||
          (item.images || [])[0]?.image_url ||
          '';

        const rate = Array.isArray(item.rates) ? item.rates[0] : item.rates;
        const hostInfo = Array.isArray(item.host) ? item.host[0] : item.host;
        const categoryInfo = Array.isArray(item.category) ? item.category[0] : item.category;

        return {
          id: item.id,
          title: item.title,
          description: item.description,
          storageType: item.storage_type,
          categoryName: categoryInfo?.name || '',
          city: item.city,
          state: item.state,
          postalCode: item.postal_code,
          approxLatitude: item.approx_latitude,
          approxLongitude: item.approx_longitude,
          totalVolumeCuft: item.total_volume_cuft,
          totalAreaSqft: item.total_area_sqft,
          accessType: item.access_type,
          securityFeatures: item.security_features || [],
          coverImageUrl: coverImg,
          dailyRatePaise: rate?.daily_rate_paise,
          monthlyRatePaise: rate?.monthly_rate_paise,
          securityDepositPaise: rate?.security_deposit_paise,
          hostRating: hostInfo?.rating_average,
          isFeatured: item.is_featured,
        };
      });
    } catch {
      return getDemoSearchResults(filters);
    }
  },

  /**
   * Fetch complete public listing details for detail view
   */
  async getPublicListingDetail(listingId: string): Promise<PublicListingDetail> {
    const demoItem = DEMO_LISTINGS.find((i) => i.id === listingId);

    try {
      // 1. Fetch listing from public_listings view (protects exact address)
      const { data: listing, error: listingError } = await supabase
        .from('public_listings')
        .select('*')
        .eq('id', listingId)
        .single();

      if (listingError || !listing) {
        if (demoItem) {
          return mapDemoToDetail(demoItem);
        }
        throw new Error(listingError?.message || 'Listing not found');
      }

      // 2. Fetch images
      const { data: images } = await supabase
        .from('listing_images')
        .select('*')
        .eq('listing_id', listingId)
        .order('display_order', { ascending: true });

      // 3. Fetch rates
      const { data: rates } = await supabase
        .from('listing_rates')
        .select('*')
        .eq('listing_id', listingId)
        .maybeSingle();

      // 4. Fetch category
      const { data: category } = await supabase
        .from('storage_categories')
        .select('*')
        .eq('id', listing.category_id)
        .maybeSingle();

      // 5. Fetch host public profile & ratings
      const { data: hostProfile } = await supabase
        .from('host_profiles')
        .select('user_id, rating_average, total_reviews')
        .eq('id', listing.host_id)
        .maybeSingle();

      let hostUser: PublicProfileRow | null = null;
      if (hostProfile?.user_id) {
        const { data: profile } = await supabase
          .from('public_profiles')
          .select('*')
          .eq('id', hostProfile.user_id)
          .maybeSingle();
        hostUser = profile;
      }

      return {
        ...listing,
        images: images || [],
        rates: rates || null,
        category: category || null,
        host: hostUser
          ? {
              fullName: hostUser.full_name,
              avatarUrl: hostUser.avatar_url,
              bio: hostUser.bio,
              ratingAverage: hostProfile?.rating_average ?? 5.0,
              totalReviews: hostProfile?.total_reviews ?? 0,
              isVerified: hostUser.is_verified,
            }
          : null,
      };
    } catch (err: any) {
      if (demoItem) {
        return mapDemoToDetail(demoItem);
      }
      throw err;
    }
  },
};
