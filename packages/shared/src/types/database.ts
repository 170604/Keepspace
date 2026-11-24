/**
 * KeepSpace Canonical Database Type Definitions
 * Represents PostgreSQL schema for Supabase client typing
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type UserRoleType = 'customer' | 'host_individual' | 'host_business' | 'admin';
export type HostType = 'individual' | 'commercial';
export type KycStatus = 'unverified' | 'pending' | 'verified' | 'rejected';
export type BusinessType = 'sole_proprietorship' | 'llp' | 'pvt_ltd' | 'partnership' | 'other';
export type VerificationDocType =
  | 'aadhaar'
  | 'pan'
  | 'gst_certificate'
  | 'utility_bill'
  | 'business_registration'
  | 'lease_agreement';
export type VerificationDocStatus = 'pending' | 'approved' | 'rejected';
export type StorageType = 'room' | 'garage' | 'warehouse' | 'basement' | 'closet' | 'commercial_unit';
export type AccessType = '24_7' | 'business_hours' | 'appointment_only';
export type ListingStatus = 'draft' | 'pending_approval' | 'published' | 'unlisted' | 'archived';
export type AvailabilityBlockReason = 'maintenance' | 'host_reserved' | 'manual_block';
export type BookingStatus =
  | 'pending_host'
  | 'pending_payment'
  | 'confirmed'
  | 'active'
  | 'completed'
  | 'cancelled'
  | 'rejected';
export type BookingItemCategory =
  | 'household'
  | 'luggage'
  | 'furniture'
  | 'electronics'
  | 'business_inventory'
  | 'other';
export type BookingEventType =
  | 'requested'
  | 'approved'
  | 'payment_pending'
  | 'payment_captured'
  | 'activated'
  | 'completed'
  | 'cancelled'
  | 'rejected';
export type PaymentStatus = 'created' | 'authorized' | 'captured' | 'failed' | 'refunded';
export type RefundStatus = 'pending' | 'processed' | 'failed';
export type PayoutStatus = 'scheduled' | 'processing' | 'completed' | 'failed';
export type AccountType =
  | 'escrow_deposit'
  | 'host_payable'
  | 'platform_fee'
  | 'gst_liability'
  | 'renter_refund';
export type LedgerEntryType = 'credit' | 'debit';
export type WebhookEventStatus = 'received' | 'processed' | 'ignored' | 'failed';
export type DisputeCategory =
  | 'damaged_goods'
  | 'unauthorized_access'
  | 'host_unresponsive'
  | 'space_mismatch'
  | 'overstay'
  | 'billing'
  | 'other';
export type DisputeStatus = 'open' | 'under_investigation' | 'resolved' | 'closed';

// Stage 7 Inventory & Handover Types
export type InventoryManifestStatus =
  | 'draft'
  | 'submitted'
  | 'under_inspection'
  | 'inspection_completed'
  | 'accepted_for_storage'
  | 'disputed';
export type InventoryItemCategory =
  | 'household'
  | 'luggage'
  | 'furniture'
  | 'electronics'
  | 'business_inventory'
  | 'other';
export type DeclaredCondition = 'new' | 'like_new' | 'good' | 'fair' | 'worn';
export type InspectedCondition =
  | 'new'
  | 'like_new'
  | 'good'
  | 'fair'
  | 'worn'
  | 'damaged'
  | 'missing';
export type InspectionStatus = 'pending' | 'accepted' | 'disputed' | 'rejected';
export type ReturnStatus = 'pending' | 'returned' | 'disputed' | 'missing';
export type DiscrepancyType =
  | 'missing_item'
  | 'quantity_mismatch'
  | 'condition_damaged'
  | 'unapproved_item'
  | 'other';
export type HandoverType = 'check_in' | 'check_out';
export type HandoverRecordStatus = 'pending_customer_ack' | 'completed' | 'disputed';
export type HandoverEventType =
  | 'inventory_created'
  | 'inventory_submitted'
  | 'inspection_started'
  | 'inspection_completed'
  | 'discrepancy_reported'
  | 'inventory_accepted'
  | 'storage_check_in'
  | 'return_initiated'
  | 'check_out_completed'
  | 'customer_acknowledged'
  | 'dispute_raised';

export interface DatabaseDefinition {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string;
          phone_number: string | null;
          avatar_url: string | null;
          bio: string | null;
          is_verified: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name: string;
          phone_number?: string | null;
          avatar_url?: string | null;
          bio?: string | null;
          is_verified?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          full_name?: string;
          phone_number?: string | null;
          avatar_url?: string | null;
          bio?: string | null;
          is_verified?: boolean;
          updated_at?: string;
        };
      };
      user_roles: {
        Row: {
          user_id: string;
          role: UserRoleType;
          granted_at: string;
        };
        Insert: {
          user_id: string;
          role: UserRoleType;
          granted_at?: string;
        };
        Update: {
          user_id?: string;
          role?: UserRoleType;
        };
      };
      host_profiles: {
        Row: {
          id: string;
          user_id: string;
          host_type: HostType;
          kyc_status: KycStatus;
          kyc_rejection_reason: string | null;
          verified_at: string | null;
          bank_account_added: boolean;
          payout_account_id: string | null;
          response_rate_percent: number;
          rating_average: number;
          total_reviews: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          host_type: HostType;
          kyc_status?: KycStatus;
          kyc_rejection_reason?: string | null;
          verified_at?: string | null;
          bank_account_added?: boolean;
          payout_account_id?: string | null;
          response_rate_percent?: number;
          rating_average?: number;
          total_reviews?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          host_type?: HostType;
          kyc_status?: KycStatus;
          kyc_rejection_reason?: string | null;
          verified_at?: string | null;
          bank_account_added?: boolean;
          payout_account_id?: string | null;
          response_rate_percent?: number;
          rating_average?: number;
          total_reviews?: number;
          updated_at?: string;
        };
      };
      business_profiles: {
        Row: {
          id: string;
          host_profile_id: string;
          business_name: string;
          registration_number: string;
          gstin: string | null;
          pan_number: string | null;
          registered_address: string;
          business_type: BusinessType;
          contact_person_name: string;
          contact_person_phone: string;
          contact_person_email: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          host_profile_id: string;
          business_name: string;
          registration_number: string;
          gstin?: string | null;
          pan_number?: string | null;
          registered_address: string;
          business_type: BusinessType;
          contact_person_name: string;
          contact_person_phone: string;
          contact_person_email: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          business_name?: string;
          registration_number?: string;
          gstin?: string | null;
          pan_number?: string | null;
          registered_address?: string;
          business_type?: BusinessType;
          contact_person_name?: string;
          contact_person_phone?: string;
          contact_person_email?: string;
          updated_at?: string;
        };
      };
      verification_documents: {
        Row: {
          id: string;
          user_id: string;
          host_profile_id: string | null;
          document_type: VerificationDocType;
          document_storage_path: string;
          file_name: string;
          file_size_bytes: number;
          mime_type: string;
          status: VerificationDocStatus;
          rejection_reason: string | null;
          verified_by: string | null;
          verified_at: string | null;
          submitted_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          host_profile_id?: string | null;
          document_type: VerificationDocType;
          document_storage_path: string;
          file_name: string;
          file_size_bytes: number;
          mime_type: string;
          status?: VerificationDocStatus;
          rejection_reason?: string | null;
          verified_by?: string | null;
          verified_at?: string | null;
          submitted_at?: string;
        };
        Update: {
          status?: VerificationDocStatus;
          rejection_reason?: string | null;
          verified_by?: string | null;
          verified_at?: string | null;
        };
      };
      storage_categories: {
        Row: {
          id: string;
          slug: string;
          name: string;
          description: string;
          icon: string | null;
          display_order: number;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          name: string;
          description: string;
          icon?: string | null;
          display_order?: number;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          slug?: string;
          name?: string;
          description?: string;
          icon?: string | null;
          display_order?: number;
          is_active?: boolean;
        };
      };
      listings: {
        Row: {
          id: string;
          host_id: string;
          category_id: string;
          title: string;
          description: string;
          storage_type: StorageType;
          address_line1: string;
          address_line2: string | null;
          city: string;
          state: string;
          postal_code: string;
          country: string;
          total_volume_cuft: number;
          total_area_sqft: number;
          ceiling_height_ft: number | null;
          access_type: AccessType;
          security_features: string[];
          amenities: string[];
          status: ListingStatus;
          is_featured: boolean;
          moderation_notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          host_id: string;
          category_id: string;
          title: string;
          description: string;
          storage_type: StorageType;
          address_line1: string;
          address_line2?: string | null;
          city: string;
          state: string;
          postal_code: string;
          country?: string;
          location: unknown; // PostGIS geography string/point
          total_volume_cuft: number;
          total_area_sqft: number;
          ceiling_height_ft?: number | null;
          access_type: AccessType;
          security_features?: string[];
          amenities?: string[];
          status?: ListingStatus;
          is_featured?: boolean;
          moderation_notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          category_id?: string;
          title?: string;
          description?: string;
          storage_type?: StorageType;
          address_line1?: string;
          address_line2?: string | null;
          city?: string;
          state?: string;
          postal_code?: string;
          location?: unknown;
          total_volume_cuft?: number;
          total_area_sqft?: number;
          ceiling_height_ft?: number | null;
          access_type?: AccessType;
          security_features?: string[];
          amenities?: string[];
          status?: ListingStatus;
          is_featured?: boolean;
          moderation_notes?: string | null;
          updated_at?: string;
        };
      };
      listing_images: {
        Row: {
          id: string;
          listing_id: string;
          image_url: string;
          storage_path: string;
          display_order: number;
          is_cover: boolean;
          file_size_bytes: number | null;
          mime_type: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          listing_id: string;
          image_url: string;
          storage_path: string;
          display_order?: number;
          is_cover?: boolean;
          file_size_bytes?: number | null;
          mime_type?: string | null;
          created_at?: string;
        };
        Update: {
          display_order?: number;
          is_cover?: boolean;
        };
      };
      listing_rates: {
        Row: {
          id: string;
          listing_id: string;
          daily_rate_paise: number;
          monthly_rate_paise: number;
          security_deposit_paise: number;
          minimum_duration_days: number;
          currency: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          listing_id: string;
          daily_rate_paise: number;
          monthly_rate_paise: number;
          security_deposit_paise?: number;
          minimum_duration_days?: number;
          currency?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          daily_rate_paise?: number;
          monthly_rate_paise?: number;
          security_deposit_paise?: number;
          minimum_duration_days?: number;
          currency?: string;
          updated_at?: string;
        };
      };
      listing_availability_blocks: {
        Row: {
          id: string;
          listing_id: string;
          start_date: string;
          end_date: string;
          reason: AvailabilityBlockReason;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          listing_id: string;
          start_date: string;
          end_date: string;
          reason: AvailabilityBlockReason;
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          start_date?: string;
          end_date?: string;
          reason?: AvailabilityBlockReason;
          notes?: string | null;
        };
      };
      bookings: {
        Row: {
          id: string;
          booking_reference: string;
          renter_id: string;
          listing_id: string;
          start_date: string;
          end_date: string;
          volume_cuft: number;
          area_sqft: number;
          status: BookingStatus;
          total_amount_paise: number;
          base_rental_paise: number;
          security_deposit_paise: number;
          platform_commission_paise: number;
          gst_paise: number;
          host_payout_amount_paise: number;
          currency: string;
          customer_notes: string | null;
          cancellation_reason: string | null;
          rejection_reason: string | null;
          cancelled_at: string | null;
          cancelled_by: string | null;
          expires_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          booking_reference: string;
          renter_id: string;
          listing_id: string;
          start_date: string;
          end_date: string;
          volume_cuft: number;
          area_sqft: number;
          status?: BookingStatus;
          total_amount_paise: number;
          base_rental_paise: number;
          security_deposit_paise?: number;
          platform_commission_paise?: number;
          gst_paise?: number;
          host_payout_amount_paise?: number;
          currency?: string;
          customer_notes?: string | null;
          expires_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          status?: BookingStatus;
          customer_notes?: string | null;
          cancellation_reason?: string | null;
          rejection_reason?: string | null;
          cancelled_at?: string | null;
          cancelled_by?: string | null;
          expires_at?: string | null;
          updated_at?: string;
        };
      };
      booking_items: {
        Row: {
          id: string;
          booking_id: string;
          description: string;
          category: BookingItemCategory;
          quantity: number;
          estimated_value_paise: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          booking_id: string;
          description: string;
          category: BookingItemCategory;
          quantity?: number;
          estimated_value_paise?: number;
          created_at?: string;
        };
        Update: {
          description?: string;
          category?: BookingItemCategory;
          quantity?: number;
          estimated_value_paise?: number;
        };
      };
      booking_events: {
        Row: {
          id: string;
          booking_id: string;
          actor_id: string | null;
          event_type: BookingEventType;
          notes: string | null;
          metadata: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          booking_id: string;
          actor_id?: string | null;
          event_type: BookingEventType;
          notes?: string | null;
          metadata?: Json;
          created_at?: string;
        };
        Update: {
          notes?: string | null;
        };
      };
      payments: {
        Row: {
          id: string;
          booking_id: string;
          renter_id: string;
          amount_paise: number;
          currency: string;
          razorpay_order_id: string;
          razorpay_payment_id: string | null;
          razorpay_signature: string | null;
          status: PaymentStatus;
          idempotency_key: string | null;
          error_code: string | null;
          error_description: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          booking_id: string;
          renter_id: string;
          amount_paise: number;
          currency?: string;
          razorpay_order_id: string;
          razorpay_payment_id?: string | null;
          razorpay_signature?: string | null;
          status?: PaymentStatus;
          idempotency_key?: string | null;
          error_code?: string | null;
          error_description?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          razorpay_payment_id?: string | null;
          razorpay_signature?: string | null;
          status?: PaymentStatus;
          error_code?: string | null;
          error_description?: string | null;
          updated_at?: string;
        };
      };
      reviews: {
        Row: {
          id: string;
          booking_id: string;
          author_id: string;
          listing_id: string;
          rating: number;
          cleanliness_rating: number | null;
          security_rating: number | null;
          accessibility_rating: number | null;
          comment: string;
          host_reply: string | null;
          is_public: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          booking_id: string;
          author_id: string;
          listing_id: string;
          rating: number;
          cleanliness_rating?: number | null;
          security_rating?: number | null;
          accessibility_rating?: number | null;
          comment: string;
          host_reply?: string | null;
          is_public?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          comment?: string;
          host_reply?: string | null;
          is_public?: boolean;
          updated_at?: string;
        };
      };
      disputes: {
        Row: {
          id: string;
          booking_id: string;
          raised_by: string;
          dispute_category: DisputeCategory;
          description: string;
          status: DisputeStatus;
          evidence_urls: string[];
          resolution_notes: string | null;
          resolved_by: string | null;
          resolved_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          booking_id: string;
          raised_by: string;
          dispute_category: DisputeCategory;
          description: string;
          status?: DisputeStatus;
          evidence_urls?: string[];
          resolution_notes?: string | null;
          resolved_by?: string | null;
          resolved_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          status?: DisputeStatus;
          resolution_notes?: string | null;
          resolved_by?: string | null;
          resolved_at?: string | null;
          updated_at?: string;
        };
      };
      notifications: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          body: string;
          notification_type: string;
          resource_type: string | null;
          resource_id: string | null;
          data: Json;
          is_read: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          body: string;
          notification_type: string;
          resource_type?: string | null;
          resource_id?: string | null;
          data?: Json;
          is_read?: boolean;
          created_at?: string;
        };
        Update: {
          is_read?: boolean;
        };
      };
      audit_logs: {
        Row: {
          id: string;
          actor_id: string | null;
          action: string;
          resource_type: string;
          resource_id: string;
          ip_address: string | null;
          metadata: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          actor_id?: string | null;
          action: string;
          resource_type: string;
          resource_id: string;
          ip_address?: string | null;
          metadata?: Json;
          created_at?: string;
        };
        Update: {
          action?: string;
        };
      };
      platform_settings: {
        Row: {
          key: string;
          value_numeric: number;
          description: string;
          updated_at: string;
        };
        Insert: {
          key: string;
          value_numeric: number;
          description: string;
          updated_at?: string;
        };
        Update: {
          value_numeric?: number;
          description?: string;
          updated_at?: string;
        };
      };
      booking_inventory_manifests: {
        Row: {
          id: string;
          booking_id: string;
          status: InventoryManifestStatus;
          customer_notes: string | null;
          host_inspection_notes: string | null;
          submitted_at: string | null;
          inspected_at: string | null;
          inspected_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          booking_id: string;
          status?: InventoryManifestStatus;
          customer_notes?: string | null;
          host_inspection_notes?: string | null;
          submitted_at?: string | null;
          inspected_at?: string | null;
          inspected_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          status?: InventoryManifestStatus;
          customer_notes?: string | null;
          host_inspection_notes?: string | null;
          submitted_at?: string | null;
          inspected_at?: string | null;
          inspected_by?: string | null;
          updated_at?: string;
        };
      };
      booking_inventory_items: {
        Row: {
          id: string;
          manifest_id: string;
          booking_id: string;
          name: string;
          category: InventoryItemCategory;
          description: string | null;
          declared_quantity: number;
          declared_condition: DeclaredCondition;
          is_fragile: boolean;
          dimensions_approx: string | null;
          special_instructions: string | null;
          declared_photos: string[];
          inspected_quantity: number | null;
          inspected_condition: InspectedCondition | null;
          inspection_status: InspectionStatus;
          inspection_photos: string[];
          inspection_notes: string | null;
          returned_quantity: number | null;
          returned_condition: InspectedCondition | null;
          return_status: ReturnStatus;
          return_photos: string[];
          return_notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          manifest_id: string;
          booking_id: string;
          name: string;
          category: InventoryItemCategory;
          description?: string | null;
          declared_quantity?: number;
          declared_condition?: DeclaredCondition;
          is_fragile?: boolean;
          dimensions_approx?: string | null;
          special_instructions?: string | null;
          declared_photos?: string[];
          inspected_quantity?: number | null;
          inspected_condition?: InspectedCondition | null;
          inspection_status?: InspectionStatus;
          inspection_photos?: string[];
          inspection_notes?: string | null;
          returned_quantity?: number | null;
          returned_condition?: InspectedCondition | null;
          return_status?: ReturnStatus;
          return_photos?: string[];
          return_notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          category?: InventoryItemCategory;
          description?: string | null;
          declared_quantity?: number;
          declared_condition?: DeclaredCondition;
          is_fragile?: boolean;
          dimensions_approx?: string | null;
          special_instructions?: string | null;
          declared_photos?: string[];
          inspected_quantity?: number | null;
          inspected_condition?: InspectedCondition | null;
          inspection_status?: InspectionStatus;
          inspection_photos?: string[];
          inspection_notes?: string | null;
          returned_quantity?: number | null;
          returned_condition?: InspectedCondition | null;
          return_status?: ReturnStatus;
          return_photos?: string[];
          return_notes?: string | null;
          updated_at?: string;
        };
      };
      inventory_discrepancies: {
        Row: {
          id: string;
          manifest_id: string;
          item_id: string;
          booking_id: string;
          phase: HandoverType;
          discrepancy_type: DiscrepancyType;
          declared_value: string;
          observed_value: string;
          notes: string;
          evidence_photos: string[];
          reported_by: string;
          resolved: boolean;
          resolution_notes: string | null;
          resolved_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          manifest_id: string;
          item_id: string;
          booking_id: string;
          phase: HandoverType;
          discrepancy_type: DiscrepancyType;
          declared_value: string;
          observed_value: string;
          notes: string;
          evidence_photos?: string[];
          reported_by: string;
          resolved?: boolean;
          resolution_notes?: string | null;
          resolved_at?: string | null;
          created_at?: string;
        };
        Update: {
          resolved?: boolean;
          resolution_notes?: string | null;
          resolved_at?: string | null;
        };
      };
      handover_records: {
        Row: {
          id: string;
          booking_id: string;
          manifest_id: string;
          handover_type: HandoverType;
          status: HandoverRecordStatus;
          host_actor_id: string;
          customer_actor_id: string | null;
          storage_location_ref: string | null;
          inspection_notes: string | null;
          handover_evidence_photos: string[];
          customer_acknowledged_at: string | null;
          customer_acknowledgement_notes: string | null;
          handover_timestamp: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          booking_id: string;
          manifest_id: string;
          handover_type: HandoverType;
          status?: HandoverRecordStatus;
          host_actor_id: string;
          customer_actor_id?: string | null;
          storage_location_ref?: string | null;
          inspection_notes?: string | null;
          handover_evidence_photos?: string[];
          customer_acknowledged_at?: string | null;
          customer_acknowledgement_notes?: string | null;
          handover_timestamp?: string;
          created_at?: string;
        };
        Update: {
          status?: HandoverRecordStatus;
          customer_acknowledged_at?: string | null;
          customer_acknowledgement_notes?: string | null;
          inspection_notes?: string | null;
        };
      };
      handover_events: {
        Row: {
          id: string;
          booking_id: string;
          manifest_id: string | null;
          event_type: HandoverEventType;
          actor_id: string;
          notes: string | null;
          metadata: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          booking_id: string;
          manifest_id?: string | null;
          event_type: HandoverEventType;
          actor_id: string;
          notes?: string | null;
          metadata?: Json;
          created_at?: string;
        };
        Update: {
          notes?: string | null;
        };
      };

    };
    Views: {
      public_profiles: {
        Row: {
          id: string;
          full_name: string;
          avatar_url: string | null;
          bio: string | null;
          is_verified: boolean;
          created_at: string;
        };
      };
      public_listings: {
        Row: {
          id: string;
          host_id: string;
          category_id: string;
          title: string;
          description: string;
          storage_type: StorageType;
          city: string;
          state: string;
          postal_code: string;
          country: string;
          approx_latitude: number;
          approx_longitude: number;
          total_volume_cuft: number;
          total_area_sqft: number;
          ceiling_height_ft: number | null;
          access_type: AccessType;
          security_features: string[];
          amenities: string[];
          status: ListingStatus;
          is_featured: boolean;
          created_at: string;
        };
      };
    };
    Functions: {
      search_listings_nearby: {
        Args: {
          p_latitude: number;
          p_longitude: number;
          p_radius_meters?: number;
          p_category_slug?: string | null;
          p_storage_type?: string | null;
          p_min_price_paise?: number | null;
          p_max_price_paise?: number | null;
          p_min_volume_cuft?: number | null;
          p_limit?: number;
          p_offset?: number;
        };
        Returns: {
          id: string;
          title: string;
          description: string;
          storage_type: StorageType;
          category_name: string;
          category_slug: string;
          city: string;
          state: string;
          postal_code: string;
          approx_latitude: number;
          approx_longitude: number;
          distance_meters: number;
          total_volume_cuft: number;
          total_area_sqft: number;
          access_type: AccessType;
          security_features: string[];
          cover_image_url: string;
          monthly_rate_paise: number;
          daily_rate_paise: number;
          security_deposit_paise: number;
          host_rating: number;
          host_type: HostType;
          created_at: string;
        }[];
      };
      create_booking_atomic: {
        Args: {
          p_listing_id: string;
          p_start_date: string;
          p_end_date: string;
          p_volume_cuft: number;
          p_area_sqft: number;
          p_customer_notes?: string | null;
        };
        Returns: {
          booking_id: string;
          booking_ref: string;
          total_paise: number;
          deposit_paise: number;
          status: string;
          expires_at: string;
        }[];
      };
      cancel_booking_customer: {
        Args: {
          p_booking_id: string;
          p_cancellation_reason: string;
        };
        Returns: {
          booking_id: string;
          new_status: string;
          cancelled_at: string;
        }[];
      };
      check_listing_availability: {
        Args: {
          p_listing_id: string;
          p_start_date: string;
          p_end_date: string;
          p_volume_cuft?: number;
          p_area_sqft?: number;
        };
        Returns: {
          is_available: boolean;
          reason: string;
          total_volume_cuft: number;
          available_volume_cuft: number;
          minimum_duration_days: number;
          daily_rate_paise: number;
          monthly_rate_paise: number;
          security_deposit_paise: number;
          estimated_base_paise: number;
          estimated_deposit_paise: number;
          estimated_tax_paise: number;
          estimated_total_paise: number;
        }[];
      };
      is_admin: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      has_role: {
        Args: {
          p_user_id: string;
          p_role: string;
        };
        Returns: boolean;
      };
      admin_record_audit_log: {
        Args: {
          p_action: string;
          p_resource_type: string;
          p_resource_id: string;
          p_metadata?: Json;
        };
        Returns: string;
      };
      admin_verify_host_kyc: {
        Args: {
          p_host_id: string;
          p_decision: string;
          p_rejection_reason?: string | null;
        };
        Returns: {
          host_id: string;
          new_kyc_status: string;
          verified_at: string | null;
          audit_log_id: string;
        }[];
      };
      admin_moderate_listing: {
        Args: {
          p_listing_id: string;
          p_action: string;
          p_reason?: string | null;
        };
        Returns: {
          listing_id: string;
          new_status: string;
          moderation_notes: string | null;
          audit_log_id: string;
        }[];
      };
      admin_resolve_dispute: {
        Args: {
          p_dispute_id: string;
          p_status: string;
          p_resolution_notes: string;
        };
        Returns: {
          dispute_id: string;
          new_status: string;
          resolved_at: string | null;
          audit_log_id: string;
        }[];
      };
      admin_get_dashboard_stats: {
        Args: Record<PropertyKey, never>;
        Returns: {
          total_users: number;
          individual_hosts: number;
          commercial_hosts: number;
          verified_hosts: number;
          pending_hosts: number;
          rejected_hosts: number;
          total_listings: number;
          published_listings: number;
          pending_listings: number;
          unlisted_listings: number;
          draft_listings: number;
          open_disputes: number;
          total_categories: number;
          total_audit_logs: number;
        };
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
}

export type Database = {
  public: {
    Tables: {
      [K in keyof DatabaseDefinition['public']['Tables']]: DatabaseDefinition['public']['Tables'][K] & {
        Relationships: [];
      };
    };
    Views: {
      [K in keyof DatabaseDefinition['public']['Views']]: DatabaseDefinition['public']['Views'][K] & {
        Relationships: [];
      };
    };
    Functions: DatabaseDefinition['public']['Functions'];
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
