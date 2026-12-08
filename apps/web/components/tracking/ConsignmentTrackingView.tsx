'use client';

import React from 'react';
import { CheckCircle2, Clock, MapPin, Package, RotateCcw, Truck } from 'lucide-react';
import { ClayCard } from '@/components/ui/ClayCard';
import type { IndiaPostConsignmentTrackingDto } from '@/lib/api';

function formatIstDateTime(isoOrDate?: string | null, fallbackTime?: string | null): string {
  if (!isoOrDate) return fallbackTime || '—';
  const parsed = Date.parse(isoOrDate);
  if (Number.isNaN(parsed)) {
    return fallbackTime ? `${isoOrDate} ${fallbackTime}` : isoOrDate;
  }
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(parsed));
}

export function ConsignmentTrackingView({
  tracking,
  isHindi = false,
}: {
  tracking: IndiaPostConsignmentTrackingDto;
  isHindi?: boolean;
}) {
  const isDelivered = tracking.deliveryStatus.toLowerCase() === 'delivered';

  return (
    <div className="space-y-5">
      <ClayCard variant="raised" className="p-5 sm:p-6 border border-amber-200/80 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-200/70 pb-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-bookify-maroon text-white flex items-center justify-center shrink-0">
              <Package className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider font-bold text-stone-500">
                {isHindi ? 'कंसाइनमेंट नंबर' : 'Consignment Number'}
              </p>
              <p className="font-mono text-lg font-black text-bookify-maroon">
                {tracking.articleNumber}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {tracking.hasRts && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-900 px-3 py-1 text-xs font-bold">
                <RotateCcw className="h-3.5 w-3.5" />
                {isHindi ? 'रिटर्न टू सेंडर (RTS)' : 'Return to Sender (RTS)'}
              </span>
            )}
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold capitalize ${
                isDelivered
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-sky-100 text-sky-900'
              }`}
            >
              {isDelivered ? (
                <CheckCircle2 className="h-3.5 w-3.5" />
              ) : (
                <Truck className="h-3.5 w-3.5" />
              )}
              {tracking.deliveryStatus}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
          <div className="bg-bookify-cream/70 rounded-xl p-3">
            <p className="text-stone-500 font-semibold text-[10px] uppercase">
              {isHindi ? 'बुकिंग स्थान' : 'Booked At'}
            </p>
            <p className="font-bold text-stone-800 mt-0.5">{tracking.bookedAt || '—'}</p>
          </div>
          <div className="bg-bookify-cream/70 rounded-xl p-3">
            <p className="text-stone-500 font-semibold text-[10px] uppercase">
              {isHindi ? 'बुकिंग तिथि' : 'Booked On'}
            </p>
            <p className="font-bold text-stone-800 mt-0.5">
              {formatIstDateTime(tracking.bookedOn)}
            </p>
          </div>
          <div className="bg-bookify-cream/70 rounded-xl p-3">
            <p className="text-stone-500 font-semibold text-[10px] uppercase">
              {isHindi ? 'स्रोत पिन' : 'Origin PIN'}
            </p>
            <p className="font-mono font-bold text-stone-800 mt-0.5">
              {tracking.originPincode || '—'}
            </p>
          </div>
          <div className="bg-bookify-cream/70 rounded-xl p-3">
            <p className="text-stone-500 font-semibold text-[10px] uppercase">
              {isHindi ? 'गंतव्य पिन' : 'Destination PIN'}
            </p>
            <p className="font-mono font-bold text-stone-800 mt-0.5">
              {tracking.destinationPincode || '—'}
            </p>
          </div>
          <div className="bg-bookify-cream/70 rounded-xl p-3">
            <p className="text-stone-500 font-semibold text-[10px] uppercase">
              {isHindi ? 'डिलीवरी स्थान' : 'Delivery Office'}
            </p>
            <p className="font-bold text-stone-800 mt-0.5">
              {tracking.deliveryLocation || '—'}
            </p>
          </div>
          <div className="bg-bookify-cream/70 rounded-xl p-3">
            <p className="text-stone-500 font-semibold text-[10px] uppercase">
              {isHindi ? 'सेवा प्रकार' : 'Article Type'}
            </p>
            <p className="font-mono font-bold text-stone-800 mt-0.5">
              {tracking.articleType || '—'}
            </p>
          </div>
        </div>
      </ClayCard>

      <ClayCard variant="raised" className="p-5 sm:p-6 border border-amber-200/80 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-black text-bookify-maroon uppercase tracking-wider">
            {isHindi ? 'ट्रैकिंग इतिहास (IST)' : 'Tracking History (IST)'}
          </h3>
          <span className="text-xs text-stone-500 font-semibold">
            {tracking.events.length} {isHindi ? 'इवेंट' : 'events'}
          </span>
        </div>

        {tracking.events.length === 0 ? (
          <p className="text-xs text-stone-500 py-4 text-center">
            {isHindi
              ? 'इस कंसाइनमेंट के लिए अभी कोई ट्रैकिंग इवेंट उपलब्ध नहीं है।'
              : 'No tracking events are currently available for this consignment.'}
          </p>
        ) : (
          <ol className="relative border-l-2 border-bookify-gold/60 ml-3 space-y-5">
            {tracking.events.map((ev, idx) => (
              <li key={`${ev.date || ''}-${ev.event}-${idx}`} className="ml-5 relative">
                <span
                  className={`absolute -left-[27px] top-1 h-3 w-3 rounded-full border-2 border-white ${
                    idx === 0 ? 'bg-bookify-maroon ring-4 ring-amber-200/70' : 'bg-bookify-gold'
                  }`}
                />
                <div className="rounded-2xl bg-bookify-cream/60 border border-amber-200/60 p-3.5 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-bold text-stone-900">{ev.event}</p>
                    <span className="inline-flex items-center gap-1 text-[11px] font-mono text-stone-600">
                      <Clock className="h-3 w-3" />
                      {formatIstDateTime(ev.date, ev.time)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-stone-600">
                    {ev.office && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3 text-bookify-maroon" />
                        {ev.office}
                      </span>
                    )}
                    {ev.remarks && (
                      <span className="text-stone-700 italic">Remarks: {ev.remarks}</span>
                    )}
                    {ev.rts && (
                      <span className="inline-flex items-center gap-1 text-amber-800 font-bold">
                        <RotateCcw className="h-3 w-3" />
                        RTS
                      </span>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ol>
        )}
      </ClayCard>
    </div>
  );
}
