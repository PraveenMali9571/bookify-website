'use client';

import React from 'react';
import { ClaySectionHeader } from '../../../components/ui/ClaySectionHeader';
import { ClayCard } from '../../../components/ui/ClayCard';

export default function TermsPage() {
  return (
    <div className="py-12 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto space-y-8">
      <ClaySectionHeader
        badge="Terms of Service"
        title="Terms & Shipping Conditions"
        subtitle="Operational standards and user agreements for Bookify parcel & courier coordination"
      />

      <ClayCard variant="raised" className="p-8 sm:p-12 space-y-6 text-sm text-stone-700 leading-relaxed">
        <h3 className="text-xl font-bold text-bookify-maroon">1. Nature of Booking Submission</h3>
        <p>
          Submitting a parcel booking request via the Bookify website registers your shipment intent and parcel details in our operational queue. It creates a reference Booking ID (BKF-YYYYMMDD-XXXXXX) with status <em>PENDING_REVIEW</em>. Actual booking confirmation, pickup dispatch, and tracking number assignment take place after operational review.
        </p>

        <h3 className="text-xl font-bold text-bookify-maroon">2. Restricted & Prohibited Items</h3>
        <p>
          The consignor expressly agrees and declares not to dispatch prohibited, hazardous, inflammable, explosive, or illegal contraband as defined under applicable Indian transport regulations. Bookify reserves the right to reject any package suspected of violating transport laws.
        </p>

        <h3 className="text-xl font-bold text-bookify-maroon">3. Dimensional & Weight Slabs</h3>
        <p>
          Chargeable weight is calculated as the higher of actual weight and volumetric weight: <code>(Length × Width × Height) / Divisor</code>. If the verified weight at the time of pickup exceeds the customer’s estimate, billing will be adjusted to reflect actual chargeable weight.
        </p>

        <h3 className="text-xl font-bold text-bookify-maroon">4. Jurisdiction</h3>
        <p>
          Any disputes arising from logistics coordination or services are subject to the exclusive jurisdiction of the competent courts in Udaipur, Rajasthan, India.
        </p>
      </ClayCard>
    </div>
  );
}

