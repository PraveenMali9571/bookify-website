'use client';

import React, { useState } from 'react';
import { AlertCircle, Search } from 'lucide-react';
import { ClayCard } from '@/components/ui/ClayCard';
import { ClayInput } from '@/components/ui/ClayInput';
import { ClayButton } from '@/components/ui/ClayButton';
import { ConsignmentTrackingView } from '@/components/tracking/ConsignmentTrackingView';
import { customerTrackConsignment, type IndiaPostConsignmentTrackingDto } from '@/lib/api';
import { useLanguage } from '@/i18n/LanguageContext';

export default function CustomerTrackingPage() {
  const { language } = useLanguage();
  const isHi = language === 'hi';

  const [articleNumber, setArticleNumber] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tracking, setTracking] = useState<IndiaPostConsignmentTrackingDto | null>(null);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;

    const cleaned = articleNumber.trim().toUpperCase();
    if (!/^[A-Z0-9]{5,30}$/.test(cleaned)) {
      setError(
        isHi
          ? 'कृपया वैध कंसाइनमेंट नंबर दर्ज करें (उदा. RK775227016IN)।'
          : 'Please enter a valid consignment number (e.g., RK775227016IN).'
      );
      setTracking(null);
      return;
    }

    setIsLoading(true);
    setError(null);
    setTracking(null);

    try {
      const res = await customerTrackConsignment(cleaned);
      setTracking(res.data);
    } catch (err: any) {
      setError(
        err?.message ||
          (isHi ? 'कंसाइनमेंट ट्रैक करने में विफल।' : 'Unable to track consignment.')
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="text-center space-y-1">
        <h1 className="text-2xl font-black text-bookify-maroon font-serif">
          {isHi ? 'कंसाइनमेंट ट्रैकिंग' : 'Consignment Tracking'}
        </h1>
        <p className="text-xs text-stone-600">
          {isHi
            ? 'अपने इंडिया पोस्ट पार्सल की लाइव स्थिति देखने के लिए कंसाइनमेंट नंबर दर्ज करें।'
            : 'Enter your India Post consignment number to view live shipment status.'}
        </p>
      </div>

      <ClayCard variant="raised" className="p-5 sm:p-6 border border-amber-200/80">
        <form onSubmit={handleTrack} className="flex flex-col sm:flex-row gap-3 items-end">
          <div className="flex-1 w-full">
            <ClayInput
              label={isHi ? 'कंसाइनमेंट नंबर' : 'Consignment Number'}
              placeholder="e.g. RK775227016IN"
              value={articleNumber}
              onChange={(e) => {
                setArticleNumber(e.target.value.toUpperCase());
                setError(null);
              }}
              required
            />
          </div>
          <ClayButton type="submit" variant="primary" size="md" isLoading={isLoading}>
            <Search className="w-4 h-4 mr-1.5" />
            {isHi ? 'पार्सल ट्रैक करें' : 'Track Parcel'}
          </ClayButton>
        </form>

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </ClayCard>

      {tracking && <ConsignmentTrackingView tracking={tracking} isHindi={isHi} />}
    </div>
  );
}
