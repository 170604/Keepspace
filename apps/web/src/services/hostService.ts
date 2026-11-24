import { supabase } from '../lib/supabase';
import type {
  Database,
  IndividualHostOnboardingInput,
  BusinessHostOnboardingInput,
  UpdateHostProfileInput,
} from '@keepspace/shared';

export type HostProfileRow = Database['public']['Tables']['host_profiles']['Row'];
export type BusinessProfileRow = Database['public']['Tables']['business_profiles']['Row'];

export interface FullHostProfile {
  hostProfile: HostProfileRow;
  businessProfile?: BusinessProfileRow | null;
}

export const hostService = {
  /**
   * Fetch host profile for a user along with business details if commercial host
   */
  async getHostProfile(userId: string): Promise<FullHostProfile | null> {
    const { data: hostProfile, error: hostError } = await supabase
      .from('host_profiles')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (hostError) {
      console.error('Error fetching host profile:', hostError);
      throw new Error(hostError.message);
    }

    if (!hostProfile) {
      return null;
    }

    let businessProfile: BusinessProfileRow | null = null;
    if (hostProfile.host_type === 'commercial') {
      const { data: bizData, error: bizError } = await supabase
        .from('business_profiles')
        .select('*')
        .eq('host_profile_id', hostProfile.id)
        .maybeSingle();

      if (bizError) {
        console.error('Error fetching business profile:', bizError);
      } else {
        businessProfile = bizData;
      }
    }

    return {
      hostProfile,
      businessProfile,
    };
  },

  /**
   * Register as an individual host (P2P)
   */
  async registerIndividualHost(
    userId: string,
    input: IndividualHostOnboardingInput
  ): Promise<HostProfileRow> {
    // 1. Check if host profile already exists
    const existing = await this.getHostProfile(userId);
    if (existing) {
      return existing.hostProfile;
    }

    // 2. Update user profile phone & bio
    await supabase
      .from('profiles')
      .update({
        phone_number: input.phoneNumber,
        bio: input.bio,
      })
      .eq('id', userId);

    // 3. Insert host_profile with host_type = 'individual'
    const { data, error } = await supabase
      .from('host_profiles')
      .insert({
        user_id: userId,
        host_type: 'individual',
        kyc_status: 'pending',
      })
      .select()
      .single();

    if (error) {
      console.error('Failed to register individual host profile:', error);
      throw new Error(error.message);
    }

    return data;
  },

  /**
   * Register as a commercial host (Business Warehousing / Commercial Facility)
   */
  async registerBusinessHost(
    userId: string,
    input: BusinessHostOnboardingInput
  ): Promise<FullHostProfile> {
    // 1. Check if host profile already exists
    let hostProfile: HostProfileRow;
    const existing = await this.getHostProfile(userId);

    if (existing) {
      hostProfile = existing.hostProfile;
    } else {
      // Insert host_profile with host_type = 'commercial'
      const { data: newHost, error: hostError } = await supabase
        .from('host_profiles')
        .insert({
          user_id: userId,
          host_type: 'commercial',
          kyc_status: 'pending',
        })
        .select()
        .single();

      if (hostError) {
        console.error('Failed to create commercial host profile:', hostError);
        throw new Error(hostError.message);
      }
      hostProfile = newHost;
    }

    // 2. Insert or update business profile
    const { data: businessProfile, error: bizError } = await supabase
      .from('business_profiles')
      .upsert({
        host_profile_id: hostProfile.id,
        business_name: input.businessName,
        registration_number: input.registrationNumber,
        gstin: input.gstin || null,
        pan_number: input.panNumber,
        registered_address: input.registeredAddress,
        business_type: input.businessType,
        contact_person_name: input.contactPersonName,
        contact_person_phone: input.contactPersonPhone,
        contact_person_email: input.contactPersonEmail,
      })
      .select()
      .single();

    if (bizError) {
      console.error('Failed to create business profile:', bizError);
      throw new Error(bizError.message);
    }

    return {
      hostProfile,
      businessProfile,
    };
  },

  /**
   * Update host profile payout / bank flags
   */
  async updateHostProfile(
    hostProfileId: string,
    input: UpdateHostProfileInput
  ): Promise<HostProfileRow> {
    const { data, error } = await supabase
      .from('host_profiles')
      .update({
        bank_account_added: input.bankAccountAdded,
        payout_account_id: input.payoutAccountId,
      })
      .eq('id', hostProfileId)
      .select()
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return data;
  },
};
