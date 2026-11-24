import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { isSupabaseConfigured } from '../../lib/supabase';
import { Mail, Lock, AlertCircle, Loader2, ArrowRight, CheckCircle2 } from 'lucide-react';
import { loginWithPasswordSchema } from '@keepspace/shared';
import { KeepSpaceLogo } from '../../components/layout/Header';

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { signInWithPassword } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [unconfirmedEmail, setUnconfirmedEmail] = useState<string | null>(null);

  const fromLocation = (location.state as { from?: { pathname?: string } })?.from?.pathname || '/dashboard';
  const confirmedMessage = (location.state as { message?: string; confirmed?: boolean })?.message;

  // Handle Standard Email + Password Submission
  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setUnconfirmedEmail(null);

    const validation = loginWithPasswordSchema.safeParse({ email, password });
    if (!validation.success) {
      setErrorMessage(validation.error.errors[0]?.message || 'Invalid login details');
      return;
    }

    setIsSubmitting(true);
    const result = await signInWithPassword({ email, password });
    setIsSubmitting(false);

    if (!result.success) {
      if (
        result.isEmailUnconfirmed ||
        result.error?.toLowerCase().includes('email not confirmed') ||
        result.error?.toLowerCase().includes('not confirmed')
      ) {
        setUnconfirmedEmail(email.trim().toLowerCase());
        setErrorMessage(null);
      } else {
        setErrorMessage(result.error || 'Failed to sign in. Please verify your email and password.');
      }
      return;
    }

    navigate(fromLocation, { replace: true });
  };

  return (
    <div
      className="relative min-h-screen -mt-18 pt-24 pb-12 flex items-center justify-center px-4 bg-cover bg-[position:center_right] bg-no-repeat"
      style={{ backgroundImage: 'url(/images/keepspace-hero-bg.jpg)' }}
    >
      {/* Soft atmospheric overlay */}
      <div className="absolute inset-0 bg-stone-900/35 backdrop-blur-[3px]" />

      <div className="relative z-10 w-full max-w-md space-y-6">
        {/* Card */}
        <div className="rounded-3xl border border-white/60 bg-white/95 backdrop-blur-md p-6 sm:p-9 shadow-2xl shadow-black/20 space-y-6">
          {/* Header */}
          <div className="text-center space-y-2">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-[#780000] shadow-xs">
              <KeepSpaceLogo className="h-9 w-9" />
            </div>
            <h1 className="text-2xl font-black tracking-tight text-gray-900 sm:text-3xl">
              Welcome to KeepSpace
            </h1>
            <p className="text-xs sm:text-sm text-gray-500">
              Sign in with your email and password to manage your storage spaces
            </p>
          </div>

          {/* Confirmation Success Notice */}
          {confirmedMessage && (
            <div className="flex items-center gap-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 p-3.5 text-xs text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>{confirmedMessage}</span>
            </div>
          )}

          {/* Configuration Notice if Supabase is in local dev mode */}
          {!isSupabaseConfigured() && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-50/80 p-3.5 text-xs text-amber-900">
              <div className="flex items-center gap-2 font-bold">
                <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
                <span>Local Development Mode</span>
              </div>
              <p className="mt-1 text-[11px] text-amber-700 leading-relaxed">
                Connect your Supabase instance by setting <code className="font-mono font-bold">VITE_SUPABASE_URL</code> and{' '}
                <code className="font-mono font-bold">VITE_SUPABASE_ANON_KEY</code>.
              </p>
            </div>
          )}

          {/* Unconfirmed Email Notice with Recovery Action */}
          {unconfirmedEmail && (
            <div className="rounded-2xl border border-amber-500/30 bg-amber-50/90 p-4 text-xs space-y-2.5">
              <div className="flex items-start gap-2">
                <AlertCircle className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="font-bold text-amber-900">Email Verification Required</h4>
                  <p className="text-amber-800 leading-relaxed">
                    Your account (<span className="font-mono font-bold text-amber-950">{unconfirmedEmail}</span>) has not completed email verification yet. Please enter your 6-digit verification code below.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate('/register', { state: { email: unconfirmedEmail, step: 'otp' } })}
                className="w-full rounded-xl bg-[#780000] hover:bg-[#600000] text-white font-bold py-2.5 text-center transition-colors cursor-pointer"
              >
                Verify Account with OTP
              </button>
            </div>
          )}

          {/* Error Message with Actionable Recovery Guidance */}
          {errorMessage && (
            <div className="flex flex-col gap-2 rounded-xl bg-destructive/10 border border-destructive/20 p-3.5 text-xs text-destructive">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span className="font-semibold">{errorMessage}</span>
              </div>
              <p className="text-[11px] text-destructive/90 pl-6 leading-relaxed">
                Need to recover your account?{' '}
                <Link to="/forgot-password" className="font-bold underline hover:text-destructive">
                  Reset password
                </Link>{' '}
                or{' '}
                <button
                  type="button"
                  onClick={() => navigate('/register', { state: { email: email.trim().toLowerCase(), step: 'otp' } })}
                  className="font-bold underline cursor-pointer hover:text-destructive"
                >
                  verify your email with OTP
                </button>
                .
              </p>
            </div>
          )}

          {/* Standard Password Login Form */}
          <form onSubmit={handlePasswordLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 h-4 w-4 text-gray-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="user@keepspace.in"
                  className="w-full rounded-xl border border-gray-200 bg-white pl-10 pr-3.5 py-2.5 text-xs sm:text-sm text-gray-900 focus:border-[#780000] focus:outline-hidden focus:ring-1 focus:ring-[#780000]"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-gray-700">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs text-[#780000] hover:underline font-semibold"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-gray-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-gray-200 bg-white pl-10 pr-3.5 py-2.5 text-xs sm:text-sm text-gray-900 focus:border-[#780000] focus:outline-hidden focus:ring-1 focus:ring-[#780000]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full flex items-center justify-center gap-2 rounded-full bg-[#780000] hover:bg-[#600000] py-3 text-xs sm:text-sm font-bold text-white shadow-md hover:shadow-lg transition-all disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          {/* Footer Link */}
          <div className="text-center pt-2 border-t border-gray-100">
            <p className="text-xs text-gray-600">
              Don't have an account yet?{' '}
              <Link to="/register" className="font-bold text-[#780000] hover:underline">
                Create an Account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
