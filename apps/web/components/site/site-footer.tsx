'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  Instagram,
  Mail,
  MapPin,
} from 'lucide-react';
import { Logo } from '@/components/site/site-header';
import { useLang } from '@/lib/i18n';

export function SiteFooter() {
  const { t } = useLang();
  const pathname = usePathname();
  const isHome = pathname === '/' || pathname === '';

  const [isExpanded, setIsExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  // Reset collapse state when page route changes
  useEffect(() => {
    setIsExpanded(false);
  }, [pathname]);

  const fullAddress =
    '128, Gali No. 2, Chandra Colony, Pratap Nagar, Old RTO, Udaipur, Rajasthan – 313001, India.';

  const mapsSearchUrl =
    'https://www.google.com/maps/search/?api=1&query=128%2C+Gali+No.+2%2C+Chandra+Colony%2C+Pratap+Nagar%2C+Old+RTO%2C+Udaipur%2C+Rajasthan+313001';

  const mapsEmbedUrl =
    'https://maps.google.com/maps?q=128%2C+Gali+No.+2%2C+Chandra+Colony%2C+Pratap+Nagar%2C+Old+RTO%2C+Udaipur%2C+Rajasthan+313001&t=&z=15&ie=UTF8&iwloc=&output=embed';

  const handleCopyAddress = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(fullAddress);
        setCopied(true);
        setTimeout(() => setCopied(false), 2200);
      }
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  return (
    <footer className="mt-6 sm:mt-20 px-3 sm:px-6 pb-5 sm:pb-6 overflow-x-hidden print:hidden">
      <div className="clay-maroon mx-auto max-w-7xl rounded-3xl sm:rounded-[2.5rem] px-4 py-5 sm:px-8 sm:py-10 md:px-10 shadow-2xl border border-white/10 relative">
        {/* Mobile Accordion Arrow in Top Right Corner (Shown on Mobile ONLY when NOT on Home page) */}
        {!isHome && (
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            aria-expanded={isExpanded}
            aria-label={isExpanded ? 'Collapse footer details' : 'Expand footer details'}
            className="sm:hidden absolute top-4 right-4 p-2 text-gold hover:text-amber-300 active:scale-90 transition-transform cursor-pointer z-30 flex items-center justify-center"
            style={{ position: 'absolute', top: '1rem', right: '1rem', zIndex: 30 }}
            title={isExpanded ? 'Collapse footer' : 'Expand footer'}
          >
            <ChevronDown
              className={`h-8 w-8 text-gold stroke-[2.5] transition-transform duration-300 shrink-0 ${
                isExpanded ? 'rotate-180' : ''
              }`}
            />
          </button>
        )}

        <div className="grid gap-5 sm:gap-8 lg:gap-6 xl:gap-8 grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.3fr_0.9fr_1.3fr_0.9fr] items-start text-center sm:text-left">
          {/* Column 1: Brand Info */}
          <div className="flex flex-col items-center sm:items-start text-center sm:text-left">
            <div className="inline-flex rounded-2xl bg-background px-3.5 py-1.5 sm:px-4 sm:py-2 shadow-sm justify-center mx-auto sm:mx-0">
              <Logo />
            </div>
            <div className="mt-2.5 sm:mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-white/10 px-3 py-1.5 border border-white/20 mx-auto sm:mx-0">
              <img
                src="/assets/india-post-logo.png"
                alt="India Post"
                className="h-4 sm:h-5 w-auto object-contain bg-white rounded p-0.5"
              />
              <span className="text-[10px] sm:text-[11px] font-semibold text-white/90 text-center">
                Authorized India Post Franchise Partner
              </span>
            </div>
            <p className="mt-3 sm:mt-5 font-display text-[15px] sm:text-2xl text-center sm:text-left tracking-tight sm:tracking-normal font-semibold sm:font-normal">
              {t('footer.tag')}
            </p>
            <p className="mt-1 sm:mt-2 max-w-sm text-xs sm:text-sm opacity-80 leading-snug sm:leading-relaxed text-center sm:text-left mx-auto sm:mx-0">
              {t('hero.sub')}
            </p>
          </div>

          {/* Column 2: Explore Navigation & Email */}
          <div
            className={`flex-col items-center sm:items-start text-center sm:text-left w-full transition-all duration-300 ${
              !isHome && !isExpanded ? 'hidden sm:flex' : 'flex'
            }`}
          >
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold">
              Explore
            </p>
            {/* On mobile: balanced 2-column grid; On sm+: tight vertical list for laptop/desktop */}
            <ul className="mt-2 sm:mt-3 grid grid-cols-2 gap-x-2.5 gap-y-1.5 text-xs sm:flex sm:flex-col sm:space-y-1.5 sm:text-sm w-full max-w-xs sm:max-w-none mx-auto sm:mx-0">
              <li>
                <Link
                  href="/rate-chart"
                  className="opacity-85 hover:opacity-100 hover:text-gold transition-colors flex items-center justify-center sm:justify-start text-center sm:text-left py-1.5 px-2 sm:py-0.5 sm:px-1 rounded-lg sm:rounded bg-white/5 sm:bg-transparent hover:bg-white/10 sm:hover:bg-white/5 whitespace-nowrap"
                >
                  {t('nav.rateChart')}
                </Link>
              </li>
              <li>
                <Link
                  href="/services"
                  className="opacity-85 hover:opacity-100 hover:text-gold transition-colors flex items-center justify-center sm:justify-start text-center sm:text-left py-1.5 px-2 sm:py-0.5 sm:px-1 rounded-lg sm:rounded bg-white/5 sm:bg-transparent hover:bg-white/10 sm:hover:bg-white/5 whitespace-nowrap"
                >
                  {t('nav.services')}
                </Link>
              </li>
              <li>
                <Link
                  href="/about"
                  className="opacity-85 hover:opacity-100 hover:text-gold transition-colors flex items-center justify-center sm:justify-start text-center sm:text-left py-1.5 px-2 sm:py-0.5 sm:px-1 rounded-lg sm:rounded bg-white/5 sm:bg-transparent hover:bg-white/10 sm:hover:bg-white/5 whitespace-nowrap"
                >
                  {t('nav.about')}
                </Link>
              </li>
              <li>
                <Link
                  href="/contact"
                  className="opacity-85 hover:opacity-100 hover:text-gold transition-colors flex items-center justify-center sm:justify-start text-center sm:text-left py-1.5 px-2 sm:py-0.5 sm:px-1 rounded-lg sm:rounded bg-white/5 sm:bg-transparent hover:bg-white/10 sm:hover:bg-white/5 whitespace-nowrap"
                >
                  {t('nav.contact')}
                </Link>
              </li>
              <li>
                <Link
                  href="/customer/login"
                  className="opacity-85 hover:opacity-100 hover:text-gold transition-colors flex items-center justify-center sm:justify-start text-center sm:text-left py-1.5 px-2 sm:py-0.5 sm:px-1 rounded-lg sm:rounded bg-white/5 sm:bg-transparent hover:bg-white/10 sm:hover:bg-white/5 whitespace-nowrap"
                >
                  {t('nav.customer')}
                </Link>
              </li>
              <li>
                <Link
                  href="/admin"
                  className="opacity-85 hover:opacity-100 hover:text-gold transition-colors flex items-center justify-center sm:justify-start text-center sm:text-left py-1.5 px-2 sm:py-0.5 sm:px-1 rounded-lg sm:rounded bg-white/5 sm:bg-transparent hover:bg-white/10 sm:hover:bg-white/5 whitespace-nowrap"
                >
                  {t('nav.admin')}
                </Link>
              </li>
            </ul>

            {/* Email Address & Mobile-only Instagram ID */}
            <div className="mt-2.5 pt-2.5 border-t border-white/15 w-full flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-2">
              <a
                href="mailto:bookify9166@gmail.com"
                className="inline-flex items-center justify-center sm:justify-start gap-2 text-xs sm:text-sm text-white/95 group hover:text-gold transition-colors"
                title="Email Bookify Support"
              >
                <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/10 group-hover:bg-gold/20 transition-colors shrink-0">
                  <Mail className="h-3.5 w-3.5 text-gold group-hover:scale-110 transition-transform" />
                </div>
                <span className="font-semibold text-gold group-hover:underline tracking-wide break-all text-[11px] sm:text-xs">
                  bookify9166@gmail.com
                </span>
              </a>

              <a
                href="https://www.instagram.com/bookify_udr/"
                target="_blank"
                rel="noopener noreferrer"
                className="sm:hidden inline-flex items-center justify-center gap-2 text-xs text-white/95 group hover:text-gold transition-colors"
                title="Visit @bookify_udr on Instagram"
              >
                <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/10 group-hover:bg-gold/20 transition-colors shrink-0">
                  <Instagram className="h-3.5 w-3.5 text-gold group-hover:scale-110 transition-transform" />
                </div>
                <span className="font-semibold text-gold group-hover:underline tracking-wide text-[11px] whitespace-nowrap">
                  @bookify_udr
                </span>
              </a>
            </div>
          </div>

          {/* Column 3: VISIT US (Google Maps Embed + Divert Trigger + Address + Copy Button) */}
          <div
            className={`flex-col items-center sm:items-start text-center sm:text-left w-full transition-all duration-300 ${
              !isHome && !isExpanded ? 'hidden sm:flex' : 'flex'
            }`}
          >
            <div className="flex items-center justify-center sm:justify-start gap-2">
              <MapPin className="h-4 w-4 text-gold shrink-0" />
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold">
                VISIT US
              </p>
            </div>

            {/* Google Maps Embed (Iframe) with direct trigger redirect */}
            <div className="relative mt-2 sm:mt-4 w-full rounded-2xl overflow-hidden border border-white/20 shadow-lg bg-black/25 group">
              <iframe
                title="Bookify Udaipur Office Location Map"
                src={mapsEmbedUrl}
                width="100%"
                height="112"
                style={{ border: 0 }}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="w-full h-28 sm:h-36 filter contrast-[1.05] brightness-95 rounded-2xl pointer-events-none"
              />
              {/* Trigger Overlay: Click to Divert to Google Maps */}
              <a
                href={mapsSearchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/20 flex items-end justify-between p-2 sm:p-2.5 transition-all hover:bg-black/40 group-hover:from-black/85"
                title="Open Location in Google Maps"
              >
                <span className="text-[10px] sm:text-[11px] font-semibold text-white drop-shadow flex items-center gap-1">
                  <MapPin className="h-3 w-3 text-gold" />
                  Udaipur, Rajasthan
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#800020]/95 hover:bg-[#960026] text-gold text-[10px] sm:text-[11px] font-bold px-2 py-1 shadow-md border border-gold/40 backdrop-blur-sm transition-transform group-hover:scale-105">
                  <ExternalLink className="h-3 w-3" />
                  <span>Open Maps</span>
                </span>
              </a>
            </div>

            {/* Address Details */}
            <div className="mt-2 sm:mt-3.5 space-y-0.5 sm:space-y-1 text-center sm:text-left w-full">
              <div className="inline sm:block">
                <a
                  href={mapsSearchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs sm:text-sm font-medium leading-snug sm:leading-relaxed text-white/95 hover:text-gold transition-colors inline sm:block"
                  title="View on Google Maps"
                >
                  {fullAddress}
                </a>
                <button
                  type="button"
                  onClick={handleCopyAddress}
                  aria-label={copied ? 'Address Copied' : 'Copy Address'}
                  title={copied ? 'Address Copied!' : 'Copy Address'}
                  className="sm:hidden inline-flex items-center justify-center align-middle ml-1.5 p-1 rounded-md bg-white/15 hover:bg-white/25 active:scale-95 border border-white/25 text-gold transition-all"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5 text-gold" />
                  )}
                </button>
              </div>
              <p className="text-[10px] sm:text-[11px] font-medium text-white/65">
                Registered Operations & Booking Desk
              </p>
            </div>

            {/* Copy Address Button (Desktop/Tablet only; Mobile uses inline icon at end of address) */}
            <div className="mt-2 hidden sm:flex justify-center sm:justify-start w-full">
              <button
                type="button"
                onClick={handleCopyAddress}
                className="inline-flex items-center justify-center gap-1.5 h-9 rounded-xl bg-white/10 hover:bg-white/20 active:scale-95 px-3.5 text-xs font-semibold text-white/95 border border-white/20 shadow-sm transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-gold/50 whitespace-nowrap"
                title="Copy complete registered address to clipboard"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    <span className="text-emerald-300 font-bold">Address Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-gold shrink-0" />
                    <span>Copy Address</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Column 4: FOLLOW BOOKIFY (Instagram QR Card - Desktop/Tablet only; Mobile shows @bookify_udr beside Gmail) */}
          <div className="hidden sm:flex flex-col items-center text-center w-full transition-all duration-300">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold text-center">
              FOLLOW BOOKIFY
            </p>
            <div className="mt-2 sm:mt-4 w-full sm:max-w-[210px] h-28 sm:h-auto rounded-2xl bg-white px-4 py-2.5 sm:p-4 text-center shadow-2xl border border-white/40 flex flex-row sm:flex-col items-center justify-between sm:justify-center gap-3 sm:gap-0 mx-auto">
              <a
                href="https://www.instagram.com/bookify_udr/"
                target="_blank"
                rel="noopener noreferrer"
                className="block shrink-0 transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#800020] rounded-xl overflow-hidden p-0.5 sm:p-1 bg-white"
                title="Scan or Tap to Open @bookify_udr on Instagram"
              >
                <img
                  src="/assets/instagram-qr.png"
                  alt="Bookify Instagram QR Code"
                  className="w-20 h-20 sm:w-36 sm:h-auto max-w-full object-contain mx-auto rounded-lg"
                  width={144}
                  height={165}
                />
              </a>
              <div className="flex flex-col items-start sm:items-center text-left sm:text-center flex-1 sm:flex-initial">
                <a
                  href="https://www.instagram.com/bookify_udr/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sm:mt-2 inline-flex items-center gap-1.5 text-sm sm:text-xs font-bold text-[#800020] hover:text-[#5A0017] transition-colors whitespace-nowrap"
                  title="Visit @bookify_udr on Instagram"
                >
                  <Instagram className="h-4 w-4 sm:h-3.5 sm:w-3.5 text-[#E1306C] shrink-0" />
                  <span>@bookify_udr</span>
                </a>
                <span className="text-[11px] sm:text-[10px] text-gray-500 mt-0.5">
                  Scan or Tap to Follow Us
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Statutory Disclaimer / अस्वीकरण */}
        <div
          className={`mt-4 sm:mt-8 rounded-2xl bg-black/20 p-2.5 sm:p-4 border border-white/10 text-[11px] sm:text-[12px] leading-relaxed text-white/90 text-center ${
            !isHome && !isExpanded ? 'hidden sm:block' : 'block'
          }`}
        >
          <p className="text-center max-w-4xl mx-auto">
            अस्वीकरण: Bookify एक स्वतंत्र निजी लॉजिस्टिक्स और पार्सल पिकअप प्लेटफ़ॉर्म है। हम भारत सरकार या भारतीय डाक (Department of Posts) का हिस्सा नहीं हैं। सभी पार्सल हमारे अधिकृत पार्टनर श्री प्रवीण माली के पंजीकृत डाक अनुबंध/फ्रेंचाइजी के माध्यम से भारतीय डाक नेटवर्क द्वारा भेजे जाते हैं।
          </p>
        </div>

        {/* Copyright */}
        <div className="mt-4 sm:mt-6 border-t border-primary-foreground/15 pt-3.5 sm:pt-5 text-xs opacity-70 text-center">
          © {new Date().getFullYear()} Bookify — Parcel | Courier | Logistics. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
