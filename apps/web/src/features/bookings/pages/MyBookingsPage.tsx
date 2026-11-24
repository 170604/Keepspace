import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { bookingService } from '../services/bookingService';
import { BookingStatusBadge } from '../components/BookingStatusBadge';
import {
  formatINR,
  type CustomerBookingItem,
  type BookingStatus,
} from '@keepspace/shared';
import {
  Box,
  Calendar,
  Clock,
  MapPin,
  Search,
  ArrowRight,
  AlertCircle,
  FileQuestion,
  RefreshCw,
  PlusCircle,
  ArrowUpRight,
} from 'lucide-react';

type TabFilter = 'all' | 'pending' | 'confirmed' | 'completed' | 'cancelled';

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<CustomerBookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadBookings();
  }, []);

  const loadBookings = async () => {
    setLoading(true);
    setError(null);
    const res = await bookingService.getMyBookings();
    if (res.error) {
      setError(res.error);
    } else {
      setBookings(res.bookings);
    }
    setLoading(false);
  };

  // Filter bookings based on tab and optional search query
  const filteredBookings = bookings.filter((b) => {
    // 1. Tab status match
    if (activeTab === 'pending') {
      if (!['pending_host', 'pending_payment'].includes(b.status)) return false;
    } else if (activeTab === 'confirmed') {
      if (!['confirmed', 'active'].includes(b.status)) return false;
    } else if (activeTab === 'completed') {
      if (b.status !== 'completed') return false;
    } else if (activeTab === 'cancelled') {
      if (!['cancelled', 'rejected'].includes(b.status)) return false;
    }

    // 2. Search match
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const matchTitle = b.listingTitle.toLowerCase().includes(q);
      const matchRef = b.bookingReference.toLowerCase().includes(q);
      const matchCity = b.city.toLowerCase().includes(q);
      if (!matchTitle && !matchRef && !matchCity) return false;
    }

    return true;
  });

  return (
    <div className="container mx-auto max-w-5xl px-4 py-8 sm:py-12 space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-gray-200/80 pb-6">
        <div className="space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#780000]">
            Customer Portal
          </span>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-gray-900">
            My Storage Reservations
          </h1>
          <p className="text-xs sm:text-sm text-gray-500">
            Track and manage all your pending, active, and completed storage bookings.
          </p>
        </div>

        <Link
          to="/browse"
          className="inline-flex items-center gap-2 rounded-xl bg-[#780000] hover:bg-[#600000] px-4 py-2.5 text-xs font-semibold text-white transition-colors shadow-xs"
        >
          <Search className="h-3.5 w-3.5" />
          <span>Browse Available Spaces</span>
        </Link>
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        {/* Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-2 md:pb-0 scrollbar-none border-b md:border-b-0 border-gray-200">
          {[
            { id: 'all', label: 'All Bookings', count: bookings.length },
            {
              id: 'pending',
              label: 'Pending',
              count: bookings.filter((b) =>
                ['pending_host', 'pending_payment'].includes(b.status)
              ).length,
            },
            {
              id: 'confirmed',
              label: 'Confirmed',
              count: bookings.filter((b) => ['confirmed', 'active'].includes(b.status)).length,
            },
            {
              id: 'completed',
              label: 'Completed',
              count: bookings.filter((b) => b.status === 'completed').length,
            },
            {
              id: 'cancelled',
              label: 'Cancelled / Declined',
              count: bookings.filter((b) => ['cancelled', 'rejected'].includes(b.status)).length,
            },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as TabFilter)}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                activeTab === tab.id
                  ? 'bg-[#780000] text-white shadow-xs'
                  : 'bg-white text-gray-600 hover:bg-gray-100/80 border border-gray-200/80'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.2 text-[10px] ${
                  activeTab === tab.id
                    ? 'bg-white/20 text-white'
                    : 'bg-gray-100 text-gray-600'
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative w-full md:w-64">
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-gray-400" />
          <input
            type="text"
            placeholder="Search by title, city, or ref..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-gray-200 bg-white pl-8 pr-3 py-2 text-xs text-gray-800 placeholder-gray-400 focus:border-[#780000] focus:ring-1 focus:ring-[#780000] outline-hidden shadow-2xs"
          />
        </div>
      </div>

      {/* Main Content Area */}
      {loading ? (
        <div className="flex min-h-[300px] items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#780000] border-t-transparent" />
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center space-y-3">
          <AlertCircle className="h-8 w-8 text-[#C1121F] mx-auto" />
          <h3 className="text-sm font-bold text-gray-900">Unable to load reservations</h3>
          <p className="text-xs text-gray-600">{error}</p>
          <button
            type="button"
            onClick={loadBookings}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-gray-300 px-4 py-2 text-xs font-semibold text-gray-800 hover:bg-gray-50 shadow-2xs"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Retry</span>
          </button>
        </div>
      ) : filteredBookings.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-gray-300 bg-white/60 p-12 text-center space-y-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-rose-50 text-[#780000] mx-auto">
            <FileQuestion className="h-7 w-7" />
          </div>
          <div className="space-y-1 max-w-sm mx-auto">
            <h3 className="text-base font-bold text-gray-900">
              {bookings.length === 0
                ? 'No Storage Reservations Yet'
                : 'No matching bookings found'}
            </h3>
            <p className="text-xs text-gray-500">
              {bookings.length === 0
                ? 'Browse verified hyperlocal storage options across India and reserve space for your belongings.'
                : 'Try adjusting your search query or switching to another status tab.'}
            </p>
          </div>
          {bookings.length === 0 && (
            <Link
              to="/browse"
              className="inline-flex items-center gap-2 rounded-xl bg-[#780000] hover:bg-[#600000] px-5 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Explore Marketplace</span>
            </Link>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filteredBookings.map((b) => (
            <div
              key={b.id}
              className="rounded-2xl border border-rose-100/80 bg-white p-5 shadow-xs hover:shadow-md transition-shadow flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5"
            >
              {/* Left: Thumbnail & Details */}
              <div className="flex items-start gap-4 flex-1 min-w-0">
                {b.listingCoverUrl ? (
                  <img
                    src={b.listingCoverUrl}
                    alt={b.listingTitle}
                    className="h-20 w-24 rounded-xl object-cover shrink-0 border border-gray-100"
                  />
                ) : (
                  <div className="flex h-20 w-24 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-gray-400">
                    <Box className="h-8 w-8" />
                  </div>
                )}

                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <BookingStatusBadge status={b.status} size="sm" />
                    <span className="font-mono text-[11px] text-gray-400">
                      {b.bookingReference}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-gray-900 truncate">
                    {b.listingTitle}
                  </h3>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500 pt-0.5">
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3 w-3 text-gray-400" />
                      <span>
                        {b.city}, {b.state}
                      </span>
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3 w-3 text-gray-400" />
                      <span>
                        {b.startDate} to {b.endDate}
                      </span>
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Box className="h-3 w-3 text-gray-400" />
                      <span>{b.volumeCuft} cu.ft</span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Right: Pricing & CTA */}
              <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto border-t sm:border-t-0 pt-3 sm:pt-0 border-gray-100 gap-3">
                <div className="text-left sm:text-right">
                  <span className="text-[10px] text-gray-400 block font-medium uppercase tracking-wide">
                    Estimated Total
                  </span>
                  <span className="font-mono text-base font-black text-[#780000]">
                    {formatINR(b.totalAmountPaise)}
                  </span>
                </div>

                <Link
                  to={`/bookings/${b.id}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-gray-50/80 hover:bg-rose-50 hover:border-rose-200 hover:text-[#780000] px-4 py-2 text-xs font-semibold text-gray-800 transition-colors shadow-2xs"
                >
                  <span>View Details</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
