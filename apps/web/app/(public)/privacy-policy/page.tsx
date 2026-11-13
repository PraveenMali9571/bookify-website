'use client';

import React from 'react';
import { ClaySectionHeader } from '../../../components/ui/ClaySectionHeader';
import { ClayCard } from '../../../components/ui/ClayCard';

export default function PrivacyPolicyPage() {
  return (
    <div className="py-12 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto space-y-8">
      <ClaySectionHeader
        badge="Compliance & Privacy"
        title="Privacy Policy"
        subtitle="How Bookify collects, uses, and safeguards customer logistics information"
      />

      <ClayCard variant="raised" className="p-8 sm:p-12 space-y-6 text-sm text-stone-700 leading-relaxed">
        <h3 className="text-xl font-bold text-bookify-maroon">1. Information We Collect</h3>
        <p>
          Bookify collects personal and shipment details strictly when explicitly submitted by the user through our parcel booking request form, connect enquiry form, or customer support touchpoints. This includes:
        </p>
        <ul className="list-disc pl-5 space-y-1 text-stone-600">
          <li>Sender and receiver names, contact telephone numbers, and addresses.</li>
          <li>PIN codes, destination cities, and parcel physical dimensions.</li>
          <li>Logistics coordination preferences (pickup dates and preferred time windows).</li>
        </ul>
        <p>
          We do not collect personal contact numbers simply because a visitor opens our website. Anonymous traffic analytics are recorded separately from submitted leads.
        </p>

        <h3 className="text-xl font-bold text-bookify-maroon">2. Purpose of Data Processing</h3>
        <p>
          Collected data is used solely to coordinate pickup, evaluate transit routing, verify parcel contents declarations, communicate dispatch updates via call or WhatsApp, and generate administrative operational reports.
        </p>

        <h3 className="text-xl font-bold text-bookify-maroon">3. Data Sharing & Third Parties</h3>
        <p>
          Shipment addresses and contact details are shared only with verified operational logistics personnel and approved carrier partners responsible for physical pickup and transit. We never sell customer records to advertisers.
        </p>

        <h3 className="text-xl font-bold text-bookify-maroon">4. Contact Desk</h3>
        <p>
          For privacy inquiries or data update requests, contact our compliance officer at <strong>support@bookify.in</strong> or call <strong>+91 9571612594</strong>.
        </p>
      </ClayCard>
    </div>
  );
}

