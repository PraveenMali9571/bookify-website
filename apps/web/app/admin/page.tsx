'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ClayStatCard } from '../../components/ui/ClayStatCard';
import { ClayCard } from '../../components/ui/ClayCard';
import { ClayButton } from '../../components/ui/ClayButton';
import { adminGetBookings, adminGetLeads, adminGetRates } from '../../lib/api';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState({
    pendingBookings: 0,
    totalBookings: 0,
    totalLeads: 0,
    activeRates: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('bookify_admin_token') || '';
    if (!token) return;

    Promise.all([
      adminGetBookings(token, { status: 'PENDING_REVIEW' }).catch(() => ({ data: { total: 0 } })),
      adminGetBookings(token).catch(() => ({ data: { total: 0 } })),
      adminGetLeads(token).catch(() => ({ data: [] })),
      adminGetRates(token).catch(() => ({ data: [] })),
    ])
      .then(([pendingRes, totalRes, leadsRes, ratesRes]) => {
        setStats({
          pendingBookings: pendingRes.data?.total || 0,
          totalBookings: totalRes.data?.total || 0,
          totalLeads: leadsRes.data?.length || 0,
          activeRates: ratesRes.data?.length || 0,
        });
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-8">
      <div className="text-center">
        <h1 className="text-3xl font-black text-bookify-maroon font-serif text-center">
          Operations Overview & Control Desk
        </h1>
        <p className="text-sm text-stone-600 mt-1 text-center">
          Udaipur Logistics Hub • Real-time booking requests, lead dispatch, and confidential tariff controls.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <ClayStatCard
          title="Pending Review"
          value={loading ? '...' : stats.pendingBookings}
          subtitle="New customer booking requests"
          icon="⏳"
        />
        <ClayStatCard
          title="Total Bookings"
          value={loading ? '...' : stats.totalBookings}
          subtitle="All recorded consignments"
          icon="📦"
        />
        <ClayStatCard
          title="Customer Leads"
          value={loading ? '...' : stats.totalLeads}
          subtitle="Connect inquiries & popups"
          icon="👥"
        />
        <ClayStatCard
          title="Active Rate Slabs"
          value={loading ? '...' : stats.activeRates}
          subtitle="Internal pricing matrix"
          icon="📈"
        />
      </div>

      {/* Quick Action Panels */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <ClayCard variant="raised" className="space-y-4 p-6">
          <h3 className="text-xl font-bold text-bookify-maroon">Booking Pipeline</h3>
          <p className="text-sm text-stone-600">
            Review incoming online parcel booking requests. Check PIN code serviceability, assign carriers, approve or reject shipments.
          </p>
          <div className="pt-2">
            <Link href="/admin/bookings">
              <ClayButton variant="primary" size="md">
                Manage Bookings →
              </ClayButton>
            </Link>
          </div>
        </ClayCard>

        <ClayCard variant="raised" className="space-y-4 p-6 border-2 border-bookify-gold/60">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold text-bookify-maroon">Private Pricing Engine</h3>
            <span className="text-[10px] uppercase font-bold bg-amber-200 text-amber-900 px-2 py-0.5 rounded">
              Confidential
            </span>
          </div>
          <p className="text-sm text-stone-600">
            Configure internal retail rate rules, weight slabs, and calculate volumetric pricing using the internal divisor formula.
          </p>
          <div className="pt-2 flex gap-3">
            <Link href="/admin/pricing/rate-chart">
              <ClayButton variant="gold" size="sm">
                Rate Chart
              </ClayButton>
            </Link>
            <Link href="/admin/pricing/calculator">
              <ClayButton variant="outline" size="sm">
                Volumetric Calculator
              </ClayButton>
            </Link>
          </div>
        </ClayCard>
      </div>
    </div>
  );
}

