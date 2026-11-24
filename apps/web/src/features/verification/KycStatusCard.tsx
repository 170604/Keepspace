import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  Clock,
  AlertCircle,
  FileText,
  ExternalLink,
  UploadCloud,
  CheckCircle2,
} from 'lucide-react';
import type { KycStatus, VerificationDocType } from '@keepspace/shared';
import { verificationService, type VerificationDocumentRow } from '../../services/verificationService';

interface KycStatusCardProps {
  kycStatus: KycStatus;
  rejectionReason?: string | null;
  userId: string;
  hostProfileId?: string;
  onRefresh?: () => void;
}

export function KycStatusCard({
  kycStatus,
  rejectionReason,
  userId,
  hostProfileId,
  onRefresh,
}: KycStatusCardProps) {
  const [documents, setDocuments] = useState<VerificationDocumentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [docType, setDocType] = useState<VerificationDocType>('aadhaar');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    loadDocuments();
  }, [userId]);

  const loadDocuments = async () => {
    try {
      setLoading(true);
      const docs = await verificationService.getVerificationDocuments(userId);
      setDocuments(docs);
    } catch (err: any) {
      console.error('Error loading documents:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setErrorMsg('Please select a document file to upload');
      return;
    }

    try {
      setUploading(true);
      setErrorMsg(null);
      setSuccessMsg(null);

      await verificationService.uploadKycDocument({
        userId,
        hostProfileId,
        documentType: docType,
        file: selectedFile,
      });

      setSuccessMsg('Document uploaded successfully. Admin review is pending.');
      setSelectedFile(null);
      await loadDocuments();
      if (onRefresh) onRefresh();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to upload document');
    } finally {
      setUploading(false);
    }
  };

  const handleViewDoc = async (storagePath: string) => {
    try {
      const url = await verificationService.getSignedDocumentUrl(storagePath, 3600);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err: any) {
      alert('Unable to load secure preview: ' + err.message);
    }
  };

  const statusConfig = {
    verified: {
      icon: ShieldCheck,
      title: 'Host Identity Verified',
      description: 'Your KYC credentials have been approved. You are authorized to publish storage spaces.',
      containerClass: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-950 dark:text-emerald-200',
      badgeClass: 'bg-emerald-600 text-white',
    },
    pending: {
      icon: Clock,
      title: 'Verification In Review',
      description: 'Our compliance team is verifying your submitted documents. Review typically takes under 24 hours.',
      containerClass: 'bg-amber-500/10 border-amber-500/30 text-amber-950 dark:text-amber-200',
      badgeClass: 'bg-amber-600 text-white',
    },
    rejected: {
      icon: ShieldAlert,
      title: 'Verification Requires Attention',
      description: rejectionReason || 'Your submitted verification documents could not be approved. Please review and resubmit.',
      containerClass: 'bg-destructive/10 border-destructive/30 text-destructive',
      badgeClass: 'bg-destructive text-destructive-foreground',
    },
    unverified: {
      icon: AlertCircle,
      title: 'KYC Verification Required',
      description: 'To protect our community and comply with regulations, hosts must verify government identification before listings can be published.',
      containerClass: 'bg-brand-blue/10 border-brand-blue/30 text-brand-navy',
      badgeClass: 'bg-brand-blue text-white',
    },
  }[kycStatus];

  const Icon = statusConfig.icon;

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className={`rounded-xl border p-5 ${statusConfig.containerClass} transition-all`}>
        <div className="flex items-start gap-4">
          <div className="rounded-lg p-2 bg-background/80 shadow-xs">
            <Icon className="h-6 w-6" />
          </div>
          <div className="flex-1 space-y-1">
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-base">{statusConfig.title}</h3>
              <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${statusConfig.badgeClass}`}>
                {kycStatus}
              </span>
            </div>
            <p className="text-sm opacity-90">{statusConfig.description}</p>
          </div>
        </div>
      </div>

      {/* Submitted Documents List */}
      <div className="rounded-xl border border-border bg-card p-5 space-y-4 shadow-sm">
        <h4 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
          Submitted Verification Documents
        </h4>

        {loading ? (
          <div className="py-4 text-center text-sm text-muted-foreground animate-pulse">
            Loading document status...
          </div>
        ) : documents.length === 0 ? (
          <div className="py-6 text-center text-sm text-muted-foreground border border-dashed border-border rounded-lg">
            No verification documents uploaded yet.
          </div>
        ) : (
          <div className="divide-y divide-border">
            {documents.map((doc) => (
              <div key={doc.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                <div className="flex items-center gap-3">
                  <FileText className="h-4 w-4 text-primary shrink-0" />
                  <div>
                    <span className="font-semibold text-foreground uppercase tracking-wider text-xs">
                      {doc.document_type.replace('_', ' ')}
                    </span>
                    <span className="text-xs text-muted-foreground block truncate max-w-[200px] sm:max-w-xs">
                      {doc.file_name}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`text-[11px] font-medium px-2 py-0.5 rounded ${
                      doc.status === 'approved'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        : doc.status === 'rejected'
                        ? 'bg-destructive/10 text-destructive'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                    }`}
                  >
                    {doc.status.toUpperCase()}
                  </span>

                  <button
                    type="button"
                    onClick={() => handleViewDoc(doc.document_storage_path)}
                    className="inline-flex items-center gap-1 rounded border border-border px-2 py-1 text-xs font-medium text-foreground hover:bg-muted"
                    title="View Secure Document"
                  >
                    <ExternalLink className="h-3 w-3" />
                    <span>View</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Upload Form (If not verified or needs resubmission) */}
        {kycStatus !== 'verified' && (
          <form onSubmit={handleUpload} className="pt-4 border-t border-border space-y-4">
            <h5 className="font-semibold text-sm text-foreground">Upload Document</h5>

            {errorMsg && (
              <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-xs text-destructive">
                {errorMsg}
              </div>
            )}

            {successMsg && (
              <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">
                  Document Type
                </label>
                <select
                  value={docType}
                  onChange={(e) => setDocType(e.target.value as VerificationDocType)}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus:outline-hidden focus:ring-2 focus:ring-primary"
                >
                  <option value="aadhaar">Aadhaar Card (Front & Back)</option>
                  <option value="pan">PAN Card</option>
                  <option value="gst_certificate">GST Registration Certificate</option>
                  <option value="business_registration">Business License / Registration</option>
                  <option value="utility_bill">Electricity / Water Utility Bill</option>
                  <option value="lease_agreement">Property Lease / Ownership Deed</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">
                  Choose File (PDF, JPG, PNG up to 5MB)
                </label>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  className="w-full text-xs file:mr-2 file:py-2 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-primary file:text-primary-foreground hover:file:bg-primary/90 cursor-pointer"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={uploading || !selectedFile}
              className="inline-flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors"
            >
              <UploadCloud className="h-4 w-4" />
              <span>{uploading ? 'Encrypting & Uploading...' : 'Upload for Verification'}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
