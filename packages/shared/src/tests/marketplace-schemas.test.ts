import { describe, it, expect } from 'vitest';
import {
  individualHostOnboardingSchema,
  businessHostOnboardingSchema,
  kycDocumentUploadSchema,
  createListingSchema,
  listingFilterSchema,
} from '../schemas';

describe('Host Onboarding Schemas', () => {
  it('validates a valid individual host application', () => {
    const input = {
      hostType: 'individual' as const,
      bio: 'I have a spacious, dry garage in Indiranagar, Bangalore.',
      phoneNumber: '9876543210',
      idDocumentType: 'aadhaar' as const,
      idDocumentNumber: '123456789012',
    };
    const parsed = individualHostOnboardingSchema.safeParse(input);
    expect(parsed.success).toBe(true);
  });

  it('rejects an invalid phone number for individual host', () => {
    const input = {
      hostType: 'individual' as const,
      bio: 'Spacious garage available for safe storage.',
      phoneNumber: '12345',
      idDocumentType: 'pan' as const,
      idDocumentNumber: 'ABCDE1234F',
    };
    const parsed = individualHostOnboardingSchema.safeParse(input);
    expect(parsed.success).toBe(false);
  });

  it('validates a valid commercial host application with GSTIN and PAN', () => {
    const input = {
      hostType: 'commercial' as const,
      businessName: 'Apex Secure Warehousing LLP',
      registrationNumber: 'LLPIN-AAB-1234',
      gstin: '29ABCDE1234F1Z5',
      panNumber: 'ABCDE1234F',
      registeredAddress: 'Plot 45, Peenya Industrial Area 2nd Stage, Bangalore 560058',
      businessType: 'llp' as const,
      contactPersonName: 'Vikram Mehta',
      contactPersonPhone: '9845012345',
      contactPersonEmail: 'vikram@apexwarehousing.in',
    };
    const parsed = businessHostOnboardingSchema.safeParse(input);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.gstin).toBe('29ABCDE1234F1Z5');
      expect(parsed.data.panNumber).toBe('ABCDE1234F');
    }
  });

  it('rejects malformed GSTIN in commercial host application', () => {
    const input = {
      hostType: 'commercial' as const,
      businessName: 'Apex Warehousing',
      registrationNumber: 'LLP-123',
      gstin: 'INVALID_GSTIN_123',
      panNumber: 'ABCDE1234F',
      registeredAddress: 'Bangalore Road',
      businessType: 'llp' as const,
      contactPersonName: 'Vikram',
      contactPersonPhone: '9845012345',
      contactPersonEmail: 'contact@apex.in',
    };
    const parsed = businessHostOnboardingSchema.safeParse(input);
    expect(parsed.success).toBe(false);
  });

  it('enforces file size and allowed mime types for KYC uploads', () => {
    const valid = {
      documentType: 'aadhaar' as const,
      fileName: 'aadhaar_card.pdf',
      fileSizeBytes: 2 * 1024 * 1024,
      mimeType: 'application/pdf' as const,
    };
    expect(kycDocumentUploadSchema.safeParse(valid).success).toBe(true);

    const oversized = {
      ...valid,
      fileSizeBytes: 10 * 1024 * 1024, // 10MB > 5MB limit
    };
    expect(kycDocumentUploadSchema.safeParse(oversized).success).toBe(false);

    const invalidType = {
      ...valid,
      mimeType: 'application/zip' as const,
    };
    expect(kycDocumentUploadSchema.safeParse(invalidType).success).toBe(false);
  });
});

describe('Listing Creation & Search Schemas', () => {
  const validListingInput = {
    categoryId: 'c0a80123-0000-0000-0000-000000000001',
    title: 'Clean Secure Garage in Koramangala',
    description: 'Dry, ground floor storage space with CCTV coverage, ideal for household furniture and electronics.',
    storageType: 'garage' as const,
    addressLine1: '80 Feet Road, 4th Block',
    city: 'Bengaluru',
    state: 'Karnataka',
    postalCode: '560034',
    latitude: 12.9352,
    longitude: 77.6245,
    totalVolumeCuft: 800,
    totalAreaSqft: 100,
    ceilingHeightFt: 8,
    accessType: 'business_hours' as const,
    securityFeatures: ['24/7 CCTV Surveillance', 'Security Guard on Premise'],
    amenities: ['Ground Floor / Drive-up Access'],
    dailyRatePaise: 25000, // ₹250
    monthlyRatePaise: 500000, // ₹5,000
    securityDepositPaise: 1000000, // ₹10,000
    minimumDurationDays: 7,
  };

  it('validates a complete listing with valid parameters and rates', () => {
    const parsed = createListingSchema.safeParse(validListingInput);
    expect(parsed.success).toBe(true);
  });

  it('rejects an invalid PIN code', () => {
    const invalid = {
      ...validListingInput,
      postalCode: '012345', // Starts with 0
    };
    expect(createListingSchema.safeParse(invalid).success).toBe(false);
  });

  it('rejects negative rates and minimum monthly threshold violations', () => {
    const invalidRate = {
      ...validListingInput,
      monthlyRatePaise: 5000, // Less than ₹100
    };
    expect(createListingSchema.safeParse(invalidRate).success).toBe(false);
  });

  it('validates search filters and sets defaults', () => {
    const parsed = listingFilterSchema.safeParse({
      city: 'Bengaluru',
      minVolumeCuft: 200,
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.radiusMeters).toBe(25000);
      expect(parsed.data.limit).toBe(20);
      expect(parsed.data.offset).toBe(0);
    }
  });
});
