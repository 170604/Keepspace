import { supabase } from '../lib/supabase';
import type {
  Database,
  CreateListingInput,
  UpdateListingInput,
} from '@keepspace/shared';

export type ListingRow = Database['public']['Tables']['listings']['Row'];
export type ListingRateRow = Database['public']['Tables']['listing_rates']['Row'];
export type ListingImageRow = Database['public']['Tables']['listing_images']['Row'];
export type CategoryRow = Database['public']['Tables']['storage_categories']['Row'];

export interface ListingWithDetails extends ListingRow {
  rates?: ListingRateRow | null;
  images?: ListingImageRow[];
  category?: CategoryRow | null;
}

export const listingService = {
  /**
   * Create a new storage listing in draft status along with its rental rate schedule
   */
  async createListing(
    input: CreateListingInput,
    hostProfileId: string
  ): Promise<ListingWithDetails> {
    // 1. Format PostGIS Point geography: POINT(longitude latitude)
    const locationGeography = `POINT(${input.longitude} ${input.latitude})`;

    // 2. Insert Listing
    const { data: listing, error: listingError } = await supabase
      .from('listings')
      .insert({
        host_id: hostProfileId,
        category_id: input.categoryId,
        title: input.title,
        description: input.description,
        storage_type: input.storageType,
        address_line1: input.addressLine1,
        address_line2: input.addressLine2 || null,
        city: input.city,
        state: input.state,
        postal_code: input.postalCode,
        location: locationGeography,
        total_volume_cuft: input.totalVolumeCuft,
        total_area_sqft: input.totalAreaSqft,
        ceiling_height_ft: input.ceilingHeightFt || null,
        access_type: input.accessType,
        security_features: input.securityFeatures,
        amenities: input.amenities,
        status: 'draft',
      })
      .select()
      .single();

    if (listingError) {
      console.error('Error creating listing:', listingError);
      throw new Error(`Failed to create listing: ${listingError.message}`);
    }

    // 3. Insert Rates
    const { data: rates, error: rateError } = await supabase
      .from('listing_rates')
      .insert({
        listing_id: listing.id,
        daily_rate_paise: input.dailyRatePaise,
        monthly_rate_paise: input.monthlyRatePaise,
        security_deposit_paise: input.securityDepositPaise ?? 0,
        minimum_duration_days: input.minimumDurationDays ?? 1,
        currency: 'INR',
      })
      .select()
      .single();

    if (rateError) {
      console.error('Error setting listing rates:', rateError);
      throw new Error(`Failed to save listing rates: ${rateError.message}`);
    }

    return {
      ...listing,
      rates,
      images: [],
    };
  },

  /**
   * Update an existing listing and its rates
   */
  async updateListing(
    listingId: string,
    input: UpdateListingInput
  ): Promise<ListingWithDetails> {
    // 1. Prepare listing update object
    const listingUpdate: Partial<Database['public']['Tables']['listings']['Update']> = {};
    if (input.categoryId !== undefined) listingUpdate.category_id = input.categoryId;
    if (input.title !== undefined) listingUpdate.title = input.title;
    if (input.description !== undefined) listingUpdate.description = input.description;
    if (input.storageType !== undefined) listingUpdate.storage_type = input.storageType;
    if (input.addressLine1 !== undefined) listingUpdate.address_line1 = input.addressLine1;
    if (input.addressLine2 !== undefined) listingUpdate.address_line2 = input.addressLine2;
    if (input.city !== undefined) listingUpdate.city = input.city;
    if (input.state !== undefined) listingUpdate.state = input.state;
    if (input.postalCode !== undefined) listingUpdate.postal_code = input.postalCode;
    if (input.latitude !== undefined && input.longitude !== undefined) {
      listingUpdate.location = `POINT(${input.longitude} ${input.latitude})`;
    }
    if (input.totalVolumeCuft !== undefined) listingUpdate.total_volume_cuft = input.totalVolumeCuft;
    if (input.totalAreaSqft !== undefined) listingUpdate.total_area_sqft = input.totalAreaSqft;
    if (input.ceilingHeightFt !== undefined) listingUpdate.ceiling_height_ft = input.ceilingHeightFt;
    if (input.accessType !== undefined) listingUpdate.access_type = input.accessType;
    if (input.securityFeatures !== undefined) listingUpdate.security_features = input.securityFeatures;
    if (input.amenities !== undefined) listingUpdate.amenities = input.amenities;

    if (Object.keys(listingUpdate).length > 0) {
      const { error: listingError } = await supabase
        .from('listings')
        .update(listingUpdate)
        .eq('id', listingId);

      if (listingError) {
        throw new Error(`Failed to update listing: ${listingError.message}`);
      }
    }

    // 2. Prepare rate update object
    const rateUpdate: Partial<Database['public']['Tables']['listing_rates']['Update']> = {};
    if (input.dailyRatePaise !== undefined) rateUpdate.daily_rate_paise = input.dailyRatePaise;
    if (input.monthlyRatePaise !== undefined) rateUpdate.monthly_rate_paise = input.monthlyRatePaise;
    if (input.securityDepositPaise !== undefined) rateUpdate.security_deposit_paise = input.securityDepositPaise;
    if (input.minimumDurationDays !== undefined) rateUpdate.minimum_duration_days = input.minimumDurationDays;

    if (Object.keys(rateUpdate).length > 0) {
      const { error: rateError } = await supabase
        .from('listing_rates')
        .update(rateUpdate)
        .eq('listing_id', listingId);

      if (rateError) {
        throw new Error(`Failed to update listing rates: ${rateError.message}`);
      }
    }

    return this.getListingById(listingId);
  },

  /**
   * Fetch all listings owned by a host with rates and cover photos
   */
  async getHostListings(hostProfileId: string): Promise<ListingWithDetails[]> {
    const { data: listings, error } = await (supabase.from('listings') as any)
      .select(`
        *,
        rates:listing_rates(*),
        images:listing_images(*),
        category:storage_categories(*)
      `)
      .eq('host_id', hostProfileId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching host listings:', error);
      throw new Error(error.message);
    }

    return ((listings as any[]) || []).map((item) => ({
      ...item,
      rates: Array.isArray(item.rates) ? item.rates[0] || null : item.rates,
      images: item.images || [],
      category: Array.isArray(item.category) ? item.category[0] || null : item.category,
    }));
  },

  /**
   * Fetch a single listing by its ID
   */
  async getListingById(listingId: string): Promise<ListingWithDetails> {
    const { data, error } = await (supabase.from('listings') as any)
      .select(`
        *,
        rates:listing_rates(*),
        images:listing_images(*),
        category:storage_categories(*)
      `)
      .eq('id', listingId)
      .single();

    if (error) {
      console.error('Error fetching listing by ID:', error);
      throw new Error(error.message);
    }

    const item = data as any;
    return {
      ...item,
      rates: Array.isArray(item.rates) ? item.rates[0] || null : item.rates,
      images: (item.images || []).sort(
        (a: ListingImageRow, b: ListingImageRow) => a.display_order - b.display_order
      ),
      category: Array.isArray(item.category) ? item.category[0] || null : item.category,
    };
  },

  /**
   * Publish a listing (Strictly requires host's kyc_status = 'verified')
   */
  async publishListing(listingId: string): Promise<void> {
    const { error } = await supabase
      .from('listings')
      .update({ status: 'published' })
      .eq('id', listingId);

    if (error) {
      if (error.message.includes('UNVERIFIED_HOST') || error.code === 'P0010') {
        throw new Error(
          'Cannot publish listing: Your Host KYC documents are currently pending verification by KeepSpace administrators. Once verified, you can publish spaces to the marketplace.'
        );
      }
      throw new Error(error.message);
    }
  },

  /**
   * Unpublish listing (Set to unlisted)
   */
  async unpublishListing(listingId: string): Promise<void> {
    const { error } = await supabase
      .from('listings')
      .update({ status: 'unlisted' })
      .eq('id', listingId);

    if (error) {
      throw new Error(error.message);
    }
  },

  /**
   * Archive listing
   */
  async archiveListing(listingId: string): Promise<void> {
    const { error } = await supabase
      .from('listings')
      .update({ status: 'archived' })
      .eq('id', listingId);

    if (error) {
      throw new Error(error.message);
    }
  },
};
