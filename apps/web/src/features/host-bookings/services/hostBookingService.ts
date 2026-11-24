import { supabase } from '../../../lib/supabase';
import {
  acceptBookingSchema,
  rejectBookingSchema,
  hostBookingsFilterSchema,
  addAvailabilityBlockSchema,
  deleteAvailabilityBlockSchema,
  type HostBookingsFilter,
  type HostBookingItem,
  type HostBookingDetail,
  type HostBookingStats,
  type AvailabilityBlockItem,
  type AddAvailabilityBlockInput,
  type BookingStatus,
  type StorageType,
  type BookingEventType,
} from '@keepspace/shared';

export interface ListingAvailabilityData {
  listingId: string;
  listingTitle: string;
  totalVolumeCuft: number;
  totalAreaSqft: number;
  confirmedBookings: Array<{
    id: string;
    bookingReference: string;
    renterName: string;
    startDate: string;
    endDate: string;
    volumeCuft: number;
    areaSqft: number;
    status: BookingStatus;
  }>;
  pendingBookings: Array<{
    id: string;
    bookingReference: string;
    renterName: string;
    startDate: string;
    endDate: string;
    volumeCuft: number;
    areaSqft: number;
    expiresAt: string | null;
  }>;
  blackoutBlocks: AvailabilityBlockItem[];
}

