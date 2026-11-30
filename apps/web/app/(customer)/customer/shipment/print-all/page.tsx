'use client';

import React, { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { customerGetTodayBookings, customerFetchBulkPdfBlob } from '@/lib/api';
import { ClayButton } from '@/components/ui/ClayButton';
import { ShipmentSlip } from '@/components/shipment/ShipmentSlip';
import { useLanguage } from '@/i18n/LanguageContext';

function chunkArray<T>(arr: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
}

function PrintAllSlipsContent() {
  const searchParams = useSearchParams();
  const dateKey = searchParams.get('date') || '';
  const { language } = useLanguage();
  const isHi = language === 'hi';

  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [pdfDownloading, setPdfDownloading] = useState(false);
  const [pdfError, setPdfError] = useState('');

  useEffect(() => {
    customerGetTodayBookings(undefined, dateKey || undefined)
      .then((res: any) => {
        setBookings(res.data?.items || []);
      })
      .catch((err: any) => {
        console.error('Failed to load batch slips:', err);
      })
      .finally(() => setLoading(false));
  }, [dateKey]);

  const handleDownloadBulkPdf = async () => {
    setPdfDownloading(true);
    setPdfError('');
    try {
      const blob = await customerFetchBulkPdfBlob(dateKey || undefined);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Bookify_Bulk_Slips_${dateKey || 'today'}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      setPdfError(err?.message || 'Failed to generate bulk PDF.');
    } finally {
      setPdfDownloading(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center text-xs font-semibold text-stone-600 animate-pulse">
        Preparing batch shipment slips for {dateKey}...
      </div>
    );
  }

  if (bookings.length === 0) {
    return (
      <div className="py-20 text-center space-y-4">
        <p className="text-sm font-semibold text-stone-700">No consignments found for {dateKey}.</p>
        <Link href="/customer/bookings">
          <ClayButton variant="primary" size="sm">
            Back to Daily Register
          </ClayButton>
        </Link>
      </div>
    );
  }

  const pages = chunkArray(bookings, 4);

  return (
    <div className="max-w-5xl mx-auto space-y-5 print:max-w-none print:space-y-0">
      {/* Non-printing Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-amber-200 shadow-sm print:hidden">
        <div>
          <h1 className="font-bold text-bookify-maroon text-base text-left">
            Batch Print Daily Slips (4 per A4 Page): {dateKey}
          </h1>
          <p className="text-xs text-stone-500 text-left">
            {bookings.length} consignment slip{bookings.length > 1 ? 's' : ''} across {pages.length} A4 page{pages.length > 1 ? 's' : ''}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link href="/customer/bookings">
            <ClayButton variant="ghost" size="sm">
              ← Back to Register
            </ClayButton>
          </Link>
          <ClayButton
            variant="outline"
            size="sm"
            onClick={handleDownloadBulkPdf}
            isLoading={pdfDownloading}
          >
            ⬇️ Save Bulk PDF ({pages.length}p)
          </ClayButton>
          <ClayButton variant="primary" size="sm" onClick={() => window.print()}>
            🖨️ Print All ({bookings.length})
          </ClayButton>
        </div>
      </div>

      {pdfError && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold print:hidden">
          {pdfError}
        </div>
      )}

      {/* Explicit 4-slips-per-A4-page grouping */}
      <div className="space-y-6 print:space-y-0">
        {pages.map((pageBookings, pageIdx) => {
          const isLastPage = pageIdx === pages.length - 1;
          return (
            <section
              key={pageIdx}
              className={`grid grid-cols-1 md:grid-cols-2 print:grid-cols-2 gap-3 print:gap-3 items-start ${
                !isLastPage ? 'print:break-after-page' : ''
              }`}
            >
              {pageBookings.map((booking: any, idx: number) => (
                <ShipmentSlip
                  key={booking._id || booking.bookingId || `${pageIdx}-${idx}`}
                  booking={booking}
                  compact
                  isHi={isHi}
                />
              ))}
            </section>
          );
        })}
      </div>
    </div>
  );
}

export default function BatchPrintSlipsPage() {
  return (
    <Suspense
      fallback={
        <div className="py-20 text-center text-xs font-semibold text-stone-600 animate-pulse">
          Loading batch print layout...
        </div>
      }
    >
      <PrintAllSlipsContent />
    </Suspense>
  );
}
