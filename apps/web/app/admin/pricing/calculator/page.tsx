'use client';

import React, { useState } from 'react';
import { ClayCard } from '../../../../components/ui/ClayCard';
import { ClayInput } from '../../../../components/ui/ClayInput';
import { ClaySelect } from '../../../../components/ui/ClaySelect';
import { ClayButton } from '../../../../components/ui/ClayButton';
import { adminCalculatePrice } from '../../../../lib/api';

export default function AdminPricingCalculatorPage() {
  const [originPincode, setOriginPincode] = useState('313001'); // Udaipur Default
  const [destinationPincode, setDestinationPincode] = useState('302001'); // Jaipur Default
  const [actualWeight, setActualWeight] = useState('2');
  const [length, setLength] = useState('40');
  const [width, setWidth] = useState('30');
  const [height, setHeight] = useState('20');
  const [carrier, setCarrier] = useState('');
  const [isCod, setIsCod] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');

  const handleCalculate = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('bookify_admin_token') || '';
    if (!token) return;

    setIsLoading(true);
    setError('');

    try {
      const res = await adminCalculatePrice(token, {
        originPincode,
        destinationPincode,
        actualWeightKg: parseFloat(actualWeight) || 1,
        lengthCm: parseFloat(length) || 10,
        widthCm: parseFloat(width) || 10,
        heightCm: parseFloat(height) || 10,
        serviceCarrier: carrier || undefined,
        isCodRequired: isCod,
      });

      setResult(res.data);
    } catch (err: any) {
      setError(err.message || 'Pricing calculation failed. Verify your inputs.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="text-center">
        <div className="flex items-center justify-center gap-2">
          <h1 className="text-2xl font-black text-bookify-maroon font-serif text-center">
            Internal Volumetric & Retail Price Calculator
          </h1>
          <span className="text-[10px] font-bold bg-amber-200 text-amber-900 px-2 py-0.5 rounded">
            Staff Only
          </span>
        </div>
        <p className="text-xs text-stone-600 mt-0.5 text-center">
          Computes volumetric vs actual chargeable weight and generates tariff quotes backed by the backend pricing engine.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Input Form */}
        <ClayCard variant="raised" className="p-6">
          <form onSubmit={handleCalculate} className="space-y-4">
            <h3 className="font-bold text-bookify-maroon text-sm border-b border-amber-200 pb-2">
              Shipment Specifications
            </h3>

            {error && <p className="text-xs text-red-600 bg-red-50 p-2 rounded">{error}</p>}

            <div className="grid grid-cols-2 gap-4">
              <ClayInput
                label="Origin PIN *"
                required
                maxLength={6}
                value={originPincode}
                onChange={(e) => setOriginPincode(e.target.value.replace(/\D/g, ''))}
              />
              <ClayInput
                label="Destination PIN *"
                required
                maxLength={6}
                value={destinationPincode}
                onChange={(e) => setDestinationPincode(e.target.value.replace(/\D/g, ''))}
              />
            </div>

            <ClayInput
              label="Actual Physical Weight (kg) *"
              type="number"
              step="0.05"
              min="0.05"
              required
              value={actualWeight}
              onChange={(e) => setActualWeight(e.target.value)}
            />

            <div className="grid grid-cols-3 gap-3">
              <ClayInput
                label="Length (cm) *"
                type="number"
                min="1"
                required
                value={length}
                onChange={(e) => setLength(e.target.value)}
              />
              <ClayInput
                label="Width (cm) *"
                type="number"
                min="1"
                required
                value={width}
                onChange={(e) => setWidth(e.target.value)}
              />
              <ClayInput
                label="Height (cm) *"
                type="number"
                min="1"
                required
                value={height}
                onChange={(e) => setHeight(e.target.value)}
              />
            </div>

            <div className="pt-2">
              <ClayButton
                type="submit"
                variant="primary"
                size="md"
                className="w-full"
                isLoading={isLoading}
              >
                Calculate Chargeable Price
              </ClayButton>
            </div>
          </form>
        </ClayCard>

        {/* Calculation Result */}
        <div className="space-y-4">
          {result ? (
            <ClayCard variant="raised" className="p-6 space-y-4 border-2 border-bookify-gold">
              <div className="flex items-center justify-between border-b border-amber-200 pb-3">
                <span className="text-xs uppercase font-bold text-stone-500">
                  Applied Rule: {result.carrierService}
                </span>
                <span className="text-xs bg-emerald-100 text-emerald-800 font-bold px-2.5 py-0.5 rounded-full">
                  Estimated
                </span>
              </div>

              {/* Weight Comparison Box */}
              <div className="grid grid-cols-3 gap-2 bg-bookify-cream p-3 rounded-xl text-center text-xs">
                <div>
                  <p className="text-stone-400 font-semibold uppercase text-[10px]">Actual Wt</p>
                  <p className="font-bold text-sm text-stone-800">{result.actualWeightKg} kg</p>
                </div>
                <div>
                  <p className="text-stone-400 font-semibold uppercase text-[10px]">Volumetric Wt</p>
                  <p className="font-bold text-sm text-stone-800">{result.volumetricWeightKg} kg</p>
                  <span className="text-[9px] text-stone-400">/{result.divisorUsed}</span>
                </div>
                <div className="bg-amber-100/80 rounded-lg p-1">
                  <p className="text-stone-600 font-bold uppercase text-[10px]">Chargeable</p>
                  <p className="font-black text-sm text-bookify-maroon">{result.chargeableWeightKg} kg</p>
                </div>
              </div>

              {/* Fare Breakdown */}
              <div className="space-y-2 text-xs border-t border-amber-200 pt-3">
                <div className="flex justify-between">
                  <span className="text-stone-600">Base Freight Rate:</span>
                  <span className="font-semibold">₹{result.baseRateInr}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-600">Additional Weight Charge:</span>
                  <span className="font-semibold">₹{result.additionalWeightChargeInr}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-600">Fuel Surcharge:</span>
                  <span className="font-semibold">₹{result.fuelSurchargeInr}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-600">Docket / Handling:</span>
                  <span className="font-semibold">₹{result.docketChargeInr}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-600">GST (18%):</span>
                  <span className="font-semibold">₹{result.gstInr}</span>
                </div>
              </div>

              {/* Total Final Price */}
              <div className="bg-bookify-maroon text-white p-4 rounded-xl flex items-center justify-between mt-4">
                <div>
                  <p className="text-[10px] uppercase font-bold tracking-wider text-bookify-gold">
                    Total Estimated Retail Quote
                  </p>
                  <p className="text-xs text-stone-200">Transit: {result.transitEstimateDays}</p>
                </div>
                <p className="text-2xl font-black">₹{result.totalEstimatedInr}</p>
              </div>
            </ClayCard>
          ) : (
            <div className="h-full flex items-center justify-center p-8 bg-white/50 rounded-2xl border-2 border-dashed border-amber-200 text-stone-400 text-xs text-center">
              Enter parcel dimensions and PIN codes to compute volumetric weight and generate retail pricing.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

