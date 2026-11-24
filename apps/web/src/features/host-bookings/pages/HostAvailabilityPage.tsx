import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import { hostService } from '../../../services/hostService';
import { listingService, type ListingWithDetails } from '../../../services/listingService';
import {
  hostBookingService,
  type ListingAvailabilityData,
} from '../services/hostBookingService';
import { HostAvailabilityView } from '../components/HostAvailabilityView';
import { BlockDatesModal } from '../components/BlockDatesModal';
import {
  Calendar,
  Layers,
  ArrowLeft,
  RotateCw,
  Building2,
  Check,
  ShieldAlert,
  Inbox,
} from 'lucide-react';

export function HostAvailabilityPage() {
  const { user } = useAuth();

  const [listings, setListings] = useState<ListingWithDetails[]>([]);
  const [selectedListingId, setSelectedListingId] = useState<string>('');
  const [availabilityData, setAvailabilityData] = useState<ListingAvailabilityData | null>(null);

  const [loading, setLoading] = useState(true);
  const [loadingAvailability, setLoadingAvailability] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [showBlockModal, setShowBlockModal] = useState(false);
  const [deletingBlockId, setDeletingBlockId] = useState<string | null>(null);

  useEffect(() => {
    if (user?.id) {
      loadListings();
    }
  }, [user?.id]);

  useEffect(() => {
    if (selectedListingId) {
      loadAvailability(selectedListingId);
    }
  }, [selectedListingId]);

  const loadListings = async () => {
    try {
      setLoading(true);
      setError(null);
      if (!user?.id) return;

      const hostData = await hostService.getHostProfile(user.id);
      if (!hostData?.hostProfile.id) {
        setError('Host profile not found. Please complete host registration.');
        return;
      }

      const hostListings = await listingService.getHostListings(hostData.hostProfile.id);
      setListings(hostListings);

      if (hostListings.length > 0) {
        setSelectedListingId(hostListings[0].id);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load host listings.');
    } finally {
      setLoading(false);
    }
  };

  const loadAvailability = async (listingId: string) => {
    try {
      setLoadingAvailability(true);
      setError(null);
      const res = await hostBookingService.getListingAvailability(listingId);
      if (res.error) {
        setError(res.error);
      } else {
        setAvailabilityData(res.data);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load availability data.');
    } finally {
      setLoadingAvailability(false);
    }
  };

  const handleDeleteBlock = async (blockId: string) => {
    try {
      setDeletingBlockId(blockId);
      const res = await hostBookingService.deleteAvailabilityBlock(blockId);
      if (!res.success) {
        setError(res.error || 'Failed to delete blackout block.');
        return;
      }
      setSuccessMessage('Blackout period removed. Calendar dates opened for reservations.');
      if (selectedListingId) {
        loadAvailability(selectedListingId);
      }
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err: any) {
      setError(err.message || 'Failed to remove blackout block.');
    } finally {
      setDeletingBlockId(null);
    }
  };

  const handleBlockCreated = () => {
    setSuccessMessage('Blackout period configured successfully.');
    if (selectedListingId) {
      loadAvailability(selectedListingId);
    }
    setTimeout(() => setSuccessMessage(null), 4000);
  };

  if (loading) {
    return (
      <div className="container mx-auto max-w-5xl px-4 py-16 text-center space-y-4">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#780000] border-t-transparent mx-auto" />
        <p className="text-xs text-gray-500 font-medium">Loading host space availability...</p>
      </div>
    );
  }

  const selectedListing = listings.find((l) => l.id === selectedListingId);

  return (
    <div className="container mx-auto max-w-6xl px-4 py-8 space-y-8">
      {/* Top Header */}
      <div className="space-y-4">
        <Link
          to="/host/bookings"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-gray-900 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Host Bookings</span>
        </Link>

        {successMessage && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-semibold text-emerald-800 flex items-center gap-2.5 animate-in fade-in">
            <Check className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {error && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800 flex items-center gap-2.5 animate-in fade-in">
            <ShieldAlert className="h-4 w-4 text-[#C1121F] shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-gray-200 pb-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
                Listing Availability & Calendar
              </h1>
              <span className="rounded-full bg-[#003049]/10 text-[#003049] border border-[#003049]/20 px-2.5 py-0.5 text-xs font-bold">
                Capacity Engine
              </span>
            </div>
            <p className="text-xs sm:text-sm text-gray-500 max-w-xl">
              Inspect confirmed reservations, monitor remaining capacity, and configure maintenance
              or personal blackout blocks.
            </p>
          </div>

          {/* Listing Selector Dropdown */}
          {listings.length > 0 && (
            <div className="flex items-center gap-3">
              <div className="space-y-0.5">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block text-right">
                  Active Listing
                </span>
                <select
                  value={selectedListingId}
                  onChange={(e) => setSelectedListingId(e.target.value)}
                  className="rounded-xl border border-gray-300 p-2.5 text-xs font-bold text-gray-900 focus:border-[#780000] focus:ring-1 focus:ring-[#780000] focus:outline-hidden bg-white shadow-2xs"
                >
                  {listings.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.title} ({l.storage_type})
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => selectedListingId && loadAvailability(selectedListingId)}
                disabled={loadingAvailability}
                className="mt-4 rounded-xl border border-gray-200 bg-white p-2.5 text-xs font-medium text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-50"
                title="Refresh calendar"
                aria-label="Refresh calendar"
              >
                <RotateCw className={`h-4 w-4 ${loadingAvailability ? 'animate-spin' : ''}`} />
              </button>
            </div>
          )}
        </div>
      </div>

      {listings.length === 0 ? (
        <div className="rounded-2xl border border-gray-200 bg-white p-12 text-center space-y-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-50 text-gray-400 mx-auto border border-gray-100">
            <Building2 className="h-8 w-8" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-gray-900">No Listings Created</h3>
            <p className="text-xs text-gray-500 max-w-sm mx-auto">
              You must create and publish a storage space listing before you can manage calendar
              availability.
            </p>
          </div>
          <Link
            to="/host/listings/new"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#780000] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#600000]"
          >
            <span>Add Storage Space</span>
          </Link>
        </div>
      ) : loadingAvailability ? (
        <div className="space-y-4 py-8 text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#780000] border-t-transparent mx-auto" />
          <p className="text-xs text-gray-500">Calculating remaining capacity & date schedules...</p>
        </div>
      ) : availabilityData ? (
        <HostAvailabilityView
          data={availabilityData}
          onAddBlock={() => setShowBlockModal(true)}
          onDeleteBlock={handleDeleteBlock}
          deletingBlockId={deletingBlockId}
        />
      ) : null}

      {/* Block Dates Modal */}
      {selectedListing && (
        <BlockDatesModal
          isOpen={showBlockModal}
          listingId={selectedListing.id}
          listingTitle={selectedListing.title}
          onClose={() => setShowBlockModal(false)}
          onSuccess={handleBlockCreated}
        />
      )}
    </div>
  );
}
