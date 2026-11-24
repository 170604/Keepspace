import { z } from 'zod';
import { STORAGE_TYPES, ACCESS_TYPES } from '../constants';
import { INDIAN_PINCODE_REGEX } from './host';

export const createListingSchema = z.object({
  categoryId: z.string().uuid('Please select a valid storage category'),
  title: z
    .string()
    .min(5, 'Title must be at least 5 characters')
    .max(100, 'Title cannot exceed 100 characters'),
  description: z
    .string()
    .min(20, 'Description must be at least 20 characters to help renters understand your space')
    .max(2000, 'Description cannot exceed 2000 characters'),
  storageType: z.enum(STORAGE_TYPES, {
    errorMap: () => ({ message: 'Please select a valid storage type' }),
  }),
  addressLine1: z
    .string()
    .min(3, 'Address line 1 must be at least 3 characters')
    .max(150, 'Address line 1 cannot exceed 150 characters'),
  addressLine2: z
    .string()
    .max(150, 'Address line 2 cannot exceed 150 characters')
    .optional()
    .nullable(),
  city: z
    .string()
    .min(2, 'City must be at least 2 characters')
    .max(80, 'City cannot exceed 80 characters'),
  state: z
    .string()
    .min(2, 'State must be at least 2 characters')
    .max(80, 'State cannot exceed 80 characters'),
  postalCode: z
    .string()
    .regex(INDIAN_PINCODE_REGEX, 'Please enter a valid 6-digit Indian PIN code'),
  latitude: z
    .number()
    .min(-90, 'Latitude must be between -90 and 90')
    .max(90, 'Latitude must be between -90 and 90'),
  longitude: z
    .number()
    .min(-180, 'Longitude must be between -180 and 180')
    .max(180, 'Longitude must be between -180 and 180'),
  totalVolumeCuft: z
    .number()
    .positive('Volume must be a positive number in cubic feet')
    .max(500000, 'Volume exceeds maximum allowable capacity'),
  totalAreaSqft: z
    .number()
    .positive('Area must be a positive number in square feet')
    .max(50000, 'Area exceeds maximum allowable capacity'),
  ceilingHeightFt: z
    .number()
    .min(4, 'Ceiling height must be at least 4 feet')
    .max(50, 'Ceiling height cannot exceed 50 feet')
    .optional()
    .nullable(),
  accessType: z.enum(ACCESS_TYPES, {
    errorMap: () => ({ message: 'Please select a valid access schedule' }),
  }),
  securityFeatures: z.array(z.string()).default([]),
  amenities: z.array(z.string()).default([]),

  // Initial Rate Configuration (in Indian Paise: 1 INR = 100 Paise)
  dailyRatePaise: z
    .number()
    .int('Daily rate must be an integer number of paise')
    .min(0, 'Daily rate cannot be negative'),
  monthlyRatePaise: z
    .number()
    .int('Monthly rate must be an integer number of paise')
    .min(10000, 'Monthly rate must be at least ₹100 (10000 paise)'),
  securityDepositPaise: z
    .number()
    .int('Security deposit must be an integer')
    .min(0, 'Security deposit cannot be negative')
    .default(0),
  minimumDurationDays: z
    .number()
    .int()
    .min(1, 'Minimum duration must be at least 1 day')
    .max(365, 'Minimum duration cannot exceed 365 days')
    .default(1),
});

export const updateListingSchema = createListingSchema.partial();

export const listingFilterSchema = z.object({
  categorySlug: z.string().optional(),
  storageType: z.enum(STORAGE_TYPES).optional(),
  city: z.string().optional(),
  minPricePaise: z.number().int().min(0).optional(),
  maxPricePaise: z.number().int().min(0).optional(),
  minVolumeCuft: z.number().positive().optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  radiusMeters: z.number().positive().default(25000), // Default 25km radius
  limit: z.number().int().min(1).max(100).default(20),
  offset: z.number().int().min(0).default(0),
});

export type CreateListingInput = z.infer<typeof createListingSchema>;
export type UpdateListingInput = z.infer<typeof updateListingSchema>;
export type ListingFilterInput = z.input<typeof listingFilterSchema>;
