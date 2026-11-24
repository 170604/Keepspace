import { supabase } from '../lib/supabase';
import type { Database, UserRoleType, UpdateProfileInput } from '@keepspace/shared';

export type ProfileRow = Database['public']['Tables']['profiles']['Row'];
export type HostProfileRow = Database['public']['Tables']['host_profiles']['Row'];

export const profileService = {
  /**
   * Fetch user profile from database
   */
  async getProfile(userId: string): Promise<{ profile: ProfileRow | null; error: string | null }> {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (error) {
      return { profile: null, error: error.message };
    }

    return { profile: data, error: null };
  },

  /**
   * Update authenticated user's profile details
   */
  async updateProfile(
    userId: string,
    data: UpdateProfileInput
  ): Promise<{ profile: ProfileRow | null; error: string | null }> {
    const { data: updated, error } = await supabase
      .from('profiles')
      .update({
        full_name: data.fullName,
        phone_number: data.phoneNumber || null,
        bio: data.bio || null,
        avatar_url: data.avatarUrl || null,
      })
      .eq('id', userId)
      .select()
      .single();

    if (error) {
      return { profile: null, error: error.message };
    }

    return { profile: updated, error: null };
  },

  /**
   * Fetch database-verified roles for a user
   * Never trusts frontend state or local tokens.
   */
  async getUserRoles(userId: string): Promise<{ roles: UserRoleType[]; error: string | null }> {
    const { data, error } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', userId);

    if (error) {
      return { roles: [], error: error.message };
    }

    const roles = (data || []).map((r) => r.role as UserRoleType);
    return { roles, error: null };
  },

  /**
   * Fetch host profile if the user is registered as a host
   */
  async getHostProfile(userId: string): Promise<{ hostProfile: HostProfileRow | null; error: string | null }> {
    const { data, error } = await supabase
      .from('host_profiles')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) {
      return { hostProfile: null, error: error.message };
    }

    return { hostProfile: data, error: null };
  },
};
