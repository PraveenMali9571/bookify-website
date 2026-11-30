'use client';

import React, { useState } from 'react';
import { IAdminDailyKpiSummary } from '@bookify/shared-types';
import { ClayCard } from '@/components/ui/ClayCard';
import { ClayBadge } from '@/components/ui/ClayBadge';
import { ClayStatCard } from '@/components/ui/ClayStatCard';
import { ClayButton } from '@/components/ui/ClayButton';
import { ClayTable } from '@/components/ui/ClayTable';
import { ClayInput } from '@/components/ui/ClayInput';
import { ClaySelect } from '@/components/ui/ClaySelect';
import {
  Download,
  FileSpreadsheet,
  MessageCircle,
  RefreshCw,
  Edit3,
  Truck,
  IndianRupee,
  Printer,
  CheckSquare,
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
}: DateWiseBookingsPanelProps) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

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

  return (
    <div className="space-y-4">
      {/* Workspace Header & Bulk Action Toolbar */}
      <ClayCard variant="flat" className="p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-bookify-gold">
              DATE-WISE BOOKING WORKSPACE · IST
            </span>
            <h3 className="text-lg sm:text-xl font-black text-bookify-maroon font-serif">
              {customer.fullName} — {dateKey}
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <ClayButton
              variant="primary"
              size="sm"
              onClick={onDownloadAllPdf}
              isLoading={exportingPdf}
              disabled={(kpis?.totalBookings || 0) === 0}
              className="flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              Download All Receipts (PDF)
            </ClayButton>

            <ClayButton
              variant="gold"
              size="sm"
              onClick={onDownloadExcel}
              isLoading={exportingExcel}
              disabled={(kpis?.totalBookings || 0) === 0}
              className="flex items-center gap-1.5"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Download Excel (.xlsx)
            </ClayButton>

            <ClayButton
              variant="outline"
              size="sm"
              onClick={onSendCustomerWhatsApp}
              className="flex items-center gap-1.5"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              Send via WhatsApp
            </ClayButton>

            <ClayButton
              variant="ghost"
              size="sm"
              onClick={onRefresh}
              className="flex items-center gap-1.5"
              aria-label="Refresh date bookings"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh
            </ClayButton>
          </div>
        </div>

        {/* Daily KPI Summary (Calculated from entire date set, never single page) */}
        {kpis && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-amber-200/70">
            <ClayStatCard
              title="Bookings / Parcels"
              value={`${kpis.totalBookings} / ${kpis.totalParcels}`}
              subtitle={
                kpis.cancelledOrRejectedCount > 0
                  ? `${kpis.cancelledOrRejectedCount} cancelled/rejected`
                  : 'Active consignments'
              }
            />
            <ClayStatCard
              title="Pickups"
              value={`${kpis.completedPickups} Done · ${kpis.pendingPickups} Due`}
              subtitle={
                kpis.unknownPickups > 0
                  ? `${kpis.unknownPickups} historical unknown`
                  : 'All pickups tracked'
              }
            />
            <ClayStatCard
              title="Known Charges / Received"
              value={`₹${kpis.knownTotalChargesInr.toLocaleString('en-IN')} / ₹${kpis.recordedAmountReceivedInr.toLocaleString('en-IN')}`}
              subtitle={
                kpis.missingChargeRecords > 0
                  ? `${kpis.missingChargeRecords} missing charge(s)`
                  : 'All charges recorded'
              }
            />
            <ClayStatCard
              title="Known Outstanding"
              value={`₹${kpis.knownOutstandingAmountInr.toLocaleString('en-IN')}`}
              subtitle={`${kpis.paidBookings} paid · ${kpis.pendingPaymentBookings} unpaid · ${kpis.unknownPaymentBookings} unknown`}
            />
          </div>
        )}

        {/* Date Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2 border-t border-amber-200/70">
          <ClayInput
            label="Search Date Bookings"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Booking ID, Receiver, AWB, PIN..."
          />
          <ClaySelect
            label="Booking Status"
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value)}
            options={[
              { value: '', label: 'All Statuses' },
              { value: 'PENDING_REVIEW', label: 'Pending Review' },
              { value: 'APPROVED', label: 'Approved' },
              { value: 'PROCESSING', label: 'Processing' },
              { value: 'DISPATCHED', label: 'Dispatched' },
              { value: 'IN_TRANSIT', label: 'In Transit' },
              { value: 'DELIVERED', label: 'Delivered' },
              { value: 'REJECTED', label: 'Rejected' },
              { value: 'CANCELLED', label: 'Cancelled' },
            ]}
          />
          <ClaySelect
            label="Pickup State"
            value={pickupFilter}
            onChange={(e) => onPickupFilterChange(e.target.value)}
            options={[
              { value: '', label: 'All Pickups' },
              { value: 'PENDING', label: 'Pending Pickup' },
              { value: 'COMPLETED', label: 'Completed Pickup' },
              { value: 'UNKNOWN', label: 'Historical Unknown' },
            ]}
          />
          <ClaySelect
            label="Payment State"
            value={paymentFilter}
            onChange={(e) => onPaymentFilterChange(e.target.value)}
            options={[
              { value: '', label: 'All Payments' },
              { value: 'PENDING', label: 'Pending Payment' },
              { value: 'COMPLETED', label: 'Paid / Completed' },
              { value: 'UNKNOWN', label: 'Historical Unknown' },
            ]}
          />
        </div>

        {/* Selected-Rows Bulk Mutation Bar */}
        {selectedIds.size > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 bg-bookify-cream border border-bookify-gold rounded-xl px-4 py-2.5 text-xs">
            <span className="font-bold text-bookify-maroon flex items-center gap-1.5">
              <CheckSquare className="w-4 h-4" />
              {selectedIds.size} booking(s) selected on this page
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <ClayButton
                variant="primary"
                size="sm"
                onClick={() => onBulkAction(Array.from(selectedIds), 'PICKUP')}
              >
                Mark Selected Pickups Completed
              </ClayButton>
              <ClayButton
                variant="gold"
                size="sm"
                onClick={() => onBulkAction(Array.from(selectedIds), 'STATUS')}
              >
                Bulk Update Status
              </ClayButton>
              <ClayButton
                variant="ghost"
                size="sm"
                onClick={() => setSelectedIds(new Set())}
              >
                Clear
              </ClayButton>
            </div>
          </div>
        )}
      </ClayCard>

      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
          {error}
        </div>
      )}

      {/* Date-Wise Booking Records Table (Desktop) + Cards (Mobile) */}
      {loading ? (
        <div className="py-12 text-center text-xs font-semibold text-stone-500">
          Loading bookings for {dateKey}...
        </div>
      ) : bookings.length === 0 ? (
        <ClayCard variant="flat" className="p-10 text-center space-y-2">
          <p className="text-sm font-bold text-bookify-maroon">
            No bookings recorded on {dateKey}
          </p>
          <p className="text-xs text-stone-500">
            Select another date on the calendar or adjust your date filters.
          </p>
        </ClayCard>
      ) : (
        <>
          {/* Desktop Table (Sender address intentionally omitted from default list per spec) */}
          <div className="hidden lg:block">
            <ClayTable
              headers={[
                'Select',
                'Booking & Serial',
                'Receiver Details',
                'Parcel & Weight',
                'Carrier / AWB',
                'Status',
                'Pickup',
                'Payment & Charge',
                'Actions',
              ]}
            >
              {bookings.map((b) => {
                const isSelected = selectedIds.has(b.bookingId);
                const pickupSt = b.pickup?.status || 'UNKNOWN';
                const paymentSt = b.payment?.status || 'UNKNOWN';

                return (
                  <tr key={b.bookingId} className="hover:bg-amber-50/50 transition-colors text-left">
                    <td className="px-4 py-3 text-center">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleRow(b.bookingId)}
                        aria-label={`Select booking ${b.bookingId}`}
                        className="w-4 h-4 accent-bookify-maroon cursor-pointer"
                      />
                    </td>
                    <td className="px-4 py-3 text-xs whitespace-nowrap">
                      <p className="font-mono font-bold text-bookify-maroon">{b.bookingId}</p>
                      <p className="text-[11px] text-stone-500">
                        {b.dailySerial ? `#${String(b.dailySerial).padStart(3, '0')} · ` : ''}
                        {new Date(b.createdAt).toLocaleTimeString('en-IN', {
                          timeZone: 'Asia/Kolkata',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs max-w-[240px]">
                      <p className="font-bold text-stone-800">{b.receiverAddress?.contactPerson}</p>
                      <p className="font-mono text-[11px] text-stone-600">
                        {b.receiverAddress?.mobile}
                      </p>
                      <p className="text-[11px] text-stone-500 leading-snug">
                        {b.receiverAddress?.addressLine1}
                        {b.receiverAddress?.addressLine2 ? `, ${b.receiverAddress.addressLine2}` : ''},{' '}
                        {b.receiverAddress?.city}, {b.receiverAddress?.state} -{' '}
                        {b.receiverAddress?.pincode}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs whitespace-nowrap">
                      <p className="font-semibold">
                        {b.parcel?.parcelType} · {b.shipmentBilling?.boxesCount || 1} box(es)
                      </p>
                      <p className="text-[11px] text-stone-500">
                        Act: {b.parcel?.actualWeightKg}kg · Chg: {b.parcel?.chargeableWeightKg || b.parcel?.actualWeightKg}kg
                      </p>
                      <p className="text-[11px] text-stone-400 truncate max-w-[160px]">
                        {b.parcel?.contentsDescription}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs whitespace-nowrap">
                      <p className="font-semibold">{b.assignedCarrier || 'Unassigned'}</p>
                      <p className="font-mono text-[11px] text-stone-500">
                        {b.carrierTrackingNumber || 'No AWB'}
                      </p>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <ClayBadge variant={getStatusBadge(b.status) as any}>{b.status}</ClayBadge>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-xs">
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
                    <td className="px-4 py-3 whitespace-nowrap text-xs">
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
                      <p className="text-[11px] font-mono text-stone-600 mt-1">
                        {typeof b.finalPriceInr === 'number'
                          ? `₹${b.finalPriceInr.toLocaleString('en-IN')}`
                          : 'Charge: Not Recorded'}
                      </p>
                      <p className="text-[10px] text-stone-400">
                        Intent: {b.shipmentBilling?.paymentMode || 'PREPAID'}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs whitespace-nowrap">
                      <div className="flex flex-wrap gap-1.5 max-w-[200px]">
                        <button
                          type="button"
                          onClick={() => onOpenForm(b.bookingId)}
                          className="px-2 py-1 rounded-lg bg-bookify-cream border border-amber-300 text-bookify-maroon font-semibold hover:bg-amber-100 inline-flex items-center gap-1"
                          title="Open Prefilled Form"
                        >
                          <Edit3 className="w-3 h-3" /> Form
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenPickupModal(b)}
                          className="px-2 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 font-semibold hover:bg-amber-100 inline-flex items-center gap-1"
                          title="Manage Pickup"
                        >
                          <Truck className="w-3 h-3" /> Pickup
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenPaymentModal(b)}
                          className="px-2 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 font-semibold hover:bg-emerald-100 inline-flex items-center gap-1"
                          title="Record Payment"
                        >
                          <IndianRupee className="w-3 h-3" /> Pay
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenStatusModal(b)}
                          className="px-2 py-1 rounded-lg bg-stone-100 border border-stone-200 text-stone-800 font-semibold hover:bg-stone-200"
                          title="Update Status & AWB"
                        >
                          Status
                        </button>
                        <button
                          type="button"
                          onClick={() => onDownloadSinglePdf(b.bookingId)}
                          className="px-2 py-1 rounded-lg bg-white border border-stone-300 text-stone-800 font-semibold hover:bg-stone-50 inline-flex items-center gap-1"
                          title="Download PDF Receipt"
                        >
                          <Download className="w-3 h-3" /> PDF
                        </button>
                        <button
                          type="button"
                          onClick={() => onPrintSlip(b)}
                          className="px-2 py-1 rounded-lg bg-white border border-stone-300 text-stone-800 font-semibold hover:bg-stone-50 inline-flex items-center gap-1"
                          title="Print Slip"
                        >
                          <Printer className="w-3 h-3" /> Print
                        </button>
                        <button
                          type="button"
                          onClick={() => onSendBookingWhatsApp(b)}
                          className="px-2 py-1 rounded-lg bg-green-50 border border-green-200 text-green-800 font-semibold hover:bg-green-100 inline-flex items-center gap-1"
                          title="WhatsApp Click-to-Chat"
                        >
                          <MessageCircle className="w-3 h-3" /> WA
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </ClayTable>
            <div className="mt-2 flex items-center gap-2 text-xs text-stone-600">
              <button
                type="button"
                onClick={toggleSelectAllVisible}
                className="underline font-semibold text-bookify-maroon"
              >
                {selectedIds.size === bookings.length ? 'Deselect all visible' : 'Select all visible on page'}
              </button>
            </div>
          </div>

          {/* Mobile/Tablet Card Layout */}
          <div className="lg:hidden space-y-3">
            {bookings.map((b) => {
              const pickupSt = b.pickup?.status || 'UNKNOWN';
              const paymentSt = b.payment?.status || 'UNKNOWN';
              return (
                <ClayCard key={b.bookingId} variant="flat" className="p-4 space-y-3 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={selectedIds.has(b.bookingId)}
                        onChange={() => toggleRow(b.bookingId)}
                        aria-label={`Select booking ${b.bookingId}`}
                        className="w-4 h-4 accent-bookify-maroon"
                      />
                      <div>
                        <p className="font-mono font-bold text-bookify-maroon">{b.bookingId}</p>
                        <p className="text-[11px] text-stone-500">
                          {b.receiverAddress?.contactPerson} · {b.receiverAddress?.mobile}
                        </p>
                      </div>
                    </div>
                    <ClayBadge variant={getStatusBadge(b.status) as any}>{b.status}</ClayBadge>
                  </div>

                  <p className="text-[11px] text-stone-600">
                    {b.receiverAddress?.addressLine1}, {b.receiverAddress?.city} -{' '}
                    {b.receiverAddress?.pincode}
                  </p>

                  <div className="flex flex-wrap gap-2">
                    <ClayBadge variant={pickupSt === 'COMPLETED' ? 'green' : pickupSt === 'PENDING' ? 'amber' : 'slate'}>
                      Pickup: {pickupSt}
                    </ClayBadge>
                    <ClayBadge variant={paymentSt === 'COMPLETED' ? 'green' : paymentSt === 'PENDING' ? 'gold' : 'slate'}>
                      Pay: {paymentSt}
                    </ClayBadge>
                    <span className="font-mono text-[11px] text-stone-700">
                      {typeof b.finalPriceInr === 'number' ? `₹${b.finalPriceInr}` : 'Charge: Not Recorded'}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-2 border-t border-amber-100">
                    <ClayButton size="sm" variant="outline" onClick={() => onOpenForm(b.bookingId)}>
                      Form
                    </ClayButton>
                    <ClayButton size="sm" variant="outline" onClick={() => onOpenPickupModal(b)}>
                      Pickup
                    </ClayButton>
                    <ClayButton size="sm" variant="outline" onClick={() => onOpenPaymentModal(b)}>
                      Payment
                    </ClayButton>
                    <ClayButton size="sm" variant="outline" onClick={() => onDownloadSinglePdf(b.bookingId)}>
                      PDF
                    </ClayButton>
                    <ClayButton size="sm" variant="outline" onClick={() => onSendBookingWhatsApp(b)}>
                      WhatsApp
                    </ClayButton>
                  </div>
                </ClayCard>
              );
            })}
          </div>
        </>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-stone-600 pt-2">
          <span>
            Page <strong>{page}</strong> of <strong>{totalPages}</strong> ({total} bookings on {dateKey})
          </span>
          <div className="flex items-center gap-2">
            <ClayButton
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
            >
              Previous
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
