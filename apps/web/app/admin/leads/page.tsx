'use client';

import React, { useEffect, useState } from 'react';
import { ClayTable } from '../../../components/ui/ClayTable';
import { ClayBadge } from '../../../components/ui/ClayBadge';
import { ClayButton } from '../../../components/ui/ClayButton';
import { adminGetLeads } from '../../../lib/api';

export default function AdminLeadsPage() {
  const [leads, setLeads] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchLeads = () => {
    const token = localStorage.getItem('bookify_admin_token') || '';
    if (!token) return;

    setLoading(true);
    adminGetLeads(token)
      .then((res) => setLeads(res?.data || []))
      .catch((err) => console.error('Failed to load leads:', err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchLeads();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-center">
        <div className="text-center sm:text-left">
          <h1 className="text-2xl font-black text-bookify-maroon font-serif text-center sm:text-left">
            Customer Inquiries & Leads Pipeline
          </h1>
          <p className="text-xs text-stone-600 mt-0.5 text-center sm:text-left">
            Incoming leads from the Connect form, visitor popups, and business enquiries.
          </p>
        </div>
        <ClayButton variant="primary" size="sm" onClick={fetchLeads}>
          Refresh Leads
        </ClayButton>
      </div>

      {loading ? (
        <div className="text-center py-12 text-stone-500 font-semibold">Loading inquiries...</div>
      ) : leads.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-2xl border border-amber-200 text-stone-600">
          No customer inquiries recorded yet.
        </div>
      ) : (
        <ClayTable
          headers={['Lead ID', 'Date', 'Name & Contact', 'Type', 'Volume / Source', 'Requirement', 'Status', 'Action']}
        >
          {leads.map((l) => (
            <tr key={l._id} className="hover:bg-amber-50/50 transition-colors">
              <td className="px-5 py-4 font-mono font-bold text-xs text-bookify-maroon">{l.leadId}</td>
              <td className="px-5 py-4 text-xs whitespace-nowrap">
                {new Date(l.createdAt).toLocaleDateString('en-IN')}
              </td>
              <td className="px-5 py-4 text-xs">
                <p className="font-bold">{l.name}</p>
                <p className="text-stone-500">{l.mobile}</p>
              </td>
              <td className="px-5 py-4 text-xs">
                <ClayBadge variant="slate">{l.customerType}</ClayBadge>
              </td>
              <td className="px-5 py-4 text-xs">
                <p className="font-semibold">{l.monthlyParcelVolume || 'Standard'}</p>
                <span className="text-[10px] text-stone-400 uppercase font-mono">{l.source}</span>
              </td>
              <td className="px-5 py-4 text-xs max-w-xs truncate">{l.shippingRequirement}</td>
              <td className="px-5 py-4 text-xs">
                <ClayBadge variant={l.status === 'NEW' ? 'gold' : 'green'}>{l.status}</ClayBadge>
              </td>
              <td className="px-5 py-4 text-xs whitespace-nowrap">
                <ClayButton
                  variant="gold"
                  size="sm"
                  onClick={() => {
                    const msg = encodeURIComponent(
                      `Hello ${l.name}! Thank you for your inquiry on Bookify Logistics Udaipur. How can we assist with your parcels?`
                    );
                    window.open(`https://wa.me/91${l.mobile}?text=${msg}`, '_blank');
                  }}
                >
                  💬 Connect WhatsApp
                </ClayButton>
              </td>
            </tr>
          ))}
        </ClayTable>
      )}
    </div>
  );
}

