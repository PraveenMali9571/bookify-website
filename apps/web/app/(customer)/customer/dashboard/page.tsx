'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ClayBadge } from '@/components/ui/ClayBadge';
import { ClayTable } from '@/components/ui/ClayTable';
import { ClayStatCard } from '@/components/ui/ClayStatCard';
import { ClayCard } from '@/components/ui/ClayCard';
import { customerGetProfile, customerGetTodayBookings, customerGetBookings } from '@/lib/api';
import { useLanguage } from '@/i18n/LanguageContext';
import {
  Package,
  BarChart3,
  CheckCircle2,
  RefreshCw,
  PackagePlus,
  ArrowRight,
  FileText,
  MapPin,
  Scale,
} from 'lucide-react';

export default function CustomerDashboardPage() {
  const { language } = useLanguage();
  const isHi = language === 'hi';

  const [profile, setProfile] = useState<any>(null);
  const [todayBookings, setTodayBookings] = useState<any[]>([]);
  const [totalBookingsCount, setTotalBookingsCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(() => {
    setLoading(true);
    Promise.all([
      customerGetProfile().catch(() => ({ data: null })),
      customerGetTodayBookings().catch(() => ({ data: { items: [], total: 0 } })),
      customerGetBookings(undefined, { limit: 1 }).catch(() => ({ data: { total: 0 } })),
    ])
      .then(([profileRes, todayRes, totalRes]) => {
        if (profileRes.data) {
          setProfile(profileRes.data);
          try {
            localStorage.setItem('bookify_customer_data', JSON.stringify(profileRes.data));
          } catch {}
        }
        if (todayRes.data) setTodayBookings(todayRes.data.items || []);
        if (totalRes.data) setTotalBookingsCount(totalRes.data.total || 0);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const getStatusBadgeVariant = (st: string) => {
    switch (st) {
      case 'APPROVED':
      case 'PROCESSING':
        return 'gold';
      case 'DISPATCHED':
      case 'DELIVERED':
        return 'green';
      case 'REJECTED':
      case 'CANCELLED':
        return 'maroon';
      default:
        return 'amber';
    }
  };

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Compact Header */}
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-lg sm:text-xl font-black text-bookify-maroon font-serif">
          {isHi ? 'डैशबोर्ड' : 'Dashboard'}
        </h1>
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={loadDashboard}
            aria-label={isHi ? 'डैशबोर्ड रीफ्रेश करें' : 'Refresh dashboard'}
            title={isHi ? 'डैशबोर्ड रीफ्रेश करें' : 'Refresh dashboard'}
            className="min-h-[36px] min-w-[36px] px-2.5 rounded-lg border border-amber-200 bg-white text-bookify-brown hover:bg-amber-50 inline-flex items-center justify-center gap-1.5 text-xs font-bold cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">{isHi ? 'रीफ्रेश' : 'Refresh'}</span>
          </button>
          <Link
            href="/customer/book"
            className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-bookify-maroon hover:bg-[#5A0017] text-white text-xs font-bold shadow-xs transition-all active:scale-95"
          >
            <PackagePlus className="w-3.5 h-3.5 shrink-0" />
            <span>{isHi ? 'पार्सल बुक करें' : 'Book Parcel'}</span>
          </Link>
        </div>
      </div>

      {/* Compact Top KPIs: 3 Columns Horizontally Aligned */}
      <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
        <ClayStatCard
          compact
          icon={<Package />}
          title={isHi ? 'आज की बुकिंग' : "Today's"}
          value={loading ? '—' : todayBookings.length}
          subtitle={isHi ? 'आज बुक किए गए' : 'Booked today'}
        />
        <ClayStatCard
          compact
          icon={<BarChart3 />}
          title={isHi ? 'कुल बुकिंग' : 'Lifetime'}
          value={loading ? '—' : totalBookingsCount}
          subtitle={isHi ? 'कुल कंसाइनमेंट' : 'Total bookings'}
        />
        <ClayStatCard
          compact
          icon={<CheckCircle2 />}
          title={isHi ? 'खाता स्थिति' : 'Status'}
          value={profile?.status || 'APPROVED'}
          subtitle={isHi ? 'सत्यापित पहुंच' : 'Verified access'}
        />
      </div>

      {/* Today's Dispatch Consignments */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm sm:text-base font-black text-bookify-maroon font-serif">
            {isHi ? 'आज के प्रेषण कंसाइनमेंट' : "Today's Dispatch Consignments"}
          </h2>
          <Link
            href="/customer/bookings"
            className="inline-flex items-center gap-1 text-xs font-bold text-bookify-maroon hover:underline shrink-0"
          >
            <span>{isHi ? 'पूरा रजिस्टर देखें' : 'Full Register'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Mobile Responsive Cards (< md) */}
        <div className="md:hidden space-y-2">
          {loading ? (
            <ClayCard variant="flat" className="!p-4 text-center text-xs text-stone-500">
              {isHi ? 'आज के कंसाइनमेंट लोड हो रहे हैं...' : "Loading today's consignments..."}
            </ClayCard>
          ) : todayBookings.length === 0 ? (
            <ClayCard variant="flat" className="!p-4 text-center text-xs text-stone-500">
              {isHi
                ? 'आज अभी तक कोई पार्सल बुक नहीं हुआ है। शुरू करने के लिए "पार्सल बुक करें" पर क्लिक करें।'
                : 'No consignments booked yet today. Click "Book Parcel" to begin.'}
            </ClayCard>
          ) : (
            todayBookings.map((b: any) => (
              <ClayCard
                key={b._id}
                variant="flat"
                className="!p-3 space-y-2 border-amber-200/80 bg-white"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-bold text-xs text-bookify-maroon truncate">
                    {b.bookingId}
                  </span>
                  <ClayBadge variant={getStatusBadgeVariant(b.status)}>{b.status}</ClayBadge>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-stone-800 truncate">
                      {b.receiverAddress?.contactPerson || '—'}
                    </p>
                    <p className="text-[11px] text-stone-500 inline-flex items-center gap-1 truncate max-w-full">
                      <MapPin className="w-3 h-3 shrink-0 text-amber-700" />
                      <span className="truncate">
                        {b.receiverAddress?.city} ({b.receiverAddress?.pincode})
                      </span>
                    </p>
                  </div>

                  <div className="flex flex-col items-end justify-between">
                    <span className="font-mono text-[11px] font-semibold text-stone-700 inline-flex items-center gap-1">
                      <Scale className="w-3 h-3 text-stone-400" />
                      {b.parcel?.actualWeightKg} kg
                    </span>
                    <Link
                      href={`/customer/shipment/${b._id || b.bookingId}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 hover:bg-amber-200 text-[11px] font-bold transition-colors"
                    >
                      <FileText className="w-3 h-3" />
                      <span>{isHi ? 'स्लिप' : 'View Slip'}</span>
                    </Link>
                  </div>
                </div>
              </ClayCard>
            ))
          )}
        </div>

        {/* Desktop Compact Table (>= md) */}
        <div className="hidden md:block">
          <ClayTable
            headers={
              isHi
                ? ['पार्सल / बैग आईडी', 'प्राप्तकर्ता', 'गंतव्य शहर', 'वजन (किग्रा)', 'स्थिति', 'शिपमेंट स्लिप']
                : ['Parcel / Bag ID', 'Receiver Name', 'Destination City', 'Weight (kg)', 'Status', 'Shipment Slip']
            }
          >
            {loading ? (
              <tr>
                <td colSpan={6} className="text-center py-8 text-xs text-stone-500">
                  {isHi ? 'आज के कंसाइनमेंट लोड हो रहे हैं...' : "Loading today's consignments..."}
                </td>
              </tr>
            ) : todayBookings.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-center py-8 text-xs text-stone-500">
                  {isHi
                    ? 'आज अभी तक कोई पार्सल बुक नहीं हुआ है। शुरू करने के लिए "पार्सल बुक करें" पर क्लिक करें।'
                    : 'No consignments booked yet today. Click "Book Parcel" to begin.'}
                </td>
              </tr>
            ) : (
              todayBookings.map((b: any) => (
                <tr key={b._id} className="hover:bg-amber-50/50 transition-colors">
                  <td className="px-3 py-2.5 font-mono font-bold text-xs text-bookify-maroon whitespace-nowrap">
                    {b.bookingId}
                  </td>
                  <td className="px-3 py-2.5 text-xs font-medium text-stone-800">
                    {b.receiverAddress?.contactPerson}
                  </td>
                  <td className="px-3 py-2.5 text-xs text-stone-600">
                    {b.receiverAddress?.city} ({b.receiverAddress?.pincode})
                  </td>
                  <td className="px-3 py-2.5 font-mono text-xs text-stone-700">
                    {b.parcel?.actualWeightKg} kg
                  </td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    <ClayBadge variant={getStatusBadgeVariant(b.status)}>{b.status}</ClayBadge>
                  </td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    <Link href={`/customer/shipment/${b._id || b.bookingId}`}>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-amber-100 text-amber-900 hover:bg-amber-200 transition-colors cursor-pointer">
                        <FileText className="w-3.5 h-3.5" />
                        <span>{isHi ? 'स्लिप देखें' : 'View Slip'}</span>
                      </span>
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </ClayTable>
        </div>
      </div>
    </div>
  );
}
