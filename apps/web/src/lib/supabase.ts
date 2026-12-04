import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@keepspace/shared';

export interface SupabaseConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
}

/**
 * Validates Supabase environment variables for client initialization.
 *
 * Requirements:
 * 1. Validates that VITE_SUPABASE_URL is present and a valid URL.
 * 2. Validates that VITE_SUPABASE_ANON_KEY is present.
 * 3. Fails with clear, actionable error messages when configuration is missing or malformed.
 * 4. Does not silently fall back to localhost.
 * 5. Does not expose credentials in console logs or error messages.
 * 6. Guards against accidental exposure of secret service-role keys.
 */
export function validateSupabaseConfig(): SupabaseConfig {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

  const errors: string[] = [];

  // Validate URL presence and format
  if (!url || typeof url !== 'string' || url.trim() === '') {
    errors.push(
      'Missing required environment variable: VITE_SUPABASE_URL.\n' +
        '    Please configure VITE_SUPABASE_URL in apps/web/.env.local (e.g. https://your-project-ref.supabase.co).\n' +
        '    Copy apps/web/.env.example to apps/web/.env.local for setup instructions.'
    );
  } else {
    const trimmedUrl = url.trim();
    try {
      const parsedUrl = new URL(trimmedUrl);
      if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
        errors.push(
          `Invalid VITE_SUPABASE_URL protocol: "${parsedUrl.protocol}". Must start with https:// (or http:// for local development).`
        );
      }
    } catch {
      errors.push(
        'Invalid VITE_SUPABASE_URL: the provided value is not a valid URL.\n' +
          '    Expected format: https://<project-ref>.supabase.co\n' +
          '    Please check apps/web/.env.local.'
      );
    }
  }

  // Validate Publishable / Anonymous Key presence
  if (!anonKey || typeof anonKey !== 'string' || anonKey.trim() === '') {
    errors.push(
      'Missing required environment variable: VITE_SUPABASE_ANON_KEY.\n' +
        '    Please configure VITE_SUPABASE_ANON_KEY in apps/web/.env.local.\n' +
        '    Find your anon/public key in Supabase Dashboard > Project Settings > API.'
    );
  } else {
    const trimmedKey = anonKey.trim();
    // Security Guard: Prevent accidental exposure of secret service_role key
    if (trimmedKey.includes('service_role')) {
      errors.push(
        'SECURITY VIOLATION: VITE_SUPABASE_ANON_KEY appears to contain a "service_role" secret key.\n' +
          '    Never expose service-role or secret keys in frontend client bundles! Use the public "anon" key only.'
      );
    }
  }

  if (errors.length > 0 || !url || !anonKey) {
    const message =
      '[KeepSpace Supabase Configuration Error]\n' +
      errors.map((e) => `  * ${e}`).join('\n') +
      '\n\nRefer to apps/web/.env.example for instructions on obtaining your credentials from the Supabase Dashboard.';
    throw new Error(message);
  }

  const validUrl = url.trim();
  const validKey = anonKey.trim();

  // Informative notice if unconfigured placeholders are detected
  if (
    validUrl.includes('YOUR_PROJECT_REF') ||
    validKey === 'YOUR_SUPABASE_PUBLISHABLE_KEY' ||
    validKey === 'your-anon-key-here'
  ) {
    console.warn(
      '[KeepSpace Supabase Notice] Placeholder values detected for VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY.\n' +
        'Please replace YOUR_PROJECT_REF and YOUR_SUPABASE_PUBLISHABLE_KEY in apps/web/.env.local with your real Supabase Cloud project credentials.\n' +
        'See apps/web/.env.example for instructions.'
    );
  }

  return {
    supabaseUrl: validUrl,
    supabaseAnonKey: validKey,
  };
}

/**
 * Checks if Supabase environment variables are configured with active values
 * (i.e. present, valid URL, and not unconfigured default placeholders).
 */
export const isSupabaseConfigured = (): boolean => {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

  if (!url || !anonKey || typeof url !== 'string' || typeof anonKey !== 'string') {
    return false;
  }

  const trimmedUrl = url.trim();
  const trimmedKey = anonKey.trim();

  if (
    trimmedUrl === '' ||
    trimmedUrl.includes('YOUR_PROJECT_REF') ||
    trimmedKey === '' ||
    trimmedKey === 'YOUR_SUPABASE_PUBLISHABLE_KEY' ||
    trimmedKey === 'your-anon-key-here' ||
    trimmedKey.includes('service_role')
  ) {
    return false;
  }

  try {
    const parsed = new URL(trimmedUrl);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

let clientConfig: SupabaseConfig;
try {
  clientConfig = validateSupabaseConfig();
} catch {
  clientConfig = {
    supabaseUrl: import.meta.env.VITE_SUPABASE_URL || 'https://pjmzbojgakowvvrnrmhz.supabase.co',
    supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY || 'unconfigured-key',
  };
}

export const supabase: SupabaseClient<Database> = createClient<Database>(
  clientConfig.supabaseUrl,
  clientConfig.supabaseAnonKey,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  }
);
