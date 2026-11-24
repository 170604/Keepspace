import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { authService } from '../services/authService';
import { profileService, type ProfileRow, type HostProfileRow } from '../services/profileService';
import type { UserRoleType } from '@keepspace/shared';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: ProfileRow | null;
  hostProfile: HostProfileRow | null;
  roles: UserRoleType[];
  isLoading: boolean;
  isAuthenticated: boolean;
  isHost: boolean;
  isAdmin: boolean;
  signIn: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signUp: (email: string, password: string, fullName: string, phone?: string) => Promise<{ success: boolean; error?: string }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [hostProfile, setHostProfile] = useState<HostProfileRow | null>(null);
  const [roles, setRoles] = useState<UserRoleType[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const loadUserData = useCallback(async (userId: string) => {
    try {
      const [pRes, rRes, hRes] = await Promise.all([
        profileService.getProfile(userId),
        profileService.getUserRoles(userId),
        profileService.getHostProfile(userId),
      ]);

      if (pRes.profile) setProfile(pRes.profile);
      if (rRes.roles.length > 0) {
        setRoles(rRes.roles);
      } else {
        setRoles(['customer']);
      }
      if (hRes.hostProfile) setHostProfile(hRes.hostProfile);
    } catch (err) {
      console.warn('Non-blocking error loading profile:', err);
      setRoles(['customer']);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (user) {
      await loadUserData(user.id);
    }
  }, [user, loadUserData]);

  useEffect(() => {
    let isMounted = true;

    async function init() {
      try {
        setIsLoading(true);
        const curSession = await authService.getSession();
        if (isMounted) {
          setSession(curSession);
          setUser(curSession?.user ?? null);
          if (curSession?.user) {
            await loadUserData(curSession.user.id);
          }
        }
      } catch (err) {
        console.warn('Auth init failed:', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    init();

    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (_event, newSession) => {
        if (!isMounted) return;
        setSession(newSession);
        setUser(newSession?.user ?? null);
        if (newSession?.user) {
          await loadUserData(newSession.user.id);
        } else {
          setProfile(null);
          setHostProfile(null);
          setRoles([]);
        }
        setIsLoading(false);
      }
    );

    return () => {
      isMounted = false;
      authListener?.subscription.unsubscribe();
    };
  }, [loadUserData]);

  const signIn = useCallback(async (email: string, password: string) => {
    const res = await authService.signInWithPassword(email, password);
    if (res.error) {
      return { success: false, error: res.error };
    }
    if (res.data) {
      setSession(res.data.session);
      setUser(res.data.user);
      await loadUserData(res.data.user.id);
    }
    return { success: true };
  }, [loadUserData]);

  const signUp = useCallback(async (email: string, password: string, fullName: string, phone?: string) => {
    const res = await authService.signUp(email, password, fullName, phone);
    if (res.error) {
      return { success: false, error: res.error };
    }
    if (res.data?.session && res.data?.user) {
      setSession(res.data.session);
      setUser(res.data.user);
      await loadUserData(res.data.user.id);
    }
    return { success: true };
  }, [loadUserData]);

  const signOut = useCallback(async () => {
    await authService.signOut();
    setSession(null);
    setUser(null);
    setProfile(null);
    setHostProfile(null);
    setRoles([]);
  }, []);

  const isHost = useMemo(
    () => roles.includes('host_individual') || roles.includes('host_business') || hostProfile !== null,
    [roles, hostProfile]
  );
  const isAdmin = useMemo(() => roles.includes('admin'), [roles]);

  const value = useMemo(
    () => ({
      session,
      user,
      profile,
      hostProfile,
      roles,
      isLoading,
      isAuthenticated: !!user,
      isHost,
      isAdmin,
      signIn,
      signUp,
      signOut,
      refreshProfile,
    }),
    [session, user, profile, hostProfile, roles, isLoading, isHost, isAdmin, signIn, signUp, signOut, refreshProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
