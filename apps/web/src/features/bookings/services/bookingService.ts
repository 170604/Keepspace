import { supabase } from '../../../lib/supabase';
import {
  createBookingSchema,
  cancelBookingSchema,
  checkAvailabilitySchema,
  type CreateBookingInput,
  type CancelBookingInput,
  type CheckAvailabilityInput,
  type CustomerBookingsFilter,
  type CustomerBookingItem,
  type CustomerBookingDetail,
  type BookingQuote,
  type BookingStatus,
  type StorageType,
  type BookingEventType,
} from '@keepspace/shared';

export const bookingService = {
  /**
   * Check real-time listing availability and calculate rental quote
   */
  async checkListingAvailability(
    input: CheckAvailabilityInput
  ): Promise<{ quote: BookingQuote | null; error: string | null }> {
    try {
      const validated = checkAvailabilitySchema.parse(input);

      // 1. Try atomic database RPC
      const { data, error: rpcError } = await (supabase.rpc as any)(
        'check_listing_availability',
        {
          p_listing_id: validated.listingId,
          p_start_date: validated.startDate,
          p_end_date: validated.endDate,
          p_volume_cuft: validated.volumeCuft ?? 1,
          p_area_sqft: validated.areaSqft ?? 1,
        }
      );

      if (!rpcError && data && data.length > 0) {
        const row = data[0];
        const quote: BookingQuote = {
          isAvailable: Boolean(row.is_available),
          reason: row.reason || '',
          totalVolumeCuft: Number(row.total_volume_cuft || 0),
          availableVolumeCuft: Number(row.available_volume_cuft || 0),
          minimumDurationDays: Number(row.minimum_duration_days || 1),
          dailyRatePaise: Number(row.daily_rate_paise || 0),
          monthlyRatePaise: Number(row.monthly_rate_paise || 0),
          securityDepositPaise: Number(row.security_deposit_paise || 0),
          estimatedBasePaise: Number(row.estimated_base_paise || 0),
          estimatedDepositPaise: Number(row.estimated_deposit_paise || 0),
          estimatedTaxPaise: Number(row.estimated_tax_paise || 0),
          estimatedTotalPaise: Number(row.estimated_total_paise || 0),
        };
        return { quote, error: null };
      }

      // 2. Client-side calculation fallback if RPC isn't deployed yet
      const { data: listingData, error: listingError } = await supabase
        .from('listings')
        .select(`
          id,
          status,
          total_volume_cuft,
          total_area_sqft,
          rates:listing_rates (
            daily_rate_paise,
            monthly_rate_paise,
            security_deposit_paise,
            minimum_duration_days
          ),
          host:host_id (
            kyc_status
          )
        `)
        .eq('id', validated.listingId)
        .single();

      if (listingError || !listingData) {
        return { quote: null, error: listingError?.message || 'Listing not found.' };
      }

      const rates = Array.isArray(listingData.rates)
        ? listingData.rates[0]
        : listingData.rates;
      const host = Array.isArray(listingData.host)
        ? listingData.host[0]
        : listingData.host;

      const dailyRate = rates ? Number(rates.daily_rate_paise || 0) : 0;
      const monthlyRate = rates ? Number(rates.monthly_rate_paise || 0) : 0;
      const deposit = rates ? Number(rates.security_deposit_paise || 0) : 0;
      const minDays = rates ? Number(rates.minimum_duration_days || 1) : 1;

      // Calculate days difference
      const start = new Date(validated.startDate);
      const end = new Date(validated.endDate);
      const diffTime = Math.abs(end.getTime() - start.getTime());
      const days = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;

      const isMinMet = days >= minDays;
      const isPublished = listingData.status === 'published';
      const isKycVerified = host?.kyc_status === 'verified';

      let basePaise = 0;
      if (days >= 30 && monthlyRate > 0) {
        basePaise = Math.round((days / 30) * monthlyRate);
      } else {
        basePaise = dailyRate * days;
      }

      const commPaise = Math.round(basePaise * 0.1);
      const taxPaise = Math.round(commPaise * 0.18);
      const totalPaise = basePaise + deposit + taxPaise;

      let reason = 'Available for reservation';
      let available = true;

      if (!isPublished) {
        available = false;
        reason = 'Listing is currently not published.';
      } else if (!isKycVerified) {
        available = false;
        reason = 'Host verification is in progress.';
      } else if (!isMinMet) {
        available = false;
        reason = `Minimum rental duration is ${minDays} day(s).`;
      }

      return {
        quote: {
          isAvailable: available,
          reason,
          totalVolumeCuft: Number(listingData.total_volume_cuft || 0),
          availableVolumeCuft: Number(listingData.total_volume_cuft || 0),
          minimumDurationDays: minDays,
          dailyRatePaise: dailyRate,
          monthlyRatePaise: monthlyRate,
          securityDepositPaise: deposit,
          estimatedBasePaise: basePaise,
          estimatedDepositPaise: deposit,
          estimatedTaxPaise: taxPaise,
          estimatedTotalPaise: totalPaise,
        },
        error: null,
      };
    } catch (err: any) {
      console.error('checkListingAvailability error:', err);
      return { quote: null, error: err.message || 'Failed to check availability.' };
    }
  },

  /**
   * Atomically create a customer booking request
   */
  async createBookingRequest(input: CreateBookingInput): Promise<{
    booking: {
      id: string;
      reference: string;
      totalPaise: number;
      depositPaise: number;
      status: string;
      expiresAt: string | null;
    } | null;
    error: string | null;
  }> {
    try {
      const validated = createBookingSchema.parse(input);

      // Verify user session
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        return { booking: null, error: 'Authentication required. Please sign in to book.' };
      }

      // 1. Primary: Call PostgreSQL atomic RPC
      const { data, error: rpcError } = await (supabase.rpc as any)(
        'create_booking_atomic',
        {
          p_listing_id: validated.listingId,
          p_start_date: validated.startDate,
          p_end_date: validated.endDate,
          p_volume_cuft: validated.volumeCuft,
          p_area_sqft: validated.areaSqft,
          p_customer_notes: validated.customerNotes || null,
        }
      );

      if (!rpcError && data && data.length > 0) {
        const row = data[0];
        return {
          booking: {
            id: row.booking_id,
            reference: row.booking_ref,
            totalPaise: Number(row.total_paise),
            depositPaise: Number(row.deposit_paise),
            status: row.status,
            expiresAt: row.expires_at,
          },
          error: null,
        };
      }

      if (rpcError) {
        console.warn('create_booking_atomic RPC failed or not migrated:', rpcError.message);
        // If the error is a domain validation failure raised from PostgreSQL (P0001-P0017)
        if (
          rpcError.message.includes('CANNOT_BOOK_OWN_LISTING') ||
          rpcError.message.includes('HOST_NOT_VERIFIED') ||
          rpcError.message.includes('START_DATE_IN_PAST') ||
          rpcError.message.includes('INVALID_DATE_RANGE') ||
          rpcError.message.includes('MINIMUM_DURATION_NOT_MET') ||
          rpcError.message.includes('INSUFFICIENT_STORAGE_CAPACITY') ||
          rpcError.message.includes('DATES_BLOCKED_BY_HOST')
        ) {
          return { booking: null, error: rpcError.message };
        }
      }

      // 2. Direct database table insert fallback
      const { data: listing, error: listingErr } = await supabase
        .from('listings')
        .select(`
          id,
          host_id,
          status,
          rates:listing_rates (
            daily_rate_paise,
            monthly_rate_paise,
            security_deposit_paise,
            minimum_duration_days
          )
        `)
        .eq('id', validated.listingId)
        .single();

      if (listingErr || !listing) {
        return { booking: null, error: 'Listing not found or unavailable.' };
      }

      const rates = Array.isArray(listing.rates) ? listing.rates[0] : listing.rates;
      const dailyRate = rates ? Number(rates.daily_rate_paise || 0) : 0;
      const monthlyRate = rates ? Number(rates.monthly_rate_paise || 0) : 0;
      const deposit = rates ? Number(rates.security_deposit_paise || 0) : 0;

      const start = new Date(validated.startDate);
      const end = new Date(validated.endDate);
      const days = Math.ceil(Math.abs(end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;

      let basePaise = 0;
      if (days >= 30 && monthlyRate > 0) {
        basePaise = Math.round((days / 30) * monthlyRate);
      } else {
        basePaise = dailyRate * days;
      }

      const commPaise = Math.round(basePaise * 0.1);
      const taxPaise = Math.round(commPaise * 0.18);
      const totalPaise = basePaise + deposit + taxPaise;
      const hostPayout = basePaise - commPaise;

      const bookingRef = `KS-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
      const expiresAt = new Date(Date.now() + 120 * 60 * 1000).toISOString();

      const { data: newBooking, error: insertError } = await supabase
        .from('bookings')
        .insert({
          booking_reference: bookingRef,
          renter_id: user.id,
          listing_id: validated.listingId,
          start_date: validated.startDate,
          end_date: validated.endDate,
          volume_cuft: validated.volumeCuft,
          area_sqft: validated.areaSqft,
          status: 'pending_host',
          total_amount_paise: totalPaise,
          base_rental_paise: basePaise,
          security_deposit_paise: deposit,
          platform_commission_paise: commPaise,
          gst_paise: taxPaise,
          host_payout_amount_paise: hostPayout,
          customer_notes: validated.customerNotes?.trim() || null,
          currency: 'INR',
          expires_at: expiresAt,
        } as any)
        .select()
        .single();

      if (insertError) {
        return { booking: null, error: insertError.message };
      }

      // Record booking event
      await supabase.from('booking_events').insert({
        booking_id: newBooking.id,
        actor_id: user.id,
        event_type: 'requested',
        notes: validated.customerNotes?.trim() || 'Customer submitted booking request',
        metadata: {
          days,
          total_paise: totalPaise,
          volume_cuft: validated.volumeCuft,
        },
      });

      return {
        booking: {
          id: newBooking.id,
          reference: newBooking.booking_reference,
          totalPaise: newBooking.total_amount_paise,
          depositPaise: newBooking.security_deposit_paise,
          status: newBooking.status,
          expiresAt: newBooking.expires_at,
        },
        error: null,
      };
    } catch (err: any) {
      console.error('createBookingRequest error:', err);
      return { booking: null, error: err.message || 'Failed to submit booking request.' };
    }
  },

  /**
   * Fetch customer's own booking reservations
   */
  async getMyBookings(filter?: CustomerBookingsFilter): Promise<{
    bookings: CustomerBookingItem[];
    total: number;
    error: string | null;
  }> {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        return { bookings: [], total: 0, error: 'Authentication required.' };
      }

      let query = supabase
        .from('bookings')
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
          currency,
          expires_at,
          created_at,
          listing:listing_id (
            title,
            storage_type,
            city,
            state,
            images:listing_images (
              image_url,
              is_cover
            )
          )
        `,
          { count: 'exact' }
        )
        .eq('renter_id', user.id)
        .order('created_at', { ascending: false });

      if (filter?.status && filter.status !== 'all') {
        query = query.eq('status', filter.status);
      }

      if (filter?.limit) {
        const offset = filter.offset || 0;
        query = query.range(offset, offset + filter.limit - 1);
      }

      const { data, count, error } = await query;

      if (error) {
        return { bookings: [], total: 0, error: error.message };
      }

      const bookings: CustomerBookingItem[] = (data || []).map((row: any) => {
        const listing = row.listing || {};
        const images = Array.isArray(listing.images) ? listing.images : [];
        const cover = images.find((i: any) => i.is_cover) || images[0];

        return {
          id: row.id,
          bookingReference: row.booking_reference,
          listingId: row.listing_id,
          listingTitle: listing.title || 'Storage Space',
          listingCoverUrl: cover?.image_url || null,
          storageType: (listing.storage_type as StorageType) || 'room',
          city: listing.city || 'India',
          state: listing.state || '',
          startDate: row.start_date,
          endDate: row.end_date,
          volumeCuft: Number(row.volume_cuft || 0),
          areaSqft: Number(row.area_sqft || 0),
          status: row.status as BookingStatus,
          totalAmountPaise: Number(row.total_amount_paise || 0),
          baseRentalPaise: Number(row.base_rental_paise || 0),
          securityDepositPaise: Number(row.security_deposit_paise || 0),
          currency: row.currency || 'INR',
          expiresAt: row.expires_at,
          createdAt: row.created_at,
        };
      });

      return { bookings, total: count || bookings.length, error: null };
    } catch (err: any) {
      console.error('getMyBookings error:', err);
      return { bookings: [], total: 0, error: err.message || 'Failed to load bookings.' };
    }
  },

  /**
   * Fetch full details for a single customer booking
   */
  async getBookingDetail(
    bookingId: string
  ): Promise<{ booking: CustomerBookingDetail | null; error: string | null }> {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        return { booking: null, error: 'Authentication required.' };
      }

      const { data, error } = await supabase
        .from('bookings')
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
          currency,
          customer_notes,
          cancellation_reason,
          rejection_reason,
          cancelled_at,
          cancelled_by,
          expires_at,
          created_at,
          listing:listing_id (
            title,
            storage_type,
            address_line1,
            address_line2,
            city,
            state,
            postal_code,
            images:listing_images (
              image_url,
              is_cover
            ),
            host:host_id (
              host_type,
              profiles:user_id (
                full_name,
                phone_number,
                email
              )
            )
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
        return { booking: null, error: error?.message || 'Booking not found.' };
      }

      // Security check: Customer can only view their own bookings (unless admin)
      if (data.renter_id !== user.id) {
        return { booking: null, error: 'Unauthorized: You can only view your own bookings.' };
      }

      const listing = (data as any).listing || {};
      const hostProfile = listing.host || {};
      const userProfile = hostProfile.profiles || {};
      const images = Array.isArray(listing.images) ? listing.images : [];
      const cover = images.find((i: any) => i.is_cover) || images[0];
      const rawEvents = Array.isArray(data.events) ? data.events : [];

      // Sort timeline events ascending
      const events: CustomerBookingItem['status'] extends any
        ? {
            id: string;
            eventType: BookingEventType;
            notes: string | null;
            metadata: Record<string, any>;
            createdAt: string;
          }[]
        : never = rawEvents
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

      const status = data.status as BookingStatus;
      const isConfirmedOrActive = ['confirmed', 'active', 'completed'].includes(status);

      const detail: CustomerBookingDetail = {
        id: data.id,
        bookingReference: data.booking_reference,
        listingId: data.listing_id,
        listingTitle: listing.title || 'Storage Space',
        listingCoverUrl: cover?.image_url || null,
        storageType: (listing.storage_type as StorageType) || 'room',
        city: listing.city || 'India',
        state: listing.state || '',
        // Obfuscate exact residential street address until booking is confirmed by host
        addressLine1: isConfirmedOrActive
          ? listing.address_line1
          : 'Exact street address revealed once host approves your booking',
        addressLine2: isConfirmedOrActive ? listing.address_line2 : null,
        postalCode: listing.postal_code,
        startDate: data.start_date,
        endDate: data.end_date,
        volumeCuft: Number(data.volume_cuft || 0),
        areaSqft: Number(data.area_sqft || 0),
        status,
        totalAmountPaise: Number(data.total_amount_paise || 0),
        baseRentalPaise: Number(data.base_rental_paise || 0),
        securityDepositPaise: Number(data.security_deposit_paise || 0),
        platformCommissionPaise: Number(data.platform_commission_paise || 0),
        gstPaise: Number(data.gst_paise || 0),
        currency: data.currency || 'INR',
        customerNotes: data.customer_notes,
        cancellationReason: data.cancellation_reason,
        rejectionReason: data.rejection_reason,
        cancelledAt: data.cancelled_at,
        cancelledBy: data.cancelled_by,
        expiresAt: data.expires_at,
        createdAt: data.created_at,
        hostName: userProfile.full_name || 'Verified Host',
        hostType: hostProfile.host_type || 'individual',
        hostPhone: isConfirmedOrActive ? userProfile.phone_number : null,
        hostEmail: isConfirmedOrActive ? userProfile.email : null,
        events,
      };

      return { booking: detail, error: null };
    } catch (err: any) {
      console.error('getBookingDetail error:', err);
      return { booking: null, error: err.message || 'Failed to load booking details.' };
    }
  },

  /**
   * Cancel an eligible customer booking
   */
  async cancelBooking(
    bookingId: string,
    reason: string
  ): Promise<{ success: boolean; error: string | null }> {
    try {
      const validated = cancelBookingSchema.parse({
        bookingId,
        cancellationReason: reason,
      });

      // 1. Try atomic PostgreSQL cancellation RPC
      const { data, error: rpcError } = await (supabase.rpc as any)(
        'cancel_booking_customer',
        {
          p_booking_id: validated.bookingId,
          p_cancellation_reason: validated.cancellationReason,
        }
      );

      if (!rpcError) {
        return { success: true, error: null };
      }

      if (
        rpcError.message.includes('ALREADY_CANCELLED') ||
        rpcError.message.includes('CANNOT_CANCEL') ||
        rpcError.message.includes('UNAUTHORIZED') ||
        rpcError.message.includes('INVALID_REASON')
      ) {
        return { success: false, error: rpcError.message };
      }

      console.warn('cancel_booking_customer RPC fallback:', rpcError.message);

      // 2. Direct update fallback
      const user = (await supabase.auth.getUser()).data.user;
      if (!user) return { success: false, error: 'Authentication required.' };

      const { data: booking, error: fetchErr } = await supabase
        .from('bookings')
        .select('id, status, renter_id')
        .eq('id', validated.bookingId)
        .single();

      if (fetchErr || !booking) {
        return { success: false, error: 'Booking not found.' };
      }

      if (booking.renter_id !== user.id) {
        return { success: false, error: 'Unauthorized: You can only cancel your own bookings.' };
      }

      if (['cancelled', 'completed', 'rejected'].includes(booking.status)) {
        return {
          success: false,
          error: `Cannot cancel a booking that is currently ${booking.status}.`,
        };
      }

      const { error: updateErr } = await supabase
        .from('bookings')
        .update({
          status: 'cancelled',
          cancellation_reason: validated.cancellationReason,
          cancelled_at: new Date().toISOString(),
          cancelled_by: user.id,
        })
        .eq('id', validated.bookingId);

      if (updateErr) {
        return { success: false, error: updateErr.message };
      }

      // Record cancellation audit event
      await supabase.from('booking_events').insert({
        booking_id: validated.bookingId,
        actor_id: user.id,
        event_type: 'cancelled',
        notes: `Customer cancelled booking: ${validated.cancellationReason}`,
        metadata: {
          reason: validated.cancellationReason,
          cancelled_at: new Date().toISOString(),
        },
      });

      return { success: true, error: null };
    } catch (err: any) {
      console.error('cancelBooking error:', err);
      return { success: false, error: err.message || 'Failed to cancel booking.' };
    }
  },
};
