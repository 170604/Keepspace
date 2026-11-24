import React, { useState, useEffect } from 'react';
import type {
  InventoryItem,
  InventoryItemCategory,
  DeclaredCondition,
} from '@keepspace/shared';
import { inventoryService } from '../services/inventoryService';
import {
  PackagePlus,
  X,
  Upload,
  Trash2,
  AlertCircle,
  Loader2,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';

interface AddInventoryItemModalProps {
  isOpen: boolean;
  bookingId: string;
  manifestId?: string;
  editingItem?: InventoryItem | null;
  onClose: () => void;
  onSuccess: () => void;
}

export function AddInventoryItemModal({
  isOpen,
  bookingId,
  manifestId,
  editingItem,
  onClose,
  onSuccess,
}: AddInventoryItemModalProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<InventoryItemCategory>('household');
  const [description, setDescription] = useState('');
  const [declaredQuantity, setDeclaredQuantity] = useState(1);
  const [declaredCondition, setDeclaredCondition] = useState<DeclaredCondition>('good');
  const [isFragile, setIsFragile] = useState(false);
  const [dimensionsApprox, setDimensionsApprox] = useState('');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [declaredPhotos, setDeclaredPhotos] = useState<string[]>([]);

  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (editingItem) {
      setName(editingItem.name);
      setCategory(editingItem.category);
      setDescription(editingItem.description || '');
      setDeclaredQuantity(editingItem.declaredQuantity);
      setDeclaredCondition(editingItem.declaredCondition);
      setIsFragile(editingItem.isFragile);
      setDimensionsApprox(editingItem.dimensionsApprox || '');
      setSpecialInstructions(editingItem.specialInstructions || '');
      setDeclaredPhotos(editingItem.declaredPhotos || []);
    } else {
      setName('');
      setCategory('household');
      setDescription('');
      setDeclaredQuantity(1);
      setDeclaredCondition('good');
      setIsFragile(false);
      setDimensionsApprox('');
      setSpecialInstructions('');
      setDeclaredPhotos([]);
    }
    setError(null);
  }, [editingItem, isOpen]);

  if (!isOpen) return null;

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    if (declaredPhotos.length + files.length > 10) {
      setError('You can upload a maximum of 10 photos per item.');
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

      setDeclaredPhotos((prev) => [...prev, ...newUrls]);
    } catch (err: any) {
      setError(err.message || 'Failed to upload photo');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleRemovePhoto = (index: number) => {
    setDeclaredPhotos((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please provide an item name');
      return;
    }
    if (declaredQuantity < 1) {
      setError('Quantity must be at least 1');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      if (editingItem) {
        const res = await inventoryService.updateInventoryItem({
          id: editingItem.id,
          name: name.trim(),
          category,
          description: description.trim() || null,
          declaredQuantity,
          declaredCondition,
          isFragile,
          dimensionsApprox: dimensionsApprox.trim() || null,
          specialInstructions: specialInstructions.trim() || null,
          declaredPhotos,
        });

        if (res.error) {
          setError(res.error);
          return;
        }
      } else {
        const res = await inventoryService.addInventoryItem({
          bookingId,
          manifestId,
          name: name.trim(),
          category,
          description: description.trim() || null,
          declaredQuantity,
          declaredCondition,
          isFragile,
          dimensionsApprox: dimensionsApprox.trim() || null,
          specialInstructions: specialInstructions.trim() || null,
          declaredPhotos,
        });

        if (res.error) {
          setError(res.error);
          return;
        }
      }

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save inventory item');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl border border-gray-100">
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FDF0D5] text-[#780000]">
              <PackagePlus className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-900">
                {editingItem ? 'Edit Inventory Item' : 'Add Item to Inventory'}
              </h3>
              <p className="text-xs text-gray-500">
                Declare your belongings accurately for inspection and insurance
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

        {/* Error notification */}
        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-xl bg-red-50 p-3 text-xs text-[#780000] border border-red-200">
            <AlertCircle className="h-4 w-4 shrink-0 text-[#C1121F]" />
            <p>{error}</p>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {/* Item Name & Category */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Item Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Dining Chairs (Set of 4)"
                required
                className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-[#003049] focus:outline-none focus:ring-1 focus:ring-[#003049]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Category <span className="text-red-500">*</span>
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as InventoryItemCategory)}
                className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-[#003049] focus:outline-none focus:ring-1 focus:ring-[#003049] bg-white"
              >
                <option value="household">Household Goods</option>
                <option value="luggage">Luggage & Suitcases</option>
                <option value="furniture">Furniture</option>
                <option value="electronics">Electronics & Appliances</option>
                <option value="business_inventory">Business Inventory</option>
                <option value="other">Other Items</option>
              </select>
            </div>
          </div>

          {/* Quantity & Condition */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Quantity <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min={1}
                max={1000}
                value={declaredQuantity}
                onChange={(e) => setDeclaredQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                required
                className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-[#003049] focus:outline-none focus:ring-1 focus:ring-[#003049]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Declared Condition <span className="text-red-500">*</span>
              </label>
              <select
                value={declaredCondition}
                onChange={(e) => setDeclaredCondition(e.target.value as DeclaredCondition)}
                className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-[#003049] focus:outline-none focus:ring-1 focus:ring-[#003049] bg-white"
              >
                <option value="new">Brand New (Unopened)</option>
                <option value="like_new">Like New (Flawless)</option>
                <option value="good">Good (Normal wear)</option>
                <option value="fair">Fair (Visible scuffs / marks)</option>
                <option value="worn">Worn (Heavily used)</option>
              </select>
            </div>
          </div>

          {/* Fragile & Dimensions */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Approximate Dimensions
              </label>
              <input
                type="text"
                value={dimensionsApprox}
                onChange={(e) => setDimensionsApprox(e.target.value)}
                placeholder="e.g. 100 x 60 x 45 cm or 3x2 ft"
                className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-[#003049] focus:outline-none focus:ring-1 focus:ring-[#003049]"
              />
            </div>

            <div className="flex items-center pt-5">
              <label className="relative flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFragile}
                  onChange={(e) => setIsFragile(e.target.checked)}
                  className="h-4 w-4 rounded-md border-gray-300 text-[#780000] focus:ring-[#780000]"
                />
                <div>
                  <span className="text-xs font-semibold text-gray-900 flex items-center gap-1">
                    <ShieldAlert className="h-3.5 w-3.5 text-amber-600" />
                    Fragile / Handle With Care
                  </span>
                  <p className="text-[11px] text-gray-500">Requires top-tier placement or padding</p>
                </div>
              </label>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Description & Contents
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. 4 solid wood chairs, disassembled cushions wrapped in bubble wrap"
              className="w-full rounded-xl border border-gray-300 p-2.5 text-sm text-gray-900 focus:border-[#003049] focus:outline-none focus:ring-1 focus:ring-[#003049]"
            />
          </div>

          {/* Special Instructions */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Special Handling Instructions
            </label>
            <input
              type="text"
              value={specialInstructions}
              onChange={(e) => setSpecialInstructions(e.target.value)}
              placeholder="e.g. Do not stack heavy boxes on top; keep upright"
              className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-[#003049] focus:outline-none focus:ring-1 focus:ring-[#003049]"
            />
          </div>

          {/* Photographs */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-gray-700">
                Photographs ({declaredPhotos.length}/10)
              </label>
              <span className="text-[11px] text-gray-400">JPG, PNG, WEBP (Max 10MB each)</span>
            </div>

            {/* Photos Preview Grid */}
            {declaredPhotos.length > 0 && (
              <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 mb-3">
                {declaredPhotos.map((photoUrl, idx) => (
                  <div
                    key={idx}
                    className="relative group h-16 w-full rounded-xl overflow-hidden border border-gray-200 bg-gray-50"
                  >
                    <img
                      src={photoUrl}
                      alt={`Item photo ${idx + 1}`}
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

            {/* Upload Button */}
            {declaredPhotos.length < 10 && (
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
                      <span>Uploading to private vault...</span>
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4 text-gray-500" />
                      <span>Upload Item Photo</span>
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
              className="inline-flex items-center gap-2 rounded-xl bg-[#780000] px-5 py-2 text-xs font-bold text-white hover:bg-[#600000] transition-colors shadow-2xs disabled:opacity-50"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{editingItem ? 'Save Changes' : 'Add Item'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
