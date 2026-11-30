'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Building2,
  ClipboardCheck,
  FileSpreadsheet,
  Globe,
  Headphones,
  Home as HomeIcon,
  Package,
  Scale,
  Send,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { ClayBadge, ClayButton, ClayCard, ClayIcon, ClaySectionHeader, ScaleCarousel } from '@/components/clay/clay';
import { useLang } from '@/lib/i18n';

const POSTAL_SERVICES = [
  {
    title: 'Speed Post Document',
    titleHi: 'स्पीड पोस्ट दस्तावेज़',
    desc: 'Rapid transit for urgent letters, certificates, and official documents across India.',
    descHi: 'पूरे भारत में जरूरी पत्रों, प्रमाणपत्रों एवं आधिकारिक दस्तावेज़ों की त्वरित डिलीवरी।',
    icon: ClipboardCheck,
    tag: 'Domestic / Fast',
  },
  {
    title: 'India Post Standard Parcel',
    titleHi: 'भारतीय डाक मानक पार्सल',
    desc: 'Cost-effective postal logistics for boxes, merchandise, and general parcels.',
    descHi: 'बॉक्स, व्यापारिक सामग्री और सामान्य पार्सल के लिए किफ़ायती डाक लॉजिस्टिक्स।',
    icon: Package,
    tag: 'Economical',
  },
  {
    title: 'Speed Post Parcel',
    titleHi: 'स्पीड पोस्ट पार्सल',
    desc: 'Time-bound express delivery with real-time electronic tracking updates.',
    descHi: 'रीयल-टाइम इलेक्ट्रॉनिक ट्रैकिंग अपडेट के साथ पार्सल की समयबद्ध एक्सप्रेस डिलीवरी।',
    icon: Truck,
    tag: 'Express / Tracked',
  },
  {
    title: 'International Speed Post (EMS)',
    titleHi: 'इंटरनेशनल स्पीड पोस्ट (EMS)',
    desc: 'Priority postal dispatch to over 100 global destinations with customs assistance.',
    descHi: 'सीमा शुल्क मार्गदर्शन के साथ विश्वभर के 100+ देशों में प्राथमिकता डाक प्रेषण।',
    icon: Globe,
    tag: 'Global / Priority',
  },
  {
    title: 'International Air Parcel',
    titleHi: 'इंटरनेशनल एयर पार्सल',
    desc: 'Reliable air postal freight for international personal packages and commercial samples.',
    descHi: 'अंतर्राष्ट्रीय व्यक्तिगत पैकेट एवं नमूनों के लिए भरोसेमंद हवाई डाक।',
    icon: Send,
    tag: 'Air Cargo',
  },
  {
    title: 'International Tracked Packet',
    titleHi: 'इंटरनेशनल ट्रैक्ड पैकेट',
    desc: 'Specially designed for international cross-border e-commerce parcels up to 2 kg.',
    descHi: '2 किलोग्राम तक के सीमा-पार ई-कॉमर्स पार्सल के लिए विशेष डाक सेवा।',
    icon: ShieldCheck,
    tag: 'E-Commerce / 2kg',
  },
];

const BOOKIFY_SERVICES = [
  {
    title: 'Courier Booking Assistance',
    titleHi: 'कूरियर बुकिंग सहायता',
    desc: 'Guidance to match your package with the most suitable postal or partner service.',
    descHi: 'आपके पैकेज के लिए सबसे उपयुक्त डाक या पार्टनर सेवा चुनने में मार्गदर्शन।',
    icon: ClipboardCheck,
  },
  {
    title: 'Document Shipping',
    titleHi: 'दस्तावेज़ शिपिंग',
    desc: 'Prompt handling and secure envelope dispatch for sensitive papers.',
    descHi: 'महत्वपूर्ण कागजातों के लिए त्वरित हैंडलिंग और सुरक्षित लिफ़ाफ़ा प्रेषण।',
    icon: FileSpreadsheet,
  },
  {
    title: 'Doorstep Pickup (Udaipur)',
    titleHi: 'घर से पिकअप (उदयपुर)',
    desc: 'Convenient parcel pickup scheduled directly from your doorstep in Udaipur.',
    descHi: 'उदयपुर में आपके घर, दफ़्तर या दुकान से निर्धारित समय पर पार्सल पिकअप।',
    icon: HomeIcon,
  },
  {
    title: 'Business Shipping Support',
    titleHi: 'व्यावसायिक शिपिंग सहयोग',
    desc: 'Volume-based regular and monthly shipping coordination for local shops & sellers.',
    descHi: 'स्थानीय दुकानों और विक्रेताओं के लिए वॉल्यूम आधारित नियमित एवं मासिक शिपिंग व्यवस्था।',
    icon: Building2,
  },
  {
    title: 'Weight & Tariff Verification',
    titleHi: 'वज़न एवं दर सत्यापन',
    desc: 'Accurate physical vs volumetric weight checks ensuring transparent charges.',
    descHi: 'पारदर्शी शुल्क सुनिश्चित करने हेतु सटीक भौतिक बनाम वॉल्यूमेट्रिक वजन की जाँच।',
    icon: Scale,
  },
  {
    title: 'Personalized Customer Desk',
    titleHi: 'व्यक्तिगत ग्राहक डेस्क',
    desc: 'Direct telephone and WhatsApp contact with our 4 logistics coordinators.',
    descHi: 'हमारे 4 लॉजिस्टिक्स समन्वयकों के साथ सीधा फोन और व्हाट्सऐप संवाद।',
    icon: Headphones,
  },
];

