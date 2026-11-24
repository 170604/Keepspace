import React from 'react';
import type { InventoryDiscrepancy } from '@keepspace/shared';
import { AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';

interface DiscrepanciesListProps {
  discrepancies: InventoryDiscrepancy[];
  className?: string;
}

export function DiscrepanciesList({
  discrepancies,
  className = '',
}: DiscrepanciesListProps) {
  if (!discrepancies || discrepancies.length === 0) {
    return null;
  }

  const typeLabels: Record<string, string> = {
    missing_item: 'Missing Item',
    quantity_mismatch: 'Quantity Mismatch',
    condition_damaged: 'Condition Damaged',
    unapproved_item: 'Unapproved Item',
    other: 'Discrepancy',
  };

  return (
    <div className={`rounded-2xl border border-amber-300 bg-amber-50/40 p-5 shadow-2xs ${className}`}>
      <div className="flex items-center gap-2 mb-3">
        <ShieldAlert className="h-5 w-5 text-amber-700" />
        <h4 className="font-bold text-amber-950 text-sm">
          Recorded Handover Discrepancies ({discrepancies.length})
        </h4>
      </div>
      <p className="text-xs text-amber-800 mb-4">
        Discrepancies preserve customer baseline records while maintaining host observation evidence.
      </p>

      <div className="space-y-3">
        {discrepancies.map((disc) => (
          <div
            key={disc.id}
            className="rounded-xl border border-amber-200 bg-white p-3.5 shadow-2xs text-xs space-y-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-2">
              <div className="flex items-center gap-2">
                <span className="font-bold text-gray-900">{disc.itemName || 'Inventory Item'}</span>
                <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900 border border-amber-300 uppercase">
                  {typeLabels[disc.discrepancyType] || disc.discrepancyType}
                </span>
                <span className="rounded-md bg-gray-100 px-2 py-0.5 text-[10px] font-medium text-gray-600">
                  Phase: {disc.phase === 'check_in' ? 'Check-In' : 'Check-Out'}
                </span>
              </div>
              <span className="text-[11px] text-gray-400">
                {new Date(disc.createdAt).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
              <div className="rounded-lg bg-gray-50 p-2 border border-gray-100">
                <span className="text-gray-400 block font-medium">Customer Declared:</span>
                <span className="font-semibold text-gray-800">{disc.declaredValue}</span>
              </div>
              <div className="rounded-lg bg-amber-50/70 p-2 border border-amber-100">
                <span className="text-amber-700 block font-medium">Host Observed:</span>
                <span className="font-semibold text-amber-950">{disc.observedValue}</span>
              </div>
            </div>

            {disc.notes && <p className="text-gray-700 text-xs italic">"{disc.notes}"</p>}

            {/* Evidence photos */}
            {disc.evidencePhotos && disc.evidencePhotos.length > 0 && (
              <div className="pt-1">
                <span className="text-[10px] font-semibold text-gray-400 block mb-1">
                  Evidence Photos ({disc.evidencePhotos.length})
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {disc.evidencePhotos.map((photoUrl, idx) => (
                    <a
                      key={idx}
                      href={photoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="block h-10 w-10 overflow-hidden rounded-lg border border-gray-200 hover:opacity-85"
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
        ))}
      </div>
    </div>
  );
}
