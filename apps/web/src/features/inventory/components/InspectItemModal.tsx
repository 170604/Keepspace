import React, { useState, useEffect } from 'react';
import type {
  InventoryItem,
  InspectedCondition,
  InspectionStatus,
} from '@keepspace/shared';
import { inventoryService } from '../services/inventoryService';
import {
  CheckCircle2,
  AlertTriangle,
  X,
  Upload,
  Trash2,
  Loader2,
  Camera,
  Info,
} from 'lucide-react';

interface InspectItemModalProps {
  isOpen: boolean;
  bookingId: string;
  item: InventoryItem | null;
  onClose: () => void;
  onSuccess: () => void;
}

export function InspectItemModal({
  isOpen,
  bookingId,
  item,
  onClose,
  onSuccess,
}: InspectItemModalProps) {
  const [inspectedQuantity, setInspectedQuantity] = useState(1);
  const [inspectedCondition, setInspectedCondition] = useState<InspectedCondition>('good');
  const [inspectionStatus, setInspectionStatus] = useState<InspectionStatus>('accepted');
  const [notes, setNotes] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);

  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (item) {
      setInspectedQuantity(item.inspectedQuantity !== null ? item.inspectedQuantity : item.declaredQuantity);
      setInspectedCondition(
        (item.inspectedCondition as InspectedCondition) ||
          (item.declaredCondition as InspectedCondition) ||
          'good'
      );
      setInspectionStatus(item.inspectionStatus === 'pending' ? 'accepted' : item.inspectionStatus);
      setNotes(item.inspectionNotes || '');
      setPhotos(item.inspectionPhotos || []);
    }
    setError(null);
  }, [item, isOpen]);

  if (!isOpen || !item) return null;

  const isQuantityMismatch = inspectedQuantity !== item.declaredQuantity;
  const isConditionMismatch = ['damaged', 'missing'].includes(inspectedCondition);
  const hasDiscrepancy = isQuantityMismatch || isConditionMismatch;

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    if (photos.length + files.length > 10) {
      setError('You can upload a maximum of 10 arrival photos.');
      return;
    }

    try {
      setUploadingPhoto(true);
      setError(null);

      const newUrls: string[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const res = await inventoryService.uploadInventoryPhoto(bookingId, file);
        if (res.error) {
          setError(res.error);
          return;
        }
        if (res.url) {
          newUrls.push(res.url);
        }
      }

      setPhotos((prev) => [...prev, ...newUrls]);
    } catch (err: any) {
      setError(err.message || 'Failed to upload photo');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleRemovePhoto = (index: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (inspectedQuantity < 0) {
      setError('Inspected quantity cannot be negative');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      // If discrepancy exists and status was still marked accepted, auto-switch or confirm
      let effectiveStatus = inspectionStatus;
      if (hasDiscrepancy && inspectionStatus === 'accepted') {
        effectiveStatus = 'disputed';
      }

      const res = await inventoryService.recordItemInspection({
        itemId: item.id,
        inspectedQuantity,
        inspectedCondition,
        inspectionStatus: effectiveStatus,
        notes: notes.trim() || null,
        photos,
      });

      if (res.error) {
        setError(res.error);
        return;
      }

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to record inspection');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl border border-gray-100">
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-gray-100">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#003049]">
              Physical Inspection
            </span>
            <h3 className="text-lg font-bold text-gray-900 mt-0.5">{item.name}</h3>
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

        {/* Declared Baseline Info Box */}
        <div className="mt-4 rounded-xl bg-gray-50 p-3.5 border border-gray-200/80 text-xs text-gray-700 space-y-1">
          <div className="flex justify-between items-center font-semibold text-gray-900 mb-1">
            <span>Customer Baseline</span>
            <span>Declared Qty: {item.declaredQuantity}</span>
          </div>
          <p>
            <span className="text-gray-400">Declared Condition:</span>{' '}
            <span className="font-medium text-gray-800 capitalize">{item.declaredCondition}</span>
            {item.isFragile && ' • (Fragile)'}
          </p>
          {item.description && (
            <p>
              <span className="text-gray-400">Notes:</span> {item.description}
            </p>
          )}
        </div>

        {/* Discrepancy Live Warning */}
        {hasDiscrepancy && (
          <div className="mt-3 flex items-start gap-2.5 rounded-xl bg-amber-50 p-3 text-xs text-amber-900 border border-amber-200">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
            <div>
              <p className="font-semibold">Mismatch will be recorded as a Discrepancy</p>
              <p className="mt-0.5 text-amber-800">
                A permanent discrepancy record will be logged with customer-declared values
                preserved.
              </p>
            </div>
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
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Observed Quantity <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min={0}
                max={1000}
                value={inspectedQuantity}
                onChange={(e) => setInspectedQuantity(parseInt(e.target.value) || 0)}
                required
                className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-[#003049] focus:outline-none focus:ring-1 focus:ring-[#003049]"
              />
              <span className="text-[10px] text-gray-400">0 if item is completely missing</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Observed Condition <span className="text-red-500">*</span>
              </label>
              <select
                value={inspectedCondition}
                onChange={(e) => setInspectedCondition(e.target.value as InspectedCondition)}
                className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-[#003049] focus:outline-none focus:ring-1 focus:ring-[#003049] bg-white"
              >
                <option value="new">Brand New</option>
                <option value="like_new">Like New</option>
                <option value="good">Good Condition</option>
                <option value="fair">Fair / Scuffed</option>
                <option value="worn">Worn / Weathered</option>
                <option value="damaged">Damaged / Broken</option>
                <option value="missing">Missing / Not Handed Over</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Inspection Decision <span className="text-red-500">*</span>
            </label>
            <select
              value={inspectionStatus}
              onChange={(e) => setInspectionStatus(e.target.value as InspectionStatus)}
              className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-[#003049] focus:outline-none focus:ring-1 focus:ring-[#003049] bg-white"
            >
              <option value="accepted">Accepted for Storage</option>
              <option value="disputed">Flag Discrepancy / Mismatch</option>
              <option value="rejected">Reject Item (Unsuitable / Hazardous)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Inspection Notes / Evidence
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Minor scratches observed on right side; customer acknowledged"
              className="w-full rounded-xl border border-gray-300 p-2.5 text-sm text-gray-900 focus:border-[#003049] focus:outline-none focus:ring-1 focus:ring-[#003049]"
            />
          </div>

          {/* Arrival Photographs */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-gray-700">
                Arrival Photos ({photos.length}/10)
              </label>
              <span className="text-[11px] text-gray-400">Proof of condition upon receipt</span>
            </div>

            {photos.length > 0 && (
              <div className="grid grid-cols-4 gap-2 mb-3">
                {photos.map((photoUrl, idx) => (
                  <div
                    key={idx}
                    className="relative group h-16 w-full rounded-xl overflow-hidden border border-gray-200 bg-gray-50"
                  >
                    <img
                      src={photoUrl}
                      alt={`Inspection photo ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemovePhoto(idx)}
                      className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {photos.length < 10 && (
              <label className="flex flex-col items-center justify-center border-2 border-dashed border-gray-200 rounded-xl p-3 hover:border-gray-400 cursor-pointer bg-gray-50/50 transition-colors">
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  onChange={handlePhotoUpload}
                  disabled={uploadingPhoto}
                  className="hidden"
                />
                <div className="flex items-center gap-2 text-xs font-medium text-gray-600">
                  {uploadingPhoto ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin text-[#003049]" />
                      <span>Uploading photo...</span>
                    </>
                  ) : (
                    <>
                      <Camera className="h-4 w-4 text-gray-500" />
                      <span>Take / Upload Arrival Photo</span>
                    </>
                  )}
                </div>
              </label>
            )}
          </div>

          {/* Modal Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
            <button
              type="button"
              onClick={onClose}
              disabled={loading || uploadingPhoto}
              className="rounded-xl px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-100 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || uploadingPhoto}
              className="inline-flex items-center gap-2 rounded-xl bg-[#003049] px-5 py-2 text-xs font-bold text-white hover:bg-[#002235] transition-colors shadow-2xs disabled:opacity-50"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Save Inspection</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
