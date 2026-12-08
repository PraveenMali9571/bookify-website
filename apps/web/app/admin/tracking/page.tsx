'use client';

import React, { useMemo, useState } from 'react';
import { AlertCircle, Eye, Search, Truck } from 'lucide-react';
import { ClayCard } from '@/components/ui/ClayCard';
import { ClayInput } from '@/components/ui/ClayInput';
import { ClayButton } from '@/components/ui/ClayButton';
import { ClayModal } from '@/components/ui/ClayModal';
import { ConsignmentTrackingView } from '@/components/tracking/ConsignmentTrackingView';
import {
  adminBulkTrackConsignments,
  adminTrackConsignment,
  type IndiaPostBulkTrackingDto,
  type IndiaPostConsignmentTrackingDto,
} from '@/lib/api';

const CONSIGNMENT_REGEX = /^[A-Z0-9]{5,30}$/;

function parseBulkInput(raw: string) {
  const tokens = raw
    .split(/[\s,]+/)
    .map((t) => t.trim().toUpperCase())
    .filter(Boolean);

  const seen = new Set<string>();
  const valid: string[] = [];
  const invalid: string[] = [];
  let duplicates = 0;

  for (const token of tokens) {
    if (seen.has(token)) {
      duplicates++;
      continue;
    }
    seen.add(token);
    if (CONSIGNMENT_REGEX.test(token)) {
      valid.push(token);
    } else {
      invalid.push(token);
    }
  }

  return { valid, invalid, duplicates };
}

