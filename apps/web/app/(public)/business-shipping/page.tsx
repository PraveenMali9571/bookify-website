'use client';

import React from 'react';
import { useLanguage } from '../../../i18n/LanguageContext';
import { ClaySectionHeader } from '../../../components/ui/ClaySectionHeader';
import { ClayCard } from '../../../components/ui/ClayCard';
import { ConnectForm } from '../../../components/forms/ConnectForm';

export default function BusinessShippingPage() {
  const { t } = useLanguage();

  return (
    <div className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-12">
      <ClaySectionHeader
        badge="Commercial Logistics"
        title={t.business.title}
        subtitle={t.business.subtitle}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-5xl mx-auto">
        <ClayCard variant="raised" className="p-8 space-y-3">
          <span className="text-3xl">🛍️</span>
          <h3 className="text-xl font-bold text-bookify-maroon">{t.business.card1Title}</h3>
          <p className="text-sm text-stone-700 leading-relaxed">{t.business.card1Desc}</p>
        </ClayCard>

        <ClayCard variant="raised" className="p-8 space-y-3">
          <span className="text-3xl">📦</span>
          <h3 className="text-xl font-bold text-bookify-maroon">{t.business.card2Title}</h3>
          <p className="text-sm text-stone-700 leading-relaxed">{t.business.card2Desc}</p>
        </ClayCard>
      </div>

      <div className="pt-6">
        <div className="text-center mb-6">
          <h3 className="text-2xl font-bold text-bookify-maroon">Request a Business Shipping Quote</h3>
          <p className="text-xs sm:text-sm text-stone-600 mt-1">
            Fill in your estimated monthly volumes and pickup requirements. Our commercial desk will prepare tailored operational support.
          </p>
        </div>
        <ConnectForm />
      </div>
    </div>
  );
}

