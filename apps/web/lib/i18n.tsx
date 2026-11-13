'use client';

import React, { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type Lang = 'en' | 'hi';

export const dict = {
  'nav.home': { en: 'Home', hi: 'होम' },
  'nav.book': { en: 'Book a Parcel', hi: 'पार्सल बुक करें' },
  'nav.design': { en: 'Design System', hi: 'डिज़ाइन सिस्टम' },
  'nav.workflow': { en: 'Workflow', hi: 'वर्कफ़्लो' },
  'nav.admin': { en: 'Admin UI', hi: 'एडमिन UI' },
  'cta.whatsapp': { en: 'WhatsApp', hi: 'व्हाट्सऐप' },
  'cta.call': { en: 'Call us', hi: 'कॉल करें' },
  'hero.eyebrow': { en: 'Parcel · Courier · Logistics — Udaipur', hi: 'पार्सल · कूरियर · लॉजिस्टिक्स — उदयपुर' },
  'hero.title1': { en: 'Your Parcel', hi: 'आपका पार्सल' },
  'hero.title2': { en: 'Shipping Partner', hi: 'शिपिंग साथी' },
  'hero.sub': {
    en: 'Reliable parcel and courier solutions for individuals, shops and growing businesses.',
    hi: 'व्यक्तियों, दुकानों और बढ़ते व्यवसायों के लिए भरोसेमंद पार्सल और कूरियर समाधान।',
  },
  'hero.book': { en: 'Book a Parcel', hi: 'पार्सल बुक करें' },
  'hero.quote': { en: 'Request a Business Quote', hi: 'बिज़नेस कोटेशन माँगें' },
  'step.book': { en: 'Book', hi: 'बुक' },
  'step.pickup': { en: 'Pickup', hi: 'पिकअप' },
  'step.ship': { en: 'Ship', hi: 'शिप' },
  'step.deliver': { en: 'Deliver', hi: 'डिलीवर' },
  'usp.affordable': { en: 'Affordable options', hi: 'किफ़ायती विकल्प' },
  'usp.pickup': { en: 'Doorstep pickup', hi: 'घर से पिकअप' },
  'usp.assist': { en: 'Booking assistance', hi: 'बुकिंग सहायता' },
  'usp.support': { en: 'Customer support', hi: 'ग्राहक सहायता' },
  'services.eyebrow': { en: 'Services', hi: 'सेवाएँ' },
  'services.title': { en: 'Everything you need to send a parcel', hi: 'पार्सल भेजने के लिए सब कुछ' },
  'svc.parcel': { en: 'Parcel Booking', hi: 'पार्सल बुकिंग' },
  'svc.parcel.d': { en: 'Send documents and packages with guided booking help.', hi: 'दस्तावेज़ और पैकेज गाइडेड बुकिंग के साथ भेजें।' },
  'svc.courier': { en: 'Courier Services', hi: 'कूरियर सेवाएँ' },
  'svc.courier.d': { en: 'Partner courier options matched to your parcel.', hi: 'आपके पार्सल के अनुसार कूरियर विकल्प।' },
  'svc.pickup': { en: 'Doorstep Pickup', hi: 'घर से पिकअप' },
  'svc.pickup.d': { en: 'We coordinate pickup from your home or shop.', hi: 'हम आपके घर या दुकान से पिकअप तय करते हैं।' },
  'svc.business': { en: 'Business Shipping', hi: 'बिज़नेस शिपिंग' },
  'svc.business.d': { en: 'Regular, bulk and monthly shipments for sellers.', hi: 'विक्रेताओं के लिए नियमित, थोक और मासिक शिपमेंट।' },
  'how.eyebrow': { en: 'How it works', hi: 'कैसे काम करता है' },
  'how.title': { en: 'Four simple steps', hi: 'चार आसान कदम' },
  'biz.eyebrow': { en: 'Volume-based shipping', hi: 'वॉल्यूम आधारित शिपिंग' },
  'biz.title': { en: 'Built for shops and growing sellers', hi: 'दुकानों और बढ़ते विक्रेताओं के लिए' },
  'connect.title': { en: 'Connect With Us', hi: 'हमसे जुड़ें' },
  'connect.sub': { en: "Tell us what you ship. We'll call you back.", hi: 'बताइए आप क्या भेजते हैं। हम आपको कॉल करेंगे।' },
  'form.name': { en: 'Name', hi: 'नाम' },
  'form.mobile': { en: 'Mobile number', hi: 'मोबाइल नंबर' },
  'form.email': { en: 'Email (optional)', hi: 'ईमेल (वैकल्पिक)' },
  'form.type': { en: 'Customer type', hi: 'ग्राहक प्रकार' },
  'form.volume': { en: 'Monthly parcel volume', hi: 'मासिक पार्सल संख्या' },
  'form.message': { en: 'Message', hi: 'संदेश' },
  'form.consent': { en: 'I agree to be contacted by Bookify.', hi: 'मैं Bookify द्वारा संपर्क किए जाने के लिए सहमत हूँ।' },
  'form.send': { en: 'Request a callback', hi: 'कॉलबैक माँगें' },
  'type.individual': { en: 'Individual', hi: 'व्यक्तिगत' },
  'type.shop': { en: 'Shop', hi: 'दुकान' },
  'type.seller': { en: 'Online Seller', hi: 'ऑनलाइन विक्रेता' },
  'type.business': { en: 'Business', hi: 'व्यवसाय' },
  'popup.title': { en: 'Welcome to Bookify', hi: 'Bookify में आपका स्वागत है' },
  'popup.sub': { en: 'Need help with shipping?', hi: 'शिपिंग में मदद चाहिए?' },
  'wa.title': { en: 'Chat on WhatsApp', hi: 'व्हाट्सऐप पर चैट करें' },
  'wa.sub': { en: 'Choose a Bookify number', hi: 'Bookify नंबर चुनें' },
  'booking.title': { en: 'Book a Parcel', hi: 'पार्सल बुक करें' },
  'booking.submit': { en: 'Submit Booking', hi: 'बुकिंग करें' },
  'booking.next': { en: 'Continue', hi: 'आगे बढ़ें' },
  'booking.back': { en: 'Back', hi: 'पीछे' },
  'booking.s.customer': { en: 'Customer', hi: 'ग्राहक' },
  'booking.s.pickup': { en: 'Pickup', hi: 'पिकअप' },
  'booking.s.receiver': { en: 'Receiver', hi: 'प्राप्तकर्ता' },
  'booking.s.parcel': { en: 'Parcel', hi: 'पार्सल' },
  'booking.s.review': { en: 'Review', hi: 'समीक्षा' },
  'footer.tag': { en: 'Book • Pickup • Ship • Deliver', hi: 'बुक • पिकअप • शिप • डिलीवर' },
} as const;

export type DictKey = keyof typeof dict;

type Ctx = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (k: DictKey) => string;
};

const LangContext = createContext<Ctx>({
  lang: 'en',
  setLang: () => {},
  t: (k: DictKey) => (dict[k] ? dict[k]['en'] : (k as string)),
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>('en');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('bookify-lang') as Lang;
      if (saved === 'hi' || saved === 'en') {
        setLangState(saved);
      }
    }
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
  }, [lang]);

  const setLang = (l: Lang) => {
    setLangState(l);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('bookify-lang', l);
    }
  };

  const t = (k: DictKey) => {
    if (!dict[k]) return k as string;
    return dict[k][lang] || dict[k]['en'] || (k as string);
  };

  return <LangContext.Provider value={{ lang, setLang, t }}>{children}</LangContext.Provider>;
}

export function useLang() {
  const ctx = useContext(LangContext);
  return ctx;
}

