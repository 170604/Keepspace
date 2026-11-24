import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Box, Search, ShieldCheck, User, Calendar, ArrowRight } from 'lucide-react';

export function DashboardPage() {
  const { profile, roles, isHost } = useAuth();

  return (
    <div className="container mx-auto max-w-5xl px-4 py-10 space-y-8">
      {/* Welcome Banner */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Hello, {profile?.full_name || 'Member'} 👋
            </h1>
            <p className="text-sm text-muted-foreground">
              {isHost
                ? 'Manage your storage reservations, host workspaces, and account profile.'
                : 'Manage your storage reservations, explore spaces, and account profile.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {roles.map((role) => (
              <span
                key={role}
                className="inline-flex items-center gap-1 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>{role.replace('_', ' ').toUpperCase()}</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Main Action Hub */}
      <div className={`grid grid-cols-1 md:grid-cols-2 ${isHost ? 'lg:grid-cols-4' : 'lg:grid-cols-3'} gap-6`}>
        {/* Customer Reservations */}
        <div className="rounded-xl border border-rose-100 bg-card p-6 shadow-xs flex flex-col justify-between space-y-4 hover:shadow-md transition-shadow">
          <div className="space-y-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-rose-50 text-[#780000]">
              <Calendar className="h-5 w-5" />
            </div>
            <h3 className="font-bold text-lg text-foreground">My Bookings</h3>
            <p className="text-sm text-muted-foreground">
              View your pending storage requests, approved reservations, and space access details.
            </p>
          </div>
          <Link
            to="/bookings"
            className="inline-flex items-center gap-2 font-semibold text-sm text-[#780000] hover:underline pt-2"
          >
            <span>View All Reservations</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Customer Actions */}
        <div className="rounded-xl border border-border bg-card p-6 shadow-sm flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Search className="h-5 w-5" />
            </div>
            <h3 className="font-bold text-lg text-foreground">Find Storage</h3>
            <p className="text-sm text-muted-foreground">
              Explore verified hyperlocal storage spaces across India with transparent daily and monthly rates.
            </p>
          </div>
          <Link
            to="/browse"
            className="inline-flex items-center gap-2 font-medium text-sm text-primary hover:underline pt-2"
          >
            <span>Search Marketplace</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Profile Management */}
        <div className="rounded-xl border border-border bg-card p-6 shadow-sm flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <User className="h-5 w-5" />
            </div>
            <h3 className="font-bold text-lg text-foreground">Profile & Security</h3>
            <p className="text-sm text-muted-foreground">
              Update your personal details, phone verification, and review your database-backed roles.
            </p>
          </div>
          <Link
            to="/profile"
            className="inline-flex items-center gap-2 font-medium text-sm text-primary hover:underline pt-2"
          >
            <span>Account Settings</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Host Workspace (Hosts Only - Customers convert exclusively via Profile page) */}
        {isHost && (
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Box className="h-5 w-5" />
              </div>
              <h3 className="font-bold text-lg text-foreground">Host Workspace</h3>
              <p className="text-sm text-muted-foreground">
                Manage your storage listings, photo galleries, KYC verification, and availability.
              </p>
            </div>
            <Link
              to="/host/dashboard"
              className="inline-flex items-center gap-2 font-semibold text-sm text-primary hover:underline pt-2"
            >
              <span>Open Host Dashboard</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
