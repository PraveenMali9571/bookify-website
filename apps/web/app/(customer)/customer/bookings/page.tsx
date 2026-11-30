'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ClayCard } from '@/components/ui/ClayCard';
import { ClayTable } from '@/components/ui/ClayTable';
import { ClayBadge } from '@/components/ui/ClayBadge';
import { ClayButton } from '@/components/ui/ClayButton';
import { customerGetTodayBookings } from '@/lib/api';

export default function CustomerDailyRegisterPage() {
  // Today's date in YYYY-MM-DD
  const [selectedDate, setSelectedDate] = useState(() => {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  });

  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');

  const fetchRegister = (date: string) => {
    setLoading(true);
    customerGetTodayBookings(undefined, date)
      .then((res: any) => {
        setBookings(res.data?.items || []);
      })
      .catch((err: any) => {
        console.error('Failed to load register:', err);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchRegister(selectedDate);
  }, [selectedDate]);

  const handleExportExcel = async () => {
    setExporting(true);
    setExportError('');

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';
      const response = await fetch(`${apiUrl}/customers/bookings/export/excel?date=${encodeURIComponent(selectedDate)}`, {
        credentials: 'include',
      });

      if (!response.ok) {
        const errJson = await response.json().catch(() => null);
        throw new Error(errJson?.error || `Export failed with status ${response.status}`);
      }

      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = `Bookify_Daily_Register_${selectedDate}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(downloadUrl);
    } catch (err: any) {
      setExportError(err.message || 'Failed to download Excel register');
    } finally {
      setExporting(false);
    }
  };

  const getStatusBadgeVariant = (st: string) => {
    switch (st) {
      case 'APPROVED':
      case 'PROCESSING':
        return 'gold';
      case 'DISPATCHED':
      case 'DELIVERED':
        return 'green';
      case 'REJECTED':
      case 'CANCELLED':
        return 'maroon';
      default:
        return 'amber';
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col items-center justify-between gap-4 text-center">
        <div className="text-center">
          <span className="text-[10px] font-black uppercase tracking-wider text-bookify-gold text-center block">
            DAILY DISPATCH LEDGER
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-bookify-maroon font-serif mt-0.5 text-center">
            Daily Booking Register
          </h1>
          <p className="text-xs text-stone-600 mt-0.5 text-center">
            Chronological sequential record (`#001`, `#002`...) partitioned by India Standard Time (Asia/Kolkata).
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Link href="/customer/book">
            <ClayButton variant="primary" size="sm">
              + Book Parcel
            </ClayButton>
          </Link>

          <ClayButton
            variant="gold"
            size="sm"
            onClick={handleExportExcel}
            isLoading={exporting}
            disabled={bookings.length === 0}
          >
            ⬇️ Download Today's Data (.xlsx)
          </ClayButton>

          <Link href={`/customer/shipment/print-all?date=${encodeURIComponent(selectedDate)}`}>
            <ClayButton
              variant="outline"
              size="sm"
              disabled={bookings.length === 0}
            >
              🖨️ Print All Daily Slips
            </ClayButton>
          </Link>
        </div>
      </div>

      {exportError && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold">
          {exportError}
        </div>
      )}

      {/* Date Filter & Stats Bar */}
      <ClayCard variant="flat" className="p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <label className="text-xs font-bold text-bookify-brown">Register Date (IST):</label>
          <input
            type="date"
            value={selectedDate}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSelectedDate(e.target.value)}
            className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-white border border-amber-200 text-stone-800 shadow-sm focus:outline-none focus:ring-1 focus:ring-bookify-maroon"
          />
          <button
            onClick={() =>
              setSelectedDate(
                new Intl.DateTimeFormat('en-CA', {
                  timeZone: 'Asia/Kolkata',
                  year: 'numeric',
                  month: '2-digit',
                  day: '2-digit',
                }).format(new Date())
              )
            }
            className="text-xs font-semibold text-bookify-maroon hover:underline"
          >
            Today
          </button>
        </div>

        <div className="text-xs text-stone-600">
          Total Bookings on Date:{' '}
          <strong className="font-mono text-bookify-maroon font-bold text-sm">
            {bookings.length}
          </strong>
        </div>
      </ClayCard>

      {/* Register Table */}
      <ClayTable
        headers={[
          'Parcel / Bag ID',
          'Recipient Details',
          'Destination',
          'Contents & Weight',
          'Payment Mode',
          'AWB / Carrier',
          'Status',
          'Action',
        ]}
      >
        {loading ? (
          <tr>
            <td colSpan={8} className="text-center py-10 text-xs text-stone-500">
              Loading daily register...
            </td>
          </tr>
        ) : bookings.length === 0 ? (
          <tr>
            <td colSpan={8} className="text-center py-10 text-xs text-stone-500">
              No consignments found for {selectedDate}. Choose another date or click "Book Parcel".
            </td>
          </tr>
        ) : (
          bookings.map((b: any) => (
            <tr key={b._id} className="hover:bg-amber-50/50 transition-colors">
              <td className="px-5 py-3.5 font-mono font-bold text-xs text-bookify-maroon whitespace-nowrap">
                {b.bookingId}
              </td>
              <td className="px-5 py-3.5 text-xs text-stone-800">
                <div className="font-semibold">{b.receiverAddress?.contactPerson}</div>
                <div className="font-mono text-stone-500 text-[11px]">{b.receiverAddress?.mobile}</div>
              </td>
              <td className="px-5 py-3.5 text-xs text-stone-600">
                <div>{b.receiverAddress?.city}, {b.receiverAddress?.state}</div>
                <div className="font-mono text-stone-400 text-[11px]">{b.receiverAddress?.pincode}</div>
              </td>
              <td className="px-5 py-3.5 text-xs text-stone-700">
                <div className="truncate max-w-xs">{b.parcel?.contentsDescription}</div>
                <div className="text-[11px] font-mono text-stone-500">
                  {b.parcel?.actualWeightKg} kg ({b.parcel?.lengthCm}×{b.parcel?.widthCm}×{b.parcel?.heightCm} cm)
                </div>
              </td>
              <td className="px-5 py-3.5 text-xs font-semibold whitespace-nowrap">
                {b.shipmentBilling?.paymentMode === 'COD' ? (
                  <span className="text-amber-800">COD ₹{b.shipmentBilling?.codAmount}</span>
                ) : (
                  <span className="text-emerald-800">PREPAID</span>
                )}
              </td>
              <td className="px-5 py-3.5 text-xs text-stone-600 whitespace-nowrap">
                {b.carrierTrackingNumber ? (
                  <div className="font-mono font-semibold text-bookify-maroon">{b.carrierTrackingNumber}</div>
                ) : (
                  <span className="text-stone-400 italic font-sans">Pending</span>
                )}
              </td>
              <td className="px-5 py-3.5 whitespace-nowrap">
                <ClayBadge variant={getStatusBadgeVariant(b.status)}>{b.status}</ClayBadge>
              </td>
              <td className="px-5 py-3.5 whitespace-nowrap">
                <Link href={`/customer/shipment/${b._id || b.bookingId}`}>
                  <span className="px-2.5 py-1 text-xs font-semibold rounded bg-amber-100 text-amber-900 hover:bg-amber-200 transition-colors inline-block cursor-pointer">
                    📄 Slip
                  </span>
                </Link>
              </td>
            </tr>
          ))
        )}
      </ClayTable>
    </div>
  );
}
