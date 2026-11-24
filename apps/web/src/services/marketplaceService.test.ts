import { describe, it, expect, vi, beforeEach } from 'vitest';
import { marketplaceService } from './marketplaceService';
import { DEMO_LISTINGS, DEMO_CATEGORIES } from '@keepspace/shared';

// Mock Supabase to simulate empty or unreachable remote table (development demo mode)
vi.mock('../lib/supabase', () => {
  return {
    supabase: {
      from: vi.fn(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            order: vi.fn().mockResolvedValue({ data: [], error: null }),
            range: vi.fn().mockResolvedValue({ data: [], error: null }),
            single: vi.fn().mockResolvedValue({ data: null, error: { message: 'Not found' } }),
            maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
          })),
          order: vi.fn().mockResolvedValue({ data: [], error: null }),
        })),
        rpc: vi.fn().mockResolvedValue({ data: [], error: null }),
      })),
    },
  };
});

describe('marketplaceService with Bengaluru Demo Listings', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('provides all 12 realistic Bengaluru storage demo listings', async () => {
    const listings = await marketplaceService.searchListings({});
    expect(listings).toHaveLength(12);

    // Verify all 12 titles exist
    const titles = listings.map((l) => l.title);
    expect(titles).toContain('Secure Box Storage Unit');
    expect(titles).toContain('Spacious Garage Storage');
    expect(titles).toContain('Business Inventory Warehouse');
    expect(titles).toContain('Luggage Storage Room');
    expect(titles).toContain('Furniture Storage Space');
    expect(titles).toContain('Bike & Equipment Garage');
    expect(titles).toContain('Climate-Safe Storage');
    expect(titles).toContain('Mini Warehouse for Stock');
    expect(titles).toContain('Household Storage Room');
    expect(titles).toContain('Large Storage Unit');
    expect(titles).toContain('Commercial Goods Storage');
    expect(titles).toContain('Compact Garage Unit');
  });

  it('stores amounts strictly in minor units (paise) matching requested Indian Rupee prices', async () => {
    const listings = await marketplaceService.searchListings({});

    const findByTitle = (title: string) => listings.find((l) => l.title === title)!;

    // 1. Secure Box Storage Unit — ₹1,499/month -> 149900 paise
    expect(findByTitle('Secure Box Storage Unit').monthlyRatePaise).toBe(149900);

    // 2. Spacious Garage Storage — ₹2,500/month -> 250000 paise
    expect(findByTitle('Spacious Garage Storage').monthlyRatePaise).toBe(250000);

    // 3. Business Inventory Warehouse — ₹8,500/month -> 850000 paise
    expect(findByTitle('Business Inventory Warehouse').monthlyRatePaise).toBe(850000);

    // 4. Luggage Storage Room — ₹799/month -> 79900 paise
    expect(findByTitle('Luggage Storage Room').monthlyRatePaise).toBe(79900);

    // 5. Furniture Storage Space — ₹1,999/month -> 199900 paise
    expect(findByTitle('Furniture Storage Space').monthlyRatePaise).toBe(199900);

    // 6. Bike & Equipment Garage — ₹1,200/month -> 120000 paise
    expect(findByTitle('Bike & Equipment Garage').monthlyRatePaise).toBe(120000);

    // 7. Climate-Safe Storage — ₹3,499/month -> 349900 paise
    expect(findByTitle('Climate-Safe Storage').monthlyRatePaise).toBe(349900);

    // 8. Mini Warehouse for Stock — ₹6,000/month -> 600000 paise
    expect(findByTitle('Mini Warehouse for Stock').monthlyRatePaise).toBe(600000);

    // 9. Household Storage Room — ₹999/month -> 99900 paise
    expect(findByTitle('Household Storage Room').monthlyRatePaise).toBe(99900);

    // 10. Large Storage Unit — ₹2,999/month -> 299900 paise
    expect(findByTitle('Large Storage Unit').monthlyRatePaise).toBe(299900);

    // 11. Commercial Goods Storage — ₹5,500/month -> 550000 paise
    expect(findByTitle('Commercial Goods Storage').monthlyRatePaise).toBe(550000);

    // 12. Compact Garage Unit — ₹1,499/month -> 149900 paise
    expect(findByTitle('Compact Garage Unit').monthlyRatePaise).toBe(149900);
  });

  it('filters accurately across all 4 storage categories', async () => {
    // Warehouse (3 spaces)
    const warehouses = await marketplaceService.searchListings({ storageType: 'warehouse' });
    expect(warehouses).toHaveLength(3);
    expect(warehouses.every((w) => w.storageType === 'warehouse')).toBe(true);

    // Garage (3 spaces)
    const garages = await marketplaceService.searchListings({ storageType: 'garage' });
    expect(garages).toHaveLength(3);
    expect(garages.every((g) => g.storageType === 'garage')).toBe(true);

    // Commercial unit / Self-storage (4 spaces)
    const selfStorage = await marketplaceService.searchListings({ storageType: 'commercial_unit' });
    expect(selfStorage).toHaveLength(4);
    expect(selfStorage.every((s) => s.storageType === 'commercial_unit')).toBe(true);

    // Private rooms (2 spaces)
    const rooms = await marketplaceService.searchListings({ storageType: 'room' });
    expect(rooms).toHaveLength(2);
    expect(rooms.every((r) => r.storageType === 'room')).toBe(true);
  });

  it('covers the requested Bengaluru key localities', async () => {
    const rawListings = DEMO_LISTINGS;
    const localities = rawListings.map((l) => l.locality);

    expect(localities).toContain('Whitefield');
    expect(localities).toContain('HSR Layout');
    expect(localities).toContain('Electronic City');
    expect(localities).toContain('Indiranagar');
    expect(localities).toContain('Sarjapur Road');
    expect(localities).toContain('Marathahalli');
    expect(localities).toContain('Koramangala');
    expect(localities).toContain('Hebbal');
    expect(localities).toContain('JP Nagar');
    expect(localities).toContain('Yelahanka');
  });

  it('provides complete listing details including images, rates, category, and verified host', async () => {
    const listingId = 'd0000000-0000-4000-8000-000000000001';
    const detail = await marketplaceService.getPublicListingDetail(listingId);

    expect(detail).toBeDefined();
    expect(detail.id).toBe(listingId);
    expect(detail.title).toBe('Secure Box Storage Unit');
    expect(detail.city).toBe('Bengaluru');
    expect(detail.images.length).toBeGreaterThan(0);
    expect(detail.images[0].image_url).toBe('/images/card-self-storage.jpg');
    expect(detail.rates).toBeDefined();
    expect(detail.rates?.monthly_rate_paise).toBe(149900);
    expect(detail.rates?.currency).toBe('INR');
    expect(detail.category).toBeDefined();
    expect(detail.category?.name).toBe('Self Storage Units');
    expect(detail.host).toBeDefined();
    expect(detail.host?.fullName).toBe('Priya Sharma');
    expect(detail.host?.isVerified).toBe(true);
    expect(detail.host?.ratingAverage).toBe(4.9);
  });

  it('returns all 4 storage categories with correct slugs', async () => {
    const categories = await marketplaceService.getCategories();
    expect(categories).toHaveLength(4);

    const slugs = categories.map((c) => c.slug);
    expect(slugs).toContain('self-storage');
    expect(slugs).toContain('garage-storage');
    expect(slugs).toContain('warehouse-storage');
    expect(slugs).toContain('private-rooms');
  });
});
