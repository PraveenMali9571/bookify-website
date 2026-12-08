'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ClayCard } from '@/components/ui/ClayCard';
import { ClayTable } from '@/components/ui/ClayTable';
import { ClayBadge } from '@/components/ui/ClayBadge';
import { ClayButton } from '@/components/ui/ClayButton';
import { ClayStatCard } from '@/components/ui/ClayStatCard';
import { CompactFilterBar } from '@/components/admin/bookings/CompactFilterBar';
import { customerGetTodayBookings } from '@/lib/api';
import { useLanguage } from '@/i18n/LanguageContext';
import {
  Package,
  Boxes,
  Scale,
  PackagePlus,
  FileSpreadsheet,
  Printer,
  FileText,
  ListFilter,
  MapPin,
  Phone,
  Truck,
} from 'lucide-react';

function getTodayIstDate() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export default function CustomerDailyRegisterPage() {
  const { language } = useLanguage();
  const isHi = language === 'hi';

  const [selectedDate, setSelectedDate] = useState(getTodayIstDate);
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');

  // Client-side search & status filter (preserved across date changes & refreshes)
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const fetchRegister = useCallback((date: string) => {
    setLoading(true);
    setLoadError('');
    customerGetTodayBookings(undefined, date)
      .then((res: any) => {
        setBookings(res.data?.items || []);
      })
      .catch((err: any) => {
        setBookings([]);
        setLoadError(
          err?.message ||
            (isHi
              ? 'दैनिक रजिस्टर लोड करने में असमर्थ। कृपया पुनः प्रयास करें।'
              : 'Unable to load daily register. Please try again.')
        );
      })
      .finally(() => setLoading(false));
  }, [isHi]);

  useEffect(() => {
    fetchRegister(selectedDate);
  }, [selectedDate, fetchRegister]);

  const handleExportExcel = async () => {
    setExporting(true);
    setExportError('');

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';
      const response = await fetch(
        `${apiUrl}/customers/bookings/export/excel?date=${encodeURIComponent(selectedDate)}`,
        {
          credentials: 'include',
        }
      );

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

  // Authoritative daily KPIs derived from the full daily register for selectedDate
  const totalBoxes = useMemo(
    () => bookings.reduce((sum, b) => sum + (Number(b.parcel?.boxesCount) || 1), 0),
    [bookings]
  );
  const totalWeightKg = useMemo(
    () => bookings.reduce((sum, b) => sum + (Number(b.parcel?.actualWeightKg) || 0), 0),
    [bookings]
  );

  // Filtered view
  const filteredBookings = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter && b.status !== statusFilter) return false;
      if (!q) return true;
      const haystack = [
        b.bookingId,
        b.receiverAddress?.contactPerson,
        b.receiverAddress?.mobile,
        b.receiverAddress?.city,
        b.receiverAddress?.state,
        b.receiverAddress?.pincode,
        b.parcel?.contentsDescription,
        b.carrierTrackingNumber,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [bookings, searchTerm, statusFilter]);

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Compact Page Header & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h1 className="text-lg sm:text-xl font-black text-bookify-maroon font-serif truncate">
            {isHi ? 'दैनिक बुकिंग रजिस्टर' : 'Daily Booking Register'}
          </h1>
          <p className="text-[11px] text-stone-500 font-mono">
            IST (Asia/Kolkata): {selectedDate}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <Link href="/customer/book">
            <ClayButton variant="primary" size="sm" className="inline-flex items-center gap-1.5">
              <PackagePlus className="w-3.5 h-3.5 shrink-0" />
              <span>{isHi ? 'पार्सल बुक' : 'Book Parcel'}</span>
            </ClayButton>
          </Link>

          <ClayButton
            variant="gold"
            size="sm"
            onClick={handleExportExcel}
            isLoading={exporting}
            disabled={bookings.length === 0}
            className="inline-flex items-center gap-1.5"
            title={isHi ? 'एक्सेल डाउनलोड करें (.xlsx)' : "Download Today's Data (.xlsx)"}
          >
            <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">{isHi ? 'एक्सेल (.xlsx)' : 'Export .xlsx'}</span>
          </ClayButton>

          <Link href={`/customer/shipment/print-all?date=${encodeURIComponent(selectedDate)}`}>
            <ClayButton
              variant="outline"
              size="sm"
              disabled={bookings.length === 0}
              className="inline-flex items-center gap-1.5"
              title={isHi ? 'सभी स्लिप प्रिंट करें' : 'Print All Daily Slips'}
            >
              <Printer className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">{isHi ? 'सभी प्रिंट करें' : 'Print All'}</span>
            </ClayButton>
          </Link>
        </div>
      </div>

      {/* Compact Top KPI Grid */}
      <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
        <ClayStatCard
          compact
          icon={<Package />}
          title={isHi ? 'कुल बुकिंग' : 'Bookings'}
          value={loading ? '—' : bookings.length}
          subtitle={selectedDate}
        />
        <ClayStatCard
          compact
          icon={<Boxes />}
          title={isHi ? 'कुल बॉक्स' : 'Total Boxes'}
          value={loading ? '—' : totalBoxes}
          subtitle={isHi ? 'चयनित तिथि' : 'Selected date'}
        />
        <ClayStatCard
          compact
          icon={<Scale />}
          title={isHi ? 'कुल वजन' : 'Total Weight'}
          value={loading ? '—' : `${totalWeightKg.toFixed(2)} kg`}
          subtitle={isHi ? 'वास्तविक वजन' : 'Actual weight'}
        />
      </div>

      {/* Shared CompactFilterBar + Date Selector */}
      <CompactFilterBar
        searchValue={searchTerm}
        searchPlaceholder={isHi ? 'आईडी, प्राप्तकर्ता, शहर या पिन खोजें...' : 'Search ID, receiver, city, PIN...'}
        onSearchChange={setSearchTerm}
        filters={[
          {
            id: 'status',
            label: isHi ? 'स्थिति' : 'Status',
            value: statusFilter,
            icon: <ListFilter />,
            options: [
              { value: '', label: isHi ? 'सभी स्थितियाँ' : 'All Statuses' },
              { value: 'PENDING_REVIEW', label: 'PENDING_REVIEW' },
              { value: 'APPROVED', label: 'APPROVED' },
              { value: 'PROCESSING', label: 'PROCESSING' },
              { value: 'DISPATCHED', label: 'DISPATCHED' },
              { value: 'DELIVERED', label: 'DELIVERED' },
              { value: 'REJECTED', label: 'REJECTED' },
              { value: 'CANCELLED', label: 'CANCELLED' },
            ],
            onChange: setStatusFilter,
          },
        ]}
        onResetAll={() => {
          setSearchTerm('');
          setStatusFilter('');
        }}
        onRefresh={() => fetchRegister(selectedDate)}
        rightActions={
          <div className="flex items-center gap-1.5">
            <input
              type="date"
              aria-label={isHi ? 'रजिस्टर तिथि' : 'Register Date (IST)'}
              value={selectedDate}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSelectedDate(e.target.value)}
              className="h-[36px] text-xs font-semibold px-2 rounded-lg bg-white border border-amber-200 text-stone-800 focus:outline-none focus:ring-2 focus:ring-bookify-maroon/40 max-w-[132px] sm:max-w-none"
            />
            <button
              type="button"
              onClick={() => setSelectedDate(getTodayIstDate())}
              className="min-h-[36px] px-2.5 rounded-lg border border-amber-200 bg-bookify-cream-light text-xs font-bold text-bookify-maroon hover:bg-amber-100 cursor-pointer shrink-0"
            >
              {isHi ? 'आज' : 'Today'}
            </button>
          </div>
        }
      />

      {exportError && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold">
          {exportError}
        </div>
      )}

      {loadError && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold flex flex-wrap items-center justify-between gap-2">
          <span>{loadError}</span>
          <button
            type="button"
            onClick={() => fetchRegister(selectedDate)}
            className="px-3 py-1 rounded-lg bg-white border border-red-300 text-red-800 hover:bg-red-100 font-bold cursor-pointer"
          >
            {isHi ? 'पुनः प्रयास करें' : 'Retry'}
          </button>
        </div>
      )}

      {/* Mobile Responsive Booking Cards (< md) */}
      <div className="md:hidden space-y-2">
        {loading ? (
          <ClayCard variant="flat" className="!p-4 text-center text-xs text-stone-500">
            {isHi ? 'दैनिक रजिस्टर लोड हो रहा है...' : 'Loading daily register...'}
          </ClayCard>
        ) : filteredBookings.length === 0 ? (
          <ClayCard variant="flat" className="!p-4 text-center text-xs text-stone-500">
            {bookings.length === 0
              ? isHi
                ? `${selectedDate} के लिए कोई कंसाइनमेंट नहीं मिला।`
                : `No consignments found for ${selectedDate}. Choose another date or click "Book Parcel".`
              : isHi
              ? 'वर्तमान फ़िल्टर से कोई रिकॉर्ड मेल नहीं खाता।'
              : 'No bookings match your current search or filter.'}
          </ClayCard>
        ) : (
          filteredBookings.map((b: any) => (
            <ClayCard
              key={b._id}
              variant="flat"
              className="!p-3 space-y-2 border-amber-200/80 bg-white"
            >
              {/* Card Header */}
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono font-bold text-xs text-bookify-maroon truncate">
                  {b.bookingId}
                </span>
                <ClayBadge variant={getStatusBadgeVariant(b.status)}>{b.status}</ClayBadge>
              </div>

              {/* Card Body */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="space-y-0.5 min-w-0">
                  <p className="font-semibold text-stone-800 truncate">
                    {b.receiverAddress?.contactPerson || '—'}
                  </p>
                  <p className="text-[11px] font-mono text-stone-500 inline-flex items-center gap-1">
                    <Phone className="w-3 h-3 text-stone-400 shrink-0" />
                    <span>{b.receiverAddress?.mobile || '—'}</span>
                  </p>
                  <p className="text-[11px] text-stone-600 inline-flex items-center gap-1 truncate max-w-full">
                    <MapPin className="w-3 h-3 text-amber-700 shrink-0" />
                    <span className="truncate">
                      {b.receiverAddress?.city}, {b.receiverAddress?.state} ({b.receiverAddress?.pincode})
                    </span>
                  </p>
                </div>

                <div className="space-y-0.5 text-right min-w-0">
                  <p className="text-[11px] text-stone-700 truncate" title={b.parcel?.contentsDescription}>
                    {b.parcel?.contentsDescription}
                  </p>
                  <p className="text-[11px] font-mono text-stone-500">
                    {b.parcel?.actualWeightKg} kg ({b.parcel?.lengthCm}×{b.parcel?.widthCm}×{b.parcel?.heightCm})
                  </p>
                  <p className="text-[11px] font-semibold">
                    {b.shipmentBilling?.paymentMode === 'COD' ? (
                      <span className="text-amber-800">COD ₹{b.shipmentBilling?.codAmount}</span>
                    ) : (
                      <span className="text-emerald-800">PREPAID</span>
                    )}
                  </p>
                </div>
              </div>

              {/* Card Footer: AWB & Slip Action */}
              <div className="pt-1.5 border-t border-amber-100 flex items-center justify-between gap-2 text-[11px]">
                <div className="inline-flex items-center gap-1 text-stone-600 min-w-0 truncate">
                  <Truck className="w-3 h-3 text-stone-400 shrink-0" />
                  {b.carrierTrackingNumber ? (
                    <span className="font-mono font-semibold text-bookify-maroon truncate">
                      {b.carrierTrackingNumber}
                    </span>
                  ) : (
                    <span className="text-stone-400 italic">{isHi ? 'AWB लंबित' : 'AWB Pending'}</span>
                  )}
                </div>

                <Link
                  href={`/customer/shipment/${b._id || b.bookingId}`}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 hover:bg-amber-200 font-bold transition-colors shrink-0"
                >
                  <FileText className="w-3 h-3" />
                  <span>{isHi ? 'स्लिप' : 'Slip'}</span>
                </Link>
              </div>
            </ClayCard>
          ))
        )}
      </div>

      {/* Desktop Compact Table (>= md) */}
      <div className="hidden md:block">
        <ClayTable
          headers={
            isHi
              ? ['पार्सल / बैग आईडी', 'प्राप्तकर्ता', 'गंतव्य', 'विवरण एवं वजन', 'भुगतान', 'AWB / कैरियर', 'स्थिति', 'कार्रवाई']
              : ['Parcel / Bag ID', 'Recipient Details', 'Destination', 'Contents & Weight', 'Payment', 'AWB / Carrier', 'Status', 'Action']
          }
        >
          {loading ? (
            <tr>
              <td colSpan={8} className="text-center py-10 text-xs text-stone-500">
                {isHi ? 'दैनिक रजिस्टर लोड हो रहा है...' : 'Loading daily register...'}
              </td>
            </tr>
          ) : filteredBookings.length === 0 ? (
            <tr>
              <td colSpan={8} className="text-center py-10 text-xs text-stone-500">
                {bookings.length === 0
                  ? isHi
                    ? `${selectedDate} के लिए कोई कंसाइनमेंट नहीं मिला।`
                    : `No consignments found for ${selectedDate}. Choose another date or click "Book Parcel".`
                  : isHi
                  ? 'वर्तमान फ़िल्टर से कोई रिकॉर्ड मेल नहीं खाता।'
                  : 'No bookings match your current search or filter.'}
              </td>
            </tr>
          ) : (
            filteredBookings.map((b: any) => (
              <tr key={b._id} className="hover:bg-amber-50/50 transition-colors">
                <td className="px-3 py-2.5 font-mono font-bold text-xs text-bookify-maroon whitespace-nowrap">
                  {b.bookingId}
                </td>
                <td className="px-3 py-2.5 text-xs text-stone-800 text-left">
                  <div className="font-semibold">{b.receiverAddress?.contactPerson}</div>
                  <div className="font-mono text-stone-500 text-[11px]">{b.receiverAddress?.mobile}</div>
                </td>
                <td className="px-3 py-2.5 text-xs text-stone-600 text-left">
                  <div>
                    {b.receiverAddress?.city}, {b.receiverAddress?.state}
                  </div>
                  <div className="font-mono text-stone-400 text-[11px]">{b.receiverAddress?.pincode}</div>
                </td>
                <td className="px-3 py-2.5 text-xs text-stone-700 text-left">
                  <div className="truncate max-w-[200px]">{b.parcel?.contentsDescription}</div>
                  <div className="text-[11px] font-mono text-stone-500">
                    {b.parcel?.actualWeightKg} kg ({b.parcel?.lengthCm}×{b.parcel?.widthCm}×{b.parcel?.heightCm} cm)
                  </div>
                </td>
                <td className="px-3 py-2.5 text-xs font-semibold whitespace-nowrap">
                  {b.shipmentBilling?.paymentMode === 'COD' ? (
                    <span className="text-amber-800">COD ₹{b.shipmentBilling?.codAmount}</span>
                  ) : (
                    <span className="text-emerald-800">PREPAID</span>
                  )}
                </td>
                <td className="px-3 py-2.5 text-xs text-stone-600 whitespace-nowrap">
                  {b.carrierTrackingNumber ? (
                    <div className="font-mono font-semibold text-bookify-maroon">
                      {b.carrierTrackingNumber}
                    </div>
                  ) : (
                    <span className="text-stone-400 italic font-sans">Pending</span>
                  )}
                </td>
                <td className="px-3 py-2.5 whitespace-nowrap">
                  <ClayBadge variant={getStatusBadgeVariant(b.status)}>{b.status}</ClayBadge>
                </td>
                <td className="px-3 py-2.5 whitespace-nowrap">
                  <Link href={`/customer/shipment/${b._id || b.bookingId}`}>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-amber-100 text-amber-900 hover:bg-amber-200 transition-colors cursor-pointer">
                      <FileText className="w-3.5 h-3.5" />
                      <span>{isHi ? 'स्लिप' : 'Slip'}</span>
                    </span>
                  </Link>
                </td>
              </tr>
            ))
          )}
        </ClayTable>
      </div>
    </div>
  );
}
