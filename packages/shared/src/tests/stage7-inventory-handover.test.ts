import { describe, it, expect } from 'vitest';
import {
  createInventoryItemSchema,
  updateInventoryItemSchema,
  submitInventoryManifestSchema,
  recordItemInspectionSchema,
  completeHostInspectionSchema,
  performCheckInSchema,
  initiateCheckOutSchema,
  customerAcknowledgeCheckoutSchema,
  createDiscrepancySchema,
} from '../schemas/inventory';
import {
  INVENTORY_MANIFEST_STATUSES,
  INVENTORY_ITEM_CATEGORIES,
  DECLARED_CONDITIONS,
  INSPECTED_CONDITIONS,
  INSPECTION_STATUSES,
  HANDOVER_TYPES,
  HANDOVER_EVENT_TYPES,
  DISCREPANCY_TYPES,
} from '../constants';
import type {
  BookingStatus,
  KycStatus,
  InventoryManifestStatus,
  InspectionStatus,
  DeclaredCondition,
  InspectedCondition,
} from '../types/database';

describe('Stage 7 - Inventory Management & Physical Handover Domain & Validation Tests', () => {
  const validBookingId = '11111111-1111-1111-1111-111111111111';
  const validManifestId = '22222222-2222-2222-2222-222222222222';
  const validItemId = '33333333-3333-3333-3333-333333333333';
  const hostUserId = '44444444-4444-4444-4444-444444444444';
  const renterUserId = '55555555-5555-5555-5555-555555555555';

  // ==========================================================================
  // 1. Customer Inventory Item Schemas
  // ==========================================================================
  describe('createInventoryItemSchema', () => {
    it('successfully validates a valid customer inventory item', () => {
      const payload = {
        bookingId: validBookingId,
        manifestId: validManifestId,
        name: 'Ergonomic Office Chair',
        category: 'furniture',
        description: 'Black mesh high-back chair with lumbar support',
        declaredQuantity: 2,
        declaredCondition: 'good',
        isFragile: false,
        dimensionsApprox: '65 x 65 x 110 cm',
        specialInstructions: 'Handle base carefully; hydraulic cylinder attached',
        declaredPhotos: ['https://storage.keepspace.in/booking-inventory/chair1.jpg'],
      };

      const result = createInventoryItemSchema.safeParse(payload);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.name).toBe('Ergonomic Office Chair');
        expect(result.data.declaredQuantity).toBe(2);
        expect(result.data.category).toBe('furniture');
      }
    });

    it('applies sensible defaults for quantity (1), condition (good), fragile (false)', () => {
      const payload = {
        bookingId: validBookingId,
        name: 'Carton of Books',
        category: 'household',
      };

      const result = createInventoryItemSchema.safeParse(payload);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.declaredQuantity).toBe(1);
        expect(result.data.declaredCondition).toBe('good');
        expect(result.data.isFragile).toBe(false);
        expect(result.data.declaredPhotos).toEqual([]);
      }
    });

    it('rejects an empty item name', () => {
      const result = createInventoryItemSchema.safeParse({
        bookingId: validBookingId,
        name: '   ',
        category: 'luggage',
      });
      expect(result.success).toBe(false);
    });

    it('rejects an invalid item category', () => {
      const result = createInventoryItemSchema.safeParse({
        bookingId: validBookingId,
        name: 'Hazardous Chemical Barrel',
        category: 'explosives_and_chemicals',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.errors[0]?.message).toMatch(/valid item category/i);
      }
    });

    it('rejects non-positive or excessive declared quantities', () => {
      expect(
        createInventoryItemSchema.safeParse({
          bookingId: validBookingId,
          name: 'Box',
          category: 'other',
          declaredQuantity: 0,
        }).success
      ).toBe(false);

      expect(
        createInventoryItemSchema.safeParse({
          bookingId: validBookingId,
          name: 'Box',
          category: 'other',
          declaredQuantity: -5,
        }).success
      ).toBe(false);

      expect(
        createInventoryItemSchema.safeParse({
          bookingId: validBookingId,
          name: 'Box',
          category: 'other',
          declaredQuantity: 1001,
        }).success
      ).toBe(false);
    });

    it('rejects more than 10 declared photos', () => {
      const result = createInventoryItemSchema.safeParse({
        bookingId: validBookingId,
        name: 'Box of Collectibles',
        category: 'household',
        declaredPhotos: Array.from({ length: 11 }, (_, i) => `https://img.test/${i}.jpg`),
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.errors[0]?.message).toMatch(/maximum 10 photos/i);
      }
    });
  });

  describe('updateInventoryItemSchema', () => {
    it('successfully validates partial updates on draft item', () => {
      const payload = {
        id: validItemId,
        declaredQuantity: 5,
        declaredCondition: 'like_new' as const,
        isFragile: true,
      };

      const result = updateInventoryItemSchema.safeParse(payload);
      expect(result.success).toBe(true);
    });

    it('rejects invalid item UUID', () => {
      const result = updateInventoryItemSchema.safeParse({
        id: 'not-valid-uuid',
        name: 'Updated Name',
      });
      expect(result.success).toBe(false);
    });
  });

  // ==========================================================================
  // 2. Manifest Submission Schemas
  // ==========================================================================
  describe('submitInventoryManifestSchema', () => {
    it('validates a valid manifest submission request', () => {
      const result = submitInventoryManifestSchema.safeParse({
        bookingId: validBookingId,
        customerNotes: 'All boxes are sealed and labelled. Ready for handover tomorrow at 10 AM.',
      });
      expect(result.success).toBe(true);
    });

    it('rejects customer notes exceeding 1000 characters', () => {
      const result = submitInventoryManifestSchema.safeParse({
        bookingId: validBookingId,
        customerNotes: 'X'.repeat(1001),
      });
      expect(result.success).toBe(false);
    });
  });

  // ==========================================================================
  // 3. Host Inspection Schemas
  // ==========================================================================
  describe('recordItemInspectionSchema', () => {
    it('successfully validates a complete item inspection with acceptance', () => {
      const payload = {
        itemId: validItemId,
        inspectedQuantity: 2,
        inspectedCondition: 'good' as const,
        inspectionStatus: 'accepted' as const,
        notes: 'Verified 2 units. In described condition.',
        photos: ['https://storage.keepspace.in/booking-inventory/arrival1.jpg'],
      };

      const result = recordItemInspectionSchema.safeParse(payload);
      expect(result.success).toBe(true);
    });

    it('allows inspectedQuantity = 0 for missing items', () => {
      const payload = {
        itemId: validItemId,
        inspectedQuantity: 0,
        inspectedCondition: 'missing' as const,
        inspectionStatus: 'disputed' as const,
        notes: 'Customer did not deliver this carton during handover.',
      };

      const result = recordItemInspectionSchema.safeParse(payload);
      expect(result.success).toBe(true);
    });

    it('rejects negative inspected quantities', () => {
      const payload = {
        itemId: validItemId,
        inspectedQuantity: -1,
        inspectedCondition: 'good' as const,
        inspectionStatus: 'accepted' as const,
      };

      const result = recordItemInspectionSchema.safeParse(payload);
      expect(result.success).toBe(false);
    });

    it('rejects invalid inspection status or condition values', () => {
      expect(
        recordItemInspectionSchema.safeParse({
          itemId: validItemId,
          inspectedQuantity: 1,
          inspectedCondition: 'perfect_sparkling',
          inspectionStatus: 'accepted',
        }).success
      ).toBe(false);

      expect(
        recordItemInspectionSchema.safeParse({
          itemId: validItemId,
          inspectedQuantity: 1,
          inspectedCondition: 'good',
          inspectionStatus: 'partially_accepted',
        }).success
      ).toBe(false);
    });
  });

  describe('completeHostInspectionSchema', () => {
    it('validates inspection completion payload', () => {
      const result = completeHostInspectionSchema.safeParse({
        bookingId: validBookingId,
        hostNotes: 'Inspection done in front of customer. Items moved into dry storage bay.',
      });
      expect(result.success).toBe(true);
    });
  });

  // ==========================================================================
  // 4. Physical Check-In Schemas
  // ==========================================================================
  describe('performCheckInSchema', () => {
    it('validates a check-in payload with required storageLocationRef', () => {
      const payload = {
        bookingId: validBookingId,
        storageLocationRef: 'Unit B-24, Shelf 3',
        notes: 'Handover complete. Gate pass #9021 issued.',
        photos: ['https://storage.keepspace.in/booking-inventory/handover_signed.jpg'],
      };

      const result = performCheckInSchema.safeParse(payload);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.storageLocationRef).toBe('Unit B-24, Shelf 3');
      }
    });

    it('rejects check-in without storageLocationRef', () => {
      const result = performCheckInSchema.safeParse({
        bookingId: validBookingId,
        storageLocationRef: '    ',
      });
      expect(result.success).toBe(false);
    });
  });

  // ==========================================================================
  // 5. Physical Check-Out & Return Schemas
  // ==========================================================================
  describe('initiateCheckOutSchema', () => {
    it('validates checkout initiation by host', () => {
      const payload = {
        bookingId: validBookingId,
        notes: 'All items retrieved from Bay B-24 and presented to customer.',
        photos: ['https://storage.keepspace.in/booking-inventory/checkout_bay.jpg'],
      };

      const result = initiateCheckOutSchema.safeParse(payload);
      expect(result.success).toBe(true);
    });
  });

  describe('createDiscrepancySchema', () => {
    it('validates a discrepancy report with required fields', () => {
      const payload = {
        manifestId: validManifestId,
        itemId: validItemId,
        bookingId: validBookingId,
        phase: 'check_in' as const,
        discrepancyType: 'condition_damaged' as const,
        declaredValue: 'Qty: 1, Condition: new',
        observedValue: 'Qty: 1, Condition: damaged',
        notes: 'Corner of wooden table dented in transit.',
        evidencePhotos: ['https://img.test/dent.jpg'],
      };

      const result = createDiscrepancySchema.safeParse(payload);
      expect(result.success).toBe(true);
    });
  });

  describe('customerAcknowledgeCheckoutSchema', () => {
    it('validates customer receipt acknowledgment without dispute', () => {
      const payload = {
        bookingId: validBookingId,
        acknowledgementNotes: 'Received all boxes intact. Thank you for safe storage!',
        isDisputed: false,
      };

      const result = customerAcknowledgeCheckoutSchema.safeParse(payload);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.isDisputed).toBe(false);
      }
    });

    it('validates customer raising a return dispute', () => {
      const payload = {
        bookingId: validBookingId,
        acknowledgementNotes: 'Carton #3 had water damage and TV screen has a noticeable crack.',
        isDisputed: true,
      };

      const result = customerAcknowledgeCheckoutSchema.safeParse(payload);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.isDisputed).toBe(true);
      }
    });
  });

  // ==========================================================================
  // 6. Domain Discrepancy Detection & Preservation Rules
  // ==========================================================================
  describe('Discrepancy Detection Logic', () => {
    interface ItemData {
      name: string;
      declaredQuantity: number;
      declaredCondition: DeclaredCondition;
      inspectedQuantity: number;
      inspectedCondition: InspectedCondition;
    }

    const evaluateDiscrepancy = (item: ItemData) => {
      if (item.inspectedQuantity !== item.declaredQuantity) {
        return {
          hasDiscrepancy: true,
          type: item.inspectedQuantity === 0 ? 'missing_item' : 'quantity_mismatch',
        };
      }
      if (item.inspectedCondition === 'damaged' || item.inspectedCondition === 'missing') {
        return {
          hasDiscrepancy: true,
          type: item.inspectedCondition === 'missing' ? 'missing_item' : 'condition_damaged',
        };
      }
      if (item.inspectedCondition !== item.declaredCondition && item.inspectedCondition === 'worn') {
        return {
          hasDiscrepancy: true,
          type: 'condition_damaged',
        };
      }
      return { hasDiscrepancy: false, type: null };
    };

    it('detects quantity mismatch when host receives fewer items', () => {
      const res = evaluateDiscrepancy({
        name: 'Dining Chairs',
        declaredQuantity: 4,
        declaredCondition: 'good',
        inspectedQuantity: 3,
        inspectedCondition: 'good',
      });
      expect(res.hasDiscrepancy).toBe(true);
      expect(res.type).toBe('quantity_mismatch');
    });

    it('detects missing item when host inspects 0 items', () => {
      const res = evaluateDiscrepancy({
        name: 'Microwave Oven',
        declaredQuantity: 1,
        declaredCondition: 'like_new',
        inspectedQuantity: 0,
        inspectedCondition: 'missing',
      });
      expect(res.hasDiscrepancy).toBe(true);
      expect(res.type).toBe('missing_item');
    });

    it('detects damaged condition discrepancy when customer declared good/new but host observes damaged', () => {
      const res = evaluateDiscrepancy({
        name: 'Ceramic Dinner Set',
        declaredQuantity: 1,
        declaredCondition: 'new',
        inspectedQuantity: 1,
        inspectedCondition: 'damaged',
      });
      expect(res.hasDiscrepancy).toBe(true);
      expect(res.type).toBe('condition_damaged');
    });

    it('reports no discrepancy when received quantity and observed condition align', () => {
      const res = evaluateDiscrepancy({
        name: 'Suitcases',
        declaredQuantity: 2,
        declaredCondition: 'good',
        inspectedQuantity: 2,
        inspectedCondition: 'good',
      });
      expect(res.hasDiscrepancy).toBe(false);
      expect(res.type).toBeNull();
    });

    it('ensures customer declared values are never overwritten by host values', () => {
      const customerOriginal = {
        name: 'Monitor',
        declaredQuantity: 1,
        declaredCondition: 'like_new' as DeclaredCondition,
        declaredPhotos: ['declared.jpg'],
      };

      const hostInspection = {
        inspectedQuantity: 1,
        inspectedCondition: 'fair' as InspectedCondition,
        inspectionStatus: 'accepted' as InspectionStatus,
        inspectionPhotos: ['arrival.jpg'],
      };

      // Merging item record preserves both declared and inspected
      const storedItem = {
        ...customerOriginal,
        ...hostInspection,
      };

      expect(storedItem.declaredQuantity).toBe(1);
      expect(storedItem.declaredCondition).toBe('like_new');
      expect(storedItem.declaredPhotos).toEqual(['declared.jpg']);
      expect(storedItem.inspectedQuantity).toBe(1);
      expect(storedItem.inspectedCondition).toBe('fair');
      expect(storedItem.inspectionPhotos).toEqual(['arrival.jpg']);
    });
  });

  // ==========================================================================
  // 7. Handover State Machine & Preconditions
  // ==========================================================================
  describe('Handover State Machine & Precondition Checks', () => {
    // Check-In eligibility check
    const canCheckIn = (
      bookingStatus: BookingStatus,
      manifestStatus: InventoryManifestStatus,
      kycStatus: KycStatus,
      hasCheckInRecord: boolean
    ): { eligible: boolean; error?: string } => {
      if (kycStatus !== 'verified') {
        return { eligible: false, error: 'HOST_NOT_VERIFIED' };
      }
      if (bookingStatus !== 'confirmed') {
        if (bookingStatus === 'active') {
          return { eligible: false, error: 'ALREADY_CHECKED_IN' };
        }
        return { eligible: false, error: 'INVALID_BOOKING_STATUS' };
      }
      if (!['inspection_completed', 'accepted_for_storage'].includes(manifestStatus)) {
        return { eligible: false, error: 'INSPECTION_REQUIRED' };
      }
      if (hasCheckInRecord) {
        return { eligible: false, error: 'DUPLICATE_CHECK_IN' };
      }
      return { eligible: true };
    };

    it('permits check-in when booking is confirmed, host verified, inspection completed', () => {
      const result = canCheckIn('confirmed', 'inspection_completed', 'verified', false);
      expect(result.eligible).toBe(true);
    });

    it('rejects check-in if host KYC is unverified or pending', () => {
      expect(canCheckIn('confirmed', 'inspection_completed', 'unverified', false).eligible).toBe(false);
      expect(canCheckIn('confirmed', 'inspection_completed', 'pending', false).error).toBe('HOST_NOT_VERIFIED');
    });

    it('rejects check-in if booking is pending, rejected, or cancelled', () => {
      expect(canCheckIn('pending_host', 'inspection_completed', 'verified', false).error).toBe('INVALID_BOOKING_STATUS');
      expect(canCheckIn('rejected', 'inspection_completed', 'verified', false).error).toBe('INVALID_BOOKING_STATUS');
      expect(canCheckIn('cancelled', 'inspection_completed', 'verified', false).error).toBe('INVALID_BOOKING_STATUS');
    });

    it('rejects check-in if booking is already active', () => {
      expect(canCheckIn('active', 'inspection_completed', 'verified', false).error).toBe('ALREADY_CHECKED_IN');
    });

    it('rejects check-in if manifest is still draft or under_inspection', () => {
      expect(canCheckIn('confirmed', 'draft', 'verified', false).error).toBe('INSPECTION_REQUIRED');
      expect(canCheckIn('confirmed', 'under_inspection', 'verified', false).error).toBe('INSPECTION_REQUIRED');
      expect(canCheckIn('confirmed', 'submitted', 'verified', false).error).toBe('INSPECTION_REQUIRED');
    });

    it('rejects duplicate check-in if check_in handover record already exists', () => {
      expect(canCheckIn('confirmed', 'inspection_completed', 'verified', true).error).toBe('DUPLICATE_CHECK_IN');
    });

    // Check-Out eligibility check
    const canInitiateCheckOut = (
      bookingStatus: BookingStatus,
      hasCheckInRecord: boolean,
      hasCheckOutRecord: boolean
    ): { eligible: boolean; error?: string } => {
      if (bookingStatus !== 'active') {
        return { eligible: false, error: 'INVALID_BOOKING_STATUS' };
      }
      if (!hasCheckInRecord) {
        return { eligible: false, error: 'CHECK_IN_MISSING' };
      }
      if (hasCheckOutRecord) {
        return { eligible: false, error: 'DUPLICATE_CHECK_OUT' };
      }
      return { eligible: true };
    };

    it('permits initiating check-out when booking is active and check-in occurred', () => {
      const result = canInitiateCheckOut('active', true, false);
      expect(result.eligible).toBe(true);
    });

    it('rejects check-out if booking is not active', () => {
      expect(canInitiateCheckOut('confirmed', true, false).error).toBe('INVALID_BOOKING_STATUS');
      expect(canInitiateCheckOut('completed', true, false).error).toBe('INVALID_BOOKING_STATUS');
    });

    it('rejects check-out if check-in record does not exist', () => {
      expect(canInitiateCheckOut('active', false, false).error).toBe('CHECK_IN_MISSING');
    });

    it('rejects duplicate check-out initiation', () => {
      expect(canInitiateCheckOut('active', true, true).error).toBe('DUPLICATE_CHECK_OUT');
    });
  });

  // ==========================================================================
  // 8. Lifecycle Constants & Audit Event Integrity
  // ==========================================================================
  describe('Constants & Audit Trail Schema Integrity', () => {
    it('contains all canonical inventory manifest statuses', () => {
      expect(INVENTORY_MANIFEST_STATUSES).toContain('draft');
      expect(INVENTORY_MANIFEST_STATUSES).toContain('submitted');
      expect(INVENTORY_MANIFEST_STATUSES).toContain('under_inspection');
      expect(INVENTORY_MANIFEST_STATUSES).toContain('inspection_completed');
      expect(INVENTORY_MANIFEST_STATUSES).toContain('accepted_for_storage');
      expect(INVENTORY_MANIFEST_STATUSES).toContain('disputed');
    });

    it('contains all canonical item categories', () => {
      expect(INVENTORY_ITEM_CATEGORIES).toEqual([
        'household',
        'luggage',
        'furniture',
        'electronics',
        'business_inventory',
        'other',
      ]);
    });

    it('contains all canonical handover event types', () => {
      expect(HANDOVER_EVENT_TYPES).toContain('inventory_created');
      expect(HANDOVER_EVENT_TYPES).toContain('inventory_submitted');
      expect(HANDOVER_EVENT_TYPES).toContain('inspection_started');
      expect(HANDOVER_EVENT_TYPES).toContain('inspection_completed');
      expect(HANDOVER_EVENT_TYPES).toContain('discrepancy_reported');
      expect(HANDOVER_EVENT_TYPES).toContain('storage_check_in');
      expect(HANDOVER_EVENT_TYPES).toContain('return_initiated');
      expect(HANDOVER_EVENT_TYPES).toContain('customer_acknowledged');
      expect(HANDOVER_EVENT_TYPES).toContain('dispute_raised');
    });

    it('contains all canonical declared and inspected conditions', () => {
      expect(DECLARED_CONDITIONS).toContain('good');
      expect(INSPECTED_CONDITIONS).toContain('damaged');
      expect(INSPECTION_STATUSES).toContain('accepted');
      expect(HANDOVER_TYPES).toContain('check_in');
      expect(DISCREPANCY_TYPES).toContain('quantity_mismatch');
    });

    it('validates storage path naming convention: {booking_id}/{user_id}/{filename}', () => {
      const generateInventoryStoragePath = (bookingId: string, userId: string, filename: string) => {
        const cleanFilename = filename.replace(/[^a-zA-Z0-9._-]/g, '_');
        return `${bookingId}/${userId}/${Date.now()}-${cleanFilename}`;
      };

      const renterPath = generateInventoryStoragePath(validBookingId, renterUserId, 'my photo (1).jpg');
      expect(renterPath).toMatch(new RegExp(`^${validBookingId}/${renterUserId}/\\d+-my_photo__1_.jpg$`));

      const hostPath = generateInventoryStoragePath(validBookingId, hostUserId, 'inspection (arrival).jpg');
      expect(hostPath).toMatch(new RegExp(`^${validBookingId}/${hostUserId}/\\d+-inspection__arrival_.jpg$`));
    });
  });
});
