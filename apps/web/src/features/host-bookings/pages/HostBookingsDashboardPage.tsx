import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import { hostBookingService } from '../services/hostBookingService';
import { listingService, type ListingWithDetails } from '../../../services/listingService';
import { hostService } from '../../../services/hostService';
import type { HostBookingItem, HostBookingStats, BookingStatus } from '@keepspace/shared';
import { HostBookingCard } from '../components/HostBookingCard';
import { AcceptBookingModal } from '../components/AcceptBookingModal';
import { RejectBookingModal } from '../components/RejectBookingModal';
import {
  Inbox,
  Clock,
  CheckCircle2,
  XCircle,
  Ban,
  Calendar,
  Filter,
  RotateCw,
  ArrowRight,
  Layers,
  Building2,
  Check,
} from 'lucide-react';

export function HostBookingsDashboardPage() {
  const { user } = useAuth();

  const [bookings, setBookings] = useState<HostBookingItem[]>([]);
  const [total, setTotal] = useState(0);
  const [stats, setStats] = useState<HostBookingStats>({
    totalRequests: 0,
    pendingRequests: 0,
    confirmedBookings: 0,
    rejectedBookings: 0,
    cancelledBookings: 0,
    upcomingReservations: 0,
    recentlyUpdatedCount: 0,
  });
  const [hostListings, setHostListings] = useState<ListingWithDetails[]>([]);

  // Filter state
  const [statusFilter, setStatusFilter] = useState<BookingStatus | 'all'>('all');
  const [selectedListingId, setSelectedListingId] = useState<string>('');
  const [startDateFilter, setStartDateFilter] = useState<string>('');
  const [endDateFilter, setEndDateFilter] = useState<string>('');
  const [page, setPage] = useState(1);
  const pageSize = 15;

  // UI state
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionSuccessMessage, setActionSuccessMessage] = useState<string | null>(null);

  // Modal target states
  const [acceptTarget, setAcceptTarget] = useState<HostBookingItem | null>(null);
  const [rejectTarget, setRejectTarget] = useState<HostBookingItem | null>(null);

  useEffect(() => {
    if (user?.id) {
      loadInitialData();
    }
  }, [user?.id]);

  useEffect(() => {
    if (user?.id) {
      loadBookings();
    }
  }, [statusFilter, selectedListingId, startDateFilter, endDateFilter, page]);

  const loadInitialData = async () => {
    try {
      if (!user?.id) return;
      const hostData = await hostService.getHostProfile(user.id);
      if (hostData?.hostProfile.id) {
        const listings = await listingService.getHostListings(hostData.hostProfile.id);
        setHostListings(listings);
      }
      loadStats();
    } catch (err: any) {
      console.error('Failed to load host initial listings:', err);
    }
  };

  const loadStats = async () => {
    const res = await hostBookingService.getHostBookingStats();
    if (!res.error) {
      setStats(res.stats);
    }
  };

  const loadBookings = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await hostBookingService.getHostBookings({
        status: statusFilter,
        listingId: selectedListingId || undefined,
        startDate: startDateFilter || undefined,
        endDate: endDateFilter || undefined,
        limit: pageSize,
        offset: (page - 1) * pageSize,
      });

      if (res.error) {
        setError(res.error);
      } else {
        setBookings(res.bookings);
        setTotal(res.total);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load booking requests.');
    } finally {
      setLoading(false);
    }
  };

  const handleActionSuccess = (msg: string) => {
    setActionSuccessMessage(msg);
    loadBookings();
    loadStats();
    setTimeout(() => setActionSuccessMessage(null), 5000);
  };

  const resetFilters = () => {
    setStatusFilter('all');
    setSelectedListingId('');
    setStartDateFilter('');
    setEndDateFilter('');
    setPage(1);
  };

  const hasActiveFilters =
    statusFilter !== 'all' ||
    Boolean(selectedListingId) ||
    Boolean(startDateFilter) ||
    Boolean(endDateFilter);

  const totalPages = Math.ceil(total / pageSize) || 1;

  return (
    <div className="container mx-auto max-w-6xl px-4 py-8 space-y-8">
      {/* Header & Page Actions */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
              Host Booking Requests
            </h1>
            <span className="rounded-full bg-[#780000]/10 text-[#780000] border border-[#780000]/20 px-2.5 py-0.5 text-xs font-bold">
              Stage 6
            </span>
          </div>
          <p className="text-xs sm:text-sm text-gray-500 max-w-xl">
            Manage incoming customer reservations, approve or reject requests, and monitor your
            space availability.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              loadBookings();
              loadStats();
            }}
            disabled={loading}
            className="rounded-xl border border-gray-200 bg-white p-2.5 text-xs font-medium text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-50"
            title="Refresh bookings"
            aria-label="Refresh bookings"
          >
            <RotateCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <Link
            to="/host/availability"
            className="inline-flex items-center gap-2 rounded-xl bg-[#003049] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#002235] transition-colors shadow-2xs"
          >
            <Calendar className="h-4 w-4" />
            <span>Calendar & Availability</span>
          </Link>
        </div>
      </div>

      {actionSuccessMessage && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-semibold text-emerald-800 flex items-center gap-2.5 animate-in fade-in">
          <Check className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>{actionSuccessMessage}</span>
        </div>
      )}

      {/* Top Metrics Cards Banner */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-2xs space-y-1">
          <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">
            Total Requests
          </span>
          <p className="text-2xl font-black text-gray-900">{stats.totalRequests}</p>
        </div>

        <div
          onClick={() => setStatusFilter('pending_host')}
          className={`cursor-pointer rounded-2xl border p-4 shadow-2xs space-y-1 transition-all ${
            stats.pendingRequests > 0
              ? 'border-amber-300 bg-[#FDF0D5]/70 hover:bg-[#FDF0D5]'
              : 'border-gray-200 bg-white'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-bold text-[#780000] tracking-wider">
              Pending
            </span>
            {stats.pendingRequests > 0 && (
              <Clock className="h-3.5 w-3.5 text-[#780000] animate-pulse" />
            )}
          </div>
          <p className="text-2xl font-black text-[#780000]">{stats.pendingRequests}</p>
        </div>

        <div
          onClick={() => setStatusFilter('confirmed')}
          className="cursor-pointer rounded-2xl border border-emerald-200 bg-emerald-50/40 hover:bg-emerald-50 p-4 shadow-2xs space-y-1 transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-bold text-emerald-700 tracking-wider">
              Confirmed
            </span>
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
          </div>
          <p className="text-2xl font-black text-emerald-800">{stats.confirmedBookings}</p>
        </div>

        <div
          onClick={() => setStatusFilter('rejected')}
          className="cursor-pointer rounded-2xl border border-rose-200 bg-rose-50/40 hover:bg-rose-50 p-4 shadow-2xs space-y-1 transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-bold text-[#C1121F] tracking-wider">
              Rejected
            </span>
            <XCircle className="h-3.5 w-3.5 text-[#C1121F]" />
          </div>
          <p className="text-2xl font-black text-[#C1121F]">{stats.rejectedBookings}</p>
        </div>

        <div
          onClick={() => setStatusFilter('cancelled')}
          className="cursor-pointer rounded-2xl border border-gray-200 bg-white hover:bg-gray-50 p-4 shadow-2xs space-y-1 transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">
              Cancelled
            </span>
            <Ban className="h-3.5 w-3.5 text-gray-400" />
          </div>
          <p className="text-2xl font-black text-gray-700">{stats.cancelledBookings}</p>
        </div>

        <div className="rounded-2xl border border-[#003049]/20 bg-[#003049]/5 p-4 shadow-2xs space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-bold text-[#003049] tracking-wider">
              Upcoming
            </span>
            <Calendar className="h-3.5 w-3.5 text-[#003049]" />
          </div>
          <p className="text-2xl font-black text-[#003049]">{stats.upcomingReservations}</p>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-2xs space-y-4">
        {/* Status Filter Tabs */}
        <div className="flex items-center justify-between flex-wrap gap-2 border-b border-gray-100 pb-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'all', label: 'All Bookings', count: stats.totalRequests },
              { id: 'pending_host', label: 'Pending Approval', count: stats.pendingRequests },
              { id: 'confirmed', label: 'Confirmed', count: stats.confirmedBookings },
              { id: 'rejected', label: 'Rejected', count: stats.rejectedBookings },
              { id: 'cancelled', label: 'Cancelled', count: stats.cancelledBookings },
              { id: 'completed', label: 'Completed', count: 0 },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.id as any);
                  setPage(1);
                }}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  statusFilter === tab.id
                    ? 'bg-[#780000] text-white shadow-2xs'
                    : 'bg-gray-50 text-gray-600 hover:bg-gray-100 border border-gray-200/80'
                }`}
              >
                <span>{tab.label}</span>
                {tab.count > 0 && (
                  <span
                    className={`ml-1.5 rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                      statusFilter === tab.id
                        ? 'bg-white/20 text-white'
                        : 'bg-gray-200 text-gray-700'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-semibold text-[#780000] hover:underline flex items-center gap-1 ml-auto"
            >
              <RotateCw className="h-3 w-3" />
              <span>Reset Filters</span>
            </button>
          )}
        </div>

        {/* Granular Filters: Space & Date Window */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Listing Selector */}
          <div className="space-y-1">
            <label htmlFor="listingFilter" className="text-[11px] font-bold text-gray-500 uppercase tracking-wider block">
              Filter by Storage Space
            </label>
            <div className="relative">
              <select
                id="listingFilter"
                value={selectedListingId}
                onChange={(e) => {
                  setSelectedListingId(e.target.value);
                  setPage(1);
                }}
                className="w-full rounded-xl border border-gray-300 p-2.5 text-xs text-gray-900 focus:border-[#780000] focus:ring-1 focus:ring-[#780000] focus:outline-hidden bg-white"
              >
                <option value="">All Spaces ({hostListings.length})</option>
                {hostListings.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.title} ({l.storage_type})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Start Date Filter */}
          <div className="space-y-1">
            <label htmlFor="startDateFilter" className="text-[11px] font-bold text-gray-500 uppercase tracking-wider block">
              Start Date (From)
            </label>
            <input
              id="startDateFilter"
              type="date"
              value={startDateFilter}
              onChange={(e) => {
                setStartDateFilter(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-gray-300 p-2.5 text-xs text-gray-900 focus:border-[#780000] focus:ring-1 focus:ring-[#780000] focus:outline-hidden bg-white"
            />
          </div>

          {/* End Date Filter */}
          <div className="space-y-1">
            <label htmlFor="endDateFilter" className="text-[11px] font-bold text-gray-500 uppercase tracking-wider block">
              End Date (To)
            </label>
            <input
              id="endDateFilter"
              type="date"
              value={endDateFilter}
              onChange={(e) => {
                setEndDateFilter(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-gray-300 p-2.5 text-xs text-gray-900 focus:border-[#780000] focus:ring-1 focus:ring-[#780000] focus:outline-hidden bg-white"
            />
          </div>
        </div>
      </div>

      {/* Bookings List Area */}
      <div className="space-y-4">
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-32 rounded-2xl border border-gray-200 bg-white p-5 animate-pulse"
              />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center space-y-3">
            <XCircle className="h-8 w-8 text-[#C1121F] mx-auto" />
            <h3 className="text-sm font-bold text-gray-900">Failed to Load Bookings</h3>
            <p className="text-xs text-rose-700">{error}</p>
            <button
              type="button"
              onClick={loadBookings}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#780000] px-4 py-2 text-xs font-semibold text-white hover:bg-[#600000]"
            >
              <RotateCw className="h-3.5 w-3.5" />
              <span>Retry Query</span>
            </button>
          </div>
        ) : bookings.length === 0 ? (
          <div className="rounded-2xl border border-gray-200 bg-white p-12 text-center space-y-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-50 text-gray-400 mx-auto border border-gray-100">
              <Inbox className="h-8 w-8" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-gray-900">No Booking Requests Found</h3>
              <p className="text-xs text-gray-500 max-w-sm mx-auto">
                {hasActiveFilters
                  ? 'No booking requests match your currently selected filters. Try clearing some filters to view more.'
                  : 'You have not received any booking requests for your storage spaces yet. Ensure your listings are published!'}
              </p>
            </div>
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-[#780000] hover:bg-gray-50"
              >
                Clear All Filters
              </button>
            ) : (
              <Link
                to="/host/dashboard"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#780000] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#600000]"
              >
                <Building2 className="h-4 w-4" />
                <span>Go to Host Workspace</span>
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {bookings.map((booking) => (
              <HostBookingCard
                key={booking.id}
                booking={booking}
                onAccept={(b) => setAcceptTarget(b)}
                onReject={(b) => setRejectTarget(b)}
              />
            ))}

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-gray-200 pt-4 px-2">
                <span className="text-xs text-gray-500">
                  Showing {(page - 1) * pageSize + 1} to {Math.min(page * pageSize, total)} of{' '}
                  <strong>{total}</strong> booking requests
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage(page - 1)}
                    className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <span className="text-xs font-bold font-mono text-gray-700 px-2">
                    {page} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage(page + 1)}
                    className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modal Dialogs */}
      <AcceptBookingModal
        isOpen={Boolean(acceptTarget)}
        booking={acceptTarget}
        onClose={() => setAcceptTarget(null)}
        onSuccess={() => handleActionSuccess('Booking request successfully accepted and confirmed.')}
      />

      <RejectBookingModal
        isOpen={Boolean(rejectTarget)}
        booking={rejectTarget}
        onClose={() => setRejectTarget(null)}
        onSuccess={() => handleActionSuccess('Booking request has been declined.')}
      />
    </div>
  );
}
