import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminVerificationService } from '../services';
import type { HostApplicationItem } from '../types';
import type { KycStatus, HostType } from '@keepspace/shared';
import { StatusBadge } from '../components/StatusBadge';
import {
  ShieldCheck,
  Search,
  RotateCw,
  Building2,
  User,
  FileText,
  ArrowRight,
  Filter,
  CheckCircle2,
  Clock,
  XCircle,
} from 'lucide-react';

export function HostVerificationListPage() {
  const [applications, setApplications] = useState<HostApplicationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState<KycStatus | 'all'>('pending');
  const [hostTypeFilter, setHostTypeFilter] = useState<HostType | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const loadApplications = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await adminVerificationService.getApplications({
        status: statusFilter,
        hostType: hostTypeFilter,
        search: searchQuery,
      });

      if (res.error) {
        setError(res.error);
      } else {
        setApplications(res.applications);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load host applications.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApplications();
  }, [statusFilter, hostTypeFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadApplications();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-gray-900">
            Host Verification Queue
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Review identity proofs, business registrations, and address documents before authorizing hosts to publish listings.
          </p>
        </div>

        <button
          type="button"
          onClick={loadApplications}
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
            { id: 'pending', label: 'Pending Review', icon: Clock },
            { id: 'verified', label: 'Verified', icon: CheckCircle2 },
            { id: 'rejected', label: 'Rejected', icon: XCircle },
            { id: 'all', label: 'All Applications', icon: Filter },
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
                    ? 'bg-[#780000] text-white shadow-xs font-bold'
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Search & Host Type Filter */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <form onSubmit={handleSearchSubmit} className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by applicant name, email, or business name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-gray-50/50 py-2 pl-9 pr-4 text-xs font-medium text-gray-900 placeholder-gray-400 focus:border-[#780000] focus:bg-white focus:outline-hidden"
            />
          </form>

          <div className="flex items-center gap-2">
            <label className="text-xs font-medium text-gray-500 whitespace-nowrap">Host Type:</label>
            <select
              value={hostTypeFilter}
              onChange={(e) => setHostTypeFilter(e.target.value as any)}
              className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-800 focus:outline-hidden cursor-pointer"
            >
              <option value="all">All Types</option>
              <option value="individual">Individual Host</option>
              <option value="commercial">Commercial Host</option>
            </select>
          </div>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-[#780000]">
          {error}
        </div>
      )}

      {/* Applications Table */}
      <div className="rounded-2xl border border-gray-200/80 bg-white shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-gray-500">
            <RotateCw className="h-6 w-6 animate-spin text-[#780000] mx-auto mb-2" />
            Loading host verification applications...
          </div>
        ) : applications.length === 0 ? (
          <div className="p-12 text-center text-xs text-gray-500 space-y-2">
            <ShieldCheck className="h-8 w-8 text-gray-300 mx-auto" />
            <p className="font-semibold text-gray-800">No verification applications found</p>
            <p className="text-gray-400">
              {statusFilter === 'pending'
                ? 'All host KYC applications have been reviewed.'
                : 'No host applications match the selected filters.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-gray-200/80 bg-gray-50/60 text-gray-500 uppercase tracking-wider text-[11px] font-bold">
                  <th className="py-3 px-4">Applicant</th>
                  <th className="py-3 px-4">Host Type</th>
                  <th className="py-3 px-4">Documents</th>
                  <th className="py-3 px-4">KYC Status</th>
                  <th className="py-3 px-4">Submission Date</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {applications.map((app) => (
                  <tr key={app.id} className="hover:bg-rose-50/30 transition-colors">
                    <td className="py-3 px-4">
                      <div className="space-y-0.5">
                        <p className="font-bold text-gray-900">{app.applicantName}</p>
                        <p className="text-[11px] text-gray-500">{app.applicantEmail}</p>
                        {app.businessName && (
                          <p className="text-[11px] font-semibold text-[#003049] flex items-center gap-1">
                            <Building2 className="h-3 w-3" />
                            <span>{app.businessName}</span>
                          </p>
                        )}
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 font-semibold text-gray-700 capitalize">
                        {app.hostType === 'commercial' ? (
                          <Building2 className="h-3.5 w-3.5 text-blue-600" />
                        ) : (
                          <User className="h-3.5 w-3.5 text-amber-600" />
                        )}
                        <span>{app.hostType}</span>
                      </span>
                    </td>

                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 font-semibold text-gray-600">
                        <FileText className="h-3.5 w-3.5 text-gray-400" />
                        <span>{app.documentCount} file{app.documentCount === 1 ? '' : 's'}</span>
                      </span>
                    </td>

                    <td className="py-3 px-4">
                      <StatusBadge status={app.kycStatus} size="sm" />
                      {app.kycRejectionReason && (
                        <p className="text-[10px] text-rose-700 mt-1 line-clamp-1 italic max-w-xs">
                          {app.kycRejectionReason}
                        </p>
                      )}
                    </td>

                    <td className="py-3 px-4 text-gray-500 text-[11px]">
                      {new Date(app.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>

                    <td className="py-3 px-4 text-right">
                      <Link
                        to={`/admin/verification/${app.id}`}
                        className="inline-flex items-center gap-1 rounded-full bg-white border border-gray-300 hover:border-[#780000] hover:text-[#780000] px-3 py-1 text-xs font-semibold text-gray-800 transition-colors shadow-2xs"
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
