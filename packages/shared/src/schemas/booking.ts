import { z } from 'zod';
import { BOOKING_STATUSES } from '../constants';

export const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Validates that a date string is YYYY-MM-DD and not in the past (based on local date)
 */
export function isNotPastDate(dateStr: string): boolean {
  if (!DATE_REGEX.test(dateStr)) return false;
  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  return dateStr >= todayStr;
}

/**
 * Schema for customer booking request creation
 */
export const createBookingSchema = z
  .object({
    listingId: z.string().uuid('Please select a valid storage listing'),
    startDate: z
      .string()
      .regex(DATE_REGEX, 'Start date must be in YYYY-MM-DD format')
      .refine(isNotPastDate, {
        message: 'Start date cannot be in the past',
      }),
    endDate: z.string().regex(DATE_REGEX, 'End date must be in YYYY-MM-DD format'),
    volumeCuft: z
      .number()
      .positive('Volume must be greater than zero')
      .max(500000, 'Volume exceeds maximum capacity'),
    areaSqft: z
      .number()
      .positive('Area must be greater than zero')
      .max(50000, 'Area exceeds maximum capacity'),
    customerNotes: z
      .string()
      .max(1000, 'Customer notes cannot exceed 1000 characters')
      .optional()
      .nullable(),
  })
  .refine(
    (data) => {
      return data.endDate >= data.startDate;
    },
    {
      message: 'End date must be on or after start date',
      path: ['endDate'],
    }
  );

export type CreateBookingInput = z.infer<typeof createBookingSchema>;

/**
 * Schema for customer cancellation
 */
export const cancelBookingSchema = z.object({
  bookingId: z.string().uuid('Invalid booking identifier'),
  cancellationReason: z
    .string()
    .trim()
    .min(5, 'Please provide a cancellation reason with at least 5 characters')
    .max(500, 'Cancellation reason cannot exceed 500 characters'),
});

export type CancelBookingInput = z.infer<typeof cancelBookingSchema>;

/**
 * Schema for real-time availability check
 */
export const checkAvailabilitySchema = z
  .object({
    listingId: z.string().uuid('Invalid listing identifier'),
    startDate: z
      .string()
      .regex(DATE_REGEX, 'Start date must be in YYYY-MM-DD format')
      .refine(isNotPastDate, {
        message: 'Start date cannot be in the past',
      }),
    endDate: z.string().regex(DATE_REGEX, 'End date must be in YYYY-MM-DD format'),
    volumeCuft: z.number().positive('Volume must be greater than zero').default(1),
    areaSqft: z.number().positive('Area must be greater than zero').default(1),
  })
  .refine(
    (data) => {
      return data.endDate >= data.startDate;
    },
    {
      message: 'End date must be on or after start date',
      path: ['endDate'],
    }
  );

export type CheckAvailabilityInput = z.infer<typeof checkAvailabilitySchema>;

/**
 * Filter schema for customer bookings list
 */
export const customerBookingsFilterSchema = z.object({
  status: z
    .union([z.enum(BOOKING_STATUSES), z.literal('all')])
    .default('all'),
  limit: z.number().int().min(1).max(100).default(20),
  offset: z.number().int().min(0).default(0),
});

export type CustomerBookingsFilter = z.input<typeof customerBookingsFilterSchema>;

/**
 * Schema for host accepting a booking request
 */
export const acceptBookingSchema = z.object({
  bookingId: z.string().uuid('Invalid booking identifier'),
});

export type AcceptBookingInput = z.infer<typeof acceptBookingSchema>;

/**
 * Schema for host rejecting a booking request (reason mandatory)
 */
export const rejectBookingSchema = z.object({
  bookingId: z.string().uuid('Invalid booking identifier'),
  rejectionReason: z
    .string()
    .trim()
    .min(5, 'Rejection reason must be at least 5 characters long')
    .max(500, 'Rejection reason cannot exceed 500 characters'),
});

export type RejectBookingInput = z.infer<typeof rejectBookingSchema>;

/**
 * Filter schema for host bookings dashboard
 */
export const hostBookingsFilterSchema = z.object({
  status: z
    .union([z.enum(BOOKING_STATUSES), z.literal('all')])
    .default('all'),
  listingId: z.string().uuid().optional().nullable(),
  startDate: z.string().regex(DATE_REGEX, 'Start date must be YYYY-MM-DD').optional().nullable(),
  endDate: z.string().regex(DATE_REGEX, 'End date must be YYYY-MM-DD').optional().nullable(),
  limit: z.number().int().min(1).max(100).default(20),
  offset: z.number().int().min(0).default(0),
});

export type HostBookingsFilter = z.input<typeof hostBookingsFilterSchema>;

/**
 * Schema for adding a host listing blackout block
 */
export const addAvailabilityBlockSchema = z
  .object({
    listingId: z.string().uuid('Invalid listing identifier'),
    startDate: z
      .string()
      .regex(DATE_REGEX, 'Start date must be in YYYY-MM-DD format')
      .refine(isNotPastDate, {
        message: 'Start date cannot be in the past',
      }),
    endDate: z.string().regex(DATE_REGEX, 'End date must be in YYYY-MM-DD format'),
    reason: z.enum(['maintenance', 'host_reserved', 'manual_block']),
    notes: z.string().max(500, 'Notes cannot exceed 500 characters').optional().nullable(),
  })
  .refine(
    (data) => {
      return data.endDate >= data.startDate;
    },
    {
      message: 'End date must be on or after start date',
      path: ['endDate'],
    }
  );

export type AddAvailabilityBlockInput = z.infer<typeof addAvailabilityBlockSchema>;

/**
 * Schema for deleting an availability block
 */
export const deleteAvailabilityBlockSchema = z.object({
  blockId: z.string().uuid('Invalid block identifier'),
});

export type DeleteAvailabilityBlockInput = z.infer<typeof deleteAvailabilityBlockSchema>;
