'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, MapPin, Package, Phone, ShieldCheck, Truck, Users } from 'lucide-react';
import { ClayBadge, ClayButton, ClayCard, ClaySectionHeader } from '@/components/clay/clay';
import { useLang } from '@/lib/i18n';

export default function AboutPage() {
  const { lang, t } = useLang();
  const isHindi = lang === 'hi';

  return (
    <div className="py-12 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto space-y-12">
      <div className="text-center space-y-3">
        <ClayBadge tone="gold">
          <MapPin className="h-3.5 w-3.5 mr-1" />
          <span>{t('about.eyebrow')}</span>
        </ClayBadge>
        <h1 className="text-4xl sm:text-5xl font-black font-serif text-foreground tracking-tight">
          {t('about.title')}
        </h1>
        <p className="max-w-2xl mx-auto text-base text-muted-foreground">
          {isHindi
            ? 'उदयपुर के निवासियों, दुकानों और बढ़ते व्यवसायों के लिए विश्वसनीय पार्सल और कूरियर समाधान।'
            : 'Reliable parcel booking and courier assistance based in Udaipur, Rajasthan.'}
        </p>
      </div>

      {/* The 3 Approved Paragraphs */}
      <div className="space-y-6">
        {/* Paragraph 1 — Who We Are */}
        <ClayCard className="p-8 sm:p-10 rounded-[2.5rem] border border-border shadow-lg space-y-3 flex flex-col items-center text-center">
          <div className="inline-flex items-center justify-center gap-2 rounded-full bg-secondary px-3.5 py-1 text-xs font-bold text-primary mx-auto text-center">
            <Users className="h-3.5 w-3.5" />
            <span>{t('about.p1.title')}</span>
          </div>
          <p className="text-base text-foreground/90 leading-relaxed text-center">
            {t('about.p1')}
          </p>
        </ClayCard>

        {/* Paragraph 2 — What We Do */}
        <ClayCard className="p-8 sm:p-10 rounded-[2.5rem] border border-border shadow-lg space-y-3 flex flex-col items-center text-center">
          <div className="inline-flex items-center justify-center gap-2 rounded-full bg-secondary px-3.5 py-1 text-xs font-bold text-primary mx-auto text-center">
            <Truck className="h-3.5 w-3.5" />
            <span>{t('about.p2.title')}</span>
          </div>
          <p className="text-base text-foreground/90 leading-relaxed text-center">
            {t('about.p2')}
          </p>
        </ClayCard>

        {/* Paragraph 3 — Our Commitment */}
        <ClayCard className="p-8 sm:p-10 rounded-[2.5rem] border border-border shadow-lg space-y-3 flex flex-col items-center text-center">
          <div className="inline-flex items-center justify-center gap-2 rounded-full bg-secondary px-3.5 py-1 text-xs font-bold text-primary mx-auto text-center">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>{t('about.p3.title')}</span>
          </div>
          <p className="text-base text-foreground/90 leading-relaxed text-center">
            {t('about.p3')}
          </p>
        </ClayCard>
      </div>

      {/* Udaipur Operations Desk Summary */}
      <div className="clay-maroon rounded-[2.5rem] p-8 sm:p-10 text-primary-foreground space-y-6 shadow-xl flex flex-col items-center text-center">
        <div className="flex flex-col items-center justify-center text-center gap-4 border-b border-white/20 pb-4 w-full">
          <div>
            <h3 className="text-2xl font-bold font-serif text-center">
              {isHindi ? 'सीधे संपर्क करें — उदयपुर संचालन डेस्क' : 'Connect Directly — Udaipur Operations Desk'}
            </h3>
            <p className="text-sm text-white/80 mt-1 text-center">
              {isHindi
                ? 'हमारे 4 समर्पित टीम समन्वयकों से पार्सल पिकअप व बुकिंग सहायता लें।'
                : 'Direct support from our 4 operations coordinators for pickups and bookings.'}
            </p>
          </div>
          <p className="font-mono text-xl font-black text-gold text-center">
            +91 95716 12594
          </p>
        </div>

        <div className="flex flex-wrap justify-center gap-4 pt-2">
          <ClayButton variant="gold" size="lg" asChild>
            <Link href="/#connect" className="flex items-center justify-center">
              {t('hero.book')} <ArrowRight className="ml-1.5 h-4 w-4" />
            </Link>
          </ClayButton>
          <ClayButton variant="soft" size="lg" asChild>
            <Link href="/rate-chart" className="flex items-center justify-center">
              {t('nav.rateChart')}
            </Link>
          </ClayButton>
        </div>
      </div>
    </div>
  );
}
