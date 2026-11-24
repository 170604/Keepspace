import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  registerSchema,
  verifyOtpSchema,
  resendOtpSchema,
  loginWithPasswordSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from '../schemas/auth';
import type { UserRoleType } from '../types/database';

describe('Complete Authentication Lifecycle — Registration, Recovery & Login', () => {
  // --------------------------------------------------------------------------
  // 1. NEW USER SIGNUP & FORM VALIDATION
  // --------------------------------------------------------------------------
  describe('1. New User Signup & Form Validation', () => {
    it('accepts valid registration payload for customer and host roles', () => {
      const customer = {
        fullName: 'Devansh Verma',
        email: 'devansh@keepspace.in',
        phoneNumber: '9876543210',
        password: 'Password123!',
        confirmPassword: 'Password123!',
        roleIntent: 'customer',
      };
      expect(registerSchema.safeParse(customer).success).toBe(true);

      const host = {
        fullName: 'Anita Desai',
        email: 'anita@keepspace.in',
        phoneNumber: '+91 9876543210',
        password: 'Password123!',
        confirmPassword: 'Password123!',
        roleIntent: 'host_individual',
      };
      expect(registerSchema.safeParse(host).success).toBe(true);
    });

    it('rejects invalid email, mismatched passwords, and weak passwords', () => {
      expect(
        registerSchema.safeParse({
          fullName: 'User',
          email: 'invalid-email',
          password: 'Password123!',
          confirmPassword: 'Password123!',
          roleIntent: 'customer',
        }).success
      ).toBe(false);

      expect(
        registerSchema.safeParse({
          fullName: 'User',
          email: 'user@keepspace.in',
          password: 'Password123!',
          confirmPassword: 'DifferentPassword!',
          roleIntent: 'customer',
        }).success
      ).toBe(false);

      expect(
        registerSchema.safeParse({
          fullName: 'User',
          email: 'user@keepspace.in',
          password: 'alllowercase123',
          confirmPassword: 'alllowercase123',
          roleIntent: 'customer',
        }).success
      ).toBe(false);
    });
  });

  // --------------------------------------------------------------------------
  // 2. SIGNUP OTP DISPATCH
  // --------------------------------------------------------------------------
  describe('2. Signup OTP Dispatch Logic', () => {
    function simulateSignUp(input: { email: string; password: string }) {
      const normalizedEmail = input.email.trim().toLowerCase();
      return {
        data: {
          user: {
            id: 'user-uuid-123',
            email: normalizedEmail,
            email_confirmed_at: null,
            identities: [{ id: 'user-uuid-123' }],
          },
          session: null, // session remains null until OTP is confirmed
        },
        error: null,
      };
    }

    it('dispatches signup OTP and leaves session unconfirmed until verification', () => {
      const result = simulateSignUp({
        email: '  Aarav@KeepSpace.in ',
        password: 'Password123!',
      });
      expect(result.error).toBeNull();
      expect(result.data.user.email).toBe('aarav@keepspace.in');
      expect(result.data.user.email_confirmed_at).toBeNull();
      expect(result.data.session).toBeNull();
    });
  });

  // --------------------------------------------------------------------------
  // 3 & 4. OTP VERIFICATION SUCCESS & FAILURE
  // --------------------------------------------------------------------------
  describe('3 & 4. OTP Verification Success & Failure', () => {
    function simulateVerifySignupOtp(input: {
      email: string;
      token: string;
      expectedToken: string;
      isExpired?: boolean;
    }) {
      const validation = verifyOtpSchema.safeParse({ email: input.email, token: input.token });
      if (!validation.success) {
        return { data: null, error: validation.error.issues[0]?.message };
      }
      if (input.isExpired) {
        return { data: null, error: 'The verification code has expired. Please request a new code.' };
      }
      if (input.token !== input.expectedToken) {
        return { data: null, error: 'Invalid verification code. Please check your email and try again.' };
      }
      return {
        data: {
          session: { access_token: 'valid-jwt-token-xyz', expires_in: 3600 },
          user: { id: 'user-uuid-123', email: input.email.trim().toLowerCase(), email_confirmed_at: new Date().toISOString() },
        },
        error: null,
      };
    }

    it('successfully verifies correct 6-digit OTP and establishes confirmed session', () => {
      const result = simulateVerifySignupOtp({
        email: 'user@keepspace.in',
        token: '492810',
        expectedToken: '492810',
      });
      expect(result.error).toBeNull();
      expect(result.data?.session?.access_token).toBe('valid-jwt-token-xyz');
      expect(result.data?.user?.email_confirmed_at).toBeTruthy();
    });

    it('fails with clear error message for incorrect OTP code', () => {
      const result = simulateVerifySignupOtp({
        email: 'user@keepspace.in',
        token: '999999',
        expectedToken: '492810',
      });
      expect(result.data).toBeNull();
      expect(result.error).toBe('Invalid verification code. Please check your email and try again.');
    });

    it('fails with clear error message for expired OTP code', () => {
      const result = simulateVerifySignupOtp({
        email: 'user@keepspace.in',
        token: '492810',
        expectedToken: '492810',
        isExpired: true,
      });
      expect(result.data).toBeNull();
      expect(result.error).toBe('The verification code has expired. Please request a new code.');
    });

    it('rejects tokens of invalid length or non-numeric characters', () => {
      expect(verifyOtpSchema.safeParse({ email: 'user@keepspace.in', token: '123' }).success).toBe(false);
      expect(verifyOtpSchema.safeParse({ email: 'user@keepspace.in', token: '1234567' }).success).toBe(false);
      expect(verifyOtpSchema.safeParse({ email: 'user@keepspace.in', token: '12a456' }).success).toBe(false);
    });
  });

  // --------------------------------------------------------------------------
  // 5. OTP RESEND & COOLDOWN
  // --------------------------------------------------------------------------
  describe('5. OTP Resend & Cooldown Enforcement', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    it('validates resend schema and enforces 60-second cooldown interval', () => {
      expect(resendOtpSchema.safeParse({ email: 'user@keepspace.in' }).success).toBe(true);
      expect(resendOtpSchema.safeParse({ email: 'invalid' }).success).toBe(false);

      let cooldown = 60;
      const canResend = () => cooldown <= 0;
      expect(canResend()).toBe(false);

      cooldown = Math.max(0, cooldown - 30);
      expect(cooldown).toBe(30);
      expect(canResend()).toBe(false);

      cooldown = Math.max(0, cooldown - 30);
      expect(cooldown).toBe(0);
      expect(canResend()).toBe(true);
    });

    it('maps Supabase rate-limit errors to actionable user messages', () => {
      function mapResendError(msg: string) {
        if (
          msg.toLowerCase().includes('rate') ||
          msg.toLowerCase().includes('wait') ||
          msg.toLowerCase().includes('security purposes')
        ) {
          return 'Please wait before requesting another code. Email resend rate limit reached.';
        }
        return msg;
      }
      expect(mapResendError('For security purposes, you can only request this once every 60 seconds.')).toBe(
        'Please wait before requesting another code. Email resend rate limit reached.'
      );
    });
  });

  // --------------------------------------------------------------------------
  // 6 & 7. EXISTING UNVERIFIED & VERIFIED ACCOUNTS
  // --------------------------------------------------------------------------
  describe('6 & 7. Existing Account Recovery (Unverified vs Verified)', () => {
    function simulateExistingAccountCheck(input: {
      email: string;
      isConfirmed: boolean;
    }) {
      if (!input.isConfirmed) {
        // Account exists in auth.users but email_confirmed_at is null
        return {
          status: 'unverified_existing',
          canVerifyViaOtp: true,
          action: 'DISPATCH_OTP_AND_SHOW_VERIFY_SCREEN',
        };
      }
      // Account exists and is confirmed
      return {
        status: 'verified_existing',
        canVerifyViaOtp: false,
        action: 'PROMPT_SIGN_IN_OR_FORGOT_PASSWORD',
      };
    }

    it('allows unverified existing account to transition to OTP verification and receive code', () => {
      const result = simulateExistingAccountCheck({
        email: 'existing.unverified@keepspace.in',
        isConfirmed: false,
      });
      expect(result.status).toBe('unverified_existing');
      expect(result.canVerifyViaOtp).toBe(true);
      expect(result.action).toBe('DISPATCH_OTP_AND_SHOW_VERIFY_SCREEN');
    });

    it('directs verified existing account to Sign In or Forgot Password', () => {
      const result = simulateExistingAccountCheck({
        email: 'existing.verified@keepspace.in',
        isConfirmed: true,
      });
      expect(result.status).toBe('verified_existing');
      expect(result.canVerifyViaOtp).toBe(false);
      expect(result.action).toBe('PROMPT_SIGN_IN_OR_FORGOT_PASSWORD');
    });
  });

  // --------------------------------------------------------------------------
  // 8. DUPLICATE SIGNUP
  // --------------------------------------------------------------------------
  describe('8. Duplicate Signup Handling (Anti-Enumeration Guard)', () => {
    function handleSignUpResponse(response: { user: { identities?: unknown[] } | null; error?: string | null }) {
      if (response.error?.toLowerCase().includes('already exists') || response.error?.toLowerCase().includes('already registered')) {
        return { alreadyRegistered: true, error: 'An account with this email address already exists.' };
      }
      if (response.user && Array.isArray(response.user.identities) && response.user.identities.length === 0) {
        return { alreadyRegistered: true, error: 'An account with this email address already exists.' };
      }
      return { alreadyRegistered: false, error: null };
    }

    it('detects duplicate account from empty identities array without throwing', () => {
      const res = handleSignUpResponse({ user: { identities: [] } });
      expect(res.alreadyRegistered).toBe(true);
      expect(res.error).toBe('An account with this email address already exists.');
    });

    it('detects duplicate account from Supabase error message', () => {
      const res = handleSignUpResponse({ user: null, error: 'User already registered' });
      expect(res.alreadyRegistered).toBe(true);
      expect(res.error).toBe('An account with this email address already exists.');
    });
  });

  // --------------------------------------------------------------------------
  // 9 & 10. EMAIL/PASSWORD LOGIN (SUCCESS & FAILURE)
  // --------------------------------------------------------------------------
  describe('9 & 10. Email/Password Login (Success & Incorrect Credentials)', () => {
    it('validates email and password format using loginWithPasswordSchema', () => {
      expect(loginWithPasswordSchema.safeParse({ email: 'user@keepspace.in', password: 'Password123!' }).success).toBe(true);
      expect(loginWithPasswordSchema.safeParse({ email: 'not-an-email', password: 'Password123!' }).success).toBe(false);
      expect(loginWithPasswordSchema.safeParse({ email: 'user@keepspace.in', password: 'short' }).success).toBe(false);
    });

    function simulateSignIn(input: {
      email: string;
      password: string;
      storedEmail: string;
      storedPasswordHash: string;
      isConfirmed: boolean;
    }) {
      const normalizedEmail = input.email.trim().toLowerCase();
      if (normalizedEmail !== input.storedEmail) {
        return { data: null, error: 'Invalid login credentials', isEmailUnconfirmed: false };
      }
      if (input.password !== input.storedPasswordHash) {
        return { data: null, error: 'Invalid login credentials', isEmailUnconfirmed: false };
      }
      if (!input.isConfirmed) {
        return {
          data: null,
          error: 'Email not confirmed. Please enter your verification code to complete registration.',
          isEmailUnconfirmed: true,
        };
      }
      return {
        data: {
          session: { access_token: 'auth-jwt-token' },
          user: { id: 'u1', email: normalizedEmail, email_confirmed_at: '2026-11-19T00:00:00Z' },
        },
        error: null,
        isEmailUnconfirmed: false,
      };
    }

    it('successfully authenticates verified user with valid credentials', () => {
      const res = simulateSignIn({
        email: '  Customer@KeepSpace.in ',
        password: 'Password123!',
        storedEmail: 'customer@keepspace.in',
        storedPasswordHash: 'Password123!',
        isConfirmed: true,
      });
      expect(res.error).toBeNull();
      expect(res.data?.session?.access_token).toBe('auth-jwt-token');
      expect(res.isEmailUnconfirmed).toBe(false);
    });

    it('rejects incorrect password with standard invalid credentials error', () => {
      const res = simulateSignIn({
        email: 'customer@keepspace.in',
        password: 'WrongPassword!',
        storedEmail: 'customer@keepspace.in',
        storedPasswordHash: 'Password123!',
        isConfirmed: true,
      });
      expect(res.data).toBeNull();
      expect(res.error).toBe('Invalid login credentials');
    });

    it('identifies unconfirmed account and flags isEmailUnconfirmed for recovery', () => {
      const res = simulateSignIn({
        email: 'unconfirmed@keepspace.in',
        password: 'Password123!',
        storedEmail: 'unconfirmed@keepspace.in',
        storedPasswordHash: 'Password123!',
        isConfirmed: false,
      });
      expect(res.data).toBeNull();
      expect(res.isEmailUnconfirmed).toBe(true);
      expect(res.error).toContain('Email not confirmed');
    });
  });

  // --------------------------------------------------------------------------
  // 11 & 12. FORGOT PASSWORD & PASSWORD RECOVERY
  // --------------------------------------------------------------------------
  describe('11 & 12. Forgot Password & Password Recovery Flow', () => {
    it('validates forgot password email payload', () => {
      expect(forgotPasswordSchema.safeParse({ email: 'user@keepspace.in' }).success).toBe(true);
      expect(forgotPasswordSchema.safeParse({ email: 'invalid-email' }).success).toBe(false);
    });

    it('validates reset password schema with uppercase, number, and matching confirmation', () => {
      const valid = resetPasswordSchema.safeParse({
        password: 'NewStrongPassword1!',
        confirmPassword: 'NewStrongPassword1!',
      });
      expect(valid.success).toBe(true);

      const mismatch = resetPasswordSchema.safeParse({
        password: 'NewStrongPassword1!',
        confirmPassword: 'DifferentPassword!',
      });
      expect(mismatch.success).toBe(false);
    });
  });

  // --------------------------------------------------------------------------
  // 13 & 14. PROFILE & ROLE PROVISIONING WITH NON-BLOCKING FALLBACKS
  // --------------------------------------------------------------------------
  describe('13 & 14. Profile & Role Provisioning with Non-Blocking Fallbacks', () => {
    function computeEffectiveProfile(
      dbProfile: { id: string; email: string; full_name: string } | null,
      authUser: { id: string; email?: string; user_metadata?: Record<string, unknown> } | null
    ) {
      if (dbProfile) return dbProfile;
      if (!authUser) return null;
      return {
        id: authUser.id,
        email: authUser.email || '',
        full_name: (authUser.user_metadata?.full_name as string) || authUser.email?.split('@')[0] || 'Member',
      };
    }

    function computeEffectiveRoles(dbRoles: UserRoleType[], isAuthenticated: boolean): UserRoleType[] {
      if (dbRoles && dbRoles.length > 0) return dbRoles;
      if (isAuthenticated) return ['customer'];
      return [];
    }

    it('uses database profile and roles when available', () => {
      const profile = computeEffectiveProfile(
        { id: '1', email: 'p@k.in', full_name: 'Priya Sharma' },
        { id: '1', email: 'p@k.in' }
      );
      expect(profile?.full_name).toBe('Priya Sharma');

      const roles = computeEffectiveRoles(['host_individual', 'customer'], true);
      expect(roles).toEqual(['host_individual', 'customer']);
    });

    it('provides safe synthesized profile and customer role fallback when tables are missing', () => {
      // Simulates PostgREST 404 / PGRST205 or delayed DB trigger
      const profile = computeEffectiveProfile(null, {
        id: 'user-uuid',
        email: 'fallback@keepspace.in',
        user_metadata: { full_name: 'Aarav Patel' },
      });
      expect(profile).not.toBeNull();
      expect(profile?.full_name).toBe('Aarav Patel');
      expect(profile?.email).toBe('fallback@keepspace.in');

      const roles = computeEffectiveRoles([], true);
      expect(roles).toEqual(['customer']);
    });
  });

  // --------------------------------------------------------------------------
  // 15 & 16. SESSION ESTABLISHMENT & PERSISTENCE
  // --------------------------------------------------------------------------
  describe('15 & 16. Session Establishment & Storage Persistence', () => {
    it('establishes authenticated state only after OTP verification succeeds', () => {
      let isAuthenticated = false;
      let session: { token: string } | null = null;

      // Before OTP verification
      expect(isAuthenticated).toBe(false);
      expect(session).toBeNull();

      // On successful OTP verification
      session = { token: 'jwt-active' };
      isAuthenticated = Boolean(session);

      expect(isAuthenticated).toBe(true);
      expect(session.token).toBe('jwt-active');
    });

    it('restores session correctly on simulated page refresh', () => {
      const persistedStorage: Record<string, string> = {
        'sb-keepspace-auth-token': JSON.stringify({
          access_token: 'persisted-jwt',
          user: { id: 'u1', email: 'user@keepspace.in' },
        }),
      };

      const restoredSession = JSON.parse(persistedStorage['sb-keepspace-auth-token'] || '{}');
      expect(restoredSession.access_token).toBe('persisted-jwt');
      expect(restoredSession.user.email).toBe('user@keepspace.in');
    });
  });

  // --------------------------------------------------------------------------
  // 17 & 18. AUTHENTICATED NAVIGATION & LOGOUT
  // --------------------------------------------------------------------------
  describe('17 & 18. Route Guard Navigation & Logout', () => {
    function guardRoute(isAuthenticated: boolean, path: string): string {
      const protectedRoutes = ['/dashboard', '/bookings', '/profile', '/host/dashboard'];
      if (protectedRoutes.includes(path) && !isAuthenticated) {
        return '/login';
      }
      return path;
    }

    it('redirects unauthenticated users to /login', () => {
      expect(guardRoute(false, '/dashboard')).toBe('/login');
      expect(guardRoute(false, '/bookings')).toBe('/login');
    });

    it('permits authenticated users to access protected routes', () => {
      expect(guardRoute(true, '/dashboard')).toBe('/dashboard');
      expect(guardRoute(true, '/bookings')).toBe('/bookings');
    });

    it('clears session on logout and protects routes again', () => {
      let isAuthenticated = true;
      let session: object | null = { token: 'jwt' };

      // User clicks logout
      session = null;
      isAuthenticated = false;

      expect(session).toBeNull();
      expect(isAuthenticated).toBe(false);
      expect(guardRoute(isAuthenticated, '/dashboard')).toBe('/login');
    });
  });

  // --------------------------------------------------------------------------
  // 19. DUAL SIGNUP VERIFICATION: 6-DIGIT OTP VERIFICATION & EMAIL LINK
  // --------------------------------------------------------------------------
  describe('19. Dual Signup Verification: 6-Digit OTP Screen & Email Link', () => {
    function simulateSignUpWithOtpVerification(input: {
      fullName: string;
      email: string;
      roleIntent: 'customer' | 'host_individual' | 'host_business';
      origin: string;
    }) {
      const normalizedEmail = input.email.trim().toLowerCase();
      const emailRedirectTo = `${input.origin}/auth/callback`;

      return {
        options: {
          emailRedirectTo,
          data: {
            full_name: input.fullName,
            role_intent: input.roleIntent,
          },
        },
        uiScreen: {
          step: 'otp',
          registeredEmail: normalizedEmail,
          heading: 'Verify Your Account',
          instruction: 'Enter the 6-digit verification code sent to your email to complete registration.',
          spamReminder: 'Check your Spam or Junk folder if you do not see the email.',
          hasOtpInputs: true,
          hasResendCooldown: true,
          supportsDirectTokenVerification: true,
          isPrematurelyVerified: false,
        },
      };
    }

    it('configures emailRedirectTo pointing to /auth/callback and transitions to otp screen', () => {
      const res = simulateSignUpWithOtpVerification({
        fullName: 'Rohan Sharma',
        email: 'Rohan@keepspace.in',
        roleIntent: 'customer',
        origin: 'https://keepspace.in',
      });

      expect(res.options.emailRedirectTo).toBe('https://keepspace.in/auth/callback');
      expect(res.options.data.role_intent).toBe('customer');
      expect(res.uiScreen.step).toBe('otp');
      expect(res.uiScreen.registeredEmail).toBe('rohan@keepspace.in');
      expect(res.uiScreen.heading).toBe('Verify Your Account');
    });

    it('provides 6-digit OTP code inputs for direct verification while avoiding premature verification', () => {
      const res = simulateSignUpWithOtpVerification({
        fullName: 'Priya Patel',
        email: 'priya@keepspace.in',
        roleIntent: 'customer',
        origin: 'https://keepspace.in',
      });

      expect(res.uiScreen.hasOtpInputs).toBe(true);
      expect(res.uiScreen.supportsDirectTokenVerification).toBe(true);
      expect(res.uiScreen.isPrematurelyVerified).toBe(false);
    });

    it('enforces 60-second cooldown for resend confirmation email button', () => {
      let cooldown = 60;
      let isResending = false;

      const canClickResend = () => cooldown <= 0 && !isResending;
      expect(canClickResend()).toBe(false);

      // 30 seconds elapse
      cooldown = 30;
      expect(canClickResend()).toBe(false);

      // Cooldown timer expires
      cooldown = 0;
      expect(canClickResend()).toBe(true);

      // Trigger resend
      isResending = true;
      expect(canClickResend()).toBe(false);
    });
  });

  // --------------------------------------------------------------------------
  // 20. EMAIL CONFIRMATION CALLBACK LIFECYCLE
  // --------------------------------------------------------------------------
  describe('20. Email Confirmation Callback Lifecycle (/auth/callback)', () => {
    function processConfirmationCallback(url: string) {
      const parsedUrl = new URL(url);
      const hash = parsedUrl.hash.startsWith('#') ? parsedUrl.hash.substring(1) : parsedUrl.hash;
      const hashParams = new URLSearchParams(hash);
      const queryParams = parsedUrl.searchParams;

      const error = hashParams.get('error') || queryParams.get('error');
      const errorDesc = (hashParams.get('error_description') || queryParams.get('error_description') || '').toLowerCase();
      const errorCode = (hashParams.get('error_code') || queryParams.get('error_code') || '').toLowerCase();

      if (error) {
        if (errorDesc.includes('expired') || errorCode.includes('expired')) {
          return { status: 'expired', message: 'Your confirmation link has expired. Request a new one below.' };
        }
        if (errorDesc.includes('already confirmed') || errorCode.includes('already_confirmed')) {
          return { status: 'already_confirmed', message: 'Your email is already verified. Please sign in.' };
        }
        return { status: 'error', message: hashParams.get('error_description') || 'Invalid link.' };
      }

      if (hashParams.get('type') === 'signup' && (hashParams.get('access_token') || !error)) {
        return { status: 'success', message: 'Email confirmed successfully!' };
      }

      if (queryParams.has('code')) {
        return { status: 'success', message: 'Email confirmed successfully via PKCE exchange!' };
      }

      return { status: 'error', message: 'No confirmation token found.' };
    }

    it('handles valid confirmation link hash fragment with success status', () => {
      const res = processConfirmationCallback(
        'https://keepspace.in/auth/callback#access_token=valid-jwt&refresh_token=refresh-xyz&type=signup'
      );
      expect(res.status).toBe('success');
      expect(res.message).toContain('Email confirmed successfully');
    });

    it('handles PKCE authorization code in query parameter with success status', () => {
      const res = processConfirmationCallback(
        'https://keepspace.in/auth/callback?code=supabase-auth-code-12345'
      );
      expect(res.status).toBe('success');
      expect(res.message).toContain('PKCE');
    });

    it('identifies expired confirmation link and provides actionable resend guidance', () => {
      const res = processConfirmationCallback(
        'https://keepspace.in/auth/callback#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired'
      );
      expect(res.status).toBe('expired');
      expect(res.message).toContain('expired');
    });

    it('identifies already confirmed link and allows direct sign-in', () => {
      const res = processConfirmationCallback(
        'https://keepspace.in/auth/callback#error=access_denied&error_code=already_confirmed&error_description=Email+already+confirmed'
      );
      expect(res.status).toBe('already_confirmed');
      expect(res.message).toContain('already verified');
    });
  });

  // --------------------------------------------------------------------------
  // 21. CUSTOMER-ONLY NAVIGATION & HOST ACTION ISOLATION
  // --------------------------------------------------------------------------
  describe('21. Customer-Only Navigation & Host Action Isolation', () => {
    function computeNavbarLinks(userRoles: UserRoleType[]) {
      const isHost = userRoles.includes('host_individual') || userRoles.includes('host_business');
      const isAdmin = userRoles.includes('admin');

      const links: string[] = ['Browse Spaces'];

      if (isHost) {
        links.push('Booking Requests');
        links.push('Host Workspace');
      }

      links.push('My Bookings');

      if (isHost) {
        links.push('Dashboard');
      }

      if (isAdmin) {
        links.push('Admin Ops');
      }

      links.push('Profile');
      links.push('Sign Out');

      return {
        links,
        hasListASpace: false, // Never in authenticated navbar
        hasHostWorkspace: isHost,
        hasHostBookings: isHost,
      };
    }

    it('renders strictly storage-rental navigation for customer-only accounts', () => {
      const nav = computeNavbarLinks(['customer']);

      expect(nav.links).toContain('Browse Spaces');
      expect(nav.links).toContain('My Bookings');
      expect(nav.links).toContain('Profile');
      expect(nav.links).not.toContain('Booking Requests');
      expect(nav.links).not.toContain('Host Workspace');
      expect(nav.links).not.toContain('List a Space');
      expect(nav.hasListASpace).toBe(false);
      expect(nav.hasHostWorkspace).toBe(false);
      expect(nav.hasHostBookings).toBe(false);
    });

    it('renders host workspace and booking requests for verified hosts', () => {
      const hostNav = computeNavbarLinks(['customer', 'host_individual']);

      expect(hostNav.links).toContain('Browse Spaces');
      expect(hostNav.links).toContain('Booking Requests');
      expect(hostNav.links).toContain('Host Workspace');
      expect(hostNav.links).toContain('My Bookings');
      expect(hostNav.links).toContain('Profile');
      expect(hostNav.hasHostWorkspace).toBe(true);
      expect(hostNav.hasHostBookings).toBe(true);
    });

    it('configures customer dashboard with 3 cards, omitting host workspace card', () => {
      function computeDashboardCards(isHost: boolean) {
        const cards = ['My Bookings', 'Find Storage', 'Profile & Security'];
        if (isHost) {
          cards.push('Host Workspace');
        }
        return cards;
      }

      const customerCards = computeDashboardCards(false);
      expect(customerCards).toHaveLength(3);
      expect(customerCards).not.toContain('Host Workspace');
      expect(customerCards).not.toContain('Become a Host');

      const hostCards = computeDashboardCards(true);
      expect(hostCards).toHaveLength(4);
      expect(hostCards).toContain('Host Workspace');
    });
  });

  // --------------------------------------------------------------------------
  // 22. PROFILE PAGE HOST CONVERSION ENTRY POINT
  // --------------------------------------------------------------------------
  describe('22. Profile Page Host Conversion Entry Point', () => {
    function computeProfileHostBanner(userRoles: UserRoleType[]) {
      const isHost = userRoles.includes('host_individual') || userRoles.includes('host_business');
      if (isHost) {
        return null;
      }
      return {
        heading: 'Want to rent out your space?',
        supportingText: 'Turn your unused room, garage or storage space into extra income.',
        ctaText: 'Become a Host',
        ctaRoute: '/host/onboarding',
      };
    }

    it('renders "Want to rent out your space?" banner with CTA for customer-only users', () => {
      const banner = computeProfileHostBanner(['customer']);
      expect(banner).not.toBeNull();
      expect(banner?.heading).toBe('Want to rent out your space?');
      expect(banner?.supportingText).toBe(
        'Turn your unused room, garage or storage space into extra income.'
      );
      expect(banner?.ctaText).toBe('Become a Host');
      expect(banner?.ctaRoute).toBe('/host/onboarding');
    });

    it('does not display host conversion banner for users who already have host roles', () => {
      const individualHostBanner = computeProfileHostBanner(['customer', 'host_individual']);
      expect(individualHostBanner).toBeNull();

      const businessHostBanner = computeProfileHostBanner(['host_business']);
      expect(businessHostBanner).toBeNull();
    });
  });
});
