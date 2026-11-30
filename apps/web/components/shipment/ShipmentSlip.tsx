'use client';

import React, { useState } from 'react';
import { resolveApiAssetUrl } from '@/lib/api';

export function isDisplayableValue(val: unknown): boolean {
  if (val === null || val === undefined) return false;
  if (typeof val === 'string') return val.trim().length > 0;
  if (Array.isArray(val)) return val.length > 0;
  if (typeof val === 'object') return Object.keys(val).length > 0;
  return true; // Preserves 0 and false
}

export function formatDisplayValue(val: unknown): string {
  if (typeof val === 'boolean') return val ? 'Yes' : 'No';
  return String(val ?? '');
}

export function resolveCustomFieldSection(cf: { key?: string }): 1 | 2 | 3 | 4 | 0 {
  const match = String(cf?.key || '').match(/^sec([1-4])_/);
  if (match) return parseInt(match[1], 10) as 1 | 2 | 3 | 4;
  return 0;
}

export function formatBookingIstDateTime(booking: any): {
  day: string;
  date: string;
  time: string;
  dateTime: string;
} {
  const raw = booking?.createdAt ? new Date(booking.createdAt) : null;
  const validDate = raw && !isNaN(raw.getTime()) ? raw : null;

  const day = validDate
    ? new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'short' }).format(validDate)
    : '';

  const date = booking?.dateKey
    ? String(booking.dateKey)
    : validDate
      ? new Intl.DateTimeFormat('en-CA', {
          timeZone: 'Asia/Kolkata',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
        }).format(validDate)
      : '';

  const time = validDate
    ? new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }).format(validDate)
    : '';

  return {
    day,
    date,
    time,
    dateTime: [date, time ? `${time} IST` : ''].filter(Boolean).join(' · '),
  };
}

interface ShipmentSlipProps {
  booking: any;
  compact?: boolean;
  isHi?: boolean;
}

