import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import type { Database } from '@keepspace/shared';

/**
 * Custom storage adapter for Supabase Auth on React Native/Expo.
 * Persists session tokens in Android Keystore / EncryptedSharedPreferences via expo-secure-store.
 * Strictly prevents unencrypted token leakage into ordinary AsyncStorage.
 */
const ExpoSecureStoreAdapter = {
  getItem: async (key: string): Promise<string | null> => {
    try {
      return await SecureStore.getItemAsync(key);
    } catch {
      return null;
    }
  },
  setItem: async (key: string, value: string): Promise<void> => {
    try {
      await SecureStore.setItemAsync(key, value);
    } catch {
      // Ignore write errors if storage is unavailable
    }
  },
  removeItem: async (key: string): Promise<void> => {
    try {
      await SecureStore.deleteItemAsync(key);
    } catch {
      // Ignore removal errors
    }
  },
};

export interface MobileSupabaseConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
}

export function validateMobileSupabaseConfig(): MobileSupabaseConfig {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

  const errors: string[] = [];

  if (!url || typeof url !== 'string' || url.trim() === '') {
    errors.push(
      'Missing EXPO_PUBLIC_SUPABASE_URL in apps/mobile/.env.local (expected https://<project-ref>.supabase.co).'
    );
  } else {
    try {
      const parsed = new URL(url.trim());
      if (!['http:', 'https:'].includes(parsed.protocol)) {
        errors.push(`Invalid EXPO_PUBLIC_SUPABASE_URL protocol: "${parsed.protocol}".`);
      }
    } catch {
      errors.push('Invalid EXPO_PUBLIC_SUPABASE_URL: must be a valid HTTP/HTTPS URL.');
    }
  }

  if (!anonKey || typeof anonKey !== 'string' || anonKey.trim() === '') {
    errors.push('Missing EXPO_PUBLIC_SUPABASE_ANON_KEY in apps/mobile/.env.local.');
  } else if (anonKey.includes('service_role')) {
    errors.push(
      'CRITICAL SECURITY ERROR: EXPO_PUBLIC_SUPABASE_ANON_KEY appears to contain a service_role secret! Never include backend secrets in the mobile app bundle.'
    );
  }

  if (errors.length > 0 || !url || !anonKey) {
    const errorMsg =
      '[KeepSpace Mobile Supabase Configuration Error]\n' + errors.join('\n');
    throw new Error(errorMsg);
  }

  return {
    supabaseUrl: url.trim(),
    supabaseAnonKey: anonKey.trim(),
  };
}

const { supabaseUrl, supabaseAnonKey } = validateMobileSupabaseConfig();

export const supabase: SupabaseClient<Database> = createClient<Database>(
  supabaseUrl,
  supabaseAnonKey,
  {
    auth: {
      storage: ExpoSecureStoreAdapter,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  }
);
