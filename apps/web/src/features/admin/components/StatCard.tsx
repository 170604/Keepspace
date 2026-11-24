import React from 'react';
import { Link } from 'react-router-dom';
import { LucideIcon, ArrowUpRight } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: number | string;
  subtitle?: string;
  icon: LucideIcon;
  badge?: string;
  badgeVariant?: 'default' | 'warning' | 'success' | 'danger';
  href?: string;
  colorScheme?: 'burgundy' | 'navy' | 'blue' | 'cream' | 'default';
}

export function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  badge,
  badgeVariant = 'default',
  href,
  colorScheme = 'default',
}: StatCardProps) {
  const iconColors = {
    burgundy: 'bg-rose-50 text-[#780000] border-rose-200/60',
    navy: 'bg-slate-100 text-[#003049] border-slate-200',
    blue: 'bg-sky-50 text-[#669BBC] border-sky-200/60',
    cream: 'bg-[#FDF0D5] text-amber-900 border-amber-200',
    default: 'bg-gray-100 text-gray-800 border-gray-200',
  };

  const badgeColors = {
    default: 'bg-gray-100 text-gray-700',
    warning: 'bg-amber-100 text-amber-800 font-bold',
    success: 'bg-emerald-100 text-emerald-800 font-bold',
    danger: 'bg-rose-100 text-[#780000] font-bold',
  };

  const Content = (
    <div className="group relative overflow-hidden rounded-2xl border border-gray-200/80 bg-white p-5 sm:p-6 shadow-xs hover:shadow-md hover:border-rose-200 transition-all flex flex-col justify-between">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-semibold tracking-wider text-gray-500 uppercase">{title}</p>
          <p className="text-2xl sm:text-3xl font-black tracking-tight text-gray-900">{value}</p>
        </div>

        <div className={`flex h-11 w-11 items-center justify-center rounded-xl border ${iconColors[colorScheme]} shadow-2xs group-hover:scale-105 transition-transform`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-xs">
        <span className="text-gray-500">{subtitle || 'Database real-time metric'}</span>
        {badge && (
          <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] ${badgeColors[badgeVariant]}`}>
            {badge}
          </span>
        )}
        {href && (
          <span className="inline-flex items-center text-[#780000] font-semibold opacity-0 group-hover:opacity-100 transition-opacity">
            <span>View</span>
            <ArrowUpRight className="h-3.5 w-3.5 ml-0.5" />
          </span>
        )}
      </div>
    </div>
  );

  if (href) {
    return <Link to={href} className="block">{Content}</Link>;
  }

  return Content;
}
