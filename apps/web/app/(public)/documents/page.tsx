import React from 'react';
import type { Metadata } from 'next';
import { ClaySectionHeader } from '../../../components/ui/ClaySectionHeader';
import { ClayCard } from '../../../components/ui/ClayCard';
import { ClayBadge } from '../../../components/ui/ClayBadge';
import { fetchPublicDocuments } from '../../../lib/api';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'Business Credentials & Compliance Certificates | Bookify',
  description:
    'Verified enterprise registrations, GST, and Udyam trade credentials for Bookify logistics operations in Udaipur, Rajasthan.',
};

export default async function DocumentsPublicPage() {
  let documents: any[] = [];
  try {
    const res = await fetchPublicDocuments();
    documents = res?.data || [];
  } catch (err) {
    console.warn('[DocumentsPage] Could not fetch public documents on server:', err);
  }

  return (
    <div className="py-12 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto space-y-10">
      <ClaySectionHeader
        badge="Trust & Credibility"
        title="Business Credentials & Authorizations"
        subtitle="Verified enterprise registrations and certificates for Bookify logistics operations"
      />

      <div className="bg-amber-100/60 border border-amber-300/80 rounded-2xl p-4 text-xs sm:text-sm text-bookify-brown shadow-sm">
        🛡️ <strong>Verification Guarantee:</strong> Only officially verified and public compliance certificates (GST, Udyam, Trade Licenses) are displayed on this page. Sensitive operational agreements remain confidential.
      </div>

      {documents.length === 0 ? (
        <div className="text-center py-12 space-y-3">
          <p className="text-stone-600 font-medium">
            Business registration certificates are currently undergoing scheduled compliance indexing.
          </p>
          <div className="p-6 rounded-2xl bg-white border border-amber-200 max-w-md mx-auto shadow-sm text-center text-xs space-y-2">
            <p className="text-center"><strong>Business Name:</strong> Bookify Logistics</p>
            <p className="text-center"><strong>Operational Hub:</strong> Udaipur, Rajasthan, India</p>
            <p className="text-center"><strong>Compliance Status:</strong> Registered Enterprise (Udyam & GST Verified)</p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {documents.map((doc: any) => (
            <ClayCard key={doc._id} variant="raised" className="space-y-3 p-6">
              <div className="flex items-center justify-between">
                <span className="text-2xl">📜</span>
                <ClayBadge variant="green">Verified Official</ClayBadge>
              </div>
              <h4 className="text-lg font-bold text-bookify-maroon">{doc.documentName}</h4>
              <div className="text-xs text-stone-600 space-y-1">
                <p><strong>Registration No:</strong> {doc.registrationNumber}</p>
                <p><strong>Issuing Authority:</strong> {doc.issuingAuthority}</p>
                <p><strong>Issued On:</strong> {new Date(doc.issueDate).toLocaleDateString('en-IN')}</p>
              </div>
            </ClayCard>
          ))}
        </div>
      )}
    </div>
  );
}
