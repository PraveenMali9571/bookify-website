'use client';

import React, { useState, useId } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowLeft,
  Calculator,
  Info,
  MapPin,
  Package,
  Printer,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import { ClayButton } from '@/components/clay/clay';
import { IndiaPostRetailCalculator } from '@/components/site/IndiaPostRetailCalculator';
import { useLang } from '@/lib/i18n';
import {
  RETAIL_TARIFF_METADATA,
  INDIA_POST_PARCEL_RETAIL,
  SPEED_POST_PARCEL_RETAIL,
  INTERNATIONAL_RATES,
  DESTINATION_LABELS,
  calculateRetailRate,
  type RetailServiceId,
  type DestinationCategory,
  type RetailServiceDefinition,
} from '@/lib/india-post-retail-tariffs';

function formatInr(amount: number): string {
  return Number.isInteger(amount) ? `₹${amount}` : `₹${amount.toFixed(2)}`;
}

function RetailTariffTable({
  service,
  isHindi,
  additionalLabelEn,
  additionalLabelHi,
  taxBadgeClassName,
}: {
  service: RetailServiceDefinition;
  isHindi: boolean;
  additionalLabelEn: string;
  additionalLabelHi: string;
  taxBadgeClassName: string;
}) {
  return (
    <div className="clay overflow-hidden rounded-3xl border border-border shadow-md">
      <div className="overflow-x-auto">
        <table className="w-full text-center text-sm">
          <thead className="bg-secondary/70 text-foreground font-bold border-b border-border text-xs uppercase tracking-wider">
            <tr>
              <th className="py-4 px-6 text-center">{isHindi ? 'वज़न स्लैब' : 'Weight Slab'}</th>
              <th className="py-4 px-6 text-center">{isHindi ? 'स्थानीय (₹)' : 'Local (₹)'}</th>
              <th className="py-4 px-6 text-center">{isHindi ? 'राज्य भीतर (₹)' : 'Within State (₹)'}</th>
              <th className="py-4 px-6 text-center">{isHindi ? 'ज़ोन / मेट्रो (₹)' : 'Zone / Metro (₹)'}</th>
              <th className="py-4 px-6 text-center">{isHindi ? 'अन्य राज्य (₹)' : 'Other States (₹)'}</th>
              <th className="py-4 px-6 text-center">{isHindi ? 'कर स्थिति' : 'Tax'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {service.slabs.map((slab) => (
              <tr key={slab.id} className="hover:bg-muted/30 transition-colors text-center">
                <td className="py-4 px-6 font-mono font-semibold text-primary text-center">
                  {isHindi ? slab.labelHi : slab.labelEn}
                </td>
                <td className="py-4 px-6 font-mono font-bold text-foreground text-center">
                  ₹{slab.rates.local}
                </td>
                <td className="py-4 px-6 font-mono font-bold text-foreground text-center">
                  ₹{slab.rates.within_state}
                </td>
                <td className="py-4 px-6 font-mono font-bold text-foreground text-center">
                  ₹{slab.rates.zone_metro}
                </td>
                <td className="py-4 px-6 font-mono font-bold text-foreground text-center">
                  ₹{slab.rates.other_states}
                </td>
                <td className={`py-4 px-6 text-xs font-semibold text-center ${taxBadgeClassName}`}>
                  +18% GST
                </td>
              </tr>
            ))}
            <tr className="bg-secondary/30 hover:bg-muted/40 transition-colors text-center font-semibold">
              <td className="py-4 px-6 font-mono font-bold text-primary text-center">
                {isHindi ? additionalLabelHi : additionalLabelEn}
              </td>
              <td className="py-4 px-6 font-mono font-bold text-foreground text-center">
                ₹{service.additionalPerKg.local}
              </td>
              <td className="py-4 px-6 font-mono font-bold text-foreground text-center">
                ₹{service.additionalPerKg.within_state}
              </td>
              <td className="py-4 px-6 font-mono font-bold text-foreground text-center">
                ₹{service.additionalPerKg.zone_metro}
              </td>
              <td className="py-4 px-6 font-mono font-bold text-foreground text-center">
                ₹{service.additionalPerKg.other_states}
              </td>
              <td className={`py-4 px-6 text-xs font-semibold text-center ${taxBadgeClassName}`}>
                +18% GST
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function RateChartClient() {
  const { lang } = useLang();
  const isHindi = lang === 'hi';

  const actualWeightId = useId();
  const lengthId = useId();
  const widthId = useId();
  const heightId = useId();
  const destId = useId();
  const serviceId = useId();

  // Calculator Mode ('live' India Post API vs 'gazette' static reference)
  const [calculatorMode, setCalculatorMode] = useState<'live' | 'gazette'>('live');

  // Calculator State (string inputs allow clean editing and explicit validation)
  const [actualWeightInput, setActualWeightInput] = useState<string>('1.5');
  const [lengthInput, setLengthInput] = useState<string>('30');
  const [widthInput, setWidthInput] = useState<string>('20');
  const [heightInput, setHeightInput] = useState<string>('15');
  const [selectedDest, setSelectedDest] = useState<DestinationCategory>('within_state');
  const [selectedService, setSelectedService] = useState<RetailServiceId>('speed_post_parcel_retail');

  const handleServiceChange = (nextService: RetailServiceId) => {
    setSelectedService(nextService);
    if (nextService === 'international_ems') {
      setSelectedDest('international');
    } else if (selectedDest === 'international') {
      setSelectedDest('within_state');
    }
  };

  const parsedActualWeight = actualWeightInput.trim() === '' ? NaN : Number(actualWeightInput);
  const parsedLength = lengthInput.trim() === '' ? NaN : Number(lengthInput);
  const parsedWidth = widthInput.trim() === '' ? NaN : Number(widthInput);
  const parsedHeight = heightInput.trim() === '' ? NaN : Number(heightInput);

  const calculation = calculateRetailRate({
    serviceId: selectedService,
    destination: selectedDest,
    actualWeightKg: parsedActualWeight,
    lengthCm: parsedLength,
    widthCm: parsedWidth,
    heightCm: parsedHeight,
  });

  const handlePrint = () => {
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  return (
    <div className="min-h-screen py-10 px-4 max-w-7xl mx-auto space-y-12">
      {/* Top Breadcrumb & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-bold text-muted-foreground hover:text-primary transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{isHindi ? 'मुख्य पृष्ठ पर वापस जाएँ' : 'Back to Home'}</span>
        </Link>
        <div className="flex items-center gap-2">
          <ClayButton variant="soft" size="sm" onClick={handlePrint}>
            <Printer className="h-4 w-4 mr-1.5" />
            <span>{isHindi ? 'दर सूची प्रिंट करें / PDF' : 'Print / Save PDF'}</span>
          </ClayButton>
          <ClayButton variant="primary" size="sm" asChild>
            <Link href="/booking">
              <Package className="h-4 w-4 mr-1.5" />
              <span>{isHindi ? 'पार्सल बुक करें' : 'Book a Parcel'}</span>
            </Link>
          </ClayButton>
        </div>
      </div>

      {/* Branded Header Section (Visible in Print & Screen) */}
      <div className="clay rounded-[2.5rem] p-8 md:p-12 border border-border shadow-xl space-y-4 text-center">
        <div className="inline-flex items-center gap-2 rounded-full bg-secondary/80 px-4 py-1.5 text-xs font-bold text-primary mb-2">
          <MapPin className="h-3.5 w-3.5" />
          <span>{isHindi ? 'उदयपुर लॉजिस्टिक्स हब' : 'Udaipur Logistics Hub'}</span>
        </div>
        <h1 className="text-4xl md:text-5xl font-extrabold text-foreground tracking-tight font-serif">
          {isHindi ? 'भारतीय डाक दर सूची' : 'India Post Rate Chart'}
        </h1>
        <p className="max-w-2xl mx-auto text-base text-muted-foreground leading-relaxed">
          {isHindi
            ? 'पात्र डाक सेवाओं के लिए आधिकारिक एवं सत्यापित खुदरा (Retail) दर संरचना। Bookify पार्सल बुकिंग, तौल, पैकेजिंग मार्गदर्शन एवं प्रेषण में सहयोग प्रदान करता है।'
            : 'Official India Post retail tariff schedule as per Gazette Notification S.O. 4241(E). Bookify facilitates customer booking, accurate weighing, packaging guidance, and dispatch assistance.'}
        </p>
        <div className="flex flex-wrap justify-center gap-6 pt-2 text-xs font-semibold text-stone-600">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            {isHindi
              ? `राजपत्र अधिसूचना: ${RETAIL_TARIFF_METADATA.gazetteNotification}`
              : `Gazette: ${RETAIL_TARIFF_METADATA.gazetteNotification}`}
          </span>
          <span className="flex items-center gap-1.5">
            <Info className="h-4 w-4 text-amber-600" />
            {isHindi
              ? `प्रभावी तिथि: ${RETAIL_TARIFF_METADATA.effectiveDateDisplayHi}`
              : `Effective: ${RETAIL_TARIFF_METADATA.effectiveDateDisplayEn}`}
          </span>
          <span className="flex items-center gap-1.5">
            <Scale className="h-4 w-4 text-primary" />
            {isHindi ? 'अधिकतम प्रभार्य वज़न नियम (/5000)' : 'Higher Chargeable Weight Rule (/5000)'}
          </span>
        </div>
      </div>

      {/* WEIGHT & PRICE CALCULATOR INTERACTION */}
      <section className="clay-maroon rounded-[2.5rem] p-6 md:p-10 shadow-2xl space-y-8 text-primary-foreground">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/20 pb-6">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/20 px-3 py-1 text-xs font-bold uppercase tracking-wider mb-2">
              <Calculator className="h-3.5 w-3.5" />
              <span>{isHindi ? 'इंटरैक्टिव कैलकुलेटर' : 'Interactive Estimator'}</span>
            </div>
            <h2 className="text-2xl md:text-3xl font-bold font-serif">
              {isHindi ? 'वास्तविक बनाम वॉल्यूमेट्रिक वज़न कैलकुलेटर' : 'Actual vs Volumetric Weight Calculator'}
            </h2>
          </div>
          <p className="text-xs md:text-sm text-white/80 max-w-md">
            {isHindi
              ? 'डाक नियमों के अनुसार प्रभार्य वज़न (Chargeable Weight) वास्तविक वज़न और वॉल्यूमेट्रिक वज़न (L×B×H ÷ 5000) में से जो अधिक हो, वह माना जाता है।'
              : 'As per India Post rules, chargeable weight is the greater of actual physical weight and volumetric weight (L × B × H ÷ 5000).'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCalculatorMode('live')}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
              calculatorMode === 'live'
                ? 'bg-gold text-stone-950 shadow'
                : 'bg-white/10 text-white/80 hover:bg-white/20'
            }`}
          >
            {isHindi ? 'लाइव इंडिया पोस्ट API' : 'Live India Post API'}
          </button>
          <button
            type="button"
            onClick={() => setCalculatorMode('gazette')}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
              calculatorMode === 'gazette'
                ? 'bg-gold text-stone-950 shadow'
                : 'bg-white/10 text-white/80 hover:bg-white/20'
            }`}
          >
            {isHindi ? 'राजपत्र स्लैब अनुमानक' : 'Gazette Slab Estimator'}
          </button>
        </div>

        {calculatorMode === 'live' ? (
          <IndiaPostRetailCalculator isHindi={isHindi} />
        ) : (
        <div className="grid gap-8 lg:grid-cols-12 items-start">
          {/* Inputs Column */}
          <div className="lg:col-span-7 grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor={actualWeightId} className="text-xs font-bold text-white/90">
                {isHindi ? 'वास्तविक भौतिक वज़न (किग्रा)' : 'Actual Physical Weight (kg)'}
              </label>
              <input
                id={actualWeightId}
                type="number"
                min="0.01"
                step="0.05"
                value={actualWeightInput}
                onChange={(e) => setActualWeightInput(e.target.value)}
                className="w-full rounded-2xl bg-white/10 border border-white/30 px-4 py-2.5 text-white font-mono text-lg font-bold placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-gold"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor={serviceId} className="text-xs font-bold text-white/90">
                {isHindi ? 'वांछित डाक सेवा' : 'Eligible Service Category'}
              </label>
              <select
                id={serviceId}
                value={selectedService}
                onChange={(e) => handleServiceChange(e.target.value as RetailServiceId)}
                className="w-full rounded-2xl bg-stone-900/90 text-white border border-white/30 px-4 py-3 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-gold"
              >
                <option value="speed_post_parcel_retail">
                  {isHindi ? SPEED_POST_PARCEL_RETAIL.nameHi : SPEED_POST_PARCEL_RETAIL.nameEn}
                </option>
                <option value="india_post_parcel_retail">
                  {isHindi ? INDIA_POST_PARCEL_RETAIL.nameHi : INDIA_POST_PARCEL_RETAIL.nameEn}
                </option>
                <option value="international_ems">
                  {isHindi ? 'इंटरनेशनल स्पीड पोस्ट (EMS)' : 'International Speed Post (EMS)'}
                </option>
              </select>
            </div>

            {/* Dimensions */}
            <div className="sm:col-span-2 space-y-2 pt-2">
              <span className="text-xs font-bold text-white/90 block">
                {isHindi ? 'पार्सल का आकार (सेंटीमीटर में) — लम्बाई × चौड़ाई × ऊँचाई' : 'Parcel Dimensions (cm) — Length × Width × Height'}
              </span>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label htmlFor={lengthId} className="text-[10px] text-white/70 block mb-1">
                    {isHindi ? 'लम्बाई (L)' : 'Length (L)'}
                  </label>
                  <input
                    id={lengthId}
                    type="number"
                    min="1"
                    value={lengthInput}
                    onChange={(e) => setLengthInput(e.target.value)}
                    className="w-full rounded-xl bg-white/10 border border-white/30 px-3 py-2 text-white font-mono text-base font-bold focus:outline-none focus:ring-2 focus:ring-gold"
                  />
                </div>
                <div>
                  <label htmlFor={widthId} className="text-[10px] text-white/70 block mb-1">
                    {isHindi ? 'चौड़ाई (W)' : 'Width (W)'}
                  </label>
                  <input
                    id={widthId}
                    type="number"
                    min="1"
                    value={widthInput}
                    onChange={(e) => setWidthInput(e.target.value)}
                    className="w-full rounded-xl bg-white/10 border border-white/30 px-3 py-2 text-white font-mono text-base font-bold focus:outline-none focus:ring-2 focus:ring-gold"
                  />
                </div>
                <div>
                  <label htmlFor={heightId} className="text-[10px] text-white/70 block mb-1">
                    {isHindi ? 'ऊँचाई (H)' : 'Height (H)'}
                  </label>
                  <input
                    id={heightId}
                    type="number"
                    min="1"
                    value={heightInput}
                    onChange={(e) => setHeightInput(e.target.value)}
                    className="w-full rounded-xl bg-white/10 border border-white/30 px-3 py-2 text-white font-mono text-base font-bold focus:outline-none focus:ring-2 focus:ring-gold"
                  />
                </div>
              </div>
            </div>

            <div className="sm:col-span-2 space-y-1.5 pt-2">
              <label htmlFor={destId} className="text-xs font-bold text-white/90">
                {isHindi ? 'गंतव्य क्षेत्र (Destination Category)' : 'Destination Category'}
              </label>
              <select
                id={destId}
                value={selectedDest}
                onChange={(e) => setSelectedDest(e.target.value as DestinationCategory)}
                className="w-full rounded-2xl bg-stone-900/90 text-white border border-white/30 px-4 py-3 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-gold"
              >
                {selectedService === 'international_ems' ? (
                  <option value="international">
                    {isHindi ? DESTINATION_LABELS.international.hi : DESTINATION_LABELS.international.en}
                  </option>
                ) : (
                  <>
                    <option value="local">
                      {isHindi ? DESTINATION_LABELS.local.hi : DESTINATION_LABELS.local.en}
                    </option>
                    <option value="within_state">
                      {isHindi ? DESTINATION_LABELS.within_state.hi : DESTINATION_LABELS.within_state.en}
                    </option>
                    <option value="zone_metro">
                      {isHindi ? DESTINATION_LABELS.zone_metro.hi : DESTINATION_LABELS.zone_metro.en}
                    </option>
                    <option value="other_states">
                      {isHindi ? DESTINATION_LABELS.other_states.hi : DESTINATION_LABELS.other_states.en}
                    </option>
                  </>
                )}
              </select>
            </div>
          </div>

          {/* Results Comparison Card */}
          <div className="lg:col-span-5 rounded-3xl bg-black/25 backdrop-blur-md p-6 border border-white/20 space-y-5">
            <h3 className="text-xs font-extrabold tracking-widest uppercase text-gold">
              {isHindi ? 'तौल एवं दर तुलना परिणाम' : 'Weight & Tariff Breakdown'}
            </h3>

            {!calculation.ok ? (
              <div className="p-4 rounded-2xl bg-red-950/60 border border-red-400/50 space-y-2 text-xs text-red-100">
                <div className="flex items-center gap-2 font-bold text-red-200">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{isHindi ? 'कृपया सही विवरण दर्ज करें:' : 'Please correct the following inputs:'}</span>
                </div>
                <ul className="list-disc pl-5 space-y-1">
                  {calculation.errors.map((err, i) => (
                    <li key={i}>{err}</li>
                  ))}
                </ul>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div
                    className={`p-4 rounded-2xl border transition-all ${
                      !calculation.isVolumetricHigher
                        ? 'bg-white/20 border-gold shadow-md'
                        : 'bg-white/5 border-white/10'
                    }`}
                  >
                    <p className="text-[11px] text-white/80 font-medium">
                      {isHindi ? 'वास्तविक वज़न' : 'Actual Weight'}
                    </p>
                    <p className="font-mono text-2xl font-bold mt-1">
                      {calculation.actualWeightKg.toFixed(2)} kg
                    </p>
                    {!calculation.isVolumetricHigher && (
                      <span className="inline-block mt-2 text-[10px] font-bold text-gold uppercase tracking-wider">
                        ★ {isHindi ? 'प्रभार्य लागू' : 'Chargeable'}
                      </span>
                    )}
                  </div>

                  <div
                    className={`p-4 rounded-2xl border transition-all ${
                      calculation.isVolumetricHigher
                        ? 'bg-white/20 border-gold shadow-md'
                        : 'bg-white/5 border-white/10'
                    }`}
                  >
                    <p className="text-[11px] text-white/80 font-medium">
                      {isHindi ? 'वॉल्यूमेट्रिक वज़न' : 'Volumetric Weight'}
                    </p>
                    <p className="font-mono text-2xl font-bold mt-1">
                      {calculation.volumetricWeightKg.toFixed(2)} kg
                    </p>
                    {calculation.isVolumetricHigher && (
                      <span className="inline-block mt-2 text-[10px] font-bold text-gold uppercase tracking-wider">
                        ★ {isHindi ? 'प्रभार्य लागू' : 'Chargeable'}
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-white/10 border border-white/20 space-y-2">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-white/80">
                      {isHindi ? 'अंतिम प्रभार्य वज़न:' : 'Effective Chargeable Weight:'}
                    </span>
                    <span className="font-mono text-lg font-black text-gold">
                      {calculation.chargeableWeightKg.toFixed(2)} kg
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-xs text-white/70">
                    <span>{isHindi ? 'लागू स्लैब:' : 'Matched Slab:'}</span>
                    <span className="font-mono font-semibold">
                      {isHindi ? calculation.matchedSlabLabelHi : calculation.matchedSlabLabelEn}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-xs text-white/70">
                    <span>{isHindi ? 'गंतव्य श्रेणी:' : 'Destination Category:'}</span>
                    <span className="font-semibold">
                      {isHindi
                        ? DESTINATION_LABELS[calculation.destination].hi
                        : DESTINATION_LABELS[calculation.destination].en}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-xs text-white/70">
                    <span>{isHindi ? 'आधार दर (Base Tariff):' : 'Base Tariff:'}</span>
                    <span className="font-mono font-semibold">{formatInr(calculation.baseTariff)}</span>
                  </div>
                  <div className="flex justify-between items-center text-xs text-white/70">
                    <span>
                      {isHindi
                        ? `लागू जीएसटी (${calculation.gstRatePercent}%):`
                        : `Applicable GST (${calculation.gstRatePercent}%):`}
                    </span>
                    <span className="font-mono font-semibold">{formatInr(calculation.gstAmount)}</span>
                  </div>
                  <div className="pt-2 border-t border-white/20 flex justify-between items-baseline">
                    <span className="font-bold text-sm">
                      {isHindi ? 'कुल अनुमानित राशि:' : 'Estimated Total:'}
                    </span>
                    <span className="font-mono text-2xl font-black text-gold">
                      {formatInr(calculation.totalAmount)}
                    </span>
                  </div>
                </div>
              </>
            )}

            <p className="text-[11px] text-white/60 leading-relaxed italic">
              {isHindi
                ? `*आधिकारिक राजपत्र ${RETAIL_TARIFF_METADATA.gazetteNotification} (प्रभावी ${RETAIL_TARIFF_METADATA.effectiveDateDisplayHi}) के खुदरा टैरिफ पर आधारित। अंतिम शुल्क डाक काउंटर रसीद के अनुसार लागू होगा।`
                : `*Based on official Gazette ${RETAIL_TARIFF_METADATA.gazetteNotification} (effective ${RETAIL_TARIFF_METADATA.effectiveDateDisplayEn}) retail tariffs. Final charges are confirmed at the postal booking counter.`}
            </p>
          </div>
        </div>
        )}
      </section>

      {/* SECTION 1: SPEED POST PARCEL — RETAIL */}
      <section className="space-y-4">
        <div className="text-center">
          <div>
            <h2 className="text-2xl font-bold font-serif text-foreground text-center">
              {isHindi
                ? '1. स्पीड पोस्ट पार्सल — खुदरा दर सूची (Retail)'
                : '1. Speed Post Parcel — Retail Tariff'}
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5 text-center">
              {isHindi
                ? `आधिकारिक राजपत्र ${RETAIL_TARIFF_METADATA.gazetteNotification} (तालिका IV, पृष्ठ 5–6) • प्रभावी: ${RETAIL_TARIFF_METADATA.effectiveDateDisplayHi} • लागू जीएसटी अतिरिक्त`
                : `Official Gazette ${RETAIL_TARIFF_METADATA.gazetteNotification} (Table IV, Pages 5–6) • Effective: ${RETAIL_TARIFF_METADATA.effectiveDateDisplayEn} • GST Extra as Applicable`}
            </p>
          </div>
        </div>

        <RetailTariffTable
          service={SPEED_POST_PARCEL_RETAIL}
          isHindi={isHindi}
          additionalLabelEn="Additional 1 kg"
          additionalLabelHi="प्रत्येक अतिरिक्त 1 किग्रा"
          taxBadgeClassName="text-amber-700"
        />
      </section>

      {/* SECTION 2: INDIA POST PARCEL — RETAIL */}
      <section className="space-y-4">
        <div className="text-center">
          <h2 className="text-2xl font-bold font-serif text-foreground text-center">
            {isHindi
              ? '2. भारतीय डाक पार्सल — खुदरा दर सूची (Retail)'
              : '2. India Post Parcel — Retail Tariff'}
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5 text-center">
            {isHindi
              ? `आधिकारिक राजपत्र ${RETAIL_TARIFF_METADATA.gazetteNotification} (तालिका III, पृष्ठ 5) • प्रभावी: ${RETAIL_TARIFF_METADATA.effectiveDateDisplayHi} • लागू जीएसटी अतिरिक्त`
              : `Official Gazette ${RETAIL_TARIFF_METADATA.gazetteNotification} (Table III, Page 5) • Effective: ${RETAIL_TARIFF_METADATA.effectiveDateDisplayEn} • GST Extra as Applicable`}
          </p>
        </div>

        <RetailTariffTable
          service={INDIA_POST_PARCEL_RETAIL}
          isHindi={isHindi}
          additionalLabelEn="Every additional 1 kg"
          additionalLabelHi="प्रत्येक अतिरिक्त 1 किग्रा"
          taxBadgeClassName="text-stone-600"
        />
      </section>

      {/* SECTION 3: INTERNATIONAL POSTAL SERVICES */}
      <section className="space-y-4">
        <div className="text-center">
          <h2 className="text-2xl font-bold font-serif text-foreground text-center">
            {isHindi ? '3. अंतर्राष्ट्रीय डाक एवं पार्सल सेवाएँ' : '3. International Postal Rates'}
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5 text-center">
            {isHindi
              ? 'अंतर्राष्ट्रीय स्पीड पोस्ट (EMS), एयर पार्सल एवं ई-कॉमर्स कॉरिडोर'
              : 'International Speed Post (EMS), Air Parcel & Tracked Packet Service'}
          </p>
        </div>

        <div className="clay overflow-hidden rounded-3xl border border-border shadow-md">
          <div className="overflow-x-auto">
            <table className="w-full text-center text-sm">
              <thead className="bg-secondary/70 text-foreground font-bold border-b border-border text-xs uppercase tracking-wider">
                <tr>
                  <th className="py-4 px-6 text-center">{isHindi ? 'सेवा' : 'Service'}</th>
                  <th className="py-4 px-6 text-center">{isHindi ? 'गंतव्य देश / क्षेत्र' : 'Destination Corridors'}</th>
                  <th className="py-4 px-6 text-center">{isHindi ? 'वज़न स्लैब' : 'Weight Slab'}</th>
                  <th className="py-4 px-6 text-center">{isHindi ? 'आधार शुल्क (₹)' : 'Base Rate (₹)'}</th>
                  <th className="py-4 px-6 text-center">{isHindi ? 'अतिरिक्त स्लैब शुल्क' : 'Addl Charge'}</th>
                  <th className="py-4 px-6 text-center">{isHindi ? 'कर' : 'Tax'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {INTERNATIONAL_RATES.map((row, idx) => (
                  <tr key={idx} className="hover:bg-muted/30 transition-colors text-center">
                    <td className="py-4 px-6 font-semibold text-primary text-center">
                      {isHindi ? row.serviceHi : row.service}
                    </td>
                    <td className="py-4 px-6 text-center">
                      {isHindi ? row.destinationHi : row.destination}
                    </td>
                    <td className="py-4 px-6 font-mono font-medium text-center">
                      {isHindi ? row.weightSlabHi : row.weightSlab}
                    </td>
                    <td className="py-4 px-6 font-mono font-bold text-foreground text-center">
                      ₹{row.baseRate}
                    </td>
                    <td className="py-4 px-6 text-muted-foreground text-center">
                      {isHindi ? row.additionalRateHi : row.additionalRate}
                    </td>
                    <td className="py-4 px-6 text-xs font-semibold text-amber-700 text-center">
                      {row.gst}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* OFFICIAL DISCLAIMER & BRANDED FOOTER */}
      <footer className="clay rounded-3xl p-8 border border-border shadow-sm space-y-4 bg-muted/20">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/80 pb-4">
          <div>
            <p className="font-display text-xl font-bold text-primary">BOOKIFY</p>
            <p className="text-xs text-muted-foreground uppercase tracking-widest font-semibold">
              Parcel • Courier • Logistics — Udaipur
            </p>
          </div>
          <div className="text-xs text-stone-600 sm:text-right space-y-1">
            <p className="font-semibold text-foreground">
              {isHindi ? 'Bookify पार्सल बुकिंग एवं ग्राहक सहायता डेस्क' : 'Bookify — Parcel Booking & Customer Assistance'}
            </p>
            <p className="font-mono text-primary font-bold">+91 95716 12594 • +91 91668 82968 • contact@bookify.in</p>
          </div>
        </div>

        <div className="text-xs text-muted-foreground leading-relaxed space-y-2">
          <p className="font-semibold text-foreground/90">
            {isHindi ? 'महत्वपूर्ण अस्वीकरण (Disclaimer):' : 'Important Regulatory Disclaimer:'}
          </p>
          <p>
            {isHindi
              ? 'दरें संबंधित डाक नियमों, गंतव्य, वज़न, सेवा उपलब्धता और आधिकारिक टैरिफ संशोधनों के अधीन हैं। लागू जीएसटी (18%) अतिरिक्त देय होगा। कृपया पार्सल बुक करने से पहले लागू शुल्कों की पुष्टि कर लें।'
              : 'Rates are subject to applicable postal rules, destination, weight, service availability and official tariff revisions. Applicable GST (18%) is levied extra. Please confirm the applicable charges before booking.'}
          </p>
          <p className="text-[11px] text-stone-500">
            {isHindi
              ? `आधिकारिक स्रोत: भारतीय डाक विभाग (Department of Posts) राजपत्र अधिसूचना ${RETAIL_TARIFF_METADATA.gazetteNotification}। प्रभावी तिथि: ${RETAIL_TARIFF_METADATA.effectiveDateDisplayHi}।`
              : `Source: Department of Posts Gazette Notification ${RETAIL_TARIFF_METADATA.gazetteNotification}. Effective: ${RETAIL_TARIFF_METADATA.effectiveDateDisplayEn}.`}
          </p>
        </div>
      </footer>
    </div>
  );
}
