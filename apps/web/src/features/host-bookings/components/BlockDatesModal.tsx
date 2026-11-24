import React, { useState } from 'react';
import { hostBookingService } from '../services/hostBookingService';
import {
  Calendar,
  AlertTriangle,
  X,
  Loader2,
  FileText,
  ShieldAlert,
} from 'lucide-react';

interface BlockDatesModalProps {
  isOpen: boolean;
  listingId: string;
  listingTitle: string;
  onClose: () => void;
  onSuccess: () => void;
}

export function BlockDatesModal({
  isOpen,
  listingId,
  listingTitle,
  onClose,
  onSuccess,
}: BlockDatesModalProps) {
  const today = new Date().toISOString().slice(0, 10);
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);
  const [reason, setReason] = useState<'maintenance' | 'host_reserved' | 'manual_block'>('maintenance');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (endDate < startDate) {
      setError('End date cannot be prior to start date.');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const res = await hostBookingService.addAvailabilityBlock({
        listingId,
        startDate,
        endDate,
        reason,
        notes: notes.trim() || null,
      });

      if (!res.success) {
        setError(res.error || 'Failed to configure blackout block.');
        return;
      }

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred.');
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
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-800 border border-amber-200">
              <Calendar className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-900">Block Calendar Dates</h3>
              <p className="text-xs text-gray-500 truncate max-w-[280px]">{listingTitle}</p>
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
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold">Availability Conflict</p>
              <p>{error}</p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Date Range Inputs */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="blockStartDate" className="text-xs font-semibold text-gray-700 block">
                Start Date *
              </label>
              <input
                id="blockStartDate"
                type="date"
                min={today}
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  if (endDate < e.target.value) setEndDate(e.target.value);
                  if (error) setError(null);
                }}
                className="w-full rounded-xl border border-gray-300 p-2.5 text-xs text-gray-900 focus:border-[#780000] focus:ring-1 focus:ring-[#780000] focus:outline-hidden"
                required
                disabled={loading}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="blockEndDate" className="text-xs font-semibold text-gray-700 block">
                End Date *
              </label>
              <input
                id="blockEndDate"
                type="date"
                min={startDate || today}
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  if (error) setError(null);
                }}
                className="w-full rounded-xl border border-gray-300 p-2.5 text-xs text-gray-900 focus:border-[#780000] focus:ring-1 focus:ring-[#780000] focus:outline-hidden"
                required
                disabled={loading}
              />
            </div>
          </div>

          {/* Reason Selection */}
          <div className="space-y-1.5">
            <label htmlFor="blockReason" className="text-xs font-semibold text-gray-700 block">
              Blackout Reason *
            </label>
            <select
              id="blockReason"
              value={reason}
              onChange={(e) => setReason(e.target.value as any)}
              className="w-full rounded-xl border border-gray-300 p-2.5 text-xs text-gray-900 focus:border-[#780000] focus:ring-1 focus:ring-[#780000] focus:outline-hidden bg-white"
              disabled={loading}
            >
              <option value="maintenance">Maintenance / Physical Repair</option>
              <option value="host_reserved">Host Reserved / Personal Usage</option>
              <option value="manual_block">General Manual Block</option>
            </select>
          </div>

          {/* Notes (Optional) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="blockNotes" className="font-semibold text-gray-700 flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-gray-400" />
                <span>Notes (Optional)</span>
              </label>
              <span className="font-mono text-[11px] text-gray-400">{notes.length}/500</span>
            </div>
            <textarea
              id="blockNotes"
              rows={2}
              maxLength={500}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Annual pest control treatment and warehouse gate repair..."
              className="w-full rounded-xl border border-gray-300 p-2.5 text-xs text-gray-900 placeholder:text-gray-400 focus:border-[#780000] focus:ring-1 focus:ring-[#780000] focus:outline-hidden resize-none"
              disabled={loading}
            />
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3 text-[11px] text-amber-900 flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
            <p>
              Dates cannot be blocked if they conflict with an existing confirmed reservation.
              Existing confirmed bookings will always take precedence.
            </p>
          </div>

          {/* Actions */}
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
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#780000] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#600000] transition-colors shadow-xs disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Validating & Blocking...</span>
                </>
              ) : (
                <span>Block Selected Dates</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
