import React, { useState } from 'react';
import { inventoryService } from '../services/inventoryService';
import {
  PackageCheck,
  MapPin,
  Camera,
  X,
  Upload,
  Trash2,
  AlertCircle,
  Loader2,
  CheckCircle2,
} from 'lucide-react';

interface CheckInModalProps {
  isOpen: boolean;
  bookingId: string;
  itemCount: number;
  onClose: () => void;
  onSuccess: () => void;
}

export function CheckInModal({
  isOpen,
  bookingId,
  itemCount,
  onClose,
  onSuccess,
}: CheckInModalProps) {
  const [storageLocationRef, setStorageLocationRef] = useState('');
  const [notes, setNotes] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);

  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    if (photos.length + files.length > 10) {
      setError('You can upload a maximum of 10 handover photos.');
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
    if (!storageLocationRef.trim()) {
      setError('Please specify a storage location reference (e.g. Bay 4, Shelf 2)');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const res = await inventoryService.performCheckIn({
        bookingId,
        storageLocationRef: storageLocationRef.trim(),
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
      setError(err.message || 'Failed to perform check-in');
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
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
              <PackageCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-900">Physical Storage Check-In</h3>
              <p className="text-xs text-gray-500">
                Confirm receipt and allocate storage unit for {itemCount} inspected items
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

        {/* Precondition highlight */}
        <div className="mt-4 rounded-xl bg-emerald-50 p-3 border border-emerald-200 text-xs text-emerald-900 flex items-start gap-2.5">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Atomic Status Transition</p>
            <p className="mt-0.5 text-emerald-800">
              Completing check-in will atomically transition this booking to{' '}
              <span className="font-bold">Active</span> and record a permanent check-in handover event.
            </p>
          </div>
        </div>

        {/* Error notification */}
        {error && (
          <div className="mt-3 flex items-center gap-2 rounded-xl bg-red-50 p-3 text-xs text-[#780000] border border-red-200">
            <AlertCircle className="h-4 w-4 shrink-0 text-[#C1121F]" />
            <p>{error}</p>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Storage Location Reference <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <MapPin className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
              <input
                type="text"
                value={storageLocationRef}
                onChange={(e) => setStorageLocationRef(e.target.value)}
                placeholder="e.g. Section B, Locker 14 or Shelf Unit 3"
                required
                className="w-full rounded-xl border border-gray-300 pl-9 pr-3 py-2 text-sm text-gray-900 focus:border-[#003049] focus:outline-none focus:ring-1 focus:ring-[#003049]"
              />
            </div>
            <p className="mt-1 text-[11px] text-gray-400">
              Helps locate items during the storage period and at check-out
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Check-In Notes / Padlock Details
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Customer provided own padlock. Gate security badge #109 issued."
              className="w-full rounded-xl border border-gray-300 p-2.5 text-sm text-gray-900 focus:border-[#003049] focus:outline-none focus:ring-1 focus:ring-[#003049]"
            />
          </div>

          {/* Evidence photos */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-gray-700">
                Handover Evidence Photos ({photos.length}/10)
              </label>
              <span className="text-[11px] text-gray-400">Items inside allocated space</span>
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
                      alt={`Handover photo ${idx + 1}`}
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
                      <span>Uploading evidence...</span>
                    </>
                  ) : (
                    <>
                      <Camera className="h-4 w-4 text-gray-500" />
                      <span>Upload Storage Evidence Photo</span>
                    </>
                  )}
                </div>
              </label>
            )}
          </div>

          {/* Actions */}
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
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-800 transition-colors shadow-2xs disabled:opacity-50"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Confirm Physical Check-In</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
