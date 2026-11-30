'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { ClayButton } from '../../components/ui/ClayButton';
import { AdminNotificationCenter } from '../../components/admin/AdminNotificationCenter';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [adminToken, setAdminToken] = useState<string>('');

  useEffect(() => {
    // Skip auth guard for login page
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
    { href: '/admin', label: '📊 Dashboard' },
    { href: '/admin/customers', label: '👥 Customers' },
    { href: '/admin/bookings', label: '📦 Bookings' },
    { href: '/admin/pricing/rate-chart', label: '📈 Retail Rate Chart' },
    { href: '/admin/pricing/calculator', label: '🧮 Price Calculator' },
    { href: '/admin/leads', label: '💼 Leads & Enquiries' },
    { href: '/admin/documents', label: '📜 Documents' },
    { href: '/admin/audit-logs', label: '🔍 Audit Logs' },
  ];

  return (
    <div className="min-h-screen bg-bookify-cream text-bookify-brown">
      {/* Admin Top Navigation */}
      <nav className="bg-bookify-brown text-bookify-cream border-b-2 border-bookify-gold px-4 sm:px-8 py-3 flex items-center justify-between shadow-md">
        <div className="flex items-center space-x-3">
          <span className="font-extrabold text-bookify-gold tracking-wider text-lg">
            BOOKIFY ADMIN
          </span>
          <span className="text-xs bg-bookify-maroon px-2 py-0.5 rounded text-white font-mono">
            {currentUser?.role || 'OPERATIONS'}
          </span>
        </div>

        <div className="flex items-center space-x-4">
          {adminToken && <AdminNotificationCenter token={adminToken} />}
          <span className="text-xs text-stone-300 hidden sm:inline">
            Logged in as <strong>{currentUser?.name || currentUser?.email || 'Admin'}</strong>
          </span>
          <ClayButton variant="ghost" size="sm" onClick={handleLogout} className="text-white hover:bg-stone-800">
            Sign Out
          </ClayButton>
        </div>
      </nav>

      {/* Admin Subnav */}
      <div className="bg-bookify-cream-light border-b border-amber-200 px-4 sm:px-8 py-2 overflow-x-auto flex space-x-2 text-xs sm:text-sm font-semibold">
        {navLinks.map((link) => {
          const isActive = pathname === link.href;
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`px-3.5 py-1.5 rounded-full transition-all whitespace-nowrap ${
                isActive
                  ? 'bg-bookify-maroon text-white shadow-sm'
                  : 'text-stone-700 hover:text-bookify-maroon hover:bg-amber-100'
              }`}
            >
              {link.label}
            </Link>
          );
        })}
      </div>

      <div className="p-4 sm:p-8 max-w-7xl mx-auto">{children}</div>
    </div>
  );
}

