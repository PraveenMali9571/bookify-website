'use client';

import React from 'react';
import Link from 'next/link';
import { ClaySectionHeader } from '../../../components/ui/ClaySectionHeader';
import { ClayCard } from '../../../components/ui/ClayCard';
import { ClayButton } from '../../../components/ui/ClayButton';

export default function AboutPage() {
  return (
    <div className="py-12 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto space-y-12">
      <ClaySectionHeader
        badge="About Bookify"
        title="Your Local Parcel & Courier Logistics Partner"
        subtitle="Bridging local businesses and residents in Udaipur with dependable shipping solutions"
      />

      <ClayCard variant="raised" className="p-8 sm:p-12 space-y-6 leading-relaxed">
        <h3 className="text-2xl font-bold text-bookify-maroon">Who We Are</h3>
        <p className="text-stone-700">
          Bookify was founded in Udaipur, Rajasthan, with a clear operational mission: to eliminate the hassle and guesswork from parcel dispatches and courier shipping. Whether you are an artisan shipping marble artifacts, an online apparel retailer, a local shop owner, or a resident sending household packages to family, Bookify provides coordinated booking, doorstep pickup, and reliable dispatch handling.
        </p>

        <h3 className="text-xl font-bold text-bookify-maroon pt-4">Our Core Values</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-2">
          <div className="p-4 rounded-2xl bg-bookify-cream border border-amber-200">
            <h4 className="font-bold text-bookify-maroon mb-1">1. Transparency</h4>
            <p className="text-xs text-stone-600">
              Clear weight calculations, real pickup coordination, and honest service commitments without hidden surcharges.
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-bookify-cream border border-amber-200">
            <h4 className="font-bold text-bookify-maroon mb-1">2. Accessibility</h4>
            <p className="text-xs text-stone-600">
              Direct access to our logistics desk coordinators via phone and WhatsApp, ensuring immediate operational assistance.
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-bookify-cream border border-amber-200">
            <h4 className="font-bold text-bookify-maroon mb-1">3. Compliance</h4>
            <p className="text-xs text-stone-600">
              Registered business practices with verified GST, Udyam credentials, and rigorous carrier partnership standards.
            </p>
          </div>
        </div>

        <div className="pt-6 border-t border-amber-200 flex flex-wrap gap-4">
          <Link href="/booking">
            <ClayButton variant="primary" size="md">
              Book a Parcel Online
            </ClayButton>
          </Link>
          <Link href="/documents">
            <ClayButton variant="outline" size="md">
              View Business Credentials
            </ClayButton>
          </Link>
        </div>
      </ClayCard>
    </div>
  );
}

