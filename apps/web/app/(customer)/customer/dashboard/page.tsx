'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ClayBadge } from '@/components/ui/ClayBadge';
import { ClayTable } from '@/components/ui/ClayTable';
import { customerGetProfile, customerGetTodayBookings, customerGetBookings } from '@/lib/api';

export default function CustomerDashboardPage() {
  const [profile, setProfile] = useState<any>(null);
  const [todayBookings, setTodayBookings] = useState<any[]>([]);
  const [totalBookingsCount, setTotalBookingsCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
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
    <div className="space-y-4 sm:space-y-6">
      {/* KPI Cards - 3 Boxes Horizontally Aligned and Responsive */}
      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        {/* Box 1: Today's Bookings */}
        <div className="bg-white rounded-2xl border border-amber-200/90 shadow-sm p-2 sm:p-4 flex flex-col items-center justify-center text-center">
          <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-sm sm:text-lg mb-1">
            📦
          </div>
          <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-stone-500 leading-tight">
            Today's
          </p>
          <p className="text-base sm:text-2xl font-black text-bookify-maroon mt-0.5">
            {loading ? '...' : todayBookings.length}
          </p>
          <p className="text-[10px] text-stone-400 hidden sm:block mt-0.5">
            Booked today
          </p>
        </div>

        {/* Box 2: Total Lifetime Bookings */}
        <div className="bg-white rounded-2xl border border-amber-200/90 shadow-sm p-2 sm:p-4 flex flex-col items-center justify-center text-center">
          <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-sm sm:text-lg mb-1">
            📊
          </div>
          <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-stone-500 leading-tight">
            Lifetime
          </p>
          <p className="text-base sm:text-2xl font-black text-bookify-maroon mt-0.5">
            {loading ? '...' : totalBookingsCount}
          </p>
          <p className="text-[10px] text-stone-400 hidden sm:block mt-0.5">
            Total bookings
          </p>
        </div>

        {/* Box 3: Account Status */}
        <div className="bg-white rounded-2xl border border-amber-200/90 shadow-sm p-2 sm:p-4 flex flex-col items-center justify-center text-center">
          <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center text-xs sm:text-base font-bold mb-1">
            ✓
          </div>
          <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-stone-500 leading-tight">
            Status
          </p>
          <p className="text-[11px] sm:text-sm font-black text-emerald-700 mt-1 uppercase tracking-wide">
            {profile?.status || 'APPROVED'}
          </p>
          <p className="text-[10px] text-stone-400 hidden sm:block mt-0.5">
            Verified access
          </p>
        </div>
      </div>

      {/* Today's Dispatch Consignments Overview Table */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h2 className="text-sm sm:text-lg font-black text-bookify-maroon font-serif">
            Today's Dispatch Consignments
          </h2>
          <div className="flex items-center gap-2">
            <Link
              href="/customer/book"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-bookify-maroon hover:bg-[#5A0017] text-white text-xs font-bold shadow-sm transition-all active:scale-95"
            >
              + Book Parcel
            </Link>
            <Link
              href="/customer/bookings"
              className="text-xs font-bold text-bookify-maroon hover:underline hidden sm:inline"
            >
              View Full Register →
            </Link>
          </div>
        </div>

        <ClayTable headers={['Parcel / Bag ID', 'Receiver Name', 'Destination City', 'Weight (kg)', 'Status', 'Shipment Slip']}>
          {loading ? (
            <tr>
              <td colSpan={6} className="text-center py-8 text-xs text-stone-500">
                Loading today's consignments...
              </td>
            </tr>
          ) : todayBookings.length === 0 ? (
            <tr>
              <td colSpan={6} className="text-center py-8 text-xs text-stone-500">
                No consignments booked yet today. Click "+ Book Parcel" to begin.
              </td>
            </tr>
          ) : (
            todayBookings.map((b: any) => (
              <tr key={b._id} className="hover:bg-amber-50/50 transition-colors">
                <td className="px-5 py-3.5 font-mono font-bold text-xs text-bookify-maroon whitespace-nowrap">
                  {b.bookingId}
                </td>
                <td className="px-5 py-3.5 text-xs font-medium text-stone-800">
                  {b.receiverAddress?.contactPerson}
                </td>
                <td className="px-5 py-3.5 text-xs text-stone-600">
                  {b.receiverAddress?.city} ({b.receiverAddress?.pincode})
                </td>
                <td className="px-5 py-3.5 font-mono text-xs text-stone-700">
                  {b.parcel?.actualWeightKg} kg
                </td>
                <td className="px-5 py-3.5 whitespace-nowrap">
                  <ClayBadge variant={getStatusBadgeVariant(b.status)}>{b.status}</ClayBadge>
                </td>
                <td className="px-5 py-3.5 whitespace-nowrap">
                  <Link href={`/customer/shipment/${b._id || b.bookingId}`}>
                    <span className="px-2.5 py-1 text-xs font-semibold rounded bg-amber-100 text-amber-900 hover:bg-amber-200 transition-colors cursor-pointer inline-block">
                      📄 View Slip
                    </span>
                  </Link>
                </td>
              </tr>
            ))
          )}
        </ClayTable>
      </div>
    </div>
  );
}
