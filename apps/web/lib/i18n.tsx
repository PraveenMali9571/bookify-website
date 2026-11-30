'use client';

import React, { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type Lang = 'en' | 'hi';

export const dict = {
  // Navigation
  'nav.home': { en: 'Home', hi: 'होम' },
  'nav.rateChart': { en: 'Rate Chart', hi: 'दर सूची' },
  'nav.services': { en: 'Services', hi: 'सेवाएँ' },
  'nav.team': { en: 'Our Team', hi: 'हमारी टीम' },
  'nav.contact': { en: 'Contact Us', hi: 'संपर्क करें' },
  'nav.about': { en: 'About Us', hi: 'हमारे बारे में' },
  'nav.calculator': { en: 'Calculator', hi: 'कैलकुलेटर' },
  'nav.book': { en: 'Book a Parcel', hi: 'पार्सल बुक करें' },
  'nav.design': { en: 'Design System', hi: 'डिज़ाइन सिस्टम' },
  'nav.workflow': { en: 'Workflow', hi: 'वर्कफ़्लो' },
  'nav.customer': { en: 'Customer Portal', hi: 'ग्राहक पोर्टल' },
  'nav.admin': { en: 'Admin UI', hi: 'एडमिन UI' },

  // CTAs & General
  'cta.whatsapp': { en: 'WhatsApp', hi: 'व्हाट्सऐप' },
  'cta.call': { en: 'Call Us', hi: 'कॉल करें' },
  'cta.rates': { en: 'Check Rates', hi: 'दरें देखें' },
  'cta.calculator': { en: 'Weight Calculator', hi: 'वज़न कैलकुलेटर' },
  'cta.download': { en: 'Download Rates', hi: 'दरें डाउनलोड करें' },

  // Hero Section (Elevated, impactful copy)
  'hero.eyebrow': {
    en: 'Authorized India Post Franchise Partner • Udaipur Logistics Hub',
    hi: 'भारतीय डाक अधिकृत फ़्रेंचाइज़ी पार्टनर • उदयपुर लॉजिस्टिक्स हब',
  },
  'hero.title1': {
    en: "Udaipur's Trusted",
    hi: 'उदयपुर का भरोसेमंद',
  },
  'hero.title2': {
    en: 'Parcel & Courier Partner',
    hi: 'पार्सल एवं कूरियर साथी',
  },
  'hero.sub': {
    en: 'From doorstep pickup to national & international delivery via India Post. Fast, reliable shipping assistance for individuals, local shops, artisans, and e-commerce sellers in Udaipur.',
    hi: 'उदयपुर में आपके घर या दुकान से पिकअप लेकर भारतीय डाक द्वारा देश-विदेश में सुरक्षित प्रेषण। व्यक्तियों, व्यापारियों, शिल्पकारों और ऑनलाइन विक्रेताओं के लिए सहज पार्सल समाधान।',
  },
  'hero.book': { en: 'Book Doorstep Pickup', hi: 'घर से पिकअप बुक करें' },
  'hero.quote': { en: 'Request a Business Quote', hi: 'बिज़नेस कोटेशन माँगें' },

  // India Post Relationship Section (Explicit Authorized Franchise Partner)
  'rel.eyebrow': { en: 'Official Postal Franchise Partnership', hi: 'स्मार्ट डाक एवं पार्सल बुकिंग सुविधा' },
  'rel.title': {
    en: 'Bookify is an Authorized India Post Franchise Partner',
    hi: 'Bookify — आपका विश्वसनीय डाक एवं पार्सल बुकिंग पार्टनर',
  },
  'rel.badge': {
    en: 'Authorized Franchise Firm • India Post',
    hi: 'अधिकृत फ़्रेंचाइज़ी फ़र्म • भारतीय डाक',
  },
  'rel.desc': {
    en: 'Bookify operates as an authorized franchise firm in partnership with India Post. We bridge local customers, shops, artisans, and businesses in Udaipur directly with the vast national and global network of India Post — providing doorstep collection, digital weighing, official barcode booking, and priority dispatch.',
    hi: 'Bookify एक आधुनिक लॉजिस्टिक्स एवं पार्सल पिकअप सेवा है, जो आपके पार्सल को भारतीय डाक (India Post) के माध्यम से भेजती है। हम उदयपुर के नागरिकों, दुकानों, शिल्पकारों और व्यवसायों को सीधे भारतीय डाक के विशाल राष्ट्रीय व अंतर्राष्ट्रीय नेटवर्क से जोड़ते हैं — घर से पिकअप, डिजिटल तौल, आधिकारिक बारकोड बुकिंग और प्राथमिकता प्रेषण की पूरी सुविधा के साथ।',
  },
  'rel.step1': { en: 'BOOKIFY FRANCHISE DESK', hi: 'Bookify पिकअप एवं पैकिंग डेस्क' },
  'rel.step1.sub': { en: 'Doorstep Pickup, Weighing & Packing', hi: 'घर से पिकअप, तौल एवं सुरक्षित पैकिंग' },
  'rel.step2': { en: 'OFFICIAL POSTAL BOOKING', hi: 'त्वरित पार्सल बुकिंग एवं बारकोड जनरेशन' },
  'rel.step2.sub': { en: 'India Post Barcode & Consignment Slip', hi: 'भारतीय डाक बारकोड एवं रसीद जनरेशन' },
  'rel.step3': { en: 'INDIA POST DISPATCH NETWORK', hi: 'भारतीय डाक प्रेषण नेटवर्क' },
  'rel.step3.sub': { en: 'Speed Post, Parcel & International Transit', hi: 'स्पीड पोस्ट, पार्सल एवं अंतर्राष्ट्रीय डिलीवरी' },

  'rel.feat1.title': { en: 'Direct Postal Induction', hi: 'संबद्ध डाक केंद्र के माध्यम से प्रेषण' },
  'rel.feat1.desc': {
    en: 'All booked consignments are directly inducted into official India Post Speed Post & Parcel hubs.',
    hi: 'सभी पार्सल हमारे संबद्ध अधिकृत डाक केंद्र के माध्यम से भारतीय डाक नेटवर्क में प्रेषित किए जाते हैं।',
  },
  'rel.feat2.title': { en: 'Doorstep Pickup Across Udaipur', hi: 'उदयपुर भर में डोरस्टेप पिकअप' },
  'rel.feat2.desc': {
    en: 'Convenient pickup from homes, shops, artisan workshops, and commercial hubs.',
    hi: 'घरों, दुकानों, शिल्प कार्यशालाओं और व्यावसायिक केंद्रों से सुविधाजनक पिकअप।',
  },
  'rel.feat3.title': { en: 'Official India Post Tracking', hi: 'आधिकारिक डाक ट्रैकिंग' },
  'rel.feat3.desc': {
    en: 'Instant Consignment Tracking Number for 24/7 delivery visibility on indiapost.gov.in.',
    hi: 'indiapost.gov.in पर 24/7 लाइव ट्रैकिंग हेतु तुरंत आधिकारिक कंसाइनमेंट नंबर।',
  },
  'rel.feat4.title': { en: 'Transparent Postal Rates', hi: 'पारदर्शी दरें' },
  'rel.feat4.desc': {
    en: 'Official India Post tariff schedules and accurate weight slabs with zero hidden surcharges.',
    hi: 'भारतीय डाक की आधिकारिक टैरिफ सूची और सटीक वजन स्लैब (सुविधाजनक पिकअप शुल्क अलग से लागू)',
  },

  // Trust Section (Rich, interactive, and reassuring)
  'trust.eyebrow': { en: 'Reliability, Speed & Care', hi: 'विश्वसनीयता, गति एवं सतर्कता' },
  'trust.title': { en: 'Your Parcels. Our Responsibility.', hi: 'आपके पार्सल, हमारी जिम्मेदारी।' },
  'trust.sub': {
    en: 'From important business contracts and delicate handcrafted goods to festive gifts and personal couriers — Bookify ensures every consignment is accurately weighed, tamper-proof packed, and safely delivered across India and worldwide.',
    hi: 'जरूरी व्यावसायिक अनुबंधों और नाजुक हस्तशिल्प से लेकर त्योहारी उपहारों और व्यक्तिगत पार्सल तक — Bookify सुनिश्चित करता है कि प्रत्येक खेप का सटीक तौल हो, सुरक्षित पैकेजिंग हो और पूरे भारत तथा विश्वभर में समय पर डिलीवरी हो।',
  },
  'trust.p1.title': { en: '100% Weight Transparency', hi: '100% सटीक डिजिटल तौल' },
  'trust.p1.desc': {
    en: 'Calibrated electronic scale verification at your doorstep so you pay only for true chargeable weight.',
    hi: 'आपके दरवाजे पर डिजिटल तराजू से पारदर्शी तौल, ताकि आपको केवल सही वजन का वास्तविक शुल्क देना पड़े।',
  },
  'trust.p2.title': { en: 'Official India Post Transit', hi: 'भारतीय डाक का विशाल नेटवर्क' },
  'trust.p2.desc': {
    en: 'Reaching every PIN code across India — from major metropolitan centers to remote rural tehsils.',
    hi: 'भारत के हर पिन कोड तक पहुँच — बड़े शहरों से लेकर दूरदराज के गाँवों तक निर्बाध सेवा।',
  },
  'trust.p3.title': { en: 'Local Udaipur Coordinators', hi: 'उदयपुर की स्थानीय सहायता डेस्क' },
  'trust.p3.desc': {
    en: 'Direct phone & WhatsApp access to our 4 dedicated team members: Chetan, Praveen, Tarun, and Dheeraj.',
    hi: 'हमारे 4 समन्वयकों (चेतन, प्रवीण, तरुण, धीरज) से फोन या व्हाट्सऐप पर कभी भी सीधी बात करें।',
  },
  'trust.p4.title': { en: 'Tamper-Evident Packing', hi: 'सुरक्षित एवं मजबूत पैकेजिंग' },
  'trust.p4.desc': {
    en: 'Protective corrugated boxes, bubble cushioning, and waterproof tamper-evident courier envelopes.',
    hi: 'सामग्री की सुरक्षा के लिए मजबूत बॉक्स, बबल रैप और वाटरप्रूफ सील्ड कूरियर पाउच।',
  },

  // Steps
  'step.book': { en: 'Book', hi: 'बुक' },
  'step.pickup': { en: 'Pickup', hi: 'पिकअप' },
  'step.ship': { en: 'Ship', hi: 'शिप' },
  'step.deliver': { en: 'Deliver', hi: 'डिलीवर' },

  // USPs
  'usp.affordable': { en: 'Affordable options', hi: 'किफ़ायती विकल्प' },
  'usp.pickup': { en: 'Doorstep pickup', hi: 'घर से पिकअप' },
  'usp.assist': { en: 'Booking assistance', hi: 'बुकिंग सहायता' },
  'usp.support': { en: 'Customer support', hi: 'ग्राहक सहायता' },

  // Services Overview
  'services.eyebrow': { en: 'Comprehensive Logistics', hi: 'विस्तृत लॉजिस्टिक्स' },
  'services.title': { en: 'Everything you need to send a parcel', hi: 'पार्सल भेजने के लिए सब कुछ' },
  'services.postal.title': { en: 'Eligible Postal Services Facilitated', hi: 'उपलब्ध डाक सेवाएँ (सुविधा प्रदत्त)' },
  'services.postal.sub': { en: 'Direct booking and dispatch assistance for official postal channels', hi: 'डाक माध्यमों के लिए सीधी बुकिंग एवं प्रेषण सहायता' },
  'services.customer.title': { en: 'Bookify Customer Services', hi: 'Bookify ग्राहक सेवाएँ' },
  'services.customer.sub': { en: 'Convenient pickup, rate guidance and personalized support in Udaipur', hi: 'उदयपुर में सुविधाजनक पिकअप, दर मार्गदर्शन एवं व्यक्तिगत सहयोग' },

  'svc.parcel': { en: 'Parcel Booking', hi: 'पार्सल बुकिंग' },
  'svc.parcel.d': { en: 'Send documents and packages with guided booking help.', hi: 'दस्तावेज़ और पैकेज गाइडेड बुकिंग के साथ भेजें।' },
  'svc.courier': { en: 'Courier Services', hi: 'कूरियर सेवाएँ' },
  'svc.courier.d': { en: 'Partner courier options matched to your parcel requirements.', hi: 'आपके पार्सल के अनुसार उपयुक्त कूरियर विकल्प।' },
  'svc.pickup': { en: 'Doorstep Pickup', hi: 'घर से पिकअप' },
  'svc.pickup.d': { en: 'We coordinate pickup from your home, office or shop in Udaipur.', hi: 'हम उदयपुर में आपके घर, दफ़्तर या दुकान से पिकअप तय करते हैं।' },
  'svc.business': { en: 'Business Shipping', hi: 'बिज़नेस शिपिंग' },
  'svc.business.d': { en: 'Regular, bulk and monthly shipments for sellers and traders.', hi: 'विक्रेताओं और व्यापारियों के लिए नियमित, थोक और मासिक शिपमेंट।' },

  // How It Works
  'how.eyebrow': { en: 'How it works', hi: 'कैसे काम करता है' },
  'how.title': { en: 'Four simple steps', hi: 'चार आसान कदम' },

  // Business Tiers
  'biz.eyebrow': { en: 'Volume-based shipping', hi: 'वॉल्यूम आधारित शिपिंग' },
  'biz.title': { en: 'Built for shops and growing sellers', hi: 'दुकानों और बढ़ते विक्रेताओं के लिए' },

  // Team Section
  'team.eyebrow': { en: 'Bookify Operations Desk', hi: 'Bookify संचालन डेस्क' },
  'team.title': { en: 'Meet Our Dedicated Team', hi: 'हमारी समर्पित टीम से मिलें' },
  'team.sub': {
    en: 'Accessible, friendly logistics coordination for Udaipur residents and businesses.',
    hi: 'उदयपुर के निवासियों और व्यवसायों के लिए सुलभ, सहयोगात्मक लॉजिस्टिक्स समन्वय।',
  },

  // Connect & Contact
  'connect.title': { en: 'Connect With Us', hi: 'हमसे जुड़ें' },
  'connect.sub': { en: "Tell us what you ship. We'll call you back.", hi: 'बताइए आप क्या भेजते हैं। हम आपको कॉल करेंगे।' },
  'form.name': { en: 'Full Name', hi: 'पूरा नाम' },
  'form.mobile': { en: 'Mobile number (10 digits)', hi: 'मोबाइल नंबर (10 अंक)' },
  'form.email': { en: 'Email (optional)', hi: 'ईमेल (वैकल्पिक)' },
  'form.type': { en: 'Customer type', hi: 'ग्राहक प्रकार' },
  'form.service': { en: 'Service Required', hi: 'आवश्यक सेवा' },
  'form.weight': { en: 'Approximate Parcel Weight (kg)', hi: 'अनुमानित पार्सल वज़न (किग्रा)' },
  'form.volume': { en: 'Monthly parcel volume', hi: 'मासिक पार्सल संख्या' },
  'form.preferredContact': { en: 'Preferred Contact Method', hi: 'संपर्क का पसंदीदा माध्यम' },
  'form.message': { en: 'Message / Shipment Details', hi: 'संदेश / शिपमेंट विवरण' },
  'form.consent': { en: 'I agree to be contacted by Bookify regarding this enquiry.', hi: 'मैं इस पूछताछ के संदर्भ में Bookify द्वारा संपर्क किए जाने के लिए सहमत हूँ।' },
  'form.send': { en: 'Submit Enquiry', hi: 'पूछताछ भेजें' },

  // Types
  'type.individual': { en: 'Individual', hi: 'व्यक्तिगत' },
  'type.shop': { en: 'Shop', hi: 'दुकान' },
  'type.seller': { en: 'Online Seller', hi: 'ऑनलाइन विक्रेता' },
  'type.business': { en: 'Business / Enterprise', hi: 'व्यवसाय / संस्थान' },

  // About Us (Three Paragraphs)
  'about.eyebrow': { en: 'About Bookify', hi: 'Bookify के बारे में' },
  'about.title': { en: 'Your Local Shipping & Courier Desk', hi: 'आपकी स्थानीय शिपिंग एवं कूरियर डेस्क' },
  'about.p1.title': { en: 'Who We Are', hi: 'हम कौन हैं' },
  'about.p1': {
    en: 'Bookify is a parcel booking and courier assistance business based in Udaipur, Rajasthan. Our goal is to make parcel and document shipping easier and more convenient for individuals, local shops and growing businesses. We bring booking assistance and shipping information together in one accessible place.',
    hi: 'Bookify उदयपुर, राजस्थान में स्थित एक पार्सल बुकिंग और कूरियर सहायता सेवा है। हमारा उद्देश्य व्यक्तियों, स्थानीय दुकानों और बढ़ते व्यवसायों के लिए पार्सल और दस्तावेज़ शिपिंग को आसान और अधिक सुविधाजनक बनाना है। हम बुकिंग सहायता और शिपिंग जानकारी को एक सुलभ स्थान पर लाते हैं।',
  },
  'about.p2.title': { en: 'What We Do', hi: 'हम क्या करते हैं' },
  'about.p2': {
    en: 'From document delivery and domestic parcel booking to business shipping enquiries and pickup coordination, Bookify helps customers understand their available shipping options and complete their booking requirements. We also assist local businesses and regular shippers with their shipping needs.',
    hi: 'दस्तावेज़ वितरण और घरेलू पार्सल बुकिंग से लेकर व्यावसायिक शिपिंग पूछताछ और पिकअप समन्वय तक, Bookify ग्राहकों को उनके उपलब्ध शिपिंग विकल्पों को समझने और उनकी बुकिंग आवश्यकताओं को पूरा करने में मदद करता है। हम स्थानीय व्यवसायों और नियमित प्रेषकों की शिपिंग आवश्यकताओं में भी सहायता करते हैं।',
  },
  'about.p3.title': { en: 'Our Commitment', hi: 'हमारा संकल्प' },
  'about.p3': {
    en: 'At Bookify, we believe that good service begins with clear communication and dependable customer support. Our team works to make the shipping process simpler through helpful guidance, transparent rate information and convenient communication. We aim to build lasting relationships with individuals, merchants and businesses.',
    hi: 'Bookify में, हमारा मानना है कि अच्छी सेवा स्पष्ट संवाद और भरोसेमंद ग्राहक सहायता से शुरू होती है। हमारी टीम उपयोगी मार्गदर्शन, पारदर्शी दर जानकारी और सुविधाजनक संचार के माध्यम से शिपिंग प्रक्रिया को सरल बनाने के लिए काम करती है। हम व्यक्तियों, व्यापारियों और व्यवसायों के साथ स्थायी संबंध बनाने का प्रयास करते हैं।',
  },

  // Modals & Popups
  'popup.title': { en: 'Welcome to Bookify', hi: 'Bookify में आपका स्वागत है' },
  'popup.sub': { en: 'Need help with shipping in Udaipur?', hi: 'उदयपुर में शिपिंग में सहायता चाहिए?' },
  'wa.title': { en: 'Chat on WhatsApp', hi: 'व्हाट्सऐप पर चैट करें' },
  'wa.sub': { en: 'Choose a Bookify operations coordinator', hi: 'Bookify संचालन समन्वयक चुनें' },

  // Booking Wizard
  'booking.title': { en: 'Book a Parcel', hi: 'पार्सल बुक करें' },
  'booking.submit': { en: 'Submit Booking', hi: 'बुकिंग करें' },
  'booking.next': { en: 'Continue', hi: 'आगे बढ़ें' },
  'booking.back': { en: 'Back', hi: 'पीछे' },
  'booking.s.customer': { en: 'Customer', hi: 'ग्राहक' },
  'booking.s.pickup': { en: 'Pickup', hi: 'पिकअप' },
  'booking.s.receiver': { en: 'Receiver', hi: 'प्राप्तकर्ता' },
  'booking.s.parcel': { en: 'Parcel', hi: 'पार्सल' },
  'booking.s.review': { en: 'Review', hi: 'समीक्षा' },

  // Footer
  'footer.tag': { en: 'Book • Pickup • Ship • Deliver', hi: 'बुक • पिकअप • शिप • डिलीवर' },
  'footer.expand': { en: 'View Full Footer & Details', hi: 'अन्य विवरण और लिंक्स देखें' },
  'footer.collapse': { en: 'Collapse Footer', hi: 'कम विवरण दिखाएं' },
} as const;

export type DictKey = keyof typeof dict;

export { LanguageProvider, useLang, useLanguage } from '../i18n/LanguageContext';
