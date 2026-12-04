import { z } from 'zod';
import { BUSINESS_TYPES, VERIFICATION_DOC_TYPES } from '../constants';

// Regex patterns for Indian identity & taxation
export const INDIAN_PHONE_REGEX = /^(\+91[- \s]?)?[6-9]\d{9}$/;
export const INDIAN_PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
export const INDIAN_AADHAAR_REGEX = /^\d{12}$/;
export const INDIAN_GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
export const INDIAN_PINCODE_REGEX = /^[1-9][0-9]{5}$/;

export const individualHostOnboardingSchema = z.object({
  hostType: z.literal('individual'),
  bio: z
    .string()
    .min(10, 'Bio must be at least 10 characters long')
    .max(500, 'Bio must not exceed 500 characters'),
  phoneNumber: z
    .string()
    .regex(INDIAN_PHONE_REGEX, 'Please enter a valid 10-digit Indian mobile number (+91 optional)'),
  idDocumentType: z.enum(['aadhaar', 'pan'], {
    errorMap: () => ({ message: 'Please select Aadhaar or PAN for individual host verification' }),
  }),
  idDocumentNumber: z
    .string()
    .min(5, 'Document number is required')
    .max(20, 'Document number is too long')
    .transform((val) => val.trim().toUpperCase()),
});

export const businessHostOnboardingSchema = z.object({
  hostType: z.literal('commercial'),
  businessName: z
    .string()
    .min(2, 'Business name must be at least 2 characters')
    .max(120, 'Business name must not exceed 120 characters'),
  registrationNumber: z
    .string()
    .min(3, 'Registration / CIN / ROC number is required')
    .max(50, 'Registration number is too long'),
  gstin: z
    .string()
    .optional()
    .nullable()
    .refine(
      (val) => !val || INDIAN_GSTIN_REGEX.test(val.trim().toUpperCase()),
      'Invalid GSTIN format (15 alphanumeric characters: e.g. 29AAAAA0000A1Z5)'
    )
    .transform((val) => (val ? val.trim().toUpperCase() : null)),
  panNumber: z
    .string()
    .regex(INDIAN_PAN_REGEX, 'Invalid Business PAN format (10 characters: e.g. ABCDE1234F)')
    .transform((val) => val.trim().toUpperCase()),
  registeredAddress: z
    .string()
    .min(10, 'Registered address must be at least 10 characters')
    .max(300, 'Registered address must not exceed 300 characters'),
  businessType: z.enum(BUSINESS_TYPES, {
    errorMap: () => ({ message: 'Please select a valid business registration type' }),
  }),
  contactPersonName: z
    .string()
    .min(2, 'Contact person name must be at least 2 characters')
    .max(100, 'Contact person name must not exceed 100 characters'),
  contactPersonPhone: z
    .string()
    .regex(INDIAN_PHONE_REGEX, 'Please enter a valid 10-digit Indian mobile number'),
  contactPersonEmail: z
    .string()
    .email('Please enter a valid official email address')
    .toLowerCase(),
});

export const hostOnboardingSchema = z.discriminatedUnion('hostType', [
  individualHostOnboardingSchema,
  businessHostOnboardingSchema,
]);

export const kycDocumentUploadSchema = z.object({
  documentType: z.enum(VERIFICATION_DOC_TYPES, {
    errorMap: () => ({ message: 'Please select a valid document type' }),
  }),
  fileName: z.string().min(1, 'File name is required'),
  fileSizeBytes: z
    .number()
    .min(1, 'File cannot be empty')
    .max(5 * 1024 * 1024, 'File size must not exceed 5 MB'),
  mimeType: z.enum(
    ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
    {
      errorMap: () => ({
        message: 'Allowed file formats: JPG, PNG, WEBP, or PDF',
      }),
    }
  ),
});

export const updateHostProfileSchema = z.object({
  bankAccountAdded: z.boolean().optional(),
  payoutAccountId: z.string().optional().nullable(),
});

export type IndividualHostOnboardingInput = z.infer<typeof individualHostOnboardingSchema>;
export type BusinessHostOnboardingInput = z.infer<typeof businessHostOnboardingSchema>;
export type HostOnboardingInput = z.infer<typeof hostOnboardingSchema>;
export type KycDocumentUploadInput = z.infer<typeof kycDocumentUploadSchema>;
export type UpdateHostProfileInput = z.infer<typeof updateHostProfileSchema>;
