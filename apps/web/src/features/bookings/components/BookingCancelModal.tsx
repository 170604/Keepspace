import React, { useState } from 'react';
import { AlertTriangle, X, Loader2 } from 'lucide-react';

interface BookingCancelModalProps {
  isOpen: boolean;
  bookingReference: string;
  onClose: () => void;
  onConfirm: (reason: string) => Promise<void>;
  isLoading: boolean;
}

export function BookingCancelModal({
  isOpen,
  bookingReference,
  onClose,
  onConfirm,
  isLoading,
}: BookingCancelModalProps) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = reason.trim();
    if (trimmed.length < 5) {
      setError('Please provide a cancellation reason with at least 5 characters.');
      return;
    }
    setError(null);
    await onConfirm(trimmed);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-rose-100">
        <button
          type="button"
          onClick={onClose}
          disabled={isLoading}
          className="absolute right-4 top-4 text-gray-400 hover:text-gray-600 rounded-full p-1 transition-colors"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-start gap-4 mb-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-rose-50 text-[#C1121F]">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-gray-900">Cancel Booking Request</h3>
            <p className="text-xs text-gray-500">
              Reference: <span className="font-mono font-semibold text-gray-800">{bookingReference}</span>
            </p>
          </div>
        </div>

        <p className="text-xs text-gray-600 mb-4 leading-relaxed">
          Are you sure you want to cancel this storage reservation? This will immediately release your reserved space back to the marketplace.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Reason for Cancellation <span className="text-[#C1121F]">*</span>
            </label>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (error) setError(null);
              }}
              placeholder="e.g. Changed travel dates, found alternative storage space..."
              className="w-full rounded-xl border border-gray-200 bg-gray-50/50 p-3 text-xs text-gray-800 placeholder-gray-400 focus:bg-white focus:border-[#780000] focus:ring-1 focus:ring-[#780000] outline-hidden transition-all"
              disabled={isLoading}
            />
            {error && <p className="text-[11px] text-[#C1121F] mt-1 font-medium">{error}</p>}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="rounded-xl border border-gray-200 px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Keep Booking
            </button>
            <button
              type="submit"
              disabled={isLoading || reason.trim().length < 5}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#C1121F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#a00f1a] disabled:opacity-50 transition-colors shadow-xs"
            >
              {isLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>Confirm Cancellation</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
