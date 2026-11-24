import React, { useState } from 'react';
import {
  Upload,
  Star,
  Trash2,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import {
  listingImageService,
  type ListingImageRow,
} from '../../services/listingImageService';

interface ListingImageUploaderProps {
  listingId: string;
  userId: string;
  images: ListingImageRow[];
  onImagesChange: (images: ListingImageRow[]) => void;
}

export function ListingImageUploader({
  listingId,
  userId,
  images,
  onImagesChange,
}: ListingImageUploaderProps) {
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [actionId, setActionId] = useState<string | null>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setErrorMsg(null);
    setUploading(true);

    try {
      const uploadedImages: ListingImageRow[] = [...images];

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const isFirst = uploadedImages.length === 0;
        const newImg = await listingImageService.uploadListingImage({
          listingId,
          userId,
          file,
          isCover: isFirst,
          displayOrder: uploadedImages.length,
        });
        uploadedImages.push(newImg);
      }

      onImagesChange(uploadedImages);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to upload photo');
    } finally {
      setUploading(false);
      // Reset input
      e.target.value = '';
    }
  };

  const handleSetCover = async (imageId: string) => {
    try {
      setActionId(imageId);
      setErrorMsg(null);
      await listingImageService.setCoverImage(listingId, imageId);

      const updated = images.map((img) => ({
        ...img,
        is_cover: img.id === imageId,
      }));
      onImagesChange(updated);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to set cover photo');
    } finally {
      setActionId(null);
    }
  };

  const handleDelete = async (imageId: string, storagePath: string) => {
    if (!confirm('Are you sure you want to remove this photo?')) return;

    try {
      setActionId(imageId);
      setErrorMsg(null);
      await listingImageService.deleteListingImage(imageId, storagePath);

      const updated = images.filter((img) => img.id !== imageId);
      // If we deleted the cover photo and other photos remain, mark first as cover
      if (images.find((img) => img.id === imageId)?.is_cover && updated.length > 0) {
        await listingImageService.setCoverImage(listingId, updated[0].id);
        updated[0].is_cover = true;
      }
      onImagesChange(updated);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to delete photo');
    } finally {
      setActionId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-sm font-bold text-foreground">Storage Photos & Gallery</h4>
          <p className="text-xs text-muted-foreground">
            Clear, well-lit photos increase booking inquiries by 3x. The cover image appears on search cards.
          </p>
        </div>
        <span className="text-xs font-medium text-muted-foreground">
          {images.length} {images.length === 1 ? 'photo' : 'photos'} uploaded
        </span>
      </div>

      {errorMsg && (
        <div className="rounded-lg bg-destructive/10 border border-destructive/20 p-3 text-xs text-destructive flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Grid of uploaded images */}
      {images.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {images.map((img) => (
            <div
              key={img.id}
              className={`group relative aspect-4/3 rounded-xl overflow-hidden border-2 bg-muted/40 transition-all ${
                img.is_cover ? 'border-primary ring-2 ring-primary/20' : 'border-border'
              }`}
            >
              <img
                src={img.image_url}
                alt="Storage space preview"
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />

              {/* Cover badge */}
              {img.is_cover && (
                <div className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-md bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground shadow-xs">
                  <Star className="h-3 w-3 fill-current" />
                  <span>Cover</span>
                </div>
              )}

              {/* Hover actions overlay */}
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                {!img.is_cover && (
                  <button
                    type="button"
                    onClick={() => handleSetCover(img.id)}
                    disabled={actionId === img.id}
                    className="p-1.5 rounded-lg bg-background text-foreground hover:text-primary transition-colors shadow-xs"
                    title="Make Cover Image"
                  >
                    <Star className="h-4 w-4" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleDelete(img.id, img.storage_path)}
                  disabled={actionId === img.id}
                  className="p-1.5 rounded-lg bg-background text-foreground hover:text-destructive transition-colors shadow-xs"
                  title="Delete Photo"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              {actionId === img.id && (
                <div className="absolute inset-0 bg-background/70 flex items-center justify-center">
                  <Loader2 className="h-5 w-5 animate-spin text-primary" />
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Upload Dropzone / Button */}
      <div className="relative border-2 border-dashed border-border rounded-xl p-6 text-center space-y-2 hover:border-primary/50 transition-colors bg-muted/20">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary mx-auto">
          {uploading ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <Upload className="h-5 w-5" />
          )}
        </div>
        <div className="space-y-1">
          <p className="text-xs font-semibold text-foreground">
            {uploading ? 'Uploading and optimizing photos...' : 'Click or drop photos to upload'}
          </p>
          <p className="text-[11px] text-muted-foreground">
            Supports JPG, PNG, WEBP up to 10MB each
          </p>
        </div>
        <input
          type="file"
          multiple
          disabled={uploading}
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileUpload}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
        />
      </div>
    </div>
  );
}
