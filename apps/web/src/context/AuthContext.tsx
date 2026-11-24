import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { authService } from '../services/authService';
import { profileService, type ProfileRow } from '../services/profileService';
import type {
  UserRoleType,
  LoginWithPasswordInput,
  LoginWithOtpInput,
  VerifyOtpInput,
  RegisterInput,
  ForgotPasswordInput,
  ResetPasswordInput,
  UpdateProfileInput,
} from '@keepspace/shared';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: ProfileRow | null;
  roles: UserRoleType[];
  isLoading: boolean;
  error: string | null;
  isAuthenticated: boolean;
  isCustomer: boolean;
  isHost: boolean;
  isAdmin: boolean;
  hasRole: (role: UserRoleType | UserRoleType[]) => boolean;
  signInWithPassword: (input: LoginWithPasswordInput) => Promise<{ success: boolean; error?: string; isEmailUnconfirmed?: boolean }>;
  signUp: (input: RegisterInput) => Promise<{ success: boolean; error?: string; alreadyRegistered?: boolean; session?: Session | null; user?: User | null }>;
  signInWithOtp: (input: LoginWithOtpInput) => Promise<{ success: boolean; error?: string }>;
  verifySignupOtp: (input: VerifyOtpInput) => Promise<{ success: boolean; error?: string; session?: Session | null; user?: User | null }>;
  resendSignupOtp: (email: string) => Promise<{ success: boolean; error?: string; alreadyRegistered?: boolean }>;
  resendConfirmationEmail: (email: string) => Promise<{ success: boolean; error?: string; alreadyRegistered?: boolean }>;
  verifyOtp: (input: VerifyOtpInput, type?: 'signup' | 'email') => Promise<{ success: boolean; error?: string }>;
  requestPasswordReset: (input: ForgotPasswordInput) => Promise<{ success: boolean; error?: string }>;
  updatePassword: (input: ResetPasswordInput) => Promise<{ success: boolean; error?: string }>;
  updateProfile: (input: UpdateProfileInput) => Promise<{ success: boolean; error?: string }>;
  signOut: () => Promise<void>;
  refreshProfileAndRoles: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [roles, setRoles] = useState<UserRoleType[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  /**
   * Fetch user profile and database-backed roles
   * Guaranteed to fetch directly from PostgreSQL, never trusting client cookies/localStorage.
   * If profile/roles queries fail, provides safe non-blocking fallbacks.
   */
  const loadUserData = useCallback(async (userId: string) => {
    try {
      const [profileResult, rolesResult] = await Promise.all([
        profileService.getProfile(userId),
        profileService.getUserRoles(userId),
      ]);

      if (profileResult.profile) {
        setProfile(profileResult.profile);
      }
      if (rolesResult.roles && rolesResult.roles.length > 0) {
        setRoles(rolesResult.roles);
      } else {
        setRoles(['customer']);
      }
    } catch (err) {
      console.warn('Non-blocking error loading user profile and roles:', err);
      setRoles((prev) => (prev.length > 0 ? prev : ['customer']));
    }
  }, []);

  /**
   * Initialize session and subscribe to Supabase Auth state changes
   */
  useEffect(() => {
    let isMounted = true;

    async function initializeAuth() {
      try {
        setIsLoading(true);
        if (!isSupabaseConfigured()) {
          setIsLoading(false);
          return;
        }
        const initialSession = await authService.getSession();
        if (isMounted) {
          setSession(initialSession);
          setUser(initialSession?.user ?? null);
          if (initialSession?.user) {
            await loadUserData(initialSession.user.id);
          }
        }
      } catch (err) {
        if (isMounted) {
          setError(err instanceof Error ? err.message : 'Failed to initialize session');
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    initializeAuth();

    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (event, currentSession) => {
        if (!isMounted) return;

        setSession(currentSession);
        setUser(currentSession?.user ?? null);

        if (currentSession?.user) {
          await loadUserData(currentSession.user.id);
        } else {
          setProfile(null);
          setRoles([]);
        }

        setIsLoading(false);
      }
    );

    return () => {
      isMounted = false;
      authListener.subscription.unsubscribe();
    };
  }, [loadUserData]);

  const refreshProfileAndRoles = useCallback(async () => {
    if (user) {
      await loadUserData(user.id);
    }
  }, [user, loadUserData]);

  const hasRole = useCallback(
    (target: UserRoleType | UserRoleType[]): boolean => {
      if (Array.isArray(target)) {
        return target.some((r) => roles.includes(r));
      }
      return roles.includes(target);
    },
    [roles]
  );

  const isAuthenticated = useMemo(() => Boolean(session && user), [session, user]);
  const isCustomer = useMemo(() => roles.includes('customer') || (isAuthenticated && roles.length === 0), [roles, isAuthenticated]);
  const isHost = useMemo(
    () => roles.includes('host_individual') || roles.includes('host_business'),
    [roles]
  );
  const isAdmin = useMemo(() => roles.includes('admin'), [roles]);

  const effectiveProfile: ProfileRow | null = useMemo(() => {
    if (profile) return profile;
    if (!user) return null;
    return {
      id: user.id,
      email: user.email || '',
      full_name:
        (user.user_metadata?.full_name as string) ||
        (user.user_metadata?.name as string) ||
        user.email?.split('@')[0] ||
        'Member',
      phone_number: (user.user_metadata?.phone as string) || null,
      avatar_url: (user.user_metadata?.avatar_url as string) || null,
      bio: null,
      is_verified: Boolean(user.email_confirmed_at),
      created_at: user.created_at,
      updated_at: user.updated_at || user.created_at,
    };
  }, [profile, user]);

  const signInWithPassword = async (input: LoginWithPasswordInput) => {
    setError(null);
    const result = await authService.signInWithPassword(input);
    if (result.error) {
      setError(result.error);
      return {
        success: false,
        error: result.error,
        isEmailUnconfirmed: result.isEmailUnconfirmed,
      };
    }
    return { success: true };
  };

  const signUp = async (input: RegisterInput) => {
    setError(null);
    const result = await authService.signUp(input);
    if (result.error) {
      setError(result.error);
      return {
        success: false,
        error: result.error,
        alreadyRegistered: result.alreadyRegistered,
      };
    }
    return {
      success: true,
      alreadyRegistered: false,
      session: result.data?.session,
      user: result.data?.user,
    };
  };

  const signInWithOtp = async (input: LoginWithOtpInput) => {
    setError(null);
    const result = await authService.signInWithOtp(input);
    if (result.error) {
      setError(result.error);
      return { success: false, error: result.error };
    }
    return { success: true };
  };

  const verifySignupOtp = async (input: VerifyOtpInput) => {
    setError(null);
    const result = await authService.verifySignupOtp(input);
    if (result.error) {
      setError(result.error);
      return { success: false, error: result.error };
    }

    if (result.data?.session) {
      setSession(result.data.session);
      setUser(result.data.user);
      if (result.data.user) {
        await loadUserData(result.data.user.id);
      }
    } else {
      const currentSession = await authService.getSession();
      if (currentSession?.user) {
        setSession(currentSession);
        setUser(currentSession.user);
        await loadUserData(currentSession.user.id);
      }
    }

    return {
      success: true,
      session: result.data?.session,
      user: result.data?.user,
    };
  };

  const resendConfirmationEmail = async (email: string) => {
    setError(null);
    const result = await authService.resendConfirmationEmail(email);
    if (result.error) {
      setError(result.error);
      return { success: false, error: result.error, alreadyRegistered: result.alreadyRegistered };
    }
    return { success: true };
  };

  const resendSignupOtp = async (email: string) => {
    return resendConfirmationEmail(email);
  };

  const verifyOtp = async (input: VerifyOtpInput, type: 'signup' | 'email' = 'signup') => {
    setError(null);
    const result = await authService.verifyOtp(input, type);
    if (result.error) {
      setError(result.error);
      return { success: false, error: result.error };
    }
    if (result.data?.session) {
      setSession(result.data.session);
      setUser(result.data.user);
      if (result.data.user) {
        await loadUserData(result.data.user.id);
      }
    }
    return { success: true };
  };

  const requestPasswordReset = async (input: ForgotPasswordInput) => {
    setError(null);
    const result = await authService.requestPasswordReset(input);
    if (result.error) {
      setError(result.error);
      return { success: false, error: result.error };
    }
    return { success: true };
  };

  const updatePassword = async (input: ResetPasswordInput) => {
    setError(null);
    const result = await authService.updatePassword(input);
    if (result.error) {
      setError(result.error);
      return { success: false, error: result.error };
    }
    return { success: true };
  };

  const updateProfile = async (input: UpdateProfileInput) => {
    if (!user) {
      return { success: false, error: 'User is not authenticated' };
    }
    setError(null);
    const result = await profileService.updateProfile(user.id, input);
    if (result.error) {
      setError(result.error);
      return { success: false, error: result.error };
    }
    if (result.profile) {
      setProfile(result.profile);
    }
    return { success: true };
  };

  const signOut = async () => {
    await authService.signOut();
    setSession(null);
    setUser(null);
    setProfile(null);
    setRoles([]);
  };

  const value = useMemo(
    () => ({
      session,
      user,
      profile: effectiveProfile,
      roles,
      isLoading,
      error,
      isAuthenticated,
      isCustomer,
      isHost,
      isAdmin,
      hasRole,
      signInWithPassword,
      signUp,
      signInWithOtp,
      verifySignupOtp,
      resendSignupOtp,
      resendConfirmationEmail,
      verifyOtp,
      requestPasswordReset,
      updatePassword,
      updateProfile,
      signOut,
      refreshProfileAndRoles,
    }),
    [
      session,
      user,
      effectiveProfile,
      roles,
      isLoading,
      error,
      isAuthenticated,
      isCustomer,
      isHost,
      isAdmin,
      hasRole,
      refreshProfileAndRoles,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
