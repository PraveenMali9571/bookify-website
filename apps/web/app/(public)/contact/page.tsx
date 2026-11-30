'use client';

import React, { useState, type FormEvent } from 'react';
import { CheckCircle2, Info, MapPin, MessageCircle, Phone } from 'lucide-react';
import {
  ClayBadge,
  ClayButton,
  ClayCard,
  ClayField,
  ClayInput,
  ClaySelect,
  ClayTextarea,
} from '@/components/clay/clay';
import { WhatsAppDialog } from '@/components/site/whatsapp-dialog';
import { useLang } from '@/lib/i18n';
import { submitConnectLead } from '@/lib/api';
import { whatsappLink } from '@/lib/shipping';

const TEAM = [
  { name: 'Chetan Mali', nameHi: 'चेतन माली', role: 'Operations & Booking Handler', roleHi: 'ऑपरेशन्स एवं बुकिंग', phone: '9166882968' },
  { name: 'Praveen Mali', nameHi: 'प्रवीण माली', role: 'Customer Support & Booking Handler', roleHi: 'ग्राहक सहायता एवं बुकिंग', phone: '9571612594' },
  { name: 'Tarun Mali', nameHi: 'तरुण माली', role: 'Parcel Booking & Dispatch Coordination', roleHi: 'पार्सल बुकिंग एवं प्रेषण', phone: '9079608692' },
  { name: 'Dheeraj Mali', nameHi: 'धीरज माली', role: 'Pickup & Parcel Handling', roleHi: 'पिकअप एवं पार्सल हैंडलिंग', phone: '8233603092' },
];

