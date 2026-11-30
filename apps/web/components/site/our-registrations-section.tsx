'use client';

import React from 'react';
import { Award, Building2, FileText, Landmark, ShieldCheck } from 'lucide-react';
import { useLang } from '@/lib/i18n';

export function OurRegistrationsSection() {
  const { lang } = useLang();
  const isHindi = lang === 'hi';

  return (
    <section
      id="our-registrations"
      aria-label={isHindi ? 'हमारे व्यावसायिक पंजीकरण' : 'Our Business Registrations'}
      className="mx-auto max-w-7xl px-4 scroll-mt-24 transition-all duration-300"
    >
      <div className="clay-maroon mx-auto rounded-[2.5rem] p-6 sm:p-10 md:p-12 shadow-2xl border border-white/15">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <div className="inline-flex items-center justify-center gap-2 rounded-full bg-white/10 px-4 py-1.5 border border-white/20 text-xs font-bold text-gold uppercase tracking-[0.2em] mx-auto">
            <ShieldCheck className="h-4 w-4 text-gold shrink-0" />
            <span>{isHindi ? 'सत्यापित व्यावसायिक प्रोफ़ाइल' : 'Verified Business Profile'}</span>
          </div>
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-black font-serif text-white tracking-tight">
            {isHindi ? 'हमारे व्यावसायिक पंजीकरण' : 'OUR REGISTRATIONS'}
          </h2>
          <p className="text-sm sm:text-base text-white/85 leading-relaxed">
            {isHindi
              ? 'Bookify उदयपुर, राजस्थान स्थित एक स्वतंत्र पार्सल बुकिंग एवं लॉजिस्टिक्स सेवा प्लेटफ़ॉर्म है, जो व्यक्तियों, व्यवसायों और ई-कॉमर्स ग्राहकों के लिए पार्सल बुकिंग, कूरियर एवं डाक सेवा सहायता प्रदान करता है।'
              : 'Bookify is an independent parcel booking and logistics service platform based in Udaipur, Rajasthan, providing parcel booking, courier and postal service assistance for individuals, businesses and e-commerce customers.'}
          </p>
        </div>

        {/* Business Identity Data Points */}
        <div className="mt-8 rounded-2xl bg-black/25 p-4 sm:p-6 border border-white/10">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4 text-center">
            {/* Enterprise Name */}
            <div className="bg-white/[0.05] rounded-xl p-3 border border-white/10">
              <p className="text-[10px] font-semibold text-gold uppercase tracking-wider">
                {isHindi ? 'उद्यम का नाम' : 'Enterprise Name'}
              </p>
              <p className="font-bold text-white text-xs sm:text-sm mt-0.5">BOOKIFY</p>
            </div>

            {/* Business Unit */}
            <div className="bg-white/[0.05] rounded-xl p-3 border border-white/10">
              <p className="text-[10px] font-semibold text-gold uppercase tracking-wider">
                {isHindi ? 'व्यवसाय इकाई' : 'Business Unit'}
              </p>
              <p className="font-bold text-white text-xs sm:text-sm mt-0.5">Booking Spot</p>
            </div>

            {/* Organisation Type */}
            <div className="bg-white/[0.05] rounded-xl p-3 border border-white/10">
              <p className="text-[10px] font-semibold text-gold uppercase tracking-wider">
                {isHindi ? 'संगठन का प्रकार' : 'Organisation Type'}
              </p>
              <p className="font-bold text-white text-xs sm:text-sm mt-0.5">
                {isHindi ? 'एकल स्वामित्व' : 'Proprietorship'}
              </p>
            </div>

            {/* Proprietor */}
            <div className="bg-white/[0.05] rounded-xl p-3 border border-white/10">
              <p className="text-[10px] font-semibold text-gold uppercase tracking-wider">
                {isHindi ? 'प्रोपराइटर' : 'Proprietor'}
              </p>
              <p className="font-bold text-white text-xs sm:text-sm mt-0.5">
                {isHindi ? 'चेतन माली' : 'Chetan Mali'}
              </p>
            </div>

            {/* Enterprise Category */}
            <div className="bg-white/[0.05] rounded-xl p-3 border border-white/10">
              <p className="text-[10px] font-semibold text-gold uppercase tracking-wider">
                {isHindi ? 'उद्यम श्रेणी' : 'Enterprise Category'}
              </p>
              <p className="font-bold text-white text-xs sm:text-sm mt-0.5">
                {isHindi ? 'सूक्ष्म (Micro)' : 'Micro'}
              </p>
            </div>

            {/* Business Location */}
            <div className="bg-white/[0.05] rounded-xl p-3 border border-white/10">
              <p className="text-[10px] font-semibold text-gold uppercase tracking-wider">
                {isHindi ? 'व्यावसायिक स्थान' : 'Business Location'}
              </p>
              <p className="font-bold text-white text-xs sm:text-sm mt-0.5">
                {isHindi ? 'उदयपुर, राजस्थान' : 'Udaipur, Rajasthan'}
              </p>
            </div>
          </div>
        </div>

        {/* Business Registration Details Grid */}
        <div className="mt-8">
          <div className="flex items-center gap-2 mb-4 justify-center sm:justify-start">
            <Landmark className="h-4 w-4 text-gold shrink-0" />
            <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-gold">
              {isHindi ? 'सत्यापित पंजीकरण प्रमाणपत्र विवरण' : 'BUSINESS REGISTRATION DETAILS'}
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
            {/* 1. Udyam Registration */}
            <div className="rounded-2xl bg-black/30 p-5 border border-white/15 flex flex-col justify-between hover:border-gold/40 transition-colors">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-gold flex items-center gap-1.5">
                    <Building2 className="h-3.5 w-3.5 text-gold shrink-0" />
                    {isHindi ? 'उद्यम पंजीकरण' : 'Udyam Registration'}
                  </span>
                  <span className="text-[10px] font-semibold bg-white/15 px-2 py-0.5 rounded text-white/90 tracking-wide">MSME</span>
                </div>
                <div className="font-mono text-sm sm:text-base font-bold text-white tracking-wider select-all break-all">
                  UDYAM-RJ-33-0145948
                </div>
                <div className="mt-3 space-y-1.5 text-xs text-white/80 leading-relaxed">
                  <p>
                    <span className="text-white/50">{isHindi ? 'उद्यम प्रकार:' : 'Enterprise Type:'}</span>{' '}
                    <strong className="text-white font-medium">{isHindi ? 'सूक्ष्म उद्यम (Micro)' : 'Micro'}</strong>
                  </p>
                  <p>
                    <span className="text-white/50">{isHindi ? 'पंजीकरण तिथि:' : 'Registration Date:'}</span>{' '}
                    <strong className="text-white font-medium">22/10/2026</strong>
                  </p>
                  <p>
                    <span className="text-white/50">{isHindi ? 'प्राधिकरण:' : 'Authority:'}</span>{' '}
                    {isHindi ? 'सूक्ष्म, लघु एवं मध्यम उद्यम मंत्रालय, भारत सरकार' : 'Ministry of MSME, Government of India'}
                  </p>
                </div>
              </div>
            </div>

            {/* 2. GST Registration */}
            <div className="rounded-2xl bg-black/30 p-5 border border-white/15 flex flex-col justify-between hover:border-gold/40 transition-colors">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-gold flex items-center gap-1.5">
                    <FileText className="h-3.5 w-3.5 text-gold shrink-0" />
                    {isHindi ? 'जीएसटी पंजीकरण' : 'GST Registration'}
                  </span>
                  <span className="text-[10px] font-semibold bg-white/15 px-2 py-0.5 rounded text-white/90 tracking-wide">GSTIN</span>
                </div>
                <div className="font-mono text-sm sm:text-base font-bold text-white tracking-wider select-all break-all">
                  08HYZPM7158D1ZJ
                </div>
                <div className="mt-3 space-y-1.5 text-xs text-white/80 leading-relaxed">
                  <p>
                    <span className="text-white/50">{isHindi ? 'उद्यम का नाम:' : 'Enterprise Name:'}</span>{' '}
                    <strong className="text-white font-medium">BOOKIFY</strong>
                  </p>
                  <p>
                    <span className="text-white/50">{isHindi ? 'व्यवसाय इकाई:' : 'Business Unit:'}</span>{' '}
                    Booking Spot
                  </p>
                  <p>
                    <span className="text-white/50">{isHindi ? 'अधिकार क्षेत्र:' : 'Jurisdiction:'}</span>{' '}
                    {isHindi ? 'राजस्थान राज्य, भारत (कोड 08)' : 'State of Rajasthan, India (08)'}
                  </p>
                </div>
              </div>
            </div>

            {/* 3. Sanstha Aadhaar Number */}
            <div className="rounded-2xl bg-black/30 p-5 border border-white/15 flex flex-col justify-between hover:border-gold/40 transition-colors">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-gold flex items-center gap-1.5">
                    <Award className="h-3.5 w-3.5 text-gold shrink-0" />
                    {isHindi ? 'संस्था आधार संख्या' : 'Sanstha Aadhaar Number'}
                  </span>
                  <span className="text-[10px] font-semibold bg-white/15 px-2 py-0.5 rounded text-white/90 tracking-wide">SAN</span>
                </div>
                <div className="font-mono text-sm sm:text-base font-bold text-white tracking-wider select-all break-all">
                  8006230066000220
                </div>
                <div className="mt-3 space-y-1.5 text-xs text-white/80 leading-relaxed">
                  <p>
                    <span className="text-white/50">{isHindi ? 'पंजीकरण विभाग:' : 'Department:'}</span>{' '}
                    {isHindi ? 'आर्थिक एवं सांख्यिकी निदेशालय, राजस्थान सरकार' : 'Department of Statistics, Government of Rajasthan'}
                  </p>
                  <p>
                    <span className="text-white/50">{isHindi ? 'पंजीकरण तिथि:' : 'Registration Date:'}</span>{' '}
                    <strong className="text-white font-medium">23/10/2026</strong>
                  </p>
                  <p>
                    <span className="text-white/50">{isHindi ? 'प्रोपराइटर:' : 'Proprietor:'}</span>{' '}
                    {isHindi ? 'चेतन माली (एकल स्वामित्व)' : 'Chetan Mali (Proprietorship)'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
