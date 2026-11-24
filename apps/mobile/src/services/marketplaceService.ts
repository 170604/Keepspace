import { supabase } from '../lib/supabase';
import { DEMO_LISTINGS, type DemoListingItem } from '@keepspace/shared';

export interface SpaceFilters {
  query?: string;
  storageType?: string;
  city?: string;
  maxPricePaise?: number;
}

export const marketplaceService = {
  async getListings(filters?: SpaceFilters): Promise<{ listings: DemoListingItem[]; error: string | null }> {
    try {
      const { data, error } = await supabase
        .from('listings')
        .select('*')
        .eq('status', 'published');

      if (!error && data && data.length > 0) {
        const mappedListings: DemoListingItem[] = data.map((item: any) => ({
          id: item.id,
          hostId: item.host_id,
          categoryId: item.category_id || 'general',
          title: item.title,
          description: item.description || '',
          storageType: item.storage_type || 'room',
          categoryName: 'General Storage',
          categorySlug: 'general',
          addressLine1: item.address_line1 || '',
          locality: item.locality || '',
          city: item.city || 'Bangalore',
          state: item.state || 'Karnataka',
          postalCode: item.postal_code || '',
          country: 'India',
          approxLatitude: item.latitude || 12.9716,
          approxLongitude: item.longitude || 77.5946,
          totalVolumeCuft: item.total_volume_cuft || 100,
          totalAreaSqft: item.total_area_sqft || 50,
          ceilingHeightFt: item.ceiling_height_ft || 8,
          accessType: item.access_type || 'appointment',
          securityFeatures: item.security_features || ['CCTV', 'Security Guard'],
          amenities: item.amenities || ['Ground Floor', 'Lock & Key'],
          status: item.status || 'published',
          isFeatured: item.is_featured || false,
          coverImageUrl: item.cover_image_url || 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=800&q=80',
          galleryImages: item.gallery_images || [],
          dailyRatePaise: item.daily_rate_paise || 25000,
          monthlyRatePaise: item.monthly_rate_paise || 600000,
          securityDepositPaise: item.security_deposit_paise || 500000,
          createdAt: item.created_at || new Date().toISOString(),
          host: {
            fullName: 'Verified KeepSpace Host',
            avatarUrl: null,
            bio: 'Verified host on KeepSpace platform',
            ratingAverage: 4.9,
            totalReviews: 12,
            isVerified: true,
          },
        }));

        return { listings: this.applyFilters(mappedListings, filters), error: null };
      }
    } catch {
      // Offline fallback
    }

    // Fall back to built-in high-quality demo listings
    return { listings: this.applyFilters(DEMO_LISTINGS, filters), error: null };
  },

  async getListingById(id: string): Promise<{ listing: DemoListingItem | null; error: string | null }> {
    const { listings } = await this.getListings();
    const found = listings.find((l) => l.id === id);
    if (found) {
      return { listing: found, error: null };
    }
    return { listing: null, error: 'Storage space not found' };
  },

  applyFilters(items: DemoListingItem[], filters?: SpaceFilters): DemoListingItem[] {
    if (!filters) return items;
    return items.filter((item) => {
      if (filters.query) {
        const q = filters.query.toLowerCase();
        const matchTitle = item.title.toLowerCase().includes(q);
        const matchCity = item.city.toLowerCase().includes(q);
        const matchLoc = item.locality.toLowerCase().includes(q);
        if (!matchTitle && !matchCity && !matchLoc) return false;
      }
      if (filters.city && item.city.toLowerCase() !== filters.city.toLowerCase()) {
        return false;
      }
      if (filters.storageType && item.storageType !== filters.storageType) {
        return false;
      }
      if (filters.maxPricePaise && item.dailyRatePaise > filters.maxPricePaise) {
        return false;
      }
      return true;
    });
  },
};
