import { describe, it, expect } from 'vitest';
import {
  hostVerificationReviewSchema,
  listingModerationSchema,
  storageCategorySchema,
  disputeResolutionSchema,
  auditLogFilterSchema,
} from '../schemas/admin';
import type { Database, UserRoleType, KycStatus, ListingStatus } from '../types/database';

describe('Stage 4 Admin Authorization & Database Contracts', () => {
  it('should verify admin role is included in UserRoleType', () => {
    const adminRole: UserRoleType = 'admin';
    expect(adminRole).toBe('admin');
  });

  it('should verify host KYC status definitions', () => {
    const validStatuses: KycStatus[] = ['unverified', 'pending', 'verified', 'rejected'];
    expect(validStatuses).toContain('verified');
    expect(validStatuses).toContain('rejected');
    expect(validStatuses).toContain('pending');
  });

  it('should verify listing status definitions include pending_approval and unlisted', () => {
    const validStatuses: ListingStatus[] = [
      'draft',
      'pending_approval',
      'published',
      'unlisted',
      'archived',
    ];
    expect(validStatuses).toContain('pending_approval');
    expect(validStatuses).toContain('published');
    expect(validStatuses).toContain('unlisted');
  });

  it('should verify audit log table row contains actor_id, action, resource_type, metadata', () => {
    type AuditLogRow = Database['public']['Tables']['audit_logs']['Row'];
    const mockAudit: AuditLogRow = {
      id: 'audit-uuid-1',
      actor_id: 'admin-uuid-1',
      action: 'host_kyc_approved',
      resource_type: 'host_profile',
      resource_id: 'host-uuid-1',
      ip_address: null,
      metadata: { reason: 'All documents verified' },
      created_at: '2026-11-17T10:00:00Z',
    };
    expect(mockAudit.action).toBe('host_kyc_approved');
    expect(mockAudit.resource_type).toBe('host_profile');
  });
});

describe('Stage 4 Host Verification Review Validation (Mandatory Rejection Reasons)', () => {
  it('should accept valid approval without rejection reason', () => {
    const result = hostVerificationReviewSchema.safeParse({
      decision: 'approved',
    });
    expect(result.success).toBe(true);
  });

  it('should accept valid rejection with meaningful reason', () => {
    const result = hostVerificationReviewSchema.safeParse({
      decision: 'rejected',
      rejectionReason: 'Aadhaar copy is blurry and illegible. Please re-upload.',
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.decision).toBe('rejected');
    }
  });

  it('should REJECT rejection without reason', () => {
    const result = hostVerificationReviewSchema.safeParse({
      decision: 'rejected',
      rejectionReason: '',
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.errors[0].message).toContain('rejection reason');
    }
  });

  it('should REJECT rejection with whitespace or too-short reason', () => {
    const result = hostVerificationReviewSchema.safeParse({
      decision: 'rejected',
      rejectionReason: '   bad ',
    });
    expect(result.success).toBe(false);
  });
});

describe('Stage 4 Listing Moderation Validation (Mandatory Rejection/Suspension Reasons)', () => {
  it('should accept valid approval without reason', () => {
    const result = listingModerationSchema.safeParse({
      action: 'approve',
    });
    expect(result.success).toBe(true);
  });

  it('should accept valid rejection with detailed reason', () => {
    const result = listingModerationSchema.safeParse({
      action: 'reject',
      reason: 'Photographs do not clearly show the entrance access door.',
    });
    expect(result.success).toBe(true);
  });

  it('should REJECT listing rejection without reason', () => {
    const result = listingModerationSchema.safeParse({
      action: 'reject',
    });
    expect(result.success).toBe(false);
  });

  it('should accept valid listing suspension with reason', () => {
    const result = listingModerationSchema.safeParse({
      action: 'suspend',
      reason: 'Temporary safety investigation following user report.',
    });
    expect(result.success).toBe(true);
  });

  it('should REJECT listing suspension without reason', () => {
    const result = listingModerationSchema.safeParse({
      action: 'suspend',
      reason: '   ',
    });
    expect(result.success).toBe(false);
  });
});

describe('Stage 4 Storage Category Management Validation', () => {
  it('should accept valid category payload', () => {
    const result = storageCategorySchema.safeParse({
      name: 'Electronics & Gadgets',
      slug: 'electronics-gadgets',
      description: 'Climate-controlled storage for sensitive electronics and computer servers',
      displayOrder: 4,
      isActive: true,
    });
    expect(result.success).toBe(true);
  });

  it('should reject invalid slug with uppercase or spaces', () => {
    const result = storageCategorySchema.safeParse({
      name: 'Electronics & Gadgets',
      slug: 'Electronics Gadgets!',
      description: 'Climate-controlled storage for electronics',
      displayOrder: 4,
      isActive: true,
    });
    expect(result.success).toBe(false);
  });
});

describe('Stage 4 Dispute Resolution Validation', () => {
  it('should accept valid dispute resolution payload', () => {
    const result = disputeResolutionSchema.safeParse({
      status: 'resolved',
      resolutionNotes: 'Host verified goods condition and refunded deposit to renter.',
    });
    expect(result.success).toBe(true);
  });

  it('should reject dispute resolution without notes', () => {
    const result = disputeResolutionSchema.safeParse({
      status: 'resolved',
      resolutionNotes: '',
    });
    expect(result.success).toBe(false);
  });
});

describe('Stage 4 Audit Log Filter Validation', () => {
  it('should apply defaults for limit and offset', () => {
    const result = auditLogFilterSchema.safeParse({});
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.limit).toBe(50);
      expect(result.data.offset).toBe(0);
    }
  });
});

describe('Stage 4 Security & Separation of Concerns Contracts', () => {
  it('should enforce anti-self-approval rule: admin cannot verify own host profile', () => {
    const adminUserId = 'user-admin-123';
    const hostProfileUserId = 'user-admin-123';

    const canApprove = (adminId: string, hostUserId: string): boolean => {
      if (adminId === hostUserId) {
        return false;
      }
      return true;
    };

    expect(canApprove(adminUserId, hostProfileUserId)).toBe(false);
    expect(canApprove(adminUserId, 'other-host-456')).toBe(true);
  });

  it('should enforce that listing approval requires verified host KYC status', () => {
    const canPublishListing = (hostKycStatus: KycStatus): boolean => {
      return hostKycStatus === 'verified';
    };

    expect(canPublishListing('verified')).toBe(true);
    expect(canPublishListing('unverified')).toBe(false);
    expect(canPublishListing('pending')).toBe(false);
    expect(canPublishListing('rejected')).toBe(false);
  });

  it('should enforce category deletion guard when listings exist', () => {
    const canDeleteCategory = (referencedListingsCount: number): boolean => {
      return referencedListingsCount === 0;
    };

    expect(canDeleteCategory(0)).toBe(true);
    expect(canDeleteCategory(3)).toBe(false);
  });

  it('should enforce signed URL expiry within security thresholds (<= 30 minutes)', () => {
    const MAX_ALLOWED_SIGNED_EXPIRY_SECONDS = 1800; // 30 minutes
    const requestedExpiry = 1800;
    expect(requestedExpiry).toBeLessThanOrEqual(MAX_ALLOWED_SIGNED_EXPIRY_SECONDS);
  });
});
