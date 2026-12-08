'use client';

import React, { useCallback, useEffect, useRef, useState, use } from 'react';
import Link from 'next/link';
import { ClayCard } from '@/components/ui/ClayCard';
import { ClayButton } from '@/components/ui/ClayButton';
import { PdfDocumentViewer } from '@/components/shipment/PdfDocumentViewer';
import { customerGetBookingById, customerFetchBookingPdfBlob } from '@/lib/api';
import {
  buildBookingPdfFilename,
  FileSystemDirectoryHandleLike,
  isFolderPickerSupported,
  printPdfBytes,
  savePdfBytesToDevice,
  selectOptionalBookifyFolder,
} from '@/lib/pdfDeviceAdapter';
import { whatsappLink } from '@/lib/shipping';
import { useLanguage } from '@/i18n/LanguageContext';

export default function CustomerShipmentSlipPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const id = resolvedParams.id;
  const { language } = useLanguage();
  const isHi = language === 'hi';

  const [booking, setBooking] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfDownloading, setPdfDownloading] = useState(false);
  const [pdfError, setPdfError] = useState('');
  const [pdfNotice, setPdfNotice] = useState<{ tone: 'success' | 'info' | 'warning'; text: string } | null>(null);
  const [folderSupported, setFolderSupported] = useState(false);
  const folderHandleRef = useRef<FileSystemDirectoryHandleLike | null>(null);
  const activeRequestIdRef = useRef(0);

  useEffect(() => {
    setFolderSupported(isFolderPickerSupported());
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    setPdfBytes(null);
    setPdfError('');
    setPdfNotice(null);

    customerGetBookingById(undefined, id)
      .then((res: any) => {
        if (cancelled) return;
        if (!res.data) throw new Error('Shipment record not found');
        setBooking(res.data);
      })
      .catch((err: any) => {
        if (cancelled) return;
        setError(err.message || 'Failed to load shipment slip.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  const loadPdfBytes = useCallback(
    async (targetBooking: any): Promise<Uint8Array | null> => {
      if (!targetBooking) return null;
      const reqId = ++activeRequestIdRef.current;
      setPdfLoading(true);
      setPdfError('');

      try {
        // 1. Check P07 OPFS/IDB/Memory cache or generate via Web Worker / main-thread fallback
        const { generateAndCacheClientShipmentPdf } = await import('@/lib/clientPdfGenerator');
        const clientRes = await generateAndCacheClientShipmentPdf(targetBooking, { isHi });
        if (reqId !== activeRequestIdRef.current) return null;
        if (clientRes?.bytes) {
          setPdfBytes(clientRes.bytes);
          return clientRes.bytes;
        }

        // 2. Controlled server fallback if client generation is unavailable
        const blob = await customerFetchBookingPdfBlob(targetBooking._id || targetBooking.bookingId);
        if (reqId !== activeRequestIdRef.current) return null;
        const serverBytes = new Uint8Array(await blob.arrayBuffer());
        setPdfBytes(serverBytes);
        return serverBytes;
      } catch (err: any) {
        if (reqId !== activeRequestIdRef.current) return null;
        setPdfError(
          err?.message ||
            (isHi ? 'PDF लोड करने में विफल। कृपया पुनः प्रयास करें।' : 'Failed to load shipment PDF. Please retry.')
        );
        return null;
      } finally {
        if (reqId === activeRequestIdRef.current) {
          setPdfLoading(false);
        }
      }
    },
    [isHi]
  );

  useEffect(() => {
    if (!booking) return;
    void loadPdfBytes(booking);
    return () => {
      activeRequestIdRef.current++;
    };
  }, [booking, loadPdfBytes]);

  const handlePrint = async () => {
    if (!booking) return;
    setPdfError('');
    try {
      const bytes = pdfBytes ?? (await loadPdfBytes(booking));
      if (!bytes) return;
      await printPdfBytes(bytes);
    } catch (err: any) {
      setPdfError(err?.message || (isHi ? 'प्रिंट करने में विफल।' : 'Failed to print shipment PDF.'));
    }
  };

  const handleSavePdf = async (useFolderPicker = false) => {
    if (!booking) return;
    setPdfDownloading(true);
    setPdfError('');
    setPdfNotice(null);

    try {
      // Reuse exact already-cached/previewed bytes without regenerating
      const bytes = pdfBytes ?? (await loadPdfBytes(booking));
      if (!bytes) return;

      const fileName = buildBookingPdfFilename(booking.bookingId);
      let targetFolder: FileSystemDirectoryHandleLike | null = null;

      if (useFolderPicker) {
        if (!folderHandleRef.current) {
          const picked = await selectOptionalBookifyFolder();
          if (picked.status === 'cancelled') {
            setPdfNotice({
              tone: 'info',
              text: isHi ? 'फ़ोल्डर चयन रद्द किया गया।' : 'Folder selection cancelled.',
            });
            return;
          }
          if (picked.status === 'denied') {
            setPdfNotice({
              tone: 'warning',
              text: isHi
                ? 'फ़ोल्डर अनुमति अस्वीकृत — ब्राउज़र डाउनलोड का उपयोग किया जा रहा है।'
                : 'Folder permission denied — falling back to browser download.',
            });
          }
          folderHandleRef.current = picked.handle;
        }
        targetFolder = folderHandleRef.current;
      }

      const saveRes = await savePdfBytesToDevice(bytes, fileName, {
        folderHandle: targetFolder,
        fallbackToDownloadOnFolderFailure: true,
      });

      if (!saveRes.ok) {
        setPdfError(saveRes.message);
        return;
      }

      if (saveRes.method === 'fs-access-folder') {
        setPdfNotice({
          tone: 'success',
          text: isHi
            ? `चयनित फ़ोल्डर में सहेजा गया (${saveRes.fileName}, सत्यापित)।`
            : `Saved to selected folder (${saveRes.fileName}, verified).`,
        });
      } else if (saveRes.fallbackReason === 'permission-denied' || saveRes.fallbackReason === 'permission-revoked') {
        folderHandleRef.current = null;
        setPdfNotice({
          tone: 'warning',
          text: isHi
            ? 'फ़ोल्डर अनुमति अस्वीकृत/रद्द — ब्राउज़र के माध्यम से डाउनलोड प्रारंभ हुआ।'
            : 'Folder permission denied/revoked — started download via browser instead.',
        });
      } else {
        setPdfNotice({
          tone: 'info',
          text: isHi
            ? `ब्राउज़र डाउनलोड प्रारंभ हुआ (${saveRes.fileName})।`
            : `Download started via browser (${saveRes.fileName}).`,
        });
      }
    } catch (err: any) {
      setPdfError(err?.message || 'Failed to download PDF. Please retry.');
    } finally {
      setPdfDownloading(false);
    }
  };

  const handleShareWhatsApp = () => {
    if (!booking) return;
    const msg = `*Bookify Logistics Consignment Slip*\nBooking ID: ${booking.bookingId}\nDaily Serial: #${String(booking.dailySerial || 1).padStart(3, '0')}\nSender: ${booking.pickupAddress?.contactPerson}\nRecipient: ${booking.receiverAddress?.contactPerson} (${booking.receiverAddress?.city})\nAWB: ${booking.carrierTrackingNumber || 'Pending / Unassigned'}\nStatus: ${booking.status}`;
    const targetMobile = booking.receiverAddress?.mobile || booking.pickupAddress?.mobile || '';
    window.open(whatsappLink(targetMobile, msg), '_blank');
  };

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto py-12 text-center text-xs font-semibold text-stone-600 animate-pulse">
        {isHi ? 'शिपमेंट स्लिप लोड हो रही है...' : 'Loading shipment slip...'}
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="max-w-md mx-auto py-12 text-center space-y-4">
        <ClayCard variant="raised" className="p-8 space-y-4">
          <p className="text-red-700 font-semibold text-xs">{error || 'Shipment slip unavailable.'}</p>
          <Link href="/customer/dashboard">
            <ClayButton variant="primary" size="sm">
              {isHi ? 'डैशबोर्ड पर वापस जाएं' : 'Back to Dashboard'}
            </ClayButton>
          </Link>
        </ClayCard>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-4 overflow-x-hidden print:max-w-none print:space-y-0">
      {/* Top Navigation & Secondary Share Bar (Hidden when printing) */}
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Link href="/customer/bookings">
          <ClayButton variant="ghost" size="sm">
            ← {isHi ? 'दैनिक रजिस्टर पर वापस जाएं' : 'Back to Daily Register'}
          </ClayButton>
        </Link>

        <ClayButton variant="gold" size="sm" onClick={handleShareWhatsApp}>
          💬 {isHi ? 'WhatsApp पर शेयर करें' : 'Share via WhatsApp'}
        </ClayButton>
      </div>

      {/* Actual Generated PDF Preview (Single Authoritative Document Representation) */}
      <PdfDocumentViewer
        pdfBytes={pdfBytes}
        loading={pdfLoading}
        error={pdfError}
        onRetry={() => void loadPdfBytes(booking)}
        isHi={isHi}
        title={booking.bookingId}
      />

      {/* Accurate Notification & Error Feedback */}
      {pdfNotice && (
        <div
          role="status"
          className={`p-3 rounded-xl border text-xs font-semibold print:hidden ${
            pdfNotice.tone === 'success'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
              : pdfNotice.tone === 'warning'
                ? 'bg-amber-50 border-amber-300 text-amber-800'
                : 'bg-bookify-cream border-bookify-gold/50 text-bookify-brown'
          }`}
        >
          {pdfNotice.text}
        </div>
      )}

      {pdfError && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold flex items-center justify-between gap-2 print:hidden">
          <span>{pdfError}</span>
          <button
            type="button"
            onClick={() => void handleSavePdf(false)}
            className="underline font-bold cursor-pointer"
          >
            {isHi ? 'पुनः प्रयास करें' : 'Retry'}
          </button>
        </div>
      )}

      {/* Bottom-Right Compact Screen Actions (Outside Printable Document) */}
      <div className="flex flex-wrap items-center justify-end gap-2 pt-1 print:hidden">
        {folderSupported && (
          <ClayButton
            variant="ghost"
            size="sm"
            onClick={() => void handleSavePdf(true)}
            isLoading={pdfDownloading}
            disabled={pdfLoading && !pdfBytes}
          >
            📁 {isHi ? 'फ़ोल्डर में सहेजें' : 'Save to Folder'}
          </ClayButton>
        )}
        <ClayButton
          variant="outline"
          size="sm"
          onClick={() => void handleSavePdf(false)}
          isLoading={pdfDownloading}
          disabled={pdfLoading && !pdfBytes}
        >
          ⬇️ {isHi ? 'PDF सेव करें' : 'Save PDF'}
        </ClayButton>
        <ClayButton variant="primary" size="sm" onClick={() => void handlePrint()} disabled={!pdfBytes}>
          🖨️ {isHi ? 'स्लिप प्रिंट करें' : 'Print Slip'}
        </ClayButton>
      </div>
    </div>
  );
}
