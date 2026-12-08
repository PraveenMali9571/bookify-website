'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { useLang, type DictKey } from '@/lib/i18n';
import { cn } from '@/lib/utils';

const links: { href: string; key: DictKey }[] = [
  { href: '/', key: 'nav.home' },
  { href: '/rate-chart', key: 'nav.rateChart' },
  { href: '/#services', key: 'nav.services' },
  { href: '/#team', key: 'nav.team' },
  { href: '/#connect', key: 'nav.contact' },
  { href: '/#about', key: 'nav.about' },
  { href: '/customer/login', key: 'nav.customer' },
  { href: '/admin', key: 'nav.admin' },
];

export function Logo() {
  return (
    <Link
      href="/"
      className="group flex flex-col items-center justify-center py-1 transition-transform hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-xl"
      aria-label="Bookify Home"
    >
      <img
        src="/assets/bookify-navbar-logo.png"
        alt="Bookify"
        className="h-7 sm:h-8 w-auto object-contain transition-opacity group-hover:opacity-95"
      />
      <span className="text-[8px] sm:text-[9.5px] font-black tracking-[0.22em] text-[#800020] uppercase text-center block mt-0.5 leading-tight">
        INDIA POST FRANCHISE
      </span>
    </Link>
  );
}

export function LangToggle() {
  const { lang, setLang } = useLang();
  return (
    <div
      role="group"
      aria-label="Language selector"
      className="flex items-center rounded-full p-1 text-xs font-bold bg-[#F2E5D3]/80 shadow-[inset_2px_2px_4px_rgba(90,0,23,0.08),inset_-2px_-2px_4px_rgba(255,255,255,0.9)] border border-[#EBDCC8]/60"
    >
      {(['en', 'hi'] as const).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLang(l)}
          aria-pressed={lang === l}
          className={cn(
            'rounded-full px-3 py-1.5 transition-all duration-200 cursor-pointer select-none text-xs',
            lang === l
              ? 'bg-gradient-to-br from-[#9E1B3B] via-[#800020] to-[#5A0017] text-white shadow-[0_4px_10px_rgba(128,0,32,0.4),inset_1.5px_1.5px_2px_rgba(255,255,255,0.5),inset_-1.5px_-1.5px_3px_rgba(0,0,0,0.3)] font-extrabold'
              : 'text-stone-600 hover:text-primary font-bold'
          )}
        >
          {l === 'en' ? 'EN' : 'हि'}
        </button>
      ))}
    </div>
  );
}

