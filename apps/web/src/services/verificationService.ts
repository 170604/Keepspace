import { supabase } from '../lib/supabase';
import type { Database, VerificationDocType } from '@keepspace/shared';

export type VerificationDocumentRow =
  Database['public']['Tables']['verification_documents']['Row'];

export interface UploadKycDocumentParams {
  userId: string;
  hostProfileId?: string | null;
  documentType: VerificationDocType;
  file: File;
}

export const verificationService = {
  /**
   * Upload private KYC document to Supabase storage and create database record
   */
  async uploadKycDocument({
    userId,
    hostProfileId,
    documentType,
    file,
  }: UploadKycDocumentParams): Promise<VerificationDocumentRow> {
    // 1. Sanitize file name and create private storage path
    const sanitizedName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `${userId}/${documentType}/${Date.now()}_${sanitizedName}`;

    // 2. Upload to private kyc-documents bucket
    const { error: uploadError } = await supabase.storage
      .from('kyc-documents')
      .upload(storagePath, file, {
        cacheControl: '3600',
        upsert: false,
      });

    if (uploadError) {
      console.error('Storage upload error for KYC document:', uploadError);
      throw new Error(`Upload failed: ${uploadError.message}`);
    }

    // 3. Insert metadata record in verification_documents
    const { data, error: dbError } = await supabase
      .from('verification_documents')
      .insert({
        user_id: userId,
        host_profile_id: hostProfileId || null,
        document_type: documentType,
        document_storage_path: storagePath,
        file_name: file.name,
        file_size_bytes: file.size,
        mime_type: file.type || 'application/octet-stream',
        status: 'pending',
      })
      .select()
      .single();

    if (dbError) {
      console.error('Database insert error for KYC document:', dbError);
      // Clean up uploaded file if DB insert fails
      await supabase.storage.from('kyc-documents').remove([storagePath]);
      throw new Error(`Failed to record verification document: ${dbError.message}`);
    }

    return data;
  },

  /**
   * Fetch user's uploaded verification documents
   */
  async getVerificationDocuments(userId: string): Promise<VerificationDocumentRow[]> {
    const { data, error } = await supabase
      .from('verification_documents')
      .select('*')
      .eq('user_id', userId)
      .order('submitted_at', { ascending: false });

    if (error) {
      console.error('Error fetching verification documents:', error);
      throw new Error(error.message);
    }

    return data || [];
  },

  /**
   * Generate temporary signed URL to view private KYC document
   */
  async getSignedDocumentUrl(storagePath: string, expiresInSeconds: number = 3600): Promise<string> {
    const { data, error } = await supabase.storage
      .from('kyc-documents')
      .createSignedUrl(storagePath, expiresInSeconds);

    if (error) {
      console.error('Failed to create signed URL for KYC document:', error);
      throw new Error(error.message);
    }

    return data.signedUrl;
  },

  /**
   * Delete uploaded verification document
   */
  async deleteVerificationDocument(documentId: string, storagePath: string): Promise<void> {
    // 1. Remove from storage
    await supabase.storage.from('kyc-documents').remove([storagePath]);

    // 2. Delete database row
    const { error } = await supabase
      .from('verification_documents')
      .delete()
      .eq('id', documentId);

    if (error) {
      console.error('Error deleting verification document row:', error);
      throw new Error(error.message);
    }
  },
};
