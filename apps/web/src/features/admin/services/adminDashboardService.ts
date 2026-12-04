import { supabase } from '../../../lib/supabase';
import type { AdminDashboardStats, AdminAuditLogEntry } from '@keepspace/shared';

export const adminDashboardService = {
  /**
   * Fetch aggregated system statistics directly from database
   */
  async getDashboardStats(): Promise<{ stats: AdminDashboardStats | null; error: string | null }> {
    try {
      // 1. Attempt single-roundtrip RPC
      const { data: rpcData, error: rpcError } = await (supabase.rpc as any)('admin_get_dashboard_stats');

      if (!rpcError && rpcData) {
        return {
          stats: {
            totalUsers: Number(rpcData.total_users || 0),
            individualHosts: Number(rpcData.individual_hosts || 0),
            commercialHosts: Number(rpcData.commercial_hosts || 0),
            verifiedHosts: Number(rpcData.verified_hosts || 0),
            pendingHosts: Number(rpcData.pending_hosts || 0),
            rejectedHosts: Number(rpcData.rejected_hosts || 0),
            totalListings: Number(rpcData.total_listings || 0),
            publishedListings: Number(rpcData.published_listings || 0),
            pendingListings: Number(rpcData.pending_listings || 0),
            unlistedListings: Number(rpcData.unlisted_listings || 0),
            draftListings: Number(rpcData.draft_listings || 0),
            openDisputes: Number(rpcData.open_disputes || 0),
            totalCategories: Number(rpcData.total_categories || 0),
            totalAuditLogs: Number(rpcData.total_audit_logs || 0),
          },
          error: null,
        };
      }

      // 2. Direct count query fallback (using RLS-protected queries)
      const [
        usersRes,
        indHostRes,
        commHostRes,
        verHostRes,
        pendHostRes,
        rejHostRes,
        listingsRes,
        pubListRes,
        pendListRes,
        unlistListRes,
        draftListRes,
        disputesRes,
        catRes,
        auditRes,
      ] = await Promise.all([
        supabase.from('profiles').select('*', { count: 'exact', head: true }),
        supabase.from('host_profiles').select('*', { count: 'exact', head: true }).eq('host_type', 'individual'),
        supabase.from('host_profiles').select('*', { count: 'exact', head: true }).eq('host_type', 'commercial'),
        supabase.from('host_profiles').select('*', { count: 'exact', head: true }).eq('kyc_status', 'verified'),
        supabase.from('host_profiles').select('*', { count: 'exact', head: true }).eq('kyc_status', 'pending'),
        supabase.from('host_profiles').select('*', { count: 'exact', head: true }).eq('kyc_status', 'rejected'),
        supabase.from('listings').select('*', { count: 'exact', head: true }),
        supabase.from('listings').select('*', { count: 'exact', head: true }).eq('status', 'published'),
        supabase.from('listings').select('*', { count: 'exact', head: true }).eq('status', 'pending_approval'),
        supabase.from('listings').select('*', { count: 'exact', head: true }).eq('status', 'unlisted'),
        supabase.from('listings').select('*', { count: 'exact', head: true }).eq('status', 'draft'),
        supabase.from('disputes').select('*', { count: 'exact', head: true }).in('status', ['open', 'under_investigation']),
        supabase.from('storage_categories').select('*', { count: 'exact', head: true }),
        supabase.from('audit_logs').select('*', { count: 'exact', head: true }),
      ]);

      const stats: AdminDashboardStats = {
        totalUsers: usersRes.count ?? 0,
        individualHosts: indHostRes.count ?? 0,
        commercialHosts: commHostRes.count ?? 0,
        verifiedHosts: verHostRes.count ?? 0,
        pendingHosts: pendHostRes.count ?? 0,
        rejectedHosts: rejHostRes.count ?? 0,
        totalListings: listingsRes.count ?? 0,
        publishedListings: pubListRes.count ?? 0,
        pendingListings: pendListRes.count ?? 0,
        unlistedListings: unlistListRes.count ?? 0,
        draftListings: draftListRes.count ?? 0,
        openDisputes: disputesRes.count ?? 0,
        totalCategories: catRes.count ?? 0,
        totalAuditLogs: auditRes.count ?? 0,
      };

      return { stats, error: null };
    } catch (err: any) {
      console.error('Failed to load admin stats:', err);
      return { stats: null, error: err.message || 'Failed to aggregate statistics.' };
    }
  },

  /**
   * Fetch recent audit activity
   */
  async getRecentActivity(limit = 8): Promise<{ logs: AdminAuditLogEntry[]; error: string | null }> {
    try {
      const { data, error } = await supabase
        .from('audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) {
        return { logs: [], error: error.message };
      }

      // Fetch actor names for human readability
      const actorIds = Array.from(new Set((data || []).map((l) => l.actor_id).filter(Boolean))) as string[];
      const actorMap: Record<string, { fullName: string; email: string }> = {};

      if (actorIds.length > 0) {
        const { data: actors } = await supabase
          .from('profiles')
          .select('id, full_name, email')
          .in('id', actorIds);

        if (actors) {
          actors.forEach((a) => {
            actorMap[a.id] = { fullName: a.full_name, email: a.email };
          });
        }
      }

      const logs: AdminAuditLogEntry[] = (data || []).map((row) => ({
        id: row.id,
        actorId: row.actor_id,
        actorName: row.actor_id ? actorMap[row.actor_id]?.fullName || 'Admin User' : 'System',
        actorEmail: row.actor_id ? actorMap[row.actor_id]?.email || '' : '',
        action: row.action,
        resourceType: row.resource_type,
        resourceId: row.resource_id,
        ipAddress: row.ip_address,
        metadata: (row.metadata as Record<string, any>) || {},
        createdAt: row.created_at,
      }));

      return { logs, error: null };
    } catch (err: any) {
      return { logs: [], error: err.message || 'Failed to load recent activity' };
    }
  },
};
