/**
 * KeepSpace Brand & Application Constants
 */
export const APP_NAME = 'KeepSpace';
export const APP_TAGLINE = 'Storage made simple.';
export const APP_DESCRIPTION =
  'India-first peer-to-peer and commercial storage rental marketplace.';

export const SUPPORTED_CURRENCIES = ['INR'] as const;
export const DEFAULT_CURRENCY = 'INR';

export const STORAGE_TYPES = [
  'room',
  'garage',
  'warehouse',
  'basement',
  'closet',
  'commercial_unit',
] as const;

export const ACCESS_TYPES = [
  '24_7',
  'business_hours',
  'appointment_only',
] as const;

export const HOST_TYPES = ['individual', 'commercial'] as const;

export const KYC_STATUSES = ['unverified', 'pending', 'verified', 'rejected'] as const;

export const BUSINESS_TYPES = [
  'sole_proprietorship',
  'llp',
  'pvt_ltd',
  'partnership',
  'other',
] as const;

export const VERIFICATION_DOC_TYPES = [
  'aadhaar',
  'pan',
  'gst_certificate',
  'utility_bill',
  'business_registration',
  'lease_agreement',
] as const;

export const LISTING_STATUSES = [
  'draft',
  'pending_approval',
  'published',
  'unlisted',
  'archived',
] as const;

export const BOOKING_STATUSES = [
  'pending_host',
  'pending_payment',
  'confirmed',
  'active',
  'completed',
  'cancelled',
  'rejected',
] as const;

export const COMMON_SECURITY_FEATURES = [
  '24/7 CCTV Surveillance',
  'Gated Access',
  'Security Guard on Premise',
  'Biometric Entry',
  'Individual Padlock Provided',
  'Fire Sprinklers & Alarms',
  'Smoke Detectors',
  'Fenced Perimeter',
] as const;

export const COMMON_AMENITIES = [
  'Climate / Temperature Controlled',
  'Pest Controlled Regularly',
  'Ground Floor / Drive-up Access',
  'Freight Elevator Access',
  'Forklift Available',
  'Loading Dock Available',
  'Power Outlets in Space',
  'Trolley / Hand Truck Provided',
  'Vehicle Parking on Site',
  'WiFi Available',
] as const;

// Stage 7 Inventory Management & Handover Constants
export const INVENTORY_MANIFEST_STATUSES = [
  'draft',
  'submitted',
  'under_inspection',
  'inspection_completed',
  'accepted_for_storage',
  'disputed',
] as const;

export const INVENTORY_ITEM_CATEGORIES = [
  'household',
  'luggage',
  'furniture',
  'electronics',
  'business_inventory',
  'other',
] as const;

export const DECLARED_CONDITIONS = [
  'new',
  'like_new',
  'good',
  'fair',
  'worn',
] as const;

export const INSPECTED_CONDITIONS = [
  'new',
  'like_new',
  'good',
  'fair',
  'worn',
  'damaged',
  'missing',
] as const;

export const INSPECTION_STATUSES = [
  'pending',
  'accepted',
  'disputed',
  'rejected',
] as const;

export const RETURN_STATUSES = [
  'pending',
  'returned',
  'disputed',
  'missing',
] as const;

export const DISCREPANCY_TYPES = [
  'missing_item',
  'quantity_mismatch',
  'condition_damaged',
  'unapproved_item',
  'other',
] as const;

export const HANDOVER_TYPES = [
  'check_in',
  'check_out',
] as const;

export const HANDOVER_RECORD_STATUSES = [
  'pending_customer_ack',
  'completed',
  'disputed',
] as const;

export const HANDOVER_EVENT_TYPES = [
  'inventory_created',
  'inventory_submitted',
  'inspection_started',
  'inspection_completed',
  'discrepancy_reported',
  'inventory_accepted',
  'storage_check_in',
  'return_initiated',
  'check_out_completed',
  'customer_acknowledged',
  'dispute_raised',
] as const;