export function ShipmentSlip({ booking, compact = false, isHi = false }: ShipmentSlipProps) {
  const [logoFailed, setLogoFailed] = useState(false);

  if (!booking) return null;

  const { day, date, dateTime } = formatBookingIstDateTime(booking);
  const bizName = booking.senderBusiness?.businessName?.trim() || '';
  const rawLogoUrl = booking.senderBusiness?.businessLogoUrl?.trim() || '';
  const resolvedLogoUrl = !logoFailed && rawLogoUrl ? resolveApiAssetUrl(rawLogoUrl) : '';

  const hasName = isDisplayableValue(bizName);
  const hasLogo = isDisplayableValue(resolvedLogoUrl);

  const handlingList: string[] = Array.isArray(booking.handlingInstructions)
    ? booking.handlingInstructions.filter(isDisplayableValue)
    : [];

  const billing = booking.shipmentBilling || {};
  const parcel = booking.parcel || {};

  const customFields: any[] = Array.isArray(booking.customFields)
    ? booking.customFields.filter((cf: any) => isDisplayableValue(cf?.label) && isDisplayableValue(cf?.value))
    : [];

  const sec1Fields = customFields.filter((f) => resolveCustomFieldSection(f) === 1);
  const sec2Fields = customFields.filter((f) => resolveCustomFieldSection(f) === 2);
  const sec3Fields = customFields.filter((f) => resolveCustomFieldSection(f) === 3);
  const sec4Fields = customFields.filter((f) => resolveCustomFieldSection(f) === 4);
  const legacyFields = customFields.filter((f) => resolveCustomFieldSection(f) === 0);

  const canonicalDeclared =
    billing.declaredValue !== undefined && billing.declaredValue !== null
      ? billing.declaredValue
      : parcel.declaredValueInr;

  const shipmentSpecs: Array<{ label: string; value: string }> = [];
  if (isDisplayableValue(parcel.parcelType)) {
    shipmentSpecs.push({ label: isHi ? 'श्रेणी' : 'Type', value: formatDisplayValue(parcel.parcelType) });
  }
  if (isDisplayableValue(parcel.actualWeightKg)) {
    shipmentSpecs.push({ label: isHi ? 'वजन' : 'Actual Wt', value: `${parcel.actualWeightKg} kg` });
  }
  if (isDisplayableValue(parcel.volumetricWeightKg)) {
    shipmentSpecs.push({ label: isHi ? 'वॉल्यूमेट्रिक' : 'Vol. Wt', value: `${parcel.volumetricWeightKg} kg` });
  }
  if (isDisplayableValue(parcel.chargeableWeightKg)) {
    shipmentSpecs.push({ label: isHi ? 'चार्ज वजन' : 'Chargeable', value: `${parcel.chargeableWeightKg} kg` });
  }
  if (
    isDisplayableValue(parcel.lengthCm) &&
    isDisplayableValue(parcel.widthCm) &&
    isDisplayableValue(parcel.heightCm)
  ) {
    shipmentSpecs.push({
      label: isHi ? 'आकार' : 'Dims',
      value: `${parcel.lengthCm}×${parcel.widthCm}×${parcel.heightCm} cm`,
    });
  }
  if (isDisplayableValue(billing.boxesCount)) {
    shipmentSpecs.push({ label: isHi ? 'बॉक्स' : 'Boxes', value: formatDisplayValue(billing.boxesCount) });
  }
  if (isDisplayableValue(billing.paymentMode)) {
    shipmentSpecs.push({ label: isHi ? 'भुगतान' : 'Payment', value: formatDisplayValue(billing.paymentMode) });
  }
  if (billing.paymentMode === 'COD' && isDisplayableValue(billing.codAmount)) {
    shipmentSpecs.push({ label: isHi ? 'COD' : 'COD Amt', value: `₹ ${billing.codAmount}` });
  }
  if (isDisplayableValue(canonicalDeclared)) {
    shipmentSpecs.push({ label: isHi ? 'मूल्य' : 'Declared', value: `₹ ${canonicalDeclared}` });
  }
  if (isDisplayableValue(billing.invoiceNumber)) {
    shipmentSpecs.push({ label: isHi ? 'इनवॉइस' : 'Invoice', value: formatDisplayValue(billing.invoiceNumber) });
  }
  if (isDisplayableValue(billing.ewayBillNumber)) {
    shipmentSpecs.push({ label: isHi ? 'ई-वे बिल' : 'E-Way Bill', value: formatDisplayValue(billing.ewayBillNumber) });
  }

  for (const cf of [...sec3Fields, ...sec4Fields, ...legacyFields]) {
    shipmentSpecs.push({ label: String(cf.label), value: formatDisplayValue(cf.value) });
  }

  return (
    <article
      id={compact ? undefined : 'shipment-slip'}
      className={`bg-surface text-foreground rounded-xl shadow-[var(--shadow-clay-sm)] print:rounded-none print:shadow-none print:bg-white print:m-0 ${
        compact ? 'shipment-vintage-border-compact' : 'shipment-vintage-border'
      }`}
    >
      {/* Safe inner document area inside the vintage border */}
      <div className={compact ? 'p-2 sm:p-2.5 space-y-2' : 'p-2.5 sm:p-4 space-y-2.5 sm:space-y-3'}>
        {/* SECTION A: HEADER (Compact, no oversized badges) */}
        <header className="flex flex-row items-start justify-between gap-2 border-b border-bookify-brown/60 pb-2">
          {/* Upper-Left: Customer Business Branding OR Compact Day/Date */}
          <div className="flex-1 min-w-0">
            {hasLogo || hasName ? (
              <div className="flex items-center gap-2 min-w-0">
                {hasLogo && (
                  <img
                    src={resolvedLogoUrl}
                    alt={bizName || 'Customer Business Logo'}
                    onError={() => setLogoFailed(true)}
                    className={`${compact ? 'max-h-7 max-w-[70px]' : 'max-h-9 sm:max-h-11 max-w-[90px] sm:max-w-[120px]'} w-auto object-contain shrink-0`}
                  />
                )}
                {hasName && (
                  <h2
                    className={`${
                      compact ? 'text-[11px]' : 'text-xs sm:text-base'
                    } font-black tracking-tight text-bookify-maroon font-serif uppercase text-left break-words leading-tight`}
                  >
                    {bizName}
                  </h2>
                )}
              </div>
            ) : (
              <div className={`${compact ? 'text-[10px]' : 'text-[11px] sm:text-xs'} font-semibold text-bookify-brown text-left`}>
                <span>{day}</span>
                {date && <span className="ml-1.5 font-mono text-muted-foreground">{date}</span>}
              </div>
            )}
          </div>

          {/* Upper-Right: Compact Normal-Typography Booking ID & Date/Time */}
          <div className="text-right shrink-0 space-y-0.5">
            <p className={`${compact ? 'text-[10px]' : 'text-[11px] sm:text-xs'} font-mono font-semibold text-foreground text-right`}>
              {booking.bookingId}
            </p>
            {(hasLogo || hasName) && dateTime && (
              <p className={`${compact ? 'text-[8.5px]' : 'text-[9.5px] sm:text-[10.5px]'} font-mono text-bookify-brown/80 text-right`}>
                {dateTime}
              </p>
            )}
            {!(hasLogo || hasName) && booking.createdAt && (
              <p className={`${compact ? 'text-[8.5px]' : 'text-[9.5px] sm:text-[10.5px]'} font-mono text-bookify-brown/80 text-right`}>
                {formatBookingIstDateTime(booking).time} IST
              </p>
            )}
          </div>
        </header>

        {/* SECTION B: ALWAYS TWO-COLUMN SENDER (LEFT) & RECEIVER (RIGHT) */}
        <section className="grid grid-cols-2 gap-2 sm:gap-3 items-stretch">
          {/* Left Column: Sender (Visually Secondary) */}
          <div
            className={`min-w-0 rounded-lg bg-bookify-cream-light/75 border border-border print:bg-white print:border-stone-400 ${
              compact ? 'p-1.5 space-y-0.5' : 'p-2 sm:p-3 space-y-1'
            }`}
          >
            <p className={`${compact ? 'text-[8px]' : 'text-[8.5px] sm:text-[9.5px]'} uppercase font-bold tracking-wider text-muted-foreground text-left`}>
              {isHi ? 'प्रेषक (FROM)' : 'FROM (SENDER)'}
            </p>
            <p className={`${compact ? 'text-[10px]' : 'text-[11px] sm:text-xs'} font-semibold text-foreground text-left break-words leading-snug`}>
              {booking.pickupAddress?.contactPerson}
              {isDisplayableValue(booking.customerCustomId) && (
                <span className="font-mono text-[9px] font-normal text-muted-foreground ml-1">
                  ({booking.customerCustomId})
                </span>
              )}
            </p>
            <p className={`${compact ? 'text-[8.5px]' : 'text-[10px] sm:text-[11px]'} text-foreground/85 leading-snug text-left break-words`}>
              {booking.pickupAddress?.addressLine1}
              {isDisplayableValue(booking.pickupAddress?.addressLine2) && `, ${booking.pickupAddress.addressLine2}`}
            </p>
            {isDisplayableValue(booking.pickupAddress?.landmark) && (
              <p className={`${compact ? 'text-[8px]' : 'text-[9.5px] sm:text-[10.5px]'} text-muted-foreground text-left break-words`}>
                {booking.pickupAddress.landmark}
              </p>
            )}
            <p className={`${compact ? 'text-[8.5px]' : 'text-[10px] sm:text-[11px]'} font-medium text-foreground text-left break-words`}>
              {booking.pickupAddress?.city}, {booking.pickupAddress?.state} –{' '}
              <span className="font-mono font-semibold">{booking.pickupAddress?.pincode}</span>
            </p>
            <p className={`${compact ? 'text-[8.5px]' : 'text-[10px] sm:text-[11px]'} font-mono text-foreground text-left break-words`}>
              {booking.pickupAddress?.mobile}
              {isDisplayableValue(booking.pickupAddress?.alternateMobile) && ` / ${booking.pickupAddress.alternateMobile}`}
            </p>
            {sec1Fields.length > 0 && (
              <div className="pt-1 mt-1 border-t border-border/60 space-y-0.5">
                {sec1Fields.map((cf, idx) => (
                  <p key={idx} className={`${compact ? 'text-[8px]' : 'text-[9.5px] sm:text-[10.5px]'} text-left break-words`}>
                    <span className="text-muted-foreground">{cf.label}:</span>{' '}
                    <span className="font-mono font-semibold text-foreground">{formatDisplayValue(cf.value)}</span>
                  </p>
                ))}
              </div>
            )}
          </div>

          {/* Right Column: Receiver (Stronger Visual Priority) */}
          <div
            className={`min-w-0 rounded-lg bg-surface border-2 border-bookify-brown print:bg-white print:border-black ${
              compact ? 'p-1.5 space-y-0.5' : 'p-2 sm:p-3 space-y-1'
            }`}
          >
            <p className={`${compact ? 'text-[8px]' : 'text-[8.5px] sm:text-[9.5px]'} uppercase font-black tracking-wider text-bookify-maroon text-left`}>
              {isHi ? 'प्राप्तकर्ता (TO)' : 'TO (RECIPIENT)'}
            </p>
            <p className={`${compact ? 'text-[11px]' : 'text-xs sm:text-sm'} font-black text-foreground print:text-black text-left leading-snug break-words`}>
              {booking.receiverAddress?.contactPerson}
            </p>
            <p className={`${compact ? 'text-[9px]' : 'text-[10.5px] sm:text-xs'} text-foreground print:text-black leading-snug text-left break-words`}>
              {booking.receiverAddress?.addressLine1}
              {isDisplayableValue(booking.receiverAddress?.addressLine2) && `, ${booking.receiverAddress.addressLine2}`}
            </p>
            {isDisplayableValue(booking.receiverAddress?.landmark) && (
              <p className={`${compact ? 'text-[8px]' : 'text-[9.5px] sm:text-[10.5px]'} text-bookify-brown/80 print:text-black text-left break-words`}>
                {booking.receiverAddress.landmark}
              </p>
            )}
            <p className={`${compact ? 'text-[9px]' : 'text-[10.5px] sm:text-xs'} font-bold text-foreground print:text-black text-left break-words`}>
              {booking.receiverAddress?.city}, {booking.receiverAddress?.state}
            </p>
            <p className={`${compact ? 'text-[13px]' : 'text-base sm:text-lg'} font-mono font-black tracking-wider text-bookify-maroon print:text-black text-left pt-0.5`}>
              PIN: {booking.receiverAddress?.pincode}
            </p>
            <p className={`${compact ? 'text-[9px]' : 'text-[10.5px] sm:text-xs'} font-mono font-bold text-foreground print:text-black text-left break-words`}>
              Ph: {booking.receiverAddress?.mobile}
              {isDisplayableValue(booking.receiverAddress?.alternateMobile) && ` / ${booking.receiverAddress.alternateMobile}`}
            </p>
            {isDisplayableValue(booking.receiverAddress?.preferredTimeSlot) && (
              <p className={`${compact ? 'text-[8px]' : 'text-[9.5px] sm:text-[10.5px]'} italic text-muted-foreground print:text-black text-left break-words`}>
                {booking.receiverAddress.preferredTimeSlot}
              </p>
            )}
            {sec2Fields.length > 0 && (
              <div className="pt-1 mt-1 border-t border-border/60 space-y-0.5">
                {sec2Fields.map((cf, idx) => (
                  <p key={idx} className={`${compact ? 'text-[8px]' : 'text-[9.5px] sm:text-[10.5px]'} text-left break-words`}>
                    <span className="text-muted-foreground">{cf.label}:</span>{' '}
                    <span className="font-mono font-semibold text-foreground">{formatDisplayValue(cf.value)}</span>
                  </p>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* SECTION C: DIRECT TYPOGRAPHY-BASED SHIPMENT INFORMATION (No Individual Boxes) */}
        <section className="border-t border-border pt-1.5 space-y-1">
          <div
            className={`grid grid-cols-2 sm:grid-cols-3 print:grid-cols-3 gap-x-3 gap-y-0.5 ${
              compact ? 'text-[8.5px]' : 'text-[10px] sm:text-xs'
            }`}
          >
            {shipmentSpecs.map((spec, idx) => (
              <div key={idx} className="text-left break-words">
                <span className="text-bookify-brown/85 font-medium">{spec.label}:</span>{' '}
                <span className="font-mono font-semibold text-foreground">{spec.value}</span>
              </div>
            ))}
          </div>

          {isDisplayableValue(parcel.contentsDescription) && (
            <p className={`${compact ? 'text-[8.5px]' : 'text-[10px] sm:text-xs'} text-left break-words`}>
              <span className="text-bookify-brown/85 font-medium">
                {isHi ? 'विवरण' : 'Contents'}:
              </span>{' '}
              <span className="font-semibold text-foreground">{parcel.contentsDescription}</span>
            </p>
          )}
        </section>

        {/* SECTION D: HANDLING INSTRUCTIONS (Only when populated) */}
        {handlingList.length > 0 && (
          <section className="border-t border-border pt-1 flex flex-wrap gap-x-3 gap-y-0.5">
            {handlingList.map((inst) => (
              <span
                key={inst}
                className={`${compact ? 'text-[8px]' : 'text-[9.5px] sm:text-[11px]'} font-mono font-bold text-bookify-maroon print:text-black`}
              >
                ✓ {inst.replace(/_/g, ' ')}
              </span>
            ))}
          </section>
        )}

        {/* SECTION E: SIMPLIFIED FOOTER (Only Official Bookify Logo Bottom-Right) */}
        <footer className="flex items-center justify-end pt-0.5">
          <img
            src="/assets/bookify-navbar-logo.png"
            alt="Bookify"
            className={`${compact ? 'h-5' : 'h-6 sm:h-7'} w-auto object-contain`}
          />
        </footer>
      </div>
    </article>
  );
}
