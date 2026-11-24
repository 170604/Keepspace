import { describe, it, expect } from 'vitest';
import {
  createBookingSchema,
  cancelBookingSchema,
  checkAvailabilitySchema,
  customerBookingsFilterSchema,
  isNotPastDate,
} from '../schemas/booking';

describe('Stage 5 - Customer Booking Schemas & Validation', () => {
  const validUUID = 'a0000000-0000-0000-0000-000000000001';

  // Helper to generate dynamic dates
  const getFutureDate = (daysFromNow: number) => {
    const d = new Date();
    d.setDate(d.getDate() + daysFromNow);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  describe('isNotPastDate', () => {
    it('returns true for today and future dates', () => {
      const today = getFutureDate(0);
      const tomorrow = getFutureDate(1);
      const nextMonth = getFutureDate(30);

      expect(isNotPastDate(today)).toBe(true);
      expect(isNotPastDate(tomorrow)).toBe(true);
      expect(isNotPastDate(nextMonth)).toBe(true);
    });

    it('returns false for past dates', () => {
      const yesterday = getFutureDate(-1);
      const pastYear = '2020-01-01';

      expect(isNotPastDate(yesterday)).toBe(false);
      expect(isNotPastDate(pastYear)).toBe(false);
    });

    it('returns false for malformed date strings', () => {
      expect(isNotPastDate('invalid-date')).toBe(false);
      expect(isNotPastDate('12/31/2026')).toBe(false);
    });
  });

  describe('createBookingSchema', () => {
    it('successfully validates a valid booking payload', () => {
      const validPayload = {
        listingId: validUUID,
        startDate: getFutureDate(2),
        endDate: getFutureDate(15),
        volumeCuft: 50,
        areaSqft: 20,
        customerNotes: 'Storing 4 sealed cartons of books and study material.',
      };

      const result = createBookingSchema.safeParse(validPayload);
      expect(result.success).toBe(true);
    });

    it('successfully validates when customerNotes is null or omitted', () => {
      const payloadWithoutNotes = {
        listingId: validUUID,
        startDate: getFutureDate(5),
        endDate: getFutureDate(10),
        volumeCuft: 25,
        areaSqft: 10,
      };

      const result = createBookingSchema.safeParse(payloadWithoutNotes);
      expect(result.success).toBe(true);
    });

    it('fails when start date is in the past', () => {
      const payload = {
        listingId: validUUID,
        startDate: getFutureDate(-2),
        endDate: getFutureDate(5),
        volumeCuft: 10,
        areaSqft: 10,
      };

      const result = createBookingSchema.safeParse(payload);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.errors.some((e) => e.message.includes('past'))).toBe(true);
      }
    });

    it('fails when end date is earlier than start date', () => {
      const payload = {
        listingId: validUUID,
        startDate: getFutureDate(10),
        endDate: getFutureDate(5),
        volumeCuft: 10,
        areaSqft: 10,
      };

      const result = createBookingSchema.safeParse(payload);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.errors.some((e) => e.path.includes('endDate'))).toBe(true);
      }
    });

    it('fails when volume or area is zero or negative', () => {
      const zeroVolume = {
        listingId: validUUID,
        startDate: getFutureDate(2),
        endDate: getFutureDate(5),
        volumeCuft: 0,
        areaSqft: 10,
      };

      const negArea = {
        listingId: validUUID,
        startDate: getFutureDate(2),
        endDate: getFutureDate(5),
        volumeCuft: 10,
        areaSqft: -5,
      };

      expect(createBookingSchema.safeParse(zeroVolume).success).toBe(false);
      expect(createBookingSchema.safeParse(negArea).success).toBe(false);
    });

    it('fails when listingId is not a valid UUID', () => {
      const invalidListing = {
        listingId: 'not-a-uuid',
        startDate: getFutureDate(2),
        endDate: getFutureDate(5),
        volumeCuft: 10,
        areaSqft: 10,
      };

      expect(createBookingSchema.safeParse(invalidListing).success).toBe(false);
    });

    it('fails when customerNotes exceeds maximum length', () => {
      const longNotes = {
        listingId: validUUID,
        startDate: getFutureDate(2),
        endDate: getFutureDate(5),
        volumeCuft: 10,
        areaSqft: 10,
        customerNotes: 'A'.repeat(1001),
      };

      expect(createBookingSchema.safeParse(longNotes).success).toBe(false);
    });
  });

  describe('cancelBookingSchema', () => {
    it('validates a legitimate cancellation request', () => {
      const validCancellation = {
        bookingId: validUUID,
        cancellationReason: 'Found alternative storage closer to home.',
      };

      const result = cancelBookingSchema.safeParse(validCancellation);
      expect(result.success).toBe(true);
    });

    it('rejects cancellation reason shorter than 5 characters', () => {
      const shortReason = {
        bookingId: validUUID,
        cancellationReason: 'No',
      };

      const result = cancelBookingSchema.safeParse(shortReason);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.errors[0]?.message).toMatch(/at least 5 characters/i);
      }
    });

    it('rejects whitespace-only cancellation reason', () => {
      const blankReason = {
        bookingId: validUUID,
        cancellationReason: '      ',
      };

      const result = cancelBookingSchema.safeParse(blankReason);
      expect(result.success).toBe(false);
    });

    it('rejects non-uuid booking ID', () => {
      const badId = {
        bookingId: 'invalid-id',
        cancellationReason: 'Plans changed for move.',
      };

      expect(cancelBookingSchema.safeParse(badId).success).toBe(false);
    });
  });

  describe('checkAvailabilitySchema', () => {
    it('validates a correct availability check', () => {
      const valid = {
        listingId: validUUID,
        startDate: getFutureDate(3),
        endDate: getFutureDate(10),
        volumeCuft: 20,
        areaSqft: 15,
      };

      expect(checkAvailabilitySchema.safeParse(valid).success).toBe(true);
    });

    it('applies default volume and area if not specified', () => {
      const minimal = {
        listingId: validUUID,
        startDate: getFutureDate(3),
        endDate: getFutureDate(10),
      };

      const parsed = checkAvailabilitySchema.parse(minimal);
      expect(parsed.volumeCuft).toBe(1);
      expect(parsed.areaSqft).toBe(1);
    });
  });

  describe('customerBookingsFilterSchema', () => {
    it('allows valid booking statuses and "all"', () => {
      expect(customerBookingsFilterSchema.safeParse({ status: 'all' }).success).toBe(true);
      expect(customerBookingsFilterSchema.safeParse({ status: 'pending_host' }).success).toBe(true);
      expect(customerBookingsFilterSchema.safeParse({ status: 'confirmed' }).success).toBe(true);
      expect(customerBookingsFilterSchema.safeParse({ status: 'cancelled' }).success).toBe(true);
      expect(customerBookingsFilterSchema.safeParse({ status: 'completed' }).success).toBe(true);
    });

    it('rejects unrecognized booking status filters', () => {
      expect(customerBookingsFilterSchema.safeParse({ status: 'invalid_status' }).success).toBe(false);
    });

    it('applies pagination defaults and limits', () => {
      const parsed = customerBookingsFilterSchema.parse({});
      expect(parsed.status).toBe('all');
      expect(parsed.limit).toBe(20);
      expect(parsed.offset).toBe(0);

      expect(customerBookingsFilterSchema.safeParse({ limit: 0 }).success).toBe(false);
      expect(customerBookingsFilterSchema.safeParse({ limit: 101 }).success).toBe(false);
    });
  });
});
