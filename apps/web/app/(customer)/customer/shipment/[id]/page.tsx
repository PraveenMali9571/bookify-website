'use client';

import React, { useEffect, useState, use } from 'react';
import Link from 'next/link';
import { ClayCard } from '@/components/ui/ClayCard';
import { ClayButton } from '@/components/ui/ClayButton';
import { ShipmentSlip } from '@/components/shipment/ShipmentSlip';
import { customerGetBookingById, customerFetchBookingPdfBlob } from '@/lib/api';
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
  const [pdfDownloading, setPdfDownloading] = useState(false);
  const [pdfError, setPdfError] = useState('');

  useEffect(() => {
    customerGetBookingById(undefined, id)
      .then((res: any) => {
        if (!res.data) throw new Error('Shipment record not found');
        setBooking(res.data);
      })
      .catch((err: any) => {
        setError(err.message || 'Failed to load shipment slip.');
      })
      .finally(() => setLoading(false));
  }, [id]);

  const handlePrint = () => {
    window.print();
  };

  const handleSavePdf = async () => {
    if (!booking) return;
    setPdfDownloading(true);
    setPdfError('');
    try {
      const blob = await customerFetchBookingPdfBlob(booking._id || booking.bookingId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${String(booking.bookingId || 'shipment-slip').replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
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
        Loading shipment slip...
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
              Back to Dashboard
            </ClayButton>
          </Link>
        </ClayCard>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-4 print:max-w-none print:space-y-0">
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

      {/* Canonical Printable Shipment Slip */}
      <ShipmentSlip booking={booking} isHi={isHi} />

      {/* PDF Error Feedback */}
      {pdfError && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold flex items-center justify-between gap-2 print:hidden">
          <span>{pdfError}</span>
          <button
            type="button"
            onClick={handleSavePdf}
            className="underline font-bold cursor-pointer"
          >
            {isHi ? 'पुनः प्रयास करें' : 'Retry'}
          </button>
        </div>
      )}

      {/* Bottom-Right Compact Screen Actions (Outside Printable Document) */}
      <div className="flex items-center justify-end gap-2 pt-1 print:hidden">
        <ClayButton
          variant="outline"
          size="sm"
          onClick={handleSavePdf}
          isLoading={pdfDownloading}
        >
          ⬇️ {isHi ? 'PDF सेव करें' : 'Save PDF'}
        </ClayButton>
        <ClayButton variant="primary" size="sm" onClick={handlePrint}>
          🖨️ {isHi ? 'स्लिप प्रिंट करें' : 'Print Slip'}
        </ClayButton>
      </div>
    </div>
  );
}
