import React, { useState } from 'react';
import type { ListingAvailabilityData } from '../services/hostBookingService';
import {
  Calendar,
  Layers,
  Clock,
  ShieldAlert,
  Trash2,
  PlusCircle,
  CheckCircle2,
  User,
  Info,
} from 'lucide-react';

interface HostAvailabilityViewProps {
  data: ListingAvailabilityData;
  onAddBlock: () => void;
  onDeleteBlock: (blockId: string) => Promise<void>;
  deletingBlockId?: string | null;
}

export function HostAvailabilityView({
  data,
  onAddBlock,
  onDeleteBlock,
  deletingBlockId,
}: HostAvailabilityViewProps) {
  const [activeTab, setActiveTab] = useState<'all' | 'confirmed' | 'pending' | 'blackout'>('all');

  // Compute total volume currently reserved by active/confirmed bookings
  const confirmedVolume = data.confirmedBookings.reduce((acc, b) => acc + b.volumeCuft, 0);
  const pendingVolume = data.pendingBookings.reduce((acc, b) => acc + b.volumeCuft, 0);
  const availableVolume = Math.max(0, data.totalVolumeCuft - confirmedVolume);
  const utilizationPercent = Math.min(
    100,
    Math.round((confirmedVolume / Math.max(1, data.totalVolumeCuft)) * 100)
  );

  return (
    <div className="space-y-6">
      {/* Capacity & Usage Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-2xs space-y-1">
          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
            Total Space Capacity
          </span>
          <div className="flex items-baseline justify-between">
            <p className="text-2xl font-black text-gray-900">{data.totalVolumeCuft.toLocaleString()}</p>
            <span className="text-xs text-gray-500 font-medium">cu. ft.</span>
          </div>
          <p className="text-[11px] text-gray-400">{data.totalAreaSqft} sq. ft. floor space</p>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5 shadow-2xs space-y-1">
          <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider">
            Available Remaining
          </span>
          <div className="flex items-baseline justify-between">
            <p className="text-2xl font-black text-emerald-800">{availableVolume.toLocaleString()}</p>
            <span className="text-xs text-emerald-600 font-medium">cu. ft.</span>
          </div>
          <p className="text-[11px] text-emerald-600 font-medium">{100 - utilizationPercent}% free</p>
        </div>

        <div className="rounded-2xl border border-blue-200 bg-blue-50/50 p-5 shadow-2xs space-y-1">
          <span className="text-[10px] font-bold text-[#003049] uppercase tracking-wider">
            Confirmed Reservations
          </span>
          <div className="flex items-baseline justify-between">
            <p className="text-2xl font-black text-[#003049]">{data.confirmedBookings.length}</p>
            <span className="text-xs text-[#003049] font-medium">{confirmedVolume} cu. ft.</span>
          </div>
          <p className="text-[11px] text-blue-700 font-medium">{utilizationPercent}% booked</p>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-5 shadow-2xs space-y-1">
          <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider">
            Calendar Blackout Blocks
          </span>
          <div className="flex items-baseline justify-between">
            <p className="text-2xl font-black text-amber-900">{data.blackoutBlocks.length}</p>
            <button
              type="button"
              onClick={onAddBlock}
              className="text-xs font-semibold text-[#780000] hover:underline"
            >
              + Block Dates
            </button>
          </div>
          <p className="text-[11px] text-amber-700">{data.pendingBookings.length} pending holds</p>
        </div>
      </div>

      {/* Action Bar & Tabs */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-gray-200 pb-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === 'all'
                ? 'bg-[#780000] text-white shadow-2xs'
                : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
            }`}
          >
            All Schedule Items (
            {data.confirmedBookings.length + data.pendingBookings.length + data.blackoutBlocks.length}
            )
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('confirmed')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === 'confirmed'
                ? 'bg-emerald-700 text-white shadow-2xs'
                : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
            }`}
          >
            Confirmed Bookings ({data.confirmedBookings.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('pending')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === 'pending'
                ? 'bg-amber-600 text-white shadow-2xs'
                : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
            }`}
          >
            Pending Requests ({data.pendingBookings.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('blackout')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === 'blackout'
                ? 'bg-slate-700 text-white shadow-2xs'
                : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
            }`}
          >
            Blackout Blocks ({data.blackoutBlocks.length})
          </button>
        </div>

        <button
          type="button"
          onClick={onAddBlock}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#780000] px-4 py-2 text-xs font-semibold text-white hover:bg-[#600000] transition-colors shadow-2xs shrink-0"
        >
          <PlusCircle className="h-4 w-4" />
          <span>Add Blackout Dates</span>
        </button>
      </div>

      {/* Sections rendering based on tab */}
      <div className="space-y-6">
        {/* 1. Confirmed Bookings Section */}
        {(activeTab === 'all' || activeTab === 'confirmed') && (
          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-2xs space-y-3">
            <div className="flex items-center justify-between border-b border-gray-100 pb-2.5">
              <h4 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <span>Confirmed Storage Reservations</span>
              </h4>
              <span className="text-xs text-gray-400 font-mono">
                {data.confirmedBookings.length} active/future
              </span>
            </div>

            {data.confirmedBookings.length === 0 ? (
              <p className="text-xs text-gray-500 py-4 text-center italic">
                No confirmed reservations scheduled for this space.
              </p>
            ) : (
              <div className="divide-y divide-gray-100">
                {data.confirmedBookings.map((b) => (
                  <div key={b.id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-gray-900">{b.bookingReference}</span>
                        <span className="rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.2 text-[10px] font-bold">
                          Confirmed
                        </span>
                      </div>
                      <p className="text-gray-500 flex items-center gap-1">
                        <User className="h-3 w-3 text-gray-400" />
                        <span>Renter: {b.renterName}</span>
                      </p>
                    </div>

                    <div className="flex items-center gap-6">
                      <div className="text-right space-y-0.5">
                        <p className="font-semibold text-gray-800 flex items-center gap-1 justify-end">
                          <Calendar className="h-3 w-3 text-gray-400" />
                          <span>{b.startDate} &rarr; {b.endDate}</span>
                        </p>
                        <p className="text-[11px] text-gray-400">
                          {b.volumeCuft} cu. ft. / {b.areaSqft} sq. ft.
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 2. Pending Requests Section */}
        {(activeTab === 'all' || activeTab === 'pending') && (
          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-2xs space-y-3">
            <div className="flex items-center justify-between border-b border-gray-100 pb-2.5">
              <h4 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                <Clock className="h-4 w-4 text-amber-600" />
                <span>Pending Approval Requests</span>
              </h4>
              <span className="text-xs text-gray-400 font-mono">
                {data.pendingBookings.length} awaiting response
              </span>
            </div>

            {data.pendingBookings.length === 0 ? (
              <p className="text-xs text-gray-500 py-4 text-center italic">
                No pending booking requests awaiting review for this space.
              </p>
            ) : (
              <div className="divide-y divide-gray-100">
                {data.pendingBookings.map((b) => (
                  <div key={b.id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-gray-900">{b.bookingReference}</span>
                        <span className="rounded-full bg-[#FDF0D5] text-[#780000] border border-amber-300 px-2 py-0.2 text-[10px] font-bold">
                          Pending Host
                        </span>
                      </div>
                      <p className="text-gray-500 flex items-center gap-1">
                        <User className="h-3 w-3 text-gray-400" />
                        <span>Renter: {b.renterName}</span>
                      </p>
                    </div>

                    <div className="text-right space-y-0.5">
                      <p className="font-semibold text-gray-800 flex items-center gap-1 justify-end">
                        <Calendar className="h-3 w-3 text-gray-400" />
                        <span>{b.startDate} &rarr; {b.endDate}</span>
                      </p>
                      <p className="text-[11px] text-gray-400">
                        {b.volumeCuft} cu. ft. / {b.areaSqft} sq. ft.
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 3. Blackout Blocks Section */}
        {(activeTab === 'all' || activeTab === 'blackout') && (
          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-2xs space-y-3">
            <div className="flex items-center justify-between border-b border-gray-100 pb-2.5">
              <h4 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-slate-600" />
                <span>Configured Blackout Dates</span>
              </h4>
              <span className="text-xs text-gray-400 font-mono">
                {data.blackoutBlocks.length} configured block(s)
              </span>
            </div>

            {data.blackoutBlocks.length === 0 ? (
              <div className="py-6 text-center space-y-2">
                <p className="text-xs text-gray-500 italic">
                  No blackout dates configured. Your listing calendar is open to booking requests.
                </p>
                <button
                  type="button"
                  onClick={onAddBlock}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#780000] hover:underline"
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  <span>Configure maintenance or personal blackout</span>
                </button>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {data.blackoutBlocks.map((block) => (
                  <div key={block.id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-gray-900 capitalize">
                          {block.reason.replace(/_/g, ' ')}
                        </span>
                        <span className="rounded-full bg-slate-100 text-slate-700 px-2 py-0.2 text-[10px] font-semibold">
                          Unavailable
                        </span>
                      </div>
                      {block.notes && (
                        <p className="text-gray-500 text-[11px] italic">"{block.notes}"</p>
                      )}
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="font-semibold text-gray-800 flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5 text-gray-400" />
                          <span>{block.startDate} &rarr; {block.endDate}</span>
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => onDeleteBlock(block.id)}
                        disabled={deletingBlockId === block.id}
                        className="rounded-lg p-1.5 text-gray-400 hover:text-rose-600 hover:bg-rose-50 transition-colors disabled:opacity-50"
                        title="Remove blackout block"
                        aria-label="Remove blackout block"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Helper notice */}
      <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-3.5 text-xs text-gray-600 flex items-start gap-2.5">
        <Info className="h-4 w-4 text-gray-400 shrink-0 mt-0.5" />
        <p>
          Capacity is automatically deducted when a reservation is confirmed. Customers searching the
          marketplace cannot request more capacity than remains uncommitted for any date range.
        </p>
      </div>
    </div>
  );
}
