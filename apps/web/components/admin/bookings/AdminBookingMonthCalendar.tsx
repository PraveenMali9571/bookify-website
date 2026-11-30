'use client';

import React, { useMemo, useState } from 'react';
import { IAdminCalendarDaySummary } from '@bookify/shared-types';
import { ClayCard } from '@/components/ui/ClayCard';
import { ClayBadge } from '@/components/ui/ClayBadge';
import { ClayButton } from '@/components/ui/ClayButton';
import {
  buildMonthCalendarGrid,
  formatMonthTitle,
  getCurrentIstMonthKey,
  getTodayIstDateKey,
  shiftMonthKey,
} from './calendarUtils';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';

interface AdminBookingMonthCalendarProps {
  customer: {
    _id: string;
    fullName: string;
    customerId?: string;
    customerCode?: string;
    status?: string;
  };
  month: string;
  selectedDate: string;
  days: IAdminCalendarDaySummary[];
  loading: boolean;
  onBackToCustomers: () => void;
  onMonthChange: (newMonth: string) => void;
  onSelectDate: (dateKey: string) => void;
  onQuickFilterChange?: (filter: { pickup?: string; payment?: string }) => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function AdminBookingMonthCalendar({
  customer,
  month,
  selectedDate,
  days,
  loading,
  onBackToCustomers,
  onMonthChange,
  onSelectDate,
}: AdminBookingMonthCalendarProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [pickupFilter, setPickupFilter] = useState<'ALL' | 'PENDING' | 'COMPLETED'>('ALL');
  const [paymentFilter, setPaymentFilter] = useState<'ALL' | 'PENDING' | 'UNKNOWN'>('ALL');

  const todayIst = useMemo(() => getTodayIstDateKey(), []);
  const cells = useMemo(() => buildMonthCalendarGrid(month), [month]);

  const dayMap = useMemo(() => {
    const map = new Map<string, IAdminCalendarDaySummary>();
    for (const d of days) {
      map.set(d.dateKey, d);
    }
    return map;
  }, [days]);

  const monthlyTotals = useMemo(() => {
    let bookings = 0;
    let parcels = 0;
    let pendingPickups = 0;
    let pendingPayments = 0;
    for (const d of days) {
      if (!d.dateKey.startsWith(month)) continue;
      bookings += d.bookingCount;
      parcels += d.parcelCount;
      pendingPickups += d.pendingPickupCount;
      pendingPayments += d.pendingPaymentCount;
    }
    return { bookings, parcels, pendingPickups, pendingPayments };
  }, [days, month]);

  const handleCellKeyDown = (e: React.KeyboardEvent, idx: number, dateKey: string) => {
    let targetIdx = -1;
    if (e.key === 'ArrowRight') targetIdx = idx + 1;
    else if (e.key === 'ArrowLeft') targetIdx = idx - 1;
    else if (e.key === 'ArrowDown') targetIdx = idx + 7;
    else if (e.key === 'ArrowUp') targetIdx = idx - 7;
    else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelectDate(dateKey);
      return;
    }

    if (targetIdx >= 0 && targetIdx < cells.length) {
      e.preventDefault();
      const targetKey = cells[targetIdx].dateKey;
      const el = document.querySelector<HTMLButtonElement>(
        `[data-calendar-date="${targetKey}"]`
      );
      el?.focus();
    }
  };

