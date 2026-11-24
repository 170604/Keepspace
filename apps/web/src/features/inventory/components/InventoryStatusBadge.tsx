import React from 'react';
import type { InventoryManifestStatus, InspectionStatus } from '@keepspace/shared';
import {
  FileEdit,
  Send,
  Eye,
  CheckCircle,
  PackageCheck,
  AlertTriangle,
  Clock,
  XCircle,
} from 'lucide-react';

interface InventoryStatusBadgeProps {
  status: InventoryManifestStatus | InspectionStatus | string;
  type?: 'manifest' | 'item';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function InventoryStatusBadge({
  status,
  type = 'manifest',
  size = 'md',
  className = '',
}: InventoryStatusBadgeProps) {
  const sizeClasses = {
    sm: 'px-2 py-0.5 text-[10px] gap-1',
    md: 'px-2.5 py-1 text-xs gap-1.5',
    lg: 'px-3 py-1.5 text-sm gap-2',
  }[size];

  const iconSizes = {
    sm: 'h-3 w-3',
    md: 'h-3.5 w-3.5',
    lg: 'h-4 w-4',
  }[size];

  if (type === 'manifest') {
    switch (status) {
      case 'draft':
        return (
          <span
            className={`inline-flex items-center font-medium rounded-full bg-slate-100 text-slate-700 border border-slate-300 shadow-2xs ${sizeClasses} ${className}`}
          >
            <FileEdit className={`${iconSizes} text-slate-500`} />
            <span>Draft Manifest</span>
          </span>
        );

      case 'submitted':
        return (
          <span
            className={`inline-flex items-center font-medium rounded-full bg-sky-50 text-[#003049] border border-[#669BBC]/40 shadow-2xs ${sizeClasses} ${className}`}
          >
            <Send className={`${iconSizes} text-[#003049]`} />
            <span>Submitted (Awaiting Host)</span>
          </span>
        );

      case 'under_inspection':
        return (
          <span
            className={`inline-flex items-center font-medium rounded-full bg-amber-50 text-amber-800 border border-amber-300 shadow-2xs ${sizeClasses} ${className}`}
          >
            <Eye className={`${iconSizes} text-amber-600 animate-pulse`} />
            <span>Under Host Inspection</span>
          </span>
        );

      case 'inspection_completed':
        return (
          <span
            className={`inline-flex items-center font-medium rounded-full bg-blue-50 text-blue-800 border border-blue-300 shadow-2xs ${sizeClasses} ${className}`}
          >
            <CheckCircle className={`${iconSizes} text-blue-600`} />
            <span>Inspection Completed</span>
          </span>
        );

      case 'accepted_for_storage':
        return (
          <span
            className={`inline-flex items-center font-semibold rounded-full bg-emerald-50 text-emerald-800 border border-emerald-300 shadow-2xs ${sizeClasses} ${className}`}
          >
            <PackageCheck className={`${iconSizes} text-emerald-600`} />
            <span>Accepted for Storage</span>
          </span>
        );

      case 'disputed':
        return (
          <span
            className={`inline-flex items-center font-semibold rounded-full bg-red-50 text-[#780000] border border-red-300 shadow-2xs ${sizeClasses} ${className}`}
          >
            <AlertTriangle className={`${iconSizes} text-[#C1121F]`} />
            <span>Disputed Inventory</span>
          </span>
        );

      default:
        return (
          <span
            className={`inline-flex items-center font-medium rounded-full bg-gray-100 text-gray-700 border border-gray-300 shadow-2xs ${sizeClasses} ${className}`}
          >
            <span>{status}</span>
          </span>
        );
    }
  }

  // Item inspection status
  switch (status) {
    case 'pending':
      return (
        <span
          className={`inline-flex items-center font-medium rounded-full bg-gray-100 text-gray-700 border border-gray-300 ${sizeClasses} ${className}`}
        >
          <Clock className={`${iconSizes} text-gray-500`} />
          <span>Pending Inspection</span>
        </span>
      );

    case 'accepted':
      return (
        <span
          className={`inline-flex items-center font-medium rounded-full bg-emerald-50 text-emerald-800 border border-emerald-300 ${sizeClasses} ${className}`}
        >
          <CheckCircle className={`${iconSizes} text-emerald-600`} />
          <span>Accepted</span>
        </span>
      );

    case 'disputed':
      return (
        <span
          className={`inline-flex items-center font-medium rounded-full bg-amber-50 text-amber-800 border border-amber-300 ${sizeClasses} ${className}`}
        >
          <AlertTriangle className={`${iconSizes} text-amber-600`} />
          <span>Discrepancy</span>
        </span>
      );

    case 'rejected':
      return (
        <span
          className={`inline-flex items-center font-medium rounded-full bg-red-50 text-[#780000] border border-red-300 ${sizeClasses} ${className}`}
        >
          <XCircle className={`${iconSizes} text-[#C1121F]`} />
          <span>Rejected</span>
        </span>
      );

    default:
      return (
        <span
          className={`inline-flex items-center font-medium rounded-full bg-gray-100 text-gray-700 border border-gray-300 ${sizeClasses} ${className}`}
        >
          <span>{status}</span>
        </span>
      );
  }
}
