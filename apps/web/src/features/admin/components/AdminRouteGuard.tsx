import React from 'react';
import { Navigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import { ShieldAlert, Loader2, ArrowLeft, Lock } from 'lucide-react';

interface AdminRouteGuardProps {
  children: React.ReactNode;
}

export function AdminRouteGuard({ children }: AdminRouteGuardProps) {
  const { isAuthenticated, isLoading, isAdmin, roles } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center space-y-4">
        <Loader2 className="h-9 w-9 animate-spin text-[#780000]" />
        <p className="text-sm font-semibold text-gray-600">Verifying administrator credentials...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!isAdmin) {
    return (
      <div className="flex min-h-[75vh] flex-col items-center justify-center px-4 py-16 text-center">
        <div className="mx-auto max-w-md space-y-6 rounded-2xl border border-rose-200 bg-white p-8 shadow-xl shadow-rose-950/5">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-[#780000] ring-8 ring-rose-50/50">
            <ShieldAlert className="h-9 w-9" />
          </div>

          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-3 py-0.5 text-xs font-bold text-[#780000] uppercase tracking-wide">
              <Lock className="h-3 w-3" />
              <span>Privileged Area</span>
            </div>
            <h2 className="text-2xl font-black tracking-tight text-gray-900">Access Restricted</h2>
            <p className="text-sm text-gray-600 leading-relaxed">
              The KeepSpace Operations & Moderation Suite requires verified <span className="font-bold text-gray-900">admin</span> authorization granted directly in PostgreSQL.
            </p>
            <p className="text-xs text-gray-500 pt-2 font-mono">
              Your verified roles: {roles.length > 0 ? roles.join(', ') : 'customer'}
            </p>
          </div>

          <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              to="/dashboard"
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-[#780000] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#600000] transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Return to Dashboard</span>
            </Link>
            <Link
              to="/"
              className="inline-flex w-full sm:w-auto items-center justify-center rounded-full border border-gray-300 bg-white px-5 py-2.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Marketplace Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
