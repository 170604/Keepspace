import React from 'react';
import { Link } from 'react-router-dom';
import type { HostBookingItem } from '@keepspace/shared';
import { HostBookingStatusBadge } from './HostBookingStatusBadge';
import { formatINR } from '@keepspace/shared';
import {
  Calendar,
  Layers,
  IndianRupee,
  User,
  ArrowRight,
  Clock,
  MessageSquare,
  Package,
  CheckCircle2,
  XCircle,
} from 'lucide-react';

interface HostBookingCardProps {
  booking: HostBookingItem;
  onAccept?: (booking: HostBookingItem) => void;
  onReject?: (booking: HostBookingItem) => void;
}

export function HostBookingCard({
  booking,
  onAccept,
  onReject,
}: HostBookingCardProps) {
  const start = new Date(booking.startDate);
  const end = new Date(booking.endDate);
  const days = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1);

  const isPending = booking.status === 'pending_host';
  const isExpired = booking.expiresAt && new Date(booking.expiresAt).getTime() < Date.now();

  return (
    <div className="group rounded-2xl border border-gray-200 bg-white p-5 shadow-2xs hover:shadow-md transition-all space-y-4">
      {/* Top Bar: Reference, Date, Status */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3">
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-xs font-bold text-gray-900 bg-gray-50 border border-gray-200 px-2 py-0.5 rounded-md">
            {booking.bookingReference}
          </span>
          <span className="text-[11px] text-gray-400">
            Received {new Date(booking.createdAt).toLocaleDateString()}
          </span>
        </div>
        <HostBookingStatusBadge status={booking.status} size="sm" />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
        {/* Listing Info (4 cols) */}
        <div className="md:col-span-4 flex items-center gap-3">
          <div className="h-14 w-14 shrink-0 rounded-xl bg-gray-100 border border-gray-200 overflow-hidden relative">
            {booking.listingCoverUrl ? (
              <img
                src={booking.listingCoverUrl}
                alt={booking.listingTitle}
                className="h-full w-full object-cover group-hover:scale-105 transition-transform"
              />
            ) : (
              <div className="h-full w-full flex items-center justify-center text-gray-400">
                <Package className="h-6 w-6" />
              </div>
            )}
          </div>
          <div className="min-w-0 space-y-0.5">
            <h4 className="font-bold text-xs text-gray-900 truncate" title={booking.listingTitle}>
              {booking.listingTitle}
            </h4>
            <p className="text-[11px] text-gray-500 capitalize">{booking.storageType} Storage</p>
            <p className="text-[11px] text-gray-600 flex items-center gap-1 font-medium">
              <User className="h-3 w-3 text-gray-400" />
              <span className="truncate">{booking.renterName}</span>
            </p>
          </div>
        </div>

        {/* Schedule & Capacity (5 cols) */}
        <div className="md:col-span-5 grid grid-cols-2 gap-3 text-xs border-y md:border-y-0 md:border-x border-gray-100 py-3 md:py-0 md:px-4">
          <div className="space-y-0.5">
            <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">
              Rental Schedule
            </span>
            <p className="font-semibold text-gray-800 flex items-center gap-1 text-[11px]">
              <Calendar className="h-3 w-3 text-gray-400" />
              <span>{booking.startDate}</span>
            </p>
            <p className="text-[11px] text-gray-500">
              to {booking.endDate} ({days} days)
            </p>
          </div>

          <div className="space-y-0.5">
            <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">
              Capacity Requested
            </span>
            <p className="font-semibold text-gray-800 flex items-center gap-1 text-[11px]">
              <Layers className="h-3 w-3 text-gray-400" />
              <span>{booking.volumeCuft} cu. ft.</span>
            </p>
            <p className="text-[11px] text-gray-500">{booking.areaSqft} sq. ft. floor</p>
          </div>
        </div>

        {/* Payout & Quick Action (3 cols) */}
        <div className="md:col-span-3 flex flex-col items-start md:items-end justify-center space-y-1">
          <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">
            Host Payout
          </span>
          <div className="flex items-center gap-0.5 font-bold font-mono text-base text-[#003049]">
            <IndianRupee className="h-4 w-4" />
            <span>{formatINR(booking.hostPayoutAmountPaise)}</span>
          </div>
          <span className="text-[10px] text-gray-400">Total rent minus platform fee</span>
        </div>
      </div>

      {/* Customer Notes banner if present */}
      {booking.customerNotes && (
        <div className="rounded-xl border border-rose-100/80 bg-rose-50/40 p-2.5 text-xs text-gray-700 flex items-start gap-2">
          <MessageSquare className="h-3.5 w-3.5 text-[#780000] shrink-0 mt-0.5" />
          <div className="min-w-0">
            <span className="font-semibold text-[#780000] text-[11px] mr-1">Customer Note:</span>
            <span className="italic text-gray-600 text-[11px] line-clamp-1">{booking.customerNotes}</span>
          </div>
        </div>
      )}

      {/* Rejection / Cancellation note if applicable */}
      {booking.rejectionReason && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-800 flex items-start gap-2">
          <XCircle className="h-3.5 w-3.5 text-rose-600 shrink-0 mt-0.5" />
          <div className="min-w-0">
            <span className="font-semibold mr-1">Rejection Reason:</span>
            <span className="text-[11px]">{booking.rejectionReason}</span>
          </div>
        </div>
      )}

      {/* Action Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-gray-100">
        <div>
          {isPending && booking.expiresAt && !isExpired && (
            <span className="text-[11px] text-amber-700 font-medium flex items-center gap-1">
              <Clock className="h-3 w-3" />
              <span>Expires {new Date(booking.expiresAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            </span>
          )}
          {isPending && isExpired && (
            <span className="text-[11px] text-rose-600 font-medium flex items-center gap-1">
              <Clock className="h-3 w-3" />
              <span>Request Expired</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 ml-auto">
          {isPending && !isExpired && (
            <>
              {onReject && (
                <button
                  type="button"
                  onClick={() => onReject(booking)}
                  className="rounded-xl border border-gray-200 px-3 py-1.5 text-xs font-semibold text-[#C1121F] hover:bg-rose-50 hover:border-rose-200 transition-colors"
                >
                  Decline
                </button>
              )}
              {onAccept && (
                <button
                  type="button"
                  onClick={() => onAccept(booking)}
                  className="inline-flex items-center gap-1 rounded-xl bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 transition-colors shadow-2xs"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Accept</span>
                </button>
              )}
            </>
          )}

          <Link
            to={`/host/bookings/${booking.id}`}
            className="inline-flex items-center gap-1 rounded-xl bg-[#780000] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#600000] transition-colors shadow-2xs"
          >
            <span>View Details</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