export default function ContactPage() {
  const { lang, t } = useLang();
  const isHindi = lang === 'hi';
  const [wa, setWa] = useState(false);

  // Form State
  const [fullName, setFullName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [emailAddress, setEmailAddress] = useState('');
  const [customerType, setCustomerType] = useState('INDIVIDUAL');
  const [serviceRequired, setServiceRequired] = useState('Document Delivery');
  const [approxWeight, setApproxWeight] = useState('');
  const [monthlyVolume, setMonthlyVolume] = useState('1–10');
  const [preferredContact, setPreferredContact] = useState('WHATSAPP');
  const [enquiryMessage, setEnquiryMessage] = useState('');
  const [agreeConsent, setAgreeConsent] = useState(true);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formFeedback, setFormFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!agreeConsent) {
      setFormFeedback({
        type: 'error',
        text: isHindi ? 'कृपया संपर्क सहमति चेकबॉक्स स्वीकार करें।' : 'Please accept the consent checkbox to proceed.',
      });
      return;
    }

    setIsSubmitting(true);
    setFormFeedback(null);

    try {
      await submitConnectLead({
        name: fullName,
        mobile: mobileNumber,
        email: emailAddress || undefined,
        customerType,
        shippingRequirement: `${serviceRequired}${approxWeight ? ` (~${approxWeight} kg)` : ''}`,
        monthlyParcelVolume: monthlyVolume,
        preferredContactMethod: preferredContact,
        message: enquiryMessage || undefined,
        contactConsent: agreeConsent,
      });

      setFormFeedback({
        type: 'success',
        text: isHindi
          ? 'धन्यवाद! आपकी पूछताछ सफलतापूर्वक दर्ज हो गई है। हमारी टीम जल्द ही आपसे संपर्क करेगी।'
          : "Thank you! Your enquiry has been received. Our team will contact you shortly.",
      });

      setFullName('');
      setMobileNumber('');
      setEmailAddress('');
      setApproxWeight('');
      setEnquiryMessage('');
    } catch (err: any) {
      setFormFeedback({
        type: 'error',
        text: err.message || (isHindi ? 'पूछताछ दर्ज करने में समस्या आई। कृपया पुनः प्रयास करें।' : 'Submission failed. Please try again or call us directly.'),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-12">
      <div className="text-center space-y-3">
        <ClayBadge tone="gold">
          <MapPin className="h-3.5 w-3.5 mr-1" />
          <span>{t('connect.title')}</span>
        </ClayBadge>
        <h1 className="text-4xl sm:text-5xl font-black font-serif text-foreground tracking-tight">
          {isHindi ? 'उदयपुर लॉजिस्टिक्स एवं बुकिंग डेस्क' : 'Udaipur Logistics & Booking Desk'}
        </h1>
        <p className="max-w-2xl mx-auto text-base text-muted-foreground">
          {t('connect.sub')}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Coordinators & Hub Details */}
        <div className="space-y-4">
          <div className="clay rounded-3xl p-6 border border-border shadow-md space-y-2 text-center flex flex-col items-center">
            <h3 className="font-display font-bold text-lg text-primary text-center">📍 Udaipur Logistics Hub</h3>
            <p className="text-sm text-stone-700 text-center">
              Bookify Parcel • Courier • Logistics<br />
              Udaipur, Rajasthan, India - 313001
            </p>
            <p className="text-xs text-stone-500 pt-1 text-center">
              Mon–Sat: 9:00 AM – 8:00 PM IST
            </p>
          </div>

          <div className="clay rounded-3xl p-6 border border-border shadow-md space-y-3 text-center">
            <h3 className="font-display font-bold text-base text-foreground text-center">
              {isHindi ? 'हमारी टीम से सीधे संपर्क करें' : 'Direct Coordinator Support'}
            </h3>
            <div className="space-y-2.5">
              {TEAM.map((m) => (
                <div key={m.phone} className="p-3 rounded-2xl bg-secondary/40 border border-border flex items-center justify-between gap-2 text-center">
                  <div className="text-left">
                    <p className="text-xs font-bold text-foreground">{isHindi ? m.nameHi : m.name}</p>
                    <p className="text-[11px] text-muted-foreground">{isHindi ? m.roleHi : m.role}</p>
                    <p className="font-mono text-xs font-semibold text-primary mt-0.5">+91 {m.phone}</p>
                  </div>
                  <div className="flex gap-1.5">
                    <a
                      href={`tel:+91${m.phone}`}
                      className="p-2 rounded-xl bg-primary text-primary-foreground hover:brightness-110 active:scale-95 transition-all flex items-center justify-center"
                      aria-label={`Call ${m.name}`}
                    >
                      <Phone className="h-3.5 w-3.5" />
                    </a>
                    <a
                      href={whatsappLink(m.phone, `Hello ${m.name}, I need help with shipping.`)}
                      target="_blank"
                      rel="noreferrer"
                      className="p-2 rounded-xl bg-[#25D366] text-white hover:brightness-110 active:scale-95 transition-all flex items-center justify-center"
                      aria-label={`WhatsApp ${m.name}`}
                    >
                      <MessageCircle className="h-3.5 w-3.5 fill-current" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 10-Field Form */}
        <div className="lg:col-span-2">
          <ClayCard className="p-8 sm:p-10 rounded-[2.5rem] border border-border shadow-xl">
            {formFeedback && (
              <div
                className={`p-4 rounded-2xl text-xs font-semibold mb-6 flex items-center justify-center text-center gap-2.5 ${
                  formFeedback.type === 'success'
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-red-50 text-red-800 border border-red-200'
                }`}
              >
                {formFeedback.type === 'success' ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                ) : (
                  <Info className="h-4 w-4 text-red-600 shrink-0" />
                )}
                <span>{formFeedback.text}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="grid gap-5 sm:grid-cols-2">
              <ClayField label={t('form.name')} htmlFor="cf-name">
                <ClayInput
                  id="cf-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Ramesh Sharma"
                  required
                />
              </ClayField>

              <ClayField label={t('form.mobile')} htmlFor="cf-mob">
                <ClayInput
                  id="cf-mob"
                  type="tel"
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                  placeholder="10-digit number"
                  pattern="[0-9]{10}"
                  required
                />
              </ClayField>

              <ClayField label={t('form.email')} htmlFor="cf-em">
                <ClayInput
                  id="cf-em"
                  type="email"
                  value={emailAddress}
                  onChange={(e) => setEmailAddress(e.target.value)}
                  placeholder="name@example.com"
                />
              </ClayField>

              <ClayField label={t('form.type')} htmlFor="cf-type">
                <ClaySelect
                  id="cf-type"
                  value={customerType}
                  onChange={(e) => setCustomerType(e.target.value)}
                >
                  <option value="INDIVIDUAL">{t('type.individual')}</option>
                  <option value="SHOP">{t('type.shop')}</option>
                  <option value="ONLINE_SELLER">{t('type.seller')}</option>
                  <option value="BUSINESS">{t('type.business')}</option>
                </ClaySelect>
              </ClayField>

              <ClayField label={t('form.service')} htmlFor="cf-srv">
                <ClaySelect
                  id="cf-srv"
                  value={serviceRequired}
                  onChange={(e) => setServiceRequired(e.target.value)}
                >
                  <option value="Document Delivery">Document Delivery (Speed Post / Courier)</option>
                  <option value="Parcel Delivery">Parcel Delivery (Standard / Speed)</option>
                  <option value="Domestic Shipping">Domestic Shipping (Rajasthan & India)</option>
                  <option value="International Shipping Assistance">International Shipping Assistance</option>
                  <option value="Business Shipping">Business & Bulk Shipping</option>
                  <option value="Pickup Assistance">Pickup Assistance (Udaipur)</option>
                  <option value="Other">Other / General Enquiry</option>
                </ClaySelect>
              </ClayField>

              <ClayField label={t('form.weight')} htmlFor="cf-wgt">
                <ClayInput
                  id="cf-wgt"
                  type="number"
                  step="0.1"
                  value={approxWeight}
                  onChange={(e) => setApproxWeight(e.target.value)}
                  placeholder="e.g. 2.5"
                />
              </ClayField>

              <ClayField label={t('form.volume')} htmlFor="cf-vol">
                <ClaySelect
                  id="cf-vol"
                  value={monthlyVolume}
                  onChange={(e) => setMonthlyVolume(e.target.value)}
                >
                  <option value="1–10">1–10 parcels / month</option>
                  <option value="11–50">11–50 parcels / month</option>
                  <option value="51–200">51–200 parcels / month</option>
                  <option value="200+">200+ parcels / month (High Volume)</option>
                </ClaySelect>
              </ClayField>

              <ClayField label={t('form.preferredContact')} htmlFor="cf-pcm">
                <ClaySelect
                  id="cf-pcm"
                  value={preferredContact}
                  onChange={(e) => setPreferredContact(e.target.value)}
                >
                  <option value="WHATSAPP">WhatsApp</option>
                  <option value="PHONE">Phone Call</option>
                  <option value="EMAIL">Email</option>
                </ClaySelect>
              </ClayField>

              <ClayField label={t('form.message')} htmlFor="cf-msg" className="sm:col-span-2">
                <ClayTextarea
                  id="cf-msg"
                  value={enquiryMessage}
                  onChange={(e) => setEnquiryMessage(e.target.value)}
                  placeholder="Describe your parcel, pickup location in Udaipur, or special shipping requirements..."
                  rows={3}
                />
              </ClayField>

              <div className="sm:col-span-2">
                <label className="flex items-center justify-center gap-3 text-xs text-muted-foreground cursor-pointer text-center">
                  <input
                    type="checkbox"
                    checked={agreeConsent}
                    onChange={(e) => setAgreeConsent(e.target.checked)}
                    required
                    className="h-4 w-4 accent-primary rounded shrink-0"
                  />
                  <span>{t('form.consent')}</span>
                </label>
              </div>

              <div className="sm:col-span-2 pt-2">
                <ClayButton
                  type="submit"
                  size="lg"
                  disabled={isSubmitting}
                  className="w-full"
                >
                  {isSubmitting ? 'Submitting Enquiry...' : t('form.send')}
                </ClayButton>
              </div>
            </form>
          </ClayCard>
        </div>
      </div>

      <WhatsAppDialog open={wa} onOpenChange={setWa} />
    </div>
  );
}