export function SiteHeader() {
  const { t, lang } = useLang();
  const pathname = usePathname();
  const [menu, setMenu] = useState(false);

  // Close menu automatically on route change
  useEffect(() => {
    setMenu(false);
  }, [pathname]);

  // Handle ESC key and prevent body scroll when mobile popup is open
  useEffect(() => {
    if (!menu) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenu(false);
    };
    window.addEventListener('keydown', handleKeyDown);

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [menu]);

  const isAdminRoute = pathname?.startsWith('/admin');

  return (
    <>
      {/* Dimmed Backdrop Overlay (Popup overlay covering content behind navbar) */}
      {menu && (
        <div
          className="fixed inset-0 z-40 bg-black/45 backdrop-blur-sm transition-opacity duration-200 lg:hidden"
          onClick={() => setMenu(false)}
          aria-hidden="true"
        />
      )}

      <header
        className={cn(
          'px-3 sm:px-4 pt-3 sm:pt-4 print:hidden',
          isAdminRoute ? 'relative z-30' : 'sticky top-0 z-50'
        )}
      >
        {/* Relative container ensures popup positions directly beneath the pill without pushing page flow */}
        <div className="relative mx-auto max-w-7xl">
          {/* Top Navbar Pill - Soft 3D Inflated Clay Capsule */}
          <div className="flex items-center justify-between gap-2 sm:gap-4 rounded-full px-4 sm:px-6 py-2 md:py-2.5 bg-[#FFFDF9]/95 backdrop-blur-md border border-[#EBDCC8]/60 shadow-[0_12px_28px_-4px_rgba(110,70,60,0.12),0_4px_8px_rgba(110,70,60,0.04),inset_2px_2px_4px_rgba(255,255,255,0.95)]">
            {/* Brand Block: Logo Image + INDIA POST FRANCHISE descriptor */}
            <Logo />

            {/* Desktop Navigation Links */}
            <nav className="hidden items-center gap-1 xl:gap-1.5 lg:flex">
              {links.map((l) => {
                const isActive = pathname === l.href;
                return (
                  <Link
                    key={l.href}
                    href={l.href}
                    className={cn(
                      'rounded-full px-2.5 xl:px-3.5 py-1.5 text-xs xl:text-sm font-semibold transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-primary',
                      isActive
                        ? 'bg-[#F5ECE0] text-primary font-extrabold shadow-[inset_1.5px_1.5px_3px_rgba(90,0,23,0.08),inset_-1.5px_-1.5px_3px_rgba(255,255,255,0.9)] border border-gold/30'
                        : 'text-stone-700 hover:text-primary hover:bg-[#F2E5D3]/40 active:scale-95'
                    )}
                  >
                    {t(l.key)}
                  </Link>
                );
              })}
            </nav>

            {/* Desktop Right: Language Selector only (Navbar WhatsApp removed) */}
            <div className="hidden lg:flex items-center gap-2">
              <LangToggle />
            </div>

            {/* Mobile Right: Menu Toggle Button */}
            <div className="flex lg:hidden items-center gap-2">
              <button
                type="button"
                className="clay-sm inline-flex h-10 w-10 items-center justify-center rounded-full text-primary cursor-pointer hover:scale-105 active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                onClick={() => setMenu((m) => !m)}
                aria-label={menu ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={menu}
                aria-controls="mobile-navigation"
              >
                {menu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>

          {/* Mobile Navigation Popup: Absolute Floating Modal OVER Content (Matching Image 5) */}
          {menu && (
            <div className="fixed inset-x-3 sm:inset-x-6 top-3 sm:top-4 z-50 lg:hidden">
              <nav
                id="mobile-navigation"
                role="dialog"
                aria-modal="true"
                aria-label="Mobile Navigation"
                className="mx-auto max-w-md rounded-[32px] p-4 sm:p-5 shadow-[0_24px_50px_-10px_rgba(80,30,20,0.35),0_10px_20px_rgba(0,0,0,0.12)] border border-[#EBDCC8] bg-[#FFFDF9]/98 backdrop-blur-md space-y-3.5 animate-rise"
              >
                {/* Header Row: Logo on Left + Close X on Right (Matching Image 5) */}
                <div className="flex items-center justify-between px-1">
                  <div className="flex flex-col items-center justify-center">
                    <img
                      src="/assets/bookify-navbar-logo.png"
                      alt="Bookify"
                      className="h-7 w-auto object-contain"
                    />
                    <span className="text-[8px] font-black tracking-[0.22em] text-[#800020] uppercase text-center block mt-0.5 leading-tight">
                      INDIA POST FRANCHISE
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMenu(false)}
                    aria-label="Close navigation menu"
                    className="h-9 w-9 rounded-full bg-[#FAF2E6] hover:bg-[#F2E4D2] active:scale-95 text-[#800020] flex items-center justify-center shadow-[0_2px_6px_rgba(110,70,60,0.1),inset_1px_1px_2px_rgba(255,255,255,0.9)] border border-[#EBDCC8] transition-all cursor-pointer"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {/* Inset Menu Body Card (Matching Image 5) */}
                <div className="rounded-[26px] p-4 bg-gradient-to-b from-[#FFFDF9] to-[#FAF4EB] border border-[#EBDCC8]/80 shadow-[inset_1px_1px_3px_rgba(255,255,255,0.9),0_4px_12px_rgba(110,70,60,0.05)] space-y-3.5">
                  {/* Language Switcher Row */}
                  <div className="flex items-center justify-between pb-3 border-b border-[#EBDCC8]/70">
                    <span className="text-xs font-black tracking-wider text-[#785A5A] uppercase">
                      LANGUAGE
                    </span>
                    <LangToggle />
                  </div>

                  {/* Two-Column Navigation Grid (Matching Image 5) */}
                  <div className="grid grid-cols-2 gap-2.5">
                    {links.map((l) => {
                      const isActive = pathname === l.href;
                      return (
                        <Link
                          key={l.href}
                          href={l.href}
                          onClick={() => setMenu(false)}
                          className={cn(
                            'flex items-center justify-center text-center px-3 py-2.5 rounded-2xl min-h-[46px] text-xs sm:text-sm font-bold transition-all active:scale-95 cursor-pointer',
                            isActive
                              ? 'bg-gradient-to-br from-[#9E1B3B] via-[#800020] to-[#5A0017] text-white font-extrabold shadow-[0_4px_12px_rgba(128,0,32,0.35),inset_1.5px_1.5px_2px_rgba(255,255,255,0.4)]'
                              : 'bg-[#FFFDF9] hover:bg-[#F5ECE0] text-[#351B1B] shadow-[0_2px_6px_rgba(110,70,60,0.06),inset_1px_1px_2px_rgba(255,255,255,0.9)] border border-[#EBDCC8]/60 hover:text-primary'
                          )}
                        >
                          {t(l.key)}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </nav>
            </div>
          )}
        </div>
      </header>
    </>
  );
}

