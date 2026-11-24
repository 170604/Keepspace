import { supabase } from '../../../lib/supabase';
import type { ListingStatus, StorageType, KycStatus, ListingModerationInput } from '@keepspace/shared';
import type { AdminListingItem, AdminListingDetail } from '../types';

export const adminListingService = {
  /**
   * Fetch listings for moderation queue with status filter & search
   */
  async getListings(filter: {
    status?: ListingStatus | 'all';
    search?: string;
    categoryId?: string;
  }): Promise<{ listings: AdminListingItem[]; error: string | null }> {
    try {
      let query = supabase
        .from('listings')
        .select(
          `
          id,
          host_id,
          title,
          description,
          storage_type,
          city,
          state,
          postal_code,
          total_volume_cuft,
          total_area_sqft,
          status,
          moderation_notes,
          created_at,
          category:category_id (
            name,
            slug
          ),
          host:host_id (
            user_id,
            kyc_status,
            profiles:user_id (
              full_name,
              email
            )
          ),
          rates:listing_rates (
            daily_rate_paise,
            monthly_rate_paise
          ),
          images:listing_images (
            image_url,
            is_cover
          )
        `
        )
        .order('created_at', { ascending: false });

      if (filter.status && filter.status !== 'all') {
        query = query.eq('status', filter.status);
      }

      if (filter.categoryId && filter.categoryId !== 'all') {
        query = query.eq('category_id', filter.categoryId);
      }

      const { data, error } = await query;

      if (error) {
        return { listings: [], error: error.message };
      }

      let listings: AdminListingItem[] = (data || []).map((row: any) => {
        const hostProfile = row.host || {};
        const profile = hostProfile.profiles || {};
        const category = row.category || {};
        const rates = Array.isArray(row.rates) ? row.rates[0] : row.rates;
        const images = Array.isArray(row.images) ? row.images : [];
        const cover = images.find((i: any) => i.is_cover) || images[0];

        return {
          id: row.id,
          hostId: row.host_id,
          hostUserId: hostProfile.user_id || '',
          hostName: profile.full_name || 'Host',
          hostEmail: profile.email || '',
          hostKycStatus: (hostProfile.kyc_status as KycStatus) || 'unverified',
          title: row.title,
          description: row.description,
          storageType: row.storage_type as StorageType,
          categoryName: category.name || 'Uncategorized',
          categorySlug: category.slug || '',
          city: row.city,
          state: row.state,
          postalCode: row.postal_code,
          totalVolumeCuft: Number(row.total_volume_cuft || 0),
          totalAreaSqft: Number(row.total_area_sqft || 0),
          dailyRatePaise: Number(rates?.daily_rate_paise || 0),
          monthlyRatePaise: Number(rates?.monthly_rate_paise || 0),
          status: row.status as ListingStatus,
          moderationNotes: row.moderation_notes,
          coverImageUrl: cover?.image_url,
          createdAt: row.created_at,
        };
      });

      if (filter.search && filter.search.trim()) {
        const q = filter.search.toLowerCase().trim();
        listings = listings.filter(
          (l) =>
            l.title.toLowerCase().includes(q) ||
            l.city.toLowerCase().includes(q) ||
            l.hostName.toLowerCase().includes(q) ||
            l.hostEmail.toLowerCase().includes(q)
        );
      }

      return { listings, error: null };
    } catch (err: any) {
      console.error('Failed to get listings for moderation:', err);
      return { listings: [], error: err.message || 'Failed to query listings.' };
    }
  },

  /**
   * Fetch full listing details for moderation review
   */
  async getListingDetail(listingId: string): Promise<{ listing: AdminListingDetail | null; error: string | null }> {
    try {
      const { data: listing, error: listingError } = await (supabase.from('listings') as any)
        .select(
          `
          *,
          category:category_id (
            name
          ),
          host:host_id (
            id,
            user_id,
            host_type,
            kyc_status,
            rating_average,
            total_reviews,
            profiles:user_id (
              full_name,
              email,
              phone_number
            )
          ),
          rates:listing_rates (
            daily_rate_paise,
            monthly_rate_paise,
            security_deposit_paise,
            minimum_duration_days
          ),
          images:listing_images (
            id,
            image_url,
            is_cover,
            display_order
          )
        `
        )
        .eq('id', listingId)
        .single();

      if (listingError || !listing) {
        return { listing: null, error: listingError?.message || 'Listing not found.' };
      }

      const hostProfile = listing.host || {};
      const profile = hostProfile.profiles || {};
      const category = listing.category || {};
      const rates = Array.isArray(listing.rates) ? listing.rates[0] : listing.rates;
      const images = Array.isArray(listing.images) ? listing.images : [];

      const detail: AdminListingDetail = {
        id: listing.id,
        hostId: listing.host_id,
        host: {
          userId: hostProfile.user_id || '',
          fullName: profile.full_name || 'Host',
          email: profile.email || '',
          phone: profile.phone_number || null,
          hostType: hostProfile.host_type,
          kycStatus: hostProfile.kyc_status as KycStatus,
          ratingAverage: Number(hostProfile.rating_average || 0),
          totalReviews: Number(hostProfile.total_reviews || 0),
        },
        title: listing.title,
        description: listing.description,
        storageType: listing.storage_type as StorageType,
        categoryId: listing.category_id,
        categoryName: category.name || 'Category',
        addressLine1: listing.address_line1,
        addressLine2: listing.address_line2,
        city: listing.city,
        state: listing.state,
        postalCode: listing.postal_code,
        country: listing.country,
        totalVolumeCuft: Number(listing.total_volume_cuft || 0),
        totalAreaSqft: Number(listing.total_area_sqft || 0),
        ceilingHeightFt: listing.ceiling_height_ft ? Number(listing.ceiling_height_ft) : null,
        accessType: listing.access_type,
        securityFeatures: listing.security_features || [],
        amenities: listing.amenities || [],
        status: listing.status as ListingStatus,
        isFeatured: Boolean(listing.is_featured),
        moderationNotes: listing.moderation_notes,
        rates: rates
          ? {
              dailyRatePaise: Number(rates.daily_rate_paise || 0),
              monthlyRatePaise: Number(rates.monthly_rate_paise || 0),
              securityDepositPaise: Number(rates.security_deposit_paise || 0),
              minimumDurationDays: Number(rates.minimum_duration_days || 1),
            }
          : null,
        images: images.map((img: any) => ({
          id: img.id,
          imageUrl: img.image_url,
          isCover: Boolean(img.is_cover),
          displayOrder: Number(img.display_order || 0),
        })),
        createdAt: listing.created_at,
        updatedAt: listing.updated_at,
      };

      return { listing: detail, error: null };
    } catch (err: any) {
      console.error('Failed to get listing detail:', err);
      return { listing: null, error: err.message || 'Failed to fetch listing detail.' };
    }
  },

  /**
   * Moderate listing (Approve, Reject, or Suspend)
   */
  async moderateListing(
    listingId: string,
    input: ListingModerationInput
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // 1. Try atomic database RPC
      const { data, error: rpcError } = await (supabase.rpc as any)('admin_moderate_listing', {
        p_listing_id: listingId,
        p_action: input.action,
        p_reason: input.reason || null,
      });

      if (!rpcError) {
        return { success: true };
      }

      console.warn('RPC admin_moderate_listing fallback:', rpcError.message);

      // 2. Direct table update fallback
      const user = (await supabase.auth.getUser()).data.user;
      if (!user) return { success: false, error: 'Authentication required.' };

      let newStatus: ListingStatus = 'published';
      let notes: string | null = null;
      let auditAction = 'listing_approved';

      if (input.action === 'approve') {
        newStatus = 'published';
        notes = null;
        auditAction = 'listing_approved';
      } else if (input.action === 'reject') {
        if (!input.reason || input.reason.trim().length < 5) {
          return { success: false, error: 'A mandatory rejection reason is required.' };
        }
        newStatus = 'draft';
        notes = input.reason.trim();
        auditAction = 'listing_rejected';
      } else if (input.action === 'suspend') {
        if (!input.reason || input.reason.trim().length < 5) {
          return { success: false, error: 'A mandatory suspension reason is required.' };
        }
        newStatus = 'unlisted';
        notes = input.reason.trim();
        auditAction = 'listing_suspended';
      }

      const { error: updateError } = await supabase
        .from('listings')
        .update({
          status: newStatus,
          moderation_notes: notes,
        })
        .eq('id', listingId);

      if (updateError) throw updateError;

      // Record audit log
      await supabase.from('audit_logs').insert({
        actor_id: user.id,
        action: auditAction,
        resource_type: 'listing',
        resource_id: listingId,
        metadata: { reason: notes, new_status: newStatus },
      });

      return { success: true };
    } catch (err: any) {
      console.error('Moderate listing failed:', err);
      return { success: false, error: err.message || 'Failed to moderate listing.' };
    }
  },
};
