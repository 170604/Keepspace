import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  marketplaceService,
  type PublicListingDetail,
} from '../../services/marketplaceService';
import { BookingForm } from '../bookings';
import {
  MapPin,
  ShieldCheck,
  Box,
  Maximize2,
  Clock,
  Star,
  CheckCircle2,
  ArrowLeft,
  Lock,
  Sparkles,
  Info,
  Calendar,
  IndianRupee,
  User,
  AlertCircle,
} from 'lucide-react';

export function ListingDetailPage() {
  const { id } = useParams<{ id: string }>();

  const [listing, setListing] = useState<PublicListingDetail | null>(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      loadListing(id);
    }
  }, [id]);

  const loadListing = async (listingId: string) => {
    try {
      setLoading(true);
      setErrorMsg(null);
      const data = await marketplaceService.getPublicListingDetail(listingId);
      setListing(data);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load listing details.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (errorMsg || !listing) {
    return (
      <div className="container mx-auto max-w-md px-4 py-16 text-center space-y-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive mx-auto">
          <AlertCircle className="h-6 w-6" />
        </div>
        <h2 className="text-xl font-bold text-foreground">Listing Unavailable</h2>
        <p className="text-xs text-muted-foreground">{errorMsg || 'The requested listing could not be found.'}</p>
        <Link
          to="/browse"
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Browse Available Spaces</span>
        </Link>
      </div>
    );
  }

  const images = listing.images || [];
  const currentImage = images[activeImageIndex]?.image_url || '';

  return (
    <div className="container mx-auto max-w-6xl px-4 py-8 space-y-8">
      {/* Top Breadcrumb */}
      <div>
        <Link
          to="/browse"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Marketplace</span>
        </Link>
      </div>

      {/* Main Title Header */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary capitalize">
            {listing.category?.name || listing.storage_type}
          </span>
          <span className="rounded-md bg-muted px-2.5 py-0.5 text-xs font-semibold text-muted-foreground capitalize">
            {listing.storage_type.replace('_', ' ')}
          </span>
          {listing.is_featured && (
            <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/10 px-2.5 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
              <Sparkles className="h-3 w-3" />
              <span>Featured</span>
            </span>
          )}
        </div>

        <h1 className="text-2xl font-black text-foreground sm:text-4xl">
          {listing.title}
        </h1>

        {/* Pricing Highlights */}
        {listing.rates && (
          <div className="flex items-baseline gap-2 py-1">
            <span className="text-3xl font-black text-[#780000]">
              ₹{Math.round(listing.rates.monthly_rate_paise / 100).toLocaleString('en-IN')}
            </span>
            <span className="text-sm font-semibold text-gray-500">/ month</span>
            {listing.rates.daily_rate_paise && (
              <span className="text-xs text-gray-400 font-medium">
                • ₹{Math.round(listing.rates.daily_rate_paise / 100).toLocaleString('en-IN')} / day
              </span>
            )}
            {listing.rates.security_deposit_paise ? (
              <span className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 rounded-full font-medium ml-2">
                Deposit: ₹{Math.round(listing.rates.security_deposit_paise / 100).toLocaleString('en-IN')}
              </span>
            ) : null}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1 text-foreground font-medium">
            <MapPin className="h-3.5 w-3.5 text-primary shrink-0" />
            <span>
              {listing.city}, {listing.state} • {listing.postal_code}
            </span>
          </span>
          <span className="text-[11px] bg-brand-blue/10 text-brand-blue px-2 py-0.5 rounded font-mono">
            ~1km Obfuscated Zone (Privacy Protected)
          </span>
        </div>
      </div>

      {/* Photo Gallery Grid */}
      <div className="space-y-3">
        <div className="relative aspect-16/9 sm:aspect-21/9 max-h-[500px] w-full rounded-2xl bg-muted/30 overflow-hidden border border-border shadow-xs">
          {currentImage ? (
            <img
              src={currentImage}
              alt={listing.title}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="h-full w-full flex items-center justify-center text-muted-foreground text-sm font-medium">
              Verified KeepSpace Storage Facility
            </div>
          )}
        </div>

        {images.length > 1 && (
          <div className="flex items-center gap-3 overflow-x-auto pb-2 scrollbar-none">
            {images.map((img, idx) => (
              <button
                type="button"
                key={img.id}
                onClick={() => setActiveImageIndex(idx)}
                className={`relative aspect-4/3 w-24 shrink-0 rounded-xl overflow-hidden border-2 transition-all ${
                  activeImageIndex === idx
                    ? 'border-primary ring-2 ring-primary/20'
                    : 'border-border opacity-70 hover:opacity-100'
                }`}
              >
                <img
                  src={img.image_url}
                  alt={`Thumbnail ${idx + 1}`}
                  className="h-full w-full object-cover"
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Main Content & Reservation Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column (8 cols): Specifications & Details */}
        <div className="lg:col-span-8 space-y-8">
          {/* Capacity & Key Specs */}
          <div className="rounded-2xl border border-border bg-card p-6 shadow-xs">
            <h2 className="text-base font-bold text-foreground mb-4">Space Specifications</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
              <div className="p-4 rounded-xl bg-muted/30 space-y-1">
                <Box className="h-5 w-5 text-primary mx-auto" />
                <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                  Total Volume
                </span>
                <span className="text-base font-black text-foreground">
                  {listing.total_volume_cuft} <span className="text-xs font-normal">cu. ft.</span>
                </span>
              </div>

              <div className="p-4 rounded-xl bg-muted/30 space-y-1">
                <Maximize2 className="h-5 w-5 text-primary mx-auto" />
                <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                  Floor Area
                </span>
                <span className="text-base font-black text-foreground">
                  {listing.total_area_sqft} <span className="text-xs font-normal">sq. ft.</span>
                </span>
              </div>

              <div className="p-4 rounded-xl bg-muted/30 space-y-1">
                <Maximize2 className="h-5 w-5 text-primary mx-auto" />
                <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                  Ceiling Height
                </span>
                <span className="text-base font-black text-foreground">
                  {listing.ceiling_height_ft || 8} <span className="text-xs font-normal">ft.</span>
                </span>
              </div>

              <div className="p-4 rounded-xl bg-muted/30 space-y-1">
                <Clock className="h-5 w-5 text-primary mx-auto" />
                <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                  Access Hours
                </span>
                <span className="text-xs font-bold text-foreground capitalize">
                  {listing.access_type.replace('_', ' ')}
                </span>
              </div>
            </div>
          </div>

          {/* Detailed Description */}
          <div className="rounded-2xl border border-border bg-card p-6 shadow-xs space-y-3">
            <h2 className="text-base font-bold text-foreground">About This Space</h2>
            <p className="text-sm text-foreground/90 leading-relaxed whitespace-pre-line">
              {listing.description}
            </p>
          </div>

          {/* Security & Amenities */}
          <div className="rounded-2xl border border-border bg-card p-6 shadow-xs space-y-6">
            <div className="space-y-3">
              <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                <Lock className="h-4 w-4 text-primary" />
                <span>Security & Safety Measures</span>
              </h2>
              {listing.security_features.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {listing.security_features.map((feat) => (
                    <span
                      key={feat}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-primary/20 bg-primary/5 px-3 py-1.5 text-xs font-medium text-foreground"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
                      <span>{feat}</span>
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">Standard residential lock and key.</p>
              )}
            </div>

            <div className="space-y-3 border-t border-border pt-4">
              <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-secondary" />
                <span>Amenities & Facility Features</span>
              </h2>
              {listing.amenities.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {listing.amenities.map((amenity) => (
                    <span
                      key={amenity}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-secondary/20 bg-secondary/5 px-3 py-1.5 text-xs font-medium text-foreground"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-secondary" />
                      <span>{amenity}</span>
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">Standard ground floor access.</p>
              )}
            </div>
          </div>

          {/* Host Profile Card */}
          {listing.host && (
            <div className="rounded-2xl border border-border bg-card p-6 shadow-xs space-y-4">
              <h2 className="text-base font-bold text-foreground">Storage Host</h2>
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary font-bold text-lg">
                  {listing.host.fullName.slice(0, 1).toUpperCase()}
                </div>
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-sm text-foreground">{listing.host.fullName}</h3>
                    {listing.host.isVerified && (
                      <span className="inline-flex items-center gap-1 rounded bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" />
                        <span>Verified</span>
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    <span className="font-semibold text-foreground">
                      {listing.host.ratingAverage.toFixed(1)}
                    </span>
                    <span>({listing.host.totalReviews} reviews)</span>
                  </div>
                </div>
              </div>

              {listing.host.bio && (
                <p className="text-xs text-muted-foreground italic border-t border-border pt-3">
                  "{listing.host.bio}"
                </p>
              )}
            </div>
          )}

          {/* Location Privacy Callout */}
          <div className="rounded-2xl border border-brand-blue/30 bg-brand-blue/5 p-5 flex items-start gap-3">
            <Info className="h-5 w-5 text-brand-blue shrink-0 mt-0.5" />
            <div className="text-xs text-brand-navy space-y-1">
              <h4 className="font-bold">KeepSpace Location Privacy Guarantee</h4>
              <p>
                To safeguard host premises, exact street addresses and apartment numbers are withheld until a reservation is confirmed. The map area indicates an approximate 1 km neighborhood radius in {listing.city}.
              </p>
            </div>
          </div>
        </div>

        {/* Right Column (4 cols): Sticky Customer Booking Card */}
        <div className="lg:col-span-4 sticky top-24 space-y-4">
          <BookingForm
            listingId={listing.id}
            listingTitle={listing.title}
            totalVolumeCuft={Number(listing.total_volume_cuft || 0)}
            totalAreaSqft={Number(listing.total_area_sqft || 0)}
            rates={listing.rates}
            hostVerified={listing.host?.isVerified ?? true}
          />
        </div>
      </div>
    </div>
  );
}
