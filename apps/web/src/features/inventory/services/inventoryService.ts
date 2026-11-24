import { supabase } from '../../../lib/supabase';
import {
  createInventoryItemSchema,
  updateInventoryItemSchema,
  submitInventoryManifestSchema,
  recordItemInspectionSchema,
  completeHostInspectionSchema,
  performCheckInSchema,
  initiateCheckOutSchema,
  customerAcknowledgeCheckoutSchema,
  type CreateInventoryItemInput,
  type UpdateInventoryItemInput,
  type SubmitInventoryManifestInput,
  type RecordItemInspectionInput,
  type CompleteHostInspectionInput,
  type PerformCheckInInput,
  type InitiateCheckOutInput,
  type CustomerAcknowledgeCheckoutInput,
  type InventoryManifest,
  type InventoryItem,
  type InventoryDiscrepancy,
  type HandoverRecord,
  type HandoverEventItem,
} from '@keepspace/shared';

export const inventoryService = {
  /**
   * Get or create inventory manifest for a confirmed/active booking
   */
  async getOrCreateManifest(bookingId: string): Promise<{
    manifest: InventoryManifest | null;
    error: string | null;
  }> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return { manifest: null, error: 'Authentication required. Please sign in.' };
      }

      // Try RPC first
      const { data, error: rpcError } = await (supabase.rpc as any)(
        'get_or_create_inventory_manifest',
        { p_booking_id: bookingId }
      );

      if (!rpcError && data && data.length > 0) {
        const row = data[0];
        const manifest: InventoryManifest = {
          id: row.manifest_id,
          bookingId: row.booking_id,
          status: row.status,
          customerNotes: row.customer_notes,
          hostInspectionNotes: row.host_inspection_notes,
          submittedAt: row.submitted_at,
          inspectedAt: row.inspected_at,
          inspectedBy: null,
          createdAt: row.created_at,
          updatedAt: row.created_at,
        };
        return { manifest, error: null };
      }

      // Fallback query directly from table
      const { data: manifestRow, error: queryError } = await (supabase
        .from('booking_inventory_manifests') as any)
        .select('*')
        .eq('booking_id', bookingId)
        .maybeSingle();

      if (queryError) {
        return { manifest: null, error: queryError.message };
      }

      if (manifestRow) {
        const manifest: InventoryManifest = {
          id: manifestRow.id,
          bookingId: manifestRow.booking_id,
          status: manifestRow.status,
          customerNotes: manifestRow.customer_notes,
          hostInspectionNotes: manifestRow.host_inspection_notes,
          submittedAt: manifestRow.submitted_at,
          inspectedAt: manifestRow.inspected_at,
          inspectedBy: manifestRow.inspected_by,
          createdAt: manifestRow.created_at,
          updatedAt: manifestRow.updated_at,
        };
        return { manifest, error: null };
      }

      // If no manifest exists, create draft
      const { data: newManifest, error: insertError } = await (supabase
        .from('booking_inventory_manifests') as any)
        .insert({ booking_id: bookingId, status: 'draft' })
        .select()
        .single();

      if (insertError) {
        return { manifest: null, error: insertError.message };
      }

      return {
        manifest: {
          id: newManifest.id,
          bookingId: newManifest.booking_id,
          status: newManifest.status,
          customerNotes: newManifest.customer_notes,
          hostInspectionNotes: newManifest.host_inspection_notes,
          submittedAt: newManifest.submitted_at,
          inspectedAt: newManifest.inspected_at,
          inspectedBy: newManifest.inspected_by,
          createdAt: newManifest.created_at,
          updatedAt: newManifest.updated_at,
        },
        error: null,
      };
    } catch (err: any) {
      return { manifest: null, error: err.message || 'Failed to retrieve manifest' };
    }
  },

  /**
   * Fetch all items belonging to a manifest
   */
  async getInventoryItems(manifestId: string): Promise<{
    items: InventoryItem[];
    error: string | null;
  }> {
    try {
      const { data, error } = await (supabase
        .from('booking_inventory_items') as any)
        .select('*')
        .eq('manifest_id', manifestId)
        .order('created_at', { ascending: true });

      if (error) {
        return { items: [], error: error.message };
      }

      const items: InventoryItem[] = (data || []).map((row: any) => ({
        id: row.id,
        manifestId: row.manifest_id,
        bookingId: row.booking_id,
        name: row.name,
        category: row.category,
        description: row.description,
        declaredQuantity: row.declared_quantity,
        declaredCondition: row.declared_condition,
        isFragile: Boolean(row.is_fragile),
        dimensionsApprox: row.dimensions_approx,
        specialInstructions: row.special_instructions,
        declaredPhotos: row.declared_photos || [],
        inspectedQuantity: row.inspected_quantity,
        inspectedCondition: row.inspected_condition,
        inspectionStatus: row.inspection_status,
        inspectionPhotos: row.inspection_photos || [],
        inspectionNotes: row.inspection_notes,
        returnedQuantity: row.returned_quantity,
        returnedCondition: row.returned_condition,
        returnStatus: row.return_status,
        returnPhotos: row.return_photos || [],
        returnNotes: row.return_notes,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      }));

      return { items, error: null };
    } catch (err: any) {
      return { items: [], error: err.message || 'Failed to fetch inventory items' };
    }
  },

  /**
   * Add a new item to an inventory manifest
   */
  async addInventoryItem(input: CreateInventoryItemInput): Promise<{
    item: InventoryItem | null;
    error: string | null;
  }> {
    try {
      const validated = createInventoryItemSchema.parse(input);

      // Verify manifest ID
      let targetManifestId = validated.manifestId;
      if (!targetManifestId) {
        const { manifest } = await this.getOrCreateManifest(validated.bookingId);
        if (!manifest) throw new Error('Could not find or create manifest for this booking');
        targetManifestId = manifest.id;
      }

      const { data, error } = await (supabase
        .from('booking_inventory_items') as any)
        .insert({
          manifest_id: targetManifestId,
          booking_id: validated.bookingId,
          name: validated.name,
          category: validated.category,
          description: validated.description ?? null,
          declared_quantity: validated.declaredQuantity,
          declared_condition: validated.declaredCondition,
          is_fragile: validated.isFragile,
          dimensions_approx: validated.dimensionsApprox ?? null,
          special_instructions: validated.specialInstructions ?? null,
          declared_photos: validated.declaredPhotos ?? [],
        })
        .select()
        .single();

      if (error) {
        return { item: null, error: error.message };
      }

      const item: InventoryItem = {
        id: data.id,
        manifestId: data.manifest_id,
        bookingId: data.booking_id,
        name: data.name,
        category: data.category,
        description: data.description,
        declaredQuantity: data.declared_quantity,
        declaredCondition: data.declared_condition,
        isFragile: Boolean(data.is_fragile),
        dimensionsApprox: data.dimensions_approx,
        specialInstructions: data.special_instructions,
        declaredPhotos: data.declared_photos || [],
        inspectedQuantity: data.inspected_quantity,
        inspectedCondition: data.inspected_condition,
        inspectionStatus: data.inspection_status,
        inspectionPhotos: data.inspection_photos || [],
        inspectionNotes: data.inspection_notes,
        returnedQuantity: data.returned_quantity,
        returnedCondition: data.returned_condition,
        returnStatus: data.return_status,
        returnPhotos: data.return_photos || [],
        returnNotes: data.return_notes,
        createdAt: data.created_at,
        updatedAt: data.updated_at,
      };

      return { item, error: null };
    } catch (err: any) {
      return { item: null, error: err.message || 'Failed to add inventory item' };
    }
  },

  /**
   * Update an eligible draft inventory item
   */
  async updateInventoryItem(input: UpdateInventoryItemInput): Promise<{
    item: InventoryItem | null;
    error: string | null;
  }> {
    try {
      const validated = updateInventoryItemSchema.parse(input);

      const updatePayload: Record<string, any> = {};
      if (validated.name !== undefined) updatePayload.name = validated.name;
      if (validated.category !== undefined) updatePayload.category = validated.category;
      if (validated.description !== undefined) updatePayload.description = validated.description;
      if (validated.declaredQuantity !== undefined) updatePayload.declared_quantity = validated.declaredQuantity;
      if (validated.declaredCondition !== undefined) updatePayload.declared_condition = validated.declaredCondition;
      if (validated.isFragile !== undefined) updatePayload.is_fragile = validated.isFragile;
      if (validated.dimensionsApprox !== undefined) updatePayload.dimensions_approx = validated.dimensionsApprox;
      if (validated.specialInstructions !== undefined) updatePayload.special_instructions = validated.specialInstructions;
      if (validated.declaredPhotos !== undefined) updatePayload.declared_photos = validated.declaredPhotos;

      const { data, error } = await (supabase
        .from('booking_inventory_items') as any)
        .update(updatePayload)
        .eq('id', validated.id)
        .select()
        .single();

      if (error) {
        return { item: null, error: error.message };
      }

      const item: InventoryItem = {
        id: data.id,
        manifestId: data.manifest_id,
        bookingId: data.booking_id,
        name: data.name,
        category: data.category,
        description: data.description,
        declaredQuantity: data.declared_quantity,
        declaredCondition: data.declared_condition,
        isFragile: Boolean(data.is_fragile),
        dimensionsApprox: data.dimensions_approx,
        specialInstructions: data.special_instructions,
        declaredPhotos: data.declared_photos || [],
        inspectedQuantity: data.inspected_quantity,
        inspectedCondition: data.inspected_condition,
        inspectionStatus: data.inspection_status,
        inspectionPhotos: data.inspection_photos || [],
        inspectionNotes: data.inspection_notes,
        returnedQuantity: data.returned_quantity,
        returnedCondition: data.returned_condition,
        returnStatus: data.return_status,
        returnPhotos: data.return_photos || [],
        returnNotes: data.return_notes,
        createdAt: data.created_at,
        updatedAt: data.updated_at,
      };

      return { item, error: null };
    } catch (err: any) {
      return { item: null, error: err.message || 'Failed to update inventory item' };
    }
  },

  /**
   * Delete an inventory item from a draft manifest
   */
  async deleteInventoryItem(itemId: string): Promise<{
    success: boolean;
    error: string | null;
  }> {
    try {
      const { error } = await (supabase
        .from('booking_inventory_items') as any)
        .delete()
        .eq('id', itemId);

      if (error) {
        return { success: false, error: error.message };
      }

      return { success: true, error: null };
    } catch (err: any) {
      return { success: false, error: err.message || 'Failed to delete item' };
    }
  },

  /**
   * Submit inventory manifest for host review
   */
  async submitManifest(input: SubmitInventoryManifestInput): Promise<{
    manifestId: string | null;
    status: string | null;
    error: string | null;
  }> {
    try {
      const validated = submitInventoryManifestSchema.parse(input);

      const { data, error } = await (supabase.rpc as any)('submit_inventory_manifest', {
        p_booking_id: validated.bookingId,
        p_customer_notes: validated.customerNotes ?? null,
      });

      if (error) {
        return { manifestId: null, status: null, error: error.message };
      }

      if (data && data.length > 0) {
        return {
          manifestId: data[0].manifest_id,
          status: data[0].new_status,
          error: null,
        };
      }

      return { manifestId: null, status: 'submitted', error: null };
    } catch (err: any) {
      return { manifestId: null, status: null, error: err.message || 'Failed to submit manifest' };
    }
  },

  /**
   * Host starts arrival inspection
   */
  async startHostInspection(bookingId: string): Promise<{
    manifestId: string | null;
    status: string | null;
    error: string | null;
  }> {
    try {
      const { data, error } = await (supabase.rpc as any)('start_host_inspection', {
        p_booking_id: bookingId,
      });

      if (error) {
        return { manifestId: null, status: null, error: error.message };
      }

      if (data && data.length > 0) {
        return {
          manifestId: data[0].manifest_id,
          status: data[0].new_status,
          error: null,
        };
      }

      return { manifestId: null, status: 'under_inspection', error: null };
    } catch (err: any) {
      return { manifestId: null, status: null, error: err.message || 'Failed to start inspection' };
    }
  },

  /**
   * Host records inspection for a single item
   */
  async recordItemInspection(input: RecordItemInspectionInput): Promise<{
    itemId: string | null;
    status: string | null;
    hasDiscrepancy: boolean;
    error: string | null;
  }> {
    try {
      const validated = recordItemInspectionSchema.parse(input);

      const { data, error } = await (supabase.rpc as any)('record_item_inspection', {
        p_item_id: validated.itemId,
        p_inspected_quantity: validated.inspectedQuantity,
        p_inspected_condition: validated.inspectedCondition,
        p_inspection_status: validated.inspectionStatus,
        p_notes: validated.notes ?? null,
        p_photos: validated.photos ?? [],
      });

      if (error) {
        return { itemId: null, status: null, hasDiscrepancy: false, error: error.message };
      }

      if (data && data.length > 0) {
        return {
          itemId: data[0].item_id,
          status: data[0].inspection_status,
          hasDiscrepancy: Boolean(data[0].has_discrepancy),
          error: null,
        };
      }

      return {
        itemId: validated.itemId,
        status: validated.inspectionStatus,
        hasDiscrepancy: false,
        error: null,
      };
    } catch (err: any) {
      return {
        itemId: null,
        status: null,
        hasDiscrepancy: false,
        error: err.message || 'Failed to record item inspection',
      };
    }
  },

  /**
   * Host completes inspection
   */
  async completeHostInspection(input: CompleteHostInspectionInput): Promise<{
    manifestId: string | null;
    newStatus: string | null;
    disputedCount: number;
    error: string | null;
  }> {
    try {
      const validated = completeHostInspectionSchema.parse(input);

      const { data, error } = await (supabase.rpc as any)('complete_host_inspection', {
        p_booking_id: validated.bookingId,
        p_host_notes: validated.hostNotes ?? null,
      });

      if (error) {
        return { manifestId: null, newStatus: null, disputedCount: 0, error: error.message };
      }

      if (data && data.length > 0) {
        return {
          manifestId: data[0].manifest_id,
          newStatus: data[0].new_status,
          disputedCount: Number(data[0].disputed_count || 0),
          error: null,
        };
      }

      return { manifestId: null, newStatus: 'inspection_completed', disputedCount: 0, error: null };
    } catch (err: any) {
      return {
        manifestId: null,
        newStatus: null,
        disputedCount: 0,
        error: err.message || 'Failed to complete inspection',
      };
    }
  },

  /**
   * Host performs physical check-in and storage allocation
   */
  async performCheckIn(input: PerformCheckInInput): Promise<{
    handoverId: string | null;
    bookingStatus: string | null;
    manifestStatus: string | null;
    error: string | null;
  }> {
    try {
      const validated = performCheckInSchema.parse(input);

      const { data, error } = await (supabase.rpc as any)('perform_storage_check_in', {
        p_booking_id: validated.bookingId,
        p_storage_location_ref: validated.storageLocationRef,
        p_notes: validated.notes ?? null,
        p_photos: validated.photos ?? [],
      });

      if (error) {
        return { handoverId: null, bookingStatus: null, manifestStatus: null, error: error.message };
      }

      if (data && data.length > 0) {
        return {
          handoverId: data[0].handover_id,
          bookingStatus: data[0].booking_status,
          manifestStatus: data[0].manifest_status,
          error: null,
        };
      }

      return {
        handoverId: null,
        bookingStatus: 'active',
        manifestStatus: 'accepted_for_storage',
        error: null,
      };
    } catch (err: any) {
      return {
        handoverId: null,
        bookingStatus: null,
        manifestStatus: null,
        error: err.message || 'Failed to complete check-in',
      };
    }
  },

  /**
   * Host initiates check-out / return of items
   */
  async initiateCheckOut(input: InitiateCheckOutInput): Promise<{
    handoverId: string | null;
    handoverStatus: string | null;
    error: string | null;
  }> {
    try {
      const validated = initiateCheckOutSchema.parse(input);

      const { data, error } = await (supabase.rpc as any)('initiate_storage_check_out', {
        p_booking_id: validated.bookingId,
        p_notes: validated.notes ?? null,
        p_photos: validated.photos ?? [],
      });

      if (error) {
        return { handoverId: null, handoverStatus: null, error: error.message };
      }

      if (data && data.length > 0) {
        return {
          handoverId: data[0].handover_id,
          handoverStatus: data[0].handover_status,
          error: null,
        };
      }

      return {
        handoverId: null,
        handoverStatus: 'pending_customer_ack',
        error: null,
      };
    } catch (err: any) {
      return {
        handoverId: null,
        handoverStatus: null,
        error: err.message || 'Failed to initiate check-out',
      };
    }
  },

  /**
   * Customer acknowledges return handover or reports discrepancy
   */
  async acknowledgeCheckOut(input: CustomerAcknowledgeCheckoutInput): Promise<{
    bookingStatus: string | null;
    handoverStatus: string | null;
    error: string | null;
  }> {
    try {
      const validated = customerAcknowledgeCheckoutSchema.parse(input);

      const { data, error } = await (supabase.rpc as any)('customer_acknowledge_checkout', {
        p_booking_id: validated.bookingId,
        p_acknowledgement_notes: validated.acknowledgementNotes ?? null,
        p_is_disputed: validated.isDisputed,
      });

      if (error) {
        return { bookingStatus: null, handoverStatus: null, error: error.message };
      }

      if (data && data.length > 0) {
        return {
          bookingStatus: data[0].booking_status,
          handoverStatus: data[0].handover_status,
          error: null,
        };
      }

      return {
        bookingStatus: validated.isDisputed ? 'active' : 'completed',
        handoverStatus: validated.isDisputed ? 'disputed' : 'completed',
        error: null,
      };
    } catch (err: any) {
      return {
        bookingStatus: null,
        handoverStatus: null,
        error: err.message || 'Failed to acknowledge check-out',
      };
    }
  },

  /**
   * Fetch handover records (check-in and check-out) for a booking
   */
  async getHandoverRecords(bookingId: string): Promise<{
    records: HandoverRecord[];
    error: string | null;
  }> {
    try {
      const { data, error } = await (supabase
        .from('handover_records') as any)
        .select('*')
        .eq('booking_id', bookingId)
        .order('handover_timestamp', { ascending: true });

      if (error) {
        return { records: [], error: error.message };
      }

      const records: HandoverRecord[] = (data || []).map((row: any) => ({
        id: row.id,
        bookingId: row.booking_id,
        manifestId: row.manifest_id,
        handoverType: row.handover_type,
        status: row.status,
        hostActorId: row.host_actor_id,
        customerActorId: row.customer_actor_id,
        storageLocationRef: row.storage_location_ref,
        inspectionNotes: row.inspection_notes,
        handoverEvidencePhotos: row.handover_evidence_photos || [],
        customerAcknowledgedAt: row.customer_acknowledged_at,
        customerAcknowledgementNotes: row.customer_acknowledgement_notes,
        handoverTimestamp: row.handover_timestamp,
        createdAt: row.created_at,
      }));

      return { records, error: null };
    } catch (err: any) {
      return { records: [], error: err.message || 'Failed to fetch handover records' };
    }
  },

  /**
   * Fetch append-only handover event audit trail for a booking
   */
  async getHandoverHistory(bookingId: string): Promise<{
    events: HandoverEventItem[];
    error: string | null;
  }> {
    try {
      const { data, error } = await (supabase
        .from('handover_events') as any)
        .select('*')
        .eq('booking_id', bookingId)
        .order('created_at', { ascending: false });

      if (error) {
        return { events: [], error: error.message };
      }

      const events: HandoverEventItem[] = (data || []).map((row: any) => ({
        id: row.id,
        bookingId: row.booking_id,
        manifestId: row.manifest_id,
        eventType: row.event_type,
        actorId: row.actor_id,
        notes: row.notes,
        metadata: row.metadata || {},
        createdAt: row.created_at,
      }));

      return { events, error: null };
    } catch (err: any) {
      return { events: [], error: err.message || 'Failed to fetch handover history' };
    }
  },

  /**
   * Fetch discrepancies recorded for a booking
   */
  async getDiscrepancies(bookingId: string): Promise<{
    discrepancies: InventoryDiscrepancy[];
    error: string | null;
  }> {
    try {
      const { data, error } = await (supabase
        .from('inventory_discrepancies') as any)
        .select(`
          *,
          booking_inventory_items:item_id (name)
        `)
        .eq('booking_id', bookingId)
        .order('created_at', { ascending: false });

      if (error) {
        return { discrepancies: [], error: error.message };
      }

      const discrepancies: InventoryDiscrepancy[] = (data || []).map((row: any) => ({
        id: row.id,
        manifestId: row.manifest_id,
        itemId: row.item_id,
        itemName: row.booking_inventory_items?.name || 'Item',
        bookingId: row.booking_id,
        phase: row.phase,
        discrepancyType: row.discrepancy_type,
        declaredValue: row.declared_value,
        observedValue: row.observed_value,
        notes: row.notes,
        evidencePhotos: row.evidence_photos || [],
        reportedBy: row.reported_by,
        resolved: Boolean(row.resolved),
        resolutionNotes: row.resolution_notes,
        resolvedAt: row.resolved_at,
        createdAt: row.created_at,
      }));

      return { discrepancies, error: null };
    } catch (err: any) {
      return { discrepancies: [], error: err.message || 'Failed to fetch discrepancies' };
    }
  },

  /**
   * Upload inventory or inspection photo to private 'booking-inventory' bucket
   */
  async uploadInventoryPhoto(
    bookingId: string,
    file: File
  ): Promise<{ url: string; error: string | null }> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return { url: '', error: 'Please sign in to upload photos' };
      }

      const cleanFilename = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const storagePath = `${bookingId}/${user.id}/${Date.now()}_${cleanFilename}`;

      const { error: uploadError } = await supabase.storage
        .from('booking-inventory')
        .upload(storagePath, file, {
          cacheControl: '3600',
          upsert: false,
        });

      if (uploadError) {
        return { url: '', error: `Upload failed: ${uploadError.message}` };
      }

      // Generate signed URL for private bucket viewable for 7 days
      const { data: signedData, error: signError } = await supabase.storage
        .from('booking-inventory')
        .createSignedUrl(storagePath, 60 * 60 * 24 * 7);

      if (signError || !signedData?.signedUrl) {
        // Fallback to getPublicUrl if signed URL generation is unsupported in current env
        const { data: publicUrlData } = supabase.storage
          .from('booking-inventory')
          .getPublicUrl(storagePath);
        return { url: publicUrlData.publicUrl, error: null };
      }

      return { url: signedData.signedUrl, error: null };
    } catch (err: any) {
      return { url: '', error: err.message || 'Photo upload failed' };
    }
  },
};
