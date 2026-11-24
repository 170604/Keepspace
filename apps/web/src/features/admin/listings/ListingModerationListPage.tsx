import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminListingService, adminCategoryService } from '../services';
import type { AdminListingItem, StorageCategoryRow } from '../types';
import type { ListingStatus, StorageType } from '@keepspace/shared';
import { StatusBadge } from '../components/StatusBadge';
import { formatINR } from '@keepspace/shared';
import {
  Package,
  Search,
  RotateCw,
  ArrowRight,
  Filter,
  CheckCircle2,
  Clock,
  EyeOff,
  Archive,
  MapPin,
  Maximize2,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';

export function ListingModerationListPage() {
  const [listings, setListings] = useState<AdminListingItem[]>([]);
  const [categories, setCategories] = useState<StorageCategoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState<ListingStatus | 'all'>('pending_approval');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [listingsRes, categoriesRes] = await Promise.all([
        adminListingService.getListings({
          status: statusFilter,
          categoryId: categoryFilter,
          search: searchQuery,
        }),
        adminCategoryService.getCategories(),
      ]);

      if (listingsRes.error) {
        setError(listingsRes.error);
      } else {
        setListings(listingsRes.listings);
      }

      setCategories(categoriesRes.categories);
    } catch (err: any) {
      setError(err.message || 'Failed to load listings for moderation.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [statusFilter, categoryFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadData();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-gray-900">
            Listing Moderation Queue
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Review storage specifications, photographs, security amenities, and pricing before publishing to the KeepSpace marketplace.
          </p>
        </div>

        <button
          type="button"
          onClick={loadData}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-gray-700 shadow-2xs hover:bg-gray-50 transition-colors cursor-pointer"
        >
          <RotateCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-[#780000]' : 'text-gray-500'}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="rounded-2xl border border-gray-200/80 bg-white p-4 shadow-xs space-y-4">
        {/* Status Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-gray-100 pb-3">
          {[
            { id: 'pending_approval', label: 'Pending Approval', icon: Clock },
            { id: 'published', label: 'Published', icon: CheckCircle2 },
            { id: 'unlisted', label: 'Unlisted / Suspended', icon: EyeOff },
            { id: 'draft', label: 'Drafts & Rejected', icon: Archive },
            { id: 'all', label: 'All Listings', icon: Filter },
          ].map((tab) => {
            const Icon = tab.icon;
            const isSelected = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id as any)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-[#003049] text-white shadow-xs font-bold'
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Search & Category Filter */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <form onSubmit={handleSearchSubmit} className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by title, city, or host name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-gray-50/50 py-2 pl-9 pr-4 text-xs font-medium text-gray-900 placeholder-gray-400 focus:border-[#003049] focus:bg-white focus:outline-hidden"
            />
          </form>

          <div className="flex items-center gap-2">
            <label className="text-xs font-medium text-gray-500 whitespace-nowrap">Category:</label>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-800 focus:outline-hidden cursor-pointer"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-[#780000]">
          {error}
        </div>
      )}

      {/* Listings Table / Queue */}
      <div className="rounded-2xl border border-gray-200/80 bg-white shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-gray-500">
            <RotateCw className="h-6 w-6 animate-spin text-[#003049] mx-auto mb-2" />
            Loading listing moderation queue...
          </div>
        ) : listings.length === 0 ? (
          <div className="p-12 text-center text-xs text-gray-500 space-y-2">
            <Package className="h-8 w-8 text-gray-300 mx-auto" />
            <p className="font-semibold text-gray-800">No listings awaiting moderation</p>
            <p className="text-gray-400">
              {statusFilter === 'pending_approval'
                ? 'All pending listings have been reviewed and processed.'
                : 'No listings match the selected filters.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-gray-200/80 bg-gray-50/60 text-gray-500 uppercase tracking-wider text-[11px] font-bold">
                  <th className="py-3 px-4">Space & Location</th>
                  <th className="py-3 px-4">Category / Type</th>
                  <th className="py-3 px-4">Host</th>
                  <th className="py-3 px-4">Pricing</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {listings.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        {item.coverImageUrl ? (
                          <img
                            src={item.coverImageUrl}
                            alt=""
                            className="h-12 w-12 rounded-xl object-cover shrink-0 border border-gray-200"
                          />
                        ) : (
                          <div className="h-12 w-12 rounded-xl bg-gray-100 flex items-center justify-center shrink-0 border border-gray-200 text-gray-400">
                            <Package className="h-5 w-5" />
                          </div>
                        )}
                        <div className="space-y-0.5">
                          <p className="font-bold text-gray-900 line-clamp-1 max-w-xs">{item.title}</p>
                          <p className="text-[11px] text-gray-500 flex items-center gap-1">
                            <MapPin className="h-3 w-3 text-rose-600" />
                            <span>
                              {item.city}, {item.state}
                            </span>
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="space-y-0.5">
                        <span className="font-semibold text-gray-800">{item.categoryName}</span>
                        <p className="text-[11px] text-gray-500 capitalize">
                          {item.storageType.replace('_', ' ')} • {item.totalAreaSqft} sqft
                        </p>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="space-y-0.5">
                        <p className="font-semibold text-gray-900">{item.hostName}</p>
                        <div className="flex items-center gap-1 text-[11px]">
                          {item.hostKycStatus === 'verified' ? (
                            <span className="text-emerald-700 font-medium flex items-center gap-0.5">
                              <ShieldCheck className="h-3 w-3" />
                              <span>Verified Host</span>
                            </span>
                          ) : (
                            <span className="text-amber-700 font-medium flex items-center gap-0.5">
                              <AlertTriangle className="h-3 w-3" />
                              <span>KYC {item.hostKycStatus}</span>
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="space-y-0.5">
                        <p className="font-bold text-gray-900">
                          {formatINR(item.monthlyRatePaise)}
                          <span className="text-[10px] text-gray-500 font-normal">/mo</span>
                        </p>
                        {item.dailyRatePaise > 0 && (
                          <p className="text-[10px] text-gray-500">
                            {formatINR(item.dailyRatePaise)}/day
                          </p>
                        )}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <StatusBadge status={item.status} size="sm" />
                      {item.moderationNotes && (
                        <p className="text-[10px] text-gray-500 mt-1 line-clamp-1 italic max-w-xs">
                          {item.moderationNotes}
                        </p>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <Link
                        to={`/admin/listings/${item.id}`}
                        className="inline-flex items-center gap-1 rounded-full bg-white border border-gray-300 hover:border-[#003049] hover:text-[#003049] px-3.5 py-1.5 text-xs font-semibold text-gray-800 transition-colors shadow-2xs"
                      >
                        <span>Review</span>
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
