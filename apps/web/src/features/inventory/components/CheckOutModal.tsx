import React, { useState } from 'react';
import { inventoryService } from '../services/inventoryService';
import {
  LogOut,
  Camera,
  X,
  Upload,
  Trash2,
  AlertCircle,
  Loader2,
  Info,
} from 'lucide-react';

interface CheckOutModalProps {
  isOpen: boolean;
  bookingId: string;
  itemCount: number;
  onClose: () => void;
  onSuccess: () => void;
}

export function CheckOutModal({
  isOpen,
  bookingId,
  itemCount,
  onClose,
  onSuccess,
}: CheckOutModalProps) {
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
      setError('You can upload a maximum of 10 return photos.');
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

    try {
      setLoading(true);
      setError(null);

      const res = await inventoryService.initiateCheckOut({
        bookingId,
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
      setError(err.message || 'Failed to initiate check-out');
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
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-100 text-[#003049]">
              <LogOut className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-900">Initiate Storage Return</h3>
              <p className="text-xs text-gray-500">
                Retrieve and hand back {itemCount} customer stored belongings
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

        {/* Notice */}
        <div className="mt-4 rounded-xl bg-blue-50 p-3 border border-blue-200 text-xs text-blue-900 flex items-start gap-2.5">
          <Info className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Customer Handover Acknowledgment Required</p>
            <p className="mt-0.5 text-blue-800">
              Initiating return records physical release. The booking will only complete once the
              customer confirms receipt and acknowledges condition.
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
              Return Handover Notes
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. All items retrieved from Unit 14 and presented in good order to customer."
              className="w-full rounded-xl border border-gray-300 p-2.5 text-sm text-gray-900 focus:border-[#003049] focus:outline-none focus:ring-1 focus:ring-[#003049]"
            />
          </div>

          {/* Evidence photos */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-gray-700">
                Return Photographs ({photos.length}/10)
              </label>
              <span className="text-[11px] text-gray-400">Proof of condition upon exit</span>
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
                      alt={`Return photo ${idx + 1}`}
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
                      <span>Uploading return photo...</span>
                    </>
                  ) : (
                    <>
                      <Camera className="h-4 w-4 text-gray-500" />
                      <span>Upload Return Evidence Photo</span>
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
              className="inline-flex items-center gap-2 rounded-xl bg-[#003049] px-5 py-2 text-xs font-bold text-white hover:bg-[#002235] transition-colors shadow-2xs disabled:opacity-50"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Initiate Return Handover</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
