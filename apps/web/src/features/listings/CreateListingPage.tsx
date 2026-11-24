import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { hostService, type FullHostProfile } from '../../services/hostService';
import { listingService } from '../../services/listingService';
import { marketplaceService, type CategoryRow } from '../../services/marketplaceService';
import {
  createListingSchema,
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
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  Maximize2,
  Lock,
} from 'lucide-react';

// Preset locations for quick coordinate entry
const PRESET_CITIES = [
  { name: 'Bengaluru (Koramangala)', city: 'Bengaluru', state: 'Karnataka', pin: '560034', lat: 12.9352, lng: 77.6245 },
  { name: 'Bengaluru (Indiranagar)', city: 'Bengaluru', state: 'Karnataka', pin: '560038', lat: 12.9784, lng: 77.6408 },
  { name: 'Mumbai (Andheri East)', city: 'Mumbai', state: 'Maharashtra', pin: '400069', lat: 19.1136, lng: 72.8697 },
  { name: 'Delhi NCR (Gurugram Sec 29)', city: 'Gurugram', state: 'Haryana', pin: '122002', lat: 28.4682, lng: 77.0637 },
  { name: 'Hyderabad (Hitec City)', city: 'Hyderabad', state: 'Telangana', pin: '500081', lat: 17.4435, lng: 78.3772 },
  { name: 'Pune (Viman Nagar)', city: 'Pune', state: 'Maharashtra', pin: '411014', lat: 18.5679, lng: 73.9143 },
];

