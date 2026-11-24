import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { hostBookingService } from '../services/hostBookingService';
import type { HostBookingDetail } from '@keepspace/shared';
import { HostBookingStatusBadge } from '../components/HostBookingStatusBadge';
import { AcceptBookingModal } from '../components/AcceptBookingModal';
import { RejectBookingModal } from '../components/RejectBookingModal';
import { formatINR } from '@keepspace/shared';
import {
  ArrowLeft,
  Calendar,
  Layers,
  IndianRupee,
  User,
  Mail,
  Phone,
  MapPin,
  Clock,
  ShieldAlert,
  CheckCircle2,
  XCircle,
  FileText,
  RotateCw,
  Package,
  Info,
  Check,
} from 'lucide-react';

export function HostBookingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [booking, setBooking] = useState<HostBookingDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionSuccessMessage, setActionSuccessMessage] = useState<string | null>(null);

  const [showAcceptModal, setShowAcceptModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);

  useEffect(() => {
    if (id) {
      loadBooking();
    }
  }, [id]);

  const loadBooking = async () => {
    try {
      if (!id) return;
      setLoading(true);
      setError(null);
      const res = await hostBookingService.getHostBookingDetail(id);
      if (res.error || !res.booking) {
        setError(res.error || 'Booking request not found.');
      } else {
        setBooking(res.booking);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load booking request details.');
    } finally {
      setLoading(false);
    }
  };

  const handleActionSuccess = (msg: string) => {
    setActionSuccessMessage(msg);
    loadBooking();
    setTimeout(() => setActionSuccessMessage(null), 5000);
  };

  if (loading) {
    return (
      <div className="container mx-auto max-w-4xl px-4 py-16 text-center space-y-4">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#780000] border-t-transparent mx-auto" />
        <p className="text-xs text-gray-500 font-medium">Loading booking request details...</p>
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="container mx-auto max-w-2xl px-4 py-16 text-center space-y-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-[#C1121F] border border-rose-200 mx-auto">
          <ShieldAlert className="h-8 w-8" />
        </div>
        <h2 className="text-xl font-bold text-gray-900">Unable to View Booking</h2>
        <p className="text-xs text-rose-700 max-w-md mx-auto">{error || 'Booking does not exist.'}</p>
        <Link
          to="/host/bookings"
          className="inline-flex items-center gap-2 rounded-xl bg-[#780000] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#600000]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Host Bookings</span>
        </Link>
      </div>
    );
  }

  const start = new Date(booking.startDate);
  const end = new Date(booking.endDate);
  const durationDays = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1);

  const isPending = booking.status === 'pending_host';
  const isExpired = booking.expiresAt && new Date(booking.expiresAt).getTime() < Date.now();

  return (
    <div className="container mx-auto max-w-5xl px-4 py-8 space-y-8">
      {/* Top Navigation & Status Header */}
      <div className="space-y-4">
        <Link
          to="/host/bookings"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-gray-900 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Host Bookings</span>
        </Link>

        {actionSuccessMessage && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-semibold text-emerald-800 flex items-center gap-2.5 animate-in fade-in">
            <Check className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>{actionSuccessMessage}</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-gray-200 pb-5">
          <div className="space-y-1">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 font-mono tracking-tight">
                {booking.bookingReference}
              </h1>
              <HostBookingStatusBadge status={booking.status} size="lg" />
            </div>
            <p className="text-xs text-gray-400">
              Submitted on {new Date(booking.createdAt).toLocaleString()}
            </p>
          </div>

          {/* Quick Decision CTAs */}
          {isPending && !isExpired && (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowRejectModal(true)}
                className="rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-xs font-semibold text-[#C1121F] hover:bg-rose-50 transition-colors"
              >
                Decline Request
              </button>
              <button
                type="button"
                onClick={() => setShowAcceptModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-800 transition-colors shadow-2xs"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Accept & Confirm</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main Grid: Details (Left 7 cols) & Summary / Customer (Right 5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column (7 cols): Space, Dates, Notes, Audit Timeline */}
        <div className="lg:col-span-7 space-y-6">
          {/* Storage Listing Card */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-2xs space-y-4">
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">
              Storage Space
            </h3>

            <div className="flex items-start gap-4">
              <div className="h-20 w-20 shrink-0 rounded-xl bg-gray-100 border border-gray-200 overflow-hidden relative">
                {booking.listingCoverUrl ? (
                  <img
                    src={booking.listingCoverUrl}
                    alt={booking.listingTitle}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="h-full w-full flex items-center justify-center text-gray-400">
                    <Package className="h-8 w-8" />
                  </div>
                )}
              </div>
              <div className="space-y-1 min-w-0">
                <h2 className="text-base font-bold text-gray-900 leading-snug">
                  {booking.listingTitle}
                </h2>
                <p className="text-xs text-gray-500 capitalize">{booking.storageType} Unit</p>
                <p className="text-xs text-gray-600 flex items-center gap-1 pt-0.5">
                  <MapPin className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                  <span>
                    {booking.addressLine1}
                    {booking.addressLine2 ? `, ${booking.addressLine2}` : ''}, {booking.city},{' '}
                    {booking.state} {booking.postalCode}
                  </span>
                </p>
              </div>
            </div>
          </div>

          {/* Schedule & Capacity Card */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-2xs space-y-4">
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">
              Reservation Parameters
            </h3>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="rounded-xl border border-gray-100 bg-gray-50/70 p-4 space-y-1">
                <span className="text-[10px] font-bold text-gray-400 uppercase">Dates</span>
                <p className="font-bold text-gray-900 flex items-center gap-1 text-sm">
                  <Calendar className="h-4 w-4 text-gray-400" />
                  <span>{booking.startDate} &rarr; {booking.endDate}</span>
                </p>
                <p className="text-[11px] text-gray-500">{durationDays} total day(s)</p>
              </div>

              <div className="rounded-xl border border-gray-100 bg-gray-50/70 p-4 space-y-1">
                <span className="text-[10px] font-bold text-gray-400 uppercase">Capacity</span>
                <p className="font-bold text-gray-900 flex items-center gap-1 text-sm">
                  <Layers className="h-4 w-4 text-gray-400" />
                  <span>{booking.volumeCuft} cu. ft.</span>
                </p>
                <p className="text-[11px] text-gray-500">{booking.areaSqft} sq. ft. floor space</p>
              </div>
            </div>
          </div>

          {/* Customer Notes */}
          {booking.customerNotes && (
            <div className="rounded-2xl border border-rose-100 bg-rose-50/30 p-6 shadow-2xs space-y-2">
              <h3 className="text-xs font-bold text-[#780000] uppercase tracking-wider flex items-center gap-1.5">
                <FileText className="h-4 w-4" />
                <span>Customer Notes</span>
              </h3>
              <p className="text-xs text-gray-700 italic leading-relaxed">
                "{booking.customerNotes}"
              </p>
            </div>
          )}

          {/* Rejection Details if applicable */}
          {booking.rejectionReason && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50/60 p-6 shadow-2xs space-y-2">
              <h3 className="text-xs font-bold text-[#C1121F] uppercase tracking-wider flex items-center gap-1.5">
                <XCircle className="h-4 w-4" />
                <span>Rejection Reason Provided</span>
              </h3>
              <p className="text-xs text-rose-900 leading-relaxed font-medium">
                "{booking.rejectionReason}"
              </p>
            </div>
          )}

          {/* Cancellation Details if applicable */}
          {booking.cancellationReason && (
            <div className="rounded-2xl border border-gray-200 bg-gray-50 p-6 shadow-2xs space-y-2">
              <h3 className="text-xs font-bold text-gray-600 uppercase tracking-wider flex items-center gap-1.5">
                <Clock className="h-4 w-4" />
                <span>Customer Cancellation</span>
              </h3>
              <p className="text-xs text-gray-700 leading-relaxed">
                Reason: "{booking.cancellationReason}"
              </p>
              {booking.cancelledAt && (
                <p className="text-[11px] text-gray-400">
                  Cancelled on {new Date(booking.cancelledAt).toLocaleString()}
                </p>
              )}
            </div>
          )}

          {/* Audit Timeline */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-2xs space-y-4">
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">
              Booking Event History
            </h3>

            {booking.events.length === 0 ? (
              <p className="text-xs text-gray-500 italic">No event logs recorded.</p>
            ) : (
              <div className="relative border-l border-gray-200 ml-3 space-y-4 pl-4">
                {booking.events.map((evt) => (
                  <div key={evt.id} className="relative space-y-1">
                    <span className="absolute -left-[23px] top-1.5 h-3 w-3 rounded-full bg-[#780000] border-2 border-white ring-2 ring-gray-100" />
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-gray-900 capitalize">
                        {evt.eventType.replace(/_/g, ' ')}
                      </span>
                      <span className="text-[11px] text-gray-400">
                        {new Date(evt.createdAt).toLocaleString()}
                      </span>
                    </div>
                    {evt.notes && <p className="text-xs text-gray-600">{evt.notes}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column (5 cols): Customer Info, Financial Ledger, Actions */}
        <div className="lg:col-span-5 space-y-6">
          {/* Customer Profile Card */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-2xs space-y-4">
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">
              Customer Information
            </h3>

            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#780000] text-white font-black text-lg">
                {booking.renterName.slice(0, 1).toUpperCase()}
              </div>
              <div className="space-y-0.5">
                <p className="font-bold text-sm text-gray-900">{booking.renterName}</p>
                <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.2 rounded-full border border-emerald-200">
                  <CheckCircle2 className="h-3 w-3" />
                  <span>Authorized KeepSpace Member</span>
                </span>
              </div>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-gray-100 text-xs text-gray-700">
              <div className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-gray-400 shrink-0" />
                <span className="truncate">{booking.renterEmail || 'Email protected until confirmed'}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-gray-400 shrink-0" />
                <span>{booking.renterPhone || 'Phone protected until confirmed'}</span>
              </div>
            </div>
          </div>

          {/* Financial Breakdown Card */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-2xs space-y-4">
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">
              Financial Breakdown
            </h3>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between text-gray-600">
                <span>Base Rental ({durationDays} days):</span>
                <span className="font-mono text-gray-900">{formatINR(booking.baseRentalPaise)}</span>
              </div>

              <div className="flex items-center justify-between text-gray-600">
                <span>Platform Commission (10%):</span>
                <span className="font-mono text-gray-500">- {formatINR(booking.platformCommissionPaise)}</span>
              </div>

              <div className="flex items-center justify-between text-gray-600">
                <span>GST on Platform Fee (18%):</span>
                <span className="font-mono text-gray-500">{formatINR(booking.gstPaise)}</span>
              </div>

              <div className="flex items-center justify-between text-gray-600">
                <span>Refundable Deposit:</span>
                <span className="font-mono text-gray-500">{formatINR(booking.securityDepositPaise)}</span>
              </div>

              <div className="pt-3 border-t border-gray-200 flex items-center justify-between">
                <span className="font-bold text-gray-900">Estimated Host Payout:</span>
                <span className="font-black text-base font-mono text-[#003049] flex items-center gap-0.5">
                  <IndianRupee className="h-4 w-4" />
                  <span>{formatINR(booking.hostPayoutAmountPaise)}</span>
                </span>
              </div>

              <p className="text-[11px] text-gray-400 italic pt-1">
                Total customer charge: {formatINR(booking.totalAmountPaise)} (Razorpay checkout
                deferred for Stage 6).
              </p>
            </div>
          </div>

          {/* Stage 7 Host Inventory & Physical Handover Card */}
          {['confirmed', 'active', 'completed'].includes(booking.status) && (
            <div className="rounded-2xl border border-sky-200 bg-sky-50/50 p-6 shadow-2xs space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#003049] text-white">
                  <Package className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-gray-900">Inventory & Physical Handover</h3>
                  <p className="text-[11px] text-gray-500">
                    {booking.status === 'confirmed'
                      ? 'Inspect items upon arrival and perform check-in'
                      : booking.status === 'active'
                      ? 'Manage storage unit and initiate return check-out'
                      : 'View handover record and return evidence'}
                  </p>
                </div>
              </div>

              <Link
                to={`/host/bookings/${booking.id}/inventory`}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#003049] hover:bg-[#002235] text-white px-4 py-2.5 text-xs font-bold transition-colors shadow-2xs"
              >
                <Package className="h-4 w-4" />
                <span>
                  {booking.status === 'confirmed'
                    ? 'Inspect & Check-In Inventory'
                    : booking.status === 'active'
                    ? 'Storage Tracking & Return Check-Out'
                    : 'View Handover Evidence'}
                </span>
              </Link>
            </div>
          )}

          {/* Action Decision Block */}
          {isPending && !isExpired && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-6 shadow-2xs space-y-4">
              <div className="flex items-center gap-2 text-amber-900">
                <Clock className="h-4 w-4 text-amber-700" />
                <h3 className="text-xs font-bold uppercase tracking-wider">
                  Pending Host Action
                </h3>
              </div>
              <p className="text-xs text-amber-900/80">
                Review the requested dates and space allocation. Accepting commits capacity on your
                calendar.
              </p>
              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setShowRejectModal(true)}
                  className="w-full rounded-xl border border-rose-200 bg-white py-2.5 text-xs font-semibold text-[#C1121F] hover:bg-rose-50 transition-colors"
                >
                  Decline
                </button>
                <button
                  type="button"
                  onClick={() => setShowAcceptModal(true)}
                  className="w-full rounded-xl bg-emerald-700 py-2.5 text-xs font-semibold text-white hover:bg-emerald-800 transition-colors shadow-2xs"
                >
                  Accept Booking
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modal Dialogs */}
      <AcceptBookingModal
        isOpen={showAcceptModal}
        booking={booking}
        onClose={() => setShowAcceptModal(false)}
        onSuccess={() => handleActionSuccess('Booking request successfully accepted and confirmed.')}
      />

      <RejectBookingModal
        isOpen={showRejectModal}
        booking={booking}
        onClose={() => setShowRejectModal(false)}
        onSuccess={() => handleActionSuccess('Booking request has been declined.')}
      />
    </div>
  );
}
