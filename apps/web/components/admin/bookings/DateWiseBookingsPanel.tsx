'use client';

import React, { useEffect, useRef, useState } from 'react';
import { IAdminDailyKpiSummary } from '@bookify/shared-types';
import { ClayCard } from '@/components/ui/ClayCard';
import { ClayBadge } from '@/components/ui/ClayBadge';
import { ClayStatCard } from '@/components/ui/ClayStatCard';
import { ClayButton } from '@/components/ui/ClayButton';
import { useLanguage } from '@/i18n/LanguageContext';
import { CompactFilterBar } from './CompactFilterBar';
import {
  Download,
  FileSpreadsheet,
  MessageCircle,
  Edit3,
  Truck,
  IndianRupee,
  Printer,
  CheckSquare,
  MoreVertical,
  ChevronDown,
  ChevronUp,
  ListFilter,
  Wallet,
  Package,
  Boxes,
  Clock,
  CheckCircle2,
} from 'lucide-react';

interface DateWiseBookingsPanelProps {
  customer: {
    _id: string;
    fullName: string;
    customerId?: string;
    mobile?: string;
  };
  dateKey: string;
  kpis: IAdminDailyKpiSummary | null;
  bookings: any[];
  loading: boolean;
  error: string;
  page: number;
  totalPages: number;
  total: number;
  statusFilter: string;
  pickupFilter: string;
  paymentFilter: string;
  search: string;
  onStatusFilterChange: (v: string) => void;
  onPickupFilterChange: (v: string) => void;
  onPaymentFilterChange: (v: string) => void;
  onSearchChange: (v: string) => void;
  onPageChange: (p: number) => void;
  onRefresh: () => void;
  onDownloadAllPdf: () => void;
  onDownloadExcel: () => void;
  onSendCustomerWhatsApp: () => void;
  onBulkAction: (bookingIds: string[], action: 'PICKUP' | 'STATUS') => void;
  onOpenForm: (bookingId: string) => void;
  onDownloadSinglePdf: (bookingId: string) => void;
  onPrintSlip: (booking: any) => void;
  onOpenPickupModal: (booking: any) => void;
  onOpenPaymentModal: (booking: any) => void;
  onOpenStatusModal: (booking: any) => void;
  onSendBookingWhatsApp: (booking: any) => void;
  exportingPdf?: boolean;
  exportingExcel?: boolean;
  embeddedInOverlay?: boolean;
}

