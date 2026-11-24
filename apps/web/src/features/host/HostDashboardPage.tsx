import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { hostService, type FullHostProfile } from '../../services/hostService';
import { listingService, type ListingWithDetails } from '../../services/listingService';
import { KycStatusCard } from '../verification/KycStatusCard';
import {
  Box,
  PlusCircle,
  ShieldCheck,
  Edit,
  Eye,
  CheckCircle2,
  Clock,
  ShieldAlert,
  ArrowRight,
  TrendingUp,
  Maximize2,
  Layers,
  Star,
  Building2,
  Home,
  Inbox,
  Calendar,
} from 'lucide-react';

export function HostDashboardPage() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  const [hostProfile, setHostProfile] = useState<FullHostProfile | null>(null);
  const [listings, setListings] = useState<ListingWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [showKycDetails, setShowKycDetails] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (user?.id) {
      loadHostData();
    }
  }, [user?.id]);

  const loadHostData = async () => {
    try {
      setLoading(true);
      if (user?.id) {
        const host = await hostService.getHostProfile(user.id);
        setHostProfile(host);

        if (host?.hostProfile.id) {
          const hostListings = await listingService.getHostListings(host.hostProfile.id);
          setListings(hostListings);
        }
      }
    } catch (err: any) {
      console.error('Error loading host dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickPublish = async (listingId: string) => {
    try {
      setActionError(null);
      await listingService.publishListing(listingId);
      if (hostProfile?.hostProfile.id) {
        const updated = await listingService.getHostListings(hostProfile.hostProfile.id);
        setListings(updated);
      }
    } catch (err: any) {
      setActionError(err.message);
    }
  };

  const handleQuickUnpublish = async (listingId: string) => {
    try {
      setActionError(null);
      await listingService.unpublishListing(listingId);
      if (hostProfile?.hostProfile.id) {
        const updated = await listingService.getHostListings(hostProfile.hostProfile.id);
        setListings(updated);
      }
    } catch (err: any) {
      setActionError(err.message);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  // If user is not yet a registered host
  if (!hostProfile) {
    return (
      <div className="container mx-auto max-w-3xl px-4 py-16 space-y-8 text-center">
        <div className="rounded-2xl border border-border bg-card p-8 sm:p-12 space-y-6 shadow-sm">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary mx-auto">
            <Box className="h-8 w-8" />
          </div>
          <div className="space-y-2">
            <h1 className="text-3xl font-extrabold text-foreground">Welcome to KeepSpace Hosting</h1>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              You haven't registered as a host yet. Earn passive income by sharing unused storage space in your home or facility.
            </p>
          </div>
          <Link
            to="/host/onboarding"
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-8 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors shadow-sm"
          >
            <span>Start Host Onboarding</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  const { hostProfile: hp, businessProfile: bp } = hostProfile;
  const isKycVerified = hp.kyc_status === 'verified';
  const totalVolume = listings.reduce((acc, l) => acc + (l.total_volume_cuft || 0), 0);
  const totalArea = listings.reduce((acc, l) => acc + (l.total_area_sqft || 0), 0);
  const publishedCount = listings.filter((l) => l.status === 'published').length;

  return (
    <div className="container mx-auto max-w-6xl px-4 py-10 space-y-8">
      {/* Host Profile Header */}
      <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground text-xl font-black">
              {profile?.full_name?.slice(0, 1).toUpperCase() || 'H'}
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl font-bold text-foreground">
                  {bp?.business_name || profile?.full_name || 'Host Account'}
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary capitalize">
                  {hp.host_type === 'commercial' ? (
                    <Building2 className="h-3 w-3" />
                  ) : (
                    <Home className="h-3 w-3" />
                  )}
                  <span>{hp.host_type} Host</span>
                </span>
                {isKycVerified ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
                    <CheckCircle2 className="h-3 w-3" />
                    <span>KYC Verified</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2.5 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-300 border border-amber-500/20">
                    <Clock className="h-3 w-3" />
                    <span>KYC {hp.kyc_status}</span>
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground flex items-center gap-3">
                <span>Response Rate: {hp.response_rate_percent}%</span>
                <span>•</span>
                <span className="inline-flex items-center gap-1">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  <strong>{hp.rating_average.toFixed(1)}</strong> ({hp.total_reviews} reviews)
                </span>
              </p>
            </div>
          </div>

          {/* Quick CTA */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowKycDetails(!showKycDetails)}
              className="rounded-lg border border-border bg-background px-4 py-2.5 text-xs font-medium text-foreground hover:bg-muted transition-colors"
            >
              {showKycDetails ? 'Hide Verification Details' : 'View KYC Status'}
            </button>
            <Link
              to="/host/listings/new"
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-5 py-2.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors shadow-xs"
            >
              <PlusCircle className="h-4 w-4" />
              <span>Add Storage Space</span>
            </Link>
          </div>
        </div>

        {/* Expandable KYC Card */}
        {showKycDetails && (
          <div className="mt-6 pt-6 border-t border-border">
            <KycStatusCard
              kycStatus={hp.kyc_status}
              rejectionReason={hp.kyc_rejection_reason}
              userId={user?.id || ''}
              hostProfileId={hp.id}
              onRefresh={loadHostData}
            />
          </div>
        )}
      </div>

      {actionError && (
        <div className="rounded-xl border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive flex items-center gap-3">
          <ShieldAlert className="h-5 w-5 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Metrics Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-1">
          <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
            Total Listings
          </span>
          <div className="flex items-baseline justify-between">
            <p className="text-2xl font-black text-foreground">{listings.length}</p>
            <span className="text-xs text-muted-foreground">{publishedCount} published</span>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-1">
          <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
            Total Capacity
          </span>
          <div className="flex items-baseline justify-between">
            <p className="text-2xl font-black text-foreground">{totalVolume.toLocaleString()}</p>
            <span className="text-xs text-muted-foreground">cu. ft.</span>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-1">
          <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
            Total Floor Area
          </span>
          <div className="flex items-baseline justify-between">
            <p className="text-2xl font-black text-foreground">{totalArea.toLocaleString()}</p>
            <span className="text-xs text-muted-foreground">sq. ft.</span>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-1">
          <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
            Payments Status
          </span>
          <div className="flex items-baseline justify-between">
            <p className="text-xs font-semibold text-brand-blue">Stage 4: Inquiries Active</p>
            <span className="text-[10px] text-muted-foreground">Checkout deferred</span>
          </div>
        </div>
      </div>

      {/* Booking Management & Availability Banner */}
      <div className="rounded-2xl border border-rose-200/70 bg-gradient-to-r from-rose-50/70 via-white to-amber-50/40 p-6 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Inbox className="h-5 w-5 text-[#780000]" />
            <h3 className="text-base font-bold text-gray-900">Host Booking Management</h3>
            <span className="rounded-full bg-[#780000]/10 text-[#780000] border border-[#780000]/20 px-2 py-0.2 text-[10px] font-bold">
              Stage 6
            </span>
          </div>
          <p className="text-xs text-gray-600 max-w-xl">
            Review incoming customer booking requests, accept or decline reservations, and configure space blackout dates.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Link
            to="/host/availability"
            className="inline-flex items-center gap-1.5 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition-colors shadow-2xs"
          >
            <Calendar className="h-4 w-4 text-gray-500" />
            <span>Availability Calendar</span>
          </Link>
          <Link
            to="/host/bookings"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#780000] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#600000] transition-colors shadow-2xs"
          >
            <Inbox className="h-4 w-4" />
            <span>Manage Bookings</span>
          </Link>
        </div>
      </div>

      {/* Listings Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-foreground">Your Storage Listings</h2>
          <Link
            to="/host/listings/new"
            className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            <span>Create Listing</span>
          </Link>
        </div>

        {listings.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-border bg-card p-12 text-center space-y-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary mx-auto">
              <Box className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <h3 className="font-bold text-base text-foreground">No listings created yet</h3>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                Ready to earn? Describe your space, upload photos, and set your daily and monthly rental rates.
              </p>
            </div>
            <Link
              to="/host/listings/new"
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-2.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors shadow-xs"
            >
              <PlusCircle className="h-4 w-4" />
              <span>Create Your First Listing</span>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {listings.map((l) => {
              const coverImg =
                l.images?.find((img) => img.is_cover)?.image_url ||
                l.images?.[0]?.image_url ||
                '';
              const monthlyRate = l.rates ? Math.round(l.rates.monthly_rate_paise / 100) : 0;
              const dailyRate = l.rates ? Math.round(l.rates.daily_rate_paise / 100) : 0;

              return (
                <div
                  key={l.id}
                  className="rounded-2xl border border-border bg-card overflow-hidden shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow"
                >
                  <div>
                    {/* Image Header */}
                    <div className="relative aspect-16/9 bg-muted/40 overflow-hidden">
                      {coverImg ? (
                        <img
                          src={coverImg}
                          alt={l.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="h-full w-full flex items-center justify-center text-muted-foreground text-xs font-medium">
                          No photos uploaded yet
                        </div>
                      )}

                      {/* Status chip */}
                      <div className="absolute top-3 left-3">
                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider backdrop-blur-md shadow-xs ${
                            l.status === 'published'
                              ? 'bg-emerald-600 text-white'
                              : l.status === 'draft'
                              ? 'bg-amber-600 text-white'
                              : 'bg-slate-700 text-white'
                          }`}
                        >
                          {l.status}
                        </span>
                      </div>

                      <div className="absolute top-3 right-3">
                        <span className="rounded-md bg-background/90 px-2 py-0.5 text-[10px] font-semibold text-foreground backdrop-blur-md">
                          {l.category?.name || l.storage_type}
                        </span>
                      </div>
                    </div>

                    {/* Listing Content */}
                    <div className="p-5 space-y-3">
                      <div>
                        <h3 className="font-bold text-base text-foreground line-clamp-1">{l.title}</h3>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {l.city}, {l.state} • {l.postal_code}
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground py-2 border-y border-border">
                        <div>
                          <span className="block text-[10px] uppercase font-bold text-foreground">
                            Volume / Area
                          </span>
                          <span>{l.total_volume_cuft} cu.ft / {l.total_area_sqft} sq.ft</span>
                        </div>
                        <div>
                          <span className="block text-[10px] uppercase font-bold text-foreground">
                            Rates
                          </span>
                          <span className="font-medium text-foreground">
                            ₹{monthlyRate.toLocaleString()}/mo
                          </span>{' '}
                          <span className="text-[10px]">(₹{dailyRate}/day)</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Actions Bar */}
                  <div className="p-4 bg-muted/20 border-t border-border flex items-center justify-between gap-2">
                    <Link
                      to={`/host/listings/${l.id}/edit`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted transition-colors"
                    >
                      <Edit className="h-3.5 w-3.5" />
                      <span>Edit & Photos</span>
                    </Link>

                    <div className="flex items-center gap-1.5">
                      {l.status === 'published' ? (
                        <>
                          <Link
                            to={`/listings/${l.id}`}
                            target="_blank"
                            className="p-1.5 rounded-lg border border-border bg-card text-foreground hover:bg-muted"
                            title="Preview Public Listing"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleQuickUnpublish(l.id)}
                            className="rounded-lg border border-border bg-card px-2.5 py-1.5 text-[11px] font-medium text-muted-foreground hover:text-foreground"
                          >
                            Unpublish
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleQuickPublish(l.id)}
                          className="rounded-lg bg-primary px-3 py-1.5 text-[11px] font-semibold text-primary-foreground hover:bg-primary/90 shadow-xs"
                        >
                          Publish
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
