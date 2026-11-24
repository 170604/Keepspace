import React, { useState } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Loader2, X } from 'lucide-react';

interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (reason?: string) => Promise<void> | void;
  title: string;
  description: string;
  confirmLabel?: string;
  variant?: 'danger' | 'warning' | 'success';
  requireReason?: boolean;
  reasonPlaceholder?: string;
  reasonLabel?: string;
  isSubmitting?: boolean;
}

export function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm Action',
  variant = 'danger',
  requireReason = false,
  reasonPlaceholder = 'Please explain the rationale for this decision (min 5 chars)...',
  reasonLabel = 'Decision Reason',
  isSubmitting = false,
}: ConfirmModalProps) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (requireReason && (!reason.trim() || reason.trim().length < 5)) {
      setError('A mandatory reason of at least 5 characters is required.');
      return;
    }
    setError(null);
    await onConfirm(reason.trim());
  };

  const buttonStyles = {
    danger: 'bg-[#780000] hover:bg-[#600000] text-white',
    warning: 'bg-amber-600 hover:bg-amber-700 text-white',
    success: 'bg-emerald-600 hover:bg-emerald-700 text-white',
  };

  const iconStyles = {
    danger: 'bg-rose-50 text-[#780000] ring-rose-100',
    warning: 'bg-amber-50 text-amber-700 ring-amber-100',
    success: 'bg-emerald-50 text-emerald-700 ring-emerald-100',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-gray-100 space-y-5">
        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          className="absolute top-4 right-4 rounded-full p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-start gap-4">
          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-4 ${iconStyles[variant]}`}>
            {variant === 'success' ? (
              <CheckCircle2 className="h-6 w-6" />
            ) : variant === 'warning' ? (
              <AlertTriangle className="h-6 w-6" />
            ) : (
              <AlertCircle className="h-6 w-6" />
            )}
          </div>

          <div className="space-y-1">
            <h3 className="text-lg font-bold text-gray-900">{title}</h3>
            <p className="text-xs text-gray-600 leading-relaxed">{description}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {requireReason && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-gray-700">
                {reasonLabel} <span className="text-red-600">*</span>
              </label>
              <textarea
                rows={3}
                required
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value);
                  if (error) setError(null);
                }}
                placeholder={reasonPlaceholder}
                className="w-full rounded-xl border border-gray-300 p-2.5 text-xs text-gray-900 focus:border-[#780000] focus:ring-1 focus:ring-[#780000] focus:outline-hidden"
              />
              {error && <p className="text-[11px] font-medium text-red-600">{error}</p>}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-full px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-100 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className={`inline-flex items-center justify-center gap-2 rounded-full px-5 py-2 text-xs font-bold shadow-xs transition-colors cursor-pointer ${buttonStyles[variant]}`}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Processing...</span>
                </>
              ) : (
                confirmLabel
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
