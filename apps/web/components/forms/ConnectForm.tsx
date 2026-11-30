'use client';

import React, { useState } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { ClayCard } from '../ui/ClayCard';
import { ClayInput } from '../ui/ClayInput';
import { ClaySelect } from '../ui/ClaySelect';
import { ClayButton } from '../ui/ClayButton';
import { submitConnectLead } from '../../lib/api';

export const ConnectForm: React.FC = () => {
  const { t } = useLanguage();

  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [customerType, setCustomerType] = useState('SHOP');
  const [volume, setVolume] = useState('10 - 50 Parcels / Month');
  const [requirement, setRequirement] = useState('');
  const [pickupNeeded, setPickupNeeded] = useState(true);
  const [preferredContact, setPreferredContact] = useState<'WHATSAPP' | 'PHONE' | 'EMAIL'>('WHATSAPP');
  const [consent, setConsent] = useState(true);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (mobile.length !== 10) {
      setError('Please provide a valid 10-digit Indian mobile number');
      return;
    }

    if (!consent) {
      setError('You must provide consent for our team to contact you.');
      return;
    }

    setIsSubmitting(true);

    try {
      await submitConnectLead({
        name,
        mobile,
        email: email || undefined,
        customerType,
        monthlyParcelVolume: volume,
        shippingRequirement: requirement,
        pickupRequirement: pickupNeeded,
        preferredContactMethod: preferredContact,
        contactConsent: true,
      });
      setSubmitted(true);
    } catch (err: any) {
      setError(err.message || 'Submission failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <ClayCard variant="raised" className="text-center py-10 px-6 max-w-xl mx-auto">
        <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto text-2xl font-bold">
          ✓
        </div>
        <h3 className="text-2xl font-bold text-bookify-maroon mt-4">{t.connect.success}</h3>
        <p className="text-sm text-bookify-brown mt-2">
          Our logistics team in Udaipur will contact you shortly via {preferredContact}.
        </p>
      </ClayCard>
    );
  }

  return (
    <ClayCard variant="raised" className="max-w-xl mx-auto">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <p className="text-xs text-red-600 bg-red-50 p-2.5 rounded-lg font-medium">{error}</p>}

        <ClayInput
          label={t.connect.name}
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Sunil Jain"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <ClayInput
            label={t.connect.mobile}
            required
            type="tel"
            maxLength={10}
            value={mobile}
            onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
            placeholder="10-digit mobile"
          />
          <ClayInput
            label={t.connect.email}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="e.g. sunil@business.com"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <ClaySelect
            label={t.connect.customerType}
            value={customerType}
            onChange={(e) => setCustomerType(e.target.value)}
            options={[
              { value: 'SHOP', label: 'Local Shop / Merchant' },
              { value: 'ONLINE_SELLER', label: 'E-commerce Seller' },
              { value: 'BUSINESS', label: 'Commercial Business' },
              { value: 'INDIVIDUAL', label: 'Individual Shipper' },
            ]}
          />
          <ClaySelect
            label={t.connect.volume}
            value={volume}
            onChange={(e) => setVolume(e.target.value)}
            options={[
              { value: '1 - 10 Parcels / Month', label: '1 - 10 Parcels / Month' },
              { value: '10 - 50 Parcels / Month', label: '10 - 50 Parcels / Month' },
              { value: '50 - 200 Parcels / Month', label: '50 - 200 Parcels / Month' },
              { value: '200+ Parcels / Month', label: '200+ Parcels / Month' },
            ]}
          />
        </div>

        <ClayInput
          label={t.connect.requirement}
          required
          value={requirement}
          onChange={(e) => setRequirement(e.target.value)}
          placeholder="e.g. Doorstep pickup in Hiran Magri, Udaipur for handicraft items"
        />

        <div className="flex items-center space-x-2 pt-1">
          <input
            type="checkbox"
            id="pickupNeeded"
            checked={pickupNeeded}
            onChange={(e) => setPickupNeeded(e.target.checked)}
            className="rounded text-bookify-maroon focus:ring-bookify-maroon"
          />
          <label htmlFor="pickupNeeded" className="text-xs font-semibold text-stone-700 cursor-pointer">
            {t.connect.doorstepPickupNeeded}
          </label>
        </div>

        <ClaySelect
          label={t.connect.preferredContact}
          value={preferredContact}
          onChange={(e) => setPreferredContact(e.target.value as any)}
          options={[
            { value: 'WHATSAPP', label: 'WhatsApp Message' },
            { value: 'PHONE', label: 'Phone Call' },
            { value: 'EMAIL', label: 'Email' },
          ]}
        />

        <div className="pt-2 border-t border-amber-200">
          <label className="flex items-center justify-center space-x-2 text-xs text-stone-600 cursor-pointer text-center">
            <input
              type="checkbox"
              required
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="rounded text-bookify-maroon focus:ring-bookify-maroon shrink-0"
            />
            <span>{t.connect.consent}</span>
          </label>
        </div>

        <div className="pt-3">
          <ClayButton type="submit" variant="primary" size="lg" className="w-full" isLoading={isSubmitting}>
            {isSubmitting ? t.connect.submitting : t.connect.submit}
          </ClayButton>
        </div>
      </form>
    </ClayCard>
  );
};

