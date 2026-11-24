import React, { useEffect, useState } from 'react';
import { adminCategoryService } from '../services';
import type { StorageCategoryRow } from '../types';
import type { StorageCategoryInput } from '@keepspace/shared';
import { storageCategorySchema } from '@keepspace/shared';
import {
  Layers,
  PlusCircle,
  RotateCw,
  Edit2,
  Trash2,
  CheckCircle2,
  EyeOff,
  Eye,
  AlertCircle,
  X,
  Loader2,
  ArrowUpDown,
} from 'lucide-react';

export function CategoryManagementPage() {
  const [categories, setCategories] = useState<StorageCategoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Create / Edit Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<StorageCategoryRow | null>(null);
  const [formData, setFormData] = useState<StorageCategoryInput>({
    name: '',
    slug: '',
    description: '',
    icon: '',
    displayOrder: 0,
    isActive: true,
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const loadCategories = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await adminCategoryService.getCategories();
      if (res.error) {
        setError(res.error);
      } else {
        setCategories(res.categories);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load storage categories.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const handleOpenCreate = () => {
    setEditingCategory(null);
    setFormData({
      name: '',
      slug: '',
      description: '',
      icon: '',
      displayOrder: categories.length + 1,
      isActive: true,
    });
    setFormErrors({});
    setIsModalOpen(true);
  };

  const handleOpenEdit = (category: StorageCategoryRow) => {
    setEditingCategory(category);
    setFormData({
      name: category.name,
      slug: category.slug,
      description: category.description,
      icon: category.icon || '',
      displayOrder: category.display_order,
      isActive: category.is_active,
    });
    setFormErrors({});
    setIsModalOpen(true);
  };

  const handleAutoSlug = (nameVal: string) => {
    if (!editingCategory) {
      const generated = nameVal
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      setFormData((prev) => ({ ...prev, name: nameVal, slug: generated }));
    } else {
      setFormData((prev) => ({ ...prev, name: nameVal }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormErrors({});

    const validation = storageCategorySchema.safeParse(formData);
    if (!validation.success) {
      const errMap: Record<string, string> = {};
      validation.error.errors.forEach((err) => {
        if (err.path[0]) errMap[err.path[0] as string] = err.message;
      });
      setFormErrors(errMap);
      return;
    }

    try {
      setIsSubmitting(true);
      if (editingCategory) {
        const res = await adminCategoryService.updateCategory(editingCategory.id, formData);
        if (res.error) {
          alert(res.error);
          return;
        }
        setStatusMessage(`Category "${formData.name}" updated successfully.`);
      } else {
        const res = await adminCategoryService.createCategory(formData);
        if (res.error) {
          alert(res.error);
          return;
        }
        setStatusMessage(`Category "${formData.name}" created successfully.`);
      }

      setIsModalOpen(false);
      await loadCategories();
    } catch (err: any) {
      alert(err.message || 'Operation failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleActive = async (category: StorageCategoryRow) => {
    const nextState = !category.is_active;
    const res = await adminCategoryService.toggleCategoryActive(category.id, nextState);
    if (!res.success) {
      alert(res.error || 'Failed to toggle category.');
      return;
    }
    await loadCategories();
  };

  const handleDelete = async (category: StorageCategoryRow) => {
    if (!confirm(`Are you sure you want to delete category "${category.name}"? If any listings reference this category, the deletion will be rejected.`)) {
      return;
    }

    const res = await adminCategoryService.deleteCategory(category.id);
    if (!res.success) {
      alert(res.error || 'Failed to delete category.');
      return;
    }
    setStatusMessage(`Category "${category.name}" removed.`);
    await loadCategories();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-gray-900">
            Storage Categories Catalog
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Configure storage classifications, display ordering, and visibility across the public discovery marketplace.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadCategories}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-gray-700 shadow-2xs hover:bg-gray-50 transition-colors cursor-pointer"
          >
            <RotateCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-[#780000]' : 'text-gray-500'}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#780000] hover:bg-[#600000] text-white px-4 py-1.5 text-xs font-bold transition-colors shadow-xs cursor-pointer"
          >
            <PlusCircle className="h-4 w-4" />
            <span>Add Category</span>
          </button>
        </div>
      </div>

      {/* Status Alert */}
      {statusMessage && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-semibold text-emerald-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>{statusMessage}</span>
          </div>
          <button type="button" onClick={() => setStatusMessage(null)}>
            <X className="h-4 w-4 text-emerald-700" />
          </button>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-[#780000]">
          {error}
        </div>
      )}

      {/* Categories Table */}
      <div className="rounded-2xl border border-gray-200/80 bg-white shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-gray-500">
            <RotateCw className="h-6 w-6 animate-spin text-[#780000] mx-auto mb-2" />
            Loading storage categories...
          </div>
        ) : categories.length === 0 ? (
          <div className="p-12 text-center text-xs text-gray-500 space-y-2">
            <Layers className="h-8 w-8 text-gray-300 mx-auto" />
            <p className="font-semibold text-gray-800">No categories found</p>
            <p className="text-gray-400">Click "Add Category" above to provision storage categories.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-gray-200/80 bg-gray-50/60 text-gray-500 uppercase tracking-wider text-[11px] font-bold">
                  <th className="py-3 px-4">Order</th>
                  <th className="py-3 px-4">Category Name & Slug</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4">Catalog Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {categories.map((cat) => (
                  <tr key={cat.id} className="hover:bg-rose-50/20 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-gray-600">
                      #{cat.display_order}
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="space-y-0.5">
                        <p className="font-bold text-gray-900 text-xs sm:text-sm">{cat.name}</p>
                        <p className="text-[11px] font-mono text-gray-400">slug: {cat.slug}</p>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 max-w-md">
                      <p className="text-gray-600 line-clamp-2 text-xs leading-relaxed">
                        {cat.description}
                      </p>
                    </td>

                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(cat)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                          cat.is_active
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                            : 'bg-gray-100 text-gray-500 border border-gray-200 hover:bg-gray-200'
                        }`}
                      >
                        {cat.is_active ? (
                          <>
                            <Eye className="h-3 w-3 text-emerald-600" />
                            <span>Active</span>
                          </>
                        ) : (
                          <>
                            <EyeOff className="h-3 w-3 text-gray-400" />
                            <span>Disabled</span>
                          </>
                        )}
                      </button>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(cat)}
                          className="rounded-full p-1.5 text-gray-500 hover:text-[#780000] hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Edit Category"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(cat)}
                          className="rounded-full p-1.5 text-gray-400 hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                          title="Delete Category"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Category Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="relative w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-gray-100 space-y-5">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="absolute top-4 right-4 rounded-full p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="space-y-1">
              <h3 className="text-lg font-black text-gray-900">
                {editingCategory ? 'Edit Storage Category' : 'Create Storage Category'}
              </h3>
              <p className="text-xs text-gray-500">
                Define the marketplace category attributes and display ordering.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-gray-700">Category Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => handleAutoSlug(e.target.value)}
                  placeholder="e.g. Household Belongings, Business Inventory"
                  className="w-full rounded-xl border border-gray-300 p-2.5 text-xs text-gray-900 focus:border-[#780000] focus:outline-hidden"
                />
                {formErrors.name && <p className="text-[11px] text-red-600">{formErrors.name}</p>}
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-gray-700">URL Slug *</label>
                <input
                  type="text"
                  required
                  value={formData.slug}
                  onChange={(e) => setFormData({ ...formData, slug: e.target.value.toLowerCase() })}
                  placeholder="e.g. household-belongings"
                  className="w-full rounded-xl border border-gray-300 p-2.5 text-xs font-mono text-gray-900 focus:border-[#780000] focus:outline-hidden"
                />
                {formErrors.slug && <p className="text-[11px] text-red-600">{formErrors.slug}</p>}
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-gray-700">Description *</label>
                <textarea
                  rows={3}
                  required
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Help renters understand what items belong in this storage classification..."
                  className="w-full rounded-xl border border-gray-300 p-2.5 text-xs text-gray-900 focus:border-[#780000] focus:outline-hidden"
                />
                {formErrors.description && (
                  <p className="text-[11px] text-red-600">{formErrors.description}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-gray-700">Display Order</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.displayOrder}
                    onChange={(e) => setFormData({ ...formData, displayOrder: parseInt(e.target.value) || 0 })}
                    className="w-full rounded-xl border border-gray-300 p-2.5 text-xs text-gray-900 focus:border-[#780000] focus:outline-hidden"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-gray-700">Visibility</label>
                  <select
                    value={formData.isActive ? 'true' : 'false'}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.value === 'true' })}
                    className="w-full rounded-xl border border-gray-300 p-2.5 text-xs text-gray-900 focus:border-[#780000] focus:outline-hidden"
                  >
                    <option value="true">Active in Catalog</option>
                    <option value="false">Hidden / Disabled</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  disabled={isSubmitting}
                  className="rounded-full px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#780000] hover:bg-[#600000] px-5 py-2 text-xs font-bold text-white shadow-xs cursor-pointer"
                >
                  {isSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{editingCategory ? 'Update Category' : 'Create Category'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
