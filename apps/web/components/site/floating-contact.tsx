'use client';

import React, { useState } from 'react';
import { usePathname } from 'next/navigation';
import { Phone, MessageCircle } from 'lucide-react';
import { WhatsAppDialog } from './whatsapp-dialog';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ClayIcon } from '@/components/clay/clay';
import { CONTACT_NUMBERS, whatsappLink } from '@/lib/shipping';
import { useLang } from '@/lib/i18n';

interface Coordinator {
  name: string;
  nameHi: string;
  role: string;
  roleHi: string;
  phone: string;
}

const COORDINATORS: Coordinator[] = [
  {
    name: 'Chetan Mali',
    nameHi: 'चेतन माली',
    role: 'Operations & Booking Handler',
    roleHi: 'ऑपरेशन्स एवं बुकिंग',
    phone: '9166882968',
  },
  {
    name: 'Praveen Mali',
    nameHi: 'प्रवीण माली',
    role: 'Customer Support & Booking Handler',
    roleHi: 'ग्राहक सहायता एवं बुकिंग',
    phone: '9571612594',
  },
  {
    name: 'Tarun Mali',
    nameHi: 'तरुण माली',
    role: 'Parcel Booking & Dispatch Coordination',
    roleHi: 'पार्सल बुकिंग एवं प्रेषण',
    phone: '9079608692',
  },
  {
    name: 'Dheeraj Mali',
    nameHi: 'धीरज माली',
    role: 'Pickup & Parcel Handling',
    roleHi: 'पिकअप एवं पार्सल हैंडलिंग',
    phone: '8233603092',
  },
];

