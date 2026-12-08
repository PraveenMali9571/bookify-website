'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { IAdminCalendarDaySummary } from '@bookify/shared-types';
import { ClayCard } from '@/components/ui/ClayCard';
import { ClayBadge } from '@/components/ui/ClayBadge';
import { ClayButton } from '@/components/ui/ClayButton';
import { useLanguage } from '@/i18n/LanguageContext';
import {
  buildMonthCalendarGrid,
  formatMonthTitle,
  formatReadableDateTitle,
  getCurrentIstMonthKey,
  getTodayIstDateKey,
  shiftMonthKey,
} from './calendarUtils';
import {
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Truck,
  Wallet,
  X,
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
  overlayOpen: boolean;
  hasNestedModalOpen?: boolean;
  onBackToCustomers: () => void;
  onMonthChange: (newMonth: string) => void;
  onSelectDate: (dateKey: string) => void;
  onCloseOverlay: () => void;
  onPrevDate: () => void;
  onNextDate: () => void;
  dateWorkspaceNode?: React.ReactNode;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function AdminBookingMonthCalendar({
  customer,
  month,
  selectedDate,
  days,
  loading,
  overlayOpen,
  hasNestedModalOpen = false,
  onBackToCustomers,
  onMonthChange,
  onSelectDate,
  onCloseOverlay,
  onPrevDate,
  onNextDate,
  dateWorkspaceNode,
}: AdminBookingMonthCalendarProps) {
  const { language } = useLanguage();
  const isHi = language === 'hi';

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);
  const [pickupFilter, setPickupFilter] = useState<'ALL' | 'PENDING' | 'COMPLETED'>('ALL');
  const [paymentFilter, setPaymentFilter] = useState<'ALL' | 'PENDING' | 'UNKNOWN'>('ALL');
  const [openSidebarFilter, setOpenSidebarFilter] = useState<'pickup' | 'payment' | null>(null);

  // Track desktop (>= 1024px) vs mobile/narrow tablet so only ONE dateWorkspaceNode mounts at a time
  const [isDesktopLg, setIsDesktopLg] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : true
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const update = () => setIsDesktopLg(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  const lastTriggerDateRef = useRef<string>('');

  const handleTriggerDate = (cellDateKey: string, inCurrentMonth: boolean) => {
    lastTriggerDateRef.current = cellDateKey;
    if (!inCurrentMonth) {
      onMonthChange(cellDateKey.slice(0, 7));
    }
    onSelectDate(cellDateKey);
  };

  const handleCloseOverlayWithFocus = () => {
    onCloseOverlay();
    const targetDate = lastTriggerDateRef.current || selectedDate;
    if (targetDate) {
      requestAnimationFrame(() => {
        const el = document.querySelector<HTMLButtonElement>(
          `[data-calendar-date="${targetDate}"]`
        );
        el?.focus();
      });
    }
  };

  // Escape closes contextual desktop overlay ONLY if no nested modal is open
  useEffect(() => {
    if (!isDesktopLg || !overlayOpen || hasNestedModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleCloseOverlayWithFocus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // Close sidebar highlight popover on outside click
  useEffect(() => {
    if (!openSidebarFilter) return;
    const onClick = () => setOpenSidebarFilter(null);
    window.addEventListener('click', onClick);
    return () => window.removeEventListener('click', onClick);
  }, [openSidebarFilter]);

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

  const handleCellKeyDown = (
    e: React.KeyboardEvent,
    idx: number,
    dateKey: string,
    inCurrentMonth: boolean
  ) => {
    let targetIdx = -1;
    if (e.key === 'ArrowRight') targetIdx = idx + 1;
    else if (e.key === 'ArrowLeft') targetIdx = idx - 1;
    else if (e.key === 'ArrowDown') targetIdx = idx + 7;
    else if (e.key === 'ArrowUp') targetIdx = idx - 7;
    else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleTriggerDate(dateKey, inCurrentMonth);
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

  // Shared Compact Calendar Grid (Desktop Left Sidebar & Mobile Full-Width Calendar)
  const renderCompactCalendarGrid = (isMobileFullWidth: boolean) => (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span
          className={`${isMobileFullWidth ? 'text-sm' : 'text-xs'} font-bold text-bookify-maroon`}
        >
          {formatMonthTitle(month)}
        </span>
        <div className="flex items-center gap-1">
          {isMobileFullWidth && (
            <button
              type="button"
              onClick={() => {
                onMonthChange(getCurrentIstMonthKey());
                handleTriggerDate(todayIst, true);
              }}
              className="px-2.5 py-1 rounded-lg border border-amber-200 text-xs font-bold text-bookify-maroon hover:bg-amber-50 mr-1"
            >
              {isHi ? 'आज' : 'Today'}
            </button>
          )}
          <button
            type="button"
            onClick={() => onMonthChange(shiftMonthKey(month, -1))}
            className="p-1 rounded-lg hover:bg-amber-100 text-bookify-brown"
            aria-label="Previous month"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onMonthChange(shiftMonthKey(month, 1))}
            className="p-1 rounded-lg hover:bg-amber-100 text-bookify-brown"
            aria-label="Next month"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-stone-400">
        {WEEKDAYS.map((w) => (
          <div key={w}>{isMobileFullWidth ? w.slice(0, 3) : w[0]}</div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1 text-center">
        {cells.map((cell) => {
          const summary = dayMap.get(cell.dateKey);
          const isSelected = cell.dateKey === selectedDate;
          const isToday = cell.dateKey === todayIst;
          const hasBookings = Boolean(summary && summary.bookingCount > 0);
          const hasPendingPickup = Boolean(summary && summary.pendingPickupCount > 0);

          return (
            <button
              key={cell.dateKey}
              type="button"
              onClick={() => handleTriggerDate(cell.dateKey, cell.inCurrentMonth)}
              aria-label={`${cell.dateKey}${hasBookings ? `, ${summary?.bookingCount} bookings` : ''}`}
              aria-pressed={isSelected}
              className={`${
                isMobileFullWidth ? 'min-h-[42px] py-0.5 text-xs' : 'h-7 text-[11px]'
              } rounded-lg font-semibold transition-colors relative flex flex-col items-center justify-center ${
                isSelected
                  ? 'bg-bookify-maroon text-white shadow-sm'
                  : isToday
                  ? 'bg-bookify-gold/30 text-bookify-maroon font-black ring-1 ring-bookify-gold'
                  : cell.inCurrentMonth
                  ? 'text-bookify-brown hover:bg-amber-100'
                  : 'text-stone-300 hover:bg-stone-100'
              }`}
            >
              <span>{cell.dayNumber}</span>
              {hasBookings && (
                <span className="flex items-center gap-0.5 mt-0.5">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isSelected ? 'bg-white' : 'bg-bookify-maroon'
                    }`}
                  />
                  {isMobileFullWidth && (
                    <span
                      className={`text-[9px] font-mono leading-none ${
                        isSelected ? 'text-bookify-cream' : 'text-bookify-maroon'
                      }`}
                    >
                      {summary?.bookingCount}
                    </span>
                  )}
                  {hasPendingPickup && !isSelected && (
                    <span className="w-1.5 h-1.5 rounded-full bg-bookify-gold" />
                  )}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );

  // Compact Icon-Triggered Highlight Filters (shared in sidebar & mobile collapsible)
  const renderHighlightFilterIcons = () => {
    const hasHighlight = pickupFilter !== 'ALL' || paymentFilter !== 'ALL';
    return (
      <div className="flex flex-wrap items-center gap-1.5 relative">
        <div className="relative">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setOpenSidebarFilter(openSidebarFilter === 'pickup' ? null : 'pickup');
            }}
            aria-label="Highlight pickup dates"
            title={`Pickup Highlight: ${pickupFilter}`}
            className={`h-8 px-2 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 ${
              pickupFilter !== 'ALL'
                ? 'bg-bookify-maroon text-white border-bookify-maroon'
                : 'bg-white border-amber-200 text-bookify-brown hover:bg-amber-50'
            }`}
          >
            <Truck className="w-3.5 h-3.5" />
            <span>{pickupFilter === 'ALL' ? 'Pickup' : pickupFilter}</span>
          </button>
          {openSidebarFilter === 'pickup' && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute left-0 top-full mt-1 z-40 w-44 rounded-xl bg-white border border-amber-200 shadow-lg p-1 text-xs"
            >
              {[
                { value: 'ALL', label: 'All Pickups' },
                { value: 'PENDING', label: 'Pending Pickups' },
                { value: 'COMPLETED', label: 'Completed Pickups' },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setPickupFilter(opt.value as any);
                    setOpenSidebarFilter(null);
                  }}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg ${
                    pickupFilter === opt.value
                      ? 'bg-bookify-cream font-bold text-bookify-maroon'
                      : 'hover:bg-amber-50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setOpenSidebarFilter(openSidebarFilter === 'payment' ? null : 'payment');
            }}
            aria-label="Highlight payment dates"
            title={`Payment Highlight: ${paymentFilter}`}
            className={`h-8 px-2 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 ${
              paymentFilter !== 'ALL'
                ? 'bg-bookify-maroon text-white border-bookify-maroon'
                : 'bg-white border-amber-200 text-bookify-brown hover:bg-amber-50'
            }`}
          >
            <Wallet className="w-3.5 h-3.5" />
            <span>{paymentFilter === 'ALL' ? 'Pay' : paymentFilter}</span>
          </button>
          {openSidebarFilter === 'payment' && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute left-0 top-full mt-1 z-40 w-44 rounded-xl bg-white border border-amber-200 shadow-lg p-1 text-xs"
            >
              {[
                { value: 'ALL', label: 'All Payments' },
                { value: 'PENDING', label: 'Unpaid Dates' },
                { value: 'UNKNOWN', label: 'Unknown Payment' },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setPaymentFilter(opt.value as any);
                    setOpenSidebarFilter(null);
                  }}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg ${
                    paymentFilter === opt.value
                      ? 'bg-bookify-cream font-bold text-bookify-maroon'
                      : 'hover:bg-amber-50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {hasHighlight && (
          <button
            type="button"
            onClick={() => {
              setPickupFilter('ALL');
              setPaymentFilter('ALL');
            }}
            aria-label="Reset calendar highlight"
            title="Reset highlight"
            className="h-8 px-2 rounded-lg border border-amber-200 bg-bookify-cream-light text-bookify-maroon hover:bg-amber-100"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-3">
      {/* Compact Shared Calendar Header */}
      <ClayCard variant="flat" className="!p-2.5 sm:!p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <ClayButton
              variant="ghost"
              size="sm"
              onClick={onBackToCustomers}
              className="!px-2 !py-1.5 flex items-center gap-1 shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden xs:inline">{isHi ? 'ग्राहक' : 'Customers'}</span>
            </ClayButton>

            {isDesktopLg && (
              <button
                type="button"
                onClick={() => setSidebarOpen((v) => !v)}
                className="p-1.5 rounded-lg border border-amber-200 bg-bookify-cream-light text-bookify-maroon hover:bg-amber-100 transition-colors shrink-0"
                aria-label={sidebarOpen ? 'Collapse calendar sidebar' : 'Expand calendar sidebar'}
                title={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
              >
                {sidebarOpen ? (
                  <PanelLeftClose className="w-4 h-4" />
                ) : (
                  <PanelLeftOpen className="w-4 h-4" />
                )}
              </button>
            )}

            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-black text-bookify-maroon font-serif truncate">
                {customer.fullName}
              </h2>
              <p className="text-[11px] font-mono text-stone-500 truncate">
                {customer.customerId || customer._id}
                {customer.customerCode ? ` · ${customer.customerCode}` : ''}
              </p>
            </div>
          </div>

          {isDesktopLg && (
            <div className="flex items-center gap-2 shrink-0">
              <ClayButton
                variant="outline"
                size="sm"
                onClick={() => {
                  onMonthChange(getCurrentIstMonthKey());
                  handleTriggerDate(todayIst, true);
                }}
              >
                {isHi ? 'आज' : 'Today'}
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
                <span className="px-2.5 text-xs font-bold text-bookify-brown min-w-[120px] text-center">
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

              <ClayBadge variant="gold">{isHi ? 'मासिक' : 'Month'}</ClayBadge>
            </div>
          )}
        </div>
      </ClayCard>

      {/* =======================================================
          DESKTOP & LARGE TABLET (>= 1024px):
          Left Interactive Sidebar + Right Month Grid w/ Scoped Overlay
          ======================================================= */}
      {isDesktopLg ? (
        <div className="grid grid-cols-12 gap-3 items-start">
          {sidebarOpen && (
            <div className="col-span-3 space-y-3 min-w-0">
              {/* Interactive Mini Month Calendar */}
              <ClayCard variant="flat" className="!p-3">
                {renderCompactCalendarGrid(false)}
              </ClayCard>

              {/* Compact Monthly Summary (2x2 grid) */}
              <ClayCard variant="flat" className="!p-3 space-y-2 text-xs">
                <p className="text-[10px] font-black uppercase tracking-wider text-bookify-maroon">
                  {isHi ? 'मासिक सारांश' : 'Monthly Summary'}
                </p>
                <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                  <div className="bg-bookify-cream/60 rounded-lg px-2 py-1">
                    <span className="text-stone-500 block text-[10px]">Bookings</span>
                    <strong className="font-mono text-bookify-brown">
                      {monthlyTotals.bookings}
                    </strong>
                  </div>
                  <div className="bg-bookify-cream/60 rounded-lg px-2 py-1">
                    <span className="text-stone-500 block text-[10px]">Parcels</span>
                    <strong className="font-mono text-bookify-brown">
                      {monthlyTotals.parcels}
                    </strong>
                  </div>
                  <div className="bg-bookify-cream/60 rounded-lg px-2 py-1">
                    <span className="text-stone-500 block text-[10px]">Pickup Due</span>
                    <strong className="font-mono text-bookify-maroon">
                      {monthlyTotals.pendingPickups}
                    </strong>
                  </div>
                  <div className="bg-bookify-cream/60 rounded-lg px-2 py-1">
                    <span className="text-stone-500 block text-[10px]">Unpaid</span>
                    <strong className="font-mono text-amber-800">
                      {monthlyTotals.pendingPayments}
                    </strong>
                  </div>
                </div>
              </ClayCard>

              {/* Icon-Triggered Highlight Filters & Compact Legend */}
              <ClayCard variant="flat" className="!p-3 space-y-2.5 text-xs">
                <p className="text-[10px] font-black uppercase tracking-wider text-bookify-maroon">
                  {isHi ? 'हाइलाइट फ़िल्टर' : 'Highlight'}
                </p>
                {renderHighlightFilterIcons()}
                <div className="pt-2 border-t border-amber-100 flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-stone-600">
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-bookify-maroon" /> Booking/Pickup
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-bookify-gold" /> Unpaid
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-stone-400" /> Unknown
                  </span>
                </div>
              </ClayCard>
            </div>
          )}

          {/* Right Calendar Workspace (Relative container for calendar-scoped overlay) */}
          <div className={`${sidebarOpen ? 'col-span-9' : 'col-span-12'} relative min-h-[540px] min-w-0`}>
            <ClayCard variant="flat" className="!p-0 overflow-hidden">
              {/* Weekday Headers */}
              <div className="grid grid-cols-7 bg-bookify-cream border-b border-amber-200 text-center text-[11px] font-black uppercase tracking-wider text-bookify-maroon py-1.5">
                {WEEKDAYS.map((day) => (
                  <div key={day}>{day}</div>
                ))}
              </div>

              {loading && days.length === 0 ? (
                <div className="p-14 text-center text-xs font-semibold text-stone-500">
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
                        onClick={() => handleTriggerDate(cell.dateKey, cell.inCurrentMonth)}
                        onKeyDown={(e) =>
                          handleCellKeyDown(e, idx, cell.dateKey, cell.inCurrentMonth)
                        }
                        className={`min-h-[82px] p-1.5 text-left flex flex-col justify-between transition-colors focus:outline-none focus:ring-2 focus:ring-inset focus:ring-bookify-maroon ${
                          isSelected
                            ? 'bg-amber-100/80 ring-2 ring-inset ring-bookify-maroon'
                            : cell.inCurrentMonth
                            ? 'bg-white hover:bg-bookify-cream-light'
                            : 'bg-stone-50/70 text-stone-400 hover:bg-stone-100'
                        } ${dimmed ? 'opacity-40' : ''}`}
                      >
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

                        {summary && summary.bookingCount > 0 && (
                          <div className="space-y-0.5 w-full mt-1">
                            <div className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-bookify-maroon text-white truncate">
                              {summary.bookingCount} book
                            </div>
                            {summary.pendingPickupCount > 0 && (
                              <div className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 truncate">
                                {summary.pendingPickupCount} pickup
                              </div>
                            )}
                            {summary.pendingPaymentCount > 0 && (
                              <div className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-bookify-gold/25 text-bookify-brown truncate">
                                {summary.pendingPaymentCount} unpaid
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

            {/* Non-Modal Calendar-Scoped Overlay (Covers ONLY right-side calendar region) */}
            {overlayOpen && selectedDate && (
              <section
                aria-label={`Customer bookings for ${formatReadableDateTitle(selectedDate)}`}
                className="absolute inset-0 z-20 flex flex-col rounded-clay bg-bookify-cream-light border-2 border-bookify-gold/70 shadow-2xl overflow-hidden"
              >
                {/* Compact Overlay Header */}
                <div className="shrink-0 bg-bookify-cream border-b border-amber-200 px-3 py-2 flex items-center justify-between gap-2">
                  <div className="min-w-0 flex items-center gap-2">
                    <h3 className="text-sm sm:text-base font-black text-bookify-maroon font-serif truncate">
                      {customer.fullName} — {formatReadableDateTitle(selectedDate)}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={onPrevDate}
                      aria-label="Previous Date"
                      title="Previous Date"
                      className="p-1.5 rounded-lg border border-amber-200 bg-white text-bookify-brown hover:bg-amber-50"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={onNextDate}
                      aria-label="Next Date"
                      title="Next Date"
                      className="p-1.5 rounded-lg border border-amber-200 bg-white text-bookify-brown hover:bg-amber-50"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleCloseOverlayWithFocus}
                      aria-label="Close date bookings overlay"
                      title="Close (Esc)"
                      className="p-1.5 rounded-lg border border-amber-300 bg-white text-bookify-maroon hover:bg-amber-100"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Independently Scrollable Overlay Body */}
                <div className="flex-1 overflow-y-auto p-3 min-h-0">
                  {dateWorkspaceNode}
                </div>
              </section>
            )}
          </div>
        </div>
      ) : (
        /* =======================================================
           MOBILE & NARROW TABLET (< 1024px):
           Compact Full-Width Calendar + Collapsible Summary + Date Details Below
           ======================================================= */
        <div className="space-y-3">
          <ClayCard variant="flat" className="!p-2.5">
            {renderCompactCalendarGrid(true)}
          </ClayCard>

          <ClayCard variant="flat" className="!p-2.5">
            <button
              type="button"
              onClick={() => setMobileSummaryOpen((v) => !v)}
              aria-expanded={mobileSummaryOpen}
              className="w-full flex items-center justify-between text-xs font-black uppercase tracking-wider text-bookify-maroon"
            >
              <span>
                {isHi ? 'मासिक सारांश' : 'Month'} ({monthlyTotals.bookings} book ·{' '}
                {monthlyTotals.pendingPickups} pickup)
              </span>
              {mobileSummaryOpen ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
            {mobileSummaryOpen && (
              <div className="space-y-2.5 pt-2.5 mt-2 border-t border-amber-100">
                <div className="grid grid-cols-4 gap-1.5 text-center text-[11px]">
                  <div className="bg-bookify-cream/60 rounded-lg p-1.5">
                    <span className="text-stone-500 block text-[10px]">Book</span>
                    <strong className="font-mono">{monthlyTotals.bookings}</strong>
                  </div>
                  <div className="bg-bookify-cream/60 rounded-lg p-1.5">
                    <span className="text-stone-500 block text-[10px]">Pcs</span>
                    <strong className="font-mono">{monthlyTotals.parcels}</strong>
                  </div>
                  <div className="bg-bookify-cream/60 rounded-lg p-1.5">
                    <span className="text-stone-500 block text-[10px]">Pickup</span>
                    <strong className="font-mono text-bookify-maroon">
                      {monthlyTotals.pendingPickups}
                    </strong>
                  </div>
                  <div className="bg-bookify-cream/60 rounded-lg p-1.5">
                    <span className="text-stone-500 block text-[10px]">Unpaid</span>
                    <strong className="font-mono text-amber-800">
                      {monthlyTotals.pendingPayments}
                    </strong>
                  </div>
                </div>
                {renderHighlightFilterIcons()}
              </div>
            )}
          </ClayCard>

          {selectedDate && dateWorkspaceNode}
        </div>
      )}
    </div>
  );
}
