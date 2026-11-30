'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BadgeCheck,
  BadgeIndianRupee,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  FileSpreadsheet,
  Globe,
  Handshake,
  Headphones,
  Home as HomeIcon,
  Layers,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  Scale,
  Send,
  ShieldCheck,
  Sparkles,
  Truck,
  Users,
} from 'lucide-react';
import {
  ClayBadge,
  ClayButton,
  ClayCard,
  ClayIcon,
  ClaySectionHeader,
  ScrollStack,
  ScrollStackItem,
  Stack,
  type StackRef,
} from '@/components/clay/clay';
import { WhatsAppDialog } from '@/components/site/whatsapp-dialog';
import { ShipmentInquiryCard } from '@/components/site/shipment-inquiry-card';
import { OurRegistrationsSection } from '@/components/site/our-registrations-section';
import { useLang } from '@/lib/i18n';
import { whatsappLink } from '@/lib/shipping';
import { cn } from '@/lib/utils';

const TEAM_MEMBERS = [
  {
    name: 'Chetan Mali',
    nameHi: 'चेतन माली',
    role: 'Operations & Booking Handler',
    roleHi: 'ऑपरेशन्स एवं बुकिंग हैंडलर',
    mobile: '9166882968',
    initials: 'CM',
  },
  {
    name: 'Praveen Mali',
    nameHi: 'प्रवीण माली',
    role: 'Customer Support & Booking Handler',
    roleHi: 'ग्राहक सहायता एवं बुकिंग हैंडलर',
    mobile: '9571612594',
    initials: 'PM',
  },
  {
    name: 'Tarun Mali',
    nameHi: 'तरुण माली',
    role: 'Parcel Booking & Dispatch Coordination',
    roleHi: 'पार्सल बुकिंग एवं प्रेषण समन्वय',
    mobile: '9079608692',
    initials: 'TM',
  },
  {
    name: 'Dheeraj Mali',
    nameHi: 'धीरज माली',
    role: 'Pickup & Parcel Handling',
    roleHi: 'पिकअप एवं पार्सल हैंडलिंग',
    mobile: '8233603092',
    initials: 'DM',
  },
];

const POSTAL_SERVICES = [
  {
    title: 'Speed Post Document',
    titleHi: 'स्पीड पोस्ट दस्तावेज़',
    desc: 'High-speed delivery for letters, forms and urgent documentation across India.',
    descHi: 'पूरे भारत में पत्रों, प्रपत्रों एवं जरूरी दस्तावेज़ों की त्वरित डिलीवरी।',
    icon: ClipboardCheck,
    tag: 'Domestic / Fast',
  },
  {
    title: 'India Post Standard Parcel',
    titleHi: 'भारतीय डाक मानक पार्सल',
    desc: 'Cost-effective postal logistics for boxes, gifts and domestic merchandise.',
    descHi: 'बॉक्स, उपहार और घरेलू व्यापारिक सामान के लिए किफ़ायती डाक लॉजिस्टिक्स।',
    icon: Package,
    tag: 'Economical',
  },
  {
    title: 'Speed Post Parcel',
    titleHi: 'स्पीड पोस्ट पार्सल',
    desc: 'Time-bound express transit for parcels with electronic tracking updates.',
    descHi: 'इलेक्ट्रॉनिक ट्रैकिंग अपडेट के साथ पार्सल की समयबद्ध एक्सप्रेस डिलीवरी।',
    icon: Truck,
    tag: 'Express / Tracked',
  },
  {
    title: 'International Speed Post (EMS)',
    titleHi: 'इंटरनेशनल स्पीड पोस्ट (EMS)',
    desc: 'Priority postal dispatch to over 100 countries worldwide with customs help.',
    descHi: 'सीमा शुल्क मार्गदर्शन के साथ विश्वभर के 100+ देशों में प्राथमिकता डाक प्रेषण।',
    icon: Globe,
    tag: 'Global / Priority',
  },
  {
    title: 'International Air Parcel',
    titleHi: 'इंटरनेशनल एयर पार्सल',
    desc: 'Reliable air freight option for international parcels and commercial samples.',
    descHi: 'अंतर्राष्ट्रीय पार्सल और व्यावसायिक नमूनों के लिए भरोसेमंद हवाई डाक।',
    icon: Send,
    tag: 'Air Cargo',
  },
  {
    title: 'International Tracked Packet',
    titleHi: 'इंटरनेशनल ट्रैक्ड पैकेट',
    desc: 'Tailored for cross-border e-commerce parcels weighing up to 2 kg.',
    descHi: '2 किलोग्राम तक के सीमा-पार ई-कॉमर्स पार्सल के लिए विशेष डाक सेवा।',
    icon: ShieldCheck,
    tag: 'E-Commerce / 2kg',
  },
];

const BOOKIFY_SERVICES = [
  {
    title: 'Courier Booking Assistance',
    titleHi: 'कूरियर बुकिंग सहायता',
    desc: 'Guided parcel booking assistance to choose the right carrier & tariff.',
    descHi: 'सही कूरियर एवं टैरिफ चुनने के लिए निर्देशित पार्सल बुकिंग सहायता।',
    icon: ClipboardCheck,
    tag: 'Booking Support',
    tagHi: 'बुकिंग सहयोग',
  },
  {
    title: 'Document Shipping',
    titleHi: 'दस्तावेज़ शिपिंग',
    desc: 'Prompt handling and secure envelope dispatch for sensitive papers.',
    descHi: 'महत्वपूर्ण कागजातों के लिए त्वरित हैंडलिंग और सुरक्षित लिफ़ाफ़ा प्रेषण।',
    icon: FileSpreadsheet,
    tag: 'Secure Dispatch',
    tagHi: 'सुरक्षित प्रेषण',
  },
  {
    title: 'Doorstep Pickup (Udaipur)',
    titleHi: 'घर से पिकअप (उदयपुर)',
    desc: 'Convenient parcel collection from your home, workshop or shop.',
    descHi: 'आपके घर, कार्यशाला या दुकान से सुविधाजनक पार्सल पिकअप की व्यवस्था।',
    icon: HomeIcon,
    tag: 'Doorstep Pickup',
    tagHi: 'घर से पिकअप',
  },
  {
    title: 'Business Shipping Support',
    titleHi: 'व्यावसायिक शिपिंग सहयोग',
    desc: 'Regular, bulk and monthly dispatch arrangements for local Udaipur sellers.',
    descHi: 'उदयपुर के स्थानीय विक्रेताओं के लिए नियमित, थोक और मासिक प्रेषण सुविधा।',
    icon: Building2,
    tag: 'B2B / Commercial',
    tagHi: 'व्यापारिक सहयोग',
  },
  {
    title: 'Weight & Tariff Guidance',
    titleHi: 'वज़न एवं टैरिफ मार्गदर्शन',
    desc: 'Accurate physical vs volumetric weight checks to avoid unexpected charges.',
    descHi: 'अनावश्यक अतिरिक्त प्रभार से बचने हेतु सटीक भौतिक व वॉल्यूमेट्रिक जाँच।',
    icon: Scale,
    tag: 'Tariff Guidance',
    tagHi: 'टैरिफ मार्गदर्शन',
  },
  {
    title: 'Personalized Customer Desk',
    titleHi: 'व्यक्तिगत ग्राहक डेस्क',
    desc: 'Direct telephone and WhatsApp contact with our 4 logistics coordinators.',
    descHi: 'हमारे 4 लॉजिस्टिक्स समन्वयकों के साथ सीधा फोन और व्हाट्सऐप संवाद।',
    icon: Headphones,
    tag: 'Dedicated Desk',
    tagHi: 'समर्पित डेस्क',
  },
];


