import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { listingService, type ListingWithDetails } from '../../services/listingService';
import { marketplaceService, type CategoryRow } from '../../services/marketplaceService';
import { ListingImageUploader } from './ListingImageUploader';
import {
  type StorageType,
  type AccessType,
  COMMON_SECURITY_FEATURES,
  COMMON_AMENITIES,
} from '@keepspace/shared';
import {
  Box,
  MapPin,
  IndianRupee,
  ShieldCheck,
  ArrowLeft,
  AlertCircle,
  Maximize2,
  CheckCircle2,
  Eye,
  Archive,
  Send,
  Loader2,
} from 'lucide-react';

export function EditListingPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [listing, setListing] = useState<ListingWithDetails | null>(null);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Editable Form State
  const [formData, setFormData] = useState({
    categoryId: '',
    title: '',
    description: '',
    storageType: 'room' as StorageType,
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: '',
    postalCode: '',
    totalVolumeCuft: 0,
    totalAreaSqft: 0,
    ceilingHeightFt: 0,
    accessType: 'business_hours' as AccessType,
    securityFeatures: [] as string[],
    amenities: [] as string[],
    dailyRateRupees: 0,
    monthlyRateRupees: 0,
    securityDepositRupees: 0,
    minimumDurationDays: 1,
  });

  useEffect(() => {
    if (id) {
      loadListingData(id);
    }
  }, [id]);

  const loadListingData = async (listingId: string) => {
    try {
      setLoading(true);
      setErrorMsg(null);
      const data = await listingService.getListingById(listingId);
      setListing(data);

      const cats = await marketplaceService.getCategories();
      setCategories(cats);

      // Populate form
      setFormData({
        categoryId: data.category_id,
        title: data.title,
        description: data.description,
        storageType: data.storage_type,
        addressLine1: data.address_line1,
        addressLine2: data.address_line2 || '',
        city: data.city,
        state: data.state,
        postalCode: data.postal_code,
        totalVolumeCuft: data.total_volume_cuft,
        totalAreaSqft: data.total_area_sqft,
        ceilingHeightFt: data.ceiling_height_ft || 0,
        accessType: data.access_type,
        securityFeatures: data.security_features || [],
        amenities: data.amenities || [],
        dailyRateRupees: data.rates ? Math.round(data.rates.daily_rate_paise / 100) : 0,
        monthlyRateRupees: data.rates ? Math.round(data.rates.monthly_rate_paise / 100) : 0,
        securityDepositRupees: data.rates ? Math.round(data.rates.security_deposit_paise / 100) : 0,
        minimumDurationDays: data.rates?.minimum_duration_days || 1,
      });
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load listing details');
    } finally {
      setLoading(false);
    }
  };

  const toggleFeature = (feature: string, list: string[], key: 'securityFeatures' | 'amenities') => {
    if (list.includes(feature)) {
      setFormData((prev) => ({ ...prev, [key]: list.filter((f) => f !== feature) }));
    } else {
      setFormData((prev) => ({ ...prev, [key]: [...list, feature] }));
    }
  };

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;

    try {
      setSaving(true);
      setErrorMsg(null);
      setSuccessMsg(null);

      const updated = await listingService.updateListing(id, {
        categoryId: formData.categoryId,
        title: formData.title,
        description: formData.description,
        storageType: formData.storageType,
        addressLine1: formData.addressLine1,
        addressLine2: formData.addressLine2 || null,
        city: formData.city,
        state: formData.state,
        postalCode: formData.postalCode,
        totalVolumeCuft: Number(formData.totalVolumeCuft),
        totalAreaSqft: Number(formData.totalAreaSqft),
        ceilingHeightFt: formData.ceilingHeightFt ? Number(formData.ceilingHeightFt) : null,
        accessType: formData.accessType,
        securityFeatures: formData.securityFeatures,
        amenities: formData.amenities,
        dailyRatePaise: Math.round(Number(formData.dailyRateRupees) * 100),
        monthlyRatePaise: Math.round(Number(formData.monthlyRateRupees) * 100),
        securityDepositPaise: Math.round(Number(formData.securityDepositRupees) * 100),
        minimumDurationDays: Number(formData.minimumDurationDays),
      });

      setListing(updated);
      setSuccessMsg('Listing details saved successfully.');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to save listing updates');
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    if (!id) return;
    try {
      setPublishing(true);
      setErrorMsg(null);
      setSuccessMsg(null);

      await listingService.publishListing(id);
      await loadListingData(id);
      setSuccessMsg('Listing published successfully! It is now active on the public marketplace.');
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setPublishing(false);
    }
  };

  const handleUnpublish = async () => {
    if (!id) return;
    try {
      setPublishing(true);
      setErrorMsg(null);
      await listingService.unpublishListing(id);
      await loadListingData(id);
      setSuccessMsg('Listing has been unlisted from public search.');
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setPublishing(false);
    }
  };

  const handleArchive = async () => {
    if (!id || !confirm('Are you sure you want to archive this listing?')) return;
    try {
      await listingService.archiveListing(id);
      navigate('/host/dashboard');
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="container mx-auto max-w-md px-4 py-16 text-center space-y-4">
        <h2 className="text-xl font-bold text-foreground">Listing Not Found</h2>
        <p className="text-xs text-muted-foreground">The listing you requested could not be located.</p>
        <Link to="/host/dashboard" className="inline-block rounded-md bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground">
          Return to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-4xl px-4 py-10 space-y-8">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <Link
            to="/host/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground mb-1"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Host Dashboard</span>
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-foreground sm:text-3xl">{listing.title}</h1>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider ${
                listing.status === 'published'
                  ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20'
                  : listing.status === 'draft'
                  ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20'
                  : 'bg-muted text-muted-foreground border border-border'
              }`}
            >
              {listing.status}
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {listing.status === 'published' ? (
            <>
              <Link
                to={`/listings/${listing.id}`}
                target="_blank"
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 py-2 text-xs font-medium text-foreground hover:bg-muted transition-colors shadow-xs"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>View Public Page</span>
              </Link>
              <button
                type="button"
                onClick={handleUnpublish}
                disabled={publishing}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 py-2 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
              >
                <span>Unpublish</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handlePublish}
              disabled={publishing}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors shadow-xs"
            >
              {publishing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              <span>Publish to Marketplace</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleArchive}
            className="inline-flex items-center gap-1 rounded-lg border border-destructive/20 p-2 text-xs font-medium text-destructive hover:bg-destructive/10 transition-colors"
            title="Archive Listing"
          >
            <Archive className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive flex items-center gap-3">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-700 dark:text-emerald-300 flex items-center gap-3">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Photo Management Section */}
      <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-sm">
        <ListingImageUploader
          listingId={listing.id}
          userId={user?.id || ''}
          images={listing.images || []}
          onImagesChange={(updatedImages) =>
            setListing((prev) => (prev ? { ...prev, images: updatedImages } : prev))
          }
        />
      </div>

      {/* Listing Details Form */}
      <form onSubmit={handleSaveDetails} className="space-y-8">
        <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 space-y-4 shadow-sm">
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            <Box className="h-5 w-5 text-primary" />
            <span>Edit Listing Details</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Storage Category
              </label>
              <select
                required
                value={formData.categoryId}
                onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Storage Type
              </label>
              <select
                required
                value={formData.storageType}
                onChange={(e) => setFormData({ ...formData, storageType: e.target.value as StorageType })}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary"
              >
                <option value="room">Spare Room / Dedicated Room</option>
                <option value="garage">Garage / Outbuilding</option>
                <option value="warehouse">Warehouse Facility</option>
                <option value="basement">Basement Storage</option>
                <option value="closet">Closet / Small Storage Locker</option>
                <option value="commercial_unit">Commercial Self-Storage Unit</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">
              Title
            </label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">
              Description
            </label>
            <textarea
              required
              rows={4}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Volume (cu. ft.)
              </label>
              <input
                type="number"
                required
                min={1}
                value={formData.totalVolumeCuft}
                onChange={(e) => setFormData({ ...formData, totalVolumeCuft: Number(e.target.value) })}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Floor Area (sq. ft.)
              </label>
              <input
                type="number"
                required
                min={1}
                value={formData.totalAreaSqft}
                onChange={(e) => setFormData({ ...formData, totalAreaSqft: Number(e.target.value) })}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Ceiling Height (ft.)
              </label>
              <input
                type="number"
                step="0.5"
                min={4}
                max={50}
                value={formData.ceilingHeightFt}
                onChange={(e) => setFormData({ ...formData, ceilingHeightFt: Number(e.target.value) })}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary font-mono"
              />
            </div>
          </div>
        </div>

        {/* Pricing */}
        <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 space-y-4 shadow-sm">
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            <IndianRupee className="h-5 w-5 text-primary" />
            <span>Rental Pricing (INR ₹)</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Daily Rate (₹)
              </label>
              <input
                type="number"
                min={0}
                value={formData.dailyRateRupees}
                onChange={(e) => setFormData({ ...formData, dailyRateRupees: Number(e.target.value) })}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Monthly Rate (₹)
              </label>
              <input
                type="number"
                min={100}
                value={formData.monthlyRateRupees}
                onChange={(e) => setFormData({ ...formData, monthlyRateRupees: Number(e.target.value) })}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Security Deposit (₹)
              </label>
              <input
                type="number"
                min={0}
                value={formData.securityDepositRupees}
                onChange={(e) => setFormData({ ...formData, securityDepositRupees: Number(e.target.value) })}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Min Days
              </label>
              <input
                type="number"
                min={1}
                max={365}
                value={formData.minimumDurationDays}
                onChange={(e) => setFormData({ ...formData, minimumDurationDays: Number(e.target.value) })}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary font-mono"
              />
            </div>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-8 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors shadow-sm"
          >
            <span>{saving ? 'Saving Changes...' : 'Save Listing Details'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
