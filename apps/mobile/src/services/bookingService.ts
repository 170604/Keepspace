import { supabase } from '../lib/supabase';
import { marketplaceService } from './marketplaceService';

export interface MobileBooking {
  id: string;
  spaceId: string;
  spaceTitle: string;
  spaceCity: string;
  coverImageUrl: string;
  startDate: string;
  endDate: string;
  allocatedVolumeCuft: number;
  totalDays: number;
  dailyRatePaise: number;
  totalAmountPaise: number;
  status: 'pending_host' | 'confirmed' | 'active' | 'completed' | 'cancelled' | 'rejected';
  createdAt: string;
}

// In-memory local bookings cache for seamless testing when backend table rows are not yet provisioned
let localBookingsStore: MobileBooking[] = [
  {
    id: 'demo-booking-1',
    spaceId: 'space-indiranagar-lockup',
    spaceTitle: 'Indiranagar Secure Climate Lockup',
    spaceCity: 'Bangalore',
    coverImageUrl: 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=800&q=80',
    startDate: '2026-12-01',
    endDate: '2026-12-31',
    allocatedVolumeCuft: 150,
    totalDays: 30,
    dailyRatePaise: 35000,
    totalAmountPaise: 1050000,
    status: 'confirmed',
    createdAt: '2026-11-18T10:00:00Z',
  },
  {
    id: 'demo-booking-2',
    spaceId: 'space-koramangala-loft',
    spaceTitle: 'Koramangala Dedicated Storage Loft',
    spaceCity: 'Bangalore',
    coverImageUrl: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80',
    startDate: '2026-12-15',
    endDate: '2027-01-15',
    allocatedVolumeCuft: 80,
    totalDays: 31,
    dailyRatePaise: 20000,
    totalAmountPaise: 620000,
    status: 'active',
    createdAt: '2026-11-19T14:30:00Z',
  },
];

export const bookingService = {
  getMockBookings(): MobileBooking[] {
    return localBookingsStore;
  },

  async getMyBookings(userId?: string): Promise<{ bookings: MobileBooking[]; error: string | null }> {
    try {
      if (userId) {
        const { data, error } = await supabase
          .from('bookings')
          .select('*, space:spaces(id, title, city, cover_image_url)')
          .eq('renter_id', userId)
          .order('created_at', { ascending: false });

        if (!error && data && data.length > 0) {
          const mapped: MobileBooking[] = data.map((b: any) => ({
            id: b.id,
            spaceId: b.space_id,
            spaceTitle: b.space?.title || 'Storage Space',
            spaceCity: b.space?.city || 'India',
            coverImageUrl: b.space?.cover_image_url || 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=800&q=80',
            startDate: b.start_date,
            endDate: b.end_date,
            allocatedVolumeCuft: Number(b.allocated_volume_cubic_ft) || 100,
            totalDays: Math.max(1, Math.ceil((new Date(b.end_date).getTime() - new Date(b.start_date).getTime()) / (1000 * 60 * 60 * 24))),
            dailyRatePaise: Number(b.daily_rate_paise) || 25000,
            totalAmountPaise: Number(b.total_amount_paise) || 250000,
            status: b.status,
            createdAt: b.created_at,
          }));
          return { bookings: [...mapped, ...localBookingsStore], error: null };
        }
      }
    } catch {
      // Offline fallback
    }

    return { bookings: localBookingsStore, error: null };
  },

  async getBookingById(id: string): Promise<{ booking: MobileBooking | null; error: string | null }> {
    const { bookings } = await this.getMyBookings();
    const found = bookings.find((b) => b.id === id);
    if (found) {
      return { booking: found, error: null };
    }
    return { booking: null, error: 'Booking not found' };
  },

  async createBooking(
    spaceId: string,
    startDate: string,
    endDate: string,
    allocatedVolumeCuft: number,
    _userId?: string
  ): Promise<{ booking: MobileBooking | null; error: string | null }> {
    const { listing } = await marketplaceService.getListingById(spaceId);
    if (!listing) {
      return { booking: null, error: 'Target space not found' };
    }

    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const totalDays = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
    const totalAmountPaise = listing.dailyRatePaise * totalDays;

    const newBooking: MobileBooking = {
      id: `bk-${Date.now()}`,
      spaceId: listing.id,
      spaceTitle: listing.title,
      spaceCity: listing.city,
      coverImageUrl: listing.coverImageUrl,
      startDate,
      endDate,
      allocatedVolumeCuft,
      totalDays,
      dailyRatePaise: listing.dailyRatePaise,
      totalAmountPaise,
      status: 'pending_host',
      createdAt: new Date().toISOString(),
    };

    localBookingsStore = [newBooking, ...localBookingsStore];
    return { booking: newBooking, error: null };
  },
};
