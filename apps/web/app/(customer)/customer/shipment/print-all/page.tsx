'use client';

import React, { useCallback, useEffect, useRef, useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { customerGetTodayBookings, customerFetchBulkPdfBlob } from '@/lib/api';
import {
  buildBulkPdfFilename,
  printPdfBytes,
  savePdfBytesToDevice,
} from '@/lib/pdfDeviceAdapter';
import { ClayButton } from '@/components/ui/ClayButton';
import { PdfDocumentViewer } from '@/components/shipment/PdfDocumentViewer';
import { useLanguage } from '@/i18n/LanguageContext';

function PrintAllSlipsContent() {
  const searchParams = useSearchParams();
  const dateKey = searchParams.get('date') || '';
  const { language } = useLanguage();
  const isHi = language === 'hi';

  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfDownloading, setPdfDownloading] = useState(false);
  const [pdfError, setPdfError] = useState('');
  const [pdfNotice, setPdfNotice] = useState('');
  const activeReqRef = useRef(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setPdfBytes(null);
    setPdfError('');
    setPdfNotice('');

    customerGetTodayBookings(undefined, dateKey || undefined)
      .then((res: any) => {
        if (!cancelled) setBookings(res.data?.items || []);
      })
      .catch((err: any) => {
        if (!cancelled) {
          setPdfError(err?.message || 'Failed to load batch slips.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [dateKey]);

  const loadBulkPdfBytes = useCallback(async (): Promise<Uint8Array | null> => {
    if (pdfBytes) return pdfBytes;
    const reqId = ++activeReqRef.current;
    setPdfLoading(true);
    setPdfError('');
    try {
      const blob = await customerFetchBulkPdfBlob(dateKey || undefined);
      if (reqId !== activeReqRef.current) return null;
      const bytes = new Uint8Array(await blob.arrayBuffer());
      setPdfBytes(bytes);
      return bytes;
    } catch (err: any) {
      if (reqId !== activeReqRef.current) return null;
      setPdfError(err?.message || 'Failed to generate bulk PDF.');
      return null;
    } finally {
      if (reqId === activeReqRef.current) {
        setPdfLoading(false);
      }
    }
  }, [dateKey, pdfBytes]);

  useEffect(() => {
    if (!loading && bookings.length > 0 && !pdfBytes) {
      void loadBulkPdfBytes();
    }
    return () => {
      activeReqRef.current++;
    };
  }, [loading, bookings.length, pdfBytes, loadBulkPdfBytes]);

  const handleDownloadBulkPdf = async () => {
    setPdfDownloading(true);
    setPdfError('');
    setPdfNotice('');
    try {
      const bytes = await loadBulkPdfBytes();
      if (!bytes) return;
      const saveRes = await savePdfBytesToDevice(bytes, buildBulkPdfFilename(dateKey || 'today'));
      if (!saveRes.ok) {
        setPdfError(saveRes.message);
      } else {
        setPdfNotice(
          isHi
            ? `बल्क PDF डाउनलोड प्रारंभ हुआ (${saveRes.fileName})।`
            : `Bulk PDF download started (${saveRes.fileName}).`
        );
      }
    } catch (err: any) {
      setPdfError(err?.message || 'Failed to generate bulk PDF.');
    } finally {
      setPdfDownloading(false);
    }
  };

  const handlePrintBulkPdf = async () => {
    setPdfError('');
    try {
      const bytes = await loadBulkPdfBytes();
      if (!bytes) return;
      await printPdfBytes(bytes);
    } catch {
      window.print();
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center text-xs font-semibold text-stone-600 animate-pulse">
        {isHi ? `${dateKey} के लिए बैच शिपमेंट स्लिप तैयार की जा रही हैं...` : `Preparing batch shipment slips for ${dateKey}...`}
      </div>
    );
  }

  if (bookings.length === 0) {
    return (
      <div className="py-20 text-center space-y-4">
        <p className="text-sm font-semibold text-stone-700">
          {isHi ? `${dateKey} के लिए कोई बुकिंग नहीं मिली।` : `No consignments found for ${dateKey}.`}
        </p>
        <Link href="/customer/bookings">
          <ClayButton variant="primary" size="sm">
            {isHi ? 'दैनिक रजिस्टर पर वापस जाएं' : 'Back to Daily Register'}
          </ClayButton>
        </Link>
      </div>
    );
  }

  const expectedPages = Math.ceil(bookings.length / 4);

  return (
    <div className="max-w-5xl mx-auto space-y-4 overflow-x-hidden print:max-w-none print:space-y-0">
      {/* Non-printing Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-amber-200 shadow-sm print:hidden">
        <div>
          <h1 className="font-bold text-bookify-maroon text-base text-left">
            {isHi
              ? `बैच प्रिंट दैनिक स्लिप (4 प्रति A4 पृष्ठ): ${dateKey}`
              : `Batch Print Daily Slips (4 per A4 Page): ${dateKey}`}
          </h1>
          <p className="text-xs text-stone-500 text-left">
            {bookings.length} consignment slip{bookings.length > 1 ? 's' : ''} across {expectedPages} A4 page{expectedPages > 1 ? 's' : ''}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link href="/customer/bookings">
            <ClayButton variant="ghost" size="sm">
              ← {isHi ? 'रजिस्टर पर वापस' : 'Back to Register'}
            </ClayButton>
          </Link>
          <ClayButton
            variant="outline"
            size="sm"
            onClick={() => void handleDownloadBulkPdf()}
            isLoading={pdfDownloading}
            disabled={pdfLoading && !pdfBytes}
          >
            ⬇️ {isHi ? `बल्क PDF सेव करें (${expectedPages}p)` : `Save Bulk PDF (${expectedPages}p)`}
          </ClayButton>
          <ClayButton
            variant="primary"
            size="sm"
            onClick={() => void handlePrintBulkPdf()}
            disabled={!pdfBytes}
          >
            🖨️ {isHi ? `सभी प्रिंट करें (${bookings.length})` : `Print All (${bookings.length})`}
          </ClayButton>
        </div>
      </div>

      {pdfNotice && (
        <div role="status" className="p-3 rounded-xl bg-bookify-cream border border-bookify-gold/50 text-xs text-bookify-brown font-semibold print:hidden">
          {pdfNotice}
        </div>
      )}

      {/* Actual Server-Generated Bulk 4-Up A4 PDF Preview */}
      <PdfDocumentViewer
        pdfBytes={pdfBytes}
        loading={pdfLoading}
        error={pdfError}
        onRetry={() => void loadBulkPdfBytes()}
        isHi={isHi}
        title={`Bulk-${dateKey || 'today'}`}
      />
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
