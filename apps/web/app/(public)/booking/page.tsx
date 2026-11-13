'use client';

import React from 'react';
import { useLanguage } from '../../../i18n/LanguageContext';
import { ClaySectionHeader } from '../../../components/ui/ClaySectionHeader';
import { BookingForm } from '../../../components/forms/BookingForm';

export default function BookingPage() {
  const { t } = useLanguage();

  return (
    <div className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-8">
      <ClaySectionHeader
        badge="Online Logistics Desk"
        title={t.booking.title}
        subtitle={t.booking.subtitle}
      />

      <div className="bg-amber-100/60 border border-amber-300/80 rounded-2xl p-4 text-xs sm:text-sm text-bookify-brown max-w-4xl mx-auto shadow-sm">
        ℹ️ <strong>Booking Process Note:</strong> Submitting this online request registers your parcel details in our operations queue. Our coordinator will verify destination PIN serviceability, weight specifications, and finalize pickup scheduling.
      </div>

      <BookingForm />
    </div>
  );
}

