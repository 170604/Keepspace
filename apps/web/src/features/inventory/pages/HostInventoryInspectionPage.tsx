import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { hostBookingService } from '../../host-bookings/services/hostBookingService';
import { inventoryService } from '../services/inventoryService';
import { InventoryStatusBadge } from '../components/InventoryStatusBadge';
import { InventoryItemCard } from '../components/InventoryItemCard';
import { InspectItemModal } from '../components/InspectItemModal';
import { CheckInModal } from '../components/CheckInModal';
import { CheckOutModal } from '../components/CheckOutModal';
import { HandoverTimeline } from '../components/HandoverTimeline';
import { DiscrepanciesList } from '../components/DiscrepanciesList';
import type {
  HostBookingDetail,
  InventoryManifest,
  InventoryItem,
  InventoryDiscrepancy,
  HandoverRecord,
  HandoverEventItem,
} from '@keepspace/shared';
import {
  ArrowLeft,
  Package,
  Eye,
  CheckCircle2,
  PackageCheck,
  LogOut,
  AlertCircle,
  Loader2,
  Calendar,
  User,
  ShieldCheck,
  ShieldAlert,
  Info,
  Clock,
  MapPin,
} from 'lucide-react';

export function HostInventoryInspectionPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [booking, setBooking] = useState<HostBookingDetail | null>(null);
  const [manifest, setManifest] = useState<InventoryManifest | null>(null);
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [handoverRecords, setHandoverRecords] = useState<HandoverRecord[]>([]);
  const [discrepancies, setDiscrepancies] = useState<InventoryDiscrepancy[]>([]);
  const [events, setEvents] = useState<HandoverEventItem[]>([]);

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Modals
  const [inspectingItem, setInspectingItem] = useState<InventoryItem | null>(null);
  const [isCheckInModalOpen, setIsCheckInModalOpen] = useState(false);
  const [isCheckOutModalOpen, setIsCheckOutModalOpen] = useState(false);
  const [hostNotes, setHostNotes] = useState('');

  useEffect(() => {
    if (id) {
      loadData(id);
    }
  }, [id]);

  const loadData = async (bookingId: string) => {
    try {
      setLoading(true);
      setError(null);

      // 1. Fetch host booking detail
      const bookingRes = await hostBookingService.getHostBookingDetail(bookingId);
      if (bookingRes.error || !bookingRes.booking) {
        setError(bookingRes.error || 'Failed to load booking details.');
        setLoading(false);
        return;
      }
      setBooking(bookingRes.booking);

      // 2. Fetch inventory manifest
      const manifestRes = await inventoryService.getOrCreateManifest(bookingId);
      if (manifestRes.manifest) {
        setManifest(manifestRes.manifest);

        // 3. Fetch items
        const itemsRes = await inventoryService.getInventoryItems(manifestRes.manifest.id);
        if (itemsRes.items) {
          setItems(itemsRes.items);
        }
      }

      // 4. Fetch handover records, discrepancies, and audit events
      const [recordsRes, discRes, eventsRes] = await Promise.all([
        inventoryService.getHandoverRecords(bookingId),
        inventoryService.getDiscrepancies(bookingId),
        inventoryService.getHandoverHistory(bookingId),
      ]);

      if (recordsRes.records) setHandoverRecords(recordsRes.records);
      if (discRes.discrepancies) setDiscrepancies(discRes.discrepancies);
      if (eventsRes.events) setEvents(eventsRes.events);
    } catch (err: any) {
      setError(err.message || 'An error occurred while loading inspection details');
    } finally {
      setLoading(false);
    }
  };

  const handleStartInspection = async () => {
    if (!id) return;
    try {
      setActionLoading(true);
      setError(null);

      const res = await inventoryService.startHostInspection(id);
      if (res.error) {
        setError(res.error);
        return;
      }

      setSuccessMessage('Physical inspection started. Please review each item below.');
      loadData(id);
    } catch (err: any) {
      setError(err.message || 'Failed to start inspection');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCompleteInspection = async () => {
    if (!id) return;

    // Check if any items are still pending
    const pendingCount = items.filter((i) => i.inspectionStatus === 'pending').length;
    if (pendingCount > 0) {
      setError(
        `Cannot complete inspection: ${pendingCount} item(s) are still pending inspection. Please review all items.`
      );
      return;
    }

    try {
      setActionLoading(true);
      setError(null);

      const res = await inventoryService.completeHostInspection({
        bookingId: id,
        hostNotes: hostNotes.trim() || null,
      });

      if (res.error) {
        setError(res.error);
        return;
      }

      setSuccessMessage('Host inspection completed successfully!');
      loadData(id);
    } catch (err: any) {
      setError(err.message || 'Failed to complete inspection');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
        <Loader2 className="h-8 w-8 animate-spin text-[#003049] mb-3" />
        <p className="text-sm font-semibold text-gray-700">Loading inspection dashboard...</p>
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="min-h-screen bg-gray-50 p-6 flex flex-col items-center justify-center">
        <div className="max-w-md w-full rounded-2xl bg-white p-6 shadow-sm border border-gray-200 text-center space-y-4">
          <AlertCircle className="h-10 w-10 text-red-500 mx-auto" />
          <h3 className="text-lg font-bold text-gray-900">Inspection Unavailable</h3>
          <p className="text-sm text-gray-600">{error || 'Booking could not be accessed'}</p>
          <Link
            to={`/host/bookings/${id}`}
            className="inline-flex items-center gap-2 rounded-xl bg-[#003049] px-4 py-2 text-xs font-semibold text-white hover:bg-[#002235]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Booking Request
          </Link>
        </div>
      </div>
    );
  }

  const checkInRecord = handoverRecords.find((r) => r.handoverType === 'check_in');
  const checkOutRecord = handoverRecords.find((r) => r.handoverType === 'check_out');

  const pendingItemCount = items.filter((i) => i.inspectionStatus === 'pending').length;
  const isManifestSubmitted = manifest?.status === 'submitted';
  const isUnderInspection = manifest?.status === 'under_inspection';
  const isInspectionDone =
    manifest?.status === 'inspection_completed' || manifest?.status === 'accepted_for_storage';

  const canCheckIn =
    booking.status === 'confirmed' &&
    (manifest?.status === 'inspection_completed' || manifest?.status === 'accepted_for_storage') &&
    !checkInRecord;

  const canInitiateCheckOut =
    booking.status === 'active' && Boolean(checkInRecord) && !checkOutRecord;

  const isCheckoutPendingAck = checkOutRecord?.status === 'pending_customer_ack';

  return (
    <div className="min-h-screen bg-gray-50 pb-16">
      {/* Top Banner & Navigation */}
      <div className="border-b border-gray-200 bg-white">
        <div className="max-w-5xl mx-auto px-4 py-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Link
              to={`/host/bookings/${id}`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-gray-900"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Host Booking ({booking.bookingReference})</span>
            </Link>

            <div className="flex items-center gap-2">
              {manifest && <InventoryStatusBadge status={manifest.status} size="md" />}
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h1 className="text-2xl font-black text-gray-900 tracking-tight">
                Host Physical Inspection & Handover
              </h1>
              <p className="text-xs text-gray-500 mt-0.5">
                Customer: <span className="font-semibold text-gray-800">{booking.renterName}</span>{' '}
                • Listing: <span className="font-semibold text-gray-800">{booking.listingTitle}</span>
              </p>
            </div>

            <div className="flex items-center gap-2 text-xs text-gray-500">
              <Calendar className="h-3.5 w-3.5 text-gray-400" />
              <span>
                {booking.startDate} to {booking.endDate}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-6 sm:px-6 space-y-6">
        {/* Success Alert */}
        {successMessage && (
          <div className="flex items-center justify-between rounded-xl bg-emerald-50 p-3.5 text-xs text-emerald-900 border border-emerald-200 animate-in fade-in">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span>{successMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setSuccessMessage(null)}
              className="text-emerald-700 hover:text-emerald-900 font-bold"
            >
              ✕
            </button>
          </div>
        )}

        {/* Action Banners depending on Handover State */}
        {isManifestSubmitted && (
          <div className="rounded-2xl border border-sky-300 bg-sky-50/70 p-5 shadow-2xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-100 text-[#003049]">
                  <Eye className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-gray-900">
                    Customer Submitted Manifest ({items.length} Items)
                  </h4>
                  <p className="text-xs text-gray-600 mt-0.5">
                    Items have arrived or are arriving for storage. Start physical inspection to
                    verify conditions and quantities.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleStartInspection}
                disabled={actionLoading}
                className="inline-flex items-center gap-2 rounded-xl bg-[#003049] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#002235] transition-colors shadow-2xs disabled:opacity-50"
              >
                {actionLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Start Physical Inspection</span>
              </button>
            </div>
          </div>
        )}

        {canCheckIn && (
          <div className="rounded-2xl border-2 border-emerald-400 bg-emerald-50 p-5 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-200 text-emerald-900">
                  <PackageCheck className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-emerald-950">
                    Ready for Physical Check-In & Storage Allocation
                  </h4>
                  <p className="text-xs text-emerald-800 mt-0.5">
                    Inspection passed. Complete check-in to assign space reference and activate the
                    booking.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsCheckInModalOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-800 transition-colors shadow-2xs"
              >
                <PackageCheck className="h-4 w-4" />
                <span>Perform Physical Check-In</span>
              </button>
            </div>
          </div>
        )}

        {canInitiateCheckOut && (
          <div className="rounded-2xl border border-sky-300 bg-sky-50/70 p-5 shadow-2xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-100 text-[#003049]">
                  <LogOut className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-gray-900">Physical Return & Check-Out</h4>
                  <p className="text-xs text-gray-600 mt-0.5">
                    Customer rental has concluded. Initiate item return handover and document
                    exit condition.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsCheckOutModalOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#003049] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#002235] transition-colors shadow-2xs"
              >
                <LogOut className="h-4 w-4" />
                <span>Initiate Return Handover</span>
              </button>
            </div>
          </div>
        )}

        {isCheckoutPendingAck && (
          <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900 flex items-center gap-3">
            <Clock className="h-5 w-5 text-amber-600 shrink-0" />
            <div>
              <p className="font-bold">Return Handover Initiated</p>
              <p className="text-amber-800 mt-0.5">
                Waiting for customer to acknowledge receipt of returned belongings. Booking will
                complete once confirmed.
              </p>
            </div>
          </div>
        )}

        {/* Storage Tracking Card */}
        {checkInRecord && (
          <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FDF0D5] text-[#780000]">
                  <MapPin className="h-5 w-5" />
                </div>
                <div>
                  <span className="font-bold text-xs text-gray-500 uppercase tracking-wider block">
                    Storage Unit Allocated
                  </span>
                  <span className="font-black text-sm text-gray-900">
                    {checkInRecord.storageLocationRef || 'General Storage Area'}
                  </span>
                </div>
              </div>

              <div className="text-xs text-gray-500">
                Check-in logged on{' '}
                {new Date(checkInRecord.handoverTimestamp).toLocaleString('en-IN', {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                })}
              </div>
            </div>
          </div>
        )}

        {/* Discrepancies Card */}
        <DiscrepanciesList discrepancies={discrepancies} />

        {/* Inspection Items List */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-gray-900">
                Inventory Items for Review ({items.length})
              </h3>
              <p className="text-xs text-gray-500">
                {isUnderInspection
                  ? `${pendingItemCount} item(s) pending your inspection`
                  : 'Customer-declared item manifest'}
              </p>
            </div>

            {isUnderInspection && pendingItemCount === 0 && (
              <button
                type="button"
                onClick={handleCompleteInspection}
                disabled={actionLoading}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-800 transition-colors shadow-2xs disabled:opacity-50"
              >
                {actionLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                <CheckCircle2 className="h-4 w-4" />
                <span>Complete Physical Inspection</span>
              </button>
            )}
          </div>

          {items.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-gray-200 bg-white p-10 text-center">
              <Package className="h-10 w-10 text-gray-300 mx-auto mb-2" />
              <h4 className="font-bold text-gray-800 text-sm">No items submitted yet</h4>
              <p className="text-xs text-gray-400 mt-1 max-w-sm mx-auto">
                Customer has not finalized and submitted their inventory manifest for this booking.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {items.map((item) => (
                <InventoryItemCard
                  key={item.id}
                  item={item}
                  canInspect={isUnderInspection || isInspectionDone}
                  onInspect={(i) => setInspectingItem(i)}
                />
              ))}
            </div>
          )}
        </div>

        {/* Handover Audit Timeline */}
        <HandoverTimeline events={events} />
      </div>

      {/* Inspect Item Modal */}
      <InspectItemModal
        isOpen={Boolean(inspectingItem)}
        bookingId={id || ''}
        item={inspectingItem}
        onClose={() => setInspectingItem(null)}
        onSuccess={() => {
          if (id) loadData(id);
          setSuccessMessage(`Inspection recorded for "${inspectingItem?.name}".`);
        }}
      />

      {/* Physical Check-In Modal */}
      <CheckInModal
        isOpen={isCheckInModalOpen}
        bookingId={id || ''}
        itemCount={items.length}
        onClose={() => setIsCheckInModalOpen(false)}
        onSuccess={() => {
          if (id) loadData(id);
          setSuccessMessage('Physical check-in completed. Booking is now Active!');
        }}
      />

      {/* Physical Check-Out Modal */}
      <CheckOutModal
        isOpen={isCheckOutModalOpen}
        bookingId={id || ''}
        itemCount={items.length}
        onClose={() => setIsCheckOutModalOpen(false)}
        onSuccess={() => {
          if (id) loadData(id);
          setSuccessMessage('Return handover initiated. Waiting for customer acknowledgment.');
        }}
      />
    </div>
  );
}
