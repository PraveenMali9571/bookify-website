'use client';

import React from 'react';
import {
  IAdminCustomerBookingSummary,
  CustomerPriorityGroup,
} from '@bookify/shared-types';
import { ClayCard } from '@/components/ui/ClayCard';
import { ClayBadge } from '@/components/ui/ClayBadge';
import { ClayStatCard } from '@/components/ui/ClayStatCard';
import { ClayButton } from '@/components/ui/ClayButton';
import { CompactFilterBar } from './CompactFilterBar';
import {
  Calendar,
  Package,
  Clock,
  IndianRupee,
  Search,
  AlertTriangle,
  Users,
  SlidersHorizontal,
  Activity,
  Boxes,
} from 'lucide-react';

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
  P1: { label: 'P1 · Pickup', variant: 'maroon' },
  P2: { label: 'P2 · Today', variant: 'gold' },
  P3: { label: 'P3 · 7d', variant: 'green' },
  P4: { label: 'P4 · Older', variant: 'amber' },
  P5: { label: 'P5 · New', variant: 'slate' },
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
    <div className="space-y-3">
      {/* Compact Top KPIs: 3-col on mobile, 6-col single row on wide desktop */}
      <div className="grid grid-cols-3 lg:grid-cols-6 gap-2">
        <ClayStatCard
          compact
          icon={<Users />}
          title="Customers"
          value={kpis.totalRegisteredCustomers}
        />
        <ClayStatCard
          compact
          icon={<Activity />}
          title="Active Today"
          value={kpis.customersWithBookingsToday}
        />
        <ClayStatCard
          compact
          icon={<Package />}
          title="Today Book"
          value={kpis.todayTotalBookings}
        />
        <ClayStatCard
          compact
          icon={<Boxes />}
          title="Today Pcs"
          value={kpis.todayTotalParcels}
        />
        <ClayStatCard
          compact
          icon={<Clock />}
          title="Pickup Due"
          value={kpis.totalPendingPickups}
          subtitle={`${kpis.customersWithPendingPickups} cust`}
        />
        <ClayStatCard
          compact
          icon={<IndianRupee />}
          title="Known Due"
          value={`₹${kpis.knownOutstandingAmountInr.toLocaleString('en-IN')}`}
          subtitle={
            kpis.recordsRequiringReconciliation > 0
              ? `${kpis.recordsRequiringReconciliation} reconcile`
              : undefined
          }
        />
      </div>

      {/* Persistent Icon-Based Filter Toolbar */}
      <CompactFilterBar
        searchValue={search}
        searchPlaceholder="Name, BK-CUS ID, Code, Mobile..."
        onSearchChange={onSearchChange}
        onRefresh={onRefresh}
        onResetAll={() => {
          onSearchChange('');
          onOperationalFilterChange('ALL');
          onCustomerStatusChange('');
        }}
        filters={[
          {
            id: 'priority',
            label: 'Priority',
            value: operationalFilter,
            defaultValue: 'ALL',
            icon: <SlidersHorizontal />,
            onChange: onOperationalFilterChange,
            options: [
              { value: 'ALL', label: 'All (Global Priority P1–P5)' },
              { value: 'PENDING_PICKUP', label: 'Pending Pickups (P1)' },
              { value: 'TODAY', label: "Today's Bookings (P2)" },
              { value: 'RECENT', label: 'Recently Active (7 Days)' },
              { value: 'OUTSTANDING_PAYMENT', label: 'Outstanding Payments' },
              { value: 'RECONCILIATION_REQUIRED', label: 'Reconciliation Required' },
              { value: 'NO_BOOKINGS', label: 'No Bookings Yet (P5)' },
            ],
          },
          {
            id: 'accountStatus',
            label: 'Status',
            value: customerStatus,
            defaultValue: '',
            icon: <Users />,
            onChange: onCustomerStatusChange,
            options: [
              { value: '', label: 'All Account Statuses' },
              { value: 'APPROVED', label: 'Approved' },
              { value: 'PENDING_APPROVAL', label: 'Pending Approval' },
              { value: 'SUSPENDED', label: 'Suspended' },
              { value: 'REJECTED', label: 'Rejected' },
            ],
          },
        ]}
      />

      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
          {error}
        </div>
      )}

      {/* High-Density Customer Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="h-36 rounded-clay bg-bookify-cream-light border border-amber-200/60 animate-pulse"
            />
          ))}
        </div>
      ) : customers.length === 0 ? (
        <ClayCard variant="flat" className="p-8 text-center space-y-1.5">
          <Search className="w-6 h-6 text-bookify-gold mx-auto" />
          <p className="text-sm font-bold text-bookify-maroon">
            No registered customers match
          </p>
        </ClayCard>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {customers.map((c) => {
            const pMeta = PRIORITY_META[c.priorityGroup];
            const needsReconciliation =
              c.unknownPickupCount > 0 || c.unknownPaymentCount > 0 || c.missingChargeCount > 0;

            return (
              <ClayCard
                key={c._id}
                variant="raised"
                className="!p-3.5 flex flex-col justify-between gap-2.5 hover:border-bookify-gold transition-all"
              >
                <div className="space-y-2">
                  {/* Top: Name + Priority */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3
                        className="text-sm font-black text-bookify-maroon truncate"
                        title={c.fullName}
                      >
                        {c.fullName}
                      </h3>
                      <p className="text-[11px] font-mono text-stone-500 truncate">
                        {c.customerId || 'Pending ID'}
                        {c.customerCode ? ` · ${c.customerCode}` : ''}
                      </p>
                    </div>
                    <ClayBadge variant={pMeta.variant}>{pMeta.label}</ClayBadge>
                  </div>

                  {/* Compact 2x2 Metrics */}
                  <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[11px] bg-bookify-cream/70 px-2.5 py-2 rounded-lg border border-amber-200/60">
                    <div className="truncate">
                      <span className="text-stone-500">Today:</span>{' '}
                      <strong className="font-mono text-bookify-brown">
                        {c.todayBookingsCount}
                      </strong>{' '}
                      <span className="text-stone-400">({c.todayParcelsCount}p)</span>
                    </div>
                    <div className="truncate">
                      <span className="text-stone-500">Pickup:</span>{' '}
                      <strong
                        className={`font-mono ${
                          c.pendingPickupCount > 0 ? 'text-bookify-maroon' : 'text-stone-700'
                        }`}
                      >
                        {c.pendingPickupCount} due
                      </strong>
                    </div>
                    <div className="truncate">
                      <span className="text-stone-500">Due:</span>{' '}
                      <strong className="font-mono text-emerald-800">
                        {c.knownOutstandingAmountInr > 0
                          ? `₹${c.knownOutstandingAmountInr.toLocaleString('en-IN')}`
                          : c.pendingPaymentCount > 0
                          ? `${c.pendingPaymentCount} unpaid`
                          : '—'}
                      </strong>
                    </div>
                    <div className="truncate">
                      <span className="text-stone-500">Total:</span>{' '}
                      <strong className="font-mono text-stone-700">
                        {c.totalBookingsCount}
                      </strong>
                    </div>
                  </div>
                </div>

                {/* Compact Footer */}
                <div className="pt-2 border-t border-amber-200/60 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <ClayBadge
                      variant={
                        c.status === 'APPROVED'
                          ? 'green'
                          : c.status === 'PENDING_APPROVAL'
                          ? 'amber'
                          : 'maroon'
                      }
                    >
                      {c.status === 'APPROVED' ? 'ACTIVE' : c.status}
                    </ClayBadge>
                    {needsReconciliation && (
                      <span
                        title={`${c.unknownPickupCount + c.unknownPaymentCount} legacy state(s), ${c.missingChargeCount} missing charge(s)`}
                        className="text-amber-700 shrink-0"
                      >
                        <AlertTriangle className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </div>

                  <ClayButton
                    variant="primary"
                    size="sm"
                    onClick={() => onSelectCustomer(c)}
                    className="!px-2.5 !py-1.5 text-xs flex items-center gap-1 shrink-0"
                    aria-label={`Open booking calendar for ${c.fullName}`}
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Calendar</span>
                  </ClayButton>
                </div>
              </ClayCard>
            );
          })}
        </div>
      )}

      {/* Compact Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-1 text-xs text-stone-600">
          <span>
            Page <strong>{page}</strong> / <strong>{totalPages}</strong> ({total})
          </span>
          <div className="flex items-center gap-1.5">
            <ClayButton
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
            >
              Prev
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
