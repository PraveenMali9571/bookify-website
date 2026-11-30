'use client';

import React, { useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Loader2,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { cn } from '@/lib/utils';

export interface ShipmentInquiryCardProps {
  className?: string;
  defaultPickupLocation?: string;
  defaultService?: string;
}

export function ShipmentInquiryCard({
  className,
  defaultPickupLocation = 'Udaipur',
  defaultService = 'General Shipment Inquiry',
}: ShipmentInquiryCardProps) {
  const { lang } = useLang();
  const isHindi = lang === 'hi';

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [pickupLocation, setPickupLocation] = useState(defaultPickupLocation);
  const [shipmentDetails, setShipmentDetails] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const response = await fetch('/api/send-whatsapp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fullName: fullName.trim(),
          phone: phone.trim(),
          pickupLocation: pickupLocation.trim(),
          shipmentDetails: shipmentDetails.trim(),
          service: defaultService,
        }),
      });

      const data = await response.json().catch(() => null);

      if (response.ok && data?.success) {
        if (data.whatsappUrl) {
          window.open(data.whatsappUrl, '_blank', 'noopener,noreferrer');
        }
        setIsSuccess(true);
        setFullName('');
        setPhone('');
        setShipmentDetails('');
        setPickupLocation(defaultPickupLocation);
      } else {
        setErrorMessage(
          data?.error ||
            (isHindi
              ? 'संदेश भेजने में विफल। कृपया पुनः प्रयास करें।'
              : 'Failed to send inquiry. Please try again.')
        );
      }
    } catch (err: any) {
      console.error('Submission error:', err);
      setErrorMessage(
        isHindi
          ? 'नेटवर्क त्रुटि हुई। कृपया पुनः प्रयास करें या सीधे कॉल करें।'
          : 'Network connection error. Please try again or call us directly.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className={cn(
        'w-full rounded-[2.5rem] p-6 sm:p-8 md:p-10 space-y-6 shadow-xl flex flex-col justify-between text-center transition-all duration-300 border border-[#EBDCC8]/90',
        className
      )}
      style={{
        background: 'linear-gradient(180deg, #FFFFFF 0%, #FFFDF9 100%)',
        boxShadow:
          '0 20px 45px -10px rgba(110, 60, 45, 0.12), 0 8px 18px -3px rgba(110, 60, 45, 0.06), -6px -6px 18px rgba(255, 255, 255, 1), inset 2px 2px 4px rgba(255, 255, 255, 1), inset -2px -3px 6px rgba(140, 80, 60, 0.04)',
      }}
    >
      {isSuccess ? (
        /* Confirmation Success State */
        <div className="py-8 text-center space-y-4 animate-in fade-in zoom-in-95 duration-300 my-auto">
          <div
            className="mx-auto h-16 w-16 rounded-full flex items-center justify-center shadow-md border border-[#EBDCC8]"
            style={{
              background: 'linear-gradient(135deg, #ECFDF5 0%, #D1FAE5 100%)',
            }}
          >
            <CheckCircle2 className="h-9 w-9 text-emerald-600" />
          </div>

          <div className="space-y-2">
            <h3 className="font-serif text-2xl sm:text-3xl font-bold text-[#351B1B]">
              {isHindi ? 'इन्क्वायरी भेज दी गई!' : 'Inquiry Submitted!'}
            </h3>
            <div className="p-4 rounded-2xl bg-[#FFF8EF] border border-[#EBDCC8] text-sm font-semibold text-[#800020] max-w-sm mx-auto shadow-xs">
              {isHindi
                ? 'उदयपुर हब डेस्क पर प्राप्त हो गई है! हमारी टीम जल्द ही आपसे संपर्क करेगी।'
                : 'Sent to Udaipur Hub Desk! Our team will call you shortly.'}
            </div>
            <p className="text-xs text-[#785A5A] max-w-xs mx-auto leading-relaxed pt-1">
              {isHindi
                ? 'आपकी पार्सल एवं पिकअप जानकारी हमारे उदयपुर लॉजिस्टिक्स समन्वयकों (+91 95716 12594) को प्रेषित कर दी गई है।'
                : 'Your pickup and shipment details have been securely dispatched to our Udaipur dispatch desk (+91 95716 12594).'}
            </p>
          </div>

          <div className="pt-4 flex justify-center">
            <button
              type="button"
              onClick={() => setIsSuccess(false)}
              className="px-6 py-2.5 rounded-full text-xs font-bold text-white transition-all hover:brightness-105 active:scale-95 cursor-pointer shadow-md"
              style={{
                background: 'linear-gradient(180deg, #9E1B3B 0%, #800020 52%, #5A0017 100%)',
              }}
            >
              {isHindi ? 'अन्य पार्सल इन्क्वायरी भेजें' : 'Send Another Inquiry'}
            </button>
          </div>
        </div>
      ) : (
        /* Active Form State */
        <div className="space-y-5 text-left">
          {/* Header */}
          <div className="text-center space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 bg-gradient-to-r from-[#E6C275]/25 to-[#D6A84B]/25 border border-gold/40 text-[11px] font-extrabold text-[#800020] uppercase tracking-wider mx-auto">
              <MessageCircle className="h-3 w-3 fill-current text-[#25D366]" />
              <span>{isHindi ? 'उदयपुर हब व्हाट्सऐप डेस्क' : 'Udaipur Hub WhatsApp Desk'}</span>
            </div>
            <h3 className="font-serif text-2xl sm:text-3xl font-bold text-[#351B1B] text-center tracking-tight">
              {isHindi ? 'पार्सल इन्क्वायरी भेजें' : 'Send Shipment Enquiry'}
            </h3>
            <p className="text-xs text-[#785A5A] text-center max-w-sm mx-auto leading-relaxed">
              {isHindi
                ? 'अपना विवरण भरें — हमारी टीम सीधे व्हाट्सऐप और फोन पर तुरंत संपर्क करेगी।'
                : "Tell us what you ship. We'll receive your inquiry on WhatsApp and call you back shortly."}
            </p>
          </div>

          {/* Error Banner */}
          {errorMessage && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-800 text-center">
              {errorMessage}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* 1. Full Name */}
            <div className="space-y-1">
              <label htmlFor="inquiry-card-name" className="block text-xs font-bold text-[#351B1B]">
                {isHindi ? 'पूरा नाम' : 'Full Name'} <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#785A5A]">
                  <User className="h-4 w-4" />
                </div>
                <input
                  id="inquiry-card-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={isHindi ? 'उदा. रमेश शर्मा' : 'e.g. Ramesh Sharma'}
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white/90 border border-[#EBDCC8] text-sm text-[#351B1B] placeholder-[#9E8585] focus:outline-none focus:ring-2 focus:ring-[#D6A84B] focus:bg-white shadow-xs"
                />
              </div>
            </div>

            {/* 2. Phone / WhatsApp */}
            <div className="space-y-1">
              <label htmlFor="inquiry-card-phone" className="block text-xs font-bold text-[#351B1B]">
                {isHindi ? 'फ़ोन / व्हाट्सऐप नंबर' : 'Phone / WhatsApp Number'} <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#785A5A]">
                  <Phone className="h-4 w-4" />
                </div>
                <input
                  id="inquiry-card-phone"
                  type="tel"
                  required
                  inputMode="numeric"
                  pattern="[0-9]{10}"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white/90 border border-[#EBDCC8] text-sm text-[#351B1B] placeholder-[#9E8585] focus:outline-none focus:ring-2 focus:ring-[#D6A84B] focus:bg-white shadow-xs"
                />
              </div>
            </div>

            {/* 3. Pickup Location */}
            <div className="space-y-1">
              <label htmlFor="inquiry-card-loc" className="block text-xs font-bold text-[#351B1B]">
                {isHindi ? 'पिकअप लोकेशन' : 'Pickup Location'} <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#785A5A]">
                  <MapPin className="h-4 w-4 text-[#800020]" />
                </div>
                <input
                  id="inquiry-card-loc"
                  type="text"
                  required
                  value={pickupLocation}
                  onChange={(e) => setPickupLocation(e.target.value)}
                  placeholder="e.g. Udaipur, Hiran Magri, Sukher..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white/90 border border-[#EBDCC8] text-sm text-[#351B1B] placeholder-[#9E8585] focus:outline-none focus:ring-2 focus:ring-[#D6A84B] focus:bg-white shadow-xs"
                />
              </div>
              <p className="text-[10px] text-[#785A5A] pl-1">
                {isHindi
                  ? 'उदयपुर शहर एवं आसपास के क्षेत्रों में निःशुल्क डोरस्टेप पिकअप सुविधा उपलब्ध।'
                  : 'Doorstep pickup available across all localities in Udaipur.'}
              </p>
            </div>

            {/* 4. Shipment Details */}
            <div className="space-y-1">
              <label htmlFor="inquiry-card-details" className="block text-xs font-bold text-[#351B1B]">
                {isHindi ? 'पार्सल एवं शिपमेंट विवरण' : 'Shipment Details'} <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <textarea
                  id="inquiry-card-details"
                  required
                  rows={3}
                  value={shipmentDetails}
                  onChange={(e) => setShipmentDetails(e.target.value)}
                  placeholder={
                    isHindi
                      ? 'उदा. 2.5 किलो हस्तशिल्प बॉक्स, गंतव्य: मुंबई, आज शाम पिकअप चाहिए...'
                      : 'e.g. 2.5 kg box of handicrafts, destination: Mumbai, needed pickup today...'
                  }
                  className="w-full p-3 rounded-2xl bg-white/90 border border-[#EBDCC8] text-sm text-[#351B1B] placeholder-[#9E8585] focus:outline-none focus:ring-2 focus:ring-[#D6A84B] focus:bg-white shadow-xs resize-none"
                />
              </div>
            </div>

            {/* Privacy Notice */}
            <div className="flex items-center gap-1.5 text-[11px] text-[#785A5A] pt-0.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
              <span>
                {isHindi
                  ? 'गोपनीयता सुरक्षित • सीधा उदयपुर लॉजिस्टिक्स डेस्क पर प्रेषित।'
                  : '100% Secure • Dispatched directly to Udaipur Logistics Desk.'}
              </span>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 px-6 rounded-full text-white font-extrabold text-sm tracking-wide flex items-center justify-center gap-2 transition-all duration-300 hover:brightness-105 active:scale-[0.98] disabled:opacity-60 cursor-pointer shadow-lg"
              style={{
                background: 'linear-gradient(180deg, #9E1B3B 0%, #800020 52%, #5A0017 100%)',
                boxShadow:
                  '0 12px 24px -4px rgba(128, 0, 32, 0.40), inset 0 1px 2px rgba(255, 255, 255, 0.3), inset 0 -2px 4px rgba(0, 0, 0, 0.25)',
              }}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>{isHindi ? 'भेजा जा रहा है...' : 'Sending Inquiry...'}</span>
                </>
              ) : (
                <>
                  <MessageCircle className="h-4 w-4 fill-current text-[#25D366]" />
                  <span>{isHindi ? 'इन्क्वायरी भेजें — कॉल बैक पाएं' : 'Send Inquiry to WhatsApp Desk'}</span>
                </>
              )}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
