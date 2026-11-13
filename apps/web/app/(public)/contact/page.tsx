'use client';

import React, { useState } from 'react';
import { useLanguage } from '../../../i18n/LanguageContext';
import { ClaySectionHeader } from '../../../components/ui/ClaySectionHeader';
import { ClayCard } from '../../../components/ui/ClayCard';
import { ClayButton } from '../../../components/ui/ClayButton';
import { ConnectForm } from '../../../components/forms/ConnectForm';
import { WhatsAppModal } from '../../../components/common/WhatsAppModal';

export default function ContactPage() {
  const { t } = useLanguage();
  const [whatsappOpen, setWhatsappOpen] = useState(false);

  return (
    <div className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-12">
      <ClaySectionHeader
        badge="Contact & Logistics Desk"
        title={t.connect.title}
        subtitle={t.connect.subtitle}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Contact info cards */}
        <div className="space-y-6">
          <ClayCard variant="raised" className="space-y-3">
            <h4 className="font-bold text-bookify-maroon text-base">📍 Logistics Hub & Office</h4>
            <p className="text-sm text-stone-700">
              Bookify Logistics Services<br />
              Udaipur, Rajasthan, India - 313001
            </p>
            <p className="text-xs text-stone-500">
              Operating Hours: Monday – Saturday, 9:00 AM – 8:00 PM
            </p>
          </ClayCard>

          <ClayCard variant="raised" className="space-y-4">
            <h4 className="font-bold text-bookify-maroon text-base">📞 Direct Phone Support</h4>
            <div className="space-y-2">
              <a
                href="tel:+919571612594"
                className="block p-3 rounded-xl bg-bookify-cream border border-amber-200 hover:border-bookify-maroon transition-colors"
              >
                <p className="text-xs text-stone-500 uppercase font-semibold">Logistics Coordinator 1</p>
                <p className="text-base font-bold text-bookify-maroon">+91 9571612594</p>
              </a>
              <a
                href="tel:+919166882968"
                className="block p-3 rounded-xl bg-bookify-cream border border-amber-200 hover:border-bookify-maroon transition-colors"
              >
                <p className="text-xs text-stone-500 uppercase font-semibold">Logistics Coordinator 2</p>
                <p className="text-base font-bold text-bookify-maroon">+91 9166882968</p>
              </a>
            </div>

            <ClayButton
              variant="gold"
              size="md"
              className="w-full"
              onClick={() => setWhatsappOpen(true)}
            >
              💬 WhatsApp Us
            </ClayButton>
          </ClayCard>
        </div>

        {/* Connect Form */}
        <div className="lg:col-span-2">
          <ConnectForm />
        </div>
      </div>

      <WhatsAppModal isOpen={whatsappOpen} onClose={() => setWhatsappOpen(false)} />
    </div>
  );
}

