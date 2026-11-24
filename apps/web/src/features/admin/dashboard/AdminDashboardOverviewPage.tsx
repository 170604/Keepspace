import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminDashboardService } from '../services';
import type { AdminDashboardStats, AdminAuditLogEntry } from '@keepspace/shared';
import { StatCard } from '../components/StatCard';
import {
  Users,
  Building2,
  ShieldCheck,
  Clock,
  Package,
  Layers,
  FileText,
  AlertTriangle,
  RotateCw,
  ArrowRight,
  ShieldAlert,
  CheckCircle2,
  Eye,
  AlertCircle,
} from 'lucide-react';

export function AdminDashboardOverviewPage() {
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [activity, setActivity] = useState<AdminAuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [statsRes, activityRes] = await Promise.all([
        adminDashboardService.getDashboardStats(),
        adminDashboardService.getRecentActivity(8),
      ]);

      if (statsRes.error) {
        setError(statsRes.error);
      } else {
        setStats(statsRes.stats);
      }

      setActivity(activityRes.logs);
    } catch (err: any) {
      setError(err.message || 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  return (
    <div className="space-y-8">
      {/* Top Banner / Welcome */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-gray-900">
            System Operations Dashboard
          </h2>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Real-time database analytics, host verification queue, and listing moderation.
          </p>
        </div>

        <button
          type="button"
          onClick={loadData}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-gray-700 shadow-2xs hover:bg-gray-50 transition-colors disabled:opacity-50 cursor-pointer"
        >
          <RotateCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-[#780000]' : 'text-gray-500'}`} />
          <span>Refresh Data</span>
        </button>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-[#780000] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={loadData}
            className="font-bold underline hover:no-underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* Actionable Pending Alerts Bar */}
      {stats && (stats.pendingHosts > 0 || stats.pendingListings > 0 || stats.openDisputes > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {stats.pendingHosts > 0 && (
            <div className="rounded-2xl border border-amber-200/90 bg-amber-50/70 p-4 flex items-center justify-between shadow-2xs">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-amber-900">
                    {stats.pendingHosts} Host KYC {stats.pendingHosts === 1 ? 'Application' : 'Applications'}
                  </p>
                  <p className="text-[11px] text-amber-700">Awaiting admin document verification</p>
                </div>
              </div>
              <Link
                to="/admin/verification"
                className="rounded-full bg-amber-700 hover:bg-amber-800 text-white px-3 py-1.5 text-xs font-semibold transition-colors"
              >
                Review
              </Link>
            </div>
          )}

          {stats.pendingListings > 0 && (
            <div className="rounded-2xl border border-sky-200/90 bg-sky-50/70 p-4 flex items-center justify-between shadow-2xs">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-100 text-[#003049]">
                  <Package className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-[#003049]">
                    {stats.pendingListings} Listing {stats.pendingListings === 1 ? 'Space' : 'Spaces'}
                  </p>
                  <p className="text-[11px] text-sky-800">Pending moderation approval</p>
                </div>
              </div>
              <Link
                to="/admin/listings"
                className="rounded-full bg-[#003049] hover:bg-slate-800 text-white px-3 py-1.5 text-xs font-semibold transition-colors"
              >
                Moderate
              </Link>
            </div>
          )}

          {stats.openDisputes > 0 && (
            <div className="rounded-2xl border border-rose-200/90 bg-rose-50/70 p-4 flex items-center justify-between shadow-2xs">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-100 text-[#780000]">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-rose-950">
                    {stats.openDisputes} Active {stats.openDisputes === 1 ? 'Dispute' : 'Disputes'}
                  </p>
                  <p className="text-[11px] text-rose-800">Requires mediator attention</p>
                </div>
              </div>
              <Link
                to="/admin/disputes"
                className="rounded-full bg-[#780000] hover:bg-[#600000] text-white px-3 py-1.5 text-xs font-semibold transition-colors"
              >
                Inspect
              </Link>
            </div>
          )}
        </div>
      )}

      {/* Main Real-Time Statistics Grid */}
      <div className="space-y-4">
        <h3 className="text-xs font-bold tracking-wider text-gray-500 uppercase">
          Marketplace & Entity Metrics
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Total Users"
            value={loading ? '...' : stats?.totalUsers ?? 0}
            subtitle="Registered platform accounts"
            icon={Users}
            colorScheme="default"
            href="/admin/users"
          />

          <StatCard
            title="Verified Hosts"
            value={loading ? '...' : stats?.verifiedHosts ?? 0}
            subtitle={`${stats?.individualHosts ?? 0} Ind / ${stats?.commercialHosts ?? 0} Biz`}
            icon={ShieldCheck}
            colorScheme="burgundy"
            badge={stats && stats.pendingHosts > 0 ? `${stats.pendingHosts} Pending` : undefined}
            badgeVariant="warning"
            href="/admin/verification"
          />

          <StatCard
            title="Published Listings"
            value={loading ? '...' : stats?.publishedListings ?? 0}
            subtitle={`Total: ${stats?.totalListings ?? 0} listings`}
            icon={Package}
            colorScheme="navy"
            badge={stats && stats.pendingListings > 0 ? `${stats.pendingListings} Pending` : undefined}
            badgeVariant="warning"
            href="/admin/listings"
          />

          <StatCard
            title="Storage Categories"
            value={loading ? '...' : stats?.totalCategories ?? 0}
            subtitle="Active marketplace categories"
            icon={Layers}
            colorScheme="blue"
            href="/admin/categories"
          />
        </div>
      </div>

      {/* Secondary Metrics: Verification Breakdown & Listing Lifecycle */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Host Verification Breakdown */}
        <div className="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-gray-900">Host Verification Breakdown</h4>
            <Link
              to="/admin/verification"
              className="inline-flex items-center text-xs font-semibold text-[#780000] hover:underline"
            >
              <span>Manage Queue</span>
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
            <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-3.5">
              <p className="text-[11px] font-semibold text-emerald-800">Verified</p>
              <p className="text-xl font-black text-emerald-900 mt-1">{stats?.verifiedHosts ?? 0}</p>
            </div>
            <div className="rounded-xl border border-amber-100 bg-amber-50/50 p-3.5">
              <p className="text-[11px] font-semibold text-amber-800">Pending Review</p>
              <p className="text-xl font-black text-amber-900 mt-1">{stats?.pendingHosts ?? 0}</p>
            </div>
            <div className="rounded-xl border border-rose-100 bg-rose-50/50 p-3.5">
              <p className="text-[11px] font-semibold text-[#780000]">Rejected</p>
              <p className="text-xl font-black text-rose-950 mt-1">{stats?.rejectedHosts ?? 0}</p>
            </div>
          </div>

          <div className="pt-2 text-xs text-gray-500 border-t border-gray-100 flex items-center justify-between">
            <span>Individual Hosts: {stats?.individualHosts ?? 0}</span>
            <span>Commercial Operators: {stats?.commercialHosts ?? 0}</span>
          </div>
        </div>

        {/* Listing Moderation Status */}
        <div className="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-gray-900">Listing Moderation Status</h4>
            <Link
              to="/admin/listings"
              className="inline-flex items-center text-xs font-semibold text-[#780000] hover:underline"
            >
              <span>Moderate Listings</span>
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-3.5">
              <p className="text-[11px] font-semibold text-emerald-800">Published</p>
              <p className="text-xl font-black text-emerald-900 mt-1">{stats?.publishedListings ?? 0}</p>
            </div>
            <div className="rounded-xl border border-sky-100 bg-sky-50/50 p-3.5">
              <p className="text-[11px] font-semibold text-sky-800">Pending</p>
              <p className="text-xl font-black text-sky-950 mt-1">{stats?.pendingListings ?? 0}</p>
            </div>
            <div className="rounded-xl border border-orange-100 bg-orange-50/50 p-3.5">
              <p className="text-[11px] font-semibold text-orange-800">Unlisted</p>
              <p className="text-xl font-black text-orange-950 mt-1">{stats?.unlistedListings ?? 0}</p>
            </div>
            <div className="rounded-xl border border-gray-200 bg-gray-50/50 p-3.5">
              <p className="text-[11px] font-semibold text-gray-600">Draft</p>
              <p className="text-xl font-black text-gray-900 mt-1">{stats?.draftListings ?? 0}</p>
            </div>
          </div>

          <div className="pt-2 text-xs text-gray-500 border-t border-gray-100">
            Total listings in database: <span className="font-semibold text-gray-800">{stats?.totalListings ?? 0}</span>
          </div>
        </div>
      </div>

      {/* Recent Administrative Activity Feed */}
      <div className="rounded-2xl border border-gray-200/80 bg-white p-6 shadow-xs space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-gray-900">Recent Administrative Audit Trail</h3>
            <p className="text-xs text-gray-500">Immutable ledger entries recorded with administrator ID</p>
          </div>

          <Link
            to="/admin/audit"
            className="inline-flex items-center text-xs font-semibold text-[#780000] hover:underline"
          >
            <span>View Full Audit Log</span>
            <ArrowRight className="h-3.5 w-3.5 ml-1" />
          </Link>
        </div>

        {activity.length === 0 ? (
          <div className="text-center py-8 text-xs text-gray-500 border border-dashed border-gray-200 rounded-xl">
            No administrative actions recorded yet. All host approvals, listing decisions, and role changes will appear here.
          </div>
        ) : (
          <div className="divide-y divide-gray-100 overflow-hidden">
            {activity.map((entry) => (
              <div key={entry.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-[#780000] font-mono text-[11px] font-bold">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">
                      <span className="font-bold text-[#780000]">{entry.actorName}</span>{' '}
                      performed <span className="font-mono bg-gray-100 px-1.5 py-0.5 rounded text-[11px]">{entry.action}</span>{' '}
                      on <span className="text-gray-700 font-medium">{entry.resourceType}</span>
                    </p>
                    <p className="text-[11px] text-gray-500 font-mono">
                      Target ID: {entry.resourceId}
                    </p>
                  </div>
                </div>

                <div className="text-[11px] text-gray-400 sm:text-right shrink-0">
                  {new Date(entry.createdAt).toLocaleString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
