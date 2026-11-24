import React, { useState } from 'react';
import type { HostBookingItem, HostBookingDetail } from '@keepspace/shared';
import { hostBookingService } from '../services/hostBookingService';
import { formatINR } from '@keepspace/shared';
import {
  CheckCircle2,
  AlertTriangle,
  Calendar,
  Layers,
  IndianRupee,
  User,
  X,
  Loader2,
} from 'lucide-react';

interface AcceptBookingModalProps {
  isOpen: boolean;
  booking: HostBookingItem | HostBookingDetail | null;
  onClose: () => void;
  onSuccess: () => void;
}

export function AcceptBookingModal({
  isOpen,
  booking,
  onClose,
  onSuccess,
}: AcceptBookingModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !booking) return null;

  const start = new Date(booking.startDate);
  const end = new Date(booking.endDate);
  const days = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1);

  const handleAccept = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await hostBookingService.acceptBooking(booking.id);
      if (!res.success) {
        setError(res.error || 'Failed to accept booking request.');
        return;
      }
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred while accepting.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-gray-100 space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-900">Accept Booking Request</h3>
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
              <p className="font-semibold">Unable to accept booking</p>
              <p>{error}</p>
            </div>
          </div>
        )}

        {/* Booking Summary Box */}
        <div className="rounded-xl border border-gray-200 bg-gray-50/80 p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-gray-500">Listing:</span>
            <span className="font-semibold text-gray-900 text-right truncate max-w-[240px]">
              {booking.listingTitle}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-gray-500">Customer:</span>
            <span className="font-medium text-gray-800 flex items-center gap-1.5">
              <User className="h-3.5 w-3.5 text-gray-400" />
              <span>{booking.renterName}</span>
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-gray-500">Rental Period:</span>
            <span className="font-medium text-gray-800 flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-gray-400" />
              <span>
                {booking.startDate} &rarr; {booking.endDate} ({days} days)
              </span>
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-gray-500">Allocated Space:</span>
            <span className="font-medium text-gray-800 flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 text-gray-400" />
              <span>
                {booking.volumeCuft} cu. ft. / {booking.areaSqft} sq. ft.
              </span>
            </span>
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-gray-200">
            <span className="font-semibold text-gray-700">Estimated Host Payout:</span>
            <span className="font-bold text-gray-900 font-mono text-sm flex items-center gap-0.5 text-[#003049]">
              <IndianRupee className="h-3.5 w-3.5" />
              <span>{formatINR(booking.hostPayoutAmountPaise)}</span>
            </span>
          </div>
        </div>

        {/* Commitment Warning Notice */}
        <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-xs text-amber-900 flex items-start gap-2.5">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
          <p>
            By confirming, you commit this capacity for the specified dates. The customer will be
            notified that their reservation is confirmed.
          </p>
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
            onClick={handleAccept}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-800 transition-colors shadow-xs disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Confirming...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" />
                <span>Confirm & Accept Booking</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