export default function AdminTrackingPage() {
  const [activeTab, setActiveTab] = useState<'single' | 'bulk'>('single');

  // Single Tracking State
  const [singleArticle, setSingleArticle] = useState('');
  const [singleLoading, setSingleLoading] = useState(false);
  const [singleError, setSingleError] = useState<string | null>(null);
  const [singleResult, setSingleResult] = useState<IndiaPostConsignmentTrackingDto | null>(null);

  // Bulk Tracking State
  const [bulkText, setBulkText] = useState('');
  const [bulkLoading, setBulkLoading] = useState(false);
  const [bulkError, setBulkError] = useState<string | null>(null);
  const [bulkResult, setBulkResult] = useState<IndiaPostBulkTrackingDto | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<IndiaPostConsignmentTrackingDto | null>(null);

  const parsedPreview = useMemo(() => parseBulkInput(bulkText), [bulkText]);

  const handleSingleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (singleLoading) return;
    const token = localStorage.getItem('bookify_admin_token') || '';
    if (!token) return;

    const cleaned = singleArticle.trim().toUpperCase();
    if (!CONSIGNMENT_REGEX.test(cleaned)) {
      setSingleError('Invalid consignment number format (e.g., RK775227016IN).');
      return;
    }

    setSingleLoading(true);
    setSingleError(null);
    setSingleResult(null);

    try {
      const res = await adminTrackConsignment(token, cleaned);
      setSingleResult(res.data);
    } catch (err: any) {
      setSingleError(err?.message || 'Failed to track consignment.');
    } finally {
      setSingleLoading(false);
    }
  };

  const handleBulkTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (bulkLoading) return;
    const token = localStorage.getItem('bookify_admin_token') || '';
    if (!token) return;

    if (parsedPreview.valid.length === 0) {
      setBulkError('Please enter at least 1 valid consignment number.');
      return;
    }
    if (parsedPreview.valid.length > 500) {
      setBulkError(
        `Maximum 500 unique consignment numbers allowed per request (currently ${parsedPreview.valid.length}).`
      );
      return;
    }

    setBulkLoading(true);
    setBulkError(null);
    setBulkResult(null);

    try {
      const res = await adminBulkTrackConsignments(token, parsedPreview.valid);
      setBulkResult(res.data);
    } catch (err: any) {
      setBulkError(err?.message || 'Bulk tracking request failed.');
    } finally {
      setBulkLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="text-center space-y-1">
        <div className="flex items-center justify-center gap-2">
          <Truck className="w-6 h-6 text-bookify-maroon" />
          <h1 className="text-2xl font-black text-bookify-maroon font-serif">
            India Post Consignment Tracking
          </h1>
        </div>
        <p className="text-xs text-stone-600">
          Track individual or up to 500 bulk consignments via the official India Post tracking API.
        </p>

        <div className="flex justify-center gap-2 pt-3">
          <button
            type="button"
            onClick={() => setActiveTab('single')}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition ${
              activeTab === 'single'
                ? 'bg-bookify-maroon text-white shadow'
                : 'bg-white border border-amber-200 text-stone-700 hover:bg-amber-50'
            }`}
          >
            Single Tracking
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('bulk')}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition ${
              activeTab === 'bulk'
                ? 'bg-bookify-maroon text-white shadow'
                : 'bg-white border border-amber-200 text-stone-700 hover:bg-amber-50'
            }`}
          >
            Bulk Tracking (Max 500)
          </button>
        </div>
      </div>

      {activeTab === 'single' ? (
        <div className="space-y-6">
          <ClayCard variant="raised" className="p-6 border border-amber-200/80">
            <form onSubmit={handleSingleTrack} className="flex flex-col sm:flex-row gap-3 items-end">
              <div className="flex-1 w-full">
                <ClayInput
                  label="Consignment Number"
                  placeholder="e.g. RK775227016IN"
                  value={singleArticle}
                  onChange={(e) => {
                    setSingleArticle(e.target.value.toUpperCase());
                    setSingleError(null);
                  }}
                  required
                />
              </div>
              <ClayButton type="submit" variant="primary" size="md" isLoading={singleLoading}>
                <Search className="w-4 h-4 mr-1.5" />
                Track Consignment
              </ClayButton>
            </form>

            {singleError && (
              <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{singleError}</span>
              </div>
            )}
          </ClayCard>

          {singleResult && <ConsignmentTrackingView tracking={singleResult} />}
        </div>
      ) : (
        <div className="space-y-6">
          <ClayCard variant="raised" className="p-6 border border-amber-200/80 space-y-4">
            <form onSubmit={handleBulkTrack} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1.5">
                  Consignment Numbers (comma or newline separated, max 500 unique)
                </label>
                <textarea
                  rows={5}
                  value={bulkText}
                  onChange={(e) => {
                    setBulkText(e.target.value);
                    setBulkError(null);
                  }}
                  placeholder={'RK775227016IN\nRK440375064IN, RK815417418IN'}
                  className="w-full rounded-2xl border border-amber-300 bg-white px-4 py-3 font-mono text-xs text-stone-800 focus:outline-none focus:ring-2 focus:ring-bookify-gold"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex flex-wrap gap-3 text-stone-600">
                  <span>
                    Valid unique:{' '}
                    <strong
                      className={
                        parsedPreview.valid.length > 500 ? 'text-red-600' : 'text-emerald-700'
                      }
                    >
                      {parsedPreview.valid.length}
                    </strong>{' '}
                    / 500
                  </span>
                  <span>
                    Invalid:{' '}
                    <strong className={parsedPreview.invalid.length > 0 ? 'text-amber-700' : ''}>
                      {parsedPreview.invalid.length}
                    </strong>
                  </span>
                  <span>Duplicates removed: {parsedPreview.duplicates}</span>
                </div>

                <ClayButton type="submit" variant="primary" size="md" isLoading={bulkLoading}>
                  <Search className="w-4 h-4 mr-1.5" />
                  Track Bulk Consignments
                </ClayButton>
              </div>
            </form>

            {bulkError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{bulkError}</span>
              </div>
            )}
          </ClayCard>

          {bulkResult && (
            <div className="space-y-4">
              {(bulkResult.missingArticles.length > 0 || bulkResult.invalidArticles.length > 0) && (
                <ClayCard variant="raised" className="p-4 border border-amber-300 bg-amber-50/70 text-xs space-y-1.5">
                  {bulkResult.missingArticles.length > 0 && (
                    <p className="text-amber-900">
                      <strong>Not returned / Unavailable ({bulkResult.missingArticles.length}):</strong>{' '}
                      <span className="font-mono">{bulkResult.missingArticles.join(', ')}</span>
                    </p>
                  )}
                  {bulkResult.invalidArticles.length > 0 && (
                    <p className="text-red-800">
                      <strong>Invalid format skipped ({bulkResult.invalidArticles.length}):</strong>{' '}
                      <span className="font-mono">{bulkResult.invalidArticles.join(', ')}</span>
                    </p>
                  )}
                </ClayCard>
              )}

              <ClayCard variant="raised" className="overflow-hidden border border-amber-200/80">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-bookify-cream text-stone-700 uppercase font-bold border-b border-amber-200">
                      <tr>
                        <th className="py-3 px-4">Consignment No</th>
                        <th className="py-3 px-4">Latest Event</th>
                        <th className="py-3 px-4">Date &amp; Time</th>
                        <th className="py-3 px-4">Location</th>
                        <th className="py-3 px-4">Delivery Status</th>
                        <th className="py-3 px-4 text-right">History</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-amber-100">
                      {bulkResult.results.map((item) => {
                        const latest = item.events[0];
                        return (
                          <tr key={item.articleNumber} className="hover:bg-amber-50/40">
                            <td className="py-3 px-4 font-mono font-bold text-bookify-maroon">
                              {item.articleNumber}
                            </td>
                            <td className="py-3 px-4 text-stone-800">
                              {latest?.event || 'No events'}
                            </td>
                            <td className="py-3 px-4 font-mono text-stone-600">
                              {latest?.date
                                ? new Intl.DateTimeFormat('en-IN', {
                                    timeZone: 'Asia/Kolkata',
                                    dateStyle: 'short',
                                    timeStyle: 'short',
                                  }).format(new Date(latest.date))
                                : '—'}
                            </td>
                            <td className="py-3 px-4 text-stone-700">
                              {latest?.office || item.deliveryLocation || '—'}
                            </td>
                            <td className="py-3 px-4">
                              <span className="inline-block rounded-full bg-stone-100 px-2.5 py-0.5 font-semibold capitalize text-stone-800">
                                {item.deliveryStatus}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right">
                              <button
                                type="button"
                                onClick={() => setSelectedDetail(item)}
                                className="inline-flex items-center gap-1 rounded-lg bg-bookify-maroon/10 text-bookify-maroon px-2.5 py-1 font-bold hover:bg-bookify-maroon/20"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                View
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </ClayCard>
            </div>
          )}
        </div>
      )}

      {selectedDetail && (
        <ClayModal
          isOpen={Boolean(selectedDetail)}
          onClose={() => setSelectedDetail(null)}
          title={`Tracking History — ${selectedDetail.articleNumber}`}
        >
          <div className="max-h-[75vh] overflow-y-auto pr-1">
            <ConsignmentTrackingView tracking={selectedDetail} />
          </div>
        </ClayModal>
      )}
    </div>
  );
}
