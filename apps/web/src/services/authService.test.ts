import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { User, Session, AuthError } from '@supabase/supabase-js';

// Mock the Supabase client
vi.mock('../lib/supabase', () => {
  return {
    supabase: {
      auth: {
        signInWithPassword: vi.fn(),
        signUp: vi.fn(),
        verifyOtp: vi.fn(),
        resend: vi.fn(),
        resetPasswordForEmail: vi.fn(),
        updateUser: vi.fn(),
        signOut: vi.fn(),
        getSession: vi.fn(),
        getUser: vi.fn(),
      },
    },
    isSupabaseConfigured: () => true,
    validateSupabaseConfig: () => ({
      supabaseUrl: 'https://test.supabase.co',
      supabaseAnonKey: 'test-anon-key',
    }),
  };
});

import { authService } from './authService';
import { supabase } from '../lib/supabase';

describe('Web authService — Complete Authentication Lifecycle', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // 1. New user signup
  it('1. New user signup normalizes email and passes user metadata', async () => {
    vi.mocked(supabase.auth.signUp).mockResolvedValueOnce({
      data: {
        user: { id: 'user-1', email: 'test@keepspace.in', identities: [{ id: 'user-1' }] } as unknown as User,
        session: null,
      },
      error: null,
    });

    const result = await authService.signUp({
      fullName: 'Aarav Patel',
      email: '  Aarav@KeepSpace.in ',
      password: 'Password123!',
      confirmPassword: 'Password123!',
      roleIntent: 'customer',
      phoneNumber: '9876543210',
    });

    expect(result.error).toBeNull();
    expect(result.data?.alreadyRegistered).toBe(false);
    expect(supabase.auth.signUp).toHaveBeenCalledWith({
      email: 'aarav@keepspace.in',
      password: 'Password123!',
      options: expect.objectContaining({
        data: {
          full_name: 'Aarav Patel',
          phone: '9876543210',
          role_intent: 'customer',
        },
      }),
    });
  });

  // 2. Signup OTP dispatch
  it('2. Signup OTP dispatch handles unconfirmed session after signup', async () => {
    vi.mocked(supabase.auth.signUp).mockResolvedValueOnce({
      data: {
        user: { id: 'u1', email: 'user@keepspace.in', email_confirmed_at: null, identities: [{ id: 'u1' }] } as unknown as User,
        session: null,
      },
      error: null,
    });

    const result = await authService.signUp({
      fullName: 'User One',
      email: 'user@keepspace.in',
      password: 'Password123!',
      confirmPassword: 'Password123!',
      roleIntent: 'customer',
    });

    expect(result.error).toBeNull();
    expect(result.data?.user?.email_confirmed_at).toBeNull();
    expect(result.data?.session).toBeNull();
  });

  // 3. OTP verification success
  it('3. OTP verification success with type signup establishes session', async () => {
    vi.mocked(supabase.auth.verifyOtp).mockResolvedValueOnce({
      data: {
        session: { access_token: 'jwt-token-123' } as unknown as Session,
        user: { id: 'u1', email: 'user@keepspace.in', email_confirmed_at: '2026-11-19T00:00:00Z' } as unknown as User,
      },
      error: null,
    });

    const result = await authService.verifySignupOtp({
      email: '  USER@keepspace.in ',
      token: ' 123456 ',
    });

    expect(result.error).toBeNull();
    expect(result.data?.session?.access_token).toBe('jwt-token-123');
    expect(supabase.auth.verifyOtp).toHaveBeenCalledWith({
      email: 'user@keepspace.in',
      token: '123456',
      type: 'signup',
    });
  });

  // 4. OTP verification failure
  it('4. OTP verification failure returns clear actionable error', async () => {
    vi.mocked(supabase.auth.verifyOtp).mockResolvedValueOnce({
      data: { session: null, user: null },
      error: { message: 'Token has expired or is invalid', code: 'otp_expired' } as unknown as AuthError,
    });

    const result = await authService.verifySignupOtp({
      email: 'user@keepspace.in',
      token: '000000',
    });

    expect(result.data).toBeNull();
    expect(result.error).toContain('Invalid or expired verification code');
  });

  // 5. OTP resend
  it('5. OTP resend dispatches confirmation email with type signup', async () => {
    vi.mocked(supabase.auth.resend).mockResolvedValueOnce({
      data: { user: null, session: null },
      error: null,
    });

    const result = await authService.resendSignupOtp('user@keepspace.in');
    expect(result.error).toBeNull();
    expect(result.data).toBe(true);
    expect(supabase.auth.resend).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'signup',
        email: 'user@keepspace.in',
      })
    );
  });

  // 6. Existing unverified account
  it('6. Existing unverified account resend returns success allowing OTP verification', async () => {
    vi.mocked(supabase.auth.resend).mockResolvedValueOnce({
      data: { user: null, session: null },
      error: null,
    });

    const result = await authService.resendConfirmationEmail('unverified@keepspace.in');
    expect(result.error).toBeNull();
    expect(result.data).toBe(true);
  });

  // 7. Existing verified account
  it('7. Existing verified account resend detects email_already_confirmed', async () => {
    vi.mocked(supabase.auth.resend).mockResolvedValueOnce({
      data: { user: null, session: null },
      error: { message: 'Email is already confirmed', code: 'email_already_confirmed' } as unknown as AuthError,
    });

    const result = await authService.resendConfirmationEmail('verified@keepspace.in');
    expect(result.alreadyRegistered).toBe(true);
    expect(result.error).toContain('already verified');
  });

  // 8. Duplicate signup
  it('8. Duplicate signup detects empty identities and flags alreadyRegistered', async () => {
    vi.mocked(supabase.auth.signUp).mockResolvedValueOnce({
      data: {
        user: { id: 'u1', email: 'existing@keepspace.in', identities: [] } as unknown as User,
        session: null,
      },
      error: null,
    });

    const result = await authService.signUp({
      fullName: 'Existing User',
      email: 'existing@keepspace.in',
      password: 'Password123!',
      confirmPassword: 'Password123!',
      roleIntent: 'customer',
    });

    expect(result.alreadyRegistered).toBe(true);
    expect(result.error).toContain('already exists');
  });

  // 9. Successful email/password login
  it('9. Successful email/password login returns session and user', async () => {
    vi.mocked(supabase.auth.signInWithPassword).mockResolvedValueOnce({
      data: {
        session: { access_token: 'valid-jwt' } as unknown as Session,
        user: { id: 'u1', email: 'user@keepspace.in' } as unknown as User,
      },
      error: null,
    });

    const result = await authService.signInWithPassword({
      email: '  USER@keepspace.in ',
      password: 'Password123!',
    });

    expect(result.error).toBeNull();
    expect(result.data?.session.access_token).toBe('valid-jwt');
    expect(supabase.auth.signInWithPassword).toHaveBeenCalledWith({
      email: 'user@keepspace.in',
      password: 'Password123!',
    });
  });

  // 10. Incorrect password
  it('10. Incorrect password returns error without unconfirmed flag', async () => {
    vi.mocked(supabase.auth.signInWithPassword).mockResolvedValueOnce({
      data: { session: null, user: null },
      error: { message: 'Invalid login credentials', code: 'invalid_credentials' } as unknown as AuthError,
    });

    const result = await authService.signInWithPassword({
      email: 'user@keepspace.in',
      password: 'WrongPassword!',
    });

    expect(result.error).toBe('Invalid login credentials');
    expect(result.isEmailUnconfirmed).toBe(false);
  });

  // 10b. Unconfirmed email on login
  it('10b. Unconfirmed email on login sets isEmailUnconfirmed', async () => {
    vi.mocked(supabase.auth.signInWithPassword).mockResolvedValueOnce({
      data: { session: null, user: null },
      error: { message: 'Email not confirmed', code: 'email_not_confirmed' } as unknown as AuthError,
    });

    const result = await authService.signInWithPassword({
      email: 'unconfirmed@keepspace.in',
      password: 'Password123!',
    });

    expect(result.isEmailUnconfirmed).toBe(true);
    expect(result.error).toContain('Email not confirmed');
  });

  // 11. Forgot password
  it('11. Forgot password dispatches reset email', async () => {
    vi.mocked(supabase.auth.resetPasswordForEmail).mockResolvedValueOnce({
      data: {} as unknown as { user: null },
      error: null,
    });

    const result = await authService.requestPasswordReset({
      email: '  user@keepspace.in ',
    });

    expect(result.error).toBeNull();
    expect(result.data).toBe(true);
    expect(supabase.auth.resetPasswordForEmail).toHaveBeenCalledWith(
      'user@keepspace.in',
      expect.anything()
    );
  });

  // 12. Password recovery (update password)
  it('12. Password recovery updates password via auth.updateUser', async () => {
    vi.mocked(supabase.auth.updateUser).mockResolvedValueOnce({
      data: { user: { id: 'u1' } } as unknown as { user: User },
      error: null,
    });

    const result = await authService.updatePassword({
      password: 'NewStrongPassword1!',
      confirmPassword: 'NewStrongPassword1!',
    });

    expect(result.error).toBeNull();
    expect(result.data).toBe(true);
    expect(supabase.auth.updateUser).toHaveBeenCalledWith({
      password: 'NewStrongPassword1!',
    });
  });

  // 17 & 18. Logout
  it('17 & 18. Sign out revokes session', async () => {
    vi.mocked(supabase.auth.signOut).mockResolvedValueOnce({
      error: null,
    });

    const result = await authService.signOut();
    expect(result.error).toBeNull();
    expect(result.data).toBe(true);
    expect(supabase.auth.signOut).toHaveBeenCalled();
  });
});
