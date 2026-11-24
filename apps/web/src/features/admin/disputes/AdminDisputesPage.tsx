import React, { useEffect, useState } from 'react';
import { adminDisputeService } from '../services';
import type { AdminDisputeItem } from '../types';
import type { DisputeStatus } from '@keepspace/shared';
import { StatusBadge } from '../components/StatusBadge';
import { ConfirmModal } from '../components/ConfirmModal';
import {
  AlertTriangle,
  RotateCw,
  Search,
  ExternalLink,
  CheckCircle2,
  Clock,
  Check,
  X,
  FileText,
  User,
  MessageSquare,
} from 'lucide-react';

export function AdminDisputesPage() {
  const [disputes, setDisputes] = useState<AdminDisputeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filter
  const [statusFilter, setStatusFilter] = useState<DisputeStatus | 'all'>('open');

  // Resolution Modal
  const [resolvingDispute, setResolvingDispute] = useState<AdminDisputeItem | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const loadDisputes = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await adminDisputeService.getDisputes(statusFilter);
      if (res.error) {
        setError(res.error);
      } else {
        setDisputes(res.disputes);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load disputes.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDisputes();
  }, [statusFilter]);

  const handleConfirmResolve = async (reason?: string) => {
    if (!resolvingDispute || !reason) return;
    try {
      setIsSubmitting(true);
      const res = await adminDisputeService.resolveDispute(resolvingDispute.id, {
        status: 'resolved',
        resolutionNotes: reason,
      });

      if (!res.success) {
        alert(res.error || 'Failed to resolve dispute.');
        return;
      }

      setResolvingDispute(null);
      setStatusMessage('Dispute resolved and resolution notes recorded.');
      await loadDisputes();
    } catch (err: any) {
      alert(err.message || 'Failed to update dispute.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-gray-900">
            Disputes & Complaints Desk
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Mediate storage booking disputes, inspect photographic evidence, and record binding administrative resolutions.
          </p>
        </div>

        <button
          type="button"
          onClick={loadDisputes}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-gray-700 shadow-2xs hover:bg-gray-50 transition-colors cursor-pointer"
        >
          <RotateCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-[#780000]' : 'text-gray-500'}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="rounded-2xl border border-gray-200/80 bg-white p-4 shadow-xs flex flex-wrap items-center gap-2">
        {[
          { id: 'open', label: 'Open Issues' },
          { id: 'under_investigation', label: 'Under Investigation' },
          { id: 'resolved', label: 'Resolved' },
          { id: 'closed', label: 'Closed' },
          { id: 'all', label: 'All Disputes' },
        ].map((tab) => {
          const isSelected = statusFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id as any)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                isSelected
                  ? 'bg-[#780000] text-white shadow-xs font-bold'
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Status Message */}
      {statusMessage && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-semibold text-emerald-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>{statusMessage}</span>
          </div>
          <button type="button" onClick={() => setStatusMessage(null)}>
            <X className="h-4 w-4 text-emerald-700" />
          </button>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-[#780000]">
          {error}
        </div>
      )}

      {/* Disputes Cards List */}
      <div className="space-y-4">
        {loading ? (
          <div className="p-12 text-center text-xs text-gray-500 bg-white rounded-2xl border border-gray-200/80">
            <RotateCw className="h-6 w-6 animate-spin text-[#780000] mx-auto mb-2" />
            Loading disputes and complaints...
          </div>
        ) : disputes.length === 0 ? (
          <div className="p-12 text-center text-xs text-gray-500 space-y-2 bg-white rounded-2xl border border-gray-200/80">
            <AlertTriangle className="h-8 w-8 text-gray-300 mx-auto" />
            <p className="font-semibold text-gray-800">No disputes in this view</p>
            <p className="text-gray-400">
              {statusFilter === 'open'
                ? 'Zero open complaints or disputes reported.'
                : 'No dispute records match the selected filter.'}
            </p>
          </div>
        ) : (
          disputes.map((dispute) => (
            <div
              key={dispute.id}
              className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-xs space-y-4 hover:border-gray-300 transition-colors"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-[#780000]">
                    <AlertTriangle className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-gray-900 text-xs sm:text-sm capitalize">
                        {dispute.disputeCategory.replace('_', ' ')}
                      </span>
                      <StatusBadge status={dispute.status} size="sm" />
                    </div>
                    <p className="text-[11px] text-gray-500 font-mono">
                      Booking Ref: {dispute.bookingReference} • Raised by {dispute.raisedByName} ({dispute.raisedByEmail})
                    </p>
                  </div>
                </div>

                <div className="text-[11px] text-gray-400 font-mono">
                  {new Date(dispute.createdAt).toLocaleString('en-IN')}
                </div>
              </div>

              {/* Description */}
              <div className="text-xs text-gray-700 leading-relaxed bg-gray-50/60 p-3.5 rounded-xl border border-gray-100">
                <p className="font-semibold text-gray-900 mb-1">Claim Description:</p>
                <p className="whitespace-pre-wrap">{dispute.description}</p>
              </div>

              {/* Evidence URLs */}
              {dispute.evidenceUrls.length > 0 && (
                <div className="space-y-1 text-xs">
                  <p className="font-semibold text-gray-700">Uploaded Evidence:</p>
                  <div className="flex flex-wrap gap-2">
                    {dispute.evidenceUrls.map((url, idx) => (
                      <a
                        key={idx}
                        href={url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-full border border-gray-200 bg-white px-3 py-1 text-[11px] font-semibold text-gray-700 hover:text-[#780000]"
                      >
                        <ExternalLink className="h-3 w-3" />
                        <span>Evidence Attachment #{idx + 1}</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Resolution Notes if Resolved */}
              {dispute.resolutionNotes && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 text-xs text-emerald-950 space-y-1">
                  <p className="font-bold">Official Resolution Decision:</p>
                  <p className="leading-relaxed">{dispute.resolutionNotes}</p>
                </div>
              )}

              {/* Action Controls */}
              {dispute.status !== 'resolved' && dispute.status !== 'closed' && (
                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setResolvingDispute(dispute)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#780000] hover:bg-[#600000] px-4 py-1.5 text-xs font-bold text-white shadow-xs cursor-pointer"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Resolve Dispute</span>
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Resolution Modal */}
      {resolvingDispute && (
        <ConfirmModal
          isOpen={true}
          onClose={() => setResolvingDispute(null)}
          onConfirm={handleConfirmResolve}
          title={`Resolve Dispute (${resolvingDispute.bookingReference})`}
          description="Provide the formal mediation resolution details. This will update the dispute state and create a permanent audit log entry."
          confirmLabel="Resolve & Close Claim"
          variant="success"
          requireReason={true}
          reasonLabel="Mediation Resolution Findings & Action"
          reasonPlaceholder="e.g. Host contacted, inspected item, agreement reached for resolution..."
          isSubmitting={isSubmitting}
        />
      )}
    </div>
  );
}
