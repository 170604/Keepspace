import React, { useState } from 'react';
import type { HostBookingItem, HostBookingDetail } from '@keepspace/shared';
import { hostBookingService } from '../services/hostBookingService';
import {
  XCircle,
  AlertTriangle,
  X,
  Loader2,
  FileText,
} from 'lucide-react';

interface RejectBookingModalProps {
  isOpen: boolean;
  booking: HostBookingItem | HostBookingDetail | null;
  onClose: () => void;
  onSuccess: () => void;
}

const COMMON_REASONS = [
  'Capacity unavailable for requested date window',
  'Space undergoing maintenance or structural repairs',
  'Goods not suitable for this space type or environment',
  'Access schedule incompatible with requested rental dates',
];

export function RejectBookingModal({
  isOpen,
  booking,
  onClose,
  onSuccess,
}: RejectBookingModalProps) {
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !booking) return null;

  const trimmedReason = reason.trim();
  const isValidLength = trimmedReason.length >= 5 && trimmedReason.length <= 500;

  const handleReject = async () => {
    if (!isValidLength) {
      setError('Please provide a rejection reason with at least 5 characters.');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const res = await hostBookingService.rejectBooking(booking.id, trimmedReason);
      if (!res.success) {
        setError(res.error || 'Failed to reject booking request.');
        return;
      }
      setReason('');
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred while rejecting.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectPreset = (preset: string) => {
    setReason(preset);
    setError(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-gray-100 space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 text-[#C1121F] border border-rose-200">
              <XCircle className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-900">Decline Booking Request</h3>
              <p className="text-xs text-gray-500 font-mono">Reference: {booking.bookingReference}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-lg p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors disabled:opacity-50"
            aria-label="Close dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-[#C1121F] flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold">Action Required</p>
              <p>{error}</p>
            </div>
          </div>
        )}

        {/* Informational Message */}
        <div className="text-xs text-gray-600 space-y-2">
          <p>
            You are declining <strong>{booking.renterName}</strong>'s request for{' '}
            <strong>{booking.listingTitle}</strong> ({booking.startDate} &rarr; {booking.endDate}).
          </p>
          <p className="text-gray-500">
            A valid rejection reason is mandatory and will be recorded in the audit log and shared
            with the customer so they can find alternative storage.
          </p>
        </div>

        {/* Quick Reason Chips */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-gray-700 block">
            Quick Reasons:
          </label>
          <div className="flex flex-wrap gap-1.5">
            {COMMON_REASONS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => handleSelectPreset(preset)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors border text-left ${
                  reason === preset
                    ? 'bg-[#780000] text-white border-[#780000]'
                    : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        {/* Reason Textarea */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="rejectionReason" className="font-semibold text-gray-700 flex items-center gap-1.5">
              <FileText className="h-3.5 w-3.5 text-gray-400" />
              <span>Explanation to Customer *</span>
            </label>
            <span
              className={`font-mono text-[11px] ${
                trimmedReason.length > 500
                  ? 'text-rose-600 font-bold'
                  : trimmedReason.length >= 5
                  ? 'text-gray-500'
                  : 'text-amber-600'
              }`}
            >
              {trimmedReason.length}/500 chars (min 5)
            </span>
          </div>

          <textarea
            id="rejectionReason"
            rows={3}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              if (error) setError(null);
            }}
            placeholder="Explain clearly why this booking request cannot be accommodated..."
            className="w-full rounded-xl border border-gray-300 p-3 text-xs text-gray-900 placeholder:text-gray-400 focus:border-[#780000] focus:ring-1 focus:ring-[#780000] focus:outline-hidden resize-none"
            disabled={loading}
          />
        </div>

        {/* Modal Actions */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleReject}
            disabled={loading || !isValidLength}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#C1121F] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#a00f1a] transition-colors shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Declining...</span>
              </>
            ) : (
              <>
                <XCircle className="h-4 w-4" />
                <span>Decline Booking Request</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
