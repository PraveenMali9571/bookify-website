'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useLanguage } from '../../i18n/LanguageContext';
import { ClayCard } from '../../components/ui/ClayCard';
import { ClayButton } from '../../components/ui/ClayButton';
import { ClaySectionHeader } from '../../components/ui/ClaySectionHeader';
import { WhatsAppModal } from '../../components/common/WhatsAppModal';

export default function HomePage() {
  const { t } = useLanguage();
  const [whatsappOpen, setWhatsappOpen] = useState(false);

  return (
    <div className="space-y-20 pb-16">
      {/* Hero Section */}
      <section className="relative pt-12 pb-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="text-center max-w-4xl mx-auto space-y-6">
          <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-bookify-gold/25 border border-bookify-gold text-bookify-brown font-bold text-xs uppercase tracking-wider shadow-sm">
            <span>🛡️</span>
            <span>{t.hero.badge}</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-black text-bookify-maroon tracking-tight font-serif">
            {t.hero.title}
          </h1>

          <div className="inline-block px-4 py-1 rounded-xl bg-bookify-maroon/10 text-bookify-maroon font-extrabold text-lg sm:text-xl tracking-wide">
            {t.hero.tagline}
          </div>

          <p className="text-lg sm:text-xl text-bookify-brown/90 max-w-2xl mx-auto leading-relaxed">
            {t.hero.subtitle}
          </p>

          <div className="pt-4 flex flex-wrap items-center justify-center gap-4">
            <Link href="/booking">
              <ClayButton variant="primary" size="lg">
                📦 {t.hero.ctaBooking}
              </ClayButton>
            </Link>

            <Link href="/business-shipping">
              <ClayButton variant="gold" size="lg">
                🏢 {t.hero.ctaBusiness}
              </ClayButton>
            </Link>

            <ClayButton
              variant="outline"
              size="lg"
              onClick={() => setWhatsappOpen(true)}
            >
              💬 WhatsApp Us
            </ClayButton>
          </div>
        </div>
      </section>

      {/* Core Selling Points / Why Bookify */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ClaySectionHeader
          badge="Features"
          title={t.features.title}
          subtitle={t.features.subtitle}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Card 1 */}
          <ClayCard variant="raised" className="space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-bookify-maroon flex items-center justify-center text-2xl font-bold shadow-clay-card border border-amber-200">
              🚪
            </div>
            <h3 className="font-bold text-lg text-bookify-maroon">{t.features.pickupTitle}</h3>
            <p className="text-sm text-bookify-brown/80 leading-relaxed">
              {t.features.pickupDesc}
            </p>
          </ClayCard>

          {/* Card 2 */}
          <ClayCard variant="raised" className="space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-bookify-maroon flex items-center justify-center text-2xl font-bold shadow-clay-card border border-amber-200">
              🏷️
            </div>
            <h3 className="font-bold text-lg text-bookify-maroon">{t.features.affordableTitle}</h3>
            <p className="text-sm text-bookify-brown/80 leading-relaxed">
              {t.features.affordableDesc}
            </p>
          </ClayCard>

          {/* Card 3 */}
          <ClayCard variant="raised" className="space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-bookify-maroon flex items-center justify-center text-2xl font-bold shadow-clay-card border border-amber-200">
              🤝
            </div>
            <h3 className="font-bold text-lg text-bookify-maroon">{t.features.supportTitle}</h3>
            <p className="text-sm text-bookify-brown/80 leading-relaxed">
              {t.features.supportDesc}
            </p>
          </ClayCard>

          {/* Card 4 */}
          <ClayCard variant="raised" className="space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-bookify-maroon flex items-center justify-center text-2xl font-bold shadow-clay-card border border-amber-200">
              📊
            </div>
            <h3 className="font-bold text-lg text-bookify-maroon">{t.features.volumeTitle}</h3>
            <p className="text-sm text-bookify-brown/80 leading-relaxed">
              {t.features.volumeDesc}
            </p>
          </ClayCard>
        </div>
      </section>

      {/* Services Overview */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ClaySectionHeader
          badge="Logistics Portfolio"
          title={t.services.title}
          subtitle={t.services.subtitle}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <ClayCard variant="raised" className="p-8 space-y-4">
            <div className="flex items-center space-x-3">
              <span className="text-3xl">📦</span>
              <h3 className="text-2xl font-bold text-bookify-maroon">
                {t.services.parcelDelivery}
              </h3>
            </div>
            <p className="text-stone-700 leading-relaxed">
              {t.services.parcelDeliveryDesc}
            </p>
            <div className="pt-2">
              <Link href="/booking">
                <ClayButton variant="primary" size="sm">
                  Book Parcel Now →
                </ClayButton>
              </Link>
            </div>
          </ClayCard>

          <ClayCard variant="raised" className="p-8 space-y-4">
            <div className="flex items-center space-x-3">
              <span className="text-3xl">✉️</span>
              <h3 className="text-2xl font-bold text-bookify-maroon">
                {t.services.expressCourier}
              </h3>
            </div>
            <p className="text-stone-700 leading-relaxed">
              {t.services.expressCourierDesc}
            </p>
            <div className="pt-2">
              <Link href="/booking">
                <ClayButton variant="primary" size="sm">
                  Dispatch Document →
                </ClayButton>
              </Link>
            </div>
          </ClayCard>
        </div>
      </section>

      {/* Volume-Based Shipping (Transparent, No invented discount %) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-clay bg-bookify-cream-light border-2 border-bookify-gold/60 p-8 sm:p-12 shadow-clay-card relative overflow-hidden">
          <div className="max-w-3xl space-y-4">
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-bookify-gold text-bookify-brown uppercase tracking-wider">
              Commercial Logistics
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-bookify-maroon">
              Volume-Based Business Enquiries
            </h2>
            <p className="text-base text-bookify-brown leading-relaxed">
              Do you dispatch regular shipments from Udaipur? We partner with retail shops, wholesale traders, local artisans, and online sellers to coordinate scheduled dispatches and structured handling.
            </p>

            <ul className="space-y-2 text-sm text-stone-700 pt-2 font-medium">
              <li className="flex items-center gap-2">✓ Individual parcel booking & regular shop dispatches</li>
              <li className="flex items-center gap-2">✓ Bulk parcel handling and inventory transfers</li>
              <li className="flex items-center gap-2">✓ Monthly commercial volume reviews & custom coordination</li>
            </ul>

            <div className="pt-4 flex flex-wrap gap-4">
              <Link href="/business-shipping">
                <ClayButton variant="primary" size="lg">
                  Request a Business Quote
                </ClayButton>
              </Link>
              <ClayButton
                variant="gold"
                size="lg"
                onClick={() => setWhatsappOpen(true)}
              >
                Discuss on WhatsApp
              </ClayButton>
            </div>
          </div>
        </div>
      </section>

      {/* Call to Action Section */}
      <section className="text-center max-w-4xl mx-auto px-4 space-y-6 pt-6">
        <h3 className="text-2xl sm:text-3xl font-bold text-bookify-maroon">
          Need Assistance with Parcel Booking in Udaipur?
        </h3>
        <p className="text-stone-600">
          Our logistics desk is directly reachable by call or WhatsApp. We provide transparent guidance on parcel specifications and pickup timings.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-4">
          <a href="tel:+919571612594">
            <ClayButton variant="primary" size="md">
              📞 Call Desk: 9571612594
            </ClayButton>
          </a>
          <a href="tel:+919166882968">
            <ClayButton variant="outline" size="md">
              📞 Coordinator: 9166882968
            </ClayButton>
          </a>
        </div>
      </section>

      {/* WhatsApp Modal */}
      <WhatsAppModal isOpen={whatsappOpen} onClose={() => setWhatsappOpen(false)} />
    </div>
  );
}

