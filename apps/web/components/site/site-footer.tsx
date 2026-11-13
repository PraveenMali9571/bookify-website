'use client';

import React from 'react';
import Link from 'next/link';
import { MapPin, Phone } from 'lucide-react';
import { Logo } from '@/components/site/site-header';
import { useLang } from '@/lib/i18n';
import { CONTACT_NUMBERS } from '@/lib/shipping';

export function SiteFooter() {
  const { t } = useLang();

  return (
    <footer className="mt-24 px-4 pb-6">
      <div className="clay-maroon mx-auto max-w-7xl rounded-[2.5rem] px-8 py-12 md:px-12 shadow-2xl">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <div className="inline-flex rounded-2xl bg-background px-4 py-2 shadow-sm">
              <Logo />
            </div>
            <p className="mt-5 font-display text-2xl">{t('footer.tag')}</p>
            <p className="mt-2 max-w-sm text-sm opacity-80 leading-relaxed">{t('hero.sub')}</p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold">Explore</p>
            <ul className="mt-4 space-y-2 text-sm">
              <li>
                <Link href="/booking" className="opacity-85 hover:opacity-100 transition-opacity">
                  {t('nav.book')}
                </Link>
              </li>
              <li>
                <Link href="/design-system" className="opacity-85 hover:opacity-100 transition-opacity">
                  {t('nav.design')}
                </Link>
              </li>
              <li>
                <Link href="/workflow" className="opacity-85 hover:opacity-100 transition-opacity">
                  {t('nav.workflow')}
                </Link>
              </li>
              <li>
                <Link href="/admin" className="opacity-85 hover:opacity-100 transition-opacity">
                  {t('nav.admin')}
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold">Contact</p>
            <ul className="mt-4 space-y-3 text-sm">
              {CONTACT_NUMBERS.map((n) => (
                <li key={n}>
                  <a
                    href={`tel:+91${n}`}
                    className="flex items-center gap-2 opacity-85 hover:opacity-100 transition-opacity"
                  >
                    <Phone className="h-4 w-4 text-gold" /> +91 {n}
                  </a>
                </li>
              ))}
              <li className="flex items-center gap-2 opacity-85">
                <MapPin className="h-4 w-4 text-gold" /> Udaipur, Rajasthan
              </li>
            </ul>
          </div>
        </div>
        <div className="mt-10 border-t border-primary-foreground/15 pt-6 text-xs opacity-70">
          © {new Date().getFullYear()} Bookify — Parcel | Courier | Logistics. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
