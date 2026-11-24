import React, { useState } from 'react';
import type { HandoverRecord } from '@keepspace/shared';
import { inventoryService } from '../services/inventoryService';
import {
  CheckCircle2,
  AlertTriangle,
  X,
  Loader2,
  PackageCheck,
  ShieldAlert,
} from 'lucide-react';

interface CustomerAcknowledgeModalProps {
  isOpen: boolean;
  bookingId: string;
  checkoutRecord: HandoverRecord | null;
  onClose: () => void;
  onSuccess: () => void;
}

export function CustomerAcknowledgeModal({
  isOpen,
  bookingId,
  checkoutRecord,
  onClose,
  onSuccess,
}: CustomerAcknowledgeModalProps) {
  const [isDisputed, setIsDisputed] = useState(false);
  const [acknowledgementNotes, setAcknowledgementNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isDisputed && !acknowledgementNotes.trim()) {
      setError('Please describe the issue or missing/damaged items before filing a dispute');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const res = await inventoryService.acknowledgeCheckOut({
        bookingId,
        acknowledgementNotes: acknowledgementNotes.trim() || null,
        isDisputed,
      });

      if (res.error) {
        setError(res.error);
        return;
      }

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to acknowledge return');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-gray-100">
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FDF0D5] text-[#780000]">
              <PackageCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-900">Acknowledge Return Handover</h3>
              <p className="text-xs text-gray-500">
                Confirm you have received your stored belongings back from the host
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Host notes if available */}
        {checkoutRecord && (
          <div className="mt-4 rounded-xl bg-gray-50 p-3.5 border border-gray-200/80 text-xs text-gray-700 space-y-1.5">
            <p className="font-semibold text-gray-900">Host Handover Summary</p>
            {checkoutRecord.inspectionNotes ? (
              <p className="text-gray-600">{checkoutRecord.inspectionNotes}</p>
            ) : (
              <p className="text-gray-400 italic">No additional host notes provided</p>
            )}

            {checkoutRecord.handoverEvidencePhotos &&
              checkoutRecord.handoverEvidencePhotos.length > 0 && (
                <div className="pt-2">
                  <span className="text-[11px] font-medium text-gray-400 block mb-1">
                    Host Return Photographs ({checkoutRecord.handoverEvidencePhotos.length})
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {checkoutRecord.handoverEvidencePhotos.map((photoUrl, idx) => (
                      <a
                        key={idx}
                        href={photoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="block h-12 w-12 overflow-hidden rounded-lg border border-gray-200 hover:opacity-85"
                      >
                        <img
                          src={photoUrl}
                          alt={`Evidence ${idx + 1}`}
                          className="h-full w-full object-cover"
                        />
                      </a>
                    ))}
                  </div>
                </div>
              )}
          </div>
        )}

        {/* Error notification */}
        {error && (
          <div className="mt-3 flex items-center gap-2 rounded-xl bg-red-50 p-3 text-xs text-[#780000] border border-red-200">
            <AlertTriangle className="h-4 w-4 shrink-0 text-[#C1121F]" />
            <p>{error}</p>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {/* Decision Choice */}
          <div className="space-y-2">
            <label
              className={`flex items-start gap-3 rounded-xl border p-3.5 cursor-pointer transition-colors ${
                !isDisputed
                  ? 'border-emerald-500 bg-emerald-50/50 text-emerald-950'
                  : 'border-gray-200 hover:bg-gray-50 text-gray-700'
              }`}
            >
              <input
                type="radio"
                name="ackDecision"
                checked={!isDisputed}
                onChange={() => setIsDisputed(false)}
                className="mt-0.5 h-4 w-4 text-emerald-600 focus:ring-emerald-500"
              />
              <div>
                <p className="font-semibold text-xs flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  All belongings received in good condition
                </p>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  Completes this storage rental booking with no outstanding issues.
                </p>
              </div>
            </label>

            <label
              className={`flex items-start gap-3 rounded-xl border p-3.5 cursor-pointer transition-colors ${
                isDisputed
                  ? 'border-red-400 bg-red-50/50 text-red-950'
                  : 'border-gray-200 hover:bg-gray-50 text-gray-700'
              }`}
            >
              <input
                type="radio"
                name="ackDecision"
                checked={isDisputed}
                onChange={() => setIsDisputed(true)}
                className="mt-0.5 h-4 w-4 text-[#780000] focus:ring-[#780000]"
              />
              <div>
                <p className="font-semibold text-xs flex items-center gap-1.5 text-[#780000]">
                  <ShieldAlert className="h-3.5 w-3.5 text-[#C1121F]" />
                  Report discrepancy / damaged or missing items
                </p>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  Flags this booking as Disputed for resolution and support review.
                </p>
              </div>
            </label>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              {isDisputed ? (
                <span>
                  Dispute Details <span className="text-red-500">*</span>
                </span>
              ) : (
                'Customer Feedback / Notes (Optional)'
              )}
            </label>
            <textarea
              rows={3}
              value={acknowledgementNotes}
              onChange={(e) => setAcknowledgementNotes(e.target.value)}
              placeholder={
                isDisputed
                  ? 'Please list which items were damaged, missing, or altered...'
                  : 'e.g. Excellent storage host, items were returned safely.'
              }
              required={isDisputed}
              className="w-full rounded-xl border border-gray-300 p-2.5 text-sm text-gray-900 focus:border-[#003049] focus:outline-none focus:ring-1 focus:ring-[#003049]"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="rounded-xl px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-100 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className={`inline-flex items-center gap-2 rounded-xl px-5 py-2 text-xs font-bold text-white transition-colors shadow-2xs disabled:opacity-50 ${
                isDisputed
                  ? 'bg-[#780000] hover:bg-[#600000]'
                  : 'bg-emerald-700 hover:bg-emerald-800'
              }`}
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{isDisputed ? 'Raise Return Dispute' : 'Confirm Return & Complete'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
