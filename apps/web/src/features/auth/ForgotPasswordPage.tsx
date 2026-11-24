import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Mail, ArrowLeft, AlertCircle, Loader2, CheckCircle2 } from 'lucide-react';
import { forgotPasswordSchema } from '@keepspace/shared';
import { KeepSpaceLogo } from '../../components/layout/Header';

export function ForgotPasswordPage() {
  const location = useLocation();
  const stateEmail = (location.state as { email?: string })?.email;
  const { requestPasswordReset } = useAuth();
  const [email, setEmail] = useState(stateEmail || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSent, setIsSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const validation = forgotPasswordSchema.safeParse({ email });
    if (!validation.success) {
      setErrorMessage(validation.error.errors[0]?.message || 'Invalid email');
      return;
    }

    setIsSubmitting(true);
    const result = await requestPasswordReset({ email });
    setIsSubmitting(false);

    if (!result.success) {
      setErrorMessage(result.error || 'Failed to send reset link.');
      return;
    }

    setIsSent(true);
  };

  return (
    <div
      className="relative min-h-screen -mt-18 pt-24 pb-12 flex items-center justify-center px-4 bg-cover bg-[position:center_right] bg-no-repeat"
      style={{ backgroundImage: 'url(/images/keepspace-hero-bg.jpg)' }}
    >
      {/* Soft atmospheric overlay */}
      <div className="absolute inset-0 bg-stone-900/35 backdrop-blur-[3px]" />

      <div className="relative z-10 w-full max-w-md space-y-6">
        <div className="rounded-3xl border border-white/60 bg-white/95 backdrop-blur-md p-6 sm:p-9 shadow-2xl shadow-black/20 space-y-6">
          {/* Header */}
          <div className="text-center space-y-2">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-[#780000] shadow-xs">
              <KeepSpaceLogo className="h-9 w-9" />
            </div>
            <h1 className="text-2xl font-black tracking-tight text-gray-900 sm:text-3xl">
              Reset Password
            </h1>
            <p className="text-xs sm:text-sm text-gray-500">
              Enter your account email to receive a password recovery link
            </p>
          </div>

          {isSent ? (
            <div className="text-center space-y-4">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 shadow-xs">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h3 className="font-bold text-gray-900">Recovery Link Dispatched</h3>
              <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                If an account exists for <span className="font-bold text-gray-900">{email}</span>, you will receive a secure password reset link shortly.
              </p>
              <Link
                to="/login"
                className="inline-flex items-center justify-center w-full rounded-full bg-[#780000] hover:bg-[#600000] py-3 text-sm font-bold text-white shadow-md transition-all"
              >
                Return to Login
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {errorMessage && (
                <div className="flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 p-3.5 text-xs text-red-700">
                  <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-600 mb-1">
                  Account Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-gray-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="user@keepspace.in"
                    className="w-full rounded-xl border border-gray-200 bg-white pl-10 pr-4 py-2.5 text-sm text-gray-900 focus:border-[#780000] focus:outline-hidden focus:ring-2 focus:ring-[#780000]/15"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full flex items-center justify-center gap-2 rounded-full bg-[#780000] hover:bg-[#600000] py-3.5 text-sm font-bold text-white shadow-md hover:shadow-lg transition-all disabled:opacity-50 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Sending Link...</span>
                  </>
                ) : (
                  <span>Send Recovery Link</span>
                )}
              </button>
            </form>
          )}

          <div className="text-center pt-2">
            <Link
              to="/login"
              className="inline-flex items-center gap-2 text-xs font-bold text-gray-600 hover:text-[#780000] transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Login</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
