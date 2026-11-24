import React from 'react';
import type { BookingStatus } from '@keepspace/shared';
import {
  Clock,
  CheckCircle2,
  XCircle,
  Ban,
  PackageCheck,
  CreditCard,
  PlayCircle,
} from 'lucide-react';

interface HostBookingStatusBadgeProps {
  status: BookingStatus | string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function HostBookingStatusBadge({
  status,
  size = 'md',
  className = '',
}: HostBookingStatusBadgeProps) {
  const sizeClasses = {
    sm: 'px-2 py-0.5 text-[10px] gap-1',
    md: 'px-2.5 py-1 text-xs gap-1.5',
    lg: 'px-3.5 py-1.5 text-sm gap-2',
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
          className={`inline-flex items-center font-bold rounded-full bg-[#FDF0D5] text-[#780000] border border-amber-300 shadow-2xs ${sizeClasses} ${className}`}
        >
          <Clock className={`${iconSizes} text-[#780000] animate-pulse`} />
          <span>Pending Host Approval</span>
        </span>
      );

    case 'pending_payment':
      return (
        <span
          className={`inline-flex items-center font-bold rounded-full bg-sky-50 text-[#003049] border border-[#669BBC]/40 shadow-2xs ${sizeClasses} ${className}`}
        >
          <CreditCard className={`${iconSizes} text-[#003049]`} />
          <span>Payment Pending</span>
        </span>
      );

    case 'confirmed':
      return (
        <span
          className={`inline-flex items-center font-bold rounded-full bg-emerald-50 text-emerald-800 border border-emerald-300 shadow-2xs ${sizeClasses} ${className}`}
        >
          <CheckCircle2 className={`${iconSizes} text-emerald-600`} />
          <span>Confirmed Reservation</span>
        </span>
      );

    case 'active':
      return (
        <span
          className={`inline-flex items-center font-bold rounded-full bg-[#003049]/10 text-[#003049] border border-[#003049]/30 shadow-2xs ${sizeClasses} ${className}`}
        >
          <PlayCircle className={`${iconSizes} text-[#003049]`} />
          <span>Active Rental</span>
        </span>
      );

    case 'completed':
      return (
        <span
          className={`inline-flex items-center font-medium rounded-full bg-slate-100 text-slate-700 border border-slate-300 shadow-2xs ${sizeClasses} ${className}`}
        >
          <PackageCheck className={`${iconSizes} text-slate-500`} />
          <span>Completed</span>
        </span>
      );

    case 'cancelled':
      return (
        <span
          className={`inline-flex items-center font-medium rounded-full bg-gray-100 text-gray-700 border border-gray-300 shadow-2xs ${sizeClasses} ${className}`}
        >
          <Ban className={`${iconSizes} text-gray-500`} />
          <span>Cancelled by Renter</span>
        </span>
      );

    case 'rejected':
      return (
        <span
          className={`inline-flex items-center font-bold rounded-full bg-rose-50 text-[#C1121F] border border-[#C1121F]/30 shadow-2xs ${sizeClasses} ${className}`}
        >
          <XCircle className={`${iconSizes} text-[#C1121F]`} />
          <span>Rejected by Host</span>
        </span>
      );

    default:
      return (
        <span
          className={`inline-flex items-center font-medium rounded-full bg-gray-100 text-gray-700 border border-gray-200 ${sizeClasses} ${className}`}
        >
          <span className="capitalize">{status}</span>
        </span>
      );
  }
}
