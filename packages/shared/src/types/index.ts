import { STORAGE_TYPES, BOOKING_STATUSES, SUPPORTED_CURRENCIES } from '../constants';
import {
  StorageType,
  BookingStatus,
  BookingEventType,
  InventoryManifestStatus,
  InventoryItemCategory,
  DeclaredCondition,
  InspectedCondition,
  InspectionStatus,
  ReturnStatus,
  DiscrepancyType,
  HandoverType,
  HandoverRecordStatus,
  HandoverEventType,
} from './database';

export * from './database';

export type SupportedCurrency = (typeof SUPPORTED_CURRENCIES)[number];
export type LegacyStorageType = (typeof STORAGE_TYPES)[number];
export type LegacyBookingStatus = (typeof BOOKING_STATUSES)[number];

export interface GeoCoordinate {
  latitude: number;
  longitude: number;
}

export interface UserProfileSummary {
  id: string;
  fullName: string;
  avatarUrl?: string;
  isHost: boolean;
  isVerified: boolean;
}

export interface AdminDashboardStats {
  totalUsers: number;
  individualHosts: number;
  commercialHosts: number;
  verifiedHosts: number;
  pendingHosts: number;
  rejectedHosts: number;
  totalListings: number;
  publishedListings: number;
  pendingListings: number;
  unlistedListings: number;
  draftListings: number;
  openDisputes: number;
  totalCategories: number;
  totalAuditLogs: number;
}

export interface AdminAuditLogEntry {
  id: string;
  actorId: string | null;
  actorName?: string;
  actorEmail?: string;
  action: string;
  resourceType: string;
  resourceId: string;
  ipAddress: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
}

// Stage 5 Customer Booking Types
export interface CustomerBookingItem {
  id: string;
  bookingReference: string;
  listingId: string;
  listingTitle: string;
  listingCoverUrl: string | null;
  storageType: StorageType;
  city: string;
  state: string;
  startDate: string;
  endDate: string;
  volumeCuft: number;
  areaSqft: number;
  status: BookingStatus;
  totalAmountPaise: number;
  baseRentalPaise: number;
  securityDepositPaise: number;
  currency: string;
  expiresAt: string | null;
  createdAt: string;
}

export interface BookingEventItem {
  id: string;
  eventType: BookingEventType;
  notes: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface CustomerBookingDetail extends CustomerBookingItem {
  addressLine1: string | null;
  addressLine2: string | null;
  postalCode: string | null;
  customerNotes: string | null;
  cancellationReason: string | null;
  rejectionReason: string | null;
  cancelledAt: string | null;
  cancelledBy: string | null;
  platformCommissionPaise: number;
  gstPaise: number;
  hostName: string;
  hostType: string;
  hostPhone?: string | null;
  hostEmail?: string | null;
  events: BookingEventItem[];
}

export interface BookingQuote {
  isAvailable: boolean;
  reason: string;
  totalVolumeCuft: number;
  availableVolumeCuft: number;
  minimumDurationDays: number;
  dailyRatePaise: number;
  monthlyRatePaise: number;
  securityDepositPaise: number;
  estimatedBasePaise: number;
  estimatedDepositPaise: number;
  estimatedTaxPaise: number;
  estimatedTotalPaise: number;
}

// Stage 6 Host Booking Management Types
export interface HostBookingItem {
  id: string;
  bookingReference: string;
  listingId: string;
  listingTitle: string;
  listingCoverUrl: string | null;
  storageType: StorageType;
  renterId: string;
  renterName: string;
  renterEmail: string | null;
  renterPhone: string | null;
  startDate: string;
  endDate: string;
  volumeCuft: number;
  areaSqft: number;
  status: BookingStatus;
  totalAmountPaise: number;
  baseRentalPaise: number;
  securityDepositPaise: number;
  hostPayoutAmountPaise: number;
  customerNotes: string | null;
  rejectionReason: string | null;
  cancellationReason: string | null;
  expiresAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface HostBookingDetail extends HostBookingItem {
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  state: string;
  postalCode: string;
  platformCommissionPaise: number;
  gstPaise: number;
  cancelledAt: string | null;
  cancelledBy: string | null;
  events: BookingEventItem[];
}

export interface HostBookingStats {
  totalRequests: number;
  pendingRequests: number;
  confirmedBookings: number;
  rejectedBookings: number;
  cancelledBookings: number;
  upcomingReservations: number;
  recentlyUpdatedCount: number;
}

export interface AvailabilityBlockItem {
  id: string;
  listingId: string;
  startDate: string;
  endDate: string;
  reason: 'maintenance' | 'host_reserved' | 'manual_block';
  notes: string | null;
  createdAt: string;
}

// Stage 7 Inventory & Handover Types
export interface InventoryManifest {
  id: string;
  bookingId: string;
  status: InventoryManifestStatus;
  customerNotes: string | null;
  hostInspectionNotes: string | null;
  submittedAt: string | null;
  inspectedAt: string | null;
  inspectedBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface InventoryItem {
  id: string;
  manifestId: string;
  bookingId: string;
  name: string;
  category: InventoryItemCategory;
  description: string | null;
  declaredQuantity: number;
  declaredCondition: DeclaredCondition;
  isFragile: boolean;
  dimensionsApprox: string | null;
  specialInstructions: string | null;
  declaredPhotos: string[];
  inspectedQuantity: number | null;
  inspectedCondition: InspectedCondition | null;
  inspectionStatus: InspectionStatus;
  inspectionPhotos: string[];
  inspectionNotes: string | null;
  returnedQuantity: number | null;
  returnedCondition: InspectedCondition | null;
  returnStatus: ReturnStatus;
  returnPhotos: string[];
  returnNotes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface InventoryDiscrepancy {
  id: string;
  manifestId: string;
  itemId: string;
  itemName?: string;
  bookingId: string;
  phase: HandoverType;
  discrepancyType: DiscrepancyType;
  declaredValue: string;
  observedValue: string;
  notes: string;
  evidencePhotos: string[];
  reportedBy: string;
  resolved: boolean;
  resolutionNotes: string | null;
  resolvedAt: string | null;
  createdAt: string;
}

export interface HandoverRecord {
  id: string;
  bookingId: string;
  manifestId: string;
  handoverType: HandoverType;
  status: HandoverRecordStatus;
  hostActorId: string;
  customerActorId: string | null;
  storageLocationRef: string | null;
  inspectionNotes: string | null;
  handoverEvidencePhotos: string[];
  customerAcknowledgedAt: string | null;
  customerAcknowledgementNotes: string | null;
  handoverTimestamp: string;
  createdAt: string;
}

export interface HandoverEventItem {
  id: string;
  bookingId: string;
  manifestId: string | null;
  eventType: HandoverEventType;
  actorId: string;
  notes: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
}

