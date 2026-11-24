import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import {
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowRight,
  RotateCw,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { KeepSpaceLogo } from '../../components/layout/Header';

type CallbackStatus = 'verifying' | 'success' | 'expired' | 'error' | 'already_confirmed';

export function AuthCallbackPage() {
  const navigate = useNavigate();
  const { isHost, refreshProfileAndRoles, resendConfirmationEmail } = useAuth();

  const [status, setStatus] = useState<CallbackStatus>('verifying');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resendEmail, setResendEmail] = useState<string>('');
  const [isResending, setIsResending] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [redirectCountdown, setRedirectCountdown] = useState(4);

  // Cooldown countdown timer
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  // Auto-redirect timer on success
  useEffect(() => {
    if (status !== 'success') return;
    if (redirectCountdown <= 0) {
      navigate(isHost ? '/host/dashboard' : '/dashboard', { replace: true });
      return;
    }
    const timer = setInterval(() => {
      setRedirectCountdown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [status, redirectCountdown, isHost, navigate]);

  // Main Callback Verification Effect
  useEffect(() => {
    let isCancelled = false;

    async function processAuthCallback() {
      try {
        // Parse URL hash and query string
        const hash = window.location.hash.startsWith('#')
          ? window.location.hash.substring(1)
          : window.location.hash;
        const hashParams = new URLSearchParams(hash);
        const queryParams = new URLSearchParams(window.location.search);

        // Check for error parameters in hash or query
        const error = hashParams.get('error') || queryParams.get('error');
        const errorDesc =
          hashParams.get('error_description') || queryParams.get('error_description');
        const errorCode = hashParams.get('error_code') || queryParams.get('error_code');

        if (error) {
          if (isCancelled) return;
          const descLower = (errorDesc || '').toLowerCase();
          const codeLower = (errorCode || '').toLowerCase();

          if (
            descLower.includes('expired') ||
            descLower.includes('otp_expired') ||
            codeLower.includes('otp_expired') ||
            codeLower.includes('expired')
          ) {
            setStatus('expired');
            setErrorMessage(
              'Your confirmation link has expired. Confirmation links expire after a short period for security.'
            );
          } else if (
            descLower.includes('already confirmed') ||
            descLower.includes('already verified') ||
            codeLower.includes('already_confirmed')
          ) {
            setStatus('already_confirmed');
          } else {
            setStatus('error');
            setErrorMessage(
              errorDesc || 'The confirmation link is invalid or has already been used.'
            );
          }
          return;
        }

        // Handle PKCE code exchange if present
        const code = queryParams.get('code');
        if (code) {
          const { data, error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
          if (isCancelled) return;

          if (exchangeError) {
            const exDesc = exchangeError.message.toLowerCase();
            if (exDesc.includes('expired')) {
              setStatus('expired');
              setErrorMessage('Your confirmation link has expired. Please request a new confirmation email.');
            } else if (exDesc.includes('already')) {
              setStatus('already_confirmed');
            } else {
              setStatus('error');
              setErrorMessage(exchangeError.message);
            }
            return;
          }

          if (data.session) {
            await refreshProfileAndRoles();
            setStatus('success');
            return;
          }
        }

        // Handle token hash or existing session
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (isCancelled) return;

        if (session) {
          await refreshProfileAndRoles();
          setStatus('success');
          return;
        }

        // If hash contains signup confirmation indicators
        const type = hashParams.get('type');
        const accessToken = hashParams.get('access_token');
        if (type === 'signup' && (accessToken || !error)) {
          // Token verified in URL hash
          await refreshProfileAndRoles();
          setStatus('success');
          return;
        }

        // Check if user is already authenticated in application context
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (user?.email_confirmed_at) {
          setStatus('already_confirmed');
          return;
        }

        // No valid token or session detected
        setStatus('error');
        setErrorMessage(
          'No confirmation parameters found. Please check your email and click the confirmation link.'
        );
      } catch (err) {
        if (!isCancelled) {
          setStatus('error');
          setErrorMessage(err instanceof Error ? err.message : 'Failed to process confirmation link.');
        }
      }
    }

    processAuthCallback();

    return () => {
      isCancelled = true;
    };
  }, [refreshProfileAndRoles]);

  // Resend confirmation email handler from callback error page
  const handleResend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resendEmail || resendCooldown > 0 || isResending) return;

    setIsResending(true);
    setErrorMessage(null);
    const result = await resendConfirmationEmail(resendEmail.trim().toLowerCase());
    setIsResending(false);

    if (!result.success) {
      if (
        result.error?.toLowerCase().includes('already verified') ||
        result.error?.toLowerCase().includes('already confirmed')
      ) {
        setStatus('already_confirmed');
      } else {
        setErrorMessage(result.error || 'Failed to dispatch confirmation email.');
      }
      return;
    }

    setResendSuccess(true);
    setResendCooldown(60);
  };

  return (
    <div
      className="relative min-h-screen -mt-18 pt-24 pb-12 flex items-center justify-center px-4 bg-cover bg-[position:center_right] bg-no-repeat"
      style={{ backgroundImage: 'url(/images/keepspace-hero-bg.jpg)' }}
    >
      <div className="absolute inset-0 bg-stone-900/35 backdrop-blur-[3px]" />

      <div className="relative z-10 w-full max-w-md">
        <div className="rounded-3xl border border-white/60 bg-white/95 backdrop-blur-md p-6 sm:p-9 shadow-2xl shadow-black/20 text-center space-y-6">
          {/* Logo Header */}
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-[#780000] shadow-xs">
            <KeepSpaceLogo className="h-9 w-9" />
          </div>

          {/* VERIFYING STATE */}
          {status === 'verifying' && (
            <div className="space-y-4 py-4">
              <Loader2 className="mx-auto h-10 w-10 animate-spin text-[#780000]" />
              <div className="space-y-1">
                <h2 className="text-xl font-black text-gray-900">Verifying Your Email...</h2>
                <p className="text-xs sm:text-sm text-gray-600">
                  Please wait while we confirm your account credentials.
                </p>
              </div>
            </div>
          )}

          {/* SUCCESS STATE */}
          {status === 'success' && (
            <div className="space-y-5">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 shadow-xs">
                <CheckCircle2 className="h-9 w-9" />
              </div>
              <div className="space-y-2">
                <h2 className="text-2xl font-black text-gray-900">Email Confirmed!</h2>
                <p className="text-sm font-semibold text-gray-800">
                  Welcome to KeepSpace!
                </p>
                <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                  Your email address has been successfully verified. Your account is now active and ready to store or host spaces.
                </p>
              </div>

              <div className="rounded-xl border border-emerald-500/30 bg-emerald-50/60 p-3 text-xs text-emerald-800">
                Redirecting to your dashboard in{' '}
                <span className="font-bold font-mono">{redirectCountdown}</span>s...
              </div>

              <Link
                to={isHost ? '/host/dashboard' : '/dashboard'}
                className="w-full flex items-center justify-center gap-2 rounded-full bg-[#780000] hover:bg-[#600000] py-3 text-xs sm:text-sm font-bold text-white shadow-md hover:shadow-lg transition-all"
              >
                <span>Continue to Dashboard</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          )}

          {/* ALREADY CONFIRMED STATE */}
          {status === 'already_confirmed' && (
            <div className="space-y-5">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 shadow-xs">
                <ShieldCheck className="h-9 w-9" />
              </div>
              <div className="space-y-2">
                <h2 className="text-2xl font-black text-gray-900">Account Already Confirmed</h2>
                <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                  Your email address is already verified. You can sign in using your email and password to access your dashboard.
                </p>
              </div>

              <div className="pt-2 flex flex-col gap-2.5">
                <Link
                  to="/login"
                  className="w-full flex items-center justify-center gap-2 rounded-full bg-[#780000] hover:bg-[#600000] py-3 text-xs sm:text-sm font-bold text-white shadow-md hover:shadow-lg transition-all"
                >
                  <span>Sign In with Password</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/dashboard"
                  className="w-full flex items-center justify-center gap-2 rounded-full border border-gray-300 bg-white hover:bg-gray-50 py-2.5 text-xs font-semibold text-gray-700 transition-colors"
                >
                  <span>Go to Dashboard</span>
                </Link>
              </div>
            </div>
          )}

          {/* EXPIRED OR ERROR STATE */}
          {(status === 'expired' || status === 'error') && (
            <div className="space-y-5 text-left">
              <div className="text-center space-y-2">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive shadow-xs">
                  <AlertCircle className="h-8 w-8" />
                </div>
                <h2 className="text-xl sm:text-2xl font-black text-gray-900">
                  {status === 'expired' ? 'Confirmation Link Expired' : 'Invalid Confirmation Link'}
                </h2>
                <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                  {errorMessage ||
                    'This verification link is invalid or has expired. Request a new confirmation email below.'}
                </p>
              </div>

              {resendSuccess && (
                <div className="flex items-center gap-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 p-3 text-xs text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span>A fresh confirmation link has been sent. Please check your inbox and spam folder.</span>
                </div>
              )}

              {/* Quick Resend Form */}
              <form onSubmit={handleResend} className="space-y-3 pt-1">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Enter your registered email:
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-3 h-4 w-4 text-gray-400" />
                    <input
                      type="email"
                      required
                      value={resendEmail}
                      onChange={(e) => setResendEmail(e.target.value)}
                      placeholder="user@keepspace.in"
                      className="w-full rounded-xl border border-gray-200 bg-white pl-10 pr-3.5 py-2.5 text-xs text-gray-900 focus:border-[#780000] focus:outline-hidden focus:ring-1 focus:ring-[#780000]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={resendCooldown > 0 || isResending || !resendEmail}
                  className="w-full flex items-center justify-center gap-2 rounded-full bg-[#780000] hover:bg-[#600000] py-3 text-xs font-bold text-white shadow-md hover:shadow-lg transition-all disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                >
                  {isResending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Sending Confirmation Email...</span>
                    </>
                  ) : resendCooldown > 0 ? (
                    <>
                      <RotateCw className="h-3.5 w-3.5" />
                      <span>Resend available in {resendCooldown}s</span>
                    </>
                  ) : (
                    <>
                      <RotateCw className="h-3.5 w-3.5" />
                      <span>Resend Confirmation Email</span>
                    </>
                  )}
                </button>
              </form>

              <div className="pt-2 text-center border-t border-gray-100">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#780000] hover:underline"
                >
                  <span>Back to Sign In</span>
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
