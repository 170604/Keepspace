import { z } from 'zod';

export const hostVerificationReviewSchema = z
  .object({
    decision: z.enum(['approved', 'rejected'], {
      errorMap: () => ({ message: 'Decision must be either approved or rejected' }),
    }),
    rejectionReason: z
      .string()
      .max(1000, 'Rejection reason cannot exceed 1000 characters')
      .optional()
      .nullable(),
  })
  .refine(
    (data) => {
      if (data.decision === 'rejected') {
        return Boolean(data.rejectionReason && data.rejectionReason.trim().length >= 5);
      }
      return true;
    },
    {
      message: 'A rejection reason of at least 5 characters is mandatory when rejecting verification',
      path: ['rejectionReason'],
    }
  );

export type HostVerificationReviewInput = z.infer<typeof hostVerificationReviewSchema>;

export const listingModerationSchema = z
  .object({
    action: z.enum(['approve', 'reject', 'suspend'], {
      errorMap: () => ({ message: 'Action must be approve, reject, or suspend' }),
    }),
    reason: z
      .string()
      .max(1000, 'Reason cannot exceed 1000 characters')
      .optional()
      .nullable(),
  })
  .refine(
    (data) => {
      if (data.action === 'reject' || data.action === 'suspend') {
        return Boolean(data.reason && data.reason.trim().length >= 5);
      }
      return true;
    },
    {
      message: 'A reason of at least 5 characters is mandatory when rejecting or suspending a listing',
      path: ['reason'],
    }
  );

export type ListingModerationInput = z.infer<typeof listingModerationSchema>;

export const storageCategorySchema = z.object({
  name: z
    .string()
    .min(2, 'Name must be at least 2 characters')
    .max(50, 'Name cannot exceed 50 characters'),
  slug: z
    .string()
    .min(2, 'Slug must be at least 2 characters')
    .max(50, 'Slug cannot exceed 50 characters')
    .regex(/^[a-z0-9_-]+$/, 'Slug must be lower-case alphanumeric with hyphens or underscores'),
  description: z
    .string()
    .min(5, 'Description must be at least 5 characters')
    .max(300, 'Description cannot exceed 300 characters'),
  icon: z.string().max(50).optional().nullable(),
  displayOrder: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});

export type StorageCategoryInput = z.infer<typeof storageCategorySchema>;

export const disputeResolutionSchema = z.object({
  status: z.enum(['under_investigation', 'resolved', 'closed'], {
    errorMap: () => ({ message: 'Status must be under_investigation, resolved, or closed' }),
  }),
  resolutionNotes: z
    .string()
    .min(5, 'Resolution notes must be at least 5 characters')
    .max(2000, 'Resolution notes cannot exceed 2000 characters'),
});

export type DisputeResolutionInput = z.infer<typeof disputeResolutionSchema>;

export const auditLogFilterSchema = z.object({
  action: z.string().optional(),
  resourceType: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  limit: z.number().int().min(1).max(200).default(50),
  offset: z.number().int().min(0).default(0),
});

export type AuditLogFilterInput = z.infer<typeof auditLogFilterSchema>;
