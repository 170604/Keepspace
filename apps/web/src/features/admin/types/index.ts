import type {
  Database,
  HostType,
  KycStatus,
  StorageType,
  ListingStatus,
  UserRoleType,
  VerificationDocType,
  VerificationDocStatus,
  BusinessType,
  DisputeCategory,
  DisputeStatus,
} from '@keepspace/shared';

export type StorageCategoryRow = Database['public']['Tables']['storage_categories']['Row'];
export type VerificationDocRow = Database['public']['Tables']['verification_documents']['Row'];

export interface HostApplicationItem {
  id: string; // host_profile_id
  userId: string;
  hostType: HostType;
  kycStatus: KycStatus;
  kycRejectionReason: string | null;
  verifiedAt: string | null;
  createdAt: string;
  applicantName: string;
  applicantEmail: string;
  applicantPhone: string | null;
  businessName?: string;
  businessType?: BusinessType;
  documentCount: number;
}

export interface HostApplicationDetail {
  id: string;
  userId: string;
  hostType: HostType;
  kycStatus: KycStatus;
  kycRejectionReason: string | null;
  verifiedAt: string | null;
  createdAt: string;
  applicant: {
    fullName: string;
    email: string;
    phone: string | null;
    bio: string | null;
    avatarUrl: string | null;
    isVerified: boolean;
    createdAt: string;
  };
  businessProfile?: {
    id: string;
    businessName: string;
    registrationNumber: string;
    gstin: string | null;
    panNumber: string | null;
    registeredAddress: string;
    businessType: BusinessType;
    contactPersonName: string;
    contactPersonPhone: string;
    contactPersonEmail: string;
  } | null;
  documents: VerificationDocRow[];
}

export interface AdminListingItem {
  id: string;
  hostId: string;
  hostUserId: string;
  hostName: string;
  hostEmail: string;
  hostKycStatus: KycStatus;
  title: string;
  description: string;
  storageType: StorageType;
  categoryName: string;
  categorySlug: string;
  city: string;
  state: string;
  postalCode: string;
  totalVolumeCuft: number;
  totalAreaSqft: number;
  monthlyRatePaise: number;
  dailyRatePaise: number;
  status: ListingStatus;
  moderationNotes: string | null;
  coverImageUrl?: string;
  createdAt: string;
}

export interface AdminListingDetail {
  id: string;
  hostId: string;
  host: {
    userId: string;
    fullName: string;
    email: string;
    phone: string | null;
    hostType: HostType;
    kycStatus: KycStatus;
    ratingAverage: number;
    totalReviews: number;
  };
  title: string;
  description: string;
  storageType: StorageType;
  categoryId: string;
  categoryName: string;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  totalVolumeCuft: number;
  totalAreaSqft: number;
  ceilingHeightFt: number | null;
  accessType: string;
  securityFeatures: string[];
  amenities: string[];
  status: ListingStatus;
  isFeatured: boolean;
  moderationNotes: string | null;
  rates?: {
    dailyRatePaise: number;
    monthlyRatePaise: number;
    securityDepositPaise: number;
    minimumDurationDays: number;
  } | null;
  images: Array<{
    id: string;
    imageUrl: string;
    isCover: boolean;
    displayOrder: number;
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface AdminUserItem {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  avatarUrl: string | null;
  isVerified: boolean;
  roles: UserRoleType[];
  isHost: boolean;
  hostType?: HostType;
  hostKycStatus?: KycStatus;
  listingCount: number;
  createdAt: string;
}

export interface AdminUserDetail {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  bio: string | null;
  avatarUrl: string | null;
  isVerified: boolean;
  roles: UserRoleType[];
  hostProfile?: {
    id: string;
    hostType: HostType;
    kycStatus: KycStatus;
    verifiedAt: string | null;
    ratingAverage: number;
    totalReviews: number;
  } | null;
  listings: Array<{
    id: string;
    title: string;
    status: ListingStatus;
    city: string;
    createdAt: string;
  }>;
  createdAt: string;
}

export interface AdminDisputeItem {
  id: string;
  bookingId: string;
  bookingReference: string;
  raisedByUserId: string;
  raisedByName: string;
  raisedByEmail: string;
  disputeCategory: DisputeCategory;
  description: string;
  status: DisputeStatus;
  evidenceUrls: string[];
  resolutionNotes: string | null;
  resolvedAt: string | null;
  createdAt: string;
}
