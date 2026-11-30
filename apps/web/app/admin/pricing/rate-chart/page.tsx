'use client';

import React, { useEffect, useState } from 'react';
import { ClayTable } from '../../../../components/ui/ClayTable';
import { ClayBadge } from '../../../../components/ui/ClayBadge';
import { ClayButton } from '../../../../components/ui/ClayButton';
import { ClayModal } from '../../../../components/ui/ClayModal';
import { ClayInput } from '../../../../components/ui/ClayInput';
import { ClaySelect } from '../../../../components/ui/ClaySelect';
import { adminGetRates, adminCreateRate } from '../../../../lib/api';

export default function AdminRateChartPage() {
  const [rates, setRates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // New Rate Form
  const [carrier, setCarrier] = useState('Intra-City Express');
  const [zone, setZone] = useState('LOCAL_UDAIPUR');
  const [baseRate, setBaseRate] = useState('60');
  const [addPerKg, setAddPerKg] = useState('35');
  const [divisor, setDivisor] = useState('5000');
  const [gst, setGst] = useState('18');
  const [docket, setDocket] = useState('15');
  const [transit, setTransit] = useState('1-2 Days');

  const fetchRatesList = () => {
    const token = localStorage.getItem('bookify_admin_token') || '';
    if (!token) return;

    setLoading(true);
    adminGetRates(token)
      .then((res) => setRates(res?.data || []))
      .catch((err) => console.error('Failed to load rates:', err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchRatesList();
  }, []);

  const handleCreateRate = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('bookify_admin_token') || '';
    setIsSubmitting(true);

    try {
      await adminCreateRate(token, {
        serviceCarrier: carrier,
        destinationZone: zone,
        minWeightKg: 0,
        maxWeightKg: 0.5,
        baseRateInr: parseFloat(baseRate) || 0,
        additionalWeightPerKgRateInr: parseFloat(addPerKg) || 0,
        volumetricDivisor: parseFloat(divisor) || 5000,
        gstPercentage: parseFloat(gst) || 18,
        docketChargeInr: parseFloat(docket) || 0,
        transitEstimateDays: transit,
        status: 'ACTIVE',
        effectiveFrom: new Date().toISOString(),
      });

      setShowAddModal(false);
      fetchRatesList();
    } catch (err: any) {
      alert(err.message || 'Failed to create rate slab');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-center justify-between gap-4 text-center">
        <div className="text-center">
          <div className="flex items-center justify-center gap-2">
            <h1 className="text-2xl font-black text-bookify-maroon font-serif text-center">
              Confidential Retail Rate Chart
            </h1>
            <span className="text-[10px] font-bold bg-amber-200 text-amber-900 px-2 py-0.5 rounded">
              Internal Only
            </span>
          </div>
          <p className="text-xs text-stone-600 mt-0.5 text-center">
            Internal pricing matrix for staff quoting. Strictly hidden from public visitors.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <ClayButton variant="primary" size="sm" onClick={() => setShowAddModal(true)}>
            + Add Rate Slab
          </ClayButton>
          <ClayButton variant="outline" size="sm" onClick={fetchRatesList}>
            Refresh
          </ClayButton>
        </div>
      </div>

      <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-stone-700">
        🔒 <strong>Access Notice:</strong> Only staff members with <code>pricing.view</code> and <code>pricing.create</code> permissions can view or modify these rates. No public endpoint exposes this tariff table.
      </div>

      {loading ? (
        <div className="text-center py-12 text-stone-500 font-semibold">Loading rates...</div>
      ) : rates.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-2xl border border-amber-200 text-stone-600">
          No rate slabs configured yet.
        </div>
      ) : (
        <ClayTable
          headers={[
            'Carrier / Service',
            'Destination Zone',
            'Base Slab',
            'Base Rate',
            'Addl / Kg',
            'Divisor',
            'GST',
            'Docket',
            'Transit Est.',
            'Effective From',
            'Status',
          ]}
        >
          {rates.map((r) => (
            <tr key={r._id} className="hover:bg-amber-50/50 transition-colors">
              <td className="px-5 py-3.5 font-bold text-xs text-bookify-maroon">{r.serviceCarrier}</td>
              <td className="px-5 py-3.5 text-xs font-semibold">{r.destinationZone}</td>
              <td className="px-5 py-3.5 text-xs">{r.minWeightKg} - {r.maxWeightKg} kg</td>
              <td className="px-5 py-3.5 text-xs font-bold text-emerald-800">₹{r.baseRateInr}</td>
              <td className="px-5 py-3.5 text-xs">₹{r.additionalWeightPerKgRateInr}</td>
              <td className="px-5 py-3.5 text-xs font-mono">{r.volumetricDivisor}</td>
              <td className="px-5 py-3.5 text-xs">{r.gstPercentage}%</td>
              <td className="px-5 py-3.5 text-xs">₹{r.docketChargeInr}</td>
              <td className="px-5 py-3.5 text-xs">{r.transitEstimateDays}</td>
              <td className="px-5 py-3.5 text-xs whitespace-nowrap">
                {new Date(r.effectiveFrom).toLocaleDateString('en-IN')}
              </td>
              <td className="px-5 py-3.5 text-xs">
                <ClayBadge variant={r.status === 'ACTIVE' ? 'green' : 'slate'}>
                  {r.status}
                </ClayBadge>
              </td>
            </tr>
          ))}
        </ClayTable>
      )}

      {/* Add Rate Slab Modal */}
      {showAddModal && (
        <ClayModal
          isOpen={true}
          onClose={() => setShowAddModal(false)}
          title="Configure New Retail Rate Slab"
          maxWidth="lg"
        >
          <form onSubmit={handleCreateRate} className="space-y-4 text-xs sm:text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <ClayInput
                label="Carrier Service Name *"
                required
                value={carrier}
                onChange={(e) => setCarrier(e.target.value)}
                placeholder="e.g. Udaipur Intra-City Express"
              />
              <ClaySelect
                label="Destination Zone *"
                value={zone}
                onChange={(e) => setZone(e.target.value)}
                options={[
                  { value: 'LOCAL_UDAIPUR', label: 'LOCAL_UDAIPUR (313xxx)' },
                  { value: 'RAJASTHAN_REGIONAL', label: 'RAJASTHAN_REGIONAL (30-34)' },
                  { value: 'NORTH_ZONE', label: 'NORTH_ZONE (Delhi, UP, Punjab, Haryana)' },
                  { value: 'WEST_ZONE', label: 'WEST_ZONE (Gujarat, Maharashtra)' },
                  { value: 'SOUTH_ZONE', label: 'SOUTH_ZONE (South India)' },
                  { value: 'EAST_ZONE', label: 'EAST_ZONE (East & Central)' },
                  { value: 'REST_OF_INDIA', label: 'REST_OF_INDIA (National Default)' },
                ]}
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <ClayInput
                label="Base Rate (₹) *"
                type="number"
                required
                value={baseRate}
                onChange={(e) => setBaseRate(e.target.value)}
              />
              <ClayInput
                label="Addl / Kg (₹) *"
                type="number"
                required
                value={addPerKg}
                onChange={(e) => setAddPerKg(e.target.value)}
              />
              <ClayInput
                label="Volumetric Divisor"
                type="number"
                required
                value={divisor}
                onChange={(e) => setDivisor(e.target.value)}
              />
              <ClayInput
                label="GST (%)"
                type="number"
                required
                value={gst}
                onChange={(e) => setGst(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <ClayInput
                label="Docket / Handling Charge (₹)"
                type="number"
                value={docket}
                onChange={(e) => setDocket(e.target.value)}
              />
              <ClayInput
                label="Transit Estimate (Days)"
                value={transit}
                onChange={(e) => setTransit(e.target.value)}
                placeholder="e.g. 2-3 Business Days"
              />
            </div>

            <div className="pt-3 border-t border-amber-200 flex justify-end gap-3">
              <ClayButton
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowAddModal(false)}
              >
                Cancel
              </ClayButton>
              <ClayButton type="submit" variant="primary" size="md" isLoading={isSubmitting}>
                Save Rate Slab
              </ClayButton>
            </div>
          </form>
        </ClayModal>
      )}
    </div>
  );
}

