'use client';

import React, { useState } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { ClayCard } from '../ui/ClayCard';
import { ClayInput } from '../ui/ClayInput';
import { ClaySelect } from '../ui/ClaySelect';
import { ClayButton } from '../ui/ClayButton';
import { submitBookingRequest } from '../../lib/api';

export const BookingForm: React.FC = () => {
  const { t } = useLanguage();

  // Form State
  const [customerName, setCustomerName] = useState('');
  const [customerMobile, setCustomerMobile] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerType, setCustomerType] = useState('INDIVIDUAL');

  const [pickupContact, setPickupContact] = useState('');
  const [pickupMobile, setPickupMobile] = useState('');
  const [pickupAddress, setPickupAddress] = useState('');
  const [pickupCity, setPickupCity] = useState('Udaipur');
  const [pickupState, setPickupState] = useState('Rajasthan');
  const [pickupPincode, setPickupPincode] = useState('313001');
  const [preferredDate, setPreferredDate] = useState('');
  const [preferredSlot, setPreferredSlot] = useState('Morning (10 AM - 1 PM)');

  const [receiverName, setReceiverName] = useState('');
  const [receiverMobile, setReceiverMobile] = useState('');
  const [receiverAddress, setReceiverAddress] = useState('');
  const [receiverCity, setReceiverCity] = useState('');
  const [receiverState, setReceiverState] = useState('');
  const [receiverPincode, setReceiverPincode] = useState('');

  const [parcelType, setParcelType] = useState('PACKAGE');
  const [contentsDescription, setContentsDescription] = useState('');
  const [actualWeightKg, setActualWeightKg] = useState('1');
  const [lengthCm, setLengthCm] = useState('20');
  const [widthCm, setWidthCm] = useState('15');
  const [heightCm, setHeightCm] = useState('10');

  const [termsAccepted, setTermsAccepted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedBookingId, setSubmittedBookingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState('');

  // Quick helper to autofill sender as pickup contact
  const handleSameAsSender = () => {
    setPickupContact(customerName);
    setPickupMobile(customerMobile);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!termsAccepted) {
      setErrorMessage('You must declare that there are no restricted items and accept terms.');
      return;
    }

    if (customerMobile.length !== 10 || receiverMobile.length !== 10) {
      setErrorMessage('Please provide valid 10-digit mobile numbers for sender and receiver.');
      return;
    }

    if (pickupPincode.length !== 6 || receiverPincode.length !== 6) {
      setErrorMessage('Please enter valid 6-digit Indian PIN codes.');
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        customer: {
          name: customerName,
          mobile: customerMobile,
          email: customerEmail || undefined,
          customerType,
        },
        pickupAddress: {
          contactPerson: pickupContact || customerName,
          mobile: pickupMobile || customerMobile,
          addressLine1: pickupAddress,
          city: pickupCity,
          state: pickupState,
          pincode: pickupPincode,
          preferredPickupDate: preferredDate || undefined,
          preferredTimeSlot: preferredSlot,
        },
        receiverAddress: {
          contactPerson: receiverName,
          mobile: receiverMobile,
          addressLine1: receiverAddress,
          city: receiverCity,
          state: receiverState,
          pincode: receiverPincode,
        },
        parcel: {
          parcelType,
          contentsDescription,
          actualWeightKg: parseFloat(actualWeightKg) || 1,
          lengthCm: parseFloat(lengthCm) || 20,
          widthCm: parseFloat(widthCm) || 15,
          heightCm: parseFloat(heightCm) || 10,
          hasRestrictedItems: false,
          termsAccepted: true,
        },
      };

      const res = await submitBookingRequest(payload);
      setSubmittedBookingId(res.data.bookingId);
    } catch (err: any) {
      setErrorMessage(err.message || 'Submission failed. Please check your details and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submittedBookingId) {
    return (
      <ClayCard variant="raised" className="max-w-2xl mx-auto text-center py-12 px-6">
        <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto text-3xl font-extrabold shadow-clay-card border-2 border-emerald-300">
          ✓
        </div>
        <h3 className="text-2xl font-black text-bookify-maroon mt-6">
          {t.booking.successTitle}
        </h3>
        <p className="text-sm text-bookify-brown mt-2 max-w-md mx-auto">
          {t.booking.successMessage}
        </p>

        <div className="mt-6 p-4 rounded-2xl bg-bookify-cream border-2 border-bookify-gold inline-block shadow-clay-card">
          <p className="text-xs uppercase font-bold text-stone-500 tracking-wider">
            {t.booking.bookingIdLabel}
          </p>
          <p className="text-2xl font-mono font-extrabold text-bookify-maroon mt-1">
            {submittedBookingId}
          </p>
          <p className="text-xs text-stone-500 mt-1">Status: PENDING_REVIEW</p>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <ClayButton
            variant="gold"
            size="md"
            onClick={() => {
              const msg = encodeURIComponent(
                `Hello Bookify! I just registered booking reference ${submittedBookingId}. Please assist with my pickup.`
              );
              window.open(`https://wa.me/919571612594?text=${msg}`, '_blank');
            }}
          >
            💬 Track via WhatsApp
          </ClayButton>
          <ClayButton
            variant="outline"
            size="md"
            onClick={() => {
              setSubmittedBookingId(null);
            }}
          >
            Submit Another Parcel
          </ClayButton>
        </div>
      </ClayCard>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8 max-w-4xl mx-auto">
      {errorMessage && (
        <div className="p-4 rounded-xl bg-red-100 border border-red-300 text-red-800 text-sm font-semibold">
          ⚠️ {errorMessage}
        </div>
      )}

      {/* Section 1: Sender & Pickup */}
      <ClayCard variant="raised" className="space-y-4">
        <div className="border-b border-amber-200 pb-3 flex items-center justify-between">
          <h3 className="text-lg font-bold text-bookify-maroon flex items-center gap-2">
            <span>📍</span> {t.booking.senderDetails}
          </h3>
          <span className="text-xs text-stone-500">Origin Desk</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <ClayInput
            label={t.booking.senderName}
            required
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="e.g. Vikram Singh"
          />
          <ClayInput
            label={t.booking.senderMobile}
            required
            type="tel"
            maxLength={10}
            value={customerMobile}
            onChange={(e) => setCustomerMobile(e.target.value.replace(/\D/g, ''))}
            placeholder="10-digit mobile"
          />
          <ClayInput
            label={t.booking.senderEmail}
            type="email"
            value={customerEmail}
            onChange={(e) => setCustomerEmail(e.target.value)}
            placeholder="e.g. vikram@example.com"
          />
        </div>

        <div className="pt-2">
          <ClayInput
            label={t.booking.pickupAddress}
            required
            value={pickupAddress}
            onChange={(e) => setPickupAddress(e.target.value)}
            placeholder="House/Shop No, Street, Landmark"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <ClayInput
            label={t.booking.pickupCity}
            required
            value={pickupCity}
            onChange={(e) => setPickupCity(e.target.value)}
          />
          <ClayInput
            label={t.booking.pickupState}
            required
            value={pickupState}
            onChange={(e) => setPickupState(e.target.value)}
          />
          <ClayInput
            label={t.booking.pickupPincode}
            required
            maxLength={6}
            value={pickupPincode}
            onChange={(e) => setPickupPincode(e.target.value.replace(/\D/g, ''))}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <ClayInput
            label={t.booking.preferredDate}
            type="date"
            value={preferredDate}
            onChange={(e) => setPreferredDate(e.target.value)}
          />
          <ClaySelect
            label={t.booking.preferredTime}
            value={preferredSlot}
            onChange={(e) => setPreferredSlot(e.target.value)}
            options={[
              { value: 'Morning (10 AM - 1 PM)', label: 'Morning (10 AM - 1 PM)' },
              { value: 'Afternoon (1 PM - 4 PM)', label: 'Afternoon (1 PM - 4 PM)' },
              { value: 'Evening (4 PM - 7 PM)', label: 'Evening (4 PM - 7 PM)' },
            ]}
          />
        </div>
      </ClayCard>

      {/* Section 2: Destination & Receiver */}
      <ClayCard variant="raised" className="space-y-4">
        <div className="border-b border-amber-200 pb-3">
          <h3 className="text-lg font-bold text-bookify-maroon flex items-center gap-2">
            <span>🏁</span> {t.booking.receiverDetails}
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <ClayInput
            label={t.booking.receiverName}
            required
            value={receiverName}
            onChange={(e) => setReceiverName(e.target.value)}
            placeholder="e.g. Amit Meena"
          />
          <ClayInput
            label={t.booking.receiverMobile}
            required
            type="tel"
            maxLength={10}
            value={receiverMobile}
            onChange={(e) => setReceiverMobile(e.target.value.replace(/\D/g, ''))}
            placeholder="10-digit mobile"
          />
        </div>

        <ClayInput
          label={t.booking.receiverAddress}
          required
          value={receiverAddress}
          onChange={(e) => setReceiverAddress(e.target.value)}
          placeholder="Delivery Address with Landmark"
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <ClayInput
            label={t.booking.receiverCity}
            required
            value={receiverCity}
            onChange={(e) => setReceiverCity(e.target.value)}
            placeholder="e.g. Jaipur"
          />
          <ClayInput
            label={t.booking.receiverState}
            required
            value={receiverState}
            onChange={(e) => setReceiverState(e.target.value)}
            placeholder="e.g. Rajasthan"
          />
          <ClayInput
            label={t.booking.receiverPincode}
            required
            maxLength={6}
            value={receiverPincode}
            onChange={(e) => setReceiverPincode(e.target.value.replace(/\D/g, ''))}
            placeholder="6-digit PIN"
          />
        </div>
      </ClayCard>

      {/* Section 3: Parcel Details */}
      <ClayCard variant="raised" className="space-y-4">
        <div className="border-b border-amber-200 pb-3">
          <h3 className="text-lg font-bold text-bookify-maroon flex items-center gap-2">
            <span>📦</span> {t.booking.parcelDetails}
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <ClaySelect
            label={t.booking.parcelType}
            value={parcelType}
            onChange={(e) => setParcelType(e.target.value)}
            options={[
              { value: 'PACKAGE', label: t.booking.package },
              { value: 'DOCUMENT', label: t.booking.document },
            ]}
          />
          <ClayInput
            label={t.booking.contents}
            required
            value={contentsDescription}
            onChange={(e) => setContentsDescription(e.target.value)}
            placeholder="e.g. Handicrafts, Cloth sample, Business documents"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <ClayInput
            label={t.booking.actualWeight}
            type="number"
            step="0.1"
            min="0.1"
            required
            value={actualWeightKg}
            onChange={(e) => setActualWeightKg(e.target.value)}
          />
          <ClayInput
            label={t.booking.length}
            type="number"
            min="1"
            required
            value={lengthCm}
            onChange={(e) => setLengthCm(e.target.value)}
          />
          <ClayInput
            label={t.booking.width}
            type="number"
            min="1"
            required
            value={widthCm}
            onChange={(e) => setWidthCm(e.target.value)}
          />
          <ClayInput
            label={t.booking.height}
            type="number"
            min="1"
            required
            value={heightCm}
            onChange={(e) => setHeightCm(e.target.value)}
          />
        </div>

        {/* Declaration & Terms */}
        <div className="pt-4 border-t border-amber-200">
          <label className="flex items-center justify-center space-x-3 text-xs text-stone-700 cursor-pointer text-center">
            <input
              type="checkbox"
              required
              checked={termsAccepted}
              onChange={(e) => setTermsAccepted(e.target.checked)}
              className="rounded text-bookify-maroon focus:ring-bookify-maroon shrink-0"
            />
            <span>{t.booking.termsConsent}</span>
          </label>
        </div>

        <div className="pt-4 flex justify-center">
          <ClayButton
            type="submit"
            variant="primary"
            size="lg"
            isLoading={isSubmitting}
            className="w-full sm:w-auto"
          >
            {isSubmitting ? t.booking.submitting : t.booking.submitBtn}
          </ClayButton>
        </div>
      </ClayCard>
    </form>
  );
};

