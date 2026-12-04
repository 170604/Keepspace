import { supabase } from '../../../lib/supabase';
import type { UserRoleType, KycStatus, HostType } from '@keepspace/shared';
import type { AdminUserItem, AdminUserDetail } from '../types';

export const adminUserService = {
  /**
   * Search and filter users
   */
  async getUsers(filter: {
    search?: string;
    role?: string;
    limit?: number;
    offset?: number;
  }): Promise<{ users: AdminUserItem[]; total: number; error: string | null }> {
    try {
      let query = supabase
        .from('profiles')
        .select(
          `
          id,
          full_name,
          email,
          phone_number,
          avatar_url,
          is_verified,
          created_at,
          user_roles (
            role
          ),
          host_profiles (
            id,
            host_type,
            kyc_status
          )
        `,
          { count: 'exact' }
        )
        .order('created_at', { ascending: false });

      if (filter.search && filter.search.trim()) {
        const q = filter.search.trim();
        query = query.or(`full_name.ilike.%${q}%,email.ilike.%${q}%,phone_number.ilike.%${q}%`);
      }

      const limit = filter.limit || 50;
      const offset = filter.offset || 0;
      query = query.range(offset, offset + limit - 1);

      const { data, count, error } = await query;

      if (error) {
        return { users: [], total: 0, error: error.message };
      }

      // Fetch listing counts for users with host profiles
      const hostUserIds = (data || [])
        .map((u: any) => (Array.isArray(u.host_profiles) ? u.host_profiles[0]?.id : u.host_profiles?.id))
        .filter(Boolean);

      const listingCounts: Record<string, number> = {};
      if (hostUserIds.length > 0) {
        const { data: listings } = await supabase
          .from('listings')
          .select('host_id')
          .in('host_id', hostUserIds);

        if (listings) {
          listings.forEach((l) => {
            listingCounts[l.host_id] = (listingCounts[l.host_id] || 0) + 1;
          });
        }
      }

      let users: AdminUserItem[] = (data || []).map((row: any) => {
        const roles = Array.isArray(row.user_roles) ? row.user_roles.map((r: any) => r.role as UserRoleType) : [];
        const hostProfile = Array.isArray(row.host_profiles) ? row.host_profiles[0] : row.host_profiles;
        const hostId = hostProfile?.id;

        return {
          id: row.id,
          fullName: row.full_name || 'Member',
          email: row.email || '',
          phone: row.phone_number || null,
          avatarUrl: row.avatar_url || null,
          isVerified: Boolean(row.is_verified),
          roles,
          isHost: Boolean(hostProfile),
          hostType: hostProfile?.host_type as HostType,
          hostKycStatus: hostProfile?.kyc_status as KycStatus,
          listingCount: hostId ? listingCounts[hostId] || 0 : 0,
          createdAt: row.created_at,
        };
      });

      if (filter.role && filter.role !== 'all') {
        users = users.filter((u) => u.roles.includes(filter.role as UserRoleType));
      }

      return { users, total: count ?? users.length, error: null };
    } catch (err: any) {
      console.error('Failed to get users:', err);
      return { users: [], total: 0, error: err.message || 'Failed to query users.' };
    }
  },

  /**
   * Fetch complete user details
   */
  async getUserDetail(userId: string): Promise<{ user: AdminUserDetail | null; error: string | null }> {
    try {
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (profileError || !profile) {
        return { user: null, error: profileError?.message || 'User profile not found.' };
      }

      const [rolesRes, hostRes] = await Promise.all([
        supabase.from('user_roles').select('role').eq('user_id', userId),
        supabase.from('host_profiles').select('*').eq('user_id', userId).maybeSingle(),
      ]);

      const roles = (rolesRes.data || []).map((r) => r.role as UserRoleType);
      const hostProfile = hostRes.data;

      let listings: Array<{ id: string; title: string; status: any; city: string; createdAt: string }> = [];
      if (hostProfile) {
        const { data: lData } = await supabase
          .from('listings')
          .select('id, title, status, city, created_at')
          .eq('host_id', hostProfile.id)
          .order('created_at', { ascending: false });

        if (lData) {
          listings = lData.map((l) => ({
            id: l.id,
            title: l.title,
            status: l.status,
            city: l.city,
            createdAt: l.created_at,
          }));
        }
      }

      const detail: AdminUserDetail = {
        id: profile.id,
        fullName: profile.full_name,
        email: profile.email,
        phone: profile.phone_number || null,
        bio: profile.bio || null,
        avatarUrl: profile.avatar_url || null,
        isVerified: Boolean(profile.is_verified),
        roles,
        hostProfile: hostProfile
          ? {
              id: hostProfile.id,
              hostType: hostProfile.host_type as HostType,
              kycStatus: hostProfile.kyc_status as KycStatus,
              verifiedAt: hostProfile.verified_at,
              ratingAverage: Number(hostProfile.rating_average || 0),
              totalReviews: Number(hostProfile.total_reviews || 0),
            }
          : null,
        listings,
        createdAt: profile.created_at,
      };

      return { user: detail, error: null };
    } catch (err: any) {
      console.error('Failed to get user detail:', err);
      return { user: null, error: err.message || 'Failed to fetch user details.' };
    }
  },

  /**
   * Grant or revoke user role with administrative audit log
   */
  async updateUserRole(
    userId: string,
    role: UserRoleType,
    action: 'grant' | 'revoke'
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const adminUser = (await supabase.auth.getUser()).data.user;
      if (!adminUser) return { success: false, error: 'Authentication required.' };

      if (action === 'grant') {
        const { error } = await supabase
          .from('user_roles')
          .insert({ user_id: userId, role });

        if (error) throw error;
      } else {
        // Prevent revoking your own admin role to prevent lockout
        if (role === 'admin' && userId === adminUser.id) {
          return { success: false, error: 'Administrators cannot revoke their own admin privileges.' };
        }

        const { error } = await supabase
          .from('user_roles')
          .delete()
          .eq('user_id', userId)
          .eq('role', role);

        if (error) throw error;
      }

      // Record audit log
      await supabase.from('audit_logs').insert({
        actor_id: adminUser.id,
        action: `user_role_${action}ed`,
        resource_type: 'user',
        resource_id: userId,
        metadata: { role, target_user_id: userId },
      });

      return { success: true };
    } catch (err: any) {
      console.error('Update user role failed:', err);
      return { success: false, error: err.message || 'Failed to update user role.' };
    }
  },
};
