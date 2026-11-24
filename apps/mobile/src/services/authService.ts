import { supabase } from '../lib/supabase';
import type { Session, User } from '@supabase/supabase-js';

export interface AuthResponse<T = unknown> {
  data: T | null;
  error: string | null;
  isEmailUnconfirmed?: boolean;
}

export const authService = {
  async getSession(): Promise<Session | null> {
    try {
      const { data, error } = await supabase.auth.getSession();
      if (error) {
        console.warn('Error fetching Supabase session:', error.message);
        return null;
      }
      return data.session;
    } catch {
      return null;
    }
  },

  async signInWithPassword(email: string, password: string): Promise<AuthResponse<{ session: Session; user: User }>> {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (error) {
        const msg = error.message || '';
        const isUnconfirmed =
          msg.toLowerCase().includes('email not confirmed') ||
          error.code === 'email_not_confirmed';
        return {
          data: null,
          error: isUnconfirmed
            ? 'Email not confirmed. Please check your inbox and verify your email.'
            : error.message,
          isEmailUnconfirmed: isUnconfirmed,
        };
      }

      if (!data.session || !data.user) {
        return { data: null, error: 'Authentication failed. No session created.' };
      }

      return { data: { session: data.session, user: data.user }, error: null };
    } catch (err: unknown) {
      return { data: null, error: err instanceof Error ? err.message : 'Login failed' };
    }
  },

  async signUp(email: string, password: string, fullName: string, phone?: string): Promise<AuthResponse<{ user: User | null; session: Session | null }>> {
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            phone: phone?.trim() || undefined,
          },
        },
      });

      if (error) {
        return { data: null, error: error.message };
      }

      return { data: { user: data.user, session: data.session }, error: null };
    } catch (err: unknown) {
      return { data: null, error: err instanceof Error ? err.message : 'Registration failed' };
    }
  },

  async requestPasswordReset(email: string): Promise<AuthResponse<boolean>> {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase());
      if (error) {
        return { data: null, error: error.message };
      }
      return { data: true, error: null };
    } catch (err: unknown) {
      return { data: null, error: err instanceof Error ? err.message : 'Reset password failed' };
    }
  },

  async signOut(): Promise<void> {
    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.warn('Sign out error:', err);
    }
  },
};
