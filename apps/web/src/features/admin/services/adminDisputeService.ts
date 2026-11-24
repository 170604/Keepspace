import { supabase } from '../../../lib/supabase';
import type { DisputeStatus, DisputeCategory, DisputeResolutionInput } from '@keepspace/shared';
import type { AdminDisputeItem } from '../types';

export const adminDisputeService = {
  /**
   * Fetch customer/host disputes and complaints
   */
  async getDisputes(status?: DisputeStatus | 'all'): Promise<{ disputes: AdminDisputeItem[]; error: string | null }> {
    try {
      let query = supabase
        .from('disputes')
        .select(
          `
          id,
          booking_id,
          raised_by,
          dispute_category,
          description,
          status,
          evidence_urls,
          resolution_notes,
          resolved_at,
          created_at,
          bookings (
            booking_reference
          ),
          profiles:raised_by (
            full_name,
            email
          )
        `
        )
        .order('created_at', { ascending: false });

      if (status && status !== 'all') {
        query = query.eq('status', status);
      }

      const { data, error } = await query;

      if (error) {
        return { disputes: [], error: error.message };
      }

      const disputes: AdminDisputeItem[] = (data || []).map((row: any) => {
        const profile = row.profiles || {};
        const booking = row.bookings || {};

        return {
          id: row.id,
          bookingId: row.booking_id,
          bookingReference: booking.booking_reference || 'N/A',
          raisedByUserId: row.raised_by,
          raisedByName: profile.full_name || 'Member',
          raisedByEmail: profile.email || '',
          disputeCategory: row.dispute_category as DisputeCategory,
          description: row.description,
          status: row.status as DisputeStatus,
          evidenceUrls: row.evidence_urls || [],
          resolutionNotes: row.resolution_notes,
          resolvedAt: row.resolved_at,
          createdAt: row.created_at,
        };
      });

      return { disputes, error: null };
    } catch (err: any) {
      console.error('Failed to get disputes:', err);
      return { disputes: [], error: err.message || 'Failed to query disputes.' };
    }
  },

  /**
   * Resolve dispute with resolution notes
   */
  async resolveDispute(
    disputeId: string,
    input: DisputeResolutionInput
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // 1. Try atomic database RPC
      const { data, error: rpcError } = await (supabase.rpc as any)('admin_resolve_dispute', {
        p_dispute_id: disputeId,
        p_status: input.status,
        p_resolution_notes: input.resolutionNotes.trim(),
      });

      if (!rpcError) {
        return { success: true };
      }

      console.warn('RPC admin_resolve_dispute fallback:', rpcError.message);

      // 2. Direct table update fallback
      const adminUser = (await supabase.auth.getUser()).data.user;
      if (!adminUser) return { success: false, error: 'Authentication required.' };

      const { error: updateError } = await supabase
        .from('disputes')
        .update({
          status: input.status,
          resolution_notes: input.resolutionNotes.trim(),
          resolved_by: adminUser.id,
          resolved_at: input.status !== 'under_investigation' ? new Date().toISOString() : null,
        })
        .eq('id', disputeId);

      if (updateError) throw updateError;

      // Record audit log
      await supabase.from('audit_logs').insert({
        actor_id: adminUser.id,
        action: `dispute_${input.status}`,
        resource_type: 'dispute',
        resource_id: disputeId,
        metadata: { status: input.status, notes: input.resolutionNotes.trim() },
      });

      return { success: true };
    } catch (err: any) {
      console.error('Resolve dispute failed:', err);
      return { success: false, error: err.message || 'Failed to update dispute status.' };
    }
  },
};
