'use client';

import React from 'react';
import Link from 'next/link';
import { useLanguage } from '../../../i18n/LanguageContext';
import { ClaySectionHeader } from '../../../components/ui/ClaySectionHeader';
import { ClayCard } from '../../../components/ui/ClayCard';
import { ClayButton } from '../../../components/ui/ClayButton';

export default function ServicesPage() {
  const { t } = useLanguage();

  return (
    <div className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-12">
      <ClaySectionHeader
        badge="Reliable Services"
        title={t.services.title}
        subtitle={t.services.subtitle}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Service 1 */}
        <ClayCard variant="raised" className="space-y-4 p-8">
          <span className="text-4xl">📦</span>
          <h3 className="text-2xl font-bold text-bookify-maroon">{t.services.parcelDelivery}</h3>
          <p className="text-stone-700 leading-relaxed">{t.services.parcelDeliveryDesc}</p>
          <ul className="text-sm text-stone-600 space-y-1.5 pt-2">
            <li>✓ Consumer goods and personal parcels</li>
            <li>✓ Clear dimensional and actual weight checking</li>
            <li>✓ Scheduled doorstep pickup coordination in Udaipur</li>
          </ul>
          <div className="pt-4">
            <Link href="/booking">
              <ClayButton variant="primary" size="md">
                Book Parcel
              </ClayButton>
            </Link>
          </div>
        </ClayCard>

        {/* Service 2 */}
        <ClayCard variant="raised" className="space-y-4 p-8">
          <span className="text-4xl">✉️</span>
          <h3 className="text-2xl font-bold text-bookify-maroon">{t.services.expressCourier}</h3>
          <p className="text-stone-700 leading-relaxed">{t.services.expressCourierDesc}</p>
          <ul className="text-sm text-stone-600 space-y-1.5 pt-2">
            <li>✓ Legal contracts, certificates, and business mail</li>
            <li>✓ Secure document envelope handling</li>
            <li>✓ Prompt dispatch coordination</li>
          </ul>
          <div className="pt-4">
            <Link href="/booking">
              <ClayButton variant="primary" size="md">
                Dispatch Documents
              </ClayButton>
            </Link>
          </div>
        </ClayCard>

        {/* Service 3 */}
        <ClayCard variant="raised" className="space-y-4 p-8">
          <span className="text-4xl">🚪</span>
          <h3 className="text-2xl font-bold text-bookify-maroon">{t.services.doorstepPickup}</h3>
          <p className="text-stone-700 leading-relaxed">{t.services.doorstepPickupDesc}</p>
          <ul className="text-sm text-stone-600 space-y-1.5 pt-2">
            <li>✓ Residential & commercial pickup in Udaipur city</li>
            <li>✓ Flexible morning/afternoon pickup slots</li>
            <li>✓ Verified courier partner handoff</li>
          </ul>
          <div className="pt-4">
            <Link href="/contact">
              <ClayButton variant="gold" size="md">
                Request Pickup Slot
              </ClayButton>
            </Link>
          </div>
        </ClayCard>

        {/* Service 4 */}
        <ClayCard variant="raised" className="space-y-4 p-8">
          <span className="text-4xl">🏭</span>
          <h3 className="text-2xl font-bold text-bookify-maroon">{t.services.businessBulk}</h3>
          <p className="text-stone-700 leading-relaxed">{t.services.businessBulkDesc}</p>
          <ul className="text-sm text-stone-600 space-y-1.5 pt-2">
            <li>✓ Batch manifest documentation</li>
            <li>✓ Volume shipment planning</li>
            <li>✓ Dedicated account coordinator</li>
          </ul>
          <div className="pt-4">
            <Link href="/business-shipping">
              <ClayButton variant="gold" size="md">
                Commercial Shipping Enquiries
              </ClayButton>
            </Link>
          </div>
        </ClayCard>
      </div>
    </div>
  );
}

