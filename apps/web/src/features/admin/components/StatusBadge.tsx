import React from 'react';
import {
  CheckCircle2,
  Clock,
  XCircle,
  AlertTriangle,
  FileCheck,
  EyeOff,
  Archive,
  ShieldCheck,
  ShieldAlert,
} from 'lucide-react';

interface StatusBadgeProps {
  status: string;
  size?: 'sm' | 'md';
}

export function StatusBadge({ status, size = 'md' }: StatusBadgeProps) {
  const norm = status.toLowerCase();
  const isSm = size === 'sm';

  const badgeClass = isSm
    ? 'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold tracking-tight'
    : 'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold tracking-tight';

  const iconClass = isSm ? 'h-3 w-3' : 'h-3.5 w-3.5';

  switch (norm) {
    // Verified / Approved / Published / Active
    case 'verified':
    case 'approved':
    case 'published':
    case 'active':
    case 'resolved':
      return (
        <span className={`${badgeClass} bg-emerald-50 text-emerald-700 border border-emerald-200/80`}>
          <CheckCircle2 className={iconClass} />
          <span className="capitalize">{norm}</span>
        </span>
      );

    // Pending
    case 'pending':
    case 'pending_approval':
    case 'under_investigation':
    case 'open':
      return (
        <span className={`${badgeClass} bg-amber-50 text-amber-700 border border-amber-200/80`}>
          <Clock className={iconClass} />
          <span>{norm === 'pending_approval' ? 'Pending Approval' : norm === 'under_investigation' ? 'Investigating' : 'Pending'}</span>
        </span>
      );

    // Rejected
    case 'rejected':
      return (
        <span className={`${badgeClass} bg-rose-50 text-[#780000] border border-rose-200/80`}>
          <XCircle className={iconClass} />
          <span>Rejected</span>
        </span>
      );

    // Unlisted / Suspended
    case 'unlisted':
    case 'suspended':
      return (
        <span className={`${badgeClass} bg-orange-50 text-orange-700 border border-orange-200/80`}>
          <EyeOff className={iconClass} />
          <span>{norm === 'unlisted' ? 'Unlisted' : 'Suspended'}</span>
        </span>
      );

    // Draft / Unverified / Closed
    case 'draft':
    case 'unverified':
    case 'closed':
    case 'archived':
    default:
      return (
        <span className={`${badgeClass} bg-gray-100 text-gray-700 border border-gray-200`}>
          {norm === 'draft' ? (
            <Archive className={iconClass} />
          ) : norm === 'unverified' ? (
            <AlertTriangle className={iconClass} />
          ) : (
            <Clock className={iconClass} />
          )}
          <span className="capitalize">{norm}</span>
        </span>
      );
  }
}
