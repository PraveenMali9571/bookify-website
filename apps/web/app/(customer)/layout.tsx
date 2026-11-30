'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { customerGetProfile, customerLogout } from '@/lib/api';
import { useLanguage } from '@/i18n/LanguageContext';
import { LanguageSwitcher } from '@/components/common/LanguageSwitcher';

export default function CustomerLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { language } = useLanguage();
  const [currentCustomer, setCurrentCustomer] = useState<any>(null);
  const [copiedId, setCopiedId] = useState(false);

  const isPublicAuthPage =
    pathname.startsWith('/customer/login') ||
    pathname.startsWith('/customer/register') ||
    pathname.startsWith('/customer/setup-password');

  useEffect(() => {
    if (isPublicAuthPage) return;

    let isMounted = true;

    // Fast-path: Hydrate customer profile immediately from cache to avoid flicker
    const cachedData = localStorage.getItem('bookify_customer_data');
    if (cachedData) {
      try {
        setCurrentCustomer(JSON.parse(cachedData));
      } catch {
        // Ignore cache parse error
      }
    }

    // Verify customer session with backend (sends HttpOnly cookies & Bearer fallback)
    customerGetProfile()
      .then((res: any) => {
        if (!isMounted) return;
        if (res?.data) {
          setCurrentCustomer(res.data);
          try {
            localStorage.setItem('bookify_customer_data', JSON.stringify(res.data));
          } catch {}
        }
      })
      .catch((err: any) => {
        if (!isMounted) return;
        console.warn('Customer session verification failed:', err?.message);
        // Fetcher handles 401 refresh & redirect; avoid logging out on transient network errors
      });

    // Multi-tab synchronization: Sync state when another tab logs in or logs out
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'bookify_customer_data') {
        if (!e.newValue) {
          router.push('/customer/login');
        } else {
          try {
            setCurrentCustomer(JSON.parse(e.newValue));
          } catch {}
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);

    return () => {
      isMounted = false;
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [pathname, isPublicAuthPage, router]);

  const handleLogout = async () => {
    await customerLogout();
  };

  const copyId = (id: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(id);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
    }
  };

  if (isPublicAuthPage) {
    return <>{children}</>;
  }

  const navLinks = [
    {
      href: '/customer/dashboard',
      label: language === 'hi' ? '📊 डैशबोर्ड' : '📊 Dashboard',
      mobileLabel: language === 'hi' ? '📊 डैशबोर्ड' : '📊 Dashboard',
    },
    {
      href: '/customer/book',
      label: language === 'hi' ? '📦 पार्सल बुक करें' : '📦 Book Parcel',
      mobileLabel: language === 'hi' ? '📦 पार्सल बुक' : '📦 Book Parcel',
    },
    {
      href: '/customer/bookings',
      label: language === 'hi' ? '📋 दैनिक रजिस्टर एवं इतिहास' : '📋 Daily Register & History',
      mobileLabel: language === 'hi' ? '📋 दैनिक रजिस्टर' : '📋 Daily Register',
    },
  ];

  return (
    <div className="min-h-screen bg-bookify-cream text-bookify-brown">
      {/* Top Customer Header */}
      <header className="bg-bookify-brown text-bookify-cream border-b-2 border-bookify-gold px-3.5 sm:px-6 py-2.5 sm:py-3 shadow-md print:hidden">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
          {/* Welcome Heading & Customer ID */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-3">
            <h1 className="text-base sm:text-xl font-black text-white font-serif tracking-tight leading-snug">
              {language === 'hi' ? 'स्वागत है' : 'Welcome back'},{' '}
              <span className="text-bookify-gold">
                {currentCustomer?.fullName || (language === 'hi' ? 'ग्राहक' : 'Customer')}
              </span>
            </h1>

            {/* Customer Login ID / Customer ID: click to copy */}
            {(currentCustomer?.loginId || currentCustomer?.customerId) && (
              <button
                type="button"
                onClick={() => copyId(currentCustomer.loginId || currentCustomer.customerId)}
                className="font-mono text-xs sm:text-sm font-bold text-bookify-gold hover:text-amber-300 transition-colors cursor-pointer tracking-wider text-left self-start sm:self-center sm:border-l sm:border-white/25 sm:pl-3"
                title="Click to copy Login ID"
              >
                {copiedId ? (
                  <span className="text-emerald-400 font-bold">{language === 'hi' ? 'कॉपी हो गया! ✓' : 'Copied! ✓'}</span>
                ) : (
                  <span>{currentCustomer.loginId || currentCustomer.customerId}</span>
                )}
              </button>
            )}
          </div>

          {/* Right Side: Language Switcher & Sign Out */}
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <button
              type="button"
              onClick={handleLogout}
              className="p-2 rounded-xl bg-white/10 hover:bg-red-950/80 active:scale-95 text-stone-200 hover:text-white border border-white/20 transition-all cursor-pointer shrink-0"
              title={language === 'hi' ? 'साइन आउट' : 'Sign Out'}
              aria-label="Sign Out"
            >
              <LogOut className="h-4 w-4 text-bookify-gold shrink-0" />
            </button>
          </div>
        </div>
      </header>

      {/* Subnavigation Bar - All 3 buttons in ONE single line with existing color theme */}
      <div className="bg-bookify-cream-light border-b border-amber-200 px-2 sm:px-6 py-2 print:hidden">
        <div className="max-w-7xl mx-auto grid grid-cols-3 gap-1.5 sm:gap-3 text-xs sm:text-sm font-semibold">
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`py-1.5 px-1 sm:px-3 rounded-full transition-all text-center flex items-center justify-center whitespace-nowrap text-[11px] min-[390px]:text-xs sm:text-sm ${
                  isActive
                    ? 'bg-bookify-maroon text-white shadow-sm font-bold'
                    : 'text-stone-700 hover:text-bookify-maroon hover:bg-amber-100'
                }`}
              >
                <span className="hidden sm:inline">{link.label}</span>
                <span className="sm:hidden">{link.mobileLabel}</span>
              </Link>
            );
          })}
        </div>
      </div>

      <main className="p-3 sm:p-6 max-w-7xl mx-auto print:p-0 print:max-w-none">{children}</main>
    </div>
  );
}
