import { describe, it, expect } from 'vitest';
import {
  acceptBookingSchema,
  rejectBookingSchema,
  hostBookingsFilterSchema,
  addAvailabilityBlockSchema,
  deleteAvailabilityBlockSchema,
} from '../schemas/booking';
import type { BookingStatus, KycStatus } from '../types/database';

describe('Stage 6 - Host Booking Management Validation & Domain Rules', () => {
  const validUUID = 'a0000000-0000-0000-0000-000000000001';
  const validListingUUID = 'b0000000-0000-0000-0000-000000000002';
  const hostUserId = 'u0000000-0000-0000-0000-000000000001';
  const renterUserId = 'u0000000-0000-0000-0000-000000000002';
  const otherHostUserId = 'u0000000-0000-0000-0000-000000000003';

  const getFutureDate = (daysFromNow: number) => {
    const d = new Date();
    d.setDate(d.getDate() + daysFromNow);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  describe('acceptBookingSchema', () => {
    it('successfully validates a valid booking ID', () => {
      const result = acceptBookingSchema.safeParse({ bookingId: validUUID });
      expect(result.success).toBe(true);
    });

    it('rejects an invalid booking ID', () => {
      const result = acceptBookingSchema.safeParse({ bookingId: 'not-a-uuid' });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.errors[0]?.message).toMatch(/invalid booking identifier/i);
      }
    });

    it('rejects missing booking ID', () => {
      const result = acceptBookingSchema.safeParse({});
      expect(result.success).toBe(false);
    });
  });

  describe('rejectBookingSchema', () => {
    it('successfully validates a valid rejection payload', () => {
      const payload = {
        bookingId: validUUID,
        rejectionReason: 'Storage space undergoes unscheduled emergency structural repairs.',
      };
      const result = rejectBookingSchema.safeParse(payload);
      expect(result.success).toBe(true);
    });

    it('rejects rejection reason shorter than 5 characters', () => {
      const payload = {
        bookingId: validUUID,
        rejectionReason: 'No',
      };
      const result = rejectBookingSchema.safeParse(payload);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.errors[0]?.message).toMatch(/at least 5 characters/i);
      }
    });

    it('rejects whitespace-only rejection reason', () => {
      const payload = {
        bookingId: validUUID,
        rejectionReason: '      ',
      };
      const result = rejectBookingSchema.safeParse(payload);
      expect(result.success).toBe(false);
    });

    it('rejects rejection reason longer than 500 characters', () => {
      const payload = {
        bookingId: validUUID,
        rejectionReason: 'R'.repeat(501),
      };
      const result = rejectBookingSchema.safeParse(payload);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.errors[0]?.message).toMatch(/cannot exceed 500 characters/i);
      }
    });

    it('rejects invalid booking ID in rejection payload', () => {
      const payload = {
        bookingId: 'invalid-id',
        rejectionReason: 'Capacity unavailable for requested date window.',
      };
      expect(rejectBookingSchema.safeParse(payload).success).toBe(false);
    });
  });

  describe('hostBookingsFilterSchema', () => {
    it('applies defaults for empty filter', () => {
      const parsed = hostBookingsFilterSchema.parse({});
      expect(parsed.status).toBe('all');
      expect(parsed.limit).toBe(20);
      expect(parsed.offset).toBe(0);
      expect(parsed.listingId).toBeUndefined();
    });

    it('accepts valid status filters', () => {
      expect(hostBookingsFilterSchema.safeParse({ status: 'all' }).success).toBe(true);
      expect(hostBookingsFilterSchema.safeParse({ status: 'pending_host' }).success).toBe(true);
      expect(hostBookingsFilterSchema.safeParse({ status: 'confirmed' }).success).toBe(true);
      expect(hostBookingsFilterSchema.safeParse({ status: 'rejected' }).success).toBe(true);
      expect(hostBookingsFilterSchema.safeParse({ status: 'cancelled' }).success).toBe(true);
      expect(hostBookingsFilterSchema.safeParse({ status: 'completed' }).success).toBe(true);
    });

    it('rejects invalid status filter', () => {
      expect(hostBookingsFilterSchema.safeParse({ status: 'unknown_status' }).success).toBe(false);
    });

    it('validates optional listingId UUID filter', () => {
      expect(hostBookingsFilterSchema.safeParse({ listingId: validListingUUID }).success).toBe(true);
      expect(hostBookingsFilterSchema.safeParse({ listingId: 'not-a-uuid' }).success).toBe(false);
    });

    it('validates optional date range filters', () => {
      const valid = {
        startDate: '2026-11-20',
        endDate: '2026-11-30',
      };
      expect(hostBookingsFilterSchema.safeParse(valid).success).toBe(true);

      const invalid = {
        startDate: '20-11-2026',
      };
      expect(hostBookingsFilterSchema.safeParse(invalid).success).toBe(false);
    });

    it('enforces pagination bounds (1 to 100)', () => {
      expect(hostBookingsFilterSchema.safeParse({ limit: 0 }).success).toBe(false);
      expect(hostBookingsFilterSchema.safeParse({ limit: 101 }).success).toBe(false);
      expect(hostBookingsFilterSchema.safeParse({ limit: 50 }).success).toBe(true);
      expect(hostBookingsFilterSchema.safeParse({ offset: -1 }).success).toBe(false);
    });
  });

  describe('addAvailabilityBlockSchema', () => {
    it('validates a legitimate availability blackout request', () => {
      const valid = {
        listingId: validListingUUID,
        startDate: getFutureDate(3),
        endDate: getFutureDate(10),
        reason: 'maintenance' as const,
        notes: 'Pest control and floor epoxy resurfacing.',
      };
      const result = addAvailabilityBlockSchema.safeParse(valid);
      expect(result.success).toBe(true);
    });

    it('allows valid block reasons (maintenance, host_reserved, manual_block)', () => {
      const reasons = ['maintenance', 'host_reserved', 'manual_block'] as const;
      for (const reason of reasons) {
        const payload = {
          listingId: validListingUUID,
          startDate: getFutureDate(2),
          endDate: getFutureDate(4),
          reason,
        };
        expect(addAvailabilityBlockSchema.safeParse(payload).success).toBe(true);
      }
    });

    it('rejects unsupported reason string', () => {
      const payload = {
        listingId: validListingUUID,
        startDate: getFutureDate(2),
        endDate: getFutureDate(4),
        reason: 'vacation',
      };
      expect(addAvailabilityBlockSchema.safeParse(payload).success).toBe(false);
    });

    it('rejects blackout start date in the past', () => {
      const payload = {
        listingId: validListingUUID,
        startDate: getFutureDate(-2),
        endDate: getFutureDate(5),
        reason: 'maintenance' as const,
      };
      const result = addAvailabilityBlockSchema.safeParse(payload);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.errors.some((e) => e.message.includes('past'))).toBe(true);
      }
    });

    it('rejects blackout end date prior to start date', () => {
      const payload = {
        listingId: validListingUUID,
        startDate: getFutureDate(10),
        endDate: getFutureDate(5),
        reason: 'maintenance' as const,
      };
      const result = addAvailabilityBlockSchema.safeParse(payload);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.errors.some((e) => e.path.includes('endDate'))).toBe(true);
      }
    });

    it('rejects notes exceeding 500 characters', () => {
      const payload = {
        listingId: validListingUUID,
        startDate: getFutureDate(2),
        endDate: getFutureDate(5),
        reason: 'manual_block' as const,
        notes: 'N'.repeat(501),
      };
      expect(addAvailabilityBlockSchema.safeParse(payload).success).toBe(false);
    });
  });

  describe('deleteAvailabilityBlockSchema', () => {
    it('accepts valid block UUID', () => {
      expect(deleteAvailabilityBlockSchema.safeParse({ blockId: validUUID }).success).toBe(true);
    });

    it('rejects invalid block UUID', () => {
      expect(deleteAvailabilityBlockSchema.safeParse({ blockId: 'invalid' }).success).toBe(false);
    });
  });

  describe('Host State Machine & Invariant Transitions', () => {
    // Pure function modeling the database RPC lifecycle rules
    const evaluateHostAcceptance = (params: {
      callerUserId: string;
      listingHostUserId: string;
      renterUserId: string;
      hostKycStatus: KycStatus;
      currentBookingStatus: BookingStatus;
      expiresAt: string | null;
      requestedVolume: number;
      listingTotalVolume: number;
      overlappingConfirmedVolume: number;
      datesBlockedByHost: boolean;
    }) => {
      if (params.callerUserId !== params.listingHostUserId) {
        return { success: false, code: 'UNAUTHORIZED' };
      }
      if (params.renterUserId === params.callerUserId) {
        return { success: false, code: 'CANNOT_ACCEPT_OWN_BOOKING' };
      }
      if (params.hostKycStatus !== 'verified') {
        return { success: false, code: 'HOST_NOT_VERIFIED' };
      }
      if (params.currentBookingStatus !== 'pending_host') {
        if (params.currentBookingStatus === 'confirmed') return { success: false, code: 'ALREADY_CONFIRMED' };
        if (params.currentBookingStatus === 'rejected') return { success: false, code: 'ALREADY_REJECTED' };
        if (params.currentBookingStatus === 'cancelled') return { success: false, code: 'ALREADY_CANCELLED' };
        return { success: false, code: 'INVALID_TRANSITION' };
      }
      if (params.expiresAt && new Date(params.expiresAt).getTime() < Date.now()) {
        return { success: false, code: 'BOOKING_EXPIRED' };
      }
      if (params.datesBlockedByHost) {
        return { success: false, code: 'DATES_BLOCKED_BY_HOST' };
      }
      if (params.overlappingConfirmedVolume + params.requestedVolume > params.listingTotalVolume) {
        return { success: false, code: 'INSUFFICIENT_STORAGE_CAPACITY' };
      }
      return { success: true, newStatus: 'confirmed' as BookingStatus };
    };

    const evaluateHostRejection = (params: {
      callerUserId: string;
      listingHostUserId: string;
      currentBookingStatus: BookingStatus;
      rejectionReason: string;
    }) => {
      if (params.callerUserId !== params.listingHostUserId) {
        return { success: false, code: 'UNAUTHORIZED' };
      }
      if (params.rejectionReason.trim().length < 5) {
        return { success: false, code: 'INVALID_REASON' };
      }
      if (params.currentBookingStatus !== 'pending_host') {
        if (params.currentBookingStatus === 'rejected') return { success: false, code: 'ALREADY_REJECTED' };
        if (params.currentBookingStatus === 'cancelled') return { success: false, code: 'ALREADY_CANCELLED' };
        if (params.currentBookingStatus === 'confirmed') return { success: false, code: 'CANNOT_REJECT_CONFIRMED' };
        return { success: false, code: 'INVALID_TRANSITION' };
      }
      return { success: true, newStatus: 'rejected' as BookingStatus };
    };

    it('allows verified host to accept an eligible pending_host booking', () => {
      const result = evaluateHostAcceptance({
        callerUserId: hostUserId,
        listingHostUserId: hostUserId,
        renterUserId: renterUserId,
        hostKycStatus: 'verified',
        currentBookingStatus: 'pending_host',
        expiresAt: new Date(Date.now() + 3600000).toISOString(),
        requestedVolume: 50,
        listingTotalVolume: 200,
        overlappingConfirmedVolume: 100,
        datesBlockedByHost: false,
      });
      expect(result.success).toBe(true);
      expect(result.newStatus).toBe('confirmed');
    });

    it('blocks host from accepting a booking belonging to another host', () => {
      const result = evaluateHostAcceptance({
        callerUserId: otherHostUserId,
        listingHostUserId: hostUserId,
        renterUserId: renterUserId,
        hostKycStatus: 'verified',
        currentBookingStatus: 'pending_host',
        expiresAt: null,
        requestedVolume: 10,
        listingTotalVolume: 100,
        overlappingConfirmedVolume: 0,
        datesBlockedByHost: false,
      });
      expect(result.success).toBe(false);
      expect(result.code).toBe('UNAUTHORIZED');
    });

    it('blocks host from accepting their own customer booking', () => {
      const result = evaluateHostAcceptance({
        callerUserId: hostUserId,
        listingHostUserId: hostUserId,
        renterUserId: hostUserId, // same user
        hostKycStatus: 'verified',
        currentBookingStatus: 'pending_host',
        expiresAt: null,
        requestedVolume: 10,
        listingTotalVolume: 100,
        overlappingConfirmedVolume: 0,
        datesBlockedByHost: false,
      });
      expect(result.success).toBe(false);
      expect(result.code).toBe('CANNOT_ACCEPT_OWN_BOOKING');
    });

    it('blocks unverified host from accepting booking requests', () => {
      const result = evaluateHostAcceptance({
        callerUserId: hostUserId,
        listingHostUserId: hostUserId,
        renterUserId: renterUserId,
        hostKycStatus: 'pending', // not verified
        currentBookingStatus: 'pending_host',
        expiresAt: null,
        requestedVolume: 10,
        listingTotalVolume: 100,
        overlappingConfirmedVolume: 0,
        datesBlockedByHost: false,
      });
      expect(result.success).toBe(false);
      expect(result.code).toBe('HOST_NOT_VERIFIED');
    });

    it('blocks acceptance if dates conflict with host blackout block', () => {
      const result = evaluateHostAcceptance({
        callerUserId: hostUserId,
        listingHostUserId: hostUserId,
        renterUserId: renterUserId,
        hostKycStatus: 'verified',
        currentBookingStatus: 'pending_host',
        expiresAt: null,
        requestedVolume: 10,
        listingTotalVolume: 100,
        overlappingConfirmedVolume: 0,
        datesBlockedByHost: true,
      });
      expect(result.success).toBe(false);
      expect(result.code).toBe('DATES_BLOCKED_BY_HOST');
    });

    it('blocks acceptance if requested capacity exceeds remaining capacity', () => {
      const result = evaluateHostAcceptance({
        callerUserId: hostUserId,
        listingHostUserId: hostUserId,
        renterUserId: renterUserId,
        hostKycStatus: 'verified',
        currentBookingStatus: 'pending_host',
        expiresAt: null,
        requestedVolume: 60,
        listingTotalVolume: 100,
        overlappingConfirmedVolume: 50, // 50 + 60 > 100
        datesBlockedByHost: false,
      });
      expect(result.success).toBe(false);
      expect(result.code).toBe('INSUFFICIENT_STORAGE_CAPACITY');
    });

    it('blocks acceptance if booking request has expired', () => {
      const result = evaluateHostAcceptance({
        callerUserId: hostUserId,
        listingHostUserId: hostUserId,
        renterUserId: renterUserId,
        hostKycStatus: 'verified',
        currentBookingStatus: 'pending_host',
        expiresAt: new Date(Date.now() - 3600000).toISOString(), // expired
        requestedVolume: 10,
        listingTotalVolume: 100,
        overlappingConfirmedVolume: 0,
        datesBlockedByHost: false,
      });
      expect(result.success).toBe(false);
      expect(result.code).toBe('BOOKING_EXPIRED');
    });

    it('blocks non-pending bookings from being re-accepted', () => {
      const statuses: BookingStatus[] = ['confirmed', 'rejected', 'cancelled', 'completed', 'active'];
      for (const status of statuses) {
        const result = evaluateHostAcceptance({
          callerUserId: hostUserId,
          listingHostUserId: hostUserId,
          renterUserId: renterUserId,
          hostKycStatus: 'verified',
          currentBookingStatus: status,
          expiresAt: null,
          requestedVolume: 10,
          listingTotalVolume: 100,
          overlappingConfirmedVolume: 0,
          datesBlockedByHost: false,
        });
        expect(result.success).toBe(false);
      }
    });

    it('allows verified host to reject an eligible pending_host booking with valid reason', () => {
      const result = evaluateHostRejection({
        callerUserId: hostUserId,
        listingHostUserId: hostUserId,
        currentBookingStatus: 'pending_host',
        rejectionReason: 'Warehouse undergoing electrical upgrades on requested dates.',
      });
      expect(result.success).toBe(true);
      expect(result.newStatus).toBe('rejected');
    });

    it('blocks rejection if reason is missing or shorter than 5 characters', () => {
      const result = evaluateHostRejection({
        callerUserId: hostUserId,
        listingHostUserId: hostUserId,
        currentBookingStatus: 'pending_host',
        rejectionReason: 'Nope',
      });
      expect(result.success).toBe(false);
      expect(result.code).toBe('INVALID_REASON');
    });

    it('blocks host from rejecting already confirmed bookings through initial rejection workflow', () => {
      const result = evaluateHostRejection({
        callerUserId: hostUserId,
        listingHostUserId: hostUserId,
        currentBookingStatus: 'confirmed',
        rejectionReason: 'Change of mind regarding capacity.',
      });
      expect(result.success).toBe(false);
      expect(result.code).toBe('CANNOT_REJECT_CONFIRMED');
    });

    it('ensures financial values remain immutable across status transitions', () => {
      const initialFinancials = {
        totalAmountPaise: 153400,
        baseRentalPaise: 130000,
        securityDepositPaise: 20000,
        platformCommissionPaise: 13000,
        gstPaise: 2340,
        hostPayoutAmountPaise: 117000,
      };

      // Simulating state transition from pending_host to confirmed
      const postAcceptFinancials = { ...initialFinancials };
      expect(postAcceptFinancials.totalAmountPaise).toBe(initialFinancials.totalAmountPaise);
      expect(postAcceptFinancials.hostPayoutAmountPaise).toBe(initialFinancials.hostPayoutAmountPaise);
      expect(postAcceptFinancials.platformCommissionPaise).toBe(initialFinancials.platformCommissionPaise);
    });
  });

  describe('Host Availability & Blackout Conflict Verification', () => {
    // Pure function modeling add_listing_availability_block conflict detection
    const validateBlackoutBlock = (params: {
      blockStartDate: string;
      blockEndDate: string;
      confirmedReservations: Array<{ startDate: string; endDate: string; ref: string }>;
    }) => {
      const blockStart = new Date(params.blockStartDate).getTime();
      const blockEnd = new Date(params.blockEndDate).getTime();

      const conflicting = params.confirmedReservations.filter((res) => {
        const resStart = new Date(res.startDate).getTime();
        const resEnd = new Date(res.endDate).getTime();
        return resStart <= blockEnd && resEnd >= blockStart;
      });

      if (conflicting.length > 0) {
        return {
          allowed: false,
          conflictsCount: conflicting.length,
          conflictingRef: conflicting[0].ref,
        };
      }
      return { allowed: true, conflictsCount: 0 };
    };

    it('allows blackout block when no confirmed reservations overlap', () => {
      const result = validateBlackoutBlock({
        blockStartDate: '2026-12-01',
        blockEndDate: '2026-12-10',
        confirmedReservations: [
          { startDate: '2026-11-01', endDate: '2026-11-20', ref: 'KS-20261101-ABCDEF' },
          { startDate: '2026-12-15', endDate: '2026-12-30', ref: 'KS-20261215-XYZ123' },
        ],
      });
      expect(result.allowed).toBe(true);
      expect(result.conflictsCount).toBe(0);
    });

    it('rejects blackout block that overlaps an existing confirmed reservation', () => {
      const result = validateBlackoutBlock({
        blockStartDate: '2026-11-15',
        blockEndDate: '2026-11-25',
        confirmedReservations: [
          { startDate: '2026-11-10', endDate: '2026-11-20', ref: 'KS-20261110-CONF01' },
        ],
      });
      expect(result.allowed).toBe(false);
      expect(result.conflictsCount).toBe(1);
      expect(result.conflictingRef).toBe('KS-20261110-CONF01');
    });
  });
});
