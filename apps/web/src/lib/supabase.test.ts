import { describe, it, expect, afterEach } from 'vitest';
import { isSupabaseConfigured, validateSupabaseConfig } from './supabase';

describe('Supabase Environment Configuration Validation', () => {
  const originalEnv = { ...import.meta.env };
  const env = import.meta.env as unknown as Record<string, string>;

  afterEach(() => {
    // Restore environment
    Object.assign(import.meta.env, originalEnv);
  });

  it('detects unconfigured state when placeholders are present', () => {
    env.VITE_SUPABASE_URL = 'https://YOUR_PROJECT_REF.supabase.co';
    env.VITE_SUPABASE_ANON_KEY = 'YOUR_SUPABASE_PUBLISHABLE_KEY';

    expect(isSupabaseConfigured()).toBe(false);
  });

  it('detects configured state when valid cloud credentials are provided', () => {
    env.VITE_SUPABASE_URL = 'https://abcdefghijklm.supabase.co';
    env.VITE_SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.anonkey123';

    expect(isSupabaseConfigured()).toBe(true);
  });

  it('fails with actionable message when VITE_SUPABASE_URL is missing', () => {
    env.VITE_SUPABASE_URL = '';
    env.VITE_SUPABASE_ANON_KEY = 'some-key';

    expect(() => validateSupabaseConfig()).toThrowError(/Missing required environment variable: VITE_SUPABASE_URL/i);
  });

  it('fails with actionable message when VITE_SUPABASE_URL is invalid format', () => {
    env.VITE_SUPABASE_URL = 'not-a-valid-url';
    env.VITE_SUPABASE_ANON_KEY = 'some-key';

    expect(() => validateSupabaseConfig()).toThrowError(/not a valid URL/i);
  });

  it('fails with actionable message when VITE_SUPABASE_ANON_KEY is missing', () => {
    env.VITE_SUPABASE_URL = 'https://myproject.supabase.co';
    env.VITE_SUPABASE_ANON_KEY = '';

    expect(() => validateSupabaseConfig()).toThrowError(/Missing required environment variable: VITE_SUPABASE_ANON_KEY/i);
  });

  it('fails with security alert when service_role key is used in frontend', () => {
    env.VITE_SUPABASE_URL = 'https://myproject.supabase.co';
    env.VITE_SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.service_role.secret';

    expect(() => validateSupabaseConfig()).toThrowError(/SECURITY VIOLATION.*service_role/i);
  });

  it('never prints credential values in error messages', () => {
    env.VITE_SUPABASE_URL = 'ftp://invalid-ftp-protocol.com';
    env.VITE_SUPABASE_ANON_KEY = '';

    try {
      validateSupabaseConfig();
      expect.fail('Should have thrown configuration error');
    } catch (err: unknown) {
      expect((err as Error).message).toContain('[KeepSpace Supabase Configuration Error]');
      expect((err as Error).message).not.toContain('ftp://invalid-ftp-protocol.com');
    }
  });

  it('succeeds and returns trimmed configuration when valid', () => {
    env.VITE_SUPABASE_URL = '  https://myproject.supabase.co  ';
    env.VITE_SUPABASE_ANON_KEY = '  valid-anon-key-123  ';

    const config = validateSupabaseConfig();
    expect(config.supabaseUrl).toBe('https://myproject.supabase.co');
    expect(config.supabaseAnonKey).toBe('valid-anon-key-123');
  });
});
