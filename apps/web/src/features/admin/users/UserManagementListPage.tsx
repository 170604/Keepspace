import React, { useEffect, useState } from 'react';
import { adminUserService } from '../services';
import type { AdminUserItem, AdminUserDetail } from '../types';
import type { UserRoleType } from '@keepspace/shared';
import { StatusBadge } from '../components/StatusBadge';
import { ConfirmModal } from '../components/ConfirmModal';
import { useAuth } from '../../../context/AuthContext';
import {
  Users,
  Search,
  RotateCw,
  ShieldCheck,
  ShieldAlert,
  Building2,
  User,
  Filter,
  CheckCircle2,
  XCircle,
  Eye,
  X,
  Mail,
  Phone,
  Calendar,
  Lock,
} from 'lucide-react';

export function UserManagementListPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');

  // Detail Modal
  const [selectedUser, setSelectedUser] = useState<AdminUserDetail | null>(null);
  const [loadingUserDetail, setLoadingUserDetail] = useState(false);

  // Role Action Modal
  const [roleModalData, setRoleModalData] = useState<{
    userId: string;
    userName: string;
    role: UserRoleType;
    action: 'grant' | 'revoke';
  } | null>(null);
  const [isSubmittingRole, setIsSubmittingRole] = useState(false);

  const loadUsers = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await adminUserService.getUsers({
        search: searchQuery,
        role: roleFilter,
        limit: 50,
      });

      if (res.error) {
        setError(res.error);
      } else {
        setUsers(res.users);
        setTotal(res.total);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load users.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, [roleFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadUsers();
  };

  const handleViewUser = async (userId: string) => {
    try {
      setLoadingUserDetail(true);
      const res = await adminUserService.getUserDetail(userId);
      if (res.error) {
        alert(res.error);
      } else {
        setSelectedUser(res.user);
      }
    } catch (err: any) {
      alert(err.message || 'Failed to fetch user details.');
    } finally {
      setLoadingUserDetail(false);
    }
  };

  const handleConfirmRoleChange = async () => {
    if (!roleModalData) return;
    try {
      setIsSubmittingRole(true);
      const res = await adminUserService.updateUserRole(
        roleModalData.userId,
        roleModalData.role,
        roleModalData.action
      );

      if (!res.success) {
        alert(res.error || 'Failed to update role.');
        return;
      }

      setRoleModalData(null);
      if (selectedUser && selectedUser.id === roleModalData.userId) {
        await handleViewUser(roleModalData.userId);
      }
      await loadUsers();
    } catch (err: any) {
      alert(err.message || 'Role change failed.');
    } finally {
      setIsSubmittingRole(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-gray-900">
            User & Access Management
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Database-backed identity profiles, verified role permissions, host profiles, and administrative privilege management.
          </p>
        </div>

        <button
          type="button"
          onClick={loadUsers}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-gray-700 shadow-2xs hover:bg-gray-50 transition-colors cursor-pointer"
        >
          <RotateCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-[#780000]' : 'text-gray-500'}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="rounded-2xl border border-gray-200/80 bg-white p-4 shadow-xs space-y-4">
        {/* Role Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-gray-100 pb-3">
          {[
            { id: 'all', label: 'All Users' },
            { id: 'customer', label: 'Customers' },
            { id: 'host_individual', label: 'Individual Hosts' },
            { id: 'host_business', label: 'Business Hosts' },
            { id: 'admin', label: 'Administrators' },
          ].map((tab) => {
            const isSelected = roleFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setRoleFilter(tab.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-[#780000] text-white shadow-xs font-bold'
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Search Input */}
        <form onSubmit={handleSearchSubmit} className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search by full name, email, or phone number..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-gray-200 bg-gray-50/50 py-2 pl-9 pr-4 text-xs font-medium text-gray-900 placeholder-gray-400 focus:border-[#780000] focus:bg-white focus:outline-hidden"
          />
        </form>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-[#780000]">
          {error}
        </div>
      )}

      {/* User Accounts Table */}
      <div className="rounded-2xl border border-gray-200/80 bg-white shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-gray-500">
            <RotateCw className="h-6 w-6 animate-spin text-[#780000] mx-auto mb-2" />
            Loading registered users...
          </div>
        ) : users.length === 0 ? (
          <div className="p-12 text-center text-xs text-gray-500 space-y-2">
            <Users className="h-8 w-8 text-gray-300 mx-auto" />
            <p className="font-semibold text-gray-800">No user profiles found</p>
            <p className="text-gray-400">Try adjusting your search query or role filter.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-gray-200/80 bg-gray-50/60 text-gray-500 uppercase tracking-wider text-[11px] font-bold">
                  <th className="py-3 px-4">Member</th>
                  <th className="py-3 px-4">Assigned Roles</th>
                  <th className="py-3 px-4">Host Profile</th>
                  <th className="py-3 px-4">Spaces Listed</th>
                  <th className="py-3 px-4">Joined</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {users.map((u) => {
                  const isCurrent = currentUser?.id === u.id;
                  const isUserAdmin = u.roles.includes('admin');

                  return (
                    <tr key={u.id} className="hover:bg-rose-50/30 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-100 text-[#780000] font-bold text-xs">
                            {u.fullName.slice(0, 1).toUpperCase()}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <p className="font-bold text-gray-900">{u.fullName}</p>
                              {isCurrent && (
                                <span className="rounded bg-gray-100 px-1 py-0.2 text-[9px] font-semibold text-gray-600">
                                  You
                                </span>
                              )}
                              {u.isVerified && (
                                <span title="Verified Member">
                                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-gray-500">{u.email}</p>
                            {u.phone && <p className="text-[10px] text-gray-400">{u.phone}</p>}
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="flex flex-wrap gap-1">
                          {u.roles.map((r) => (
                            <span
                              key={r}
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-tight ${
                                r === 'admin'
                                  ? 'bg-rose-100 text-[#780000] border border-rose-200'
                                  : r.includes('host')
                                  ? 'bg-blue-50 text-blue-800 border border-blue-200'
                                  : 'bg-gray-100 text-gray-700'
                              }`}
                            >
                              {r.replace('_', ' ')}
                            </span>
                          ))}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        {u.isHost ? (
                          <div className="space-y-0.5">
                            <span className="font-semibold text-gray-800 capitalize flex items-center gap-1 text-[11px]">
                              {u.hostType === 'commercial' ? (
                                <Building2 className="h-3 w-3 text-blue-600" />
                              ) : (
                                <User className="h-3 w-3 text-amber-600" />
                              )}
                              <span>{u.hostType} Host</span>
                            </span>
                            <StatusBadge status={u.hostKycStatus || 'unverified'} size="sm" />
                          </div>
                        ) : (
                          <span className="text-gray-400 text-[11px]">Non-host</span>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <span className="font-bold text-gray-800">{u.listingCount}</span>
                      </td>

                      <td className="py-3 px-4 text-gray-500 text-[11px]">
                        {new Date(u.createdAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleViewUser(u.id)}
                          className="inline-flex items-center gap-1 rounded-full border border-gray-300 bg-white hover:border-[#780000] hover:text-[#780000] px-3 py-1 text-xs font-semibold text-gray-800 transition-colors shadow-2xs cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Inspect</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* User Detail Inspect Drawer / Modal */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl border border-gray-100 space-y-5">
            <button
              type="button"
              onClick={() => setSelectedUser(null)}
              className="absolute top-4 right-4 rounded-full p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Profile Overview */}
            <div className="flex items-start gap-4 border-b border-gray-100 pb-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-[#780000] font-black text-lg">
                {selectedUser.fullName.slice(0, 1).toUpperCase()}
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-black text-gray-900">{selectedUser.fullName}</h3>
                  {selectedUser.isVerified && (
                    <span className="rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.2 text-[10px] font-bold">
                      Verified Identity
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-500 font-mono">User ID: {selectedUser.id}</p>
                <p className="text-xs text-gray-600">{selectedUser.email}</p>
                {selectedUser.phone && <p className="text-xs text-gray-500">{selectedUser.phone}</p>}
              </div>
            </div>

            {/* Roles & RBAC Privilege Management */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-700">
                  Role-Based Privileges (PostgreSQL)
                </h4>
                <span className="text-[10px] text-gray-400">Strict Server-Enforced</span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {(['customer', 'host_individual', 'host_business', 'admin'] as UserRoleType[]).map(
                  (role) => {
                    const hasRole = selectedUser.roles.includes(role);
                    const isSelfAdmin = role === 'admin' && currentUser?.id === selectedUser.id;

                    return (
                      <div
                        key={role}
                        className={`rounded-xl border p-3 flex items-center justify-between text-xs ${
                          hasRole
                            ? 'border-emerald-200 bg-emerald-50/40 text-emerald-900'
                            : 'border-gray-200 bg-gray-50/50 text-gray-500'
                        }`}
                      >
                        <div className="font-semibold capitalize">{role.replace('_', ' ')}</div>

                        {role !== 'customer' && (
                          <button
                            type="button"
                            disabled={isSelfAdmin}
                            onClick={() =>
                              setRoleModalData({
                                userId: selectedUser.id,
                                userName: selectedUser.fullName,
                                role,
                                action: hasRole ? 'revoke' : 'grant',
                              })
                            }
                            className={`rounded-full px-2.5 py-1 text-[10px] font-bold transition-colors cursor-pointer ${
                              hasRole
                                ? 'bg-rose-100 text-[#780000] hover:bg-rose-200 disabled:opacity-40'
                                : 'bg-emerald-600 text-white hover:bg-emerald-700'
                            }`}
                          >
                            {hasRole ? 'Revoke' : 'Grant'}
                          </button>
                        )}
                      </div>
                    );
                  }
                )}
              </div>
            </div>

            {/* Host Profile Info */}
            {selectedUser.hostProfile && (
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-gray-900">Host Profile</span>
                  <StatusBadge status={selectedUser.hostProfile.kycStatus} size="sm" />
                </div>
                <p className="text-gray-600">
                  Type: <span className="capitalize font-semibold">{selectedUser.hostProfile.hostType}</span> • Rating: ★ {selectedUser.hostProfile.ratingAverage} ({selectedUser.hostProfile.totalReviews} reviews)
                </p>
              </div>
            )}

            {/* User Listings */}
            <div className="space-y-2 pt-2 border-t border-gray-100">
              <h4 className="text-xs font-bold uppercase tracking-wider text-gray-700">
                Created Spaces ({selectedUser.listings.length})
              </h4>
              {selectedUser.listings.length === 0 ? (
                <p className="text-xs text-gray-400">No listings created by this user.</p>
              ) : (
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {selectedUser.listings.map((l) => (
                    <div
                      key={l.id}
                      className="rounded-lg border border-gray-200 p-2 flex items-center justify-between text-xs"
                    >
                      <span className="font-semibold text-gray-800 line-clamp-1">{l.title}</span>
                      <StatusBadge status={l.status} size="sm" />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Role Confirmation Modal */}
      {roleModalData && (
        <ConfirmModal
          isOpen={true}
          onClose={() => setRoleModalData(null)}
          onConfirm={handleConfirmRoleChange}
          title={`${roleModalData.action === 'grant' ? 'Grant' : 'Revoke'} Role: ${roleModalData.role.replace('_', ' ')}?`}
          description={`Are you sure you want to ${roleModalData.action} the "${roleModalData.role}" role for ${roleModalData.userName}? This operational change will be logged in the immutable administrative audit ledger.`}
          confirmLabel={roleModalData.action === 'grant' ? 'Grant Role' : 'Revoke Role'}
          variant={roleModalData.action === 'grant' ? 'success' : 'danger'}
          isSubmitting={isSubmittingRole}
        />
      )}
    </div>
  );
}
