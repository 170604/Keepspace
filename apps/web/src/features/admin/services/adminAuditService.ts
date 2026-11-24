import { supabase } from '../../../lib/supabase';
import type { AdminAuditLogEntry, AuditLogFilterInput } from '@keepspace/shared';

export const adminAuditService = {
  /**
   * Fetch immutable audit logs with filters and actor details
   */
  async getAuditLogs(
    filter?: AuditLogFilterInput
  ): Promise<{ logs: AdminAuditLogEntry[]; total: number; error: string | null }> {
    try {
      let query = supabase
        .from('audit_logs')
        .select('*', { count: 'exact' })
        .order('created_at', { ascending: false });

      if (filter?.action && filter.action !== 'all') {
        query = query.eq('action', filter.action);
      }

      if (filter?.resourceType && filter.resourceType !== 'all') {
        query = query.eq('resource_type', filter.resourceType);
      }

      if (filter?.startDate) {
        query = query.gte('created_at', filter.startDate);
      }

      if (filter?.endDate) {
        query = query.lte('created_at', filter.endDate);
      }

      const limit = filter?.limit || 50;
      const offset = filter?.offset || 0;
      query = query.range(offset, offset + limit - 1);

      const { data, count, error } = await query;

      if (error) {
        return { logs: [], total: 0, error: error.message };
      }

      // Fetch actor profiles for human readable names
      const actorIds = Array.from(new Set((data || []).map((l) => l.actor_id).filter(Boolean))) as string[];
      let actorMap: Record<string, { fullName: string; email: string }> = {};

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

      return { logs, total: count ?? logs.length, error: null };
    } catch (err: any) {
      console.error('Failed to get audit logs:', err);
      return { logs: [], total: 0, error: err.message || 'Failed to query audit logs.' };
    }
  },

  /**
   * Explicitly record an administrative audit log event
   */
  async recordAuditLog(
    action: string,
    resourceType: string,
    resourceId: string,
    metadata?: Record<string, any>
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // 1. Try atomic database RPC
      const { data, error: rpcError } = await (supabase.rpc as any)('admin_record_audit_log', {
        p_action: action,
        p_resource_type: resourceType,
        p_resource_id: resourceId,
        p_metadata: metadata || {},
      });

      if (!rpcError) {
        return { success: true };
      }

      // 2. Direct insert fallback
      const user = (await supabase.auth.getUser()).data.user;
      const { error } = await supabase.from('audit_logs').insert({
        actor_id: user?.id || null,
        action,
        resource_type: resourceType,
        resource_id: resourceId,
        metadata: metadata || {},
      });

      if (error) throw error;
      return { success: true };
    } catch (err: any) {
      console.error('Record audit log failed:', err);
      return { success: false, error: err.message || 'Failed to write audit log.' };
    }
  },
};
