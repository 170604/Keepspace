import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { isSupabaseConfigured, validateSupabaseConfig } from './supabase';

describe('Supabase Environment Configuration Validation', () => {
  const originalEnv = { ...import.meta.env };

  afterEach(() => {
    // Restore environment
    Object.assign(import.meta.env, originalEnv);
  });

  it('detects unconfigured state when placeholders are present', () => {
    (import.meta.env as any).VITE_SUPABASE_URL = 'https://YOUR_PROJECT_REF.supabase.co';
    (import.meta.env as any).VITE_SUPABASE_ANON_KEY = 'YOUR_SUPABASE_PUBLISHABLE_KEY';

    expect(isSupabaseConfigured()).toBe(false);
  });

  it('detects configured state when valid cloud credentials are provided', () => {
    (import.meta.env as any).VITE_SUPABASE_URL = 'https://abcdefghijklm.supabase.co';
    (import.meta.env as any).VITE_SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.anonkey123';

    expect(isSupabaseConfigured()).toBe(true);
  });

  it('fails with actionable message when VITE_SUPABASE_URL is missing', () => {
    (import.meta.env as any).VITE_SUPABASE_URL = '';
    (import.meta.env as any).VITE_SUPABASE_ANON_KEY = 'some-key';

    expect(() => validateSupabaseConfig()).toThrowError(/Missing required environment variable: VITE_SUPABASE_URL/i);
  });

  it('fails with actionable message when VITE_SUPABASE_URL is invalid format', () => {
    (import.meta.env as any).VITE_SUPABASE_URL = 'not-a-valid-url';
    (import.meta.env as any).VITE_SUPABASE_ANON_KEY = 'some-key';

    expect(() => validateSupabaseConfig()).toThrowError(/not a valid URL/i);
  });

  it('fails with actionable message when VITE_SUPABASE_ANON_KEY is missing', () => {
    (import.meta.env as any).VITE_SUPABASE_URL = 'https://myproject.supabase.co';
    (import.meta.env as any).VITE_SUPABASE_ANON_KEY = '';

    expect(() => validateSupabaseConfig()).toThrowError(/Missing required environment variable: VITE_SUPABASE_ANON_KEY/i);
  });

  it('fails with security alert when service_role key is used in frontend', () => {
    (import.meta.env as any).VITE_SUPABASE_URL = 'https://myproject.supabase.co';
    (import.meta.env as any).VITE_SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.service_role.secret';

    expect(() => validateSupabaseConfig()).toThrowError(/SECURITY VIOLATION.*service_role/i);
  });

  it('never prints credential values in error messages', () => {
    (import.meta.env as any).VITE_SUPABASE_URL = 'ftp://invalid-ftp-protocol.com';
    (import.meta.env as any).VITE_SUPABASE_ANON_KEY = '';

    try {
      validateSupabaseConfig();
      expect.fail('Should have thrown configuration error');
    } catch (err: any) {
      expect(err.message).toContain('[KeepSpace Supabase Configuration Error]');
      expect(err.message).not.toContain('ftp://invalid-ftp-protocol.com');
    }
  });

  it('succeeds and returns trimmed configuration when valid', () => {
    (import.meta.env as any).VITE_SUPABASE_URL = '  https://myproject.supabase.co  ';
    (import.meta.env as any).VITE_SUPABASE_ANON_KEY = '  valid-anon-key-123  ';

    const config = validateSupabaseConfig();
    expect(config.supabaseUrl).toBe('https://myproject.supabase.co');
    expect(config.supabaseAnonKey).toBe('valid-anon-key-123');
  });
});
