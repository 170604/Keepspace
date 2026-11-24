import React from 'react';
import type { InventoryItem } from '@keepspace/shared';
import { InventoryStatusBadge } from './InventoryStatusBadge';
import {
  Package,
  AlertTriangle,
  Sparkles,
  Edit2,
  Trash2,
  CheckCircle,
  Eye,
  Camera,
  Info,
} from 'lucide-react';

interface InventoryItemCardProps {
  item: InventoryItem;
  canEdit?: boolean;
  canInspect?: boolean;
  onEdit?: (item: InventoryItem) => void;
  onDelete?: (item: InventoryItem) => void;
  onInspect?: (item: InventoryItem) => void;
}

export function InventoryItemCard({
  item,
  canEdit = false,
  canInspect = false,
  onEdit,
  onDelete,
  onInspect,
}: InventoryItemCardProps) {
  const isDiscrepant =
    item.inspectionStatus === 'disputed' ||
    (item.inspectedQuantity !== null && item.inspectedQuantity !== item.declaredQuantity) ||
    (item.inspectedCondition !== null &&
      ['damaged', 'missing'].includes(item.inspectedCondition));

  const categoryDisplayNames: Record<string, string> = {
    household: 'Household',
    luggage: 'Luggage & Bags',
    furniture: 'Furniture',
    electronics: 'Electronics',
    business_inventory: 'Business Goods',
    other: 'Other Goods',
  };

  const conditionDisplayNames: Record<string, string> = {
    new: 'Brand New',
    like_new: 'Like New',
    good: 'Good Condition',
    fair: 'Fair / Usable',
    worn: 'Worn Condition',
    damaged: 'Damaged',
    missing: 'Missing',
  };

  return (
    <div
      className={`rounded-2xl border p-5 transition-all duration-200 bg-white ${
        isDiscrepant
          ? 'border-amber-300 ring-1 ring-amber-200 shadow-sm'
          : 'border-gray-200 hover:border-gray-300 shadow-2xs'
      }`}
    >
      {/* Top Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FDF0D5] text-[#780000]">
            <Package className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="font-bold text-gray-900 text-base">{item.name}</h4>
              {item.isFragile && (
                <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900 border border-amber-300">
                  <AlertTriangle className="h-3 w-3 text-amber-700" />
                  Fragile
                </span>
              )}
            </div>
            <p className="text-xs text-gray-500 font-medium">
              {categoryDisplayNames[item.category] || item.category}
              {item.dimensionsApprox && ` • Dim: ${item.dimensionsApprox}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <InventoryStatusBadge status={item.inspectionStatus} type="item" size="sm" />
          {canEdit && (
            <div className="flex items-center gap-1 ml-2">
              {onEdit && (
                <button
                  type="button"
                  onClick={() => onEdit(item)}
                  className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 hover:text-gray-800 transition-colors"
                  aria-label="Edit item"
                >
                  <Edit2 className="h-4 w-4" />
                </button>
              )}
              {onDelete && (
                <button
                  type="button"
                  onClick={() => onDelete(item)}
                  className="rounded-lg p-1.5 text-red-500 hover:bg-red-50 hover:text-red-700 transition-colors"
                  aria-label="Delete item"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          )}
          {canInspect && onInspect && (
            <button
              type="button"
              onClick={() => onInspect(item)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#003049] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#002235] transition-colors shadow-2xs ml-2"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>{item.inspectionStatus === 'pending' ? 'Inspect' : 'Re-inspect'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Discrepancy Alert Banner */}
      {isDiscrepant && (
        <div className="mt-3 flex items-start gap-2.5 rounded-xl bg-amber-50 p-3 border border-amber-200 text-xs text-amber-900">
          <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Inspection Discrepancy Recorded</p>
            <p className="mt-0.5 text-amber-800">
              Host observed {item.inspectedQuantity ?? 0} item(s) in{' '}
              {conditionDisplayNames[item.inspectedCondition || ''] || item.inspectedCondition || 'unspecified'}{' '}
              condition (Declared: {item.declaredQuantity} in {conditionDisplayNames[item.declaredCondition]}).
            </p>
          </div>
        </div>
      )}

      {/* Item Body: Declared vs Inspected Comparison */}
      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        {/* Customer Declared Box */}
        <div className="rounded-xl bg-gray-50/80 p-3 border border-gray-100 space-y-2">
          <div className="flex items-center justify-between font-semibold text-gray-700 border-b border-gray-200/60 pb-1.5">
            <span className="flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-[#003049]" />
              Customer Declared
            </span>
            <span className="font-bold text-gray-900">Qty: {item.declaredQuantity}</span>
          </div>

          <div className="space-y-1 text-gray-600">
            <p>
              <span className="text-gray-400">Condition:</span>{' '}
              <span className="font-medium text-gray-800">
                {conditionDisplayNames[item.declaredCondition] || item.declaredCondition}
              </span>
            </p>
            {item.description && (
              <p>
                <span className="text-gray-400">Description:</span>{' '}
                <span className="text-gray-700">{item.description}</span>
              </p>
            )}
            {item.specialInstructions && (
              <p>
                <span className="text-gray-400">Handling:</span>{' '}
                <span className="text-gray-700">{item.specialInstructions}</span>
              </p>
            )}
          </div>

          {/* Customer Photos */}
          {item.declaredPhotos && item.declaredPhotos.length > 0 && (
            <div className="pt-1.5">
              <span className="text-[11px] font-medium text-gray-400 block mb-1">
                Item Photographs ({item.declaredPhotos.length})
              </span>
              <div className="flex flex-wrap gap-1.5">
                {item.declaredPhotos.map((photoUrl, idx) => (
                  <a
                    key={idx}
                    href={photoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="block h-12 w-12 overflow-hidden rounded-lg border border-gray-200 hover:opacity-85 transition-opacity"
                  >
                    <img
                      src={photoUrl}
                      alt={`${item.name} photo ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Host Inspected Box */}
        <div
          className={`rounded-xl p-3 border space-y-2 ${
            item.inspectionStatus === 'pending'
              ? 'bg-slate-50/50 border-dashed border-gray-200 text-gray-400'
              : 'bg-blue-50/40 border-blue-100 text-gray-600'
          }`}
        >
          <div className="flex items-center justify-between font-semibold border-b border-gray-200/60 pb-1.5">
            <span className="flex items-center gap-1.5 text-gray-700">
              <CheckCircle className="h-3.5 w-3.5 text-blue-600" />
              Host Arrival Inspection
            </span>
            {item.inspectedQuantity !== null && (
              <span className="font-bold text-gray-900">Qty: {item.inspectedQuantity}</span>
            )}
          </div>

          {item.inspectionStatus === 'pending' ? (
            <div className="flex flex-col items-center justify-center py-4 text-center">
              <Info className="h-5 w-5 text-gray-300 mb-1" />
              <p className="text-gray-500 font-medium">Pending host physical arrival check</p>
            </div>
          ) : (
            <div className="space-y-1">
              <p>
                <span className="text-gray-400">Observed Condition:</span>{' '}
                <span className="font-semibold text-gray-900">
                  {conditionDisplayNames[item.inspectedCondition || ''] ||
                    item.inspectedCondition ||
                    'Not recorded'}
                </span>
              </p>
              {item.inspectionNotes && (
                <p>
                  <span className="text-gray-400">Host Notes:</span>{' '}
                  <span className="text-gray-800">{item.inspectionNotes}</span>
                </p>
              )}

              {/* Host Arrival Photos */}
              {item.inspectionPhotos && item.inspectionPhotos.length > 0 && (
                <div className="pt-1.5">
                  <span className="text-[11px] font-medium text-gray-400 block mb-1">
                    Arrival Evidence ({item.inspectionPhotos.length})
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {item.inspectionPhotos.map((photoUrl, idx) => (
                      <a
                        key={idx}
                        href={photoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="block h-12 w-12 overflow-hidden rounded-lg border border-blue-200 hover:opacity-85 transition-opacity"
                      >
                        <img
                          src={photoUrl}
                          alt={`Inspection photo ${idx + 1}`}
                          className="h-full w-full object-cover"
                        />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
