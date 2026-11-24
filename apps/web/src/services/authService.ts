import { supabase } from '../lib/supabase';
import type {
  LoginWithPasswordInput,
  LoginWithOtpInput,
  VerifyOtpInput,
  RegisterInput,
  ForgotPasswordInput,
  ResetPasswordInput,
} from '@keepspace/shared';
import type { Session, User, EmailOtpType } from '@supabase/supabase-js';

export interface AuthResponse<T = unknown> {
  data: T | null;
  error: string | null;
  code?: string;
  isEmailUnconfirmed?: boolean;
  alreadyRegistered?: boolean;
}

export const authService = {
  /**
   * Authenticate using Email and Password
   */
  async signInWithPassword(input: LoginWithPasswordInput): Promise<AuthResponse<{ session: Session; user: User }>> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password: input.password,
    });

    if (error) {
      const msg = error.message || '';
      const isUnconfirmed =
        msg.toLowerCase().includes('email not confirmed') ||
        error.code === 'email_not_confirmed' ||
        (Boolean((error as { status?: number }).status === 400) && msg.toLowerCase().includes('confirm'));

      return {
        data: null,
        error: isUnconfirmed
          ? 'Email not confirmed. Please check your inbox and click the confirmation link to activate your account.'
          : error.message,
        code: error.code,
        isEmailUnconfirmed: isUnconfirmed,
      };
    }

    if (!data.session || !data.user) {
      return { data: null, error: 'Authentication failed. No session created.' };
    }

    return { data: { session: data.session, user: data.user }, error: null };
  },

  /**
   * Register a new user with Email, Password, Name, and Role Intent.
   * Supabase Auth generates a signup confirmation link and dispatches it to the email.
   * The database trigger automatically provisions the profile and default customer role.
   */
  async signUp(input: RegisterInput): Promise<AuthResponse<{ user: User | null; session: Session | null; alreadyRegistered?: boolean }>> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const redirectTo = typeof window !== 'undefined' ? `${window.location.origin}/auth/callback` : undefined;
    const { data, error } = await supabase.auth.signUp({
      email: normalizedEmail,
      password: input.password,
      options: {
        emailRedirectTo: redirectTo,
        data: {
          full_name: input.fullName.trim(),
          phone: input.phoneNumber?.trim() || undefined,
          role_intent: input.roleIntent,
        },
      },
    });

    if (error) {
      const msg = error.message || '';
      const isDuplicate =
        msg.toLowerCase().includes('already registered') ||
        msg.toLowerCase().includes('already exists') ||
        msg.toLowerCase().includes('user already exists') ||
        error.code === 'user_already_exists';

      if (isDuplicate) {
        return {
          data: { user: null, session: null, alreadyRegistered: true },
          error: 'An account with this email address already exists. Please sign in or check your email confirmation link.',
          alreadyRegistered: true,
        };
      }
      return { data: null, error: error.message };
    }

    // Security check: Supabase returns a user with empty identities when an account already exists
    // to prevent email enumeration attacks under double_positive_match settings.
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      return {
        data: { user: data.user, session: null, alreadyRegistered: true },
        error: 'An account with this email address already exists. Please sign in or check your email confirmation link.',
        alreadyRegistered: true,
      };
    }

    return { data: { user: data.user, session: data.session, alreadyRegistered: false }, error: null };
  },

  /**
   * Verify a registration signup 6-digit Email OTP code (legacy / direct verification).
   * Supabase requires type: 'signup' for new account confirmation tokens.
   */
  async verifySignupOtp(input: VerifyOtpInput): Promise<AuthResponse<{ session: Session | null; user: User | null }>> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const normalizedToken = input.token.trim();
    const { data, error } = await supabase.auth.verifyOtp({
      email: normalizedEmail,
      token: normalizedToken,
      type: 'signup',
    });

    if (error) {
      const msg = error.message || '';
      const msgLower = msg.toLowerCase();
      if (msgLower.includes('expired') && msgLower.includes('invalid')) {
        return { data: null, error: 'Invalid or expired verification code. Please check your code or request a new one.', code: error.code };
      }
      if (msgLower.includes('expired')) {
        return { data: null, error: 'The verification code has expired. Please request a new code.', code: error.code };
      }
      if (msgLower.includes('invalid')) {
        return { data: null, error: 'Invalid verification code. Please check your email and try again.', code: error.code };
      }
      return { data: null, error: msg, code: error.code };
    }

    return { data: { session: data.session, user: data.user }, error: null };
  },

  /**
   * Resend registration confirmation email link.
   * Uses Supabase Auth resend with type: 'signup' and redirect URL to /auth/callback.
   */
  async resendConfirmationEmail(email: string): Promise<AuthResponse<boolean>> {
    const normalizedEmail = email.trim().toLowerCase();
    const redirectTo = typeof window !== 'undefined' ? `${window.location.origin}/auth/callback` : undefined;
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: normalizedEmail,
      options: redirectTo ? { emailRedirectTo: redirectTo } : undefined,
    });

    if (error) {
      const msg = error.message || '';
      if (
        msg.toLowerCase().includes('rate') ||
        msg.toLowerCase().includes('wait') ||
        msg.toLowerCase().includes('security purposes') ||
        error.code === 'over_email_send_rate_limit'
      ) {
        return {
          data: null,
          error: 'Please wait before requesting another email. Confirmation email rate limit reached.',
        };
      }
      if (msg.toLowerCase().includes('already confirmed') || error.code === 'email_already_confirmed') {
        return {
          data: null,
          error: 'This email is already verified. Please sign in using your password.',
          code: error.code,
          alreadyRegistered: true,
        };
      }
      return { data: null, error: msg };
    }

    return { data: true, error: null };
  },

  /**
   * Resend signup verification (alias for resendConfirmationEmail)
   */
  async resendSignupOtp(email: string): Promise<AuthResponse<boolean>> {
    return this.resendConfirmationEmail(email);
  },

  /**
   * General OTP verification helper. Defaults to 'signup' type for registration flows.
   */
  async verifyOtp(
    input: VerifyOtpInput,
    type: EmailOtpType = 'signup'
  ): Promise<AuthResponse<{ session: Session | null; user: User | null }>> {
    if (type === 'signup') {
      return this.verifySignupOtp(input);
    }

    const { data, error } = await supabase.auth.verifyOtp({
      email: input.email.trim().toLowerCase(),
      token: input.token.trim(),
      type,
    });

    if (error) {
      return { data: null, error: error.message };
    }

    return { data: { session: data.session, user: data.user }, error: null };
  },

  /**
   * Send a passwordless 6-digit OTP code to email (legacy / programmatic)
   */
  async signInWithOtp(input: LoginWithOtpInput): Promise<AuthResponse<boolean>> {
    const { error } = await supabase.auth.signInWithOtp({
      email: input.email.trim().toLowerCase(),
      options: {
        shouldCreateUser: false,
      },
    });

    if (error) {
      return { data: null, error: error.message };
    }

    return { data: true, error: null };
  },

  /**
   * Send password reset recovery email
   */
  async requestPasswordReset(input: ForgotPasswordInput): Promise<AuthResponse<boolean>> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const redirectTo = typeof window !== 'undefined' ? `${window.location.origin}/reset-password` : undefined;
    const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
      redirectTo,
    });

    if (error) {
      return { data: null, error: error.message };
    }

    return { data: true, error: null };
  },

  /**
   * Set new password for the currently authenticated session
   */
  async updatePassword(input: ResetPasswordInput): Promise<AuthResponse<boolean>> {
    const { error } = await supabase.auth.updateUser({
      password: input.password,
    });

    if (error) {
      return { data: null, error: error.message };
    }

    return { data: true, error: null };
  },

  /**
   * Sign out current user session
   */
  async signOut(): Promise<AuthResponse<boolean>> {
    const { error } = await supabase.auth.signOut();
    if (error) {
      return { data: null, error: error.message };
    }
    return { data: true, error: null };
  },

  /**
   * Get active session
   */
  async getSession(): Promise<Session | null> {
    const { data } = await supabase.auth.getSession();
    return data.session;
  },

  /**
   * Get current authenticated user
   */
  async getCurrentUser(): Promise<User | null> {
    const { data } = await supabase.auth.getUser();
    return data.user;
  },
};
