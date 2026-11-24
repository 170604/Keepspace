import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { bookingService } from '../services/bookingService';
import { BookingStatusBadge } from '../components/BookingStatusBadge';
import { formatINR, type CustomerBookingDetail } from '@keepspace/shared';
import {
  CheckCircle2,
  Calendar,
  Clock,
  Box,
  MapPin,
  ArrowRight,
  ShieldCheck,
  ExternalLink,
  Loader2,
  AlertCircle,
  FileText,
} from 'lucide-react';

export function BookingConfirmationPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [booking, setBooking] = useState<CustomerBookingDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    loadBooking(id);
  }, [id]);

  const loadBooking = async (bookingId: string) => {
    setLoading(true);
    setError(null);
    const res = await bookingService.getBookingDetail(bookingId);
    if (res.booking) {
      setBooking(res.booking);
    } else {
      setError(res.error || 'Failed to load booking confirmation.');
    }
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#780000] border-t-transparent" />
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="container mx-auto max-w-md px-4 py-16 text-center space-y-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-[#C1121F] mx-auto">
          <AlertCircle className="h-6 w-6" />
        </div>
        <h2 className="text-xl font-bold text-gray-900">Booking Confirmation Unavailable</h2>
        <p className="text-xs text-gray-500">{error || 'Could not find booking information.'}</p>
        <Link
          to="/bookings"
          className="inline-flex items-center gap-2 rounded-xl bg-[#780000] px-5 py-2 text-xs font-semibold text-white hover:bg-[#600000]"
        >
          <span>View All My Bookings</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-3xl px-4 py-10 sm:py-14">
      {/* Success Hero */}
      <div className="rounded-3xl border border-emerald-100 bg-white p-6 sm:p-10 shadow-sm text-center space-y-4 relative overflow-hidden">
        <div className="absolute -top-12 -right-12 h-36 w-36 rounded-full bg-emerald-50 -z-10" />

        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 mx-auto ring-8 ring-emerald-50">
          <CheckCircle2 className="h-9 w-9" />
        </div>

        <div className="space-y-1.5 max-w-lg mx-auto">
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
            Request Transmitted
          </span>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-gray-900">
            Booking Request Submitted!
          </h1>
          <p className="text-xs sm:text-sm text-gray-500">
            Your storage reservation request has been dispatched directly to the space host.
          </p>
        </div>

        {/* Reference & Status Capsule */}
        <div className="inline-flex flex-wrap items-center justify-center gap-3 rounded-2xl bg-gray-50 border border-gray-200/80 px-5 py-3">
          <div className="text-left">
            <span className="text-[10px] font-semibold text-gray-400 block uppercase tracking-wide">
              Booking Reference
            </span>
            <span className="font-mono text-sm font-bold text-gray-900">
              {booking.bookingReference}
            </span>
          </div>
          <div className="h-8 w-px bg-gray-200 hidden sm:block" />
          <div className="text-left">
            <span className="text-[10px] font-semibold text-gray-400 block uppercase tracking-wide">
              Current State
            </span>
            <BookingStatusBadge status={booking.status} size="sm" />
          </div>
        </div>
      </div>

      {/* Reservation Details Card */}
      <div className="mt-8 rounded-3xl border border-rose-100 bg-white p-6 sm:p-8 shadow-sm space-y-6">
        <h2 className="text-base font-bold text-gray-900 border-b border-gray-100 pb-3">
          Reservation Summary
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Listing Brief */}
          <div className="space-y-3">
            <div className="flex gap-4 items-start">
              {booking.listingCoverUrl ? (
                <img
                  src={booking.listingCoverUrl}
                  alt={booking.listingTitle}
                  className="h-20 w-24 rounded-xl object-cover shrink-0 border border-gray-200"
                />
              ) : (
                <div className="flex h-20 w-24 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-gray-400">
                  <Box className="h-8 w-8" />
                </div>
              )}
              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#780000]">
                  {booking.storageType.replace('_', ' ')}
                </span>
                <h3 className="text-sm font-bold text-gray-900 leading-snug line-clamp-2">
                  {booking.listingTitle}
                </h3>
                <p className="text-xs text-gray-500 flex items-center gap-1">
                  <MapPin className="h-3 w-3 text-gray-400" />
                  <span>
                    {booking.city}, {booking.state}
                  </span>
                </p>
              </div>
            </div>

            {booking.customerNotes && (
              <div className="rounded-xl bg-gray-50 p-3 text-xs space-y-1 border border-gray-200/60">
                <span className="text-[10px] font-semibold text-gray-500 flex items-center gap-1">
                  <FileText className="h-3 w-3" />
                  <span>Your Stored Items Note</span>
                </span>
                <p className="text-gray-700 italic">"{booking.customerNotes}"</p>
              </div>
            )}
          </div>

          {/* Period & Pricing */}
          <div className="space-y-3 bg-rose-50/30 rounded-2xl p-4 border border-rose-100/60">
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-[10px] text-gray-400 block font-medium">Check-In</span>
                <span className="font-semibold text-gray-900">{booking.startDate}</span>
              </div>
              <div>
                <span className="text-[10px] text-gray-400 block font-medium">Check-Out</span>
                <span className="font-semibold text-gray-900">{booking.endDate}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs border-t border-rose-100 pt-2">
              <div>
                <span className="text-[10px] text-gray-400 block font-medium">Allocation</span>
                <span className="font-semibold text-gray-900">
                  {booking.volumeCuft} cu.ft / {booking.areaSqft} sq.ft
                </span>
              </div>
              <div>
                <span className="text-[10px] text-gray-400 block font-medium">Estimated Total</span>
                <span className="font-mono text-sm font-bold text-[#780000]">
                  {formatINR(booking.totalAmountPaise)}
                </span>
              </div>
            </div>

            <div className="border-t border-rose-100 pt-2 text-[10px] text-gray-500">
              Payments are deferred. No card was charged.
            </div>
          </div>
        </div>

        {/* What Happens Next Roadmap */}
        <div className="rounded-2xl border border-gray-200/80 bg-gray-50/70 p-5 space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-gray-700">
            What Happens Next?
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="flex items-start gap-2.5">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 font-bold text-xs">
                ✓
              </div>
              <div>
                <strong className="block text-gray-900 font-semibold mb-0.5">
                  1. Request Sent
                </strong>
                <p className="text-gray-500 text-[11px] leading-relaxed">
                  Host has received your reservation request and space dimensions.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700 font-bold text-xs">
                2
              </div>
              <div>
                <strong className="block text-gray-900 font-semibold mb-0.5">
                  2. Host Decision
                </strong>
                <p className="text-gray-500 text-[11px] leading-relaxed">
                  Host will review and accept your booking. You'll receive real-time updates.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gray-200 text-gray-600 font-bold text-xs">
                3
              </div>
              <div>
                <strong className="block text-gray-900 font-semibold mb-0.5">
                  3. Space Access
                </strong>
                <p className="text-gray-500 text-[11px] leading-relaxed">
                  Upon confirmation, full street address and host phone number will be unlocked.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-end gap-3 pt-2">
          <Link
            to="/browse"
            className="w-full sm:w-auto text-center rounded-xl border border-gray-200 px-5 py-2.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
          >
            Explore More Spaces
          </Link>
          <Link
            to={`/bookings/${booking.id}`}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#780000] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#600000] transition-colors shadow-xs"
          >
            <span>View Full Booking Details</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
