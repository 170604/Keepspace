import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { adminVerificationService } from '../services';
import type { HostApplicationDetail, VerificationDocRow } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { ConfirmModal } from '../components/ConfirmModal';
import { useAuth } from '../../../context/AuthContext';
import {
  ArrowLeft,
  ShieldCheck,
  Building2,
  User,
  FileText,
  ExternalLink,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RotateCw,
  Mail,
  Phone,
  Calendar,
  Lock,
  Download,
  AlertCircle,
} from 'lucide-react';

export function HostVerificationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [detail, setDetail] = useState<HostApplicationDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Document signed URL states
  const [signingDocId, setSigningDocId] = useState<string | null>(null);
  const [docUrls, setDocUrls] = useState<Record<string, string>>({});

  // Decision Modal States
  const [isApproveModalOpen, setIsApproveModalOpen] = useState(false);
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionSuccessMessage, setActionSuccessMessage] = useState<string | null>(null);

  const loadDetail = async () => {
    if (!id) return;
    try {
      setLoading(true);
      setError(null);
      const res = await adminVerificationService.getApplicationDetail(id);
      if (res.error) {
        setError(res.error);
      } else {
        setDetail(res.detail);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to fetch application details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetail();
  }, [id]);

  const handleOpenDocument = async (doc: VerificationDocRow) => {
    if (docUrls[doc.id]) {
      window.open(docUrls[doc.id], '_blank');
      return;
    }

    try {
      setSigningDocId(doc.id);
      const res = await adminVerificationService.getSecureDocumentUrl(doc.document_storage_path);
      if (res.signedUrl) {
        setDocUrls((prev) => ({ ...prev, [doc.id]: res.signedUrl! }));
        window.open(res.signedUrl, '_blank');
      } else {
        alert(res.error || 'Failed to generate secure document URL.');
      }
    } catch (err: any) {
      alert(err.message || 'Failed to open document.');
    } finally {
      setSigningDocId(null);
    }
  };

  const handleApprove = async () => {
    if (!id) return;
    try {
      setIsSubmitting(true);
      const res = await adminVerificationService.reviewApplication(id, {
        decision: 'approved',
      });

      if (!res.success) {
        alert(res.error || 'Failed to approve host.');
        return;
      }

      setIsApproveModalOpen(false);
      setActionSuccessMessage('Host application successfully approved! KYC status is now verified.');
      await loadDetail();
    } catch (err: any) {
      alert(err.message || 'Approval action failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReject = async (reason?: string) => {
    if (!id || !reason) return;
    try {
      setIsSubmitting(true);
      const res = await adminVerificationService.reviewApplication(id, {
        decision: 'rejected',
        rejectionReason: reason,
      });

      if (!res.success) {
        alert(res.error || 'Failed to reject host.');
        return;
      }

      setIsRejectModalOpen(false);
      setActionSuccessMessage('Host application rejected with reason recorded in audit log.');
      await loadDetail();
    } catch (err: any) {
      alert(err.message || 'Rejection action failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const isSelfAccount = Boolean(user && detail && user.id === detail.userId);

  if (loading) {
    return (
      <div className="p-16 text-center text-xs text-gray-500 space-y-2">
        <RotateCw className="h-6 w-6 animate-spin text-[#780000] mx-auto" />
        <p>Loading application details...</p>
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="space-y-4">
        <Link
          to="/admin/verification"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-black"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Verification Queue</span>
        </Link>
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-xs text-[#780000]">
          {error || 'Host application not found.'}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Navigation Breadcrumb & Back Link */}
      <div className="flex items-center justify-between">
        <Link
          to="/admin/verification"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-[#780000] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Verification Queue</span>
        </Link>

        <StatusBadge status={detail.kycStatus} />
      </div>

      {/* Action Success Alert */}
      {actionSuccessMessage && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-semibold text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>{actionSuccessMessage}</span>
        </div>
      )}

      {/* Anti-Self-Approval Warning */}
      {isSelfAccount && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 flex items-center gap-3">
          <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0" />
          <div>
            <p className="font-bold">Self-Review Restriction Active</p>
            <p className="text-[11px] text-amber-700">
              This host application belongs to your own account. Under KeepSpace security policy, administrators cannot verify their own host accounts. Another administrator must review this application.
            </p>
          </div>
        </div>
      )}

      {/* Top Banner Profile Summary */}
      <div className="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-[#780000] font-black text-xl border border-rose-100">
            {detail.applicant.fullName.slice(0, 1).toUpperCase()}
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl font-black text-gray-900">{detail.applicant.fullName}</h2>
              <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-700 capitalize">
                {detail.hostType} Host
              </span>
              {detail.applicant.isVerified && (
                <span className="rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold">
                  Verified Identity
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500 pt-1">
              <span className="inline-flex items-center gap-1">
                <Mail className="h-3.5 w-3.5 text-gray-400" />
                <span>{detail.applicant.email}</span>
              </span>
              {detail.applicant.phone && (
                <span className="inline-flex items-center gap-1">
                  <Phone className="h-3.5 w-3.5 text-gray-400" />
                  <span>{detail.applicant.phone}</span>
                </span>
              )}
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-gray-400" />
                <span>Submitted {new Date(detail.createdAt).toLocaleDateString('en-IN')}</span>
              </span>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            disabled={isSelfAccount}
            onClick={() => setIsRejectModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-rose-300 bg-white hover:bg-rose-50 px-4 py-2 text-xs font-bold text-[#780000] transition-colors shadow-2xs disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <XCircle className="h-4 w-4" />
            <span>Reject</span>
          </button>

          <button
            type="button"
            disabled={isSelfAccount}
            onClick={() => setIsApproveModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#780000] hover:bg-[#600000] px-5 py-2 text-xs font-bold text-white transition-colors shadow-xs disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>Approve Host</span>
          </button>
        </div>
      </div>

      {/* Rejection Note Display if Previously Rejected */}
      {detail.kycStatus === 'rejected' && detail.kycRejectionReason && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 space-y-1">
          <p className="text-xs font-bold text-[#780000] uppercase tracking-wide">
            Rejection Reason Recorded:
          </p>
          <p className="text-xs text-rose-900 leading-relaxed font-medium">
            "{detail.kycRejectionReason}"
          </p>
        </div>
      )}

      {/* Grid: Commercial Business Details & Verification Proofs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Commercial Business Details (if commercial) */}
        {detail.businessProfile ? (
          <div className="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-gray-900 border-b border-gray-100 pb-3">
              <Building2 className="h-4 w-4 text-[#003049]" />
              <span>Registered Business Details</span>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <p className="text-[11px] text-gray-500 uppercase font-semibold">Business Entity Name</p>
                <p className="font-bold text-gray-900 mt-0.5">{detail.businessProfile.businessName}</p>
              </div>

              <div>
                <p className="text-[11px] text-gray-500 uppercase font-semibold">Entity Type</p>
                <p className="font-semibold text-gray-800 capitalize mt-0.5">
                  {detail.businessProfile.businessType.replace('_', ' ')}
                </p>
              </div>

              <div>
                <p className="text-[11px] text-gray-500 uppercase font-semibold">Registration / CIN</p>
                <p className="font-mono font-semibold text-gray-900 mt-0.5">
                  {detail.businessProfile.registrationNumber}
                </p>
              </div>

              {detail.businessProfile.gstin && (
                <div>
                  <p className="text-[11px] text-gray-500 uppercase font-semibold">GSTIN</p>
                  <p className="font-mono font-semibold text-emerald-800 mt-0.5">
                    {detail.businessProfile.gstin}
                  </p>
                </div>
              )}

              {detail.businessProfile.panNumber && (
                <div>
                  <p className="text-[11px] text-gray-500 uppercase font-semibold">Business PAN</p>
                  <p className="font-mono font-semibold text-gray-900 mt-0.5">
                    {detail.businessProfile.panNumber}
                  </p>
                </div>
              )}

              <div>
                <p className="text-[11px] text-gray-500 uppercase font-semibold">Registered Address</p>
                <p className="text-gray-700 leading-relaxed mt-0.5">
                  {detail.businessProfile.registeredAddress}
                </p>
              </div>

              <div className="pt-2 border-t border-gray-100 space-y-1">
                <p className="text-[11px] text-gray-500 uppercase font-semibold">Authorized Representative</p>
                <p className="font-bold text-gray-900">{detail.businessProfile.contactPersonName}</p>
                <p className="text-gray-600">{detail.businessProfile.contactPersonEmail}</p>
                <p className="text-gray-600">{detail.businessProfile.contactPersonPhone}</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-gray-900 border-b border-gray-100 pb-3">
              <User className="h-4 w-4 text-amber-600" />
              <span>Individual Host Profile</span>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <p className="text-[11px] text-gray-500 uppercase font-semibold">Account Type</p>
                <p className="font-bold text-gray-900 mt-0.5">Private Residential Host</p>
              </div>
              <div>
                <p className="text-[11px] text-gray-500 uppercase font-semibold">Bio / Description</p>
                <p className="text-gray-700 leading-relaxed mt-0.5">
                  {detail.applicant.bio || 'No profile biography provided.'}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Right Column (2 spans): Submitted KYC Proofs */}
        <div className="lg:col-span-2 rounded-2xl border border-gray-200/80 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-emerald-700" />
              <h3 className="text-sm font-bold text-gray-900">Private Verification Documents</h3>
            </div>
            <span className="text-[11px] text-gray-400 font-mono">
              Short-lived signed URLs (30 mins expiry)
            </span>
          </div>

          {detail.documents.length === 0 ? (
            <div className="p-8 text-center text-xs text-gray-500 border border-dashed border-gray-200 rounded-xl">
              No verification documents have been uploaded for this host profile.
            </div>
          ) : (
            <div className="space-y-3">
              {detail.documents.map((doc) => {
                const isSigning = signingDocId === doc.id;
                const isApproved = doc.status === 'approved';
                const isRejected = doc.status === 'rejected';

                return (
                  <div
                    key={doc.id}
                    className="rounded-xl border border-gray-200 p-4 hover:border-gray-300 transition-colors flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-gray-700">
                        <FileText className="h-5 w-5" />
                      </div>
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <p className="font-bold text-xs text-gray-900 uppercase tracking-tight">
                            {doc.document_type.replace('_', ' ')}
                          </p>
                          <StatusBadge status={doc.status} size="sm" />
                        </div>
                        <p className="text-[11px] text-gray-500 font-mono">{doc.file_name}</p>
                        <p className="text-[10px] text-gray-400">
                          {(doc.file_size_bytes / 1024).toFixed(1)} KB • {doc.mime_type} • Uploaded{' '}
                          {new Date(doc.submitted_at).toLocaleDateString('en-IN')}
                        </p>
                        {doc.rejection_reason && (
                          <p className="text-[11px] text-rose-700 italic pt-1">
                            Reason: {doc.rejection_reason}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                      <button
                        type="button"
                        onClick={() => handleOpenDocument(doc)}
                        disabled={isSigning}
                        className="inline-flex items-center gap-1.5 rounded-full border border-gray-300 bg-white hover:bg-gray-50 px-3.5 py-1.5 text-xs font-semibold text-gray-700 transition-colors cursor-pointer shadow-2xs"
                      >
                        {isSigning ? (
                          <>
                            <RotateCw className="h-3 w-3 animate-spin text-[#780000]" />
                            <span>Signing...</span>
                          </>
                        ) : (
                          <>
                            <ExternalLink className="h-3 w-3 text-gray-500" />
                            <span>View Document</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Confirmation Modals */}
      <ConfirmModal
        isOpen={isApproveModalOpen}
        onClose={() => setIsApproveModalOpen(false)}
        onConfirm={handleApprove}
        title="Approve Host Verification?"
        description="Authorizing this host will verify their identity and allow them to request listing approvals. This decision will be permanently recorded in the administrative audit log."
        confirmLabel="Approve Host"
        variant="success"
        isSubmitting={isSubmitting}
      />

      <ConfirmModal
        isOpen={isRejectModalOpen}
        onClose={() => setIsRejectModalOpen(false)}
        onConfirm={handleReject}
        title="Reject Host Verification"
        description="Please provide a clear, constructive rejection reason explaining why the identity documents or business credentials were not accepted. The applicant will be informed to correct these issues."
        confirmLabel="Reject Application"
        variant="danger"
        requireReason={true}
        reasonLabel="Rejection Reason (Visible to Applicant)"
        reasonPlaceholder="e.g. Identity document address does not match registered address, or Aadhaar photo is illegible..."
        isSubmitting={isSubmitting}
      />
    </div>
  );
}
