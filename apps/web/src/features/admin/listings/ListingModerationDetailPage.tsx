import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { adminListingService } from '../services';
import type { AdminListingDetail } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { ConfirmModal } from '../components/ConfirmModal';
import { useAuth } from '../../../context/AuthContext';
import { formatINR } from '@keepspace/shared';
import {
  ArrowLeft,
  Package,
  MapPin,
  Maximize2,
  ShieldCheck,
  AlertTriangle,
  AlertCircle,
  RotateCw,
  CheckCircle2,
  XCircle,
  EyeOff,
  User,
  IndianRupee,
  Calendar,
  Check,
  Shield,
  Clock,
  Layers,
  Lock,
} from 'lucide-react';

export function ListingModerationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [detail, setDetail] = useState<AdminListingDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Active photo viewer
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  // Modal states
  const [isApproveModalOpen, setIsApproveModalOpen] = useState(false);
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [isSuspendModalOpen, setIsSuspendModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionSuccessMessage, setActionSuccessMessage] = useState<string | null>(null);

  const loadDetail = async () => {
    if (!id) return;
    try {
      setLoading(true);
      setError(null);
      const res = await adminListingService.getListingDetail(id);
      if (res.error) {
        setError(res.error);
      } else {
        setDetail(res.listing);
        if (res.listing?.images.length) {
          const cover = res.listing.images.find((i) => i.isCover) || res.listing.images[0];
          setSelectedImage(cover.imageUrl);
        }
      }
    } catch (err: any) {
      setError(err.message || 'Failed to fetch listing details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetail();
  }, [id]);

  const handleApprove = async () => {
    if (!id) return;
    try {
      setIsSubmitting(true);
      const res = await adminListingService.moderateListing(id, { action: 'approve' });
      if (!res.success) {
        alert(res.error || 'Failed to approve listing.');
        return;
      }
      setIsApproveModalOpen(false);
      setActionSuccessMessage('Listing approved and published to the marketplace.');
      await loadDetail();
    } catch (err: any) {
      alert(err.message || 'Approval failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReject = async (reason?: string) => {
    if (!id || !reason) return;
    try {
      setIsSubmitting(true);
      const res = await adminListingService.moderateListing(id, { action: 'reject', reason });
      if (!res.success) {
        alert(res.error || 'Failed to reject listing.');
        return;
      }
      setIsRejectModalOpen(false);
      setActionSuccessMessage('Listing rejected and returned to draft with feedback.');
      await loadDetail();
    } catch (err: any) {
      alert(err.message || 'Rejection failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSuspend = async (reason?: string) => {
    if (!id || !reason) return;
    try {
      setIsSubmitting(true);
      const res = await adminListingService.moderateListing(id, { action: 'suspend', reason });
      if (!res.success) {
        alert(res.error || 'Failed to suspend listing.');
        return;
      }
      setIsSuspendModalOpen(false);
      setActionSuccessMessage('Listing suspended and removed from public marketplace.');
      await loadDetail();
    } catch (err: any) {
      alert(err.message || 'Suspension failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const isSelfAccount = Boolean(user && detail && user.id === detail.host.userId);
  const isHostKycVerified = detail?.host.kycStatus === 'verified';

  if (loading) {
    return (
      <div className="p-16 text-center text-xs text-gray-500 space-y-2">
        <RotateCw className="h-6 w-6 animate-spin text-[#003049] mx-auto" />
        <p>Loading listing details...</p>
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="space-y-4">
        <Link
          to="/admin/listings"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-black"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Listing Moderation</span>
        </Link>
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-xs text-[#780000]">
          {error || 'Listing not found.'}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Navigation Breadcrumb */}
      <div className="flex items-center justify-between">
        <Link
          to="/admin/listings"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-[#003049] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Listing Moderation Queue</span>
        </Link>

        <StatusBadge status={detail.status} />
      </div>

      {/* Action Success Alert */}
      {actionSuccessMessage && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-semibold text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>{actionSuccessMessage}</span>
        </div>
      )}

      {/* Warnings & Policy Guards */}
      {isSelfAccount && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 flex items-center gap-3">
          <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0" />
          <div>
            <p className="font-bold">Self-Review Restriction Active</p>
            <p className="text-[11px] text-amber-700">
              You cannot moderate your own listing. Another administrator must review and approve this space.
            </p>
          </div>
        </div>
      )}

      {!isHostKycVerified && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <AlertCircle className="h-5 w-5 text-amber-700 shrink-0" />
            <div>
              <p className="font-bold">Host KYC Verification Required Before Publishing</p>
              <p className="text-[11px] text-amber-700">
                The listing host currently has KYC status: <span className="font-bold uppercase">{detail.host.kycStatus}</span>. Under platform policy, listings cannot be published until the host's identity and documents are verified.
              </p>
            </div>
          </div>
          <Link
            to={`/admin/verification/${detail.hostId}`}
            className="shrink-0 rounded-full bg-amber-800 hover:bg-amber-900 text-white px-3.5 py-1.5 text-xs font-semibold transition-colors"
          >
            Review Host KYC
          </Link>
        </div>
      )}

      {/* Top Banner & Moderation Action Bar */}
      <div className="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1 max-w-2xl">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-xl font-black text-gray-900">{detail.title}</h2>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
              {detail.categoryName}
            </span>
            <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-600 capitalize">
              {detail.storageType.replace('_', ' ')}
            </span>
          </div>

          <p className="text-xs text-gray-500 flex items-center gap-2 pt-1">
            <MapPin className="h-3.5 w-3.5 text-rose-600" />
            <span>
              {detail.city}, {detail.state} {detail.postalCode} • Host:{' '}
              <span className="font-semibold text-gray-800">{detail.host.fullName}</span>
            </span>
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
          {detail.status === 'published' ? (
            <button
              type="button"
              disabled={isSelfAccount}
              onClick={() => setIsSuspendModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-orange-300 bg-white hover:bg-orange-50 px-4 py-2 text-xs font-bold text-orange-700 transition-colors shadow-2xs disabled:opacity-40 cursor-pointer"
            >
              <EyeOff className="h-4 w-4" />
              <span>Suspend / Unlist</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={isSelfAccount}
                onClick={() => setIsRejectModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-rose-300 bg-white hover:bg-rose-50 px-4 py-2 text-xs font-bold text-[#780000] transition-colors shadow-2xs disabled:opacity-40 cursor-pointer"
              >
                <XCircle className="h-4 w-4" />
                <span>Reject</span>
              </button>

              <button
                type="button"
                disabled={isSelfAccount || !isHostKycVerified}
                onClick={() => setIsApproveModalOpen(true)}
                title={!isHostKycVerified ? 'Host KYC must be verified before approving listing' : undefined}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#003049] hover:bg-slate-800 px-5 py-2 text-xs font-bold text-white transition-colors shadow-xs disabled:opacity-40 cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Approve & Publish</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Moderation Notes if Present */}
      {detail.moderationNotes && (
        <div className="rounded-2xl border border-gray-200 bg-gray-50 p-4 space-y-1">
          <p className="text-xs font-bold text-gray-700 uppercase tracking-wide">
            Moderator Notes / Feedback:
          </p>
          <p className="text-xs text-gray-800 leading-relaxed font-medium">
            "{detail.moderationNotes}"
          </p>
        </div>
      )}

      {/* Main Grid: Photographs & Space Specifications */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 spans): Gallery & Detailed Descriptions */}
        <div className="lg:col-span-2 space-y-6">
          {/* Photo Gallery Viewer */}
          <div className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-xs space-y-4">
            <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider">
              Space Photographs ({detail.images.length})
            </h3>

            {detail.images.length === 0 ? (
              <div className="h-64 rounded-xl border border-dashed border-gray-200 flex items-center justify-center text-xs text-gray-400">
                No photographs uploaded for this listing.
              </div>
            ) : (
              <div className="space-y-3">
                {selectedImage && (
                  <div className="relative h-72 sm:h-96 w-full rounded-2xl overflow-hidden bg-gray-100 border border-gray-200">
                    <img
                      src={selectedImage}
                      alt="Listing preview"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                <div className="flex items-center gap-2 overflow-x-auto pb-2">
                  {detail.images.map((img) => (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => setSelectedImage(img.imageUrl)}
                      className={`relative h-18 w-24 shrink-0 rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                        selectedImage === img.imageUrl
                          ? 'border-[#003049] scale-102 ring-2 ring-sky-200'
                          : 'border-transparent opacity-75 hover:opacity-100'
                      }`}
                    >
                      <img src={img.imageUrl} alt="" className="w-full h-full object-cover" />
                      {img.isCover && (
                        <span className="absolute bottom-1 right-1 rounded bg-black/70 px-1 py-0.2 text-[8px] font-bold text-white">
                          Cover
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Description & Specifications */}
          <div className="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-xs space-y-4">
            <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider">
              Listing Description
            </h3>
            <p className="text-xs sm:text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
              {detail.description}
            </p>

            <div className="pt-4 border-t border-gray-100 grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <p className="text-[11px] text-gray-500 uppercase font-semibold">Total Volume</p>
                <p className="font-bold text-gray-900 mt-0.5">{detail.totalVolumeCuft} cu ft</p>
              </div>
              <div>
                <p className="text-[11px] text-gray-500 uppercase font-semibold">Floor Area</p>
                <p className="font-bold text-gray-900 mt-0.5">{detail.totalAreaSqft} sq ft</p>
              </div>
              <div>
                <p className="text-[11px] text-gray-500 uppercase font-semibold">Ceiling Height</p>
                <p className="font-bold text-gray-900 mt-0.5">
                  {detail.ceilingHeightFt ? `${detail.ceilingHeightFt} ft` : 'Standard'}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-gray-500 uppercase font-semibold">Access Schedule</p>
                <p className="font-bold text-gray-900 mt-0.5 capitalize">
                  {detail.accessType.replace('_', ' ')}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-gray-500 uppercase font-semibold">Listing Status</p>
                <div className="mt-0.5">
                  <StatusBadge status={detail.status} size="sm" />
                </div>
              </div>
            </div>
          </div>

          {/* Amenities & Security Features */}
          <div className="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-xs space-y-4">
            <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider">
              Security Amenities & Features
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <p className="text-xs font-semibold text-gray-700 mb-2">Security Features:</p>
                {detail.securityFeatures.length === 0 ? (
                  <p className="text-xs text-gray-400">None specified</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {detail.securityFeatures.map((feat) => (
                      <span
                        key={feat}
                        className="inline-flex items-center gap-1 rounded-full bg-slate-100 text-slate-800 px-2.5 py-0.5 text-xs font-medium"
                      >
                        <Shield className="h-3 w-3 text-emerald-700" />
                        <span>{feat}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <p className="text-xs font-semibold text-gray-700 mb-2">Facility Amenities:</p>
                {detail.amenities.length === 0 ? (
                  <p className="text-xs text-gray-400">None specified</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {detail.amenities.map((amenity) => (
                      <span
                        key={amenity}
                        className="inline-flex items-center gap-1 rounded-full bg-gray-100 text-gray-700 px-2.5 py-0.5 text-xs font-medium"
                      >
                        <Check className="h-3 w-3 text-sky-700" />
                        <span>{amenity}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Pricing & Host Profile & Exact Location Audit */}
        <div className="space-y-6">
          {/* Rate Configuration Card */}
          <div className="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-gray-900 border-b border-gray-100 pb-3">
              <IndianRupee className="h-4 w-4 text-emerald-700" />
              <span>Pricing Configuration</span>
            </div>

            {detail.rates ? (
              <div className="space-y-3 text-xs">
                <div>
                  <p className="text-[11px] text-gray-500 uppercase font-semibold">Monthly Rate</p>
                  <p className="text-xl font-black text-gray-900 mt-0.5">
                    {formatINR(detail.rates.monthlyRatePaise)}
                    <span className="text-xs font-normal text-gray-500"> / month</span>
                  </p>
                </div>

                <div>
                  <p className="text-[11px] text-gray-500 uppercase font-semibold">Daily Rate</p>
                  <p className="font-bold text-gray-800 mt-0.5">
                    {detail.rates.dailyRatePaise > 0
                      ? `${formatINR(detail.rates.dailyRatePaise)} / day`
                      : 'Daily rate not enabled'}
                  </p>
                </div>

                <div>
                  <p className="text-[11px] text-gray-500 uppercase font-semibold">Security Deposit</p>
                  <p className="font-bold text-gray-800 mt-0.5">
                    {formatINR(detail.rates.securityDepositPaise)}
                  </p>
                </div>

                <div>
                  <p className="text-[11px] text-gray-500 uppercase font-semibold">Minimum Duration</p>
                  <p className="font-bold text-gray-800 mt-0.5">
                    {detail.rates.minimumDurationDays} day{detail.rates.minimumDurationDays === 1 ? '' : 's'}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-xs text-amber-700 bg-amber-50 p-3 rounded-xl border border-amber-200">
                Rates have not been configured for this space.
              </p>
            )}
          </div>

          {/* Host Card */}
          <div className="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-gray-900 border-b border-gray-100 pb-3">
              <User className="h-4 w-4 text-[#780000]" />
              <span>Host Verification Status</span>
            </div>

            <div className="space-y-2.5 text-xs">
              <div>
                <p className="text-[11px] text-gray-500 uppercase font-semibold">Host Name</p>
                <p className="font-bold text-gray-900 mt-0.5">{detail.host.fullName}</p>
                <p className="text-gray-500 text-[11px]">{detail.host.email}</p>
              </div>

              <div>
                <p className="text-[11px] text-gray-500 uppercase font-semibold">KYC Verification</p>
                <div className="mt-1 flex items-center justify-between">
                  <StatusBadge status={detail.host.kycStatus} size="sm" />
                  <Link
                    to={`/admin/verification/${detail.hostId}`}
                    className="text-[11px] font-semibold text-[#780000] hover:underline"
                  >
                    View Host File →
                  </Link>
                </div>
              </div>

              <div className="pt-2 border-t border-gray-100 flex items-center justify-between text-xs text-gray-600">
                <span>Rating: ★ {detail.host.ratingAverage}</span>
                <span>{detail.host.totalReviews} reviews</span>
              </div>
            </div>
          </div>

          {/* Location & Address Card */}
          <div className="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-gray-900 border-b border-gray-100 pb-3">
              <MapPin className="h-4 w-4 text-rose-600" />
              <span>Storage Physical Address</span>
            </div>

            <div className="space-y-2 text-xs">
              <div>
                <p className="text-[11px] text-gray-500 uppercase font-semibold">Street Line</p>
                <p className="font-medium text-gray-900 mt-0.5">
                  {detail.addressLine1}
                  {detail.addressLine2 ? `, ${detail.addressLine2}` : ''}
                </p>
              </div>

              <div>
                <p className="text-[11px] text-gray-500 uppercase font-semibold">City, State & PIN</p>
                <p className="font-medium text-gray-900 mt-0.5">
                  {detail.city}, {detail.state} - {detail.postalCode}
                </p>
              </div>

              <div className="rounded-xl bg-gray-50 p-2.5 text-[11px] text-gray-500 border border-gray-200">
                <Lock className="h-3 w-3 text-emerald-700 inline mr-1" />
                <span>
                  Anti-Trilateration Privacy: Exact street address is hidden on the public catalog until a confirmed booking reservation is established.
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Modals */}
      <ConfirmModal
        isOpen={isApproveModalOpen}
        onClose={() => setIsApproveModalOpen(false)}
        onConfirm={handleApprove}
        title="Approve & Publish Listing?"
        description="This storage space will become immediately visible on the KeepSpace public search marketplace. Renters will be able to discover and reserve it."
        confirmLabel="Approve & Publish"
        variant="success"
        isSubmitting={isSubmitting}
      />

      <ConfirmModal
        isOpen={isRejectModalOpen}
        onClose={() => setIsRejectModalOpen(false)}
        onConfirm={handleReject}
        title="Reject Listing"
        description="Provide a clear, actionable reason why this space cannot be approved in its current form (e.g. photos are too dark, pricing does not match dimensions, address details missing). The listing will be returned to draft state."
        confirmLabel="Reject Listing"
        variant="danger"
        requireReason={true}
        reasonLabel="Moderation Feedback Reason"
        reasonPlaceholder="e.g. Please provide photos of the internal storage area and confirm whether 24/7 access has a gate code..."
        isSubmitting={isSubmitting}
      />

      <ConfirmModal
        isOpen={isSuspendModalOpen}
        onClose={() => setIsSuspendModalOpen(false)}
        onConfirm={handleSuspend}
        title="Suspend / Unlist Space"
        description="Provide the reason for unlisting this space from the public search index. The host will be notified of this restriction."
        confirmLabel="Suspend Listing"
        variant="warning"
        requireReason={true}
        reasonLabel="Suspension Reason"
        reasonPlaceholder="e.g. Maintenance inspection required, or temporary hold due to user inquiry..."
        isSubmitting={isSubmitting}
      />
    </div>
  );
}
