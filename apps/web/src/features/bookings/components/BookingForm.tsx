import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import { bookingService } from '../services/bookingService';
import { formatINR, type BookingQuote } from '@keepspace/shared';
import {
  Calendar,
  Clock,
  Box,
  AlertCircle,
  Loader2,
  CheckCircle2,
  ShieldCheck,
  Info,
  LogIn,
  ArrowRight,
} from 'lucide-react';

interface BookingFormProps {
  listingId: string;
  listingTitle: string;
  totalVolumeCuft: number;
  totalAreaSqft: number;
  rates: {
    daily_rate_paise: number;
    monthly_rate_paise: number;
    security_deposit_paise: number;
    minimum_duration_days: number;
  } | null;
  hostVerified?: boolean;
}

export function BookingForm({
  listingId,
  listingTitle,
  totalVolumeCuft,
  totalAreaSqft,
  rates,
  hostVerified = true,
}: BookingFormProps) {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  // Helper to format YYYY-MM-DD
  const formatDateStr = (date: Date) => {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  };

  const todayStr = useMemo(() => formatDateStr(new Date()), []);
  const defaultEndStr = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + Math.max(7, rates?.minimum_duration_days || 1));
    return formatDateStr(d);
  }, [rates?.minimum_duration_days]);

  // Form State
  const [startDate, setStartDate] = useState(todayStr);
  const [endDate, setEndDate] = useState(defaultEndStr);
  const [volumeCuft, setVolumeCuft] = useState(
    Math.min(50, Math.max(1, totalVolumeCuft))
  );
  const [areaSqft, setAreaSqft] = useState(
    Math.min(20, Math.max(1, totalAreaSqft))
  );
  const [customerNotes, setCustomerNotes] = useState('');

  // Live Quote & Availability State
  const [quote, setQuote] = useState<BookingQuote | null>(null);
  const [isCheckingQuote, setIsCheckingQuote] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);

  // Submission State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const minDurationDays = rates?.minimum_duration_days || 1;

  // Calculate rental days
  const rentalDays = useMemo(() => {
    if (!startDate || !endDate) return 0;
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (isNaN(start.getTime()) || isNaN(end.getTime()) || end < start) return 0;
    const diffTime = Math.abs(end.getTime() - start.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
  }, [startDate, endDate]);

  // Update quote when parameters change
  useEffect(() => {
    let isCancelled = false;

    if (!startDate || !endDate || startDate < todayStr || endDate < startDate) {
      setQuote(null);
      return;
    }

    const fetchQuote = async () => {
      setIsCheckingQuote(true);
      setQuoteError(null);

      const res = await bookingService.checkListingAvailability({
        listingId,
        startDate,
        endDate,
        volumeCuft,
        areaSqft,
      });

      if (!isCancelled) {
        if (res.quote) {
          setQuote(res.quote);
        } else {
          setQuoteError(res.error);
        }
        setIsCheckingQuote(false);
      }
    };

    fetchQuote();

    return () => {
      isCancelled = true;
    };
  }, [listingId, startDate, endDate, volumeCuft, areaSqft, todayStr]);

  // Duration Preset buttons
  const applyDurationPreset = (days: number) => {
    const start = new Date(startDate || todayStr);
    const end = new Date(start);
    end.setDate(start.getDate() + (days - 1));
    setEndDate(formatDateStr(end));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isAuthenticated) {
      navigate(`/login?redirect=/listings/${listingId}`);
      return;
    }

    if (startDate < todayStr) {
      setSubmitError('Start date cannot be in the past.');
      return;
    }

    if (endDate < startDate) {
      setSubmitError('End date must be on or after start date.');
      return;
    }

    if (rentalDays < minDurationDays) {
      setSubmitError(`Minimum rental duration for this space is ${minDurationDays} day(s).`);
      return;
    }

    if (volumeCuft > totalVolumeCuft) {
      setSubmitError(`Requested volume (${volumeCuft} cu.ft) exceeds listing capacity (${totalVolumeCuft} cu.ft).`);
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    const res = await bookingService.createBookingRequest({
      listingId,
      startDate,
      endDate,
      volumeCuft,
      areaSqft,
      customerNotes: customerNotes.trim() || null,
    });

    setIsSubmitting(false);

    if (res.booking) {
      navigate(`/bookings/${res.booking.id}/confirmation`);
    } else {
      setSubmitError(res.error || 'Failed to submit booking reservation request.');
    }
  };

  return (
    <div className="rounded-2xl border border-rose-100 bg-white p-6 shadow-sm">
      <div className="border-b border-gray-100 pb-4 mb-5">
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#780000]">
              Instant Reservation
            </span>
            <h3 className="text-lg font-bold text-gray-900">Reserve This Space</h3>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2.5 py-1 rounded-full font-medium">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Verified Listing</span>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Date Selection */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-gray-800">
            Storage Duration <span className="text-[#C1121F]">*</span>
          </label>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <span className="text-[10px] font-medium text-gray-500 mb-1 block">Check-in</span>
              <input
                type="date"
                min={todayStr}
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-gray-50/50 px-3 py-2 text-xs font-medium text-gray-900 focus:bg-white focus:border-[#780000] focus:ring-1 focus:ring-[#780000] outline-hidden transition-all"
                required
              />
            </div>
            <div>
              <span className="text-[10px] font-medium text-gray-500 mb-1 block">Check-out</span>
              <input
                type="date"
                min={startDate || todayStr}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-gray-50/50 px-3 py-2 text-xs font-medium text-gray-900 focus:bg-white focus:border-[#780000] focus:ring-1 focus:ring-[#780000] outline-hidden transition-all"
                required
              />
            </div>
          </div>

          {/* Quick preset chips */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-[10px] text-gray-400 font-medium mr-1">Quick:</span>
            {[
              { label: '7 Days', days: 7 },
              { label: '14 Days', days: 14 },
              { label: '1 Month', days: 30 },
              { label: '3 Months', days: 90 },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => applyDurationPreset(preset.days)}
                className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold transition-colors ${
                  rentalDays === preset.days
                    ? 'border-[#780000] bg-rose-50 text-[#780000]'
                    : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          {rentalDays > 0 && (
            <p className="text-[11px] text-gray-500 flex items-center gap-1">
              <Clock className="h-3 w-3 text-gray-400" />
              <span>
                Total duration:{' '}
                <strong className="text-gray-800 font-semibold">{rentalDays} day(s)</strong>
                {minDurationDays > 1 && ` (Minimum: ${minDurationDays} days)`}
              </span>
            </p>
          )}
        </div>

        {/* Space Capacity Requirements */}
        <div className="space-y-3 pt-1">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-gray-800">Space Allocation</label>
            <span className="text-[11px] text-gray-400">
              Max: {totalVolumeCuft} cu.ft / {totalAreaSqft} sq.ft
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <span className="text-[10px] font-medium text-gray-500 mb-1 block">Volume (cu.ft)</span>
              <div className="relative">
                <input
                  type="number"
                  min={1}
                  max={totalVolumeCuft}
                  value={volumeCuft}
                  onChange={(e) => setVolumeCuft(Math.max(1, Number(e.target.value)))}
                  className="w-full rounded-xl border border-gray-200 bg-gray-50/50 px-3 py-2 text-xs font-semibold text-gray-900 focus:bg-white focus:border-[#780000] focus:ring-1 focus:ring-[#780000] outline-hidden transition-all pr-12 font-mono"
                  required
                />
                <span className="absolute right-3 top-2.5 text-[10px] font-semibold text-gray-400">
                  cu.ft
                </span>
              </div>
            </div>

            <div>
              <span className="text-[10px] font-medium text-gray-500 mb-1 block">Area (sq.ft)</span>
              <div className="relative">
                <input
                  type="number"
                  min={1}
                  max={totalAreaSqft}
                  value={areaSqft}
                  onChange={(e) => setAreaSqft(Math.max(1, Number(e.target.value)))}
                  className="w-full rounded-xl border border-gray-200 bg-gray-50/50 px-3 py-2 text-xs font-semibold text-gray-900 focus:bg-white focus:border-[#780000] focus:ring-1 focus:ring-[#780000] outline-hidden transition-all pr-12 font-mono"
                  required
                />
                <span className="absolute right-3 top-2.5 text-[10px] font-semibold text-gray-400">
                  sq.ft
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Customer Notes */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-gray-800">
              Items to Store & Special Notes{' '}
              <span className="text-gray-400 font-normal">(Optional)</span>
            </label>
            <span className="text-[10px] text-gray-400">{customerNotes.length}/1000</span>
          </div>
          <textarea
            rows={2}
            maxLength={1000}
            value={customerNotes}
            onChange={(e) => setCustomerNotes(e.target.value)}
            placeholder="e.g. 5 medium cartons of household goods, luggage, furniture items..."
            className="w-full rounded-xl border border-gray-200 bg-gray-50/50 p-3 text-xs text-gray-800 placeholder-gray-400 focus:bg-white focus:border-[#780000] focus:ring-1 focus:ring-[#780000] outline-hidden transition-all"
          />
        </div>

        {/* Estimated Price Breakdown */}
        <div className="rounded-xl border border-rose-100 bg-rose-50/40 p-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs text-gray-600">
            <span>
              Base Storage ({rentalDays} {rentalDays === 1 ? 'day' : 'days'})
            </span>
            <span className="font-semibold text-gray-900 font-mono">
              {quote ? formatINR(quote.estimatedBasePaise) : '...'}
            </span>
          </div>

          {quote && quote.estimatedDepositPaise > 0 && (
            <div className="flex items-center justify-between text-xs text-gray-600">
              <span className="flex items-center gap-1">
                <span>Refundable Security Deposit</span>
                <span title="Returned upon checkout after item inspection">
                  <Info className="h-3 w-3 text-gray-400" />
                </span>
              </span>
              <span className="font-semibold text-gray-900 font-mono">
                {formatINR(quote.estimatedDepositPaise)}
              </span>
            </div>
          )}

          {quote && quote.estimatedTaxPaise > 0 && (
            <div className="flex items-center justify-between text-xs text-gray-600">
              <span>Platform Fee GST (18%)</span>
              <span className="font-semibold text-gray-900 font-mono">
                {formatINR(quote.estimatedTaxPaise)}
              </span>
            </div>
          )}

          <div className="border-t border-rose-200/60 pt-2.5 flex items-center justify-between">
            <div className="space-y-0.5">
              <span className="text-xs font-bold text-gray-900 block">Estimated Total</span>
              <span className="text-[10px] text-gray-500">Including all applicable taxes</span>
            </div>
            <div className="text-right">
              {isCheckingQuote ? (
                <div className="flex items-center gap-1.5 text-xs text-gray-400">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Calculating...</span>
                </div>
              ) : quote ? (
                <span className="text-lg font-black text-[#780000] font-mono">
                  {formatINR(quote.estimatedTotalPaise)}
                </span>
              ) : (
                <span className="text-xs text-gray-400">Enter dates</span>
              )}
            </div>
          </div>
        </div>

        {/* Deferred Payment Notice */}
        <div className="rounded-xl bg-amber-50 border border-amber-200/80 p-3 text-[11px] text-amber-900 space-y-1">
          <div className="flex items-center gap-1.5 font-bold">
            <Info className="h-3.5 w-3.5 text-amber-700 shrink-0" />
            <span>Deferred Payment Guarantee</span>
          </div>
          <p className="leading-relaxed text-amber-800/90 pl-5">
            Razorpay payment capture is deferred for this release. Your booking request will be sent to the host for acceptance without charging your card today.
          </p>
        </div>

        {/* Error Messages */}
        {submitError && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 flex items-start gap-2 text-xs text-[#C1121F]">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{submitError}</span>
          </div>
        )}

        {quoteError && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 flex items-start gap-2 text-xs text-[#C1121F]">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{quoteError}</span>
          </div>
        )}

        {/* Action Button */}
        {isAuthenticated ? (
          <button
            type="submit"
            disabled={isSubmitting || isCheckingQuote || (quote !== null && !quote.isAvailable)}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#780000] hover:bg-[#600000] px-6 py-3.5 text-sm font-bold text-white shadow-md transition-all disabled:opacity-50 hover:shadow-lg active:scale-[0.99]"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Submitting Reservation...</span>
              </>
            ) : (
              <>
                <Calendar className="h-4 w-4" />
                <span>Request Booking Reservation</span>
                <ArrowRight className="h-4 w-4 ml-1" />
              </>
            )}
          </button>
        ) : (
          <Link
            to={`/login?redirect=/listings/${listingId}`}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#780000] hover:bg-[#600000] px-6 py-3.5 text-sm font-bold text-white shadow-md transition-all hover:shadow-lg"
          >
            <LogIn className="h-4 w-4" />
            <span>Sign In to Request Booking</span>
          </Link>
        )}

        <p className="text-center text-[10px] text-gray-400">
          By requesting this reservation, you agree to KeepSpace Storage Terms and Host House Rules.
        </p>
      </form>
    </div>
  );
}