export function CreateListingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [hostProfile, setHostProfile] = useState<FullHostProfile | null>(null);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    categoryId: '',
    title: '',
    description: '',
    storageType: 'room' as StorageType,
    addressLine1: '',
    addressLine2: '',
    city: 'Bengaluru',
    state: 'Karnataka',
    postalCode: '560034',
    latitude: 12.9352,
    longitude: 77.6245,
    totalVolumeCuft: 500,
    totalAreaSqft: 60,
    ceilingHeightFt: 8.5,
    accessType: 'business_hours' as AccessType,
    securityFeatures: ['24/7 CCTV Surveillance'] as string[],
    amenities: ['Ground Floor / Drive-up Access'] as string[],
    dailyRateRupees: 200,
    monthlyRateRupees: 4500,
    securityDepositRupees: 5000,
    minimumDurationDays: 7,
  });

  useEffect(() => {
    loadInitialData();
  }, [user?.id]);

  const loadInitialData = async () => {
    try {
      setLoading(true);
      if (user?.id) {
        const host = await hostService.getHostProfile(user.id);
        setHostProfile(host);
      }
      const cats = await marketplaceService.getCategories();
      setCategories(cats);
      if (cats.length > 0) {
        setFormData((prev) => ({ ...prev, categoryId: cats[0].id }));
      }
    } catch (err: any) {
      console.error('Failed to load initial data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleApplyPreset = (preset: (typeof PRESET_CITIES)[0]) => {
    setFormData((prev) => ({
      ...prev,
      city: preset.city,
      state: preset.state,
      postalCode: preset.pin,
      latitude: preset.lat,
      longitude: preset.lng,
    }));
  };

  const toggleFeature = (feature: string, list: string[], key: 'securityFeatures' | 'amenities') => {
    if (list.includes(feature)) {
      setFormData((prev) => ({ ...prev, [key]: list.filter((f) => f !== feature) }));
    } else {
      setFormData((prev) => ({ ...prev, [key]: [...list, feature] }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hostProfile?.hostProfile.id) {
      setErrorMsg('You must have a host profile before creating listings.');
      return;
    }

    try {
      setSubmitting(true);
      setErrorMsg(null);

      // Convert INR rupees to paise (1 INR = 100 paise)
      const input = {
        categoryId: formData.categoryId,
        title: formData.title,
        description: formData.description,
        storageType: formData.storageType,
        addressLine1: formData.addressLine1,
        addressLine2: formData.addressLine2 || null,
        city: formData.city,
        state: formData.state,
        postalCode: formData.postalCode,
        latitude: Number(formData.latitude),
        longitude: Number(formData.longitude),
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
      };

      // Validate with schema
      const validation = createListingSchema.safeParse(input);
      if (!validation.success) {
        setErrorMsg(validation.error.errors[0]?.message || 'Please verify form fields.');
        setSubmitting(false);
        return;
      }

      const createdListing = await listingService.createListing(
        validation.data,
        hostProfile.hostProfile.id
      );

      // Redirect to edit page to upload photos
      navigate(`/host/listings/${createdListing.id}/edit?step=photos`);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to create listing');
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!hostProfile) {
    return (
      <div className="container mx-auto max-w-xl px-4 py-16 text-center space-y-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary mx-auto">
          <Box className="h-6 w-6" />
        </div>
        <h2 className="text-2xl font-bold text-foreground">Host Registration Required</h2>
        <p className="text-sm text-muted-foreground">
          You need to complete Host Onboarding and submit verification documents before you can create storage listings.
        </p>
        <Link
          to="/host/onboarding"
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 shadow-sm"
        >
          <span>Complete Host Onboarding</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-4xl px-4 py-10 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border pb-4">
        <div>
          <Link
            to="/host/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground mb-1"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Dashboard</span>
          </Link>
          <h1 className="text-2xl font-bold text-foreground sm:text-3xl">Create New Storage Listing</h1>
          <p className="text-xs text-muted-foreground">
            List your space with exact dimensions, rates, and amenities. You can add photos next.
          </p>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive flex items-center gap-3">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Basic Information */}
        <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 space-y-4 shadow-sm">
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            <Box className="h-5 w-5 text-primary" />
            <span>Space Overview</span>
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
              Listing Title
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Clean Dry Garage Space in Koramangala 4th Block"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary"
            />
            <span className="text-[11px] text-muted-foreground">Catchy, descriptive title (5 to 100 characters).</span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">
              Detailed Description
            </label>
            <textarea
              required
              rows={4}
              placeholder="Describe access conditions, proximity, floor level, security measures, and acceptable stored items..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary"
            />
            <span className="text-[11px] text-muted-foreground">Min 20 characters. Renters value clear, honest descriptions.</span>
          </div>
        </div>

        {/* Location & Address */}
        <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 space-y-4 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
              <MapPin className="h-5 w-5 text-primary" />
              <span>Location & Privacy</span>
            </h2>
            <span className="text-xs text-brand-blue font-medium bg-brand-blue/10 px-2.5 py-1 rounded-full border border-brand-blue/20">
              Address is hidden from public search cards (~1km grid obfuscated)
            </span>
          </div>

          {/* Quick Metro Presets */}
          <div className="space-y-1">
            <span className="text-xs font-medium text-muted-foreground">Quick City Presets:</span>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_CITIES.map((p) => (
                <button
                  type="button"
                  key={p.name}
                  onClick={() => handleApplyPreset(p)}
                  className="rounded-md border border-border bg-muted/50 px-2.5 py-1 text-xs text-foreground hover:bg-primary hover:text-primary-foreground transition-colors"
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Street Address Line 1
              </label>
              <input
                type="text"
                required
                placeholder="House/Plot/Building No., Street Name"
                value={formData.addressLine1}
                onChange={(e) => setFormData({ ...formData, addressLine1: e.target.value })}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Address Line 2 (Optional)
              </label>
              <input
                type="text"
                placeholder="Floor, Landmark, Cross Road"
                value={formData.addressLine2}
                onChange={(e) => setFormData({ ...formData, addressLine2: e.target.value })}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                City
              </label>
              <input
                type="text"
                required
                value={formData.city}
                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                State
              </label>
              <input
                type="text"
                required
                value={formData.state}
                onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                6-Digit PIN Code
              </label>
              <input
                type="text"
                required
                placeholder="560034"
                value={formData.postalCode}
                onChange={(e) => setFormData({ ...formData, postalCode: e.target.value })}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Latitude Coordinates
              </label>
              <input
                type="number"
                step="any"
                required
                value={formData.latitude}
                onChange={(e) => setFormData({ ...formData, latitude: Number(e.target.value) })}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Longitude Coordinates
              </label>
              <input
                type="number"
                step="any"
                required
                value={formData.longitude}
                onChange={(e) => setFormData({ ...formData, longitude: Number(e.target.value) })}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary font-mono"
              />
            </div>
          </div>
        </div>

        {/* Capacity & Dimensions */}
        <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 space-y-4 shadow-sm">
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            <Maximize2 className="h-5 w-5 text-primary" />
            <span>Capacity & Dimensions</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Total Volume (cu. ft.)
              </label>
              <input
                type="number"
                required
                min={1}
                value={formData.totalVolumeCuft}
                onChange={(e) => setFormData({ ...formData, totalVolumeCuft: Number(e.target.value) })}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary font-mono"
              />
              <span className="text-[11px] text-muted-foreground">Volume in cubic feet (Length × Width × Height).</span>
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
              <span className="text-[11px] text-muted-foreground">Floor area in square feet.</span>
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
              <span className="text-[11px] text-muted-foreground">Vertical clearance in feet.</span>
            </div>
          </div>
        </div>

        {/* Access & Security Amenities */}
        <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 space-y-6 shadow-sm">
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            <Lock className="h-5 w-5 text-primary" />
            <span>Access & Features</span>
          </h2>

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">
              Access Schedule
            </label>
            <select
              value={formData.accessType}
              onChange={(e) => setFormData({ ...formData, accessType: e.target.value as AccessType })}
              className="w-full sm:w-1/2 rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary"
            >
              <option value="24_7">24/7 Unrestricted Access</option>
              <option value="business_hours">Standard Business Hours (9 AM - 7 PM)</option>
              <option value="appointment_only">Appointment Only (24h Advance Notice)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-foreground mb-2">
              Security Features
            </label>
            <div className="flex flex-wrap gap-2">
              {COMMON_SECURITY_FEATURES.map((feat) => {
                const active = formData.securityFeatures.includes(feat);
                return (
                  <button
                    type="button"
                    key={feat}
                    onClick={() => toggleFeature(feat, formData.securityFeatures, 'securityFeatures')}
                    className={`rounded-full px-3 py-1.5 text-xs font-medium border transition-colors ${
                      active
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'bg-muted/50 text-foreground border-border hover:bg-muted'
                    }`}
                  >
                    {active ? '✓ ' : '+ '}
                    {feat}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-foreground mb-2">
              Amenities & Handling Equipment
            </label>
            <div className="flex flex-wrap gap-2">
              {COMMON_AMENITIES.map((amenity) => {
                const active = formData.amenities.includes(amenity);
                return (
                  <button
                    type="button"
                    key={amenity}
                    onClick={() => toggleFeature(amenity, formData.amenities, 'amenities')}
                    className={`rounded-full px-3 py-1.5 text-xs font-medium border transition-colors ${
                      active
                        ? 'bg-secondary text-secondary-foreground border-secondary'
                        : 'bg-muted/50 text-foreground border-border hover:bg-muted'
                    }`}
                  >
                    {active ? '✓ ' : '+ '}
                    {amenity}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Pricing Schedule */}
        <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 space-y-4 shadow-sm">
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            <IndianRupee className="h-5 w-5 text-primary" />
            <span>Pricing Schedule (in INR ₹)</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Daily Rate (₹)
              </label>
              <input
                type="number"
                required
                min={0}
                value={formData.dailyRateRupees}
                onChange={(e) => setFormData({ ...formData, dailyRateRupees: Number(e.target.value) })}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary font-mono"
              />
              <span className="text-[11px] text-muted-foreground">e.g. ₹200 / day</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Monthly Rate (₹)
              </label>
              <input
                type="number"
                required
                min={100}
                value={formData.monthlyRateRupees}
                onChange={(e) => setFormData({ ...formData, monthlyRateRupees: Number(e.target.value) })}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary font-mono"
              />
              <span className="text-[11px] text-muted-foreground">e.g. ₹4,500 / month</span>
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
              <span className="text-[11px] text-muted-foreground">Refundable deposit</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Min Duration (Days)
              </label>
              <input
                type="number"
                min={1}
                max={365}
                value={formData.minimumDurationDays}
                onChange={(e) => setFormData({ ...formData, minimumDurationDays: Number(e.target.value) })}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary font-mono"
              />
              <span className="text-[11px] text-muted-foreground">Minimum booking length</span>
            </div>
          </div>
        </div>

        {/* Submit Actions */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
          <Link
            to="/host/dashboard"
            className="rounded-lg border border-input px-5 py-2.5 text-sm font-medium text-foreground hover:bg-muted"
          >
            Cancel
          </Link>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-8 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors shadow-sm"
          >
            <span>{submitting ? 'Creating Listing...' : 'Save & Proceed to Photos'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
