'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ClayStatCard } from '../../components/ui/ClayStatCard';
import { ClayCard } from '../../components/ui/ClayCard';
import { ClayButton } from '../../components/ui/ClayButton';
import { adminGetBookings, adminGetLeads, adminGetRates } from '../../lib/api';
import { Clock, Package, Users, TrendingUp, RefreshCw, ArrowRight } from 'lucide-react';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState({
    pendingBookings: 0,
    totalBookings: 0,
    totalLeads: 0,
    activeRates: 0,
  });
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(() => {
    const token = localStorage.getItem('bookify_admin_token') || '';
    if (!token) return;

    setLoading(true);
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

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  return (
    <div className="space-y-4">
      {/* Compact Header */}
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-lg sm:text-xl font-black text-bookify-maroon font-serif">
          Dashboard
        </h1>
        <button
          type="button"
          onClick={loadDashboard}
          aria-label="Refresh dashboard"
          title="Refresh dashboard"
          className="min-h-[36px] min-w-[36px] px-2.5 rounded-lg border border-amber-200 bg-white text-bookify-brown hover:bg-amber-50 inline-flex items-center gap-1.5 text-xs font-bold"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span className="hidden sm:inline">Refresh</span>
        </button>
      </div>

      {/* Compact Top KPIs: 2-col narrow / 4-col desktop */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <ClayStatCard
          compact
          icon={<Clock />}
          title="Pending Review"
          value={loading ? '—' : stats.pendingBookings}
          subtitle="Awaiting review"
        />
        <ClayStatCard
          compact
          icon={<Package />}
          title="Total Bookings"
          value={loading ? '—' : stats.totalBookings}
          subtitle="All consignments"
        />
        <ClayStatCard
          compact
          icon={<Users />}
          title="Leads"
          value={loading ? '—' : stats.totalLeads}
          subtitle="Inquiries & popups"
        />
        <ClayStatCard
          compact
          icon={<TrendingUp />}
          title="Rate Slabs"
          value={loading ? '—' : stats.activeRates}
          subtitle="Pricing rules"
        />
      </div>

      {/* Symmetrical Operational Action Panels */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <ClayCard variant="raised" className="!p-4 flex flex-col justify-between gap-3 h-full">
          <div className="space-y-1.5">
            <h2 className="text-base font-black text-bookify-maroon">
              Booking & Customer Operations
            </h2>
            <p className="text-xs text-stone-600">
              Manage customer-centric bookings, daily pickups, payments, and registration approvals.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            <Link href="/admin/bookings">
              <ClayButton variant="primary" size="sm" className="inline-flex items-center gap-1">
                <span>Bookings</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </ClayButton>
            </Link>
            <Link href="/admin/customers">
              <ClayButton variant="outline" size="sm">
                Customers
              </ClayButton>
            </Link>
          </div>
        </ClayCard>

        <ClayCard
          variant="raised"
          className="!p-4 flex flex-col justify-between gap-3 h-full border border-bookify-gold/60"
        >
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-black text-bookify-maroon">Private Pricing Engine</h2>
              <span className="text-[10px] uppercase font-bold bg-amber-100 text-amber-900 border border-amber-300 px-2 py-0.5 rounded">
                Internal
              </span>
            </div>
            <p className="text-xs text-stone-600">
              Configure internal retail rate slabs and compute volumetric parcel pricing.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            <Link href="/admin/pricing/rate-chart">
              <ClayButton variant="gold" size="sm">
                Rate Chart
              </ClayButton>
            </Link>
            <Link href="/admin/pricing/calculator">
              <ClayButton variant="outline" size="sm">
                Price Calculator
              </ClayButton>
            </Link>
          </div>
        </ClayCard>
      </div>
    </div>
  );
}
