import { z } from 'zod';
import {
  INVENTORY_ITEM_CATEGORIES,
  DECLARED_CONDITIONS,
  INSPECTED_CONDITIONS,
  INSPECTION_STATUSES,
  DISCREPANCY_TYPES,
  HANDOVER_TYPES,
} from '../constants';

/**
 * Schema for customer adding an inventory item
 */
export const createInventoryItemSchema = z.object({
  manifestId: z.string().uuid('Invalid manifest identifier').optional(),
  bookingId: z.string().uuid('Invalid booking identifier'),
  name: z
    .string()
    .trim()
    .min(1, 'Item name is required')
    .max(100, 'Item name cannot exceed 100 characters'),
  category: z.enum(INVENTORY_ITEM_CATEGORIES, {
    errorMap: () => ({ message: 'Please select a valid item category' }),
  }),
  description: z
    .string()
    .max(500, 'Description cannot exceed 500 characters')
    .optional()
    .nullable(),
  declaredQuantity: z
    .number()
    .int('Quantity must be an integer')
    .min(1, 'Quantity must be at least 1')
    .max(1000, 'Quantity cannot exceed 1000')
    .default(1),
  declaredCondition: z
    .enum(DECLARED_CONDITIONS, {
      errorMap: () => ({ message: 'Please select a valid declared condition' }),
    })
    .default('good'),
  isFragile: z.boolean().default(false),
  dimensionsApprox: z
    .string()
    .max(100, 'Dimensions cannot exceed 100 characters')
    .optional()
    .nullable(),
  specialInstructions: z
    .string()
    .max(500, 'Special instructions cannot exceed 500 characters')
    .optional()
    .nullable(),
  declaredPhotos: z.array(z.string()).max(10, 'Maximum 10 photos allowed').default([]),
});

export type CreateInventoryItemInput = z.infer<typeof createInventoryItemSchema>;

/**
 * Schema for customer updating an eligible draft inventory item
 */
export const updateInventoryItemSchema = z.object({
  id: z.string().uuid('Invalid item identifier'),
  name: z
    .string()
    .trim()
    .min(1, 'Item name is required')
    .max(100, 'Item name cannot exceed 100 characters')
    .optional(),
  category: z.enum(INVENTORY_ITEM_CATEGORIES).optional(),
  description: z
    .string()
    .max(500, 'Description cannot exceed 500 characters')
    .optional()
    .nullable(),
  declaredQuantity: z
    .number()
    .int('Quantity must be an integer')
    .min(1, 'Quantity must be at least 1')
    .max(1000, 'Quantity cannot exceed 1000')
    .optional(),
  declaredCondition: z.enum(DECLARED_CONDITIONS).optional(),
  isFragile: z.boolean().optional(),
  dimensionsApprox: z
    .string()
    .max(100, 'Dimensions cannot exceed 100 characters')
    .optional()
    .nullable(),
  specialInstructions: z
    .string()
    .max(500, 'Special instructions cannot exceed 500 characters')
    .optional()
    .nullable(),
  declaredPhotos: z.array(z.string()).max(10, 'Maximum 10 photos allowed').optional(),
});

export type UpdateInventoryItemInput = z.infer<typeof updateInventoryItemSchema>;

/**
 * Schema for customer submitting inventory manifest
 */
export const submitInventoryManifestSchema = z.object({
  bookingId: z.string().uuid('Invalid booking identifier'),
  customerNotes: z
    .string()
    .max(1000, 'Notes cannot exceed 1000 characters')
    .optional()
    .nullable(),
});

export type SubmitInventoryManifestInput = z.infer<typeof submitInventoryManifestSchema>;

/**
 * Schema for host recording inspection of an item
 */
export const recordItemInspectionSchema = z.object({
  itemId: z.string().uuid('Invalid item identifier'),
  inspectedQuantity: z
    .number()
    .int('Quantity must be an integer')
    .min(0, 'Inspected quantity cannot be negative')
    .max(1000, 'Inspected quantity cannot exceed 1000'),
  inspectedCondition: z.enum(INSPECTED_CONDITIONS, {
    errorMap: () => ({ message: 'Please select a valid inspected condition' }),
  }),
  inspectionStatus: z.enum(INSPECTION_STATUSES, {
    errorMap: () => ({ message: 'Please select a valid inspection status' }),
  }),
  notes: z
    .string()
    .max(1000, 'Inspection notes cannot exceed 1000 characters')
    .optional()
    .nullable(),
  photos: z.array(z.string()).max(10, 'Maximum 10 photos allowed').default([]),
});

export type RecordItemInspectionInput = z.infer<typeof recordItemInspectionSchema>;

/**
 * Schema for host completing inspection
 */
export const completeHostInspectionSchema = z.object({
  bookingId: z.string().uuid('Invalid booking identifier'),
  hostNotes: z
    .string()
    .max(1000, 'Host notes cannot exceed 1000 characters')
    .optional()
    .nullable(),
});

export type CompleteHostInspectionInput = z.infer<typeof completeHostInspectionSchema>;

/**
 * Schema for physical check-in
 */
export const performCheckInSchema = z.object({
  bookingId: z.string().uuid('Invalid booking identifier'),
  storageLocationRef: z
    .string()
    .trim()
    .min(1, 'Please specify storage location reference (e.g. Bay 3, Shelf B)')
    .max(100, 'Location reference cannot exceed 100 characters'),
  notes: z
    .string()
    .max(1000, 'Notes cannot exceed 1000 characters')
    .optional()
    .nullable(),
  photos: z.array(z.string()).max(10, 'Maximum 10 photos allowed').default([]),
});

export type PerformCheckInInput = z.infer<typeof performCheckInSchema>;

/**
 * Schema for initiating return / check-out
 */
export const initiateCheckOutSchema = z.object({
  bookingId: z.string().uuid('Invalid booking identifier'),
  notes: z
    .string()
    .max(1000, 'Notes cannot exceed 1000 characters')
    .optional()
    .nullable(),
  photos: z.array(z.string()).max(10, 'Maximum 10 photos allowed').default([]),
});

export type InitiateCheckOutInput = z.infer<typeof initiateCheckOutSchema>;

/**
 * Schema for customer acknowledging checkout / return
 */
export const customerAcknowledgeCheckoutSchema = z.object({
  bookingId: z.string().uuid('Invalid booking identifier'),
  acknowledgementNotes: z
    .string()
    .max(1000, 'Notes cannot exceed 1000 characters')
    .optional()
    .nullable(),
  isDisputed: z.boolean().default(false),
});

export type CustomerAcknowledgeCheckoutInput = z.infer<typeof customerAcknowledgeCheckoutSchema>;

/**
 * Schema for recording inventory discrepancy
 */
export const createDiscrepancySchema = z.object({
  manifestId: z.string().uuid('Invalid manifest identifier'),
  itemId: z.string().uuid('Invalid item identifier'),
  bookingId: z.string().uuid('Invalid booking identifier'),
  phase: z.enum(HANDOVER_TYPES),
  discrepancyType: z.enum(DISCREPANCY_TYPES),
  declaredValue: z.string().min(1, 'Declared value is required'),
  observedValue: z.string().min(1, 'Observed value is required'),
  notes: z
    .string()
    .trim()
    .min(1, 'Notes are required')
    .max(1000, 'Notes cannot exceed 1000 characters'),
  evidencePhotos: z.array(z.string()).max(10).default([]),
});

export type CreateDiscrepancyInput = z.infer<typeof createDiscrepancySchema>;
