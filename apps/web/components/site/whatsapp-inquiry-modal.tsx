'use client';

import React, { useState, useEffect, type FormEvent } from 'react';
import { X, MessageCircle, CheckCircle2, Loader2, MapPin, Phone, User, Package, ShieldCheck } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { cn } from '@/lib/utils';

export interface WhatsAppInquiryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultPickupLocation?: string;
  defaultService?: string;
}

export function WhatsAppInquiryModal({
  open,
  onOpenChange,
  defaultPickupLocation = 'Udaipur',
  defaultService = 'General Shipment Inquiry',
}: WhatsAppInquiryModalProps) {
  const { lang } = useLang();
  const isHindi = lang === 'hi';

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [pickupLocation, setPickupLocation] = useState(defaultPickupLocation);
  const [shipmentDetails, setShipmentDetails] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Sync pickup location default when opened
  useEffect(() => {
    if (open) {
      if (!pickupLocation) {
        setPickupLocation(defaultPickupLocation);
      }
      setIsSuccess(false);
      setErrorMessage(null);
    }
  }, [open, defaultPickupLocation]);

  // Handle ESC key and body scroll lock
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onOpenChange(false);
      }
    };

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onOpenChange]);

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
        // Clear inputs after successful submission
        setFullName('');
        setPhone('');
        setShipmentDetails('');
        setPickupLocation(defaultPickupLocation);
      } else {
        setErrorMessage(
          data?.error || (isHindi ? 'संदेश भेजने में विफल। कृपया पुनः प्रयास करें।' : 'Failed to send inquiry. Please try again.')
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

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center print:hidden">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
        onClick={() => onOpenChange(false)}
        aria-hidden="true"
      />

      {/* Modal / Bottom Sheet Card */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="inquiry-modal-title"
        className={cn(
          'relative z-[100] w-full bg-gradient-to-b from-[#FFFDF9] via-[#FAF4EB] to-[#F5ECE0] border border-[#EBDCC8] shadow-2xl transition-all duration-300',
          // Mobile bottom-sheet layout
          'max-sm:fixed max-sm:inset-x-0 max-sm:bottom-0 max-sm:rounded-t-[32px] max-sm:rounded-b-none max-sm:max-h-[92vh] max-sm:overflow-y-auto max-sm:p-6 max-sm:animate-in max-sm:slide-in-from-bottom max-sm:duration-300',
          // Desktop centered modal layout
          'sm:relative sm:max-w-lg sm:rounded-[28px] sm:p-7 sm:animate-in sm:zoom-in-95 sm:duration-200 sm:max-h-[90vh] sm:overflow-y-auto'
        )}
        style={{
          boxShadow:
            '0 24px 50px -10px rgba(110, 60, 45, 0.25), 0 10px 20px -5px rgba(110, 60, 45, 0.12), inset 2px 2px 4px rgba(255, 255, 255, 0.95), inset -2px -3px 6px rgba(140, 80, 60, 0.06)',
        }}
      >
        {/* Mobile Pull Indicator Bar */}
        <div className="sm:hidden flex justify-center pb-3">
          <div className="w-12 h-1.5 rounded-full bg-[#D6C4B0] opacity-80" />
        </div>

        {/* Close Button */}
        <button
          type="button"
          onClick={() => onOpenChange(false)}
          className="absolute right-4 top-4 sm:right-5 sm:top-5 h-9 w-9 rounded-full bg-white/80 border border-[#E8D9C5] text-[#785A5A] hover:text-[#351B1B] hover:bg-white flex items-center justify-center transition-all cursor-pointer shadow-xs active:scale-95 z-10"
          aria-label="Close dialog"
        >
          <X className="h-4 w-4" />
        </button>

        {isSuccess ? (
          /* Confirmation Success State */
          <div className="py-6 sm:py-8 text-center space-y-4 animate-in fade-in zoom-in-95 duration-300">
            <div
              className="mx-auto h-16 w-16 rounded-full flex items-center justify-center shadow-md border border-[#EBDCC8]"
              style={{
                background: 'linear-gradient(135deg, #ECFDF5 0%, #D1FAE5 100%)',
              }}
            >
              <CheckCircle2 className="h-9 w-9 text-emerald-600" />
            </div>

            <div className="space-y-2">
              <h3 className="font-serif text-2xl font-bold text-[#351B1B]">
                {isHindi ? 'इन्क्वायरी भेज दी गई!' : 'Inquiry Submitted!'}
              </h3>
              <div className="p-4 rounded-2xl bg-white/80 border border-[#EBDCC8] text-sm font-semibold text-[#800020] max-w-sm mx-auto shadow-xs">
                Sent to Udaipur Hub Desk! Our team will call you shortly.
              </div>
              <p className="text-xs text-[#785A5A] max-w-xs mx-auto leading-relaxed pt-1">
                {isHindi
                  ? 'आपकी पार्सल एवं पिकअप जानकारी हमारे उदयपुर लॉजिस्टिक्स समन्वयकों (+91 95716 12594) को प्रेषित कर दी गई है।'
                  : 'Your pickup and shipment details have been securely dispatched to our Udaipur dispatch desk (+91 95716 12594).'}
              </p>
            </div>

            <div className="pt-3 flex flex-col sm:flex-row gap-2.5 justify-center">
              <button
                type="button"
                onClick={() => setIsSuccess(false)}
                className="px-5 py-2.5 text-xs font-bold text-[#785A5A] hover:text-[#351B1B] transition-colors cursor-pointer"
              >
                {isHindi ? 'अन्य पार्सल इन्क्वायरी भेजें' : 'Send another inquiry'}
              </button>
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="px-6 py-2.5 rounded-full text-xs font-bold text-white transition-all hover:brightness-105 active:scale-95 cursor-pointer shadow-md"
                style={{
                  background: 'linear-gradient(180deg, #9E1B3B 0%, #800020 52%, #5A0017 100%)',
                }}
              >
                {isHindi ? 'समाप्त करें' : 'Done'}
              </button>
            </div>
          </div>
        ) : (
          /* Inquiry Form State */
          <div className="space-y-5">
            {/* Modal Header */}
            <div className="text-center space-y-1.5 pr-6 sm:pr-0">
              <div className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 bg-gradient-to-r from-[#E6C275]/25 to-[#D6A84B]/25 border border-gold/40 text-[11px] font-extrabold text-[#800020] uppercase tracking-wider">
                <MessageCircle className="h-3 w-3 fill-current text-[#25D366]" />
                <span>{isHindi ? 'उदयपुर हब व्हाट्सऐप डेस्क' : 'Udaipur Hub WhatsApp Desk'}</span>
              </div>
              <h2
                id="inquiry-modal-title"
                className="font-serif text-2xl sm:text-3xl font-bold text-[#351B1B] tracking-tight"
              >
                {isHindi ? 'पार्सल इन्क्वायरी भेजें' : 'Shipment Inquiry'}
              </h2>
              <p className="text-xs text-[#785A5A] max-w-sm mx-auto leading-relaxed">
                {isHindi
                  ? 'अपना विवरण भरें — हमारी टीम सीधे व्हाट्सऐप और फोन पर तुरंत संपर्क करेगी।'
                  : "Tell us what you ship. We'll receive your inquiry on WhatsApp and call you back shortly."}
              </p>
            </div>

            {/* Error Message */}
            {errorMessage && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-800 text-center">
                {errorMessage}
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* 1. Full Name */}
              <div className="space-y-1">
                <label htmlFor="modal-fn" className="block text-xs font-bold text-[#351B1B]">
                  {isHindi ? 'पूरा नाम' : 'Full Name'} <span className="text-red-600">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#785A5A]">
                    <User className="h-4 w-4" />
                  </div>
                  <input
                    id="modal-fn"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={isHindi ? 'उदा. रमेश शर्मा' : 'e.g. Ramesh Sharma'}
                    className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white/90 border border-[#EBDCC8] text-sm text-[#351B1B] placeholder-[#9E8585] focus:outline-none focus:ring-2 focus:ring-[#D6A84B] focus:bg-white shadow-xs"
                  />
                </div>
              </div>

              {/* 2. Phone / WhatsApp Number */}
              <div className="space-y-1">
                <label htmlFor="modal-phone" className="block text-xs font-bold text-[#351B1B]">
                  {isHindi ? 'फ़ोन / व्हाट्सऐप नंबर' : 'Phone / WhatsApp Number'} <span className="text-red-600">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#785A5A]">
                    <Phone className="h-4 w-4" />
                  </div>
                  <input
                    id="modal-phone"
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

              {/* 3. Pickup Location (Defaults to Udaipur) */}
              <div className="space-y-1">
                <label htmlFor="modal-loc" className="block text-xs font-bold text-[#351B1B]">
                  {isHindi ? 'पिकअप लोकेशन' : 'Pickup Location'} <span className="text-red-600">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#785A5A]">
                    <MapPin className="h-4 w-4 text-[#800020]" />
                  </div>
                  <input
                    id="modal-loc"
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
                <label htmlFor="modal-details" className="block text-xs font-bold text-[#351B1B]">
                  {isHindi ? 'पार्सल एवं शिपमेंट विवरण' : 'Shipment Details'} <span className="text-red-600">*</span>
                </label>
                <div className="relative">
                  <textarea
                    id="modal-details"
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

              {/* Privacy / Security Notice */}
              <div className="flex items-center gap-1.5 text-[11px] text-[#785A5A] pt-0.5">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                <span>
                  {isHindi
                    ? 'गोपनीयता सुरक्षित • डेटा किसी तीसरे पक्ष से साझा नहीं किया जाता।'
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
                    <span>{isHindi ? 'व्हाट्सऐप पर भेजा जा रहा है...' : 'Sending to WhatsApp...'}</span>
                  </>
                ) : (
                  <>
                    <MessageCircle className="h-4 w-4 fill-current text-[#25D366]" />
                    <span>{isHindi ? 'इन्क्वायरी भेजें — कॉल बैक पाएं' : 'Send Inquiry to WhatsApp Desk'}</span>
                  </>
                )}
              </button>
            </form>

            {/* Direct Line Alternative */}
            <div className="pt-2 border-t border-[#EBDCC8]/60 text-center">
              <p className="text-[11px] text-[#785A5A]">
                {isHindi ? 'या सीधे कॉल करें:' : 'Or speak with Udaipur Coordinators directly:'}{' '}
                <a
                  href="tel:+919571612594"
                  className="font-bold text-[#800020] hover:underline"
                >
                  +91 95716 12594
                </a>
                {' • '}
                <a
                  href="tel:+919166882968"
                  className="font-bold text-[#800020] hover:underline"
                >
                  +91 91668 82968
                </a>
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
