import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { bookingService } from '../services/bookingService';
import { BookingStatusBadge } from '../components/BookingStatusBadge';
import { BookingCancelModal } from '../components/BookingCancelModal';
import {
  formatINR,
  type CustomerBookingDetail,
  type BookingEventType,
} from '@keepspace/shared';
import {
  ArrowLeft,
  Calendar,
  Clock,
  Box,
  MapPin,
  ShieldCheck,
  AlertCircle,
  AlertTriangle,
  User,
  Phone,
  Mail,
  FileText,
  Lock,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Share2,
} from 'lucide-react';

export function BookingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [booking, setBooking] = useState<CustomerBookingDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Cancellation Modal State
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      loadBooking(id);
    }
  }, [id]);

  const loadBooking = async (bookingId: string) => {
    setLoading(true);
    setError(null);
    const res = await bookingService.getBookingDetail(bookingId);
    if (res.booking) {
      setBooking(res.booking);
    } else {
      setError(res.error || 'Failed to load booking details.');
    }
    setLoading(false);
  };

  const handleCancelBooking = async (reason: string) => {
    if (!booking) return;
    setIsCancelling(true);
    setCancelError(null);

    const res = await bookingService.cancelBooking(booking.id, reason);
    setIsCancelling(false);

    if (res.success) {
      setIsCancelModalOpen(false);
      // Reload booking to reflect cancelled state
      loadBooking(booking.id);
    } else {
      setCancelError(res.error || 'Failed to cancel reservation.');
    }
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
        <h2 className="text-xl font-bold text-gray-900">Booking Not Found</h2>
        <p className="text-xs text-gray-500">{error || 'This reservation does not exist or you do not have permission to view it.'}</p>
        <Link
          to="/bookings"
          className="inline-flex items-center gap-2 rounded-xl bg-[#780000] px-5 py-2 text-xs font-semibold text-white hover:bg-[#600000]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Return to My Bookings</span>
        </Link>
      </div>
    );
  }

  // Calculate rental duration
  const start = new Date(booking.startDate);
  const end = new Date(booking.endDate);
  const diffDays = Math.ceil(Math.abs(end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;

  // Determine cancellation eligibility
  const todayStr = new Date().toISOString().split('T')[0];
  const isEligibleToCancel =
    ['pending_host', 'pending_payment'].includes(booking.status) ||
    (booking.status === 'confirmed' && booking.startDate > todayStr);

  const isConfirmedOrActive = ['confirmed', 'active', 'completed'].includes(booking.status);

  return (
    <div className="container mx-auto max-w-5xl px-4 py-8 sm:py-12 space-y-8">
      {/* Top Navigation & Breadcrumbs */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <Link
          to="/bookings"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-[#780000] transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to My Bookings</span>
        </Link>

        <div className="flex items-center gap-2">
          <Link
            to={`/listings/${booking.listingId}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition-colors shadow-2xs"
          >
            <span>View Marketplace Listing</span>
          </Link>
        </div>
      </div>

      {/* Header Banner */}
      <div className="rounded-3xl border border-rose-100 bg-white p-6 sm:p-8 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-400">
              Reservation
            </span>
            <span className="font-mono text-sm font-bold text-gray-900 bg-gray-100 px-2 py-0.5 rounded-md">
              {booking.bookingReference}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-gray-900">
            {booking.listingTitle}
          </h1>
          <p className="text-xs text-gray-500">
            Created on {new Date(booking.createdAt).toLocaleDateString('en-IN', { dateStyle: 'long' })}
          </p>
        </div>

        <div className="flex flex-col items-start md:items-end gap-2">
          <BookingStatusBadge status={booking.status} size="lg" />
          {booking.status === 'pending_host' && (
            <span className="text-[11px] text-amber-700 font-medium">
              Awaiting host confirmation
            </span>
          )}
        </div>
      </div>

      {/* Cancellation Banner (if cancelled) */}
      {booking.status === 'cancelled' && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-5 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-[#C1121F]">
            <XCircle className="h-4 w-4" />
            <span>This booking has been cancelled</span>
          </div>
          {booking.cancellationReason && (
            <p className="text-xs text-gray-700 pl-6">
              <strong>Reason:</strong> {booking.cancellationReason}
            </p>
          )}
          {booking.cancelledAt && (
            <p className="text-[11px] text-gray-400 pl-6">
              Cancelled on {new Date(booking.cancelledAt).toLocaleString('en-IN')}
            </p>
          )}
        </div>
      )}

      {/* Rejection Banner (if rejected) */}
      {booking.status === 'rejected' && (
        <div className="rounded-2xl border border-gray-200 bg-gray-50 p-5 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-gray-800">
            <AlertCircle className="h-4 w-4 text-gray-500" />
            <span>Host was unable to accept this request</span>
          </div>
          {booking.rejectionReason && (
            <p className="text-xs text-gray-700 pl-6">
              <strong>Host notes:</strong> {booking.rejectionReason}
            </p>
          )}
        </div>
      )}

      {/* Main Grid: Details (Left) & Sidebar (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Left Column: Storage Details & Timeline */}
        <div className="lg:col-span-2 space-y-6">
          {/* Space Details Card */}
          <div className="rounded-2xl border border-rose-100 bg-white p-6 shadow-xs space-y-4">
            <h2 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-3 flex items-center justify-between">
              <span>Space Information</span>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#780000]">
                {booking.storageType.replace('_', ' ')}
              </span>
            </h2>

            <div className="flex gap-4 items-start">
              {booking.listingCoverUrl ? (
                <img
                  src={booking.listingCoverUrl}
                  alt={booking.listingTitle}
                  className="h-24 w-32 rounded-xl object-cover shrink-0 border border-gray-100"
                />
              ) : (
                <div className="flex h-24 w-32 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-gray-400">
                  <Box className="h-10 w-10" />
                </div>
              )}

              <div className="space-y-2 min-w-0 flex-1">
                <h3 className="text-sm font-bold text-gray-900">{booking.listingTitle}</h3>

                {/* Location with Security Disclosure */}
                <div className="space-y-1">
                  <div className="flex items-start gap-1.5 text-xs text-gray-600">
                    <MapPin className="h-3.5 w-3.5 text-gray-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-gray-800">
                        {booking.addressLine1}
                        {booking.addressLine2 ? `, ${booking.addressLine2}` : ''}
                      </p>
                      <p className="text-gray-500">
                        {booking.city}, {booking.state} {booking.postalCode ? `- ${booking.postalCode}` : ''}
                      </p>
                    </div>
                  </div>

                  {!isConfirmedOrActive && (
                    <div className="inline-flex items-center gap-1 text-[11px] text-amber-800 bg-amber-50 px-2.5 py-1 rounded-md border border-amber-200/60 mt-1">
                      <Lock className="h-3 w-3 text-amber-600 shrink-0" />
                      <span>Exact street address unlocked upon host confirmation</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Schedule & Allocation Card */}
          <div className="rounded-2xl border border-rose-100 bg-white p-6 shadow-xs space-y-4">
            <h2 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-3">
              Rental Timeline & Space Allocation
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="space-y-1">
                <span className="text-[10px] text-gray-400 font-semibold uppercase tracking-wide block">
                  Check-In
                </span>
                <span className="text-sm font-bold text-gray-900">{booking.startDate}</span>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] text-gray-400 font-semibold uppercase tracking-wide block">
                  Check-Out
                </span>
                <span className="text-sm font-bold text-gray-900">{booking.endDate}</span>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] text-gray-400 font-semibold uppercase tracking-wide block">
                  Total Duration
                </span>
                <span className="text-sm font-bold text-gray-900">{diffDays} day(s)</span>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] text-gray-400 font-semibold uppercase tracking-wide block">
                  Capacity Reserved
                </span>
                <span className="text-sm font-bold text-gray-900">
                  {booking.volumeCuft} cu.ft
                </span>
                <span className="text-[11px] text-gray-400 block font-normal">
                  ({booking.areaSqft} sq.ft)
                </span>
              </div>
            </div>
          </div>

          {/* Customer Items & Notes */}
          <div className="rounded-2xl border border-rose-100 bg-white p-6 shadow-xs space-y-3">
            <h2 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-3 flex items-center gap-1.5">
              <FileText className="h-4 w-4 text-gray-400" />
              <span>Customer Storage Notes</span>
            </h2>

            {booking.customerNotes ? (
              <p className="text-xs text-gray-700 bg-gray-50/70 p-4 rounded-xl border border-gray-200/60 italic leading-relaxed">
                "{booking.customerNotes}"
              </p>
            ) : (
              <p className="text-xs text-gray-400 italic">
                No special customer notes were provided with this reservation.
              </p>
            )}
          </div>

          {/* Timeline & Lifecycle Events */}
          <div className="rounded-2xl border border-rose-100 bg-white p-6 shadow-xs space-y-4">
            <h2 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-3 flex items-center justify-between">
              <span>Lifecycle History</span>
              <span className="text-[10px] text-gray-400 font-medium">Audit Trail</span>
            </h2>

            {booking.events && booking.events.length > 0 ? (
              <div className="relative pl-6 space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-gray-200">
                {booking.events.map((event, idx) => (
                  <div key={event.id || idx} className="relative">
                    <div className="absolute -left-6 top-1 h-3.5 w-3.5 rounded-full border-2 border-white bg-[#780000] ring-2 ring-rose-100" />
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-gray-900 capitalize">
                          {event.eventType.replace('_', ' ')}
                        </span>
                        <span className="text-[10px] text-gray-400">
                          {new Date(event.createdAt).toLocaleString('en-IN')}
                        </span>
                      </div>
                      {event.notes && (
                        <p className="text-xs text-gray-600">{event.notes}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-start gap-3 text-xs">
                  <div className="h-2 w-2 rounded-full bg-emerald-500 mt-1.5" />
                  <div>
                    <span className="font-semibold text-gray-900">Booking Requested</span>
                    <p className="text-gray-500 text-[11px]">
                      Submitted on {new Date(booking.createdAt).toLocaleString('en-IN')}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Financial Breakdown, Host Info & Actions */}
        <div className="space-y-6">
          {/* Financial Breakdown Card */}
          <div className="rounded-2xl border border-rose-100 bg-white p-6 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-3">
              Rental Ledger Breakdown
            </h3>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between text-gray-600">
                <span>Base Storage Rate</span>
                <span className="font-semibold text-gray-900 font-mono">
                  {formatINR(booking.baseRentalPaise)}
                </span>
              </div>

              {booking.securityDepositPaise > 0 && (
                <div className="flex items-center justify-between text-gray-600">
                  <span>Refundable Security Deposit</span>
                  <span className="font-semibold text-gray-900 font-mono">
                    {formatINR(booking.securityDepositPaise)}
                  </span>
                </div>
              )}

              {booking.gstPaise > 0 && (
                <div className="flex items-center justify-between text-gray-600">
                  <span>Platform Fee GST (18%)</span>
                  <span className="font-semibold text-gray-900 font-mono">
                    {formatINR(booking.gstPaise)}
                  </span>
                </div>
              )}

              <div className="border-t border-gray-100 pt-3 flex items-center justify-between font-bold text-gray-900">
                <span className="text-xs">Total Amount</span>
                <span className="font-mono text-lg font-black text-[#780000]">
                  {formatINR(booking.totalAmountPaise)}
                </span>
              </div>
            </div>

            {/* Deferred Payment Guarantee */}
            <div className="rounded-xl bg-amber-50 border border-amber-200/80 p-3 text-[11px] text-amber-900 space-y-1">
              <span className="font-bold block">Deferred Payment Release</span>
              <p className="text-amber-800/90 leading-relaxed">
                Payment processing is deferred for this milestone. No funds are charged at this stage.
              </p>
            </div>
          </div>

          {/* Host Card */}
          <div className="rounded-2xl border border-rose-100 bg-white p-6 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-3 flex items-center gap-1.5">
              <User className="h-4 w-4 text-gray-400" />
              <span>Space Host</span>
            </h3>

            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-rose-50 text-[#780000] font-bold text-sm">
                  {booking.hostName.slice(0, 1).toUpperCase()}
                </div>
                <div>
                  <h4 className="text-xs font-bold text-gray-900">{booking.hostName}</h4>
                  <span className="text-[10px] text-gray-500 capitalize">
                    {booking.hostType} Host
                  </span>
                </div>
              </div>

              {isConfirmedOrActive ? (
                <div className="pt-2 border-t border-gray-100 space-y-1 text-xs">
                  {booking.hostPhone && (
                    <div className="flex items-center gap-2 text-gray-600">
                      <Phone className="h-3.5 w-3.5 text-gray-400" />
                      <span>{booking.hostPhone}</span>
                    </div>
                  )}
                  {booking.hostEmail && (
                    <div className="flex items-center gap-2 text-gray-600">
                      <Mail className="h-3.5 w-3.5 text-gray-400" />
                      <span>{booking.hostEmail}</span>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-[11px] text-gray-400 italic pt-1">
                  Host direct contact info is visible upon booking confirmation.
                </p>
              )}
            </div>
          </div>

          {/* Stage 7 Storage Inventory Card */}
          {isConfirmedOrActive && (
            <div className="rounded-2xl border border-sky-200 bg-sky-50/50 p-5 shadow-xs space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#003049] text-white">
                  <Box className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-gray-900">Inventory & Physical Handover</h3>
                  <p className="text-[11px] text-gray-500">Manage declared belongings and track handover</p>
                </div>
              </div>
              <p className="text-xs text-gray-600 leading-relaxed">
                Add photos and details of your items for the host to inspect at arrival and return.
              </p>
              <Link
                to={`/bookings/${booking.id}/inventory`}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#003049] hover:bg-[#002235] text-white px-4 py-2.5 text-xs font-bold transition-colors shadow-2xs"
              >
                <Box className="h-4 w-4" />
                <span>Manage Storage Inventory</span>
              </Link>
            </div>
          )}

          {/* Cancellation Action (if eligible) */}
          {isEligibleToCancel && (
            <div className="rounded-2xl border border-rose-200 bg-white p-5 shadow-xs space-y-3">
              <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider">
                Booking Actions
              </h3>
              <p className="text-xs text-gray-500 leading-relaxed">
                Need to cancel this reservation? You can cancel at any time prior to host check-in.
              </p>
              <button
                type="button"
                onClick={() => setIsCancelModalOpen(true)}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/50 hover:bg-rose-100 text-[#C1121F] px-4 py-2.5 text-xs font-semibold transition-colors"
              >
                <XCircle className="h-4 w-4" />
                <span>Cancel Reservation</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Cancellation Confirmation Modal */}
      <BookingCancelModal
        isOpen={isCancelModalOpen}
        bookingReference={booking.bookingReference}
        onClose={() => setIsCancelModalOpen(false)}
        onConfirm={handleCancelBooking}
        isLoading={isCancelling}
      />
    </div>
  );
}