  return (
    <div className="space-y-4">
      {/* Google Calendar-inspired Header in Bookify Theme */}
      <ClayCard variant="flat" className="p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 sm:gap-3">
            <ClayButton
              variant="ghost"
              size="sm"
              onClick={onBackToCustomers}
              className="flex items-center gap-1"
            >
              <ArrowLeft className="w-4 h-4" />
              Customers
            </ClayButton>

            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              className="p-2 rounded-xl border border-amber-200 bg-bookify-cream-light text-bookify-maroon hover:bg-amber-100 transition-colors"
              aria-label={sidebarOpen ? 'Collapse calendar sidebar' : 'Expand calendar sidebar'}
              title={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
            >
              {sidebarOpen ? (
                <PanelLeftClose className="w-4 h-4" />
              ) : (
                <PanelLeftOpen className="w-4 h-4" />
              )}
            </button>

            <div>
              <h2 className="text-base sm:text-lg font-black text-bookify-maroon font-serif">
                {customer.fullName}
              </h2>
              <p className="text-[11px] font-mono text-stone-500">
                {customer.customerId || customer._id}
                {customer.customerCode ? ` · ${customer.customerCode}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <ClayButton
              variant="outline"
              size="sm"
              onClick={() => {
                onMonthChange(getCurrentIstMonthKey());
                onSelectDate(todayIst);
              }}
            >
              Today
            </ClayButton>

            <div className="flex items-center rounded-xl border border-amber-200 bg-white overflow-hidden">
              <button
                type="button"
                onClick={() => onMonthChange(shiftMonthKey(month, -1))}
                className="p-1.5 hover:bg-amber-50 text-bookify-maroon"
                aria-label="Previous month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-3 text-xs sm:text-sm font-bold text-bookify-brown min-w-[130px] text-center">
                {formatMonthTitle(month)}
              </span>
              <button
                type="button"
                onClick={() => onMonthChange(shiftMonthKey(month, 1))}
                className="p-1.5 hover:bg-amber-50 text-bookify-maroon"
                aria-label="Next month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <ClayBadge variant="gold">Month View</ClayBadge>
          </div>
        </div>
      </ClayCard>

      {/* Main Split: Collapsible Sidebar + 7-Column Month Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {sidebarOpen && (
          <div className="lg:col-span-3 space-y-4">
            {/* Mini Month Calendar */}
            <ClayCard variant="flat" className="p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-bookify-maroon">
                  {formatMonthTitle(month)}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onMonthChange(shiftMonthKey(month, -1))}
                    className="p-1 rounded hover:bg-amber-100 text-bookify-brown"
                    aria-label="Mini calendar previous month"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onMonthChange(shiftMonthKey(month, 1))}
                    className="p-1 rounded hover:bg-amber-100 text-bookify-brown"
                    aria-label="Mini calendar next month"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-stone-400">
                {WEEKDAYS.map((w) => (
                  <div key={w}>{w[0]}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1 text-center text-[11px]">
                {cells.map((cell) => {
                  const summary = dayMap.get(cell.dateKey);
                  const isSelected = cell.dateKey === selectedDate;
                  const isToday = cell.dateKey === todayIst;
                  return (
                    <button
                      key={cell.dateKey}
                      type="button"
                      onClick={() => {
                        if (!cell.inCurrentMonth) {
                          onMonthChange(cell.dateKey.slice(0, 7));
                        }
                        onSelectDate(cell.dateKey);
                      }}
                      className={`h-7 rounded-lg font-semibold transition-colors relative ${
                        isSelected
                          ? 'bg-bookify-maroon text-white'
                          : isToday
                          ? 'bg-bookify-gold/30 text-bookify-maroon font-black'
                          : cell.inCurrentMonth
                          ? 'text-bookify-brown hover:bg-amber-100'
                          : 'text-stone-300 hover:bg-stone-100'
                      }`}
                    >
                      {cell.dayNumber}
                      {summary && summary.bookingCount > 0 && !isSelected && (
                        <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-bookify-maroon" />
                      )}
                    </button>
                  );
                })}
              </div>
            </ClayCard>

            {/* Monthly Summary */}
            <ClayCard variant="flat" className="p-3.5 space-y-2 text-xs">
              <p className="text-[11px] font-black uppercase tracking-wider text-bookify-maroon">
                Monthly Summary
              </p>
              <div className="flex justify-between">
                <span className="text-stone-600">Total Bookings</span>
                <strong className="font-mono">{monthlyTotals.bookings}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-600">Total Parcels</span>
                <strong className="font-mono">{monthlyTotals.parcels}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-600">Pending Pickups</span>
                <strong className="font-mono text-bookify-maroon">
                  {monthlyTotals.pendingPickups}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-600">Pending Payments</span>
                <strong className="font-mono text-amber-800">
                  {monthlyTotals.pendingPayments}
                </strong>
              </div>
            </ClayCard>

            {/* Calendar Highlight Filters & Legend */}
            <ClayCard variant="flat" className="p-3.5 space-y-3 text-xs">
              <p className="text-[11px] font-black uppercase tracking-wider text-bookify-maroon">
                Highlight Filter
              </p>
              <div className="space-y-2">
                <select
                  value={pickupFilter}
                  onChange={(e) => setPickupFilter(e.target.value as any)}
                  className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-amber-200 bg-white"
                  aria-label="Filter calendar by pickup status"
                >
                  <option value="ALL">All Pickups</option>
                  <option value="PENDING">Dates with Pending Pickups</option>
                  <option value="COMPLETED">Dates with Completed Pickups</option>
                </select>
                <select
                  value={paymentFilter}
                  onChange={(e) => setPaymentFilter(e.target.value as any)}
                  className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-amber-200 bg-white"
                  aria-label="Filter calendar by payment status"
                >
                  <option value="ALL">All Payments</option>
                  <option value="PENDING">Dates with Unpaid Bookings</option>
                  <option value="UNKNOWN">Dates with Unknown Payment</option>
                </select>
              </div>
              <div className="pt-2 border-t border-amber-100 space-y-1 text-[11px] text-stone-600">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-bookify-maroon inline-block" />
                  <span>Bookings / Pending Pickup</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-bookify-gold inline-block" />
                  <span>Pending Payment</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-stone-400 inline-block" />
                  <span>Historical Unknown State</span>
                </div>
              </div>
            </ClayCard>
          </div>
        )}

        {/* Main 7-Column Month Grid */}
        <div className={sidebarOpen ? 'lg:col-span-9' : 'lg:col-span-12'}>
          <ClayCard variant="flat" className="p-0 overflow-hidden">
            {/* Weekday Headers */}
            <div className="grid grid-cols-7 bg-bookify-cream border-b border-amber-200 text-center text-[11px] font-black uppercase tracking-wider text-bookify-maroon py-2">
              {WEEKDAYS.map((day) => (
                <div key={day}>{day}</div>
              ))}
            </div>

            {loading && days.length === 0 ? (
              <div className="p-12 text-center text-xs font-semibold text-stone-500">
                Loading {formatMonthTitle(month)} calendar...
              </div>
            ) : (
              <div className="grid grid-cols-7 divide-x divide-y divide-amber-200/70">
                {cells.map((cell, idx) => {
                  const summary = dayMap.get(cell.dateKey);
                  const isToday = cell.dateKey === todayIst;
                  const isSelected = cell.dateKey === selectedDate;

                  const matchesPickup =
                    pickupFilter === 'ALL' ||
                    (pickupFilter === 'PENDING' && (summary?.pendingPickupCount || 0) > 0) ||
                    (pickupFilter === 'COMPLETED' && (summary?.completedPickupCount || 0) > 0);
                  const matchesPayment =
                    paymentFilter === 'ALL' ||
                    (paymentFilter === 'PENDING' && (summary?.pendingPaymentCount || 0) > 0) ||
                    (paymentFilter === 'UNKNOWN' && (summary?.unknownPaymentCount || 0) > 0);
                  const dimmed =
                    (pickupFilter !== 'ALL' || paymentFilter !== 'ALL') &&
                    !(matchesPickup && matchesPayment);

                  return (
                    <button
                      key={cell.dateKey}
                      type="button"
                      data-calendar-date={cell.dateKey}
                      onClick={() => {
                        if (!cell.inCurrentMonth) {
                          onMonthChange(cell.dateKey.slice(0, 7));
                        }
                        onSelectDate(cell.dateKey);
                      }}
                      onKeyDown={(e) => handleCellKeyDown(e, idx, cell.dateKey)}
                      className={`min-h-[88px] sm:min-h-[104px] p-1.5 sm:p-2 text-left flex flex-col justify-between transition-all focus:outline-none focus:ring-2 focus:ring-inset focus:ring-bookify-maroon ${
                        isSelected
                          ? 'bg-amber-100/80 ring-2 ring-inset ring-bookify-maroon'
                          : cell.inCurrentMonth
                          ? 'bg-white hover:bg-bookify-cream-light'
                          : 'bg-stone-50/70 text-stone-400 hover:bg-stone-100'
                      } ${dimmed ? 'opacity-40' : ''}`}
                    >
                      {/* Date Number */}
                      <div className="flex items-center justify-between w-full">
                        <span
                          className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ${
                            isToday
                              ? 'bg-bookify-maroon text-white'
                              : isSelected
                              ? 'bg-bookify-gold text-bookify-brown'
                              : cell.inCurrentMonth
                              ? 'text-bookify-brown'
                              : 'text-stone-400'
                          }`}
                        >
                          {cell.dayNumber}
                        </span>
                        {summary && summary.bookingCount > 0 && (
                          <span className="text-[10px] font-mono font-bold text-stone-500">
                            {summary.parcelCount}p
                          </span>
                        )}
                      </div>

                      {/* Compact Summary Pills */}
                      {summary && summary.bookingCount > 0 && (
                        <div className="space-y-1 w-full mt-1">
                          <div className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-bookify-maroon text-white truncate">
                            {summary.bookingCount} booking{summary.bookingCount > 1 ? 's' : ''}
                          </div>
                          {summary.pendingPickupCount > 0 && (
                            <div className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 truncate">
                              {summary.pendingPickupCount} pickup due
                            </div>
                          )}
                          {summary.pendingPaymentCount > 0 && (
                            <div className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-bookify-gold/25 text-bookify-brown truncate">
                              {summary.pendingPaymentCount} unpaid
                            </div>
                          )}
                          {summary.unknownPaymentCount > 0 && summary.pendingPaymentCount === 0 && (
                            <div className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-stone-100 text-stone-600 truncate">
                              {summary.unknownPaymentCount} unrecorded
                            </div>
                          )}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </ClayCard>
        </div>
      </div>
    </div>
  );
}
