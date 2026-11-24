import { supabase } from '../lib/supabase';
import type { Database } from '@keepspace/shared';

export type ListingImageRow = Database['public']['Tables']['listing_images']['Row'];

export interface UploadListingImageParams {
  listingId: string;
  userId: string;
  file: File;
  isCover?: boolean;
  displayOrder?: number;
}

export const listingImageService = {
  /**
   * Upload listing image to public storage bucket and record in database
   */
  async uploadListingImage({
    listingId,
    userId,
    file,
    isCover = false,
    displayOrder = 0,
  }: UploadListingImageParams): Promise<ListingImageRow> {
    // 1. Sanitize file name and create storage path
    const sanitized = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `${userId}/${listingId}/${Date.now()}_${sanitized}`;

    // 2. Upload to public listing-photos bucket
    const { error: uploadError } = await supabase.storage
      .from('listing-photos')
      .upload(storagePath, file, {
        cacheControl: '86400',
        upsert: false,
      });

    if (uploadError) {
      console.error('Storage upload error for listing photo:', uploadError);
      throw new Error(`Failed to upload photo: ${uploadError.message}`);
    }

    // 3. Get Public URL
    const { data: urlData } = supabase.storage
      .from('listing-photos')
      .getPublicUrl(storagePath);

    const publicUrl = urlData.publicUrl;

    // 4. If this is marked as cover, unset previous cover
    if (isCover) {
      await supabase
        .from('listing_images')
        .update({ is_cover: false })
        .eq('listing_id', listingId);
    }

    // 5. Insert image row
    const { data, error: dbError } = await supabase
      .from('listing_images')
      .insert({
        listing_id: listingId,
        image_url: publicUrl,
        storage_path: storagePath,
        display_order: displayOrder,
        is_cover: isCover,
        file_size_bytes: file.size,
        mime_type: file.type || 'image/jpeg',
      })
      .select()
      .single();

    if (dbError) {
      console.error('Database insert error for listing image:', dbError);
      // Clean up uploaded image on DB failure
      await supabase.storage.from('listing-photos').remove([storagePath]);
      throw new Error(`Failed to save image record: ${dbError.message}`);
    }

    return data;
  },

  /**
   * Designate an image as the primary cover photo for the listing
   */
  async setCoverImage(listingId: string, imageId: string): Promise<void> {
    // 1. Unset all images for this listing
    await supabase
      .from('listing_images')
      .update({ is_cover: false })
      .eq('listing_id', listingId);

    // 2. Set designated image as cover
    const { error } = await supabase
      .from('listing_images')
      .update({ is_cover: true })
      .eq('id', imageId);

    if (error) {
      throw new Error(error.message);
    }
  },

  /**
   * Delete an image from storage and database
   */
  async deleteListingImage(imageId: string, storagePath: string): Promise<void> {
    // 1. Remove from storage
    if (storagePath) {
      await supabase.storage.from('listing-photos').remove([storagePath]);
    }

    // 2. Delete database row
    const { error } = await supabase
      .from('listing_images')
      .delete()
      .eq('id', imageId);

    if (error) {
      throw new Error(error.message);
    }
  },

  /**
   * Reorder images by updating display_order
   */
  async reorderImages(
    imageOrders: { id: string; displayOrder: number }[]
  ): Promise<void> {
    const promises = imageOrders.map((item) =>
      supabase
        .from('listing_images')
        .update({ display_order: item.displayOrder })
        .eq('id', item.id)
    );

    await Promise.all(promises);
  },
};
