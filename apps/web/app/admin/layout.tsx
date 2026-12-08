'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { AdminNotificationCenter } from '../../components/admin/AdminNotificationCenter';
import {
  LayoutDashboard,
  Users,
  Package,
  TableProperties,
  Calculator,
  Briefcase,
  FileText,
  ShieldCheck,
  Truck,
  Menu,
  X,
  LogOut,
} from 'lucide-react';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [adminToken, setAdminToken] = useState<string>('');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    setMobileNavOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileNavOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileNavOpen]);

  useEffect(() => {
    if (pathname === '/admin/login') return;

    const token = localStorage.getItem('bookify_admin_token');
    const userStr = localStorage.getItem('bookify_admin_user');

    if (!token || !userStr) {
      router.push('/admin/login');
      return;
    }

    setAdminToken(token);
    try {
      setCurrentUser(JSON.parse(userStr));
    } catch {
      router.push('/admin/login');
    }
  }, [pathname, router]);

  const handleLogout = () => {
    localStorage.removeItem('bookify_admin_token');
    localStorage.removeItem('bookify_admin_user');
    router.push('/admin/login');
  };

  if (pathname === '/admin/login') {
    return <>{children}</>;
  }

  const navLinks = [
    { href: '/admin', label: 'Dashboard', icon: <LayoutDashboard className="w-3.5 h-3.5" /> },
    { href: '/admin/customers', label: 'Customers', icon: <Users className="w-3.5 h-3.5" /> },
    { href: '/admin/bookings', label: 'Bookings', icon: <Package className="w-3.5 h-3.5" /> },
    { href: '/admin/tracking', label: 'Tracking', icon: <Truck className="w-3.5 h-3.5" /> },
    { href: '/admin/pricing/rate-chart', label: 'Rate Chart', icon: <TableProperties className="w-3.5 h-3.5" /> },
    { href: '/admin/pricing/calculator', label: 'Calculator', icon: <Calculator className="w-3.5 h-3.5" /> },
    { href: '/admin/leads', label: 'Leads', icon: <Briefcase className="w-3.5 h-3.5" /> },
    { href: '/admin/documents', label: 'Documents', icon: <FileText className="w-3.5 h-3.5" /> },
    { href: '/admin/audit-logs', label: 'Audit Logs', icon: <ShieldCheck className="w-3.5 h-3.5" /> },
  ];

  const isCompactOperationalRoute =
    pathname === '/admin' ||
    pathname?.startsWith('/admin/bookings') ||
    pathname?.startsWith('/admin/customers');

  return (
    <div className="min-h-screen bg-bookify-cream text-bookify-brown">
      {/* Compact Aligned Admin Top Bar */}
      <header className="bg-bookify-brown text-bookify-cream border-b-2 border-bookify-gold shadow-sm">
        <div className="max-w-[1600px] mx-auto px-3 sm:px-5 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen((v) => !v)}
              aria-label={mobileNavOpen ? 'Close admin navigation' : 'Open admin navigation'}
              aria-expanded={mobileNavOpen}
              className="md:hidden p-1.5 rounded-lg border border-bookify-gold/40 text-bookify-cream hover:bg-stone-800 shrink-0"
            >
              {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>

            <Link href="/admin" className="font-black text-bookify-gold tracking-wider text-sm sm:text-base whitespace-nowrap">
              BOOKIFY ADMIN
            </Link>
            <span className="text-[10px] bg-bookify-maroon px-2 py-0.5 rounded text-white font-mono whitespace-nowrap">
              {currentUser?.role || 'OPERATIONS'}
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {adminToken && <AdminNotificationCenter token={adminToken} />}
            <span
              className="text-xs text-stone-300 hidden sm:inline truncate max-w-[160px]"
              title={currentUser?.name || currentUser?.email || 'Admin'}
            >
              {currentUser?.name || currentUser?.email || 'Admin'}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Sign Out"
              title="Sign Out"
              className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-bookify-cream hover:bg-stone-800 border border-stone-700 inline-flex items-center gap-1.5 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>

        {/* Desktop Subnav (aligned to same max-w-[1600px]) */}
        <nav
          aria-label="Admin navigation"
          className="hidden md:block bg-bookify-cream-light border-t border-amber-200/80 text-bookify-brown"
        >
          <div className="max-w-[1600px] mx-auto px-5 py-1.5 flex items-center gap-1 overflow-x-auto text-xs font-bold">
            {navLinks.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap inline-flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-bookify-maroon text-white shadow-xs'
                      : 'text-stone-700 hover:text-bookify-maroon hover:bg-amber-100/80'
                  }`}
                >
                  {link.icon}
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>

        {/* Mobile Collapsible Navigation Drawer (replaces horizontal scroll strip) */}
        {mobileNavOpen && (
          <nav
            aria-label="Mobile admin navigation"
            className="md:hidden bg-bookify-cream-light border-t border-amber-200 px-3 py-2.5 grid grid-cols-2 gap-1.5 text-xs font-bold text-bookify-brown"
          >
            {navLinks.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`px-3 py-2.5 rounded-xl flex items-center gap-2 transition-colors ${
                    isActive
                      ? 'bg-bookify-maroon text-white shadow-xs'
                      : 'bg-white border border-amber-200/80 text-stone-700 hover:bg-amber-50'
                  }`}
                >
                  {link.icon}
                  <span className="truncate">{link.label}</span>
                </Link>
              );
            })}
          </nav>
        )}
      </header>

      <main
        className={
          isCompactOperationalRoute
            ? 'px-2.5 py-3 sm:px-5 sm:py-4 max-w-[1600px] mx-auto'
            : 'p-4 sm:p-8 max-w-7xl mx-auto'
        }
      >
        {children}
      </main>
    </div>
  );
}