export function DateWiseBookingsPanel({
  customer,
  dateKey,
  kpis,
  bookings,
  loading,
  error,
  page,
  totalPages,
  total,
  statusFilter,
  pickupFilter,
  paymentFilter,
  search,
  onStatusFilterChange,
  onPickupFilterChange,
  onPaymentFilterChange,
  onSearchChange,
  onPageChange,
  onRefresh,
  onDownloadAllPdf,
  onDownloadExcel,
  onSendCustomerWhatsApp,
  onBulkAction,
  onOpenForm,
  onDownloadSinglePdf,
  onPrintSlip,
  onOpenPickupModal,
  onOpenPaymentModal,
  onOpenStatusModal,
  onSendBookingWhatsApp,
  exportingPdf = false,
  exportingExcel = false,
  embeddedInOverlay = false,
}: DateWiseBookingsPanelProps) {
  const { language } = useLanguage();
  const isHi = language === 'hi';

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [expandedCards, setExpandedCards] = useState<Set<string>>(new Set());

  // Portal-free fixed-position contextual action menu so table overflow never clips it
  const [openMenu, setOpenMenu] = useState<{
    booking: any;
    top: number;
    right: number;
  } | null>(null);

  const listScrollRef = useRef<HTMLDivElement | null>(null);

  // Reset selection & scroll when date changes (NOTE: filter state is intentionally preserved)
  useEffect(() => {
    setSelectedIds(new Set());
    setOpenMenu(null);
    if (listScrollRef.current) {
      listScrollRef.current.scrollTop = 0;
    }
  }, [dateKey]);

  // Close action menu on outside click or Escape
  useEffect(() => {
    if (!openMenu) return;
    const handleClose = () => setOpenMenu(null);
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpenMenu(null);
      }
    };
    window.addEventListener('click', handleClose);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('click', handleClose);
      window.removeEventListener('keydown', handleKey);
    };
  }, [openMenu]);

  const toggleSelectAllVisible = () => {
    if (selectedIds.size === bookings.length && bookings.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(bookings.map((b) => b.bookingId)));
    }
  };

  const toggleRow = (bookingId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(bookingId)) next.delete(bookingId);
      else next.add(bookingId);
      return next;
    });
  };

  const toggleExpandCard = (bookingId: string) => {
    setExpandedCards((prev) => {
      const next = new Set(prev);
      if (next.has(bookingId)) next.delete(bookingId);
      else next.add(bookingId);
      return next;
    });
  };

  const openActionMenu = (e: React.MouseEvent<HTMLButtonElement>, booking: any) => {
    e.stopPropagation();
    if (openMenu?.booking?.bookingId === booking.bookingId) {
      setOpenMenu(null);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const menuHeight = 220;
    const top = spaceBelow < menuHeight ? Math.max(8, rect.top - menuHeight) : rect.bottom + 4;
    const right = Math.max(8, window.innerWidth - rect.right);
    setOpenMenu({ booking, top, right });
  };

  const getStatusBadge = (st: string) => {
    switch (st) {
      case 'PENDING_REVIEW':
        return 'amber';
      case 'APPROVED':
      case 'PROCESSING':
        return 'gold';
      case 'DISPATCHED':
      case 'IN_TRANSIT':
      case 'OUT_FOR_DELIVERY':
      case 'DELIVERED':
        return 'green';
      case 'REJECTED':
      case 'CANCELLED':
        return 'maroon';
      default:
        return 'slate';
    }
  };

  // Authoritative financial KPI formatting (never conflate missing charges with ₹0)
  const chargesValue = (() => {
    if (!kpis) return '—';
    if (kpis.knownTotalChargesInr === 0 && kpis.missingChargeRecords > 0) {
      return isHi ? 'दर्ज नहीं' : 'Not Recorded';
    }
    return `₹${kpis.knownTotalChargesInr.toLocaleString('en-IN')}${
      kpis.missingChargeRecords > 0 ? ' *' : ''
    }`;
  })();

  const receivedValue = (() => {
    if (!kpis) return '—';
    if (
      kpis.recordedAmountReceivedInr === 0 &&
      kpis.paidBookings === 0 &&
      (kpis.missingChargeRecords > 0 || kpis.unknownPaymentBookings > 0)
    ) {
      return isHi ? 'दर्ज नहीं' : 'Not Recorded';
    }
    return `₹${kpis.recordedAmountReceivedInr.toLocaleString('en-IN')}`;
  })();

  const outstandingValue = (() => {
    if (!kpis) return '—';
    if (
      kpis.knownOutstandingAmountInr === 0 &&
      kpis.pendingPaymentBookings === 0 &&
      kpis.unknownPaymentBookings > 0
    ) {
      return isHi ? 'दर्ज नहीं' : 'Not Recorded';
    }
    return `₹${kpis.knownOutstandingAmountInr.toLocaleString('en-IN')}`;
  })();

  return (
    <div className="space-y-2.5" ref={listScrollRef}>
      {/* Mobile-only compact date heading (Desktop overlay already shows it in sticky header) */}
      {!embeddedInOverlay && (
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-black text-bookify-maroon font-serif truncate">
            {customer.fullName} — {dateKey}
          </h3>
        </div>
      )}

      {/* 1. Compact Top KPI Grid: 3-col on mobile (3x2), 6-col single row on xl desktop */}
      {kpis && (
        <div className="grid grid-cols-3 xl:grid-cols-6 gap-2">
          <ClayStatCard
            compact
            icon={<Package />}
            title={isHi ? 'बुकिंग' : 'Bookings'}
            value={kpis.totalBookings}
            subtitle={
              kpis.cancelledOrRejectedCount > 0
                ? `${kpis.cancelledOrRejectedCount} inactive`
                : undefined
            }
          />
          <ClayStatCard
            compact
            icon={<Boxes />}
            title={isHi ? 'पार्सल' : 'Parcels'}
            value={kpis.totalParcels}
          />
          <ClayStatCard
            compact
            icon={<Clock />}
            title={isHi ? 'पिकअप' : 'Pickup Due'}
            value={kpis.pendingPickups}
            subtitle={`${kpis.completedPickups} done${
              kpis.unknownPickups > 0 ? ` · ${kpis.unknownPickups} unk` : ''
            }`}
          />
          <ClayStatCard
            compact
            icon={<IndianRupee />}
            title={isHi ? 'ज्ञात शुल्क' : 'Charges'}
            value={chargesValue}
            subtitle={
              kpis.missingChargeRecords > 0
                ? `${kpis.missingChargeRecords} missing`
                : undefined
            }
          />
          <ClayStatCard
            compact
            icon={<CheckCircle2 />}
            title={isHi ? 'प्राप्त' : 'Received'}
            value={receivedValue}
            subtitle={`${kpis.paidBookings} paid`}
          />
          <ClayStatCard
            compact
            icon={<Wallet />}
            title={isHi ? 'बकाया' : 'Outstanding'}
            value={outstandingValue}
            subtitle={`${kpis.pendingPaymentBookings} due${
              kpis.unknownPaymentBookings > 0 ? ` · ${kpis.unknownPaymentBookings} unk` : ''
            }`}
          />
        </div>
      )}

      {/* 2. Persistent Icon-Based Filter & Bulk Export Toolbar (Never remounts on loading/date change) */}
      <CompactFilterBar
        searchValue={search}
        searchPlaceholder="Booking ID, Receiver, AWB, PIN..."
        onSearchChange={onSearchChange}
        onRefresh={onRefresh}
        onResetAll={() => {
          onSearchChange('');
          onStatusFilterChange('');
          onPickupFilterChange('');
          onPaymentFilterChange('');
        }}
        filters={[
          {
            id: 'status',
            label: isHi ? 'स्थिति' : 'Status',
            value: statusFilter,
            defaultValue: '',
            icon: <ListFilter />,
            onChange: onStatusFilterChange,
            options: [
              { value: '', label: 'All Statuses' },
              { value: 'PENDING_REVIEW', label: 'Pending Review' },
              { value: 'APPROVED', label: 'Approved' },
              { value: 'PROCESSING', label: 'Processing' },
              { value: 'DISPATCHED', label: 'Dispatched' },
              { value: 'IN_TRANSIT', label: 'In Transit' },
              { value: 'DELIVERED', label: 'Delivered' },
              { value: 'REJECTED', label: 'Rejected' },
              { value: 'CANCELLED', label: 'Cancelled' },
            ],
          },
          {
            id: 'pickup',
            label: isHi ? 'पिकअप' : 'Pickup',
            value: pickupFilter,
            defaultValue: '',
            icon: <Truck />,
            onChange: onPickupFilterChange,
            options: [
              { value: '', label: 'All Pickups' },
              { value: 'PENDING', label: 'Pending Pickup' },
              { value: 'COMPLETED', label: 'Completed Pickup' },
              { value: 'UNKNOWN', label: 'Historical Unknown' },
            ],
          },
          {
            id: 'payment',
            label: isHi ? 'भुगतान' : 'Payment',
            value: paymentFilter,
            defaultValue: '',
            icon: <Wallet />,
            onChange: onPaymentFilterChange,
            options: [
              { value: '', label: 'All Payments' },
              { value: 'PENDING', label: 'Pending Payment' },
              { value: 'COMPLETED', label: 'Paid / Completed' },
              { value: 'UNKNOWN', label: 'Historical Unknown' },
            ],
          },
        ]}
        rightActions={
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onDownloadAllPdf}
              disabled={exportingPdf || (kpis?.totalBookings || 0) === 0}
              aria-label="Download all receipts PDF"
              title="Download All Receipts (PDF)"
              className="min-h-[36px] px-2.5 rounded-lg bg-bookify-maroon text-white text-xs font-bold inline-flex items-center gap-1.5 hover:bg-bookify-maroon-dark disabled:opacity-40"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">{exportingPdf ? 'PDF...' : 'PDF'}</span>
            </button>
            <button
              type="button"
              onClick={onDownloadExcel}
              disabled={exportingExcel || (kpis?.totalBookings || 0) === 0}
              aria-label="Download Excel spreadsheet"
              title="Download Excel (.xlsx)"
              className="min-h-[36px] px-2.5 rounded-lg bg-bookify-gold text-bookify-brown text-xs font-bold inline-flex items-center gap-1.5 hover:bg-bookify-gold-dark hover:text-white disabled:opacity-40"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">{exportingExcel ? 'XLSX...' : 'Excel'}</span>
            </button>
            <button
              type="button"
              onClick={onSendCustomerWhatsApp}
              aria-label="Send daily summary via WhatsApp"
              title="Send via WhatsApp"
              className="min-h-[36px] px-2 rounded-lg border border-amber-200 bg-white text-green-800 hover:bg-green-50 inline-flex items-center justify-center"
            >
              <MessageCircle className="w-3.5 h-3.5" />
            </button>
          </div>
        }
      />

      {/* Selected-Rows Bulk Mutation Bar */}
      {selectedIds.size > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 bg-bookify-cream border border-bookify-gold rounded-xl px-3 py-1.5 text-xs">
          <span className="font-bold text-bookify-maroon flex items-center gap-1.5">
            <CheckSquare className="w-3.5 h-3.5" />
            {selectedIds.size} selected
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <ClayButton
              variant="primary"
              size="sm"
              onClick={() => onBulkAction(Array.from(selectedIds), 'PICKUP')}
            >
              Mark Pickups Done
            </ClayButton>
            <ClayButton
              variant="gold"
              size="sm"
              onClick={() => onBulkAction(Array.from(selectedIds), 'STATUS')}
            >
              Bulk Status
            </ClayButton>
            <ClayButton variant="ghost" size="sm" onClick={() => setSelectedIds(new Set())}>
              Clear
            </ClayButton>
          </div>
        </div>
      )}

      {error && (
        <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700 flex items-center justify-between gap-2">
          <span>{error}</span>
          <ClayButton size="sm" variant="outline" onClick={onRefresh}>
            Retry
          </ClayButton>
        </div>
      )}

      {/* 3. Main Booking Records */}
      {loading ? (
        <div className="space-y-2 py-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-14 rounded-xl bg-white/80 border border-amber-200/70 animate-pulse"
            />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <ClayCard variant="flat" className="!p-6 text-center">
          <p className="text-xs font-bold text-bookify-maroon">
            {isHi ? `${dateKey} को कोई बुकिंग नहीं मिली` : `No bookings on ${dateKey}`}
          </p>
        </ClayCard>
      ) : (
        <>
          {/* Desktop Compact Table */}
          <div className="hidden lg:block rounded-xl border border-amber-200/80 bg-white shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-bookify-brown border-collapse">
                <thead className="bg-bookify-cream text-bookify-maroon font-bold text-[10px] uppercase tracking-wider border-b border-amber-200 sticky top-0 z-10">
                  <tr>
                    <th className="px-2.5 py-2 w-8 text-center">
                      <input
                        type="checkbox"
                        checked={selectedIds.size === bookings.length && bookings.length > 0}
                        onChange={toggleSelectAllVisible}
                        aria-label="Select all visible bookings"
                        className="w-3.5 h-3.5 accent-bookify-maroon cursor-pointer"
                      />
                    </th>
                    <th className="px-2.5 py-2 whitespace-nowrap">Booking</th>
                    <th className="px-2.5 py-2">Receiver</th>
                    <th className="px-2.5 py-2 whitespace-nowrap">Parcel</th>
                    <th className="px-2.5 py-2 whitespace-nowrap">Status</th>
                    <th className="px-2.5 py-2 whitespace-nowrap">Pickup</th>
                    <th className="px-2.5 py-2 whitespace-nowrap">Payment</th>
                    <th className="px-2.5 py-2 text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-amber-100">
                  {bookings.map((b) => {
                    const isSelected = selectedIds.has(b.bookingId);
                    const pickupSt = b.pickup?.status || 'UNKNOWN';
                    const paymentSt = b.payment?.status || 'UNKNOWN';

                    return (
                      <tr key={b.bookingId} className="hover:bg-amber-50/50 transition-colors align-middle">
                        <td className="px-2.5 py-2 text-center">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleRow(b.bookingId)}
                            aria-label={`Select booking ${b.bookingId}`}
                            className="w-3.5 h-3.5 accent-bookify-maroon cursor-pointer"
                          />
                        </td>
                        <td className="px-2.5 py-2 whitespace-nowrap">
                          <p className="font-mono font-bold text-bookify-maroon leading-tight">
                            {b.bookingId}
                          </p>
                          <p className="text-[10px] text-stone-500 leading-tight">
                            {b.dailySerial ? `#${String(b.dailySerial).padStart(3, '0')} · ` : ''}
                            {new Date(b.createdAt).toLocaleTimeString('en-IN', {
                              timeZone: 'Asia/Kolkata',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </p>
                        </td>
                        <td className="px-2.5 py-2 max-w-[200px]">
                          <p className="font-bold text-stone-800 truncate leading-tight">
                            {b.receiverAddress?.contactPerson} ·{' '}
                            <span className="font-mono font-normal text-stone-600">
                              {b.receiverAddress?.mobile}
                            </span>
                          </p>
                          <p
                            className="text-[10px] text-stone-500 truncate leading-tight"
                            title={`${b.receiverAddress?.addressLine1 || ''}, ${b.receiverAddress?.city || ''} - ${b.receiverAddress?.pincode || ''}`}
                          >
                            {b.receiverAddress?.addressLine1}, {b.receiverAddress?.city} -{' '}
                            {b.receiverAddress?.pincode}
                          </p>
                        </td>
                        <td className="px-2.5 py-2 whitespace-nowrap">
                          <p className="font-semibold leading-tight">
                            {b.parcel?.parcelType} · {b.shipmentBilling?.boxesCount || 1}b ·{' '}
                            {b.parcel?.chargeableWeightKg || b.parcel?.actualWeightKg}kg
                          </p>
                          <p className="text-[10px] text-stone-500 truncate max-w-[140px] leading-tight">
                            {b.assignedCarrier || 'Unassigned'}
                            {b.carrierTrackingNumber ? ` · ${b.carrierTrackingNumber}` : ''}
                          </p>
                        </td>
                        <td className="px-2.5 py-2 whitespace-nowrap">
                          <ClayBadge variant={getStatusBadge(b.status) as any}>{b.status}</ClayBadge>
                        </td>
                        <td className="px-2.5 py-2 whitespace-nowrap">
                          <ClayBadge
                            variant={
                              pickupSt === 'COMPLETED'
                                ? 'green'
                                : pickupSt === 'PENDING'
                                ? 'amber'
                                : 'slate'
                            }
                          >
                            {pickupSt}
                          </ClayBadge>
                        </td>
                        <td className="px-2.5 py-2 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <ClayBadge
                              variant={
                                paymentSt === 'COMPLETED'
                                  ? 'green'
                                  : paymentSt === 'PENDING'
                                  ? 'gold'
                                  : 'slate'
                              }
                            >
                              {paymentSt}
                            </ClayBadge>
                            <span className="text-[11px] font-mono font-bold text-stone-700">
                              {typeof b.finalPriceInr === 'number'
                                ? `₹${b.finalPriceInr.toLocaleString('en-IN')}`
                                : '—'}
                            </span>
                          </div>
                        </td>
                        <td className="px-2.5 py-2 whitespace-nowrap text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onOpenForm(b.bookingId)}
                              className="px-2 py-1 rounded-lg bg-bookify-cream border border-amber-300 text-bookify-maroon font-bold hover:bg-amber-100 inline-flex items-center gap-1"
                              title="Open Prefilled Booking Form"
                            >
                              <Edit3 className="w-3 h-3" />
                              <span>{isHi ? 'फॉर्म' : 'Form'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={(e) => openActionMenu(e, b)}
                              aria-label={`More actions for ${b.bookingId}`}
                              aria-expanded={openMenu?.booking?.bookingId === b.bookingId}
                              className="p-1.5 rounded-lg border border-amber-200 bg-white text-bookify-brown hover:bg-amber-50"
                              title="More actions"
                            >
                              <MoreVertical className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile & Narrow Tablet Compact Card Layout */}
          <div className="lg:hidden space-y-2.5">
            {bookings.map((b) => {
              const pickupSt = b.pickup?.status || 'UNKNOWN';
              const paymentSt = b.payment?.status || 'UNKNOWN';
              const isExpanded = expandedCards.has(b.bookingId);

              return (
                <ClayCard key={b.bookingId} variant="flat" className="!p-3 space-y-2 text-xs">
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0">
                      <input
                        type="checkbox"
                        checked={selectedIds.has(b.bookingId)}
                        onChange={() => toggleRow(b.bookingId)}
                        aria-label={`Select booking ${b.bookingId}`}
                        className="w-4 h-4 mt-0.5 accent-bookify-maroon shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="font-mono font-bold text-bookify-maroon break-all leading-tight">
                          {b.bookingId}
                        </p>
                        <p className="text-[11px] text-stone-500">
                          {b.dailySerial ? `#${String(b.dailySerial).padStart(3, '0')} · ` : ''}
                          {new Date(b.createdAt).toLocaleTimeString('en-IN', {
                            timeZone: 'Asia/Kolkata',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <ClayBadge variant={getStatusBadge(b.status) as any}>{b.status}</ClayBadge>
                      <button
                        type="button"
                        onClick={(e) => openActionMenu(e, b)}
                        aria-label={`More actions for ${b.bookingId}`}
                        className="p-2 rounded-lg border border-amber-200 bg-white text-bookify-brown hover:bg-amber-50 min-w-[38px] min-h-[38px] flex items-center justify-center"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Receiver */}
                  <div className="bg-bookify-cream/50 rounded-lg px-2.5 py-2 border border-amber-100">
                    <p className="font-bold text-stone-800 leading-tight">
                      {b.receiverAddress?.contactPerson} ·{' '}
                      <span className="font-mono font-normal text-stone-600">
                        {b.receiverAddress?.mobile}
                      </span>
                    </p>
                    <p className="text-[11px] text-stone-600 leading-snug break-words mt-0.5">
                      {b.receiverAddress?.addressLine1}, {b.receiverAddress?.city} -{' '}
                      {b.receiverAddress?.pincode}
                    </p>
                  </div>

                  {/* Compact Status & Parcel Row */}
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <ClayBadge
                        variant={
                          pickupSt === 'COMPLETED'
                            ? 'green'
                            : pickupSt === 'PENDING'
                            ? 'amber'
                            : 'slate'
                        }
                      >
                        P: {pickupSt}
                      </ClayBadge>
                      <ClayBadge
                        variant={
                          paymentSt === 'COMPLETED'
                            ? 'green'
                            : paymentSt === 'PENDING'
                            ? 'gold'
                            : 'slate'
                        }
                      >
                        $: {paymentSt}
                      </ClayBadge>
                    </div>
                    <span className="font-mono text-[11px] font-bold text-bookify-maroon">
                      {b.shipmentBilling?.boxesCount || 1}b ·{' '}
                      {b.parcel?.chargeableWeightKg || b.parcel?.actualWeightKg}kg ·{' '}
                      {typeof b.finalPriceInr === 'number'
                        ? `₹${b.finalPriceInr.toLocaleString('en-IN')}`
                        : 'Not Recorded'}
                    </span>
                  </div>

                  {/* Expandable Details */}
                  {isExpanded && (
                    <div className="pt-2 border-t border-amber-100 text-[11px] text-stone-600 space-y-1">
                      <p>
                        <strong>Contents:</strong> {b.parcel?.contentsDescription}
                      </p>
                      <p>
                        <strong>Dimensions:</strong> {b.parcel?.lengthCm}×{b.parcel?.widthCm}×
                        {b.parcel?.heightCm} cm
                      </p>
                      <p>
                        <strong>Carrier / AWB:</strong> {b.assignedCarrier || 'Unassigned'} ·{' '}
                        {b.carrierTrackingNumber || 'No AWB'}
                      </p>
                      {b.pickup?.completedAt && (
                        <p>
                          <strong>Picked Up:</strong>{' '}
                          {new Date(b.pickup.completedAt).toLocaleString('en-IN')}
                        </p>
                      )}
                      {b.payment?.completedAt && (
                        <p>
                          <strong>Paid At:</strong>{' '}
                          {new Date(b.payment.completedAt).toLocaleString('en-IN')} (
                          {b.payment.mode || 'N/A'})
                        </p>
                      )}
                    </div>
                  )}

                  {/* Quick Actions */}
                  <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-amber-100">
                    <div className="flex flex-wrap gap-1.5">
                      <ClayButton
                        size="sm"
                        variant="outline"
                        onClick={() => onOpenForm(b.bookingId)}
                      >
                        Form
                      </ClayButton>
                      <ClayButton
                        size="sm"
                        variant="outline"
                        onClick={() => onOpenPickupModal(b)}
                      >
                        Pickup
                      </ClayButton>
                      <ClayButton
                        size="sm"
                        variant="outline"
                        onClick={() => onOpenPaymentModal(b)}
                      >
                        Pay
                      </ClayButton>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleExpandCard(b.bookingId)}
                      className="text-[11px] font-bold text-bookify-maroon inline-flex items-center gap-0.5 py-1.5 px-2"
                    >
                      {isExpanded ? (
                        <>
                          Less <ChevronUp className="w-3.5 h-3.5" />
                        </>
                      ) : (
                        <>
                          Details <ChevronDown className="w-3.5 h-3.5" />
                        </>
                      )}
                    </button>
                  </div>
                </ClayCard>
              );
            })}
          </div>
        </>
      )}

      {/* Fixed Contextual Action Menu */}
      {openMenu && (
        <div
          role="menu"
          onClick={(e) => e.stopPropagation()}
          style={{ top: openMenu.top, right: openMenu.right }}
          className="fixed z-50 w-48 rounded-xl bg-white border border-amber-200 shadow-xl py-1.5 text-xs text-bookify-brown"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              const b = openMenu.booking;
              setOpenMenu(null);
              onOpenPickupModal(b);
            }}
            className="w-full px-3 py-2 text-left hover:bg-amber-50 flex items-center gap-2 font-semibold"
          >
            <Truck className="w-3.5 h-3.5 text-amber-700" /> Manage Pickup
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              const b = openMenu.booking;
              setOpenMenu(null);
              onOpenPaymentModal(b);
            }}
            className="w-full px-3 py-2 text-left hover:bg-amber-50 flex items-center gap-2 font-semibold"
          >
            <IndianRupee className="w-3.5 h-3.5 text-emerald-700" /> Record Payment
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              const b = openMenu.booking;
              setOpenMenu(null);
              onOpenStatusModal(b);
            }}
            className="w-full px-3 py-2 text-left hover:bg-amber-50 flex items-center gap-2 font-semibold"
          >
            <Edit3 className="w-3.5 h-3.5 text-bookify-maroon" /> Update Status & AWB
          </button>
          <div className="my-1 border-t border-amber-100" />
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              const id = openMenu.booking.bookingId;
              setOpenMenu(null);
              onDownloadSinglePdf(id);
            }}
            className="w-full px-3 py-2 text-left hover:bg-amber-50 flex items-center gap-2 font-semibold"
          >
            <Download className="w-3.5 h-3.5" /> Download PDF
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              const b = openMenu.booking;
              setOpenMenu(null);
              onPrintSlip(b);
            }}
            className="w-full px-3 py-2 text-left hover:bg-amber-50 flex items-center gap-2 font-semibold"
          >
            <Printer className="w-3.5 h-3.5" /> Print Receipt
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              const b = openMenu.booking;
              setOpenMenu(null);
              onSendBookingWhatsApp(b);
            }}
            className="w-full px-3 py-2 text-left hover:bg-green-50 text-green-800 flex items-center gap-2 font-semibold"
          >
            <MessageCircle className="w-3.5 h-3.5" /> Send via WhatsApp
          </button>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-600 pt-1">
          <span>
            Page <strong>{page}</strong> / <strong>{totalPages}</strong> ({total})
          </span>
          <div className="flex items-center gap-1.5">
            <ClayButton
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
            >
              Prev
            </ClayButton>
            <ClayButton
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
            >
              Next
            </ClayButton>
          </div>
        </div>
      )}
    </div>
  );
}
