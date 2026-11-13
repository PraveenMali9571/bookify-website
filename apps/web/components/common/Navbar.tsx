'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useLanguage } from '../../i18n/LanguageContext';
import { LanguageSwitcher } from './LanguageSwitcher';
import { WhatsAppModal } from './WhatsAppModal';
import { ClayButton } from '../ui/ClayButton';

export const Navbar: React.FC = () => {
  const { t } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [whatsappOpen, setWhatsappOpen] = useState(false);

  const navLinks = [
    { href: '/', label: t.nav.home },
    { href: '/services', label: t.nav.services },
    { href: '/booking', label: t.nav.booking, highlight: true },
    { href: '/business-shipping', label: t.nav.business },
    { href: '/documents', label: t.nav.documents },
    { href: '/blogs', label: t.nav.blogs },
    { href: '/contact', label: t.nav.contact },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 bg-bookify-cream/95 backdrop-blur-md border-b border-amber-200/80 shadow-sm">
        {/* Top announcement bar */}
        <div className="bg-bookify-maroon text-white text-xs py-1.5 px-4 font-medium">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <span className="truncate">
              📍 Bookify Udaipur Logistics Desk: Doorstep Courier & Parcel Solutions | Mon–Sat: 9 AM – 8 PM
            </span>
            <div className="flex items-center space-x-4 pl-4 shrink-0">
              <a href="tel:+919571612594" className="hover:underline flex items-center gap-1 font-semibold">
                📞 +91 9571612594
              </a>
              <Link href="/admin/login" className="hover:text-bookify-gold transition-colors text-[11px] underline">
                {t.nav.adminLogin}
              </Link>
            </div>
          </div>
        </div>

        {/* Main Navbar */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            {/* Logo */}
            <Link href="/" className="flex items-center space-x-3 group">
              <div className="w-11 h-11 rounded-2xl bg-bookify-maroon text-bookify-gold flex items-center justify-center font-extrabold text-2xl shadow-clay-card border-2 border-bookify-gold group-hover:scale-105 transition-transform">
                B
              </div>
              <div className="flex flex-col">
                <span className="text-2xl font-black text-bookify-maroon tracking-wider font-serif">
                  BOOKIFY
                </span>
                <span className="text-[10px] font-semibold tracking-widest text-bookify-brown uppercase">
                  Parcel • Courier • Logistics
                </span>
              </div>
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden lg:flex items-center space-x-6 text-sm font-semibold text-bookify-brown">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`transition-colors hover:text-bookify-maroon ${
                    link.highlight
                      ? 'text-bookify-maroon font-bold px-3 py-1.5 rounded-full bg-bookify-maroon/10 border border-bookify-maroon/20'
                      : ''
                  }`}
                >
                  {link.label}
                </Link>
              ))}
            </nav>

            {/* Right CTAs */}
            <div className="hidden sm:flex items-center space-x-3">
              <LanguageSwitcher />

              <ClayButton
                variant="gold"
                size="sm"
                onClick={() => setWhatsappOpen(true)}
              >
                💬 WhatsApp
              </ClayButton>

              <Link href="/booking">
                <ClayButton variant="primary" size="sm">
                  {t.nav.booking}
                </ClayButton>
              </Link>
            </div>

            {/* Mobile Hamburger */}
            <div className="flex items-center space-x-2 lg:hidden">
              <LanguageSwitcher />
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="w-10 h-10 rounded-xl bg-bookify-cream-light border border-amber-200 flex items-center justify-center text-bookify-brown shadow-clay-card focus:outline-none"
                aria-label="Toggle Navigation Menu"
              >
                {mobileMenuOpen ? '✕' : '☰'}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Dropdown */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-bookify-cream border-t border-amber-200 px-4 pt-3 pb-6 space-y-2 shadow-lg">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-xl text-base font-semibold text-bookify-brown hover:bg-bookify-maroon hover:text-white transition-colors"
              >
                {link.label}
              </Link>
            ))}
            <div className="pt-4 flex flex-col space-y-2">
              <ClayButton
                variant="gold"
                size="md"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setWhatsappOpen(true);
                }}
              >
                💬 Chat on WhatsApp
              </ClayButton>
              <Link href="/booking" onClick={() => setMobileMenuOpen(false)}>
                <ClayButton variant="primary" size="md" className="w-full">
                  {t.nav.booking}
                </ClayButton>
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* WhatsApp Coordinator Selection Modal */}
      <WhatsAppModal isOpen={whatsappOpen} onClose={() => setWhatsappOpen(false)} />
    </>
  );
};

