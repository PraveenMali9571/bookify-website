'use client';

import React from 'react';
import {
  IAdminCustomerBookingSummary,
  CustomerPriorityGroup,
} from '@bookify/shared-types';
import { ClayCard } from '@/components/ui/ClayCard';
import { ClayBadge } from '@/components/ui/ClayBadge';
import { ClayStatCard } from '@/components/ui/ClayStatCard';
import { ClayInput } from '@/components/ui/ClayInput';
import { ClaySelect } from '@/components/ui/ClaySelect';
import { ClayButton } from '@/components/ui/ClayButton';
import { Calendar, Package, Clock, IndianRupee, Search, RefreshCw, AlertTriangle } from 'lucide-react';

interface CustomerCardsViewProps {
  customers: IAdminCustomerBookingSummary[];
  kpis: {
    totalRegisteredCustomers: number;
    customersWithBookingsToday: number;
    todayTotalBookings: number;
    todayTotalParcels: number;
    customersWithPendingPickups: number;
    totalPendingPickups: number;
    knownOutstandingAmountInr: number;
    recordsRequiringReconciliation: number;
  };
  loading: boolean;
  error: string;
  search: string;
  onSearchChange: (val: string) => void;
  customerStatus: string;
  onCustomerStatusChange: (val: string) => void;
  operationalFilter: string;
  onOperationalFilterChange: (val: string) => void;
  page: number;
  totalPages: number;
  total: number;
  onPageChange: (page: number) => void;
  onSelectCustomer: (customer: IAdminCustomerBookingSummary) => void;
  onRefresh: () => void;
}

const PRIORITY_META: Record<
  CustomerPriorityGroup,
  { label: string; variant: 'maroon' | 'gold' | 'green' | 'amber' | 'slate' }
> = {
  P1: { label: 'P1 · Pending Pickup', variant: 'maroon' },
  P2: { label: 'P2 · Active Today', variant: 'gold' },
  P3: { label: 'P3 · Recent (7d)', variant: 'green' },
  P4: { label: 'P4 · Older History', variant: 'amber' },
  P5: { label: 'P5 · No Bookings', variant: 'slate' },
};