export default function HomePage() {
  const { lang, t } = useLang();
  const isHindi = lang === 'hi';
  const [wa, setWa] = useState(false);
  const [showRegistrations, setShowRegistrations] = useState(false);

  const eyebrowText = t('hero.eyebrow');
  const [eyebrowPart1, eyebrowPart2] = eyebrowText.includes('•')
    ? eyebrowText.split('•').map((s) => s.trim())
    : [eyebrowText, ''];

  // Team Card Stack State
  const [activeTeamIdx, setActiveTeamIdx] = useState(0);
  const stackRef = useRef<StackRef>(null);

  const renderCtaButtons = (mode: 'mobile' | 'desktop') => (
    <div
      className={cn(
        mode === 'mobile'
          ? 'grid grid-cols-3 gap-1.5 sm:gap-2.5 w-full max-w-md mx-auto'
          : 'flex items-center justify-center gap-3 mx-auto'
      )}
    >
      {/* 1. Primary Booking CTA */}
      <ClayButton
        asChild
        size="sm"
        className={cn(
          'h-10 sm:h-11 font-bold shadow-md rounded-xl sm:rounded-full transition-all duration-200 hover:scale-105 active:scale-95 text-primary-foreground',
          mode === 'mobile' ? 'w-full px-1 sm:px-3 text-[11px] sm:text-xs' : 'px-5 text-sm'
        )}
      >
        <Link href="#connect" className="flex items-center justify-center gap-1 sm:gap-1.5">
          <span className="truncate">{isHindi ? 'पिकअप अनुरोध' : 'Book Pickup'}</span>
          <ArrowRight className="h-3.5 w-3.5 shrink-0 hidden xs:inline sm:inline" />
        </Link>
      </ClayButton>

      {/* 2. Secondary Rate Chart CTA */}
      <ClayButton
        variant="soft"
        size="sm"
        asChild
        className={cn(
          'h-10 sm:h-11 font-bold border border-gold/50 shadow-xs rounded-xl sm:rounded-full transition-all duration-200 hover:scale-105 active:scale-95 text-primary',
          mode === 'mobile' ? 'w-full px-1 sm:px-3 text-[11px] sm:text-xs' : 'px-5 text-sm'
        )}
      >
        <Link href="/rate-chart" className="flex items-center justify-center gap-1 sm:gap-1.5">
          <BadgeIndianRupee className="h-3.5 w-3.5 shrink-0 text-amber-800" />
          <span className="truncate">{t('cta.rates')}</span>
        </Link>
      </ClayButton>

      {/* 3. WhatsApp CTA */}
      <ClayButton
        variant="whatsapp"
        size="sm"
        onClick={() => setWa(true)}
        className={cn(
          'h-10 sm:h-11 font-bold shadow-md rounded-xl sm:rounded-full transition-all duration-200 hover:scale-105 active:scale-95',
          mode === 'mobile' ? 'w-full px-1 sm:px-3 text-[11px] sm:text-xs' : 'px-5 text-sm'
        )}
      >
        <div className="flex items-center justify-center gap-1 sm:gap-1.5">
          <MessageCircle className="h-3.5 w-3.5 shrink-0 fill-current" />
          <span className="truncate">{t('cta.whatsapp')}</span>
        </div>
      </ClayButton>
    </div>
  );

  return (
    <div className="overflow-x-clip space-y-16 sm:space-y-20 md:space-y-28 pb-16 sm:pb-20">
      {/* 1. HERO SECTION (Elevated Copy & Responsive Interactive Experience) */}
      <section className="relative mx-auto grid max-w-7xl items-center gap-8 sm:gap-10 lg:gap-12 px-4 pt-4 sm:pt-8 md:pt-12 lg:pt-16 lg:grid-cols-[1.15fr_1fr]">
        <div className="animate-rise space-y-4 sm:space-y-5 md:space-y-6 flex flex-col items-center text-center">
          {/* Official India Post Franchise Announcement Badge */}
          <div className="flex items-center justify-center">
            <ClayBadge
              tone="gold"
              className="font-bold py-1 px-2.5 sm:px-3.5 shadow-sm inline-flex items-center justify-center gap-1.5 text-[11px] sm:text-xs leading-normal max-w-full hover:scale-[1.02] transition-transform duration-200 text-center"
            >
              <ShieldCheck className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-primary shrink-0" />
              <span className="flex flex-wrap items-center justify-center gap-x-1.5 sm:gap-x-2 gap-y-0.5 text-center">
                <span className="font-extrabold text-foreground">{eyebrowPart1}</span>
                {eyebrowPart2 && (
                  <>
                    <span className="text-amber-700/60 font-black text-[10px] sm:text-xs" aria-hidden="true">•</span>
                    <span className="text-primary font-bold text-[10.5px] sm:text-xs">{eyebrowPart2}</span>
                  </>
                )}
              </span>
            </ClayBadge>
          </div>

          {/* Quick Trust Badges (Replaced the 4 step tags at the top) */}
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 pt-0.5">
            <div className="clay-sm inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-1 text-[11px] sm:text-xs font-bold text-foreground/90 bg-card/90 shadow-xs border border-border/60 hover:scale-105 active:scale-95 transition-all duration-200 cursor-default text-center">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
              <span>{isHindi ? 'घर से पिकअप' : 'Doorstep Pickup'}</span>
            </div>
            <div className="clay-sm inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-1 text-[11px] sm:text-xs font-bold text-foreground/90 bg-card/90 shadow-xs border border-border/60 hover:scale-105 active:scale-95 transition-all duration-200 cursor-default text-center">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
              <span>{isHindi ? 'डाक स्पीड पोस्ट' : 'Official Speed Post'}</span>
            </div>
            <div className="clay-sm inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-1 text-[11px] sm:text-xs font-bold text-foreground/90 bg-card/90 shadow-xs border border-border/60 hover:scale-105 active:scale-95 transition-all duration-200 cursor-default text-center">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
              <span>{isHindi ? '24/7 ऑनलाइन ट्रैकिंग' : 'Live Online Tracking'}</span>
            </div>
          </div>

          {/* Hero Heading: Responsive Typography for Laptop & Mobile */}
          <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl font-black leading-[1.18] sm:leading-[1.12] lg:leading-[1.08] font-display text-foreground tracking-tight text-center">
            <span className="block">{t('hero.title1')}</span>
            <span className="italic text-primary block mt-0.5 sm:mt-1">{t('hero.title2')}</span>
          </h1>

          {/* Hero Description */}
          <p className="max-w-xl text-sm sm:text-base lg:text-lg text-muted-foreground leading-relaxed pt-0.5 text-center mx-auto">
            {t('hero.sub')}
          </p>

          {/* Desktop CTA Buttons: Displayed horizontally on laptop/desktop in the left column */}
          <div className="hidden lg:flex items-center justify-center gap-3 pt-2 mx-auto">
            {renderCtaButtons('desktop')}
          </div>
        </div>

        {/* Hero Interactive Image & Badges with responsive positioning */}
        <div className="relative w-full max-w-md sm:max-w-lg mx-auto lg:max-w-none space-y-3 sm:space-y-4 pt-2 lg:pt-0">
          <div className="relative">
            <div className="absolute inset-0 -z-10 scale-105 rounded-full bg-hero-glow blur-2xl opacity-70" />
            
            <div className="clay overflow-hidden rounded-[2rem] sm:rounded-[3rem] p-2 sm:p-3 shadow-2xl relative transition-shadow duration-500 hover:shadow-3xl">
              <img
                src="/assets/hero-parcels.jpg"
                alt="Clay parcels with delivery scooter in Udaipur"
                width={1280}
                height={1024}
                className="h-auto w-full rounded-[1.6rem] sm:rounded-[2.4rem] object-cover transition-transform duration-700 hover:scale-[1.01]"
              />

              {/* Official India Post Franchise Partner Overlay Badge */}
              <div className="clay absolute top-3 left-3 sm:top-6 sm:left-6 flex items-center gap-2 sm:gap-2.5 rounded-xl sm:rounded-2xl bg-white/95 px-2.5 py-1.5 sm:px-3.5 sm:py-2 shadow-lg border border-amber-200">
                <img
                  src="/assets/india-post-logo.png"
                  alt="India Post"
                  className="h-5 sm:h-7 w-auto object-contain"
                />
                <div className="flex flex-col">
                  <span className="text-[8.5px] sm:text-[10px] font-black uppercase tracking-wider text-amber-900 leading-none">
                    India Post
                  </span>
                  <span className="text-[7.5px] sm:text-[9px] font-bold text-stone-600 leading-tight">
                    Franchise Partner
                  </span>
                </div>
              </div>
            </div>

            {/* Animated vehicle / pickup pill */}
            <div className="clay absolute -bottom-3 sm:-bottom-6 left-1 sm:-left-6 flex items-center gap-2.5 sm:gap-3 rounded-2xl sm:rounded-3xl p-2.5 sm:p-4 pr-3.5 sm:pr-6 animate-drive shadow-xl bg-white/95 border border-border">
              <ClayIcon tone="gold" className="animate-parcel-bounce h-8 w-8 sm:h-10 sm:w-10">
                <Truck className="h-4 w-4 sm:h-5 sm:w-5" />
              </ClayIcon>
              <div>
                <p className="text-[9.5px] sm:text-xs font-semibold uppercase tracking-wider text-muted-foreground leading-none">
                  {isHindi ? 'दैनिक पिकअप' : 'Daily Pickup'}
                </p>
                <p className="font-display text-sm sm:text-lg font-bold text-primary leading-tight mt-0.5">Udaipur Hub</p>
              </div>
            </div>

            {/* Quick Contact & Tracking Pill */}
            <div className="clay-maroon absolute right-2 sm:right-4 top-3 sm:top-8 rounded-2xl sm:rounded-3xl px-3 py-1.5 sm:px-5 sm:py-3.5 shadow-xl animate-float">
              <p className="text-[9px] sm:text-[11px] opacity-80 uppercase tracking-widest font-semibold leading-none">
                {isHindi ? 'बुकिंग डेस्क' : 'Booking Desk'}
              </p>
              <p className="font-mono text-xs sm:text-sm font-bold tracking-wider mt-0.5 sm:mt-1">+91 95716 12594</p>
            </div>
          </div>

          {/* On Mobile: 3 CTA Buttons appear directly below the Hero Image in ONE horizontal row */}
          <div className="lg:hidden w-full pt-2">
            {renderCtaButtons('mobile')}
          </div>
        </div>
      </section>

      {/* 2. BOOKIFY & INDIA POST BUSINESS RELATIONSHIP SECTION (3D Claymorphism Redesign) */}
      <section id="relationship" className="mx-auto max-w-7xl px-4 space-y-8 sm:space-y-10">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-extrabold text-[#800020] bg-gradient-to-r from-[#F7E7CD] to-[#F1D6A8] shadow-[0_4px_10px_rgba(214,168,75,0.25),inset_1px_1px_2px_rgba(255,255,255,0.9)] border border-gold/40">
            <Handshake className="h-4 w-4 text-[#800020]" />
            <span>{t('rel.eyebrow')}</span>
          </div>
          <h2 className="text-3xl md:text-5xl font-black font-serif text-[#351B1B] tracking-tight">
            {t('rel.title')}
          </h2>
          <p className="text-sm md:text-base text-[#5A3D3D] leading-relaxed pt-1">
            {t('rel.desc')}
          </p>
        </div>

        {/* 3D Claymorphic Partnership Banner Card */}
        <div
          className="rounded-[32px] sm:rounded-[40px] p-6 sm:p-8 md:p-10 flex flex-col md:flex-row items-center justify-between gap-6 md:gap-8 transition-all duration-300 border border-[#E8D9C5]"
          style={{
            background: 'linear-gradient(180deg, #FAF4EB 0%, #F5ECE0 100%)',
            boxShadow:
              '0 24px 50px -10px rgba(110, 60, 45, 0.18), 0 8px 20px -3px rgba(110, 60, 45, 0.10), -8px -8px 24px rgba(255, 255, 255, 0.95), inset 3px 3px 6px rgba(255, 255, 255, 0.95), inset -4px -5px 12px rgba(140, 80, 60, 0.08)',
          }}
        >
          {/* Left Box: Bookify Brand Pod */}
          <div
            className="flex-1 w-full flex flex-col items-center text-center space-y-2.5 p-6 rounded-[28px] transition-all duration-300 hover:-translate-y-1 border border-[#EBDCC8]/80 cursor-default"
            style={{
              background: 'linear-gradient(180deg, #FFFFFF 0%, #FFFDF9 100%)',
              boxShadow:
                '0 14px 28px -4px rgba(120, 60, 40, 0.18), 0 6px 12px -2px rgba(120, 60, 40, 0.10), 4px 6px 16px rgba(130, 65, 45, 0.12), -6px -6px 16px rgba(255, 255, 255, 1), inset 3px 3px 6px rgba(255, 255, 255, 1), inset -3px -4px 8px rgba(130, 65, 45, 0.08)',
            }}
          >
            <div className="h-14 sm:h-16 flex items-center justify-center">
              <img
                src="/assets/bookify-logo.png"
                alt="Bookify"
                className="h-10 sm:h-12 w-auto object-contain drop-shadow-xs"
              />
            </div>
            <div>
              <p className="font-display text-base sm:text-lg font-bold text-[#351B1B]">
                Bookify Logistics Services
              </p>
              <span className="text-xs font-semibold text-[#785A5A] block mt-0.5">
                Doorstep Parcel & Postal Facilitation • Udaipur
              </span>
            </div>
          </div>

          {/* Center Box: Central Dispatch Medallion with Image 2 (Ashoka Lion Capital) */}
          <div
            className="shrink-0 w-full sm:w-60 md:w-64 flex flex-col items-center justify-center text-center p-6 rounded-[28px] transition-all duration-300 hover:-translate-y-1.5 border border-[#E4D1B8] cursor-default"
            style={{
              background: 'linear-gradient(180deg, #FFFDF9 0%, #FAF1E3 50%, #F2E3CD 100%)',
              boxShadow:
                '0 18px 36px -4px rgba(150, 75, 40, 0.24), 0 8px 16px -2px rgba(150, 75, 40, 0.14), 4px 6px 18px rgba(150, 75, 40, 0.16), -6px -6px 18px rgba(255, 255, 255, 1), inset 3px 3px 6px rgba(255, 255, 255, 1), inset -4px -5px 10px rgba(179, 135, 47, 0.26)',
            }}
          >
            {/* Image 2: Golden 3D Ashoka Lion Capital Emblem */}
            <div className="h-20 sm:h-24 w-auto flex items-center justify-center mb-2.5">
              <img
                src="/assets/ashok-stambh-emblem.png"
                alt="Ashoka Lion Capital"
                className="h-full w-auto object-contain drop-shadow-[0_8px_16px_rgba(180,120,30,0.35)] transition-transform hover:scale-105 duration-300"
              />
            </div>
            <p className="text-xs sm:text-[13px] font-black uppercase tracking-wider text-[#351B1B]">
              SEAMLESS DISPATCH NETWORK
            </p>
            <p className="text-[11px] sm:text-xs font-semibold text-[#785A5A] mt-1 leading-tight">
              Fast & Reliable Postal Dispatch
            </p>
          </div>

          {/* Right Box: India Post Brand Pod */}
          <div
            className="flex-1 w-full flex flex-col items-center text-center space-y-2.5 p-6 rounded-[28px] transition-all duration-300 hover:-translate-y-1 border border-[#EBDCC8]/80 cursor-default"
            style={{
              background: 'linear-gradient(180deg, #FFFFFF 0%, #FFFDF9 100%)',
              boxShadow:
                '0 14px 28px -4px rgba(120, 60, 40, 0.18), 0 6px 12px -2px rgba(120, 60, 40, 0.10), 4px 6px 16px rgba(130, 65, 45, 0.12), -6px -6px 16px rgba(255, 255, 255, 1), inset 3px 3px 6px rgba(255, 255, 255, 1), inset -3px -4px 8px rgba(130, 65, 45, 0.08)',
            }}
          >
            <div className="h-14 sm:h-16 flex items-center justify-center">
              <img
                src="/assets/india-post-logo.png"
                alt="India Post"
                className="h-10 sm:h-12 w-auto object-contain drop-shadow-xs"
              />
            </div>
            <div>
              <p className="font-display text-base sm:text-lg font-bold text-[#351B1B]">
                By India Post (भारतीय डाक द्वारा प्रेषित)
              </p>
              <span className="text-xs font-semibold text-[#785A5A] block mt-0.5">
                
              </span>
            </div>
          </div>
        </div>

        {/* 4 Franchise Advantage Pillars (Glorified 3D Claymorphic Cards) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6 pt-4 items-stretch">
          {[
            { icon: Truck, titleKey: 'rel.feat1.title', descKey: 'rel.feat1.desc' },
            { icon: HomeIcon, titleKey: 'rel.feat2.title', descKey: 'rel.feat2.desc' },
            { icon: BadgeCheck, titleKey: 'rel.feat3.title', descKey: 'rel.feat3.desc' },
            { icon: BadgeIndianRupee, titleKey: 'rel.feat4.title', descKey: 'rel.feat4.desc' },
          ].map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={idx}
                className="p-3.5 sm:p-6 rounded-2xl sm:rounded-[24px] flex flex-col items-center text-center justify-between h-full transition-all duration-300 hover:-translate-y-1.5 border border-[#EBDCC8]/80 cursor-default group"
                style={{
                  background: 'linear-gradient(180deg, #FFFFFF 0%, #FAF3EB 100%)',
                  boxShadow:
                    '0 12px 24px -4px rgba(120, 60, 40, 0.14), 0 4px 10px -2px rgba(120, 60, 40, 0.08), -6px -6px 16px rgba(255, 255, 255, 1), inset 2px 2px 4px rgba(255, 255, 255, 1), inset -2px -3px 6px rgba(140, 80, 60, 0.05)',
                }}
              >
                <div className="space-y-2 sm:space-y-3 flex flex-col items-center text-center">
                  <div
                    className="h-9 w-9 sm:h-11 sm:w-11 rounded-xl sm:rounded-2xl flex items-center justify-center shrink-0 border border-[#E8D9C5] transition-transform duration-300 group-hover:scale-105 mx-auto"
                    style={{
                      background: 'linear-gradient(135deg, #FFF5E6 0%, #F3E5D0 100%)',
                      boxShadow:
                        '0 4px 10px rgba(120, 60, 40, 0.12), -2px -2px 6px rgba(255, 255, 255, 0.9), inset 1px 1px 2px rgba(255, 255, 255, 0.95), inset -1px -2px 4px rgba(140, 80, 60, 0.10)',
                    }}
                  >
                    <Icon className="h-4 w-4 sm:h-5 sm:w-5 text-[#800020]" />
                  </div>
                  <h3 className="font-display font-bold text-[14px] sm:text-base text-[#351B1B] leading-snug text-center">
                    {t(item.titleKey as any)}
                  </h3>
                </div>
                <p className="text-[11px] sm:text-xs text-[#785A5A] leading-normal sm:leading-relaxed mt-2 sm:mt-3 text-center">
                  {t(item.descKey as any)}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. SERVICES OVERVIEW */}
      <section id="services" className="mx-auto max-w-7xl px-4 space-y-6 sm:space-y-10 lg:space-y-16">
        <ClaySectionHeader eyebrow={t('services.eyebrow')} title={t('services.title')} />

        {/* 4.A Eligible Postal Services */}
        <div className="space-y-2.5 sm:space-y-4">
          <div className="border-b border-border/70 pb-2 text-center">
            <h3 className="text-xl sm:text-2xl font-bold font-serif text-foreground text-center">
              {t('services.postal.title')}
            </h3>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 text-center">
              {t('services.postal.sub')}
            </p>
          </div>

          {/* Mobile View: ScrollStack from React Bits (keval mobile view ke liye) */}
          <div className="block lg:hidden">
            <div className="relative w-full max-w-md mx-auto">
              <div
                className="w-full h-[360px] sm:h-[400px] overflow-hidden rounded-b-xl"
                style={{
                  maskImage: 'linear-gradient(to bottom, black 86%, transparent 100%)',
                  WebkitMaskImage: 'linear-gradient(to bottom, black 86%, transparent 100%)',
                }}
              >
                <ScrollStack
                  itemDistance={42}
                  itemStackDistance={14}
                  stackPosition={14}
                  itemScale={0.035}
                  baseScale={0.88}
                  dimAmount={0.14}
                  tiltAmount={2.5}
                  rotationAmount={1}
                  holdDistance={120}
                  smoothScroll={true}
                  snap={true}
                  className="h-full"
                >
                  {POSTAL_SERVICES.map((item) => {
                    const Icon = item.icon;
                    return (
                      <ScrollStackItem key={item.title}>
                        <div className="flex items-center justify-between">
                          <ClayIcon tone="gold" className="h-9 w-9 [&_svg]:size-4 rounded-xl">
                            <Icon className="h-4 w-4" />
                          </ClayIcon>
                          <span className="text-[9.5px] font-bold uppercase tracking-widest text-primary px-2.5 py-0.5 rounded-full bg-secondary">
                            {item.tag}
                          </span>
                        </div>
                        <div className="my-auto py-1">
                          <h4 className="font-display text-base sm:text-lg font-bold text-foreground">
                            {isHindi ? item.titleHi : item.title}
                          </h4>
                          <p className="text-[11.5px] sm:text-xs text-muted-foreground leading-snug mt-1">
                            {isHindi ? item.descHi : item.desc}
                          </p>
                        </div>
                        <div className="flex items-center justify-between pt-1.5 border-t border-border/40 text-[10.5px] font-semibold text-primary">
                          <span>{isHindi ? 'भारतीय डाक सुविधा' : 'Official Postal Channel'}</span>
                          <span className="text-xs">✦</span>
                        </div>
                      </ScrollStackItem>
                    );
                  })}
                </ScrollStack>
              </div>

              {/* Bottom Subtle Fade & Blur: dissolves bottom straight line into #FAF3E6 without spreading blur upwards */}
              <div
                className="pointer-events-none absolute -bottom-3.5 left-0 right-0 h-12 bg-gradient-to-b from-transparent via-[#FAF3E6]/70 to-[#FAF3E6]"
                style={{
                  backdropFilter: 'blur(2px)',
                  WebkitBackdropFilter: 'blur(2px)',
                  maskImage: 'linear-gradient(to bottom, transparent 0%, black 30%, black 75%, transparent 100%)',
                  WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 30%, black 75%, transparent 100%)',
                }}
                aria-hidden="true"
              />
            </div>
          </div>

          {/* Laptop & Desktop View: Previous 3-Column Clay Grid (Laptop / Desktop ke liye same previous view) */}
          <div className="hidden lg:grid lg:grid-cols-3 gap-6">
            {POSTAL_SERVICES.map((item) => {
              const Icon = item.icon;
              return (
                <ClayCard key={item.title} className="p-6 rounded-3xl space-y-3 hover:scale-[1.02] transition-transform">
                  <div className="flex items-center justify-between">
                    <ClayIcon tone="gold">
                      <Icon className="h-5 w-5" />
                    </ClayIcon>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-primary px-2.5 py-1 rounded-full bg-secondary">
                      {item.tag}
                    </span>
                  </div>
                  <h4 className="font-display text-lg font-bold text-foreground">
                    {isHindi ? item.titleHi : item.title}
                  </h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {isHindi ? item.descHi : item.desc}
                  </p>
                </ClayCard>
              );
            })}
          </div>
        </div>

        {/* 4.B Bookify Customer Services */}
        <div className="space-y-2.5 sm:space-y-4 pt-1 sm:pt-2">
          <div className="border-b border-border/70 pb-2 text-center">
            <h3 className="text-xl sm:text-2xl font-bold font-serif text-foreground text-center">
              {t('services.customer.title')}
            </h3>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 text-center">
              {t('services.customer.sub')}
            </p>
          </div>

          {/* Mobile View: ScrollStack from React Bits (keval mobile view ke liye) */}
          <div className="block lg:hidden">
            <div className="relative w-full max-w-md mx-auto">
              <div
                className="w-full h-[360px] sm:h-[400px] overflow-hidden rounded-b-xl"
                style={{
                  maskImage: 'linear-gradient(to bottom, black 86%, transparent 100%)',
                  WebkitMaskImage: 'linear-gradient(to bottom, black 86%, transparent 100%)',
                }}
              >
                <ScrollStack
                  itemDistance={42}
                  itemStackDistance={14}
                  stackPosition={14}
                  itemScale={0.035}
                  baseScale={0.88}
                  dimAmount={0.14}
                  tiltAmount={2.5}
                  rotationAmount={1}
                  holdDistance={120}
                  smoothScroll={true}
                  snap={true}
                  className="h-full"
                >
                  {BOOKIFY_SERVICES.map((item) => {
                    const Icon = item.icon;
                    return (
                      <ScrollStackItem key={item.title}>
                        <div className="flex items-center justify-between">
                          <ClayIcon tone="maroon" className="h-9 w-9 [&_svg]:size-4 rounded-xl">
                            <Icon className="h-4 w-4" />
                          </ClayIcon>
                          <span className="text-[9.5px] font-bold uppercase tracking-widest text-[#800020] px-2.5 py-0.5 rounded-full bg-[#FFF5E6] border border-[#E6D2B8]/70">
                            {isHindi ? item.tagHi : item.tag}
                          </span>
                        </div>
                        <div className="my-auto py-1">
                          <h4 className="font-display text-base sm:text-lg font-bold text-foreground">
                            {isHindi ? item.titleHi : item.title}
                          </h4>
                          <p className="text-[11.5px] sm:text-xs text-muted-foreground leading-snug mt-1">
                            {isHindi ? item.descHi : item.desc}
                          </p>
                        </div>
                        <div className="flex items-center justify-between pt-1.5 border-t border-border/40 text-[10.5px] font-semibold text-[#800020]">
                          <span>{isHindi ? 'बुकिफ़ाई समर्पित सेवा' : 'Bookify Customer Support'}</span>
                          <span className="text-xs">✦</span>
                        </div>
                      </ScrollStackItem>
                    );
                  })}
                </ScrollStack>
              </div>

              {/* Bottom Subtle Fade & Blur: dissolves bottom straight line into #FAF3E6 without spreading blur upwards */}
              <div
                className="pointer-events-none absolute -bottom-3.5 left-0 right-0 h-12 bg-gradient-to-b from-transparent via-[#FAF3E6]/70 to-[#FAF3E6]"
                style={{
                  backdropFilter: 'blur(2px)',
                  WebkitBackdropFilter: 'blur(2px)',
                  maskImage: 'linear-gradient(to bottom, transparent 0%, black 30%, black 75%, transparent 100%)',
                  WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 30%, black 75%, transparent 100%)',
                }}
                aria-hidden="true"
              />
            </div>
          </div>

          {/* Laptop & Desktop View: Previous 3-Column Clay Grid (Laptop / Desktop ke liye same previous view) */}
          <div className="hidden lg:grid lg:grid-cols-3 gap-6">
            {BOOKIFY_SERVICES.map((item) => {
              const Icon = item.icon;
              return (
                <ClayCard key={item.title} className="p-6 rounded-3xl space-y-3 hover:scale-[1.02] transition-transform flex flex-col items-center text-center">
                  <div className="flex items-center justify-center">
                    <ClayIcon tone="maroon">
                      <Icon className="h-5 w-5" />
                    </ClayIcon>
                  </div>
                  <h4 className="font-display text-lg font-bold text-foreground text-center">
                    {isHindi ? item.titleHi : item.title}
                  </h4>
                  <p className="text-xs text-muted-foreground leading-relaxed text-center">
                    {isHindi ? item.descHi : item.desc}
                  </p>
                </ClayCard>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. BOOKIFY TEAM SECTION (Section 6) */}
      <section id="team" className="mx-auto max-w-7xl px-4 space-y-8">
        <ClaySectionHeader eyebrow={t('team.eyebrow')} title={t('team.title')} />
        <p className="text-center text-muted-foreground max-w-2xl mx-auto -mt-4 text-sm">
          {t('team.sub')}
        </p>

        {/* Mobile View: Interactive 3D Stack Component (Only on mobile / tablet) */}
        <div className="block lg:hidden flex-col items-center justify-center pt-1">
          {/* Card Stack Container with cohesive tight spacing */}
          <div className="w-[285px] xs:w-[305px] sm:w-[325px] h-[310px] sm:h-[320px] relative mx-auto select-none">
            <Stack
              ref={stackRef}
              cards={TEAM_MEMBERS.map((member) => (
                <div
                  key={member.mobile}
                  className="h-full w-full px-4 py-5 rounded-3xl text-center flex flex-col items-center justify-center border border-[#DEC6A8] bg-[#FFFBF2] select-none"
                  style={{
                    boxShadow:
                      'inset 1px 1px 3px rgba(255, 255, 255, 0.95), inset -1px -2px 5px rgba(140, 80, 60, 0.05)',
                  }}
                >
                  {/* Larger Professional Avatar */}
                  <div className="w-20 h-20 rounded-full bg-secondary border-2 border-gold flex items-center justify-center mx-auto text-2xl font-black text-primary shadow-clay-card shrink-0">
                    {member.initials}
                  </div>

                  {/* Cohesive Team Details (Tight natural spacing, no large gaps) */}
                  <div className="mt-2.5 space-y-0.5 text-center">
                    <h3 className="font-display text-lg font-bold text-foreground leading-snug text-center">
                      {isHindi ? member.nameHi : member.name}
                    </h3>
                    <p className="text-xs font-semibold text-muted-foreground leading-snug text-center">
                      {isHindi ? member.roleHi : member.role}
                    </p>
                    <p className="font-mono text-sm font-bold text-primary pt-0.5 text-center">
                      +91 {member.mobile.slice(0, 5)} {member.mobile.slice(5)}
                    </p>
                  </div>

                  {/* Action Buttons right below phone with snug spacing */}
                  <div className="mt-3.5 flex gap-2 w-full max-w-[240px]">
                    <a
                      href={`tel:+91${member.mobile}`}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary text-primary-foreground py-2 text-xs font-bold shadow-sm hover:brightness-110 active:scale-95 transition-all"
                      aria-label={`Call ${member.name}`}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Phone className="h-3.5 w-3.5" />
                      <span>{isHindi ? 'कॉल' : 'Call'}</span>
                    </a>
                    <a
                      href={whatsappLink(member.mobile, `Hello ${member.name}, I need assistance with Bookify parcel booking.`)}
                      target="_blank"
                      rel="noreferrer"
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#25D366] text-white py-2 text-xs font-bold shadow-sm hover:brightness-110 active:scale-95 transition-all"
                      aria-label={`WhatsApp ${member.name}`}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <MessageCircle className="h-3.5 w-3.5 fill-current" />
                      <span>{isHindi ? 'व्हाट्सऐप' : 'WhatsApp'}</span>
                    </a>
                  </div>
                </div>
              ))}
              layout="fan"
              visible={4}
              spread={0.5}
              depth={0.35}
              tilt={16}
              radius={24}
              speed={0.9}
              threshold={75}
              shadow={true}
              onChange={(index) => setActiveTeamIdx(index)}
            />
          </div>

          {/* Navigation Controls: Prev, Dots, Next */}
          <div className="flex items-center justify-center gap-4 mt-5">
            <button
              type="button"
              onClick={() => stackRef.current?.prev()}
              className="h-10 w-10 rounded-full bg-[#FFFBF2] border border-[#E6D2B8] shadow-clay flex items-center justify-center text-primary hover:text-primary-deep hover:bg-white active:scale-95 transition-all cursor-pointer"
              aria-label={isHindi ? 'पिछला सदस्य' : 'Previous team member'}
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2">
              {TEAM_MEMBERS.map((m, idx) => (
                <button
                  key={m.mobile}
                  type="button"
                  onClick={() => stackRef.current?.goTo(idx)}
                  aria-label={`Go to ${m.name}`}
                  className={cn(
                    'transition-all duration-300 rounded-full cursor-pointer',
                    activeTeamIdx === idx
                      ? 'w-6 h-2 bg-primary'
                      : 'w-2 h-2 bg-primary/25 hover:bg-primary/50'
                  )}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() => stackRef.current?.next()}
              className="h-10 w-10 rounded-full bg-[#FFFBF2] border border-[#E6D2B8] shadow-clay flex items-center justify-center text-primary hover:text-primary-deep hover:bg-white active:scale-95 transition-all cursor-pointer"
              aria-label={isHindi ? 'अगला सदस्य' : 'Next team member'}
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Desktop View: Original 4-Column Grid (Laptop/Desktop View Unchanged) */}
        <div className="hidden lg:grid lg:grid-cols-4 gap-6">
          {TEAM_MEMBERS.map((member) => (
            <ClayCard key={member.mobile} className="p-6 rounded-3xl text-center space-y-4 shadow-lg hover:shadow-xl transition-all">
              {/* Professional Placeholder Avatar */}
              <div className="w-20 h-20 rounded-full bg-secondary border-2 border-gold flex items-center justify-center mx-auto text-2xl font-black text-primary shadow-clay-card">
                {member.initials}
              </div>

              <div>
                <h3 className="font-display text-xl font-bold text-foreground text-center">
                  {isHindi ? member.nameHi : member.name}
                </h3>
                <p className="text-xs font-semibold text-muted-foreground mt-1 min-h-[32px] text-center">
                  {isHindi ? member.roleHi : member.role}
                </p>
                <p className="font-mono text-sm font-bold text-primary mt-2 text-center">
                  +91 {member.mobile.slice(0, 5)} {member.mobile.slice(5)}
                </p>
              </div>

              <div className="pt-2 flex gap-2">
                <a
                  href={`tel:+91${member.mobile}`}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary text-primary-foreground py-2 text-xs font-bold shadow-sm hover:brightness-110 active:scale-95 transition-all"
                  aria-label={`Call ${member.name}`}
                >
                  <Phone className="h-3.5 w-3.5" />
                  <span>{isHindi ? 'कॉल' : 'Call'}</span>
                </a>
                <a
                  href={whatsappLink(member.mobile, `Hello ${member.name}, I need assistance with Bookify parcel booking.`)}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#25D366] text-white py-2 text-xs font-bold shadow-sm hover:brightness-110 active:scale-95 transition-all"
                  aria-label={`WhatsApp ${member.name}`}
                >
                  <MessageCircle className="h-3.5 w-3.5 fill-current" />
                  <span>{isHindi ? 'व्हाट्सऐप' : 'WhatsApp'}</span>
                </a>
              </div>
            </ClayCard>
          ))}
        </div>
      </section>

      {/* 6. CONTACT US / CONNECT SECTION */}
      <section id="connect" className="mx-auto max-w-7xl px-4 space-y-8">
        {/* Section Header */}
        <div className="max-w-2xl mx-auto text-center space-y-3">
          <div className="inline-flex items-center justify-center gap-2 rounded-full border border-gold/60 bg-gold-soft/60 px-5 py-1.5 text-xs font-bold uppercase tracking-[0.18em] text-primary shadow-xs">
            <span className="h-2 w-2 rounded-full bg-gold animate-pulse" />
            <span>{t('connect.title')}</span>
          </div>
          <h2 className="text-3xl font-serif font-bold leading-tight text-foreground md:text-5xl text-center">
            {t('connect.sub')}
          </h2>
        </div>

        {/* Responsive Grid:
            - Laptop / Tablet View (md and up): 2-Column Grid with Inquiry Form on the LEFT and Hub Desk Contact Card on the RIGHT.
            - Mobile View (< md): Contact Card with full Inquiry trigger & direct call/WhatsApp options.
        */}
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-[1.15fr_1fr] items-stretch max-w-6xl mx-auto w-full">
          {/* LEFT SIDE: Shipment Inquiry Form (Open & Active on Laptop & Tablet) */}
          <div className="w-full hidden md:block">
            <ShipmentInquiryCard />
          </div>

          {/* RIGHT SIDE: White Clay Contact Card */}
          <div
            className="w-full rounded-[2.5rem] p-6 sm:p-8 md:p-10 space-y-6 shadow-xl flex flex-col justify-between text-center transition-all duration-300 border border-[#EBDCC8]/90"
            style={{
              background: 'linear-gradient(180deg, #FFFFFF 0%, #FFFDF9 100%)',
              boxShadow:
                '0 20px 45px -10px rgba(110, 60, 45, 0.12), 0 8px 18px -3px rgba(110, 60, 45, 0.06), -6px -6px 18px rgba(255, 255, 255, 1), inset 2px 2px 4px rgba(255, 255, 255, 1), inset -2px -3px 6px rgba(140, 80, 60, 0.04)',
            }}
          >
            <div className="text-center">
              <h3 className="text-2xl sm:text-3xl font-bold font-serif text-[#351B1B] text-center">
                {t('connect.title')}
              </h3>
              <p className="text-sm text-[#785A5A] mt-2 text-center">
                {t('connect.sub')}
              </p>
            </div>

            <div className="space-y-4 text-xs font-semibold w-full text-center my-auto">
              {/* Udaipur Hub Desk */}
              <div
                className="p-4 rounded-2xl space-y-1.5 text-center border border-[#E8D9C5] transition-all duration-300"
                style={{
                  background: 'linear-gradient(135deg, #FFF8EF 0%, #FAF0E1 100%)',
                  boxShadow:
                    '0 4px 12px rgba(110, 60, 45, 0.05), inset 1px 1px 2px rgba(255, 255, 255, 0.95), inset -1px -2px 4px rgba(140, 80, 60, 0.04)',
                }}
              >
                <p className="text-[#800020] uppercase tracking-wider font-extrabold text-xs text-center">
                  Udaipur Hub Desk
                </p>
                <p className="font-mono text-base font-bold text-[#351B1B] text-center">
                  +91 95716 12594
                </p>
                <p className="font-mono text-base font-bold text-[#351B1B] text-center">
                  +91 91668 82968
                </p>
                <p className="text-[#785A5A] text-xs text-center font-medium">
                  contact@bookify.in
                </p>
              </div>

              {/* Hours of Operation */}
              <div
                className="p-4 rounded-2xl space-y-1.5 text-center border border-[#E8D9C5] transition-all duration-300"
                style={{
                  background: 'linear-gradient(135deg, #FFF8EF 0%, #FAF0E1 100%)',
                  boxShadow:
                    '0 4px 12px rgba(110, 60, 45, 0.05), inset 1px 1px 2px rgba(255, 255, 255, 0.95), inset -1px -2px 4px rgba(140, 80, 60, 0.04)',
                }}
              >
                <p className="text-[#800020] uppercase tracking-wider font-extrabold text-xs text-center">
                  Hours of Operation
                </p>
                <p className="text-sm font-semibold text-[#351B1B] text-center">
                  Mon–Sat: 9:00 AM – 8:00 PM IST
                </p>
                <p className="text-xs text-[#785A5A] text-center font-medium">
                  Doorstep pickups arranged daily in Udaipur
                </p>
              </div>
            </div>

            {/* Action Buttons:
                - Mobile: "Send Shipment Enquiry" triggers the inquiry form + Call/WhatsApp links.
                - Tablet/Laptop: Direct Call & WhatsApp buttons (form is already open on the left).
            */}
            <div className="space-y-3 pt-2 w-full">
              {/* Mobile Only: Trigger Modal Button */}
              <div className="block md:hidden">
                <ClayButton
                  variant="primary"
                  size="lg"
                  className="w-full justify-center rounded-full font-bold shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer py-3.5 text-sm sm:text-base"
                  onClick={() => setWa(true)}
                >
                  <Send className="mr-2 h-4 w-4" />
                  <span>{isHindi ? 'पार्सल इन्क्वायरी भेजें' : 'Send Shipment Enquiry'}</span>
                </ClayButton>
              </div>

              {/* View Our Registrations Trigger Button — Centered, directly above Call & WhatsApp buttons */}
              <div className="flex justify-center w-full pt-1 pb-1">
                <button
                  type="button"
                  onClick={() => {
                    const nextState = !showRegistrations;
                    setShowRegistrations(nextState);
                    if (nextState) {
                      setTimeout(() => {
                        document.getElementById('our-registrations')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }, 100);
                    }
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-full py-2.5 px-5 text-xs font-bold uppercase tracking-wider text-[#800020] bg-gradient-to-r from-[#FFF5E6] via-[#FAF0E1] to-[#FFF5E6] border border-[#D6A84B]/70 shadow-sm hover:border-[#800020] hover:shadow-md active:scale-95 transition-all duration-200 cursor-pointer mx-auto text-center"
                  aria-expanded={showRegistrations}
                  aria-controls="our-registrations"
                >
                  <ShieldCheck className="h-4 w-4 text-[#D6A84B] shrink-0" />
                  <span>
                    {showRegistrations
                      ? (isHindi ? 'पंजीकरण विवरण छुपाएं' : 'Hide Business Registrations')
                      : (isHindi ? 'हमारे व्यावसायिक पंजीकरण देखें' : 'View Our Registrations')}
                  </span>
                  <ChevronDown
                    className={cn(
                      'h-3.5 w-3.5 text-[#800020] transition-transform duration-300',
                      showRegistrations && 'rotate-180'
                    )}
                  />
                </button>
              </div>

              {/* Direct Call & WhatsApp Action Buttons */}
              <div className="grid grid-cols-2 gap-3 w-full">
                <a
                  href="tel:+919571612594"
                  className="flex items-center justify-center gap-1.5 rounded-2xl bg-primary text-primary-foreground py-3 px-3 text-xs font-bold shadow-sm hover:brightness-110 active:scale-95 transition-all text-center"
                  aria-label="Call Udaipur Hub Desk"
                >
                  <Phone className="h-4 w-4" />
                  <span>{isHindi ? 'कॉल करें' : 'Call Desk'}</span>
                </a>
                <a
                  href={whatsappLink('9571612594', 'Hello Bookify, I want to inquire about parcel booking in Udaipur.')}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-center gap-1.5 rounded-2xl bg-[#25D366] text-white py-3 px-3 text-xs font-bold shadow-sm hover:brightness-110 active:scale-95 transition-all text-center"
                  aria-label="Direct WhatsApp to Udaipur Hub Desk"
                >
                  <MessageCircle className="h-4 w-4 fill-current" />
                  <span>{isHindi ? 'व्हाट्सऐप' : 'WhatsApp'}</span>
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* OUR REGISTRATIONS SECTION — Visible on Landing Page when triggered */}
        {showRegistrations && (
          <div className="pt-6 animate-fadeIn">
            <OurRegistrationsSection />
          </div>
        )}
      </section>

      {/* 7. ABOUT BOOKIFY SECTION — Visually hidden via sr-only / off-screen clipping for Local SEO & screen readers without UI footprint */}
      <section
        id="about"
        className="sr-only"
        style={{
          position: 'absolute',
          width: '1px',
          height: '1px',
          padding: '0',
          margin: '-1px',
          overflow: 'hidden',
          clip: 'rect(0, 0, 0, 0)',
          whiteSpace: 'nowrap',
          border: '0',
        }}
        aria-label="About Bookify — Your Local Shipping & Courier Desk in Udaipur, Rajasthan"
      >
        <h2>About Bookify — Your Local Shipping & Courier Desk in Udaipur, Rajasthan</h2>
        <div>
          {/* Who We Are */}
          <article>
            <h3>Who We Are</h3>
            <p>
              Bookify is a parcel booking and courier assistance business based in Udaipur, Rajasthan. Our goal is to make parcel and document shipping easier and more convenient for individuals, local shops and growing businesses. We bring booking assistance and shipping information together in one accessible place.
            </p>
          </article>

          {/* What We Do */}
          <article>
            <h3>What We Do</h3>
            <p>
              From document delivery and domestic parcel booking to business shipping enquiries and pickup coordination, Bookify helps customers understand their available shipping options and complete their booking requirements. We also assist local businesses and regular shippers with their shipping needs.
            </p>
          </article>

          {/* Our Commitment */}
          <article>
            <h3>Our Commitment</h3>
            <p>
              At Bookify, we believe that good service begins with clear communication and dependable customer support. Our team works to make the shipping process simpler through helpful guidance, transparent rate information and convenient communication. We aim to build lasting relationships with individuals, merchants and businesses.
            </p>
          </article>
        </div>
      </section>

      {/* WhatsApp Dialog Helper */}
      <WhatsAppDialog open={wa} onOpenChange={setWa} />
    </div>
  );
}
