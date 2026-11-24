import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { User, Phone, Mail, ShieldCheck, CheckCircle2, AlertCircle, Loader2, Award, Building2, ArrowRight } from 'lucide-react';
import { updateProfileSchema } from '@keepspace/shared';

export function ProfilePage() {
  const { profile, roles, isHost, updateProfile, refreshProfileAndRoles } = useAuth();

  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [phoneNumber, setPhoneNumber] = useState(profile?.phone_number || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url || '');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '');
      setPhoneNumber(profile.phone_number || '');
      setBio(profile.bio || '');
      setAvatarUrl(profile.avatar_url || '');
    }
  }, [profile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const validation = updateProfileSchema.safeParse({
      fullName,
      phoneNumber,
      bio,
      avatarUrl,
    });

    if (!validation.success) {
      setErrorMessage(validation.error.errors[0]?.message || 'Validation failed');
      return;
    }

    setIsSubmitting(true);
    const result = await updateProfile({
      fullName,
      phoneNumber,
      bio,
      avatarUrl,
    });
    setIsSubmitting(false);

    if (!result.success) {
      setErrorMessage(result.error || 'Failed to update profile.');
      return;
    }

    setSuccessMessage('Profile updated successfully.');
    await refreshProfileAndRoles();
  };

  return (
    <div className="container mx-auto max-w-4xl px-4 py-10 space-y-8">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-extrabold text-foreground">Profile & Account Settings</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage your personal details, contact information, and verified marketplace credentials
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Left Column: Account Verification & Roles */}
        <div className="space-y-6">
          {/* Identity Card */}
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm text-center">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-primary/10 text-primary font-bold text-2xl border-2 border-primary/20 overflow-hidden mb-4">
              {profile?.avatar_url ? (
                <img src={profile.avatar_url} alt={profile.full_name} className="h-full w-full object-cover" />
              ) : (
                fullName.slice(0, 2).toUpperCase() || 'KS'
              )}
            </div>

            <h2 className="font-bold text-lg text-foreground">{profile?.full_name || 'KeepSpace User'}</h2>
            <p className="text-xs text-muted-foreground break-all">{profile?.email}</p>

            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>{profile?.is_verified ? 'Verified Identity' : 'Standard Member'}</span>
            </div>
          </div>

          {/* Database-Backed Roles */}
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <Award className="h-5 w-5 text-primary" />
              <h3 className="font-semibold text-sm text-foreground">Database Roles</h3>
            </div>
            <p className="text-xs text-muted-foreground">
              Roles are authorized directly by PostgreSQL Row Level Security policies.
            </p>

            <div className="flex flex-wrap gap-2">
              {roles.map((role) => (
                <span
                  key={role}
                  className="rounded-md border border-border bg-muted/80 px-2.5 py-1 text-xs font-mono font-medium text-foreground"
                >
                  {role}
                </span>
              ))}
            </div>
          </div>

          {/* Host Conversion Entry Point (Only displayed for users who do not have the host role) */}
          {!isHost && (
            <div className="rounded-xl border border-rose-200/80 bg-rose-50/60 p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#780000] text-white shadow-xs">
                  <Building2 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-gray-900 leading-snug">
                    Want to rent out your space?
                  </h3>
                  <p className="text-xs text-gray-600">Become a KeepSpace host</p>
                </div>
              </div>
              <p className="text-xs text-gray-600 leading-relaxed">
                Turn your unused room, garage or storage space into extra income.
              </p>
              <Link
                to="/host/onboarding"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#780000] hover:bg-[#600000] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition-colors"
              >
                <span>Become a Host</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </div>

        {/* Right Column: Editable Profile Form */}
        <div className="md:col-span-2">
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm sm:p-8">
            <h3 className="font-semibold text-lg text-foreground mb-6">Personal Information</h3>

            {errorMessage && (
              <div className="mb-4 flex items-center gap-2 rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {successMessage && (
              <div className="mb-4 flex items-center gap-2 rounded-md bg-emerald-500/10 p-3 text-sm text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{successMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Full Name */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                  Full Name
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full rounded-md border border-input bg-background pl-10 pr-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>

              {/* Email (Read Only) */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                  Email Address (Primary Identity)
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <input
                    type="email"
                    disabled
                    value={profile?.email || ''}
                    className="w-full rounded-md border border-input bg-muted/50 pl-10 pr-3 py-2 text-sm text-muted-foreground cursor-not-allowed"
                  />
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Email address cannot be modified directly. Contact platform support for updates.
                </p>
              </div>

              {/* Phone Number */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                  Phone Number
                </label>
                <div className="relative">
                  <Phone className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <input
                    type="tel"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="9876543210"
                    className="w-full rounded-md border border-input bg-background pl-10 pr-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>

              {/* Bio */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                  Bio / Host Introduction
                </label>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Tell storage renters or hosts about yourself..."
                  className="w-full rounded-md border border-input bg-background p-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center justify-center gap-2 rounded-md bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground shadow hover:bg-primary/90 transition-colors disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Saving Changes...</span>
                    </>
                  ) : (
                    <span>Save Changes</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
