import React from 'react';
import type { BookingStatus } from '@keepspace/shared';
import { Clock, CheckCircle2, AlertCircle, XCircle, ShieldCheck, Box } from 'lucide-react';

interface BookingStatusBadgeProps {
  status: BookingStatus;
  size?: 'sm' | 'md' | 'lg';
}

export function BookingStatusBadge({ status, size = 'md' }: BookingStatusBadgeProps) {
  const sizeClasses = {
    sm: 'text-[10px] px-2 py-0.5 gap-1',
    md: 'text-xs px-2.5 py-1 gap-1.5',
    lg: 'text-sm px-3.5 py-1.5 gap-2 font-semibold',
  }[size];

  const iconSizes = {
    sm: 'h-3 w-3',
    md: 'h-3.5 w-3.5',
    lg: 'h-4 w-4',
  }[size];

  switch (status) {
    case 'pending_host':
      return (
        <span
          className={`inline-flex items-center rounded-full font-medium border bg-amber-50 text-amber-800 border-amber-200/80 ${sizeClasses}`}
        >
          <Clock className={iconSizes} />
          <span>Pending Host Review</span>
        </span>
      );

    case 'pending_payment':
      return (
        <span
          className={`inline-flex items-center rounded-full font-medium border bg-orange-50 text-orange-800 border-orange-200/80 ${sizeClasses}`}
        >
          <Clock className={iconSizes} />
          <span>Payment Pending</span>
        </span>
      );

    case 'confirmed':
      return (
        <span
          className={`inline-flex items-center rounded-full font-medium border bg-emerald-50 text-emerald-800 border-emerald-200/80 ${sizeClasses}`}
        >
          <CheckCircle2 className={iconSizes} />
          <span>Confirmed</span>
        </span>
      );

    case 'active':
      return (
        <span
          className={`inline-flex items-center rounded-full font-medium border bg-[#003049]/10 text-[#003049] border-[#003049]/20 ${sizeClasses}`}
        >
          <Box className={iconSizes} />
          <span>Active Rental</span>
        </span>
      );

    case 'completed':
      return (
        <span
          className={`inline-flex items-center rounded-full font-medium border bg-slate-100 text-slate-700 border-slate-200 ${sizeClasses}`}
        >
          <ShieldCheck className={iconSizes} />
          <span>Completed</span>
        </span>
      );

    case 'cancelled':
      return (
        <span
          className={`inline-flex items-center rounded-full font-medium border bg-rose-50 text-[#C1121F] border-rose-200/80 ${sizeClasses}`}
        >
          <XCircle className={iconSizes} />
          <span>Cancelled</span>
        </span>
      );

    case 'rejected':
      return (
        <span
          className={`inline-flex items-center rounded-full font-medium border bg-gray-100 text-gray-700 border-gray-200 ${sizeClasses}`}
        >
          <AlertCircle className={iconSizes} />
          <span>Declined by Host</span>
        </span>
      );

    default:
      return (
        <span
          className={`inline-flex items-center rounded-full font-medium border bg-gray-100 text-gray-700 border-gray-200 ${sizeClasses}`}
        >
          <span>{status}</span>
        </span>
      );
  }
}