export function CustomerCardsView({
  customers,
  kpis,
  loading,
  error,
  search,
  onSearchChange,
  customerStatus,
  onCustomerStatusChange,
  operationalFilter,
  onOperationalFilterChange,
  page,
  totalPages,
  total,
  onPageChange,
  onSelectCustomer,
  onRefresh,
}: CustomerCardsViewProps) {
  return (
    <div className="space-y-6">
      {/* Operational KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <ClayStatCard
          title="Registered Customers"
          value={kpis.totalRegisteredCustomers}
          subtitle={`${kpis.customersWithBookingsToday} active today`}
        />
        <ClayStatCard
          title="Today's Bookings"
          value={kpis.todayTotalBookings}
          subtitle={`${kpis.todayTotalParcels} total parcels today`}
        />
        <ClayStatCard
          title="Pending Pickups"
          value={kpis.totalPendingPickups}
          subtitle={`Across ${kpis.customersWithPendingPickups} customer(s)`}
        />
        <ClayStatCard
          title="Known Outstanding"
          value={`₹${kpis.knownOutstandingAmountInr.toLocaleString('en-IN')}`}
          subtitle={
            kpis.recordsRequiringReconciliation > 0
              ? `${kpis.recordsRequiringReconciliation} record(s) need reconciliation`
              : 'All charges & states recorded'
          }
        />
      </div>

      {/* Search & Filter Bar */}
      <ClayCard variant="flat" className="p-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-5 relative">
            <ClayInput
              label="Search Registered Customer"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Name, BK-CUS ID, Customer Code, or Mobile..."
            />
          </div>

          <div className="md:col-span-3">
            <ClaySelect
              label="Operational Priority"
              value={operationalFilter}
              onChange={(e) => onOperationalFilterChange(e.target.value)}
              options={[
                { value: 'ALL', label: 'All (Global Priority P1–P5)' },
                { value: 'PENDING_PICKUP', label: 'Pending Pickups (P1)' },
                { value: 'TODAY', label: "Today's Bookings (P2)" },
                { value: 'RECENT', label: 'Recently Active (7 Days)' },
                { value: 'OUTSTANDING_PAYMENT', label: 'Outstanding Payments' },
                { value: 'RECONCILIATION_REQUIRED', label: 'Reconciliation Required' },
                { value: 'NO_BOOKINGS', label: 'No Bookings Yet (P5)' },
              ]}
            />
          </div>

          <div className="md:col-span-2">
            <ClaySelect
              label="Account Status"
              value={customerStatus}
              onChange={(e) => onCustomerStatusChange(e.target.value)}
              options={[
                { value: '', label: 'All Statuses' },
                { value: 'APPROVED', label: 'Approved' },
                { value: 'PENDING_APPROVAL', label: 'Pending Approval' },
                { value: 'SUSPENDED', label: 'Suspended' },
                { value: 'REJECTED', label: 'Rejected' },
              ]}
            />
          </div>

          <div className="md:col-span-2 flex justify-end">
            <ClayButton
              variant="outline"
              size="sm"
              onClick={onRefresh}
              className="w-full flex items-center justify-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh
            </ClayButton>
          </div>
        </div>
      </ClayCard>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
          {error}
        </div>
      )}

      {/* Customer Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-48 rounded-clay bg-bookify-cream-light border border-amber-200/60 animate-pulse"
            />
          ))}
        </div>
      ) : customers.length === 0 ? (
        <ClayCard variant="flat" className="p-10 text-center space-y-2">
          <Search className="w-8 h-8 text-bookify-gold mx-auto" />
          <p className="text-sm font-bold text-bookify-maroon">
            No registered customers match your filters
          </p>
          <p className="text-xs text-stone-500">
            Try clearing the search query or switching operational filters.
          </p>
        </ClayCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {customers.map((c) => {
            const pMeta = PRIORITY_META[c.priorityGroup];
            const needsReconciliation =
              c.unknownPickupCount > 0 || c.unknownPaymentCount > 0 || c.missingChargeCount > 0;

            return (
              <ClayCard
                key={c._id}
                variant="raised"
                className="p-5 flex flex-col justify-between gap-4 hover:border-bookify-gold transition-all"
              >
                <div className="space-y-3">
                  {/* Top Row: Name + Priority */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-base font-black text-bookify-maroon truncate">
                        {c.fullName}
                      </h3>
                      <p className="text-[11px] font-mono text-stone-600">
                        {c.customerId || 'Unassigned ID'}
                        {c.customerCode ? ` · ${c.customerCode}` : ''}
                      </p>
                    </div>
                    <ClayBadge variant={pMeta.variant}>{pMeta.label}</ClayBadge>
                  </div>

                  {/* Account Status & Registered Timestamp */}
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-stone-500">
                    <ClayBadge
                      variant={
                        c.status === 'APPROVED'
                          ? 'green'
                          : c.status === 'PENDING_APPROVAL'
                          ? 'amber'
                          : 'maroon'
                      }
                    >
                      {c.status}
                    </ClayBadge>
                    <span>
                      Joined {new Date(c.createdAt).toLocaleDateString('en-IN')}
                    </span>
                  </div>

                  {/* Operational Metrics Grid */}
                  <div className="grid grid-cols-2 gap-2 text-xs bg-bookify-cream/70 p-3 rounded-xl border border-amber-200/70">
                    <div className="flex items-center gap-1.5">
                      <Package className="w-3.5 h-3.5 text-bookify-maroon shrink-0" />
                      <span>
                        Today: <strong>{c.todayBookingsCount}</strong> ({c.todayParcelsCount} pcs)
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                      <span>
                        Pending Pickup: <strong>{c.pendingPickupCount}</strong>
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <IndianRupee className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                      <span>
                        {c.knownOutstandingAmountInr > 0
                          ? `Due: ₹${c.knownOutstandingAmountInr.toLocaleString('en-IN')}`
                          : c.pendingPaymentCount > 0
                          ? `${c.pendingPaymentCount} unpaid`
                          : 'No known dues'}
                      </span>
                    </div>
                    <div className="text-stone-600 truncate">
                      Total: <strong>{c.totalBookingsCount}</strong> ({c.totalParcelsCount} pcs)
                    </div>
                  </div>

                  {needsReconciliation && (
                    <div className="flex items-center gap-1.5 text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        Reconcile: {c.unknownPickupCount + c.unknownPaymentCount} legacy state(s),{' '}
                        {c.missingChargeCount} missing charge(s)
                      </span>
                    </div>
                  )}
                </div>

                {/* Footer: Latest Activity + Action */}
                <div className="pt-2 border-t border-amber-200/70 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-stone-500">
                    {c.latestBookingAt
                      ? `Latest: ${new Date(c.latestBookingAt).toLocaleDateString('en-IN')}`
                      : 'No booking activity yet'}
                  </span>
                  <ClayButton
                    variant="primary"
                    size="sm"
                    onClick={() => onSelectCustomer(c)}
                    className="flex items-center gap-1.5"
                    aria-label={`Open booking calendar for ${c.fullName}`}
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    Open Calendar
                  </ClayButton>
                </div>
              </ClayCard>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2 text-xs text-stone-600">
          <span>
            Showing page <strong>{page}</strong> of <strong>{totalPages}</strong> ({total} customers)
          </span>
          <div className="flex items-center gap-2">
            <ClayButton
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
            >
              Previous
            </ClayButton>
            <ClayButton
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
            >
              Next
            </ClayButton>
          </div>
        </div>
      )}
    </div>
  );
}
