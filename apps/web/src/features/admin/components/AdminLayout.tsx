import React, { useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import { KeepSpaceLogo } from '../../../components/layout/Header';
import {
  LayoutDashboard,
  ShieldCheck,
  Package,
  Users,
  Layers,
  FileText,
  AlertTriangle,
  ArrowLeft,
  Menu,
  X,
  Database,
  ExternalLink,
  LogOut,
} from 'lucide-react';

export function AdminLayout() {
  const { profile, signOut } = useAuth();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const navItems = [
    {
      to: '/admin',
      label: 'Overview',
      icon: LayoutDashboard,
      exact: true,
    },
    {
      to: '/admin/verification',
      label: 'Host Verification',
      icon: ShieldCheck,
    },
    {
      to: '/admin/listings',
      label: 'Listing Moderation',
      icon: Package,
    },
    {
      to: '/admin/users',
      label: 'Users & Access',
      icon: Users,
    },
    {
      to: '/admin/categories',
      label: 'Storage Categories',
      icon: Layers,
    },
    {
      to: '/admin/disputes',
      label: 'Disputes & Reports',
      icon: AlertTriangle,
    },
    {
      to: '/admin/audit',
      label: 'Audit Logs',
      icon: FileText,
    },
  ];

  const getPageTitle = () => {
    if (location.pathname === '/admin') return 'Operations Overview';
    if (location.pathname.startsWith('/admin/verification')) return 'Host Verification';
    if (location.pathname.startsWith('/admin/listings')) return 'Listing Moderation';
    if (location.pathname.startsWith('/admin/users')) return 'User & Role Management';
    if (location.pathname.startsWith('/admin/categories')) return 'Storage Category Catalog';
    if (location.pathname.startsWith('/admin/disputes')) return 'Disputes & Complaints';
    if (location.pathname.startsWith('/admin/audit')) return 'Immutable Audit Logs';
    return 'Admin Suite';
  };

  return (
    <div className="min-h-screen bg-[#FDFBF9] text-[#1A1D20] flex flex-col md:flex-row font-sans">
      {/* Mobile Top Navigation */}
      <div className="md:hidden flex h-16 items-center justify-between border-b border-rose-100 bg-white px-4">
        <Link to="/admin" className="flex items-center gap-2">
          <KeepSpaceLogo className="h-6 w-6" />
          <span className="font-extrabold text-lg text-[#780000]">KeepSpace</span>
          <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[9px] font-mono font-bold uppercase text-[#780000]">
            Admin
          </span>
        </Link>

        <button
          type="button"
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="rounded-lg p-2 text-gray-600 hover:bg-gray-100"
        >
          {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Sidebar for Desktop & Mobile Drawer */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 transform bg-white border-r border-rose-100/80 p-5 flex flex-col justify-between transition-transform duration-200 ease-in-out md:static md:translate-x-0 ${
          isMobileMenuOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        <div className="space-y-6">
          {/* Logo / Header */}
          <div className="flex items-center justify-between pb-2 border-b border-gray-100">
            <Link to="/admin" className="flex items-center gap-2.5 group">
              <KeepSpaceLogo className="h-7 w-7 transition-transform group-hover:scale-105" />
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-extrabold text-lg tracking-tight text-[#780000]">KeepSpace</span>
                  <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[9px] font-mono font-bold uppercase text-[#780000]">
                    Ops
                  </span>
                </div>
                <p className="text-[10px] text-gray-500 font-medium">Administration Suite</p>
              </div>
            </Link>

            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(false)}
              className="md:hidden rounded-lg p-1 text-gray-400 hover:bg-gray-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.exact}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-all ${
                      isActive
                        ? 'bg-rose-50 text-[#780000] shadow-2xs font-bold border-l-4 border-[#780000]'
                        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer & System Status */}
        <div className="pt-6 border-t border-gray-100 space-y-3">
          <div className="rounded-xl bg-[#FFFDFB] border border-rose-100/60 p-3 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-gray-800">
              <Database className="h-3.5 w-3.5 text-emerald-600 animate-pulse" />
              <span>PostgreSQL & RLS</span>
            </div>
            <p className="text-[10px] text-gray-500 leading-tight">
              Direct database enforcement. Operations recorded in immutable audit ledger.
            </p>
          </div>

          <div className="flex items-center justify-between text-xs pt-1">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-[#780000] transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Marketplace</span>
            </Link>

            <button
              type="button"
              onClick={() => signOut()}
              className="text-gray-400 hover:text-rose-600 p-1"
              title="Sign Out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Pane */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Operational Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-gray-200/80 bg-white/95 backdrop-blur-md px-6 sm:px-8">
          <div>
            <h1 className="text-base sm:text-lg font-black tracking-tight text-gray-900">
              {getPageTitle()}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 animate-ping" />
              <span>Live Database</span>
            </div>

            <div className="flex items-center gap-2 rounded-full border border-gray-200 bg-white px-3 py-1 shadow-2xs">
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[#780000] text-white text-[11px] font-bold">
                {profile?.full_name ? profile.full_name.slice(0, 1).toUpperCase() : 'A'}
              </div>
              <span className="text-xs font-semibold text-gray-800 hidden sm:inline">
                {profile?.full_name || 'Admin'}
              </span>
            </div>
          </div>
        </header>

        {/* Content Outlet */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