export function FloatingContact() {
  const pathname = usePathname();
  const { lang } = useLang();
  const [isWhatsAppOpen, setIsWhatsAppOpen] = useState(false);
  const [isCallOpen, setIsCallOpen] = useState(false);

  if (pathname?.startsWith('/admin')) {
    return null;
  }

  const isHindi = lang === 'hi';

  return (
    <>
      {/* Floating Buttons on the RIGHT side of the viewport */}
      <aside
        aria-label="Direct Contact Options"
        className="fixed right-2.5 bottom-4 sm:right-4 sm:bottom-6 z-40 flex flex-col items-end gap-2 sm:gap-3 print:hidden"
      >
        {/* WhatsApp Floating Button - 3D Puffy Clay Style */}
        <button
          type="button"
          onClick={() => setIsWhatsAppOpen(true)}
          aria-label={isHindi ? 'व्हाट्सऐप पर संपर्क करें' : 'Contact via WhatsApp'}
          className="group relative flex items-center justify-center rounded-full text-white w-11 h-11 sm:w-auto sm:h-auto sm:px-5 sm:py-3 sm:gap-2 font-bold text-xs sm:text-sm tracking-wide transition-all duration-300 hover:scale-105 active:scale-95 focus:outline-none focus:ring-2 focus:ring-[#25D366] cursor-pointer shadow-lg"
          style={{
            background: 'linear-gradient(180deg, #44E87C 0%, #25D366 52%, #1DA851 100%)',
            boxShadow:
              '0 12px 24px -3px rgba(37, 211, 102, 0.45), 0 4px 8px -2px rgba(0, 0, 0, 0.1), inset 0 1px 2px rgba(255, 255, 255, 0.3), inset 0 -2px 4px rgba(0, 0, 0, 0.2)',
          }}
        >
          <MessageCircle className="h-5 w-5 fill-current shrink-0 drop-shadow-[0_1px_1px_rgba(0,0,0,0.2)]" />
          <span className="hidden sm:inline text-xs sm:text-sm font-extrabold tracking-wide drop-shadow-[0_1px_1px_rgba(0,0,0,0.2)] whitespace-nowrap">
            {isHindi ? 'व्हाट्सऐप' : 'WhatsApp'}
          </span>
        </button>

        {/* Direct Call Floating Button - 3D Puffy Clay Style */}
        <button
          type="button"
          onClick={() => setIsCallOpen(true)}
          aria-label={isHindi ? 'सीधे फोन पर संपर्क करें' : 'Call Udaipur Desk'}
          className="group relative flex items-center justify-center rounded-full text-white w-11 h-11 sm:w-auto sm:h-auto sm:px-5 sm:py-3 sm:gap-2 font-bold text-xs sm:text-sm tracking-wide transition-all duration-300 hover:scale-105 active:scale-95 focus:outline-none focus:ring-2 focus:ring-[#800020] cursor-pointer shadow-lg"
          style={{
            background: 'linear-gradient(180deg, #9E1B3B 0%, #800020 52%, #5A0017 100%)',
            boxShadow:
              '0 12px 24px -3px rgba(128, 0, 32, 0.45), 0 4px 8px -2px rgba(0, 0, 0, 0.15), inset 0 1px 2px rgba(255, 255, 255, 0.25), inset 0 -2px 4px rgba(0, 0, 0, 0.25)',
          }}
        >
          <Phone className="h-5 w-5 shrink-0 drop-shadow-[0_1px_1px_rgba(0,0,0,0.3)]" />
          <span className="hidden sm:inline text-xs sm:text-sm font-extrabold tracking-wide drop-shadow-[0_1px_1px_rgba(0,0,0,0.3)] whitespace-nowrap">
            {isHindi ? 'कॉल करें' : 'Call Desk'}
          </span>
        </button>
      </aside>

      {/* Existing Reusable WhatsApp Modal */}
      <WhatsAppDialog open={isWhatsAppOpen} onOpenChange={setIsWhatsAppOpen} />

      {/* Call Coordinator Selection Modal */}
      <Dialog open={isCallOpen} onOpenChange={setIsCallOpen}>
        <DialogContent className="clay max-w-md border-0 p-8 sm:rounded-[2rem]">
          <DialogHeader className="items-center text-center sm:text-center">
            <ClayIcon tone="gold" className="mb-2">
              <Phone className="h-5 w-5" />
            </ClayIcon>
            <DialogTitle className="font-display text-2xl">
              {isHindi ? 'सीधे कॉल करें — उदयपुर डेस्क' : 'Call Us Directly — Udaipur Hub'}
            </DialogTitle>
            <DialogDescription>
              {isHindi
                ? 'हमारे लॉजिस्टिक्स समन्वयकों से सीधे बात करने के लिए नंबर चुनें:'
                : 'Select an operations coordinator to connect immediately:'}
            </DialogDescription>
          </DialogHeader>

          <div className="mt-4 space-y-3">
            {COORDINATORS.map((coordinator) => (
              <div
                key={coordinator.phone}
                className="clay-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl p-4 transition-all"
              >
                <div>
                  <p className="font-display text-base font-bold text-foreground">
                    {isHindi ? coordinator.nameHi : coordinator.name}
                  </p>
                  <p className="text-xs text-muted-foreground font-medium">
                    {isHindi ? coordinator.roleHi : coordinator.role}
                  </p>
                  <p className="font-mono text-sm font-semibold text-primary mt-0.5">
                    +91 {coordinator.phone.slice(0, 5)} {coordinator.phone.slice(5)}
                  </p>
                </div>

                <div className="flex items-center gap-2 mt-1 sm:mt-0">
                  <a
                    href={`tel:+91${coordinator.phone}`}
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-primary px-3 text-xs font-bold text-primary-foreground shadow-sm hover:brightness-110 active:scale-95 transition-all"
                    aria-label={`Call ${coordinator.name} at +91 ${coordinator.phone}`}
                  >
                    <Phone className="h-3.5 w-3.5" />
                    <span>{isHindi ? 'कॉल' : 'Call'}</span>
                  </a>
                  <a
                    href={whatsappLink(coordinator.phone, `Hello ${coordinator.name}, I need help with Bookify parcel shipping.`)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#25D366] px-3 text-xs font-bold text-white shadow-sm hover:brightness-110 active:scale-95 transition-all"
                    aria-label={`WhatsApp ${coordinator.name}`}
                  >
                    <MessageCircle className="h-3.5 w-3.5 fill-current" />
                    <span>{isHindi ? 'चैट' : 'Chat'}</span>
                  </a>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 pt-3 border-t border-border/60 text-center">
            <p className="text-xs text-muted-foreground">
              {isHindi
                ? 'सोमवार से शनिवार: प्रातः 9:00 बजे से रात्रि 8:00 बजे तक'
                : 'Working Hours: Mon–Sat, 9:00 AM – 8:00 PM IST'}
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