export default function ServicesPage() {
  const { lang, t } = useLang();
  const isHindi = lang === 'hi';

  return (
    <div className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-16">
      <div className="text-center space-y-3">
        <ClayBadge tone="gold">
          <Truck className="h-3.5 w-3.5 mr-1" />
          <span>{t('services.eyebrow')}</span>
        </ClayBadge>
        <h1 className="text-4xl sm:text-5xl font-black font-serif text-foreground tracking-tight">
          {t('services.title')}
        </h1>
        <p className="max-w-2xl mx-auto text-base text-muted-foreground">
          {isHindi
            ? 'व्यक्तियों, स्थानीय दुकानों और बढ़ते व्यवसायों के लिए पार्सल और कूरियर सहायता सेवाएँ।'
            : 'Reliable parcel booking and customer assistance services in Udaipur.'}
        </p>
      </div>

      {/* Category 1: Postal Services */}
      <section className="space-y-6">
        <div className="border-b border-border pb-3 text-center">
          <h2 className="text-2xl font-bold font-serif text-foreground text-center">
            {t('services.postal.title')}
          </h2>
          <p className="text-sm text-muted-foreground mt-0.5 text-center">
            {t('services.postal.sub')}
          </p>
        </div>

        <ScaleCarousel
          ariaLabel={isHindi ? 'डाक सेवाएँ' : 'Postal Services'}
          desktopGridClassName="lg:grid-cols-3"
        >
          {POSTAL_SERVICES.map((s) => {
            const Icon = s.icon;
            return (
              <ClayCard key={s.title} className="p-6 rounded-3xl space-y-3 hover:scale-[1.02] transition-transform flex flex-col items-center text-center">
                <div className="flex items-center justify-center gap-2.5">
                  <ClayIcon tone="gold">
                    <Icon className="h-5 w-5" />
                  </ClayIcon>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-primary px-2.5 py-1 rounded-full bg-secondary">
                    {s.tag}
                  </span>
                </div>
                <h3 className="font-display text-lg font-bold text-foreground text-center">
                  {isHindi ? s.titleHi : s.title}
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed text-center">
                  {isHindi ? s.descHi : s.desc}
                </p>
              </ClayCard>
            );
          })}
        </ScaleCarousel>
      </section>

      {/* Category 2: Customer Assistance */}
      <section className="space-y-6">
        <div className="border-b border-border pb-3 text-center">
          <h2 className="text-2xl font-bold font-serif text-foreground text-center">
            {t('services.customer.title')}
          </h2>
          <p className="text-sm text-muted-foreground mt-0.5 text-center">
            {t('services.customer.sub')}
          </p>
        </div>

        <ScaleCarousel
          ariaLabel={isHindi ? 'ग्राहक सेवाएँ' : 'Customer Assistance Services'}
          desktopGridClassName="lg:grid-cols-3"
        >
          {BOOKIFY_SERVICES.map((s) => {
            const Icon = s.icon;
            return (
              <ClayCard key={s.title} className="p-6 rounded-3xl space-y-3 hover:scale-[1.02] transition-transform flex flex-col items-center text-center">
                <div className="flex items-center justify-center">
                  <ClayIcon tone="maroon">
                    <Icon className="h-5 w-5" />
                  </ClayIcon>
                </div>
                <h3 className="font-display text-lg font-bold text-foreground text-center">
                  {isHindi ? s.titleHi : s.title}
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed text-center">
                  {isHindi ? s.descHi : s.desc}
                </p>
              </ClayCard>
            );
          })}
        </ScaleCarousel>
      </section>

      {/* CTAs */}
      <div className="clay-maroon rounded-[2.5rem] p-8 md:p-12 text-primary-foreground shadow-2xl flex flex-col items-center text-center gap-6">
        <div>
          <h2 className="text-3xl font-bold font-serif text-center">
            {isHindi ? 'क्या आप पार्सल भेजना चाहते हैं?' : 'Ready to Send a Parcel?'}
          </h2>
          <p className="text-white/80 text-sm mt-1 text-center">
            {isHindi
              ? 'आधिकारिक दरें देखें या तुरंत बुकिंग फॉर्म भरकर पिकअप तय करें।'
              : 'Check the verified rate chart or book a doorstep pickup in Udaipur.'}
          </p>
        </div>

        <div className="flex flex-wrap justify-center gap-3">
          <ClayButton variant="gold" size="lg" asChild>
            <Link href="/#connect" className="flex items-center justify-center">
              {t('hero.book')} <ArrowRight className="ml-1.5 h-4 w-4" />
            </Link>
          </ClayButton>
          <ClayButton variant="soft" size="lg" asChild>
            <Link href="/rate-chart" className="flex items-center justify-center">
              {t('nav.rateChart')}
            </Link>
          </ClayButton>
        </div>
      </div>
    </div>
  );
}
