import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { bookingService } from '../../bookings/services/bookingService';
import { inventoryService } from '../services/inventoryService';
import { InventoryStatusBadge } from '../components/InventoryStatusBadge';
import { InventoryItemCard } from '../components/InventoryItemCard';
import { AddInventoryItemModal } from '../components/AddInventoryItemModal';
import { CustomerAcknowledgeModal } from '../components/CustomerAcknowledgeModal';
import { HandoverTimeline } from '../components/HandoverTimeline';
import { DiscrepanciesList } from '../components/DiscrepanciesList';
import type {
  CustomerBookingDetail,
  InventoryManifest,
  InventoryItem,
  InventoryDiscrepancy,
  HandoverRecord,
  HandoverEventItem,
} from '@keepspace/shared';
import {
  ArrowLeft,
  Package,
  Plus,
  Send,
  AlertCircle,
  Loader2,
  Calendar,
  MapPin,
  CheckCircle2,
  ShieldAlert,
  Info,
  Clock,
  LogOut,
} from 'lucide-react';

export function CustomerInventoryPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [booking, setBooking] = useState<CustomerBookingDetail | null>(null);
  const [manifest, setManifest] = useState<InventoryManifest | null>(null);
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [handoverRecords, setHandoverRecords] = useState<HandoverRecord[]>([]);
  const [discrepancies, setDiscrepancies] = useState<InventoryDiscrepancy[]>([]);
  const [events, setEvents] = useState<HandoverEventItem[]>([]);

  const [loading, setLoading] = useState(true);
  const [submittingManifest, setSubmittingManifest] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [isAckModalOpen, setIsAckModalOpen] = useState(false);
  const [customerNotes, setCustomerNotes] = useState('');

  useEffect(() => {
    if (id) {
      loadData(id);
    }
  }, [id]);

  const loadData = async (bookingId: string) => {
    try {
      setLoading(true);
      setError(null);

      // 1. Fetch booking
      const bookingRes = await bookingService.getBookingDetail(bookingId);
      if (bookingRes.error || !bookingRes.booking) {
        setError(bookingRes.error || 'Failed to load booking.');
        setLoading(false);
        return;
      }
      setBooking(bookingRes.booking);

      // 2. Fetch manifest
      const manifestRes = await inventoryService.getOrCreateManifest(bookingId);
      if (manifestRes.manifest) {
        setManifest(manifestRes.manifest);
        setCustomerNotes(manifestRes.manifest.customerNotes || '');

        // 3. Fetch items
        const itemsRes = await inventoryService.getInventoryItems(manifestRes.manifest.id);
        if (itemsRes.items) {
          setItems(itemsRes.items);
        }
      }

      // 4. Fetch handover records, discrepancies, and events
      const [recordsRes, discRes, eventsRes] = await Promise.all([
        inventoryService.getHandoverRecords(bookingId),
        inventoryService.getDiscrepancies(bookingId),
        inventoryService.getHandoverHistory(bookingId),
      ]);

      if (recordsRes.records) setHandoverRecords(recordsRes.records);
      if (discRes.discrepancies) setDiscrepancies(discRes.discrepancies);
      if (eventsRes.events) setEvents(eventsRes.events);
    } catch (err: any) {
      setError(err.message || 'An error occurred while loading inventory');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAddModal = () => {
    setEditingItem(null);
    setIsAddModalOpen(true);
  };

  const handleEditItem = (item: InventoryItem) => {
    setEditingItem(item);
    setIsAddModalOpen(true);
  };

  const handleDeleteItem = async (item: InventoryItem) => {
    if (!window.confirm(`Are you sure you want to remove "${item.name}" from your inventory?`)) {
      return;
    }

    try {
      const res = await inventoryService.deleteInventoryItem(item.id);
      if (res.error) {
        setError(res.error);
        return;
      }
      setSuccessMessage(`Removed "${item.name}" successfully.`);
      if (id) loadData(id);
    } catch (err: any) {
      setError(err.message || 'Failed to delete item');
    }
  };

  const handleSubmitManifest = async () => {
    if (!id) return;
    if (items.length === 0) {
      setError('Please add at least one item to your inventory manifest before submitting.');
      return;
    }

    if (
      !window.confirm(
        'Submit your inventory manifest for host review? Once submitted, draft items cannot be modified directly.'
      )
    ) {
      return;
    }

    try {
      setSubmittingManifest(true);
      setError(null);

      const res = await inventoryService.submitManifest({
        bookingId: id,
        customerNotes: customerNotes.trim() || null,
      });

      if (res.error) {
        setError(res.error);
        return;
      }

      setSuccessMessage('Inventory manifest submitted successfully for host arrival review!');
      loadData(id);
    } catch (err: any) {
      setError(err.message || 'Failed to submit manifest');
    } finally {
      setSubmittingManifest(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
        <Loader2 className="h-8 w-8 animate-spin text-[#003049] mb-3" />
        <p className="text-sm font-semibold text-gray-700">Loading booking inventory...</p>
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="min-h-screen bg-gray-50 p-6 flex flex-col items-center justify-center">
        <div className="max-w-md w-full rounded-2xl bg-white p-6 shadow-sm border border-gray-200 text-center space-y-4">
          <AlertCircle className="h-10 w-10 text-red-500 mx-auto" />
          <h3 className="text-lg font-bold text-gray-900">Inventory Unavailable</h3>
          <p className="text-sm text-gray-600">{error || 'Booking could not be found'}</p>
          <Link
            to={`/bookings/${id}`}
            className="inline-flex items-center gap-2 rounded-xl bg-[#003049] px-4 py-2 text-xs font-semibold text-white hover:bg-[#002235]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Booking Details
          </Link>
        </div>
      </div>
    );
  }

  const isDraft = manifest?.status === 'draft';
  const checkoutRecord = handoverRecords.find((r) => r.handoverType === 'check_out');
  const checkInRecord = handoverRecords.find((r) => r.handoverType === 'check_in');
  const isAwaitingCustomerAck = checkoutRecord?.status === 'pending_customer_ack';

  return (
    <div className="min-h-screen bg-gray-50 pb-16">
      {/* Top Banner & Navigation */}
      <div className="border-b border-gray-200 bg-white">
        <div className="max-w-5xl mx-auto px-4 py-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Link
              to={`/bookings/${id}`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-gray-900"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Booking ({booking.bookingReference})</span>
            </Link>

            <div className="flex items-center gap-2">
              {manifest && <InventoryStatusBadge status={manifest.status} size="md" />}
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h1 className="text-2xl font-black text-gray-900 tracking-tight">
                Storage Inventory & Handover
              </h1>
              <p className="text-xs text-gray-500 mt-0.5">
                Listing: <span className="font-semibold text-gray-800">{booking.listingTitle}</span>{' '}
                • {booking.city}, {booking.state}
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
        {/* Success message */}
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

        {/* Urgent Checkout Acknowledgment Banner */}
        {isAwaitingCustomerAck && (
          <div className="rounded-2xl border-2 border-amber-400 bg-amber-50/80 p-5 shadow-sm space-y-3">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-200 text-amber-900">
                <LogOut className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <h3 className="text-sm font-bold text-amber-950">
                  Host Has Initiated Return Handover
                </h3>
                <p className="text-xs text-amber-800 mt-1">
                  The host has released your stored belongings. Please inspect your items and confirm
                  receipt or report any discrepancies.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAckModalOpen(true)}
                className="shrink-0 inline-flex items-center gap-2 rounded-xl bg-[#003049] px-4 py-2 text-xs font-bold text-white hover:bg-[#002235] transition-colors shadow-2xs"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Review & Acknowledge</span>
              </button>
            </div>
          </div>
        )}

        {/* Storage Tracking Card (If Active / Checked-In) */}
        {checkInRecord && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
                  <Package className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs text-emerald-950">Storage Unit Allocated:</span>
                    <span className="font-extrabold text-sm text-emerald-800">
                      {checkInRecord.storageLocationRef || 'General Storage Bay'}
                    </span>
                  </div>
                  <p className="text-[11px] text-emerald-700 mt-0.5">
                    Checked in on{' '}
                    {new Date(checkInRecord.handoverTimestamp).toLocaleString('en-IN', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </p>
                </div>
              </div>

              {checkInRecord.inspectionNotes && (
                <p className="text-xs text-gray-600 bg-white/70 px-3 py-1.5 rounded-lg border border-emerald-100">
                  <span className="font-semibold text-gray-700">Check-in Note:</span>{' '}
                  {checkInRecord.inspectionNotes}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Discrepancies Alert & Summary */}
        <DiscrepanciesList discrepancies={discrepancies} />

        {/* Manifest Items Section */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-gray-900">Declared Belongings ({items.length})</h3>
              <p className="text-xs text-gray-500">
                {isDraft
                  ? 'Add your boxes, furniture, or bags before submitting to host'
                  : 'Submitted manifest with verified arrival baseline'}
              </p>
            </div>

            {isDraft && (
              <button
                type="button"
                onClick={handleOpenAddModal}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#780000] px-4 py-2 text-xs font-bold text-white hover:bg-[#600000] transition-colors shadow-2xs"
              >
                <Plus className="h-4 w-4" />
                <span>Add Item</span>
              </button>
            )}
          </div>

          {/* Empty state */}
          {items.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-gray-200 bg-white p-10 text-center">
              <Package className="h-10 w-10 text-gray-300 mx-auto mb-2" />
              <h4 className="font-bold text-gray-800 text-sm">Your inventory is empty</h4>
              <p className="text-xs text-gray-400 mt-1 max-w-sm mx-auto">
                Itemize your belongings to ensure complete transparency, insurance coverage, and a
                smooth check-in handover with your host.
              </p>
              {isDraft && (
                <button
                  type="button"
                  onClick={handleOpenAddModal}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#003049] px-4 py-2 text-xs font-semibold text-white hover:bg-[#002235]"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add First Item</span>
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {items.map((item) => (
                <InventoryItemCard
                  key={item.id}
                  item={item}
                  canEdit={isDraft}
                  onEdit={handleEditItem}
                  onDelete={handleDeleteItem}
                />
              ))}
            </div>
          )}

          {/* Manifest Submission Box (Draft Only) */}
          {isDraft && items.length > 0 && (
            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-2xs space-y-4">
              <div className="flex items-center gap-2">
                <Send className="h-4 w-4 text-[#003049]" />
                <h4 className="font-bold text-gray-900 text-sm">Ready to Submit Inventory?</h4>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Handover Notes for Host (Optional)
                </label>
                <textarea
                  rows={2}
                  value={customerNotes}
                  onChange={(e) => setCustomerNotes(e.target.value)}
                  placeholder="e.g. Arriving tomorrow at 10 AM with a pick-up van. All 3 boxes are labeled with customer name."
                  className="w-full rounded-xl border border-gray-300 p-2.5 text-sm text-gray-900 focus:border-[#003049] focus:outline-none focus:ring-1 focus:ring-[#003049]"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-gray-100">
                <span className="text-xs text-gray-500">
                  {items.length} item(s) ready for host physical inspection
                </span>
                <button
                  type="button"
                  onClick={handleSubmitManifest}
                  disabled={submittingManifest}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#003049] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#002235] transition-colors shadow-2xs disabled:opacity-50"
                >
                  {submittingManifest && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>Submit Manifest to Host</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Handover Timeline */}
        <HandoverTimeline events={events} />
      </div>

      {/* Add / Edit Item Modal */}
      <AddInventoryItemModal
        isOpen={isAddModalOpen}
        bookingId={id || ''}
        manifestId={manifest?.id}
        editingItem={editingItem}
        onClose={() => {
          setIsAddModalOpen(false);
          setEditingItem(null);
        }}
        onSuccess={() => {
          if (id) loadData(id);
          setSuccessMessage(
            editingItem ? 'Inventory item updated successfully.' : 'New inventory item added.'
          );
        }}
      />

      {/* Customer Acknowledge Return Modal */}
      <CustomerAcknowledgeModal
        isOpen={isAckModalOpen}
        bookingId={id || ''}
        checkoutRecord={checkoutRecord || null}
        onClose={() => setIsAckModalOpen(false)}
        onSuccess={() => {
          if (id) loadData(id);
          setSuccessMessage('Return handover acknowledged successfully.');
        }}
      />
    </div>
  );
}
