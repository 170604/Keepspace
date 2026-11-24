import React from 'react';
import type { HandoverEventItem } from '@keepspace/shared';
import {
  FileEdit,
  Send,
  Eye,
  CheckCircle,
  AlertTriangle,
  PackageCheck,
  LogOut,
  ShieldCheck,
  ShieldAlert,
  Clock,
} from 'lucide-react';

interface HandoverTimelineProps {
  events: HandoverEventItem[];
  className?: string;
}

export function HandoverTimeline({ events, className = '' }: HandoverTimelineProps) {
  if (!events || events.length === 0) {
    return (
      <div className={`rounded-2xl border border-gray-200 bg-white p-6 text-center text-gray-500 ${className}`}>
        <Clock className="h-8 w-8 mx-auto text-gray-300 mb-2" />
        <p className="text-sm font-semibold">No handover events recorded yet</p>
        <p className="text-xs text-gray-400 mt-0.5">
          Audit history will appear here once inventory is submitted and inspected.
        </p>
      </div>
    );
  }

  const getEventBadge = (type: string) => {
    switch (type) {
      case 'inventory_created':
        return {
          icon: <FileEdit className="h-4 w-4 text-slate-600" />,
          title: 'Inventory Manifest Initialized',
          bgColor: 'bg-slate-100',
        };
      case 'inventory_submitted':
        return {
          icon: <Send className="h-4 w-4 text-[#003049]" />,
          title: 'Manifest Submitted by Customer',
          bgColor: 'bg-sky-100',
        };
      case 'inspection_started':
        return {
          icon: <Eye className="h-4 w-4 text-amber-600" />,
          title: 'Host Physical Inspection Started',
          bgColor: 'bg-amber-100',
        };
      case 'inspection_completed':
        return {
          icon: <CheckCircle className="h-4 w-4 text-blue-600" />,
          title: 'Host Inspection Completed',
          bgColor: 'bg-blue-100',
        };
      case 'discrepancy_reported':
        return {
          icon: <AlertTriangle className="h-4 w-4 text-amber-700" />,
          title: 'Discrepancy Reported',
          bgColor: 'bg-amber-100',
        };
      case 'storage_check_in':
        return {
          icon: <PackageCheck className="h-4 w-4 text-emerald-700" />,
          title: 'Physical Storage Check-In',
          bgColor: 'bg-emerald-100',
        };
      case 'return_initiated':
        return {
          icon: <LogOut className="h-4 w-4 text-[#003049]" />,
          title: 'Return Handover Initiated',
          bgColor: 'bg-sky-100',
        };
      case 'customer_acknowledged':
        return {
          icon: <ShieldCheck className="h-4 w-4 text-emerald-700" />,
          title: 'Customer Receipt Acknowledged',
          bgColor: 'bg-emerald-100',
        };
      case 'dispute_raised':
        return {
          icon: <ShieldAlert className="h-4 w-4 text-[#780000]" />,
          title: 'Dispute Raised by Customer',
          bgColor: 'bg-red-100',
        };
      default:
        return {
          icon: <Clock className="h-4 w-4 text-gray-500" />,
          title: type.replace(/_/g, ' '),
          bgColor: 'bg-gray-100',
        };
    }
  };

  return (
    <div className={`rounded-2xl border border-gray-200 bg-white p-6 shadow-2xs ${className}`}>
      <h4 className="font-bold text-gray-900 text-sm mb-4 flex items-center gap-2">
        <Clock className="h-4 w-4 text-[#003049]" />
        Immutable Handover Audit Trail
      </h4>

      <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-gray-200">
        {events.map((evt) => {
          const badge = getEventBadge(evt.eventType);
          const dateStr = new Date(evt.createdAt).toLocaleString('en-IN', {
            dateStyle: 'medium',
            timeStyle: 'short',
          });

          return (
            <div key={evt.id} className="relative group">
              {/* Dot */}
              <div
                className={`absolute -left-6 mt-0.5 flex h-5 w-5 items-center justify-center rounded-full ${badge.bgColor} border-2 border-white shadow-2xs`}
              >
                {badge.icon}
              </div>

              {/* Event Content */}
              <div className="text-xs">
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <span className="font-bold text-gray-900 capitalize">{badge.title}</span>
                  <span className="text-[11px] text-gray-400 font-medium">{dateStr}</span>
                </div>

                {evt.notes && <p className="mt-1 text-gray-600">{evt.notes}</p>}

                {/* Metadata Pills */}
                {evt.metadata && Object.keys(evt.metadata).length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {Object.entries(evt.metadata).map(([k, v]) => {
                      if (typeof v === 'object' || v === null || v === undefined) return null;
                      return (
                        <span
                          key={k}
                          className="rounded-md bg-gray-50 px-2 py-0.5 text-[10px] font-medium text-gray-600 border border-gray-200"
                        >
                          <span className="text-gray-400">{k}:</span> {String(v)}
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
