import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  Mail,
  Lock,
  User,
  Phone,
  AlertCircle,
  Loader2,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  RotateCw,
  ShieldCheck,
  KeyRound,
} from 'lucide-react';
import { registerSchema, verifyOtpSchema } from '@keepspace/shared';
import { KeepSpaceLogo } from '../../components/layout/Header';

type RegistrationStep = 'form' | 'otp';

export function RegisterPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { signUp, verifySignupOtp, resendSignupOtp } = useAuth();

  // Read state passed from LoginPage or external links
  const stateEmail = (location.state as { email?: string; step?: string })?.email;
  const stateStep = (location.state as { email?: string; step?: string })?.step;

  // Registration Form State
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState(stateEmail || '');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [roleIntent, setRoleIntent] = useState<'customer' | 'host_individual' | 'host_business'>('customer');

  // Step and Flow State
  const isInitialOtp = Boolean((stateStep === 'otp' || stateStep === 'check_email') && stateEmail);
  const [step, setStep] = useState<RegistrationStep>(isInitialOtp ? 'otp' : 'form');
  const [registeredEmail, setRegisteredEmail] = useState(stateEmail || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [existingAccountEmail, setExistingAccountEmail] = useState<string | null>(null);

  // OTP Verification State
  const [otpToken, setOtpToken] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [otpError, setOtpError] = useState<string | null>(null);

  // Email Confirmation & Resend State
  const [isResending, setIsResending] = useState(false);
  const [resendSuccessMessage, setResendSuccessMessage] = useState<string | null>(null);
  const [resendErrorMessage, setResendErrorMessage] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(60);

  // Cooldown countdown timer for resending verification code
  useEffect(() => {
    if (step !== 'otp' || cooldown <= 0) return;

    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [step, cooldown]);

  // STEP 1: Submit Registration Form and Trigger Supabase Signup OTP / Confirmation
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setExistingAccountEmail(null);

    const validation = registerSchema.safeParse({
      fullName,
      email,
      phoneNumber,
      password,
      confirmPassword,
      roleIntent,
    });

    if (!validation.success) {
      setFormError(validation.error.errors[0]?.message || 'Validation error');
      return;
    }

    setIsSubmitting(true);
    const result = await signUp({
      fullName,
      email,
      phoneNumber,
      password,
      confirmPassword,
      roleIntent,
    });
    setIsSubmitting(false);

    if (!result.success) {
      const isDuplicate =
        result.alreadyRegistered ||
        result.error?.toLowerCase().includes('already exists') ||
        result.error?.toLowerCase().includes('already registered');

      if (isDuplicate) {
        setExistingAccountEmail(email.trim().toLowerCase());
        setFormError(null);
      } else {
        setFormError(result.error || 'Registration failed. Please check your details.');
      }
      return;
    }

    // Step 1 Completed: Account created and signup verification dispatched.
    // Clear passwords from component state for security
    setPassword('');
    setConfirmPassword('');
    setRegisteredEmail(email.trim().toLowerCase());
    setOtpToken('');
    setOtpError(null);
    setResendSuccessMessage(null);
    setResendErrorMessage(null);
    setCooldown(60);
    setStep('otp');
  };

  // STEP 2: Submit 6-digit OTP for Signup Verification
  const handleVerifyOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setOtpError(null);
    setResendErrorMessage(null);

    const validation = verifyOtpSchema.safeParse({
      email: registeredEmail,
      token: otpToken,
    });

    if (!validation.success) {
      setOtpError(validation.error.errors[0]?.message || 'Please enter a valid 6-digit verification code');
      return;
    }

    setIsVerifying(true);
    const result = await verifySignupOtp({
      email: registeredEmail,
      token: otpToken.trim(),
    });
    setIsVerifying(false);

    if (!result.success) {
      setOtpError(result.error || 'Invalid or expired verification code. Please check your code or request a new one.');
      return;
    }

    // Verification successful: valid session established, user profile & roles loaded.
    // Redirect based on role intent or default dashboard
    const destination = roleIntent === 'customer' ? '/dashboard' : '/host/dashboard';
    navigate(destination, { replace: true });
  };

  // Dedicated Recovery Handler for Existing Accounts
  const handleResendForExisting = async (targetEmail: string) => {
    const normalized = targetEmail.trim().toLowerCase();
    setExistingAccountEmail(null);
    setFormError(null);
    setPassword('');
    setConfirmPassword('');
    setResendErrorMessage(null);
    setResendSuccessMessage(null);
    setOtpError(null);
    setOtpToken('');

    setIsResending(true);
    const resendRes = await resendSignupOtp(normalized);
    setIsResending(false);

    if (!resendRes.success) {
      if (
        resendRes.alreadyRegistered ||
        resendRes.error?.toLowerCase().includes('already verified') ||
        resendRes.error?.toLowerCase().includes('already confirmed')
      ) {
        setFormError('This email is already verified. Please sign in with your email and password.');
        setExistingAccountEmail(normalized);
      } else {
        setFormError(resendRes.error || 'Failed to dispatch verification code.');
      }
      return;
    }

    setRegisteredEmail(normalized);
    setCooldown(60);
    setResendSuccessMessage('A fresh 6-digit verification code has been dispatched to your email.');
    setStep('otp');
  };

  // Resend OTP Action
  const handleResendOtp = async () => {
    if (cooldown > 0 || isResending) return;

    setResendErrorMessage(null);
    setResendSuccessMessage(null);
    setOtpError(null);
    setIsResending(true);

    const result = await resendSignupOtp(registeredEmail);
    setIsResending(false);

    if (!result.success) {
      if (
        result.alreadyRegistered ||
        result.error?.toLowerCase().includes('already verified') ||
        result.error?.toLowerCase().includes('already confirmed')
      ) {
        setResendErrorMessage('This email is already verified. Please sign in using your password.');
      } else {
        setResendErrorMessage(result.error || 'Failed to resend verification code. Please wait a moment and try again.');
      }
      return;
    }

    setResendSuccessMessage('A fresh 6-digit verification code has been sent to your email.');
    setCooldown(60);
  };

  // Return to Form to correct email or details
  const handleChangeEmail = () => {
    setStep('form');
    setOtpToken('');
    setOtpError(null);
    setFormError(null);
    setExistingAccountEmail(null);
    setResendErrorMessage(null);
    setResendSuccessMessage(null);
  };

  // --------------------------------------------------------------------------
  // STEP 2 VIEW: 6-Digit OTP Verification Screen
  // --------------------------------------------------------------------------
  if (step === 'otp') {
    return (
      <div
        className="relative min-h-screen -mt-18 pt-24 pb-12 flex items-center justify-center px-4 bg-cover bg-[position:center_right] bg-no-repeat"
        style={{ backgroundImage: 'url(/images/keepspace-hero-bg.jpg)' }}
      >
        <div className="absolute inset-0 bg-stone-900/35 backdrop-blur-[3px]" />

        <div className="relative z-10 w-full max-w-md space-y-6">
          <div className="rounded-3xl border border-white/60 bg-white/95 backdrop-blur-md p-6 sm:p-9 shadow-2xl shadow-black/20 space-y-6">
            {/* Header */}
            <div className="text-center space-y-2">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-[#780000] shadow-xs">
                <ShieldCheck className="h-8 w-8" />
              </div>
              <h1 className="text-2xl font-black tracking-tight text-gray-900 sm:text-3xl">
                Verify Your Account
              </h1>
              <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                Enter the 6-digit verification code sent to your email to complete registration.
              </p>
            </div>

            {/* Email Address & Change Option */}
            <div className="flex items-center justify-between rounded-xl border border-gray-200/80 bg-gray-50/80 px-3.5 py-3 text-xs sm:text-sm">
              <div className="flex items-center gap-2 overflow-hidden">
                <Mail className="h-4 w-4 shrink-0 text-[#780000]" />
                <span className="font-bold text-gray-900 truncate" title={registeredEmail}>
                  {registeredEmail}
                </span>
              </div>
              <button
                type="button"
                onClick={handleChangeEmail}
                className="shrink-0 font-bold text-[#780000] hover:underline cursor-pointer ml-2 text-xs"
              >
                Change Email
              </button>
            </div>

            {/* Feedback Alerts */}
            {otpError && (
              <div className="flex items-center gap-2 rounded-xl bg-destructive/10 border border-destructive/20 p-3 text-xs text-destructive text-left">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{otpError}</span>
              </div>
            )}

            {resendErrorMessage && (
              <div className="flex items-center gap-2 rounded-xl bg-destructive/10 border border-destructive/20 p-3 text-xs text-destructive text-left">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{resendErrorMessage}</span>
              </div>
            )}

            {resendSuccessMessage && (
              <div className="flex items-center gap-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 p-3 text-xs text-emerald-800 text-left">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>{resendSuccessMessage}</span>
              </div>
            )}

            {/* OTP Verification Form */}
            <form onSubmit={handleVerifyOtpSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5 text-center">
                  6-Digit Verification Code
                </label>
                <div className="relative">
                  <KeyRound className="absolute left-3.5 top-3.5 h-4 w-4 text-gray-400" />
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    required
                    autoFocus
                    value={otpToken}
                    onChange={(e) => {
                      setOtpError(null);
                      setOtpToken(e.target.value.replace(/\D/g, '').slice(0, 6));
                    }}
                    placeholder="123456"
                    className="w-full text-center font-mono text-2xl tracking-[0.4em] font-bold rounded-xl border border-gray-200 bg-white py-3 pl-10 pr-4 text-gray-900 focus:border-[#780000] focus:outline-hidden focus:ring-1 focus:ring-[#780000]"
                  />
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={otpToken.length !== 6 || isVerifying}
                className="w-full flex items-center justify-center gap-2 rounded-full bg-[#780000] hover:bg-[#600000] py-3 text-xs sm:text-sm font-bold text-white shadow-md hover:shadow-lg transition-all disabled:opacity-50 cursor-pointer"
              >
                {isVerifying ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Verifying Code...</span>
                  </>
                ) : (
                  <>
                    <span>Verify & Activate Account</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            {/* Email Link & Spam Guidance */}
            <div className="rounded-xl border border-gray-100 bg-gray-50/70 p-3 text-xs text-gray-600 text-left space-y-1">
              <p className="leading-relaxed">
                Didn't see the code? Check your <strong className="font-semibold text-gray-800">Spam or Junk folder</strong>.
              </p>
              <p className="text-[11px] text-gray-500 leading-relaxed">
                If your confirmation email contains a link, you can also click <strong className="font-semibold text-gray-700">"Confirm email address"</strong> to activate.
              </p>
            </div>

            {/* Resend OTP Action with Cooldown */}
            <div>
              <button
                type="button"
                onClick={handleResendOtp}
                disabled={cooldown > 0 || isResending}
                className="w-full flex items-center justify-center gap-2 rounded-full border border-gray-300 hover:border-gray-400 bg-white hover:bg-gray-50 py-2.5 text-xs sm:text-sm font-bold text-gray-800 shadow-xs transition-all disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
              >
                {isResending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin text-[#780000]" />
                    <span>Sending Code...</span>
                  </>
                ) : cooldown > 0 ? (
                  <>
                    <RotateCw className="h-4 w-4 text-gray-400" />
                    <span>
                      Resend code in <span className="font-mono text-[#780000] font-bold">{cooldown}s</span>
                    </span>
                  </>
                ) : (
                  <>
                    <RotateCw className="h-4 w-4 text-[#780000]" />
                    <span>Resend Verification Code</span>
                  </>
                )}
              </button>
            </div>

            {/* Navigation Options */}
            <div className="pt-4 border-t border-gray-100 flex items-center justify-between text-xs text-gray-600">
              <button
                type="button"
                onClick={handleChangeEmail}
                className="inline-flex items-center gap-1 text-gray-600 hover:text-gray-900 font-semibold cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Edit Registration</span>
              </button>

              <Link
                to="/login"
                className="inline-flex items-center gap-1 text-[#780000] hover:underline font-bold"
              >
                <span>Back to Sign In</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // --------------------------------------------------------------------------
  // STEP 1 VIEW: Initial Registration Form
  // --------------------------------------------------------------------------
  return (
    <div
      className="relative min-h-screen -mt-18 pt-24 pb-12 flex items-center justify-center px-4 bg-cover bg-[position:center_right] bg-no-repeat"
      style={{ backgroundImage: 'url(/images/keepspace-hero-bg.jpg)' }}
    >
      <div className="absolute inset-0 bg-stone-900/35 backdrop-blur-[3px]" />

      <div className="relative z-10 w-full max-w-lg space-y-6">
        <div className="rounded-3xl border border-white/60 bg-white/95 backdrop-blur-md p-6 sm:p-9 shadow-2xl shadow-black/20 space-y-6">
          {/* Header */}
          <div className="text-center space-y-2">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-[#780000] shadow-xs">
              <KeepSpaceLogo className="h-9 w-9" />
            </div>
            <h1 className="text-2xl font-black tracking-tight text-gray-900 sm:text-3xl">
              Create Your Account
            </h1>
            <p className="text-xs sm:text-sm text-gray-500">
              Join KeepSpace to store, host, and manage spaces across India
            </p>
          </div>

          {/* Actionable Notice for Existing Accounts */}
          {existingAccountEmail && (
            <div className="rounded-2xl border border-amber-500/30 bg-amber-50/90 p-4 text-xs space-y-3">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="font-bold text-amber-900">An account with this email already exists</h4>
                  <p className="text-amber-800 leading-relaxed">
                    The email <span className="font-mono font-bold text-amber-950">{existingAccountEmail}</span> is already registered in KeepSpace.
                  </p>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-2 pt-1 border-t border-amber-200/60">
                <button
                  type="button"
                  onClick={() => handleResendForExisting(existingAccountEmail)}
                  className="flex-1 rounded-xl bg-[#780000] hover:bg-[#600000] text-white font-bold py-2 text-center transition-colors cursor-pointer"
                >
                  Verify Account with OTP
                </button>
                <Link
                  to="/login"
                  state={{ email: existingAccountEmail }}
                  className="flex-1 rounded-xl border border-amber-600/40 bg-white hover:bg-amber-100/50 text-amber-900 font-bold py-2 text-center transition-colors"
                >
                  Sign In with Password
                </Link>
              </div>
              <div className="text-center pt-1">
                <Link
                  to="/forgot-password"
                  state={{ email: existingAccountEmail }}
                  className="text-amber-700 hover:text-amber-900 hover:underline font-semibold text-[11px]"
                >
                  Forgot your password? Reset it here →
                </Link>
              </div>
            </div>
          )}

          {/* Form Level Error Message */}
          {formError && (
            <div className="flex items-center gap-2 rounded-xl bg-destructive/10 border border-destructive/20 p-3 text-xs text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleRegisterSubmit} className="space-y-4">
            {/* Account Role Intent Selection */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                I want to join as
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setRoleIntent('customer')}
                  className={`rounded-xl border p-2.5 text-center text-xs font-bold transition-all cursor-pointer ${
                    roleIntent === 'customer'
                      ? 'border-[#780000] bg-rose-50/60 text-[#780000] ring-1 ring-[#780000]'
                      : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300'
                  }`}
                >
                  Customer
                </button>
                <button
                  type="button"
                  onClick={() => setRoleIntent('host_individual')}
                  className={`rounded-xl border p-2.5 text-center text-xs font-bold transition-all cursor-pointer ${
                    roleIntent === 'host_individual'
                      ? 'border-[#780000] bg-rose-50/60 text-[#780000] ring-1 ring-[#780000]'
                      : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300'
                  }`}
                >
                  Home Host
                </button>
                <button
                  type="button"
                  onClick={() => setRoleIntent('host_business')}
                  className={`rounded-xl border p-2.5 text-center text-xs font-bold transition-all cursor-pointer ${
                    roleIntent === 'host_business'
                      ? 'border-[#780000] bg-rose-50/60 text-[#780000] ring-1 ring-[#780000]'
                      : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300'
                  }`}
                >
                  Commercial Host
                </button>
              </div>
            </div>

            {/* Full Name */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Full Name
              </label>
              <div className="relative">
                <User className="absolute left-3.5 top-3 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Aarav Patel"
                  className="w-full rounded-xl border border-gray-200 bg-white pl-10 pr-3.5 py-2.5 text-xs sm:text-sm text-gray-900 focus:border-[#780000] focus:outline-hidden focus:ring-1 focus:ring-[#780000]"
                />
              </div>
            </div>

            {/* Email Address */}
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
                  placeholder="aarav@example.in"
                  className="w-full rounded-xl border border-gray-200 bg-white pl-10 pr-3.5 py-2.5 text-xs sm:text-sm text-gray-900 focus:border-[#780000] focus:outline-hidden focus:ring-1 focus:ring-[#780000]"
                />
              </div>
              <p className="mt-1 text-[11px] text-gray-500">
                A 6-digit verification code will be sent to this email address to verify your account.
              </p>
            </div>

            {/* Phone Number (Optional) */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Phone Number (Optional)
              </label>
              <div className="relative">
                <Phone className="absolute left-3.5 top-3 h-4 w-4 text-gray-400" />
                <input
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="+91 9876543210"
                  className="w-full rounded-xl border border-gray-200 bg-white pl-10 pr-3.5 py-2.5 text-xs sm:text-sm text-gray-900 focus:border-[#780000] focus:outline-hidden focus:ring-1 focus:ring-[#780000]"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-gray-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 chars, 1 uppercase, 1 number"
                  className="w-full rounded-xl border border-gray-200 bg-white pl-10 pr-3.5 py-2.5 text-xs sm:text-sm text-gray-900 focus:border-[#780000] focus:outline-hidden focus:ring-1 focus:ring-[#780000]"
                />
              </div>
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-gray-400" />
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat your password"
                  className="w-full rounded-xl border border-gray-200 bg-white pl-10 pr-3.5 py-2.5 text-xs sm:text-sm text-gray-900 focus:border-[#780000] focus:outline-hidden focus:ring-1 focus:ring-[#780000]"
                />
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full flex items-center justify-center gap-2 rounded-full bg-[#780000] hover:bg-[#600000] py-3 text-xs sm:text-sm font-bold text-white shadow-md hover:shadow-lg transition-all disabled:opacity-50 cursor-pointer mt-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Creating Account...</span>
                </>
              ) : (
                <>
                  <span>Create Account & Verify OTP</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          {/* Footer Link */}
          <div className="text-center pt-2 border-t border-gray-100">
            <p className="text-xs text-gray-600">
              Already have an account?{' '}
              <Link to="/login" className="font-bold text-[#780000] hover:underline">
                Sign In
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
