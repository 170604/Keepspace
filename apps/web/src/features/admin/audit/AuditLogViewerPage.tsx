import React, { useEffect, useState } from 'react';
import { adminAuditService } from '../services';
import type { AdminAuditLogEntry } from '@keepspace/shared';
import {
  FileText,
  Search,
  RotateCw,
  Filter,
  ShieldAlert,
  Calendar,
  Lock,
  ChevronDown,
  ChevronUp,
  User,
  Clock,
} from 'lucide-react';

export function AuditLogViewerPage() {
  const [logs, setLogs] = useState<AdminAuditLogEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [actionFilter, setActionFilter] = useState<string>('all');
  const [resourceFilter, setResourceFilter] = useState<string>('all');
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);

  const loadLogs = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await adminAuditService.getAuditLogs({
        action: actionFilter,
        resourceType: resourceFilter,
        limit: 100,
        offset: 0,
      });

      if (res.error) {
        setError(res.error);
      } else {
        setLogs(res.logs);
        setTotal(res.total);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to fetch audit records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, [actionFilter, resourceFilter]);

  const toggleExpand = (id: string) => {
    setExpandedLogId(expandedLogId === id ? null : id);
  };

  const getActionBadgeColor = (action: string) => {
    if (action.includes('approved') || action.includes('verified')) {
      return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    }
    if (action.includes('rejected')) {
      return 'bg-rose-50 text-[#780000] border-rose-200';
    }
    if (action.includes('suspended')) {
      return 'bg-orange-50 text-orange-800 border-orange-200';
    }
    if (action.includes('category')) {
      return 'bg-sky-50 text-[#003049] border-sky-200';
    }
    return 'bg-gray-100 text-gray-800 border-gray-200';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-gray-900">
            Immutable Audit Trail
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Cryptographically enforced append-only administrative records. Every approval, rejection, and role modification is permanently archived.
          </p>
        </div>

        <button
          type="button"
          onClick={loadLogs}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-gray-700 shadow-2xs hover:bg-gray-50 transition-colors cursor-pointer"
        >
          <RotateCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-[#780000]' : 'text-gray-500'}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Security Immutability Notice */}
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-emerald-950 flex items-start gap-3">
        <Lock className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <p className="font-bold">PostgreSQL Append-Only Enforced</p>
          <p className="text-emerald-800 leading-relaxed text-[11px]">
            Database triggers (<code className="font-mono bg-emerald-100 px-1 rounded">trigger_audit_logs_immutable</code>) strictly block all UPDATE and DELETE mutations on this table. Entries cannot be altered or removed by administrators.
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="rounded-2xl border border-gray-200/80 bg-white p-4 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label className="font-semibold text-gray-600">Action Type:</label>
            <select
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              className="rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-800 focus:outline-hidden cursor-pointer"
            >
              <option value="all">All Actions</option>
              <option value="host_kyc_approved">Host KYC Approved</option>
              <option value="host_kyc_rejected">Host KYC Rejected</option>
              <option value="listing_approved">Listing Approved</option>
              <option value="listing_rejected">Listing Rejected</option>
              <option value="listing_suspended">Listing Suspended</option>
              <option value="category_created">Category Created</option>
              <option value="category_updated">Category Updated</option>
              <option value="user_role_granted">Role Granted</option>
              <option value="user_role_revoked">Role Revoked</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label className="font-semibold text-gray-600">Resource:</label>
            <select
              value={resourceFilter}
              onChange={(e) => setResourceFilter(e.target.value)}
              className="rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-800 focus:outline-hidden cursor-pointer"
            >
              <option value="all">All Resources</option>
              <option value="host_profile">Host Profiles</option>
              <option value="listing">Listings</option>
              <option value="storage_category">Storage Categories</option>
              <option value="user">Users</option>
              <option value="dispute">Disputes</option>
            </select>
          </div>
        </div>

        <div className="text-gray-500 font-mono text-[11px]">
          Total Logged Actions: <span className="font-bold text-gray-900">{total}</span>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-[#780000]">
          {error}
        </div>
      )}

      {/* Logs Table */}
      <div className="rounded-2xl border border-gray-200/80 bg-white shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-gray-500">
            <RotateCw className="h-6 w-6 animate-spin text-[#780000] mx-auto mb-2" />
            Loading audit records...
          </div>
        ) : logs.length === 0 ? (
          <div className="p-12 text-center text-xs text-gray-500 space-y-2">
            <FileText className="h-8 w-8 text-gray-300 mx-auto" />
            <p className="font-semibold text-gray-800">No audit records found</p>
            <p className="text-gray-400">Actions performed by administrators will appear here.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-gray-200/80 bg-gray-50/60 text-gray-500 uppercase tracking-wider text-[11px] font-bold">
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Administrator</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Target Resource</th>
                  <th className="py-3 px-4 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-sans">
                {logs.map((log) => {
                  const isExpanded = expandedLogId === log.id;
                  const hasMetadata = Object.keys(log.metadata || {}).length > 0;

                  return (
                    <React.Fragment key={log.id}>
                      <tr className="hover:bg-rose-50/20 transition-colors">
                        <td className="py-3 px-4 whitespace-nowrap text-gray-600 font-mono text-[11px]">
                          {new Date(log.createdAt).toLocaleString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                            second: '2-digit',
                          })}
                        </td>

                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-rose-50 text-[#780000] font-bold text-[10px]">
                              {log.actorName ? log.actorName.slice(0, 1).toUpperCase() : 'A'}
                            </div>
                            <div>
                              <p className="font-bold text-gray-900">{log.actorName}</p>
                              {log.actorEmail && (
                                <p className="text-[10px] text-gray-400 font-mono">{log.actorEmail}</p>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-mono font-bold ${getActionBadgeColor(
                              log.action
                            )}`}
                          >
                            {log.action}
                          </span>
                        </td>

                        <td className="py-3 px-4">
                          <div className="space-y-0.5">
                            <span className="font-semibold text-gray-800 capitalize">
                              {log.resourceType.replace('_', ' ')}
                            </span>
                            <p className="text-[10px] text-gray-400 font-mono truncate max-w-xs">
                              ID: {log.resourceId}
                            </p>
                          </div>
                        </td>

                        <td className="py-3 px-4 text-right">
                          {hasMetadata ? (
                            <button
                              type="button"
                              onClick={() => toggleExpand(log.id)}
                              className="inline-flex items-center gap-1 rounded-full border border-gray-200 px-2.5 py-1 text-[11px] font-semibold text-gray-600 hover:bg-gray-100 transition-colors cursor-pointer"
                            >
                              <span>{isExpanded ? 'Hide' : 'Inspect'}</span>
                              {isExpanded ? (
                                <ChevronUp className="h-3 w-3" />
                              ) : (
                                <ChevronDown className="h-3 w-3" />
                              )}
                            </button>
                          ) : (
                            <span className="text-gray-300 text-[11px] italic">None</span>
                          )}
                        </td>
                      </tr>

                      {/* Expandable JSON Metadata Row */}
                      {isExpanded && (
                        <tr className="bg-gray-50/80">
                          <td colSpan={5} className="py-3 px-6">
                            <div className="rounded-xl border border-gray-200 bg-white p-3 space-y-2">
                              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
                                Audit Event Context & Decision Metadata
                              </p>
                              <pre className="text-[11px] font-mono text-gray-800 bg-gray-50 p-2.5 rounded-lg overflow-x-auto">
                                {JSON.stringify(log.metadata, null, 2)}
                              </pre>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
