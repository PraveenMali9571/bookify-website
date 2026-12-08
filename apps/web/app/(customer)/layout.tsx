'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { LogOut, LayoutDashboard, PackagePlus, ClipboardList, Truck, Copy, Check } from 'lucide-react';
import { customerGetProfile, customerLogout } from '@/lib/api';
import { pdfCache } from '@/lib/pdfCache';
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
          const cid = res.data.id || res.data._id;
          if (cid) {
            void pdfCache.setActiveCustomer(String(cid));
          }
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
          void pdfCache.invalidateOnLogout();
          router.push('/customer/login');
        } else {
          try {
            const parsed = JSON.parse(e.newValue);
            setCurrentCustomer(parsed);
            const cid = parsed?.id || parsed?._id;
            if (cid) void pdfCache.setActiveCustomer(String(cid));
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

  const isHi = language === 'hi';

  const navLinks = [
    {
      href: '/customer/dashboard',
      label: isHi ? 'डैशबोर्ड' : 'Dashboard',
      mobileLabel: isHi ? 'डैशबोर्ड' : 'Dashboard',
      icon: <LayoutDashboard className="w-3.5 h-3.5 shrink-0" />,
    },
    {
      href: '/customer/book',
      label: isHi ? 'पार्सल बुक करें' : 'Book Parcel',
      mobileLabel: isHi ? 'पार्सल बुक' : 'Book Parcel',
      icon: <PackagePlus className="w-3.5 h-3.5 shrink-0" />,
    },
    {
      href: '/customer/bookings',
      label: isHi ? 'दैनिक रजिस्टर' : 'Daily Register',
      mobileLabel: isHi ? 'रजिस्टर' : 'Register',
      icon: <ClipboardList className="w-3.5 h-3.5 shrink-0" />,
    },
    {
      href: '/customer/tracking',
      label: isHi ? 'ट्रैकिंग' : 'Tracking',
      mobileLabel: isHi ? 'ट्रैक' : 'Tracking',
      icon: <Truck className="w-3.5 h-3.5 shrink-0" />,
    },
  ];

  return (
    <div className="min-h-screen bg-bookify-cream text-bookify-brown">
      {/* Compact Aligned Customer Header */}
      <header className="bg-bookify-brown text-bookify-cream border-b-2 border-bookify-gold shadow-sm print:hidden">
        <div className="max-w-[1600px] mx-auto px-3 sm:px-5 py-2 flex items-center justify-between gap-2">
          {/* Customer Name & Copyable Login ID */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <h1 className="text-sm sm:text-base font-black text-white font-serif tracking-tight leading-snug truncate">
              <span className="hidden sm:inline text-stone-300 font-sans font-semibold text-xs mr-1.5">
                {isHi ? 'स्वागत है,' : 'Welcome,'}
              </span>
              <span className="text-bookify-gold">
                {currentCustomer?.fullName || (isHi ? 'ग्राहक' : 'Customer')}
              </span>
            </h1>

            {/* Customer Login ID / Customer ID: click to copy */}
            {(currentCustomer?.loginId || currentCustomer?.customerId) && (
              <button
                type="button"
                onClick={() => copyId(currentCustomer.loginId || currentCustomer.customerId)}
                className="inline-flex items-center gap-1 font-mono text-[11px] sm:text-xs font-bold text-bookify-gold hover:text-amber-300 transition-colors cursor-pointer tracking-wider bg-white/10 border border-white/15 px-2 py-0.5 rounded-md shrink-0"
                title={isHi ? 'लॉगिन आईडी कॉपी करें' : 'Click to copy Login ID'}
                aria-label={isHi ? 'लॉगिन आईडी कॉपी करें' : 'Copy Login ID'}
              >
                {copiedId ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-400 shrink-0" />
                    <span className="text-emerald-400 font-bold">{isHi ? 'कॉपी' : 'Copied'}</span>
                  </>
                ) : (
                  <>
                    <span>{currentCustomer.loginId || currentCustomer.customerId}</span>
                    <Copy className="w-3 h-3 opacity-75 shrink-0" />
                  </>
                )}
              </button>
            )}
          </div>

          {/* Right Side: Language Switcher & Sign Out */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <LanguageSwitcher />
            <button
              type="button"
              onClick={handleLogout}
              className="min-h-[34px] px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-red-950/80 active:scale-95 text-bookify-cream hover:text-white border border-white/20 transition-all cursor-pointer shrink-0 inline-flex items-center gap-1.5 text-xs font-bold"
              title={isHi ? 'साइन आउट' : 'Sign Out'}
              aria-label={isHi ? 'साइन आउट' : 'Sign Out'}
            >
              <LogOut className="h-3.5 w-3.5 text-bookify-gold shrink-0" />
              <span className="hidden sm:inline">{isHi ? 'साइन आउट' : 'Sign Out'}</span>
            </button>
          </div>
        </div>

        {/* Subnavigation Bar - Aligned to max-w-[1600px] */}
        <nav
          aria-label="Customer navigation"
          className="bg-bookify-cream-light border-t border-amber-200/80 text-bookify-brown"
        >
          <div className="max-w-[1600px] mx-auto px-2.5 sm:px-5 py-1.5 grid grid-cols-3 sm:flex sm:items-center gap-1.5 text-xs font-bold">
            {navLinks.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`min-h-[36px] py-1.5 px-2 sm:px-3.5 rounded-lg transition-colors text-center flex items-center justify-center gap-1.5 whitespace-nowrap text-[11px] min-[390px]:text-xs ${
                    isActive
                      ? 'bg-bookify-maroon text-white shadow-xs'
                      : 'text-stone-700 hover:text-bookify-maroon hover:bg-amber-100/80'
                  }`}
                >
                  {link.icon}
                  <span className="hidden sm:inline">{link.label}</span>
                  <span className="sm:hidden truncate">{link.mobileLabel}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      </header>

      <main className="px-2.5 py-3 sm:px-5 sm:py-4 max-w-[1600px] mx-auto print:p-0 print:max-w-none">
        {children}
      </main>
    </div>
  );
}
