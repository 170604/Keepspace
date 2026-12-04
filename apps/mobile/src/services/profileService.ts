import { supabase } from '../lib/supabase';
import type { Database, UserRoleType } from '@keepspace/shared';

export type ProfileRow = Database['public']['Tables']['profiles']['Row'];
export type HostProfileRow = Database['public']['Tables']['host_profiles']['Row'];

export const profileService = {
  async getProfile(userId: string): Promise<{ profile: ProfileRow | null; error: string | null }> {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (error) {
        return { profile: null, error: error.message };
      }
      return { profile: data, error: null };
    } catch (err: unknown) {
      return { profile: null, error: err instanceof Error ? err.message : 'Error fetching profile' };
    }
  },

  async getUserRoles(userId: string): Promise<{ roles: UserRoleType[]; error: string | null }> {
    try {
      const { data, error } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId);

      if (error) {
        return { roles: [], error: error.message };
      }
      const roles = (data || []).map((r) => r.role as UserRoleType);
      return { roles, error: null };
    } catch {
      return { roles: [], error: 'Failed to fetch roles' };
    }
  },

  async getHostProfile(userId: string): Promise<{ hostProfile: HostProfileRow | null; error: string | null }> {
    try {
      const { data, error } = await supabase
        .from('host_profiles')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();

      if (error) {
        return { hostProfile: null, error: error.message };
      }
      return { hostProfile: data, error: null };
    } catch {
      return { hostProfile: null, error: 'Failed to fetch host profile' };
    }
  },

  async submitHostKYC(
    userId: string,
    _idType: string,
    _idNumber: string
  ): Promise<{ success: boolean; error: string | null }> {
    try {
      const { error } = await supabase
        .from('host_profiles')
        .upsert({
          user_id: userId,
          host_type: 'individual',
          kyc_status: 'pending',
        });

      if (error) {
        return { success: false, error: error.message };
      }
      return { success: true, error: null };
    } catch (err: unknown) {
      return { success: false, error: err instanceof Error ? err.message : 'KYC submission failed' };
    }
  },
};
