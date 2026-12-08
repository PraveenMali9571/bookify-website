'use client';

import React, { useRef, useState } from 'react';
import { AlertCircle, Calculator, CheckCircle2, Loader2, ShieldAlert } from 'lucide-react';
import {
  calculateIndiaPostRetailTariff,
  type IndiaPostRetailService,
  type IndiaPostTariffQuote,
} from '@/lib/api';

const PINCODE_REGEX = /^[1-9][0-9]{5}$/;

export function IndiaPostRetailCalculator({ isHindi }: { isHindi: boolean }) {
  const [service, setService] = useState<IndiaPostRetailService>('SPEED_POST');
  const [sourcePincode, setSourcePincode] = useState('313001');
  const [destinationPincode, setDestinationPincode] = useState('110001');
  const [weightGrams, setWeightGrams] = useState('250');
  const [lengthCm, setLengthCm] = useState('30');
  const [widthCm, setWidthCm] = useState('21');
  const [heightCm, setHeightCm] = useState('1');
  const [insuranceValue, setInsuranceValue] = useState('');
  const [pod, setPod] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [quote, setQuote] = useState<IndiaPostTariffQuote | null>(null);
  const requestSeqRef = useRef(0);

  const clearStale = () => {
    setQuote(null);
    setError(null);
  };

  const handleServiceChange = (next: IndiaPostRetailService) => {
    requestSeqRef.current += 1;
    setService(next);
    setIsLoading(false);
    clearStale();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;

    if (service === 'DOMESTIC_LETTER' || service === 'DOMESTIC_PARCEL') {
      setError(
        isHindi
          ? 'इस सेवा के लिए आधिकारिक इंडिया पोस्ट लाइव टैरिफ API अनुबंध अभी उपलब्ध नहीं है।'
          : 'Live India Post tariff API specification for this service is not yet available.'
      );
      setQuote(null);
      return;
    }

    if (!PINCODE_REGEX.test(sourcePincode) || !PINCODE_REGEX.test(destinationPincode)) {
      setError(
        isHindi
          ? 'कृपया वैध 6-अंकीय स्रोत और गंतव्य पिन कोड दर्ज करें।'
          : 'Please enter valid 6-digit source and destination PIN codes.'
      );
      return;
    }

    const weightNum = Number(weightGrams);
    if (!Number.isInteger(weightNum) || weightNum < 1 || weightNum > 35000) {
      setError(
        isHindi
          ? 'वज़न 1 से 35,000 ग्राम के बीच पूर्ण संख्या होना चाहिए।'
          : 'Weight must be a whole number between 1 and 35,000 grams.'
      );
      return;
    }

    const seq = ++requestSeqRef.current;
    setIsLoading(true);
    setError(null);
    setQuote(null);

    try {
      const res = await calculateIndiaPostRetailTariff({
        service,
        weightGrams: weightNum,
        sourcePincode,
        destinationPincode,
        lengthCm: lengthCm ? Number(lengthCm) : 0,
        widthCm: widthCm ? Number(widthCm) : 0,
        heightCm: heightCm ? Number(heightCm) : 0,
        insuranceValue: insuranceValue ? Number(insuranceValue) : undefined,
        pod,
      });

      if (seq !== requestSeqRef.current) return;
      setQuote(res.data);
    } catch (err: any) {
      if (seq !== requestSeqRef.current) return;
      setError(
        err?.message ||
          (isHindi
            ? 'इंडिया पोस्ट टैरिफ की गणना करने में त्रुटि हुई।'
            : 'Failed to calculate India Post tariff.')
      );
    } finally {
      if (seq === requestSeqRef.current) {
        setIsLoading(false);
      }
    }
  };

  const isUnverifiedService =
    service === 'DOMESTIC_LETTER' || service === 'DOMESTIC_PARCEL';

  return (
    <div className="grid gap-8 lg:grid-cols-12 items-start">
      <form onSubmit={handleSubmit} className="lg:col-span-7 grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2 space-y-1.5">
          <label className="text-xs font-bold text-white/90">
            {isHindi ? 'इंडिया पोस्ट सेवा चुनें' : 'India Post Service'}
          </label>
          <select
            value={service}
            onChange={(e) => handleServiceChange(e.target.value as IndiaPostRetailService)}
            className="w-full rounded-2xl bg-stone-900/90 text-white border border-white/30 px-4 py-3 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-gold"
          >
            <option value="SPEED_POST">
              {isHindi ? 'स्पीड पोस्ट (Speed Post — Live API)' : 'Speed Post (Live API)'}
            </option>
            <option value="DOMESTIC_LETTER">
              {isHindi
                ? 'घरेलू पत्र (Domestic Letter — API अनुपलब्ध)'
                : 'Domestic Letter (Live API Unavailable)'}
            </option>
            <option value="DOMESTIC_PARCEL">
              {isHindi
                ? 'घरेलू पार्सल (Domestic Parcel — API अनुपलब्ध)'
                : 'Domestic Parcel (Live API Unavailable)'}
            </option>
          </select>
        </div>

        {isUnverifiedService ? (
          <div className="sm:col-span-2 rounded-2xl bg-amber-950/60 border border-amber-400/50 p-4 text-xs text-amber-100 flex items-start gap-3">
            <ShieldAlert className="h-5 w-5 text-amber-300 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold text-amber-200">
                {isHindi ? 'सेवा वर्तमान में अनुपलब्ध है' : 'Service Temporarily Unavailable'}
              </p>
              <p>
                {isHindi
                  ? 'आधिकारिक इंडिया पोस्ट API दस्तावेज़ में इस सेवा का लाइव एंडपॉइंट अभी उपलब्ध नहीं है। कृपया स्पीड पोस्ट चुनें या नीचे राजपत्र स्लैब तालिका देखें।'
                  : 'Official India Post live GET tariff endpoint specification is not yet available for this service. Please select Speed Post or refer to the Gazette tariff table below.'}
              </p>
            </div>
          </div>
        ) : (
          <>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-white/90">
                {isHindi ? 'स्रोत पिन कोड (Origin PIN)' : 'Source PIN Code'}
              </label>
              <input
                type="text"
                maxLength={6}
                required
                value={sourcePincode}
                onChange={(e) => {
                  setSourcePincode(e.target.value.replace(/\D/g, ''));
                  clearStale();
                }}
                className="w-full rounded-2xl bg-white/10 border border-white/30 px-4 py-2.5 text-white font-mono text-base font-bold placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-gold"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-white/90">
                {isHindi ? 'गंतव्य पिन कोड (Destination PIN)' : 'Destination PIN Code'}
              </label>
              <input
                type="text"
                maxLength={6}
                required
                value={destinationPincode}
                onChange={(e) => {
                  setDestinationPincode(e.target.value.replace(/\D/g, ''));
                  clearStale();
                }}
                className="w-full rounded-2xl bg-white/10 border border-white/30 px-4 py-2.5 text-white font-mono text-base font-bold placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-gold"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-white/90">
                {isHindi ? 'वज़न (ग्राम में — पूर्णांक)' : 'Weight (grams — whole number)'}
              </label>
              <input
                type="number"
                min={1}
                max={35000}
                step={1}
                required
                value={weightGrams}
                onChange={(e) => {
                  setWeightGrams(e.target.value);
                  clearStale();
                }}
                className="w-full rounded-2xl bg-white/10 border border-white/30 px-4 py-2.5 text-white font-mono text-base font-bold placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-gold"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-white/90">
                {isHindi ? 'बीमा मूल्य (₹, वैकल्पिक)' : 'Insurance Value (₹, optional)'}
              </label>
              <input
                type="number"
                min={0}
                step={1}
                placeholder="0"
                value={insuranceValue}
                onChange={(e) => {
                  setInsuranceValue(e.target.value);
                  clearStale();
                }}
                className="w-full rounded-2xl bg-white/10 border border-white/30 px-4 py-2.5 text-white font-mono text-base font-bold placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-gold"
              />
            </div>

            <div className="sm:col-span-2 grid grid-cols-3 gap-3">
              <div>
                <label className="text-[10px] text-white/70 block mb-1">
                  {isHindi ? 'लम्बाई (cm)' : 'Length (cm)'}
                </label>
                <input
                  type="number"
                  min={0}
                  max={150}
                  value={lengthCm}
                  onChange={(e) => {
                    setLengthCm(e.target.value);
                    clearStale();
                  }}
                  className="w-full rounded-xl bg-white/10 border border-white/30 px-3 py-2 text-white font-mono text-sm font-bold focus:outline-none focus:ring-2 focus:ring-gold"
                />
              </div>
              <div>
                <label className="text-[10px] text-white/70 block mb-1">
                  {isHindi ? 'चौड़ाई (cm)' : 'Width (cm)'}
                </label>
                <input
                  type="number"
                  min={0}
                  max={150}
                  value={widthCm}
                  onChange={(e) => {
                    setWidthCm(e.target.value);
                    clearStale();
                  }}
                  className="w-full rounded-xl bg-white/10 border border-white/30 px-3 py-2 text-white font-mono text-sm font-bold focus:outline-none focus:ring-2 focus:ring-gold"
                />
              </div>
              <div>
                <label className="text-[10px] text-white/70 block mb-1">
                  {isHindi ? 'ऊँचाई (cm)' : 'Height (cm)'}
                </label>
                <input
                  type="number"
                  min={0}
                  max={150}
                  value={heightCm}
                  onChange={(e) => {
                    setHeightCm(e.target.value);
                    clearStale();
                  }}
                  className="w-full rounded-xl bg-white/10 border border-white/30 px-3 py-2 text-white font-mono text-sm font-bold focus:outline-none focus:ring-2 focus:ring-gold"
                />
              </div>
            </div>

            <label className="sm:col-span-2 flex items-center gap-2 text-xs text-white/90 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={pod}
                onChange={(e) => {
                  setPod(e.target.checked);
                  clearStale();
                }}
                className="rounded border-white/40"
              />
              <span>
                {isHindi
                  ? 'प्रूफ ऑफ डिलीवरी (POD) जोड़ें'
                  : 'Include Proof of Delivery (POD)'}
              </span>
            </label>

            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-gold text-stone-950 font-bold px-6 py-3 text-sm hover:opacity-95 disabled:opacity-60 transition"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>{isHindi ? 'गणना हो रही है...' : 'Calculating...'}</span>
                  </>
                ) : (
                  <>
                    <Calculator className="h-4 w-4" />
                    <span>{isHindi ? 'लाइव टैरिफ देखें' : 'Calculate Live Tariff'}</span>
                  </>
                )}
              </button>
            </div>
          </>
        )}
      </form>

      {/* Live Result Card */}
      <div className="lg:col-span-5 rounded-3xl bg-black/25 backdrop-blur-md p-6 border border-white/20 space-y-4">
        <h3 className="text-xs font-extrabold tracking-widest uppercase text-gold">
          {isHindi ? 'लाइव इंडिया पोस्ट परिणाम' : 'Live India Post Result'}
        </h3>

        {error && (
          <div className="p-4 rounded-2xl bg-red-950/60 border border-red-400/50 text-xs text-red-100 flex items-start gap-2">
            <AlertCircle className="h-4 w-4 text-red-300 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {!error && !quote && (
          <p className="text-xs text-white/70">
            {isHindi
              ? 'विवरण दर्ज करें और "लाइव टैरिफ देखें" पर क्लिक करें।'
              : 'Enter shipment details and click "Calculate Live Tariff" to fetch official India Post rates.'}
          </p>
        )}

        {quote && (
          <div className="space-y-3 text-xs">
            <div className="flex items-center gap-2 text-emerald-300 font-semibold">
              <CheckCircle2 className="h-4 w-4" />
              <span>{quote.rateTypeLabel}</span>
            </div>

            <div className="p-3 rounded-2xl bg-white/10 border border-white/20 space-y-1.5">
              <div className="flex justify-between">
                <span className="text-white/75">{isHindi ? 'उत्पाद कोड:' : 'Product:'}</span>
                <span className="font-mono font-semibold">{quote.productCode}</span>
              </div>
              {quote.chargeableWeightGrams !== undefined && (
                <div className="flex justify-between">
                  <span className="text-white/75">
                    {isHindi ? 'प्रभार्य वज़न:' : 'Chargeable Weight:'}
                  </span>
                  <span className="font-mono font-semibold">{quote.chargeableWeightGrams} g</span>
                </div>
              )}
              {quote.distanceKm !== undefined && (
                <div className="flex justify-between">
                  <span className="text-white/75">{isHindi ? 'दूरी:' : 'Distance:'}</span>
                  <span className="font-mono font-semibold">{quote.distanceKm} km</span>
                </div>
              )}
              {quote.deliveryType && (
                <div className="flex justify-between">
                  <span className="text-white/75">{isHindi ? 'डिलीवरी प्रकार:' : 'Delivery Type:'}</span>
                  <span className="font-semibold">{quote.deliveryType}</span>
                </div>
              )}
              {quote.baseTariff !== undefined && (
                <div className="flex justify-between">
                  <span className="text-white/75">{isHindi ? 'आधार शुल्क:' : 'Base Tariff:'}</span>
                  <span className="font-mono font-semibold">₹{quote.baseTariff}</span>
                </div>
              )}
              {quote.vasChargesTotal !== undefined && quote.vasChargesTotal > 0 && (
                <div className="flex justify-between">
                  <span className="text-white/75">{isHindi ? 'अतिरिक्त सेवा शुल्क:' : 'VAS Charges:'}</span>
                  <span className="font-mono font-semibold">₹{quote.vasChargesTotal}</span>
                </div>
              )}
              {quote.totalTax !== undefined && (
                <div className="flex justify-between">
                  <span className="text-white/75">
                    {isHindi ? 'कुल कर (CGST+SGST):' : 'Total Tax:'}
                  </span>
                  <span className="font-mono font-semibold">₹{quote.totalTax}</span>
                </div>
              )}
              <div className="border-t border-white/20 pt-2 mt-2 flex justify-between items-center text-sm">
                <span className="font-bold text-white">
                  {isHindi ? 'कुल देय राशि:' : 'Final Amount:'}
                </span>
                <span className="font-mono text-xl font-black text-gold">
                  ₹{quote.finalAmount}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