export const hostBookingService = {
  /**
   * Fetch host bookings with filters, pagination, and customer info
   */
  async getHostBookings(filter?: HostBookingsFilter): Promise<{
    bookings: HostBookingItem[];
    total: number;
    error: string | null;
  }> {
    try {
      const validated = hostBookingsFilterSchema.parse(filter || {});

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        return { bookings: [], total: 0, error: 'Authentication required. Please sign in.' };
      }

      // 1. Fetch host profile ID for the current authenticated user
      const { data: hostProfile, error: hostErr } = await supabase
        .from('host_profiles')
        .select('id')
        .eq('user_id', user.id)
        .maybeSingle();

      if (hostErr) {
        return { bookings: [], total: 0, error: hostErr.message };
      }

      if (!hostProfile) {
        return { bookings: [], total: 0, error: 'You are not registered as a host.' };
      }

      // 2. Query bookings belonging to listings owned by this host
      let query = (supabase.from('bookings') as any)
        .select(
          `
          id,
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
          host_payout_amount_paise,
          customer_notes,
          rejection_reason,
          cancellation_reason,
          expires_at,
          created_at,
          updated_at,
          listing:listing_id!inner (
            id,
            title,
            storage_type,
            host_id,
            images:listing_images (
              image_url,
              is_cover
            )
          ),
          renter:renter_id (
            id,
            full_name,
            email,
            phone_number
          )
        `,
          { count: 'exact' }
        )
        .eq('listing.host_id', hostProfile.id)
        .order('created_at', { ascending: false });

      if (validated.listingId) {
        query = query.eq('listing_id', validated.listingId);
      }

      if (validated.status && validated.status !== 'all') {
        query = query.eq('status', validated.status);
      }

      if (validated.startDate) {
        query = query.gte('start_date', validated.startDate);
      }

      if (validated.endDate) {
        query = query.lte('end_date', validated.endDate);
      }

      if (validated.limit) {
        const offset = validated.offset || 0;
        query = query.range(offset, offset + validated.limit - 1);
      }

      const { data, count, error } = await query;

      if (error) {
        return { bookings: [], total: 0, error: error.message };
      }

      const bookings: HostBookingItem[] = (data || []).map((row: any) => {
        const listing = row.listing || {};
        const images = Array.isArray(listing.images) ? listing.images : [];
        const cover = images.find((i: any) => i.is_cover) || images[0];
        const renter = row.renter || {};

        return {
          id: row.id,
          bookingReference: row.booking_reference,
          listingId: row.listing_id,
          listingTitle: listing.title || 'Storage Space',
          listingCoverUrl: cover?.image_url || null,
          storageType: (listing.storage_type as StorageType) || 'room',
          renterId: row.renter_id,
          renterName: renter.full_name || 'Customer',
          renterEmail: renter.email || null,
          renterPhone: renter.phone_number || null,
          startDate: row.start_date,
          endDate: row.end_date,
          volumeCuft: Number(row.volume_cuft || 0),
          areaSqft: Number(row.area_sqft || 0),
          status: row.status as BookingStatus,
          totalAmountPaise: Number(row.total_amount_paise || 0),
          baseRentalPaise: Number(row.base_rental_paise || 0),
          securityDepositPaise: Number(row.security_deposit_paise || 0),
          hostPayoutAmountPaise: Number(row.host_payout_amount_paise || 0),
          customerNotes: row.customer_notes,
          rejectionReason: row.rejection_reason,
          cancellationReason: row.cancellation_reason,
          expiresAt: row.expires_at,
          createdAt: row.created_at,
          updatedAt: row.updated_at,
        };
      });

      return { bookings, total: count || bookings.length, error: null };
    } catch (err: any) {
      console.error('getHostBookings error:', err);
      return { bookings: [], total: 0, error: err.message || 'Failed to fetch host bookings.' };
    }
  },

  /**
   * Fetch full booking request details for a host
   */
  async getHostBookingDetail(
    bookingId: string
  ): Promise<{ booking: HostBookingDetail | null; error: string | null }> {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        return { booking: null, error: 'Authentication required.' };
      }

      // Query booking details with full listing, renter, and event audit history
      const { data, error } = await (supabase.from('bookings') as any)
        .select(
          `
          id,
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
          host_payout_amount_paise,
          customer_notes,
          rejection_reason,
          cancellation_reason,
          cancelled_at,
          cancelled_by,
          expires_at,
          created_at,
          updated_at,
          listing:listing_id (
            id,
            title,
            storage_type,
            address_line1,
            address_line2,
            city,
            state,
            postal_code,
            host_id,
            host:host_id (
              id,
              user_id
            ),
            images:listing_images (
              image_url,
              is_cover
            )
          ),
          renter:renter_id (
            id,
            full_name,
            email,
            phone_number
          ),
          events:booking_events (
            id,
            event_type,
            notes,
            metadata,
            created_at
          )
        `
        )
        .eq('id', bookingId)
        .single();

      if (error || !data) {
        return { booking: null, error: error?.message || 'Booking request not found.' };
      }

      const listing = data.listing || {};
      const host = listing.host || {};

      // Security check: Only the authorized host who owns the listing can view
      if (host.user_id !== user.id) {
        return {
          booking: null,
          error: 'Unauthorized: You can only view booking requests for spaces you own.',
        };
      }

      const images = Array.isArray(listing.images) ? listing.images : [];
      const cover = images.find((i: any) => i.is_cover) || images[0];
      const renter = data.renter || {};
      const rawEvents = Array.isArray(data.events) ? data.events : [];

      const events: HostBookingDetail['events'] = rawEvents
        .map((e: any) => ({
          id: e.id,
          eventType: e.event_type as BookingEventType,
          notes: e.notes,
          metadata: e.metadata || {},
          createdAt: e.created_at,
        }))
        .sort(
          (a: any, b: any) =>
            new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );

      const detail: HostBookingDetail = {
        id: data.id,
        bookingReference: data.booking_reference,
        listingId: data.listing_id,
        listingTitle: listing.title || 'Storage Space',
        listingCoverUrl: cover?.image_url || null,
        storageType: (listing.storage_type as StorageType) || 'room',
        renterId: data.renter_id,
        renterName: renter.full_name || 'Customer',
        renterEmail: renter.email || null,
        renterPhone: renter.phone_number || null,
        startDate: data.start_date,
        endDate: data.end_date,
        volumeCuft: Number(data.volume_cuft || 0),
        areaSqft: Number(data.area_sqft || 0),
        status: data.status as BookingStatus,
        totalAmountPaise: Number(data.total_amount_paise || 0),
        baseRentalPaise: Number(data.base_rental_paise || 0),
        securityDepositPaise: Number(data.security_deposit_paise || 0),
        hostPayoutAmountPaise: Number(data.host_payout_amount_paise || 0),
        platformCommissionPaise: Number(data.platform_commission_paise || 0),
        gstPaise: Number(data.gst_paise || 0),
        customerNotes: data.customer_notes,
        rejectionReason: data.rejection_reason,
        cancellationReason: data.cancellation_reason,
        cancelledAt: data.cancelled_at,
        cancelledBy: data.cancelled_by,
        expiresAt: data.expires_at,
        createdAt: data.created_at,
        updatedAt: data.updated_at,
        addressLine1: listing.address_line1 || '',
        addressLine2: listing.address_line2 || null,
        city: listing.city || '',
        state: listing.state || '',
        postalCode: listing.postal_code || '',
        events,
      };

      return { booking: detail, error: null };
    } catch (err: any) {
      console.error('getHostBookingDetail error:', err);
      return { booking: null, error: err.message || 'Failed to load booking detail.' };
    }
  },

  /**
   * Accept an incoming customer booking request
   * Atomically transitions status to 'confirmed', logs audit event, and locks capacity
   */
  async acceptBooking(
    bookingId: string
  ): Promise<{ success: boolean; newStatus?: string; error: string | null }> {
    try {
      const validated = acceptBookingSchema.parse({ bookingId });

      // 1. Primary: Secure PostgreSQL RPC with pessimistic locking & KYC enforcement
      const { data, error: rpcError } = await (supabase.rpc as any)(
        'accept_booking_host',
        {
          p_booking_id: validated.bookingId,
        }
      );

      if (!rpcError && data && data.length > 0) {
        return { success: true, newStatus: data[0].new_status, error: null };
      }

      if (rpcError) {
        if (
          rpcError.message.includes('HOST_NOT_VERIFIED') ||
          rpcError.message.includes('BOOKING_EXPIRED') ||
          rpcError.message.includes('ALREADY_CONFIRMED') ||
          rpcError.message.includes('ALREADY_REJECTED') ||
          rpcError.message.includes('ALREADY_CANCELLED') ||
          rpcError.message.includes('INSUFFICIENT_STORAGE_CAPACITY') ||
          rpcError.message.includes('DATES_BLOCKED_BY_HOST') ||
          rpcError.message.includes('UNAUTHORIZED') ||
          rpcError.message.includes('CANNOT_ACCEPT_OWN_BOOKING')
        ) {
          return { success: false, error: rpcError.message };
        }
        console.warn('accept_booking_host RPC error:', rpcError.message);
        return { success: false, error: rpcError.message };
      }

      return { success: false, error: 'Failed to accept booking.' };
    } catch (err: any) {
      console.error('acceptBooking error:', err);
      return { success: false, error: err.message || 'Failed to accept booking.' };
    }
  },

  /**
   * Reject an incoming booking request with mandatory reason
   */
  async rejectBooking(
    bookingId: string,
    rejectionReason: string
  ): Promise<{ success: boolean; newStatus?: string; error: string | null }> {
    try {
      const validated = rejectBookingSchema.parse({
        bookingId,
        rejectionReason,
      });

      // 1. Primary: Secure PostgreSQL RPC
      const { data, error: rpcError } = await (supabase.rpc as any)(
        'reject_booking_host',
        {
          p_booking_id: validated.bookingId,
          p_rejection_reason: validated.rejectionReason,
        }
      );

      if (!rpcError && data && data.length > 0) {
        return { success: true, newStatus: data[0].new_status, error: null };
      }

      if (rpcError) {
        if (
          rpcError.message.includes('INVALID_REASON') ||
          rpcError.message.includes('ALREADY_REJECTED') ||
          rpcError.message.includes('ALREADY_CANCELLED') ||
          rpcError.message.includes('CANNOT_REJECT_CONFIRMED') ||
          rpcError.message.includes('UNAUTHORIZED')
        ) {
          return { success: false, error: rpcError.message };
        }
        console.warn('reject_booking_host RPC error:', rpcError.message);
        return { success: false, error: rpcError.message };
      }

      return { success: false, error: 'Failed to reject booking.' };
    } catch (err: any) {
      console.error('rejectBooking error:', err);
      return { success: false, error: err.message || 'Failed to reject booking.' };
    }
  },

  /**
   * Fetch host booking dashboard statistics
   */
  async getHostBookingStats(): Promise<{
    stats: HostBookingStats;
    error: string | null;
  }> {
    const defaultStats: HostBookingStats = {
      totalRequests: 0,
      pendingRequests: 0,
      confirmedBookings: 0,
      rejectedBookings: 0,
      cancelledBookings: 0,
      upcomingReservations: 0,
      recentlyUpdatedCount: 0,
    };

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        return { stats: defaultStats, error: 'Authentication required.' };
      }

      // 1. Try atomic PostgreSQL aggregation RPC
      const { data, error: rpcError } = await (supabase.rpc as any)('get_host_booking_stats');

      if (!rpcError && data && data.length > 0) {
        const row = data[0];
        return {
          stats: {
            totalRequests: Number(row.total_requests || 0),
            pendingRequests: Number(row.pending_requests || 0),
            confirmedBookings: Number(row.confirmed_bookings || 0),
            rejectedBookings: Number(row.rejected_bookings || 0),
            cancelledBookings: Number(row.cancelled_bookings || 0),
            upcomingReservations: Number(row.upcoming_reservations || 0),
            recentlyUpdatedCount: Number(row.recently_updated_count || 0),
          },
          error: null,
        };
      }

      // 2. Client-side fallback if RPC is executing
      const { bookings, error: bookingsErr } = await this.getHostBookings({ limit: 100 });
      if (bookingsErr) {
        return { stats: defaultStats, error: bookingsErr };
      }

      const today = new Date().toISOString().slice(0, 10);
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

      const computed: HostBookingStats = {
        totalRequests: bookings.length,
        pendingRequests: bookings.filter((b) => b.status === 'pending_host').length,
        confirmedBookings: bookings.filter((b) => b.status === 'confirmed').length,
        rejectedBookings: bookings.filter((b) => b.status === 'rejected').length,
        cancelledBookings: bookings.filter((b) => b.status === 'cancelled').length,
        upcomingReservations: bookings.filter(
          (b) => ['confirmed', 'active'].includes(b.status) && b.startDate >= today
        ).length,
        recentlyUpdatedCount: bookings.filter((b) => b.updatedAt >= sevenDaysAgo).length,
      };

      return { stats: computed, error: null };
    } catch (err: any) {
      console.error('getHostBookingStats error:', err);
      return { stats: defaultStats, error: err.message || 'Failed to fetch host stats.' };
    }
  },

  /**
   * Fetch listing availability calendar data (confirmed reservations, pending, blackout blocks)
   */
  async getListingAvailability(listingId: string): Promise<{
    data: ListingAvailabilityData | null;
    error: string | null;
  }> {
    try {
      // 1. Fetch listing details
      const { data: listing, error: listingErr } = await supabase
        .from('listings')
        .select('id, title, total_volume_cuft, total_area_sqft')
        .eq('id', listingId)
        .single();

      if (listingErr || !listing) {
        return { data: null, error: listingErr?.message || 'Listing not found.' };
      }

      // 2. Fetch confirmed bookings
      const { data: confirmedData, error: confErr } = await (supabase.from('bookings') as any)
        .select(`
          id,
          booking_reference,
          start_date,
          end_date,
          volume_cuft,
          area_sqft,
          status,
          renter:renter_id (
            full_name
          )
        `)
        .eq('listing_id', listingId)
        .in('status', ['confirmed', 'active'])
        .order('start_date', { ascending: true });

      if (confErr) {
        return { data: null, error: confErr.message };
      }

      // 3. Fetch pending bookings
      const { data: pendingData, error: pendErr } = await (supabase.from('bookings') as any)
        .select(`
          id,
          booking_reference,
          start_date,
          end_date,
          volume_cuft,
          area_sqft,
          expires_at,
          renter:renter_id (
            full_name
          )
        `)
        .eq('listing_id', listingId)
        .eq('status', 'pending_host')
        .order('start_date', { ascending: true });

      if (pendErr) {
        return { data: null, error: pendErr.message };
      }

      // 4. Fetch blackout blocks
      const { data: blocksData, error: blockErr } = await supabase
        .from('listing_availability_blocks')
        .select('*')
        .eq('listing_id', listingId)
        .order('start_date', { ascending: true });

      if (blockErr) {
        return { data: null, error: blockErr.message };
      }

      const confirmedBookings = (confirmedData || []).map((b: any) => ({
        id: b.id,
        bookingReference: b.booking_reference,
        renterName: b.renter?.full_name || 'Customer',
        startDate: b.start_date,
        endDate: b.end_date,
        volumeCuft: Number(b.volume_cuft || 0),
        areaSqft: Number(b.area_sqft || 0),
        status: b.status as BookingStatus,
      }));

      const pendingBookings = (pendingData || []).map((b: any) => ({
        id: b.id,
        bookingReference: b.booking_reference,
        renterName: b.renter?.full_name || 'Customer',
        startDate: b.start_date,
        endDate: b.end_date,
        volumeCuft: Number(b.volume_cuft || 0),
        areaSqft: Number(b.area_sqft || 0),
        expiresAt: b.expires_at,
      }));

      const blackoutBlocks: AvailabilityBlockItem[] = (blocksData || []).map((b: any) => ({
        id: b.id,
        listingId: b.listing_id,
        startDate: b.start_date,
        endDate: b.end_date,
        reason: b.reason,
        notes: b.notes,
        createdAt: b.created_at,
      }));

      return {
        data: {
          listingId: listing.id,
          listingTitle: listing.title,
          totalVolumeCuft: Number(listing.total_volume_cuft || 0),
          totalAreaSqft: Number(listing.total_area_sqft || 0),
          confirmedBookings,
          pendingBookings,
          blackoutBlocks,
        },
        error: null,
      };
    } catch (err: any) {
      console.error('getListingAvailability error:', err);
      return { data: null, error: err.message || 'Failed to fetch listing availability.' };
    }
  },

  /**
   * Add a blackout range for a listing (validates against confirmed bookings)
   */
  async addAvailabilityBlock(
    input: AddAvailabilityBlockInput
  ): Promise<{ success: boolean; blockId?: string; error: string | null }> {
    try {
      const validated = addAvailabilityBlockSchema.parse(input);

      // Primary: Call database RPC which performs conflict check against confirmed reservations
      const { data, error: rpcError } = await (supabase.rpc as any)(
        'add_listing_availability_block',
        {
          p_listing_id: validated.listingId,
          p_start_date: validated.startDate,
          p_end_date: validated.endDate,
          p_reason: validated.reason,
          p_notes: validated.notes || null,
        }
      );

      if (!rpcError && data && data.length > 0) {
        return { success: true, blockId: data[0].block_id, error: null };
      }

      if (rpcError) {
        if (
          rpcError.message.includes('CONFLICTS_WITH_CONFIRMED_BOOKINGS') ||
          rpcError.message.includes('START_DATE_IN_PAST') ||
          rpcError.message.includes('INVALID_DATE_RANGE') ||
          rpcError.message.includes('UNAUTHORIZED')
        ) {
          return { success: false, error: rpcError.message };
        }
        console.warn('add_listing_availability_block RPC error:', rpcError.message);
        return { success: false, error: rpcError.message };
      }

      return { success: false, error: 'Failed to add blackout block.' };
    } catch (err: any) {
      console.error('addAvailabilityBlock error:', err);
      return { success: false, error: err.message || 'Failed to configure availability block.' };
    }
  },

  /**
   * Delete an availability blackout block
   */
  async deleteAvailabilityBlock(
    blockId: string
  ): Promise<{ success: boolean; error: string | null }> {
    try {
      const validated = deleteAvailabilityBlockSchema.parse({ blockId });

      const { data, error: rpcError } = await (supabase.rpc as any)(
        'delete_listing_availability_block',
        {
          p_block_id: validated.blockId,
        }
      );

      if (!rpcError) {
        return { success: true, error: null };
      }

      if (rpcError) {
        return { success: false, error: rpcError.message };
      }

      return { success: true, error: null };
    } catch (err: any) {
      console.error('deleteAvailabilityBlock error:', err);
      return { success: false, error: err.message || 'Failed to delete availability block.' };
    }
  },
};
