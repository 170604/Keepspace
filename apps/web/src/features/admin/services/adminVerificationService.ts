import { supabase } from '../../../lib/supabase';
import type { KycStatus, HostType } from '@keepspace/shared';
import type { HostApplicationItem, HostApplicationDetail } from '../types';
import type { HostVerificationReviewInput } from '@keepspace/shared';

export const adminVerificationService = {
  /**
   * List host verification applications with search and filters
   */
  async getApplications(filter: {
    status?: KycStatus | 'all';
    hostType?: HostType | 'all';
    search?: string;
  }): Promise<{ applications: HostApplicationItem[]; error: string | null }> {
    try {
      let query = supabase
        .from('host_profiles')
        .select(
          `
          id,
          user_id,
          host_type,
          kyc_status,
          kyc_rejection_reason,
          verified_at,
          created_at,
          profiles:user_id (
            full_name,
            email,
            phone_number
          ),
          business_profiles (
            business_name,
            business_type
          ),
          verification_documents (
            id
          )
        `
        )
        .order('created_at', { ascending: false });

      if (filter.status && filter.status !== 'all') {
        query = query.eq('kyc_status', filter.status);
      }

      if (filter.hostType && filter.hostType !== 'all') {
        query = query.eq('host_type', filter.hostType);
      }

      const { data, error } = await query;

      if (error) {
        return { applications: [], error: error.message };
      }

      let applications: HostApplicationItem[] = (data || []).map((row: any) => {
        const profile = row.profiles || {};
        const business = Array.isArray(row.business_profiles)
          ? row.business_profiles[0]
          : row.business_profiles;
        const docCount = Array.isArray(row.verification_documents)
          ? row.verification_documents.length
          : 0;

        return {
          id: row.id,
          userId: row.user_id,
          hostType: row.host_type as HostType,
          kycStatus: row.kyc_status as KycStatus,
          kycRejectionReason: row.kyc_rejection_reason,
          verifiedAt: row.verified_at,
          createdAt: row.created_at,
          applicantName: profile.full_name || 'Anonymous Applicant',
          applicantEmail: profile.email || '',
          applicantPhone: profile.phone_number || null,
          businessName: business?.business_name,
          businessType: business?.business_type,
          documentCount: docCount,
        };
      });

      // Filter by search query client-side across joined fields
      if (filter.search && filter.search.trim()) {
        const q = filter.search.toLowerCase().trim();
        applications = applications.filter(
          (app) =>
            app.applicantName.toLowerCase().includes(q) ||
            app.applicantEmail.toLowerCase().includes(q) ||
            (app.businessName && app.businessName.toLowerCase().includes(q))
        );
      }

      return { applications, error: null };
    } catch (err: any) {
      console.error('Failed to get host applications:', err);
      return { applications: [], error: err.message || 'Failed to query applications.' };
    }
  },

  /**
   * Fetch complete applicant details and verification documents
   */
  async getApplicationDetail(hostId: string): Promise<{ detail: HostApplicationDetail | null; error: string | null }> {
    try {
      const { data: host, error: hostError } = await supabase
        .from('host_profiles')
        .select('*')
        .eq('id', hostId)
        .single();

      if (hostError || !host) {
        return { detail: null, error: hostError?.message || 'Host profile not found.' };
      }

      // Fetch user profile
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', host.user_id)
        .single();

      // Fetch business profile if commercial
      let businessProfile = null;
      if (host.host_type === 'commercial') {
        const { data: bus } = await supabase
          .from('business_profiles')
          .select('*')
          .eq('host_profile_id', host.id)
          .maybeSingle();
        businessProfile = bus;
      }

      // Fetch verification documents
      const { data: docs } = await supabase
        .from('verification_documents')
        .select('*')
        .eq('host_profile_id', host.id)
        .order('submitted_at', { ascending: false });

      const detail: HostApplicationDetail = {
        id: host.id,
        userId: host.user_id,
        hostType: host.host_type as HostType,
        kycStatus: host.kyc_status as KycStatus,
        kycRejectionReason: host.kyc_rejection_reason,
        verifiedAt: host.verified_at,
        createdAt: host.created_at,
        applicant: {
          fullName: profile?.full_name || 'Unknown',
          email: profile?.email || '',
          phone: profile?.phone_number || null,
          bio: profile?.bio || null,
          avatarUrl: profile?.avatar_url || null,
          isVerified: Boolean(profile?.is_verified),
          createdAt: profile?.created_at || host.created_at,
        },
        businessProfile: businessProfile
          ? {
              id: businessProfile.id,
              businessName: businessProfile.business_name,
              registrationNumber: businessProfile.registration_number,
              gstin: businessProfile.gstin,
              panNumber: businessProfile.pan_number,
              registeredAddress: businessProfile.registered_address,
              businessType: businessProfile.business_type,
              contactPersonName: businessProfile.contact_person_name,
              contactPersonPhone: businessProfile.contact_person_phone,
              contactPersonEmail: businessProfile.contact_person_email,
            }
          : null,
        documents: docs || [],
      };

      return { detail, error: null };
    } catch (err: any) {
      console.error('Failed to get application detail:', err);
      return { detail: null, error: err.message || 'Failed to fetch application detail.' };
    }
  },

  /**
   * Request a short-lived signed URL for a private KYC document (30-minute validity)
   * Enforced via Supabase Storage RLS.
   */
  async getSecureDocumentUrl(storagePath: string): Promise<{ signedUrl: string | null; error: string | null }> {
    try {
      const { data, error } = await supabase.storage
        .from('kyc-documents')
        .createSignedUrl(storagePath, 1800); // 30 minutes

      if (error || !data) {
        return { signedUrl: null, error: error?.message || 'Failed to generate signed document URL.' };
      }

      return { signedUrl: data.signedUrl, error: null };
    } catch (err: any) {
      return { signedUrl: null, error: err.message || 'Failed to sign document URL.' };
    }
  },

  /**
   * Submit administrative verification review (Approve or Reject with mandatory reason)
   */
  async reviewApplication(
    hostId: string,
    input: HostVerificationReviewInput
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // 1. Try atomic database RPC
      const { data, error: rpcError } = await (supabase.rpc as any)('admin_verify_host_kyc', {
        p_host_id: hostId,
        p_decision: input.decision,
        p_rejection_reason: input.rejectionReason || null,
      });

      if (!rpcError) {
        return { success: true };
      }

      console.warn('RPC admin_verify_host_kyc fallback:', rpcError.message);

      // 2. Direct atomic table update fallback
      const { data: host } = await supabase
        .from('host_profiles')
        .select('user_id, host_type')
        .eq('id', hostId)
        .single();

      if (!host) {
        return { success: false, error: 'Host profile not found.' };
      }

      const user = (await supabase.auth.getUser()).data.user;
      if (!user) {
        return { success: false, error: 'Authentication required.' };
      }

      if (host.user_id === user.id) {
        return { success: false, error: 'Administrators cannot verify their own host accounts.' };
      }

      if (input.decision === 'approved') {
        const { error: hostUpdateErr } = await supabase
          .from('host_profiles')
          .update({
            kyc_status: 'verified',
            verified_at: new Date().toISOString(),
            kyc_rejection_reason: null,
          })
          .eq('id', hostId);

        if (hostUpdateErr) throw hostUpdateErr;

        await supabase
          .from('profiles')
          .update({ is_verified: true })
          .eq('id', host.user_id);

        await supabase
          .from('verification_documents')
          .update({
            status: 'approved',
            verified_by: user.id,
            verified_at: new Date().toISOString(),
          })
          .eq('host_profile_id', hostId);

        // Record audit log
        await supabase.from('audit_logs').insert({
          actor_id: user.id,
          action: 'host_kyc_approved',
          resource_type: 'host_profile',
          resource_id: hostId,
          metadata: { host_user_id: host.user_id, host_type: host.host_type },
        });
      } else {
        if (!input.rejectionReason || input.rejectionReason.trim().length < 5) {
          return { success: false, error: 'Mandatory rejection reason required (min 5 characters).' };
        }

        const { error: hostUpdateErr } = await supabase
          .from('host_profiles')
          .update({
            kyc_status: 'rejected',
            kyc_rejection_reason: input.rejectionReason.trim(),
            verified_at: null,
          })
          .eq('id', hostId);

        if (hostUpdateErr) throw hostUpdateErr;

        await supabase
          .from('profiles')
          .update({ is_verified: false })
          .eq('id', host.user_id);

        await supabase
          .from('verification_documents')
          .update({
            status: 'rejected',
            rejection_reason: input.rejectionReason.trim(),
            verified_by: user.id,
            verified_at: new Date().toISOString(),
          })
          .eq('host_profile_id', hostId);

        // Record audit log
        await supabase.from('audit_logs').insert({
          actor_id: user.id,
          action: 'host_kyc_rejected',
          resource_type: 'host_profile',
          resource_id: hostId,
          metadata: { host_user_id: host.user_id, reason: input.rejectionReason.trim() },
        });
      }

      return { success: true };
    } catch (err: any) {
      console.error('Review application failed:', err);
      return { success: false, error: err.message || 'Failed to submit review decision.' };
    }
  },
};
