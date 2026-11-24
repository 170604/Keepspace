import { supabase } from '../../../lib/supabase';
import type { StorageCategoryRow } from '../types';
import type { StorageCategoryInput } from '@keepspace/shared';

export const adminCategoryService = {
  /**
   * Fetch all storage categories
   */
  async getCategories(): Promise<{ categories: StorageCategoryRow[]; error: string | null }> {
    try {
      const { data, error } = await supabase
        .from('storage_categories')
        .select('*')
        .order('display_order', { ascending: true });

      if (error) {
        return { categories: [], error: error.message };
      }

      return { categories: data || [], error: null };
    } catch (err: any) {
      console.error('Failed to get categories:', err);
      return { categories: [], error: err.message || 'Failed to fetch categories.' };
    }
  },

  /**
   * Create a new storage category
   */
  async createCategory(
    input: StorageCategoryInput
  ): Promise<{ category: StorageCategoryRow | null; error: string | null }> {
    try {
      const adminUser = (await supabase.auth.getUser()).data.user;

      const { data, error } = await supabase
        .from('storage_categories')
        .insert({
          name: input.name.trim(),
          slug: input.slug.toLowerCase().trim(),
          description: input.description.trim(),
          icon: input.icon?.trim() || null,
          display_order: input.displayOrder,
          is_active: input.isActive,
        })
        .select()
        .single();

      if (error) {
        return { category: null, error: error.message };
      }

      // Record audit log
      if (adminUser) {
        await supabase.from('audit_logs').insert({
          actor_id: adminUser.id,
          action: 'category_created',
          resource_type: 'storage_category',
          resource_id: data.id,
          metadata: { name: data.name, slug: data.slug },
        });
      }

      return { category: data, error: null };
    } catch (err: any) {
      console.error('Create category failed:', err);
      return { category: null, error: err.message || 'Failed to create category.' };
    }
  },

  /**
   * Update category properties
   */
  async updateCategory(
    id: string,
    input: Partial<StorageCategoryInput>
  ): Promise<{ category: StorageCategoryRow | null; error: string | null }> {
    try {
      const adminUser = (await supabase.auth.getUser()).data.user;

      const updatePayload: any = {};
      if (input.name !== undefined) updatePayload.name = input.name.trim();
      if (input.slug !== undefined) updatePayload.slug = input.slug.toLowerCase().trim();
      if (input.description !== undefined) updatePayload.description = input.description.trim();
      if (input.icon !== undefined) updatePayload.icon = input.icon?.trim() || null;
      if (input.displayOrder !== undefined) updatePayload.display_order = input.displayOrder;
      if (input.isActive !== undefined) updatePayload.is_active = input.isActive;

      const { data, error } = await supabase
        .from('storage_categories')
        .update(updatePayload)
        .eq('id', id)
        .select()
        .single();

      if (error) {
        return { category: null, error: error.message };
      }

      if (adminUser) {
        await supabase.from('audit_logs').insert({
          actor_id: adminUser.id,
          action: 'category_updated',
          resource_type: 'storage_category',
          resource_id: id,
          metadata: updatePayload,
        });
      }

      return { category: data, error: null };
    } catch (err: any) {
      console.error('Update category failed:', err);
      return { category: null, error: err.message || 'Failed to update category.' };
    }
  },

  /**
   * Toggle category active state
   */
  async toggleCategoryActive(id: string, isActive: boolean): Promise<{ success: boolean; error?: string }> {
    try {
      const adminUser = (await supabase.auth.getUser()).data.user;

      const { error } = await supabase
        .from('storage_categories')
        .update({ is_active: isActive })
        .eq('id', id);

      if (error) throw error;

      if (adminUser) {
        await supabase.from('audit_logs').insert({
          actor_id: adminUser.id,
          action: isActive ? 'category_enabled' : 'category_disabled',
          resource_type: 'storage_category',
          resource_id: id,
          metadata: { is_active: isActive },
        });
      }

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'Failed to toggle category.' };
    }
  },

  /**
   * Delete category with dependency safeguard
   */
  async deleteCategory(id: string): Promise<{ success: boolean; error?: string }> {
    try {
      // 1. Check if referenced by existing listings
      const { count } = await supabase
        .from('listings')
        .select('*', { count: 'exact', head: true })
        .eq('category_id', id);

      if (count && count > 0) {
        return {
          success: false,
          error: `Cannot delete category: It is referenced by ${count} active listing(s). Please reassign or disable it instead.`,
        };
      }

      const adminUser = (await supabase.auth.getUser()).data.user;

      const { error } = await supabase.from('storage_categories').delete().eq('id', id);
      if (error) throw error;

      if (adminUser) {
        await supabase.from('audit_logs').insert({
          actor_id: adminUser.id,
          action: 'category_deleted',
          resource_type: 'storage_category',
          resource_id: id,
          metadata: {},
        });
      }

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'Failed to delete category.' };
    }
  },
};
