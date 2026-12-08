'use client';

import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  IAdminCalendarDaySummary,
  IAdminCustomerBookingSummary,
  IAdminDailyKpiSummary,
} from '@bookify/shared-types';
import { ClayButton } from '@/components/ui/ClayButton';
import { ClayBadge } from '@/components/ui/ClayBadge';
import { ClayCard } from '@/components/ui/ClayCard';
import { ClayStatCard } from '@/components/ui/ClayStatCard';
import { ClayTable } from '@/components/ui/ClayTable';
import { ClayModal } from '@/components/ui/ClayModal';
import { ClaySelect } from '@/components/ui/ClaySelect';
import { ClayInput } from '@/components/ui/ClayInput';
import { CompactFilterBar } from '@/components/admin/bookings/CompactFilterBar';
import { CustomerCardsView } from '@/components/admin/bookings/CustomerCardsView';
import { AdminBookingMonthCalendar } from '@/components/admin/bookings/AdminBookingMonthCalendar';
import { DateWiseBookingsPanel } from '@/components/admin/bookings/DateWiseBookingsPanel';
import {
  PrefilledBookingFormModal,
  PickupActionModal,
  PaymentActionModal,
  PrintSlipPreviewModal,
  WhatsAppPreviewModal,
} from '@/components/admin/bookings/BookingDetailModals';
import {
  getCurrentIstMonthKey,
  shiftDateKey,
} from '@/components/admin/bookings/calendarUtils';
import {
  adminBulkUpdateBookings,
  adminCreateCustomFieldDefinition,
  adminFetchBatchBookingsPdfBlob,
  adminFetchBookingsExcelBlob,
  adminFetchSingleBookingPdfBlob,
  adminGetBookings,
  adminGetCustomerBookingSummaries,
  adminGetCustomerCalendar,
  adminGetCustomerDateBookings,
  adminGetCustomFieldDefinitions,
  adminUpdateBookingStatus,
  adminUpdateCustomFieldDefinition,
} from '@/lib/api';
import { Settings2, Users, UserX, Globe, Package, Clock, Truck, ListFilter } from 'lucide-react';

type BookingMode = 'REGISTERED' | 'UNLINKED' | 'GLOBAL';

function downloadBlob(blob: Blob, fileName: string) {
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}

function AdminBookingsContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [token, setToken] = useState('');
  const [userRole, setUserRole] = useState('OPERATIONS');

  useEffect(() => {
    setToken(localStorage.getItem('bookify_admin_token') || '');
    try {
      const u = JSON.parse(localStorage.getItem('bookify_admin_user') || '{}');
      if (u?.role) setUserRole(u.role);
    } catch {
      // ignore
    }
  }, []);

  // URL-synced navigation state
  const modeParam = (searchParams.get('mode') as BookingMode) || 'REGISTERED';
  const mode: BookingMode =
    modeParam === 'UNLINKED' || modeParam === 'GLOBAL' ? modeParam : 'REGISTERED';
  const selectedCustomerId = searchParams.get('customerId') || '';
  const selectedMonth = searchParams.get('month') || getCurrentIstMonthKey();
  const selectedDate = searchParams.get('date') || '';
  const [overlayOpen, setOverlayOpen] = useState<boolean>(() =>
    Boolean(searchParams.get('customerId') && searchParams.get('date'))
  );

  const updateUrlParams = useCallback(
    (patch: Record<string, string | null>) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [k, v] of Object.entries(patch)) {
        if (v === null || v === '') next.delete(k);
        else next.set(k, v);
      }
      const qs = next.toString();
      router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  // ==========================================
  // STAGE 1: REGISTERED CUSTOMER CARDS STATE
  // ==========================================
  const [custSearchInput, setCustSearchInput] = useState('');
  const [custSearchDebounced, setCustSearchDebounced] = useState('');
  const [custStatusFilter, setCustStatusFilter] = useState('');
  const [custOpFilter, setCustOpFilter] = useState('ALL');
  const [custPage, setCustPage] = useState(1);
  const [customers, setCustomers] = useState<IAdminCustomerBookingSummary[]>([]);
  const [custTotal, setCustTotal] = useState(0);
  const [custTotalPages, setCustTotalPages] = useState(1);
  const [custKpis, setCustKpis] = useState({
    totalRegisteredCustomers: 0,
    customersWithBookingsToday: 0,
    todayTotalBookings: 0,
    todayTotalParcels: 0,
    customersWithPendingPickups: 0,
    totalPendingPickups: 0,
    knownOutstandingAmountInr: 0,
    recordsRequiringReconciliation: 0,
  });
  const [custLoading, setCustLoading] = useState(false);
  const [custError, setCustError] = useState('');
  const custAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setCustSearchDebounced(custSearchInput);
      setCustPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [custSearchInput]);

  const fetchCustomerSummaries = useCallback(() => {
    if (!token || mode !== 'REGISTERED' || selectedCustomerId) return;
    custAbortRef.current?.abort();
    const ctrl = new AbortController();
    custAbortRef.current = ctrl;

    setCustLoading(true);
    setCustError('');
    adminGetCustomerBookingSummaries(
      token,
      {
        search: custSearchDebounced || undefined,
        customerStatus: custStatusFilter || undefined,
        operationalFilter: custOpFilter || 'ALL',
        page: custPage,
        limit: 18,
      },
      ctrl.signal
    )
      .then((res) => {
        setCustomers(res.data?.items || []);
        setCustTotal(res.data?.total || 0);
        setCustTotalPages(res.data?.totalPages || 1);
        if (res.data?.kpis) setCustKpis(res.data.kpis);
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        setCustError(err?.message || 'Failed to load customer dashboard');
      })
      .finally(() => setCustLoading(false));
  }, [token, mode, selectedCustomerId, custSearchDebounced, custStatusFilter, custOpFilter, custPage]);

  useEffect(() => {
    fetchCustomerSummaries();
  }, [fetchCustomerSummaries]);

  // ==========================================
  // STAGE 2: MONTH CALENDAR STATE
  // ==========================================
  const [calendarCustomer, setCalendarCustomer] = useState<any>(null);
  const [calendarDays, setCalendarDays] = useState<IAdminCalendarDaySummary[]>([]);
  const [calendarLoading, setCalendarLoading] = useState(false);
  const calAbortRef = useRef<AbortController | null>(null);

  const fetchCalendarSummary = useCallback(() => {
    if (!token || mode !== 'REGISTERED' || !selectedCustomerId) return;
    calAbortRef.current?.abort();
    const ctrl = new AbortController();
    calAbortRef.current = ctrl;

    setCalendarLoading(true);
    adminGetCustomerCalendar(token, selectedCustomerId, selectedMonth, ctrl.signal)
      .then((res) => {
        setCalendarCustomer(res.data?.customer || null);
        setCalendarDays(res.data?.days || []);
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        console.error('Failed to load calendar:', err);
      })
      .finally(() => setCalendarLoading(false));
  }, [token, mode, selectedCustomerId, selectedMonth]);

  useEffect(() => {
    fetchCalendarSummary();
  }, [fetchCalendarSummary]);

  // ==========================================
  // STAGE 3: DATE-WISE WORKSPACE STATE
  // ==========================================
  const [dateBookings, setDateBookings] = useState<any[]>([]);
  const [dateKpis, setDateKpis] = useState<IAdminDailyKpiSummary | null>(null);
  const [dateTotal, setDateTotal] = useState(0);
  const [dateTotalPages, setDateTotalPages] = useState(1);
  const [datePage, setDatePage] = useState(1);
  const [dateStatusFilter, setDateStatusFilter] = useState('');
  const [datePickupFilter, setDatePickupFilter] = useState('');
  const [datePaymentFilter, setDatePaymentFilter] = useState('');
  const [dateSearchInput, setDateSearchInput] = useState('');
  const [dateSearchDebounced, setDateSearchDebounced] = useState('');
  const [dateLoading, setDateLoading] = useState(false);
  const [dateError, setDateError] = useState('');
  const dateAbortRef = useRef<AbortController | null>(null);
  const dateCacheRef = useRef<
    Map<string, { kpis: IAdminDailyKpiSummary | null; items: any[]; total: number; totalPages: number }>
  >(new Map());

  useEffect(() => {
    const t = setTimeout(() => {
      setDateSearchDebounced(dateSearchInput);
      setDatePage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [dateSearchInput]);

  // Immediately swap to cached data or clear stale records when selectedDate or customer changes
  useEffect(() => {
    if (!selectedCustomerId || !selectedDate) return;
    const isDefaultQuery =
      !dateStatusFilter && !datePickupFilter && !datePaymentFilter && !dateSearchDebounced && datePage === 1;
    const cacheKey = `${selectedCustomerId}:${selectedDate}`;
    const cached = isDefaultQuery ? dateCacheRef.current.get(cacheKey) : undefined;
    if (cached) {
      setDateKpis(cached.kpis);
      setDateBookings(cached.items);
      setDateTotal(cached.total);
      setDateTotalPages(cached.totalPages);
    } else {
      setDateBookings([]);
      setDateKpis(null);
    }
  }, [
    selectedCustomerId,
    selectedDate,
    dateStatusFilter,
    datePickupFilter,
    datePaymentFilter,
    dateSearchDebounced,
    datePage,
  ]);

  const fetchDateBookings = useCallback(() => {
    if (!token || mode !== 'REGISTERED' || !selectedCustomerId || !selectedDate) return;
    dateAbortRef.current?.abort();
    const ctrl = new AbortController();
    dateAbortRef.current = ctrl;

    const isDefaultQuery =
      !dateStatusFilter && !datePickupFilter && !datePaymentFilter && !dateSearchDebounced && datePage === 1;
    const cacheKey = `${selectedCustomerId}:${selectedDate}`;

    setDateLoading(true);
    setDateError('');
    adminGetCustomerDateBookings(
      token,
      selectedCustomerId,
      {
        date: selectedDate,
        status: dateStatusFilter || undefined,
        pickupStatus: datePickupFilter || undefined,
        paymentStatus: datePaymentFilter || undefined,
        search: dateSearchDebounced || undefined,
        page: datePage,
        limit: 20,
      },
      ctrl.signal
    )
      .then((res) => {
        if (res.data?.customer) setCalendarCustomer(res.data.customer);
        const kpis = res.data?.kpis || null;
        const items = res.data?.items || [];
        const total = res.data?.total || 0;
        const totalPages = res.data?.totalPages || 1;
        setDateKpis(kpis);
        setDateBookings(items);
        setDateTotal(total);
        setDateTotalPages(totalPages);
        if (isDefaultQuery) {
          dateCacheRef.current.set(cacheKey, { kpis, items, total, totalPages });
        }
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        setDateError(err?.message || 'Failed to load date-wise bookings');
      })
      .finally(() => setDateLoading(false));
  }, [
    token,
    mode,
    selectedCustomerId,
    selectedDate,
    dateStatusFilter,
    datePickupFilter,
    datePaymentFilter,
    dateSearchDebounced,
    datePage,
  ]);

  useEffect(() => {
    fetchDateBookings();
  }, [fetchDateBookings]);

  // ==========================================
  // UNLINKED / GLOBAL MODES (BACKWARD COMPATIBLE)
  // ==========================================
  const [globalBookings, setGlobalBookings] = useState<any[]>([]);
  const [globalLoading, setGlobalLoading] = useState(false);
  const [globalStatusFilter, setGlobalStatusFilter] = useState('');
  const [globalSearch, setGlobalSearch] = useState('');
  const [globalSearchDebounced, setGlobalSearchDebounced] = useState('');
  const [globalPage, setGlobalPage] = useState(1);
  const [globalTotal, setGlobalTotal] = useState(0);
  const [globalTotalPages, setGlobalTotalPages] = useState(1);

  useEffect(() => {
    const t = setTimeout(() => {
      setGlobalSearchDebounced(globalSearch);
      setGlobalPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [globalSearch]);

  const fetchGlobalBookings = useCallback(() => {
    if (!token || mode === 'REGISTERED') return;
    setGlobalLoading(true);
    adminGetBookings(token, {
      status: globalStatusFilter || undefined,
      search: globalSearchDebounced || undefined,
      unlinkedOnly: mode === 'UNLINKED',
      page: globalPage,
      limit: 20,
    })
      .then((res) => {
        setGlobalBookings(res.data?.items || []);
        setGlobalTotal(res.data?.total || 0);
        setGlobalTotalPages(res.data?.totalPages || 1);
      })
      .catch((err) => console.error('Failed to load global bookings:', err))
      .finally(() => setGlobalLoading(false));
  }, [token, mode, globalStatusFilter, globalSearchDebounced, globalPage]);

  useEffect(() => {
    fetchGlobalBookings();
  }, [fetchGlobalBookings]);

  // ==========================================
  // REAL-TIME SOCKET.IO INVALIDATION
  // ==========================================
  const refreshAllActive = useCallback(() => {
    dateCacheRef.current.clear();
    fetchCustomerSummaries();
    fetchCalendarSummary();
    fetchDateBookings();
    fetchGlobalBookings();
  }, [fetchCustomerSummaries, fetchCalendarSummary, fetchDateBookings, fetchGlobalBookings]);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent)?.detail;
      if (detail?.customerId && detail?.dateKey) {
        dateCacheRef.current.delete(`${detail.customerId}:${detail.dateKey}`);
      } else {
        dateCacheRef.current.clear();
      }
      if (mode === 'REGISTERED') {
        if (!selectedCustomerId) {
          fetchCustomerSummaries();
        } else {
          if (!detail?.customerId || detail.customerId === selectedCustomerId) {
            fetchCalendarSummary();
            if (selectedDate && (!detail?.dateKey || detail.dateKey === selectedDate)) {
              fetchDateBookings();
            }
          }
        }
      } else {
        fetchGlobalBookings();
      }
    };
    window.addEventListener('bookify:admin-booking-updated', handler);
    return () => window.removeEventListener('bookify:admin-booking-updated', handler);
  }, [
    mode,
    selectedCustomerId,
    selectedDate,
    fetchCustomerSummaries,
    fetchCalendarSummary,
    fetchDateBookings,
    fetchGlobalBookings,
  ]);

  // ==========================================
  // MODALS & EXPORTS STATE
  // ==========================================
  const [formBookingId, setFormBookingId] = useState<string | null>(null);
  const [pickupBooking, setPickupBooking] = useState<any>(null);
  const [paymentBooking, setPaymentBooking] = useState<any>(null);
  const [printBooking, setPrintBooking] = useState<any>(null);
  const [whatsappTarget, setWhatsappTarget] = useState<{
    recipientLabel: string;
    mobile: string;
    initialMessage: string;
  } | null>(null);

  // Status update modal (shared between date workspace & global/unlinked)
  const [statusModalBooking, setStatusModalBooking] = useState<any>(null);
  const [newStatus, setNewStatus] = useState('APPROVED');
  const [statusNotes, setStatusNotes] = useState('');
  const [statusCarrier, setStatusCarrier] = useState('');
  const [statusAwb, setStatusAwb] = useState('');
  const [statusFinalPrice, setStatusFinalPrice] = useState('');
  const [statusSaving, setStatusSaving] = useState(false);

  // Bulk modal
  const [bulkModal, setBulkModal] = useState<{
    bookingIds: string[];
    action: 'PICKUP' | 'STATUS';
  } | null>(null);
  const [bulkStatus, setBulkStatus] = useState('APPROVED');
  const [bulkNotes, setBulkNotes] = useState('');
  const [bulkSaving, setBulkSaving] = useState(false);

  // Exports
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportingExcel, setExportingExcel] = useState(false);

  // Custom fields config modal (SUPER_ADMIN)
  const [cfModalOpen, setCfModalOpen] = useState(false);
  const [cfList, setCfList] = useState<any[]>([]);
  const [cfKey, setCfKey] = useState('');
  const [cfLabel, setCfLabel] = useState('');
  const [cfType, setCfType] = useState<'TEXT' | 'NUMBER' | 'DATE'>('TEXT');

  const openCustomFieldsModal = () => {
    setCfModalOpen(true);
    if (token) {
      adminGetCustomFieldDefinitions(token)
        .then((res) => setCfList(res.data || []))
        .catch(() => {});
    }
  };

  const handleCreateCustomField = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    try {
      await adminCreateCustomFieldDefinition(token, {
        key: cfKey,
        label: cfLabel,
        fieldType: cfType,
        showInExport: true,
      });
      setCfKey('');
      setCfLabel('');
      const res = await adminGetCustomFieldDefinitions(token);
      setCfList(res.data || []);
    } catch (err: any) {
      alert(err?.message || 'Failed to create custom field');
    }
  };

  const handleStatusSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!statusModalBooking) return;
    setStatusSaving(true);
    try {
      await adminUpdateBookingStatus(token, statusModalBooking.bookingId, {
        status: newStatus,
        notes: statusNotes || undefined,
        assignedCarrier: statusCarrier || undefined,
        carrierTrackingNumber: statusAwb || undefined,
        finalPriceInr: statusFinalPrice.trim() !== '' ? Number(statusFinalPrice) : undefined,
      });
      setStatusModalBooking(null);
      refreshAllActive();
    } catch (err: any) {
      alert(err?.message || 'Failed to update status');
    } finally {
      setStatusSaving(false);
    }
  };

  const handleBulkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bulkModal) return;
    setBulkSaving(true);
    try {
      const res = await adminBulkUpdateBookings(token, {
        bookingIds: bulkModal.bookingIds,
        action: bulkModal.action,
        status: bulkModal.action === 'STATUS' ? bulkStatus : undefined,
        pickupStatus: bulkModal.action === 'PICKUP' ? 'COMPLETED' : undefined,
        notes: bulkNotes || undefined,
      });
      const d = res.data;
      if (d?.failedCount > 0) {
        alert(`Updated ${d.updatedCount} booking(s); ${d.failedCount} failed.`);
      }
      setBulkModal(null);
      setBulkNotes('');
      refreshAllActive();
    } catch (err: any) {
      alert(err?.message || 'Bulk update failed');
    } finally {
      setBulkSaving(false);
    }
  };

  const handleDownloadSinglePdf = async (bookingId: string) => {
    try {
      const blob = await adminFetchSingleBookingPdfBlob(token, bookingId);
      downloadBlob(blob, `${bookingId.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`);
    } catch (err: any) {
      alert(err?.message || 'Failed to download PDF');
    }
  };

  const handleDownloadAllPdf = async () => {
    if (!selectedCustomerId || !selectedDate) return;
    setExportingPdf(true);
    try {
      const blob = await adminFetchBatchBookingsPdfBlob(token, selectedCustomerId, selectedDate);
      downloadBlob(blob, `Bookify_Receipts_${selectedDate}.pdf`);
    } catch (err: any) {
      alert(err?.message || 'Failed to download batch PDF');
    } finally {
      setExportingPdf(false);
    }
  };

  const handleDownloadExcel = async () => {
    if (!selectedCustomerId || !selectedDate) return;
    setExportingExcel(true);
    try {
      const { blob, fileName } = await adminFetchBookingsExcelBlob(token, {
        customerId: selectedCustomerId,
        date: selectedDate,
      });
      downloadBlob(blob, fileName);
    } catch (err: any) {
      alert(err?.message || 'Failed to download Excel');
    } finally {
      setExportingExcel(false);
    }
  };

  return (
    <div className="space-y-3">
      {/* Compact Top Mode Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-lg sm:text-xl font-black text-bookify-maroon font-serif">
          Bookings
        </h1>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex rounded-xl bg-bookify-cream-light border border-amber-200 p-0.5">
            <button
              type="button"
              onClick={() => updateUrlParams({ mode: 'REGISTERED' })}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${
                mode === 'REGISTERED'
                  ? 'bg-bookify-maroon text-white shadow-xs'
                  : 'text-bookify-brown hover:bg-amber-100'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Customers</span>
            </button>
            <button
              type="button"
              onClick={() => updateUrlParams({ mode: 'UNLINKED', customerId: null, date: null })}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${
                mode === 'UNLINKED'
                  ? 'bg-bookify-maroon text-white shadow-xs'
                  : 'text-bookify-brown hover:bg-amber-100'
              }`}
            >
              <UserX className="w-3.5 h-3.5" />
              <span>Walk-in</span>
            </button>
            <button
              type="button"
              onClick={() => updateUrlParams({ mode: 'GLOBAL', customerId: null, date: null })}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${
                mode === 'GLOBAL'
                  ? 'bg-bookify-maroon text-white shadow-xs'
                  : 'text-bookify-brown hover:bg-amber-100'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>All</span>
            </button>
          </div>

          {userRole === 'SUPER_ADMIN' && (
            <button
              type="button"
              onClick={openCustomFieldsModal}
              aria-label="Custom Fields Configuration"
              title="Custom Fields Configuration"
              className="min-h-[34px] px-2.5 rounded-xl border border-amber-200 bg-white text-xs font-bold text-bookify-maroon hover:bg-amber-50 inline-flex items-center gap-1.5"
            >
              <Settings2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Fields</span>
            </button>
          )}
        </div>
      </div>

      {/* MODE 1: REGISTERED CUSTOMERS -> CALENDAR -> DATE WORKSPACE */}
      {mode === 'REGISTERED' && !selectedCustomerId && (
        <CustomerCardsView
          customers={customers}
          kpis={custKpis}
          loading={custLoading}
          error={custError}
          search={custSearchInput}
          onSearchChange={setCustSearchInput}
          customerStatus={custStatusFilter}
          onCustomerStatusChange={(v) => {
            setCustStatusFilter(v);
            setCustPage(1);
          }}
          operationalFilter={custOpFilter}
          onOperationalFilterChange={(v) => {
            setCustOpFilter(v);
            setCustPage(1);
          }}
          page={custPage}
          totalPages={custTotalPages}
          total={custTotal}
          onPageChange={setCustPage}
          onSelectCustomer={(c) => {
            setCalendarCustomer(c);
            setOverlayOpen(false);
            updateUrlParams({
              mode: 'REGISTERED',
              customerId: c._id,
              month: getCurrentIstMonthKey(),
              date: null,
            });
          }}
          onRefresh={fetchCustomerSummaries}
        />
      )}

      {mode === 'REGISTERED' && selectedCustomerId && (
        <AdminBookingMonthCalendar
          customer={
            calendarCustomer || {
              _id: selectedCustomerId,
              fullName: 'Loading customer...',
            }
          }
          month={selectedMonth}
          selectedDate={selectedDate}
          days={calendarDays}
          loading={calendarLoading}
          overlayOpen={overlayOpen}
          hasNestedModalOpen={Boolean(
            formBookingId ||
              pickupBooking ||
              paymentBooking ||
              printBooking ||
              whatsappTarget ||
              statusModalBooking ||
              bulkModal ||
              cfModalOpen
          )}
          onBackToCustomers={() => {
            setOverlayOpen(false);
            updateUrlParams({ customerId: null, date: null, month: null });
          }}
          onMonthChange={(newMonth) => updateUrlParams({ month: newMonth })}
          onSelectDate={(newDate) => {
            setDatePage(1);
            setOverlayOpen(true);
            updateUrlParams({ date: newDate, month: newDate.slice(0, 7) });
          }}
          onCloseOverlay={() => setOverlayOpen(false)}
          onPrevDate={() => {
            if (!selectedDate) return;
            const prevKey = shiftDateKey(selectedDate, -1);
            setDatePage(1);
            setOverlayOpen(true);
            updateUrlParams({ date: prevKey, month: prevKey.slice(0, 7) });
          }}
          onNextDate={() => {
            if (!selectedDate) return;
            const nextKey = shiftDateKey(selectedDate, 1);
            setDatePage(1);
            setOverlayOpen(true);
            updateUrlParams({ date: nextKey, month: nextKey.slice(0, 7) });
          }}
          dateWorkspaceNode={
            selectedDate ? (
              <DateWiseBookingsPanel
                embeddedInOverlay={true}
                customer={
                  calendarCustomer || {
                    _id: selectedCustomerId,
                    fullName: 'Customer',
                  }
                }
                dateKey={selectedDate}
                kpis={dateKpis}
                bookings={dateBookings}
                loading={dateLoading}
                error={dateError}
                page={datePage}
                totalPages={dateTotalPages}
                total={dateTotal}
                statusFilter={dateStatusFilter}
                pickupFilter={datePickupFilter}
                paymentFilter={datePaymentFilter}
                search={dateSearchInput}
                onStatusFilterChange={(v) => {
                  setDateStatusFilter(v);
                  setDatePage(1);
                }}
                onPickupFilterChange={(v) => {
                  setDatePickupFilter(v);
                  setDatePage(1);
                }}
                onPaymentFilterChange={(v) => {
                  setDatePaymentFilter(v);
                  setDatePage(1);
                }}
                onSearchChange={setDateSearchInput}
                onPageChange={setDatePage}
                onRefresh={() => {
                  if (selectedCustomerId && selectedDate) {
                    dateCacheRef.current.delete(`${selectedCustomerId}:${selectedDate}`);
                  }
                  fetchDateBookings();
                }}
                onDownloadAllPdf={handleDownloadAllPdf}
                onDownloadExcel={handleDownloadExcel}
                exportingPdf={exportingPdf}
                exportingExcel={exportingExcel}
                onSendCustomerWhatsApp={() => {
                  const name = calendarCustomer?.fullName || 'Customer';
                  const mobile = calendarCustomer?.mobile || '';
                  const msg =
                    `Hello ${name}, here is your Bookify daily dispatch summary for ${selectedDate}:\n` +
                    `• Total Bookings: ${dateKpis?.totalBookings || 0} (${dateKpis?.totalParcels || 0} parcels)\n` +
                    `• Completed Pickups: ${dateKpis?.completedPickups || 0} | Pending: ${dateKpis?.pendingPickups || 0}\n` +
                    `• Known Outstanding: ₹${(dateKpis?.knownOutstandingAmountInr || 0).toLocaleString('en-IN')}\n` +
                    `Thank you for shipping with Bookify Udaipur.`;
                  setWhatsappTarget({ recipientLabel: name, mobile, initialMessage: msg });
                }}
                onBulkAction={(ids, action) => setBulkModal({ bookingIds: ids, action })}
                onOpenForm={(id) => setFormBookingId(id)}
                onDownloadSinglePdf={handleDownloadSinglePdf}
                onPrintSlip={(b) => setPrintBooking(b)}
                onOpenPickupModal={(b) => setPickupBooking(b)}
                onOpenPaymentModal={(b) => setPaymentBooking(b)}
                onOpenStatusModal={(b) => {
                  setStatusModalBooking(b);
                  setNewStatus(b.status === 'PENDING_REVIEW' ? 'APPROVED' : b.status);
                  setStatusCarrier(b.assignedCarrier || '');
                  setStatusAwb(b.carrierTrackingNumber || '');
                  setStatusFinalPrice(
                    typeof b.finalPriceInr === 'number' ? String(b.finalPriceInr) : ''
                  );
                  setStatusNotes('');
                }}
                onSendBookingWhatsApp={(b) => {
                  const mobile = b.receiverAddress?.mobile || calendarCustomer?.mobile || '';
                  const label = `${b.receiverAddress?.contactPerson || 'Recipient'} (${b.bookingId})`;
                  const msg =
                    `Bookify Consignment Update (${b.bookingId})\n` +
                    `Status: ${b.status}\n` +
                    `AWB: ${b.carrierTrackingNumber || 'Pending'}\n` +
                    `Pickup: ${b.pickup?.status || 'UNKNOWN'} | Payment: ${b.payment?.status || 'UNKNOWN'}`;
                  setWhatsappTarget({ recipientLabel: label, mobile, initialMessage: msg });
                }}
              />
            ) : null
          }
        />
      )}

      {/* MODE 2 & 3: WALK-IN / UNLINKED & GLOBAL BOOKINGS */}
      {(mode === 'UNLINKED' || mode === 'GLOBAL') && (
        <div className="space-y-3">
          {/* Compact Top KPIs */}
          <div className="grid grid-cols-3 gap-2">
            <ClayStatCard
              compact
              icon={<Package />}
              title={mode === 'UNLINKED' ? 'Walk-in Total' : 'All Matched'}
              value={globalTotal}
            />
            <ClayStatCard
              compact
              icon={<Clock />}
              title="Pending Review (Pg)"
              value={globalBookings.filter((b) => b.status === 'PENDING_REVIEW').length}
            />
            <ClayStatCard
              compact
              icon={<Truck />}
              title="Pickup Due (Pg)"
              value={globalBookings.filter((b) => b.pickup?.status === 'PENDING').length}
            />
          </div>

          {/* Persistent Icon-Triggered Filter Toolbar */}
          <CompactFilterBar
            searchValue={globalSearch}
            searchPlaceholder="Booking ID, Customer, Mobile..."
            onSearchChange={(val) => {
              setGlobalSearch(val);
              setGlobalPage(1);
            }}
            onRefresh={fetchGlobalBookings}
            onResetAll={() => {
              setGlobalSearch('');
              setGlobalStatusFilter('');
              setGlobalPage(1);
            }}
            filters={[
              {
                id: 'globalStatus',
                label: 'Status',
                value: globalStatusFilter,
                defaultValue: '',
                icon: <ListFilter />,
                onChange: (val) => {
                  setGlobalStatusFilter(val);
                  setGlobalPage(1);
                },
                options: [
                  { value: '', label: 'All Statuses' },
                  { value: 'PENDING_REVIEW', label: 'Pending Review' },
                  { value: 'APPROVED', label: 'Approved' },
                  { value: 'PROCESSING', label: 'Processing' },
                  { value: 'DISPATCHED', label: 'Dispatched' },
                  { value: 'DELIVERED', label: 'Delivered' },
                  { value: 'REJECTED', label: 'Rejected' },
                  { value: 'CANCELLED', label: 'Cancelled' },
                ],
              },
            ]}
          />

          {globalLoading ? (
            <div className="text-center py-10 text-stone-500 text-xs font-semibold">
              Loading bookings...
            </div>
          ) : globalBookings.length === 0 ? (
            <div className="text-center py-10 bg-white rounded-2xl border border-amber-200 text-stone-600 text-xs">
              No bookings match the selected criteria.
            </div>
          ) : (
            <>
              <div className="hidden md:block">
                <ClayTable
                  headers={[
                    'Booking ID',
                    'Date',
                    'Customer',
                    'Receiver',
                    'Parcel',
                    'Status',
                    'Pickup / Pay',
                    'Actions',
                  ]}
                >
                  {globalBookings.map((b) => (
                    <tr key={b.bookingId} className="hover:bg-amber-50/50 transition-colors text-left">
                      <td className="px-3 py-2 font-mono font-bold text-xs text-bookify-maroon whitespace-nowrap">
                        {b.bookingId}
                      </td>
                      <td className="px-3 py-2 text-xs whitespace-nowrap">
                        {b.dateKey || new Date(b.createdAt).toLocaleDateString('en-IN')}
                      </td>
                      <td className="px-3 py-2 text-xs">
                        <p className="font-bold text-stone-800">{b.customer?.name}</p>
                        <p className="text-stone-500 font-mono text-[11px]">{b.customer?.mobile}</p>
                      </td>
                      <td className="px-3 py-2 text-xs">
                        <p className="font-semibold">
                          {b.receiverAddress?.city} ({b.receiverAddress?.pincode})
                        </p>
                        <p className="text-stone-400 text-[11px]">{b.receiverAddress?.contactPerson}</p>
                      </td>
                      <td className="px-3 py-2 text-xs whitespace-nowrap">
                        {b.parcel?.actualWeightKg} kg ({b.parcel?.parcelType})
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        <ClayBadge variant="gold">{b.status}</ClayBadge>
                      </td>
                      <td className="px-3 py-2 text-[11px] whitespace-nowrap">
                        <div>P: {b.pickup?.status || 'UNKNOWN'}</div>
                        <div>$: {b.payment?.status || 'UNKNOWN'}</div>
                      </td>
                      <td className="px-3 py-2 text-xs whitespace-nowrap space-x-1">
                        <ClayButton size="sm" variant="outline" onClick={() => setFormBookingId(b.bookingId)}>
                          Form
                        </ClayButton>
                        <ClayButton
                          size="sm"
                          variant="gold"
                          onClick={() => {
                            setStatusModalBooking(b);
                            setNewStatus(b.status === 'PENDING_REVIEW' ? 'APPROVED' : b.status);
                            setStatusCarrier(b.assignedCarrier || '');
                            setStatusAwb(b.carrierTrackingNumber || '');
                            setStatusFinalPrice(
                              typeof b.finalPriceInr === 'number' ? String(b.finalPriceInr) : ''
                            );
                            setStatusNotes('');
                          }}
                        >
                          Status
                        </ClayButton>
                      </td>
                    </tr>
                  ))}
                </ClayTable>
              </div>

              {/* Mobile Cards for Walk-in / Global */}
              <div className="md:hidden space-y-2.5">
                {globalBookings.map((b) => (
                  <ClayCard key={b.bookingId} variant="flat" className="!p-3 space-y-2 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-mono font-bold text-bookify-maroon">{b.bookingId}</p>
                        <p className="text-[11px] text-stone-500">
                          {b.customer?.name} · {b.customer?.mobile}
                        </p>
                      </div>
                      <ClayBadge variant="gold">{b.status}</ClayBadge>
                    </div>
                    <p className="text-[11px] text-stone-600">
                      To: {b.receiverAddress?.contactPerson} ({b.receiverAddress?.city} -{' '}
                      {b.receiverAddress?.pincode})
                    </p>
                    <div className="flex items-center justify-between pt-1.5 border-t border-amber-100">
                      <span className="text-[11px] font-mono text-stone-600">
                        P: {b.pickup?.status || 'UNKNOWN'} · $: {b.payment?.status || 'UNKNOWN'}
                      </span>
                      <div className="flex gap-1.5">
                        <ClayButton size="sm" variant="outline" onClick={() => setFormBookingId(b.bookingId)}>
                          Form
                        </ClayButton>
                        <ClayButton
                          size="sm"
                          variant="gold"
                          onClick={() => {
                            setStatusModalBooking(b);
                            setNewStatus(b.status === 'PENDING_REVIEW' ? 'APPROVED' : b.status);
                            setStatusCarrier(b.assignedCarrier || '');
                            setStatusAwb(b.carrierTrackingNumber || '');
                            setStatusFinalPrice(
                              typeof b.finalPriceInr === 'number' ? String(b.finalPriceInr) : ''
                            );
                            setStatusNotes('');
                          }}
                        >
                          Status
                        </ClayButton>
                      </div>
                    </div>
                  </ClayCard>
                ))}
              </div>
            </>
          )}

          {globalTotalPages > 1 && (
            <div className="flex justify-end gap-2 text-xs">
              <ClayButton
                size="sm"
                variant="outline"
                disabled={globalPage <= 1}
                onClick={() => setGlobalPage((p) => p - 1)}
              >
                Prev
              </ClayButton>
              <span className="py-1.5">
                Page {globalPage} / {globalTotalPages}
              </span>
              <ClayButton
                size="sm"
                variant="outline"
                disabled={globalPage >= globalTotalPages}
                onClick={() => setGlobalPage((p) => p + 1)}
              >
                Next
              </ClayButton>
            </div>
          )}
        </div>
      )}

      {/* ==========================================
          MODALS
         ========================================== */}
      {formBookingId && token && (
        <PrefilledBookingFormModal
          bookingId={formBookingId}
          token={token}
          onClose={() => setFormBookingId(null)}
          onSaved={refreshAllActive}
        />
      )}

      {pickupBooking && token && (
        <PickupActionModal
          booking={pickupBooking}
          token={token}
          userRole={userRole}
          onClose={() => setPickupBooking(null)}
          onUpdated={refreshAllActive}
        />
      )}

      {paymentBooking && token && (
        <PaymentActionModal
          booking={paymentBooking}
          token={token}
          userRole={userRole}
          onClose={() => setPaymentBooking(null)}
          onUpdated={refreshAllActive}
        />
      )}

      {printBooking && (
        <PrintSlipPreviewModal booking={printBooking} onClose={() => setPrintBooking(null)} />
      )}

      {whatsappTarget && (
        <WhatsAppPreviewModal
          recipientLabel={whatsappTarget.recipientLabel}
          mobile={whatsappTarget.mobile}
          initialMessage={whatsappTarget.initialMessage}
          onClose={() => setWhatsappTarget(null)}
        />
      )}

      {statusModalBooking && (
        <ClayModal
          isOpen={true}
          onClose={() => setStatusModalBooking(null)}
          title={`Update Status: ${statusModalBooking.bookingId}`}
          maxWidth="md"
        >
          <form onSubmit={handleStatusSubmit} className="space-y-3 text-xs">
            <ClaySelect
              label="Operational Status *"
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value)}
              options={[
                { value: 'APPROVED', label: 'APPROVED' },
                { value: 'PROCESSING', label: 'PROCESSING' },
                { value: 'DISPATCHED', label: 'DISPATCHED' },
                { value: 'IN_TRANSIT', label: 'IN_TRANSIT' },
                { value: 'OUT_FOR_DELIVERY', label: 'OUT_FOR_DELIVERY' },
                { value: 'DELIVERED', label: 'DELIVERED' },
                { value: 'REJECTED', label: 'REJECTED' },
                { value: 'CANCELLED', label: 'CANCELLED' },
              ]}
            />
            <ClayInput
              label="Assigned Carrier"
              value={statusCarrier}
              onChange={(e) => setStatusCarrier(e.target.value)}
            />
            <ClayInput
              label="Tracking / AWB"
              value={statusAwb}
              onChange={(e) => setStatusAwb(e.target.value)}
            />
            <ClayInput
              label="Final Booking Charge (INR)"
              type="number"
              step="0.01"
              value={statusFinalPrice}
              onChange={(e) => setStatusFinalPrice(e.target.value)}
            />
            <ClayInput
              label="Notes"
              value={statusNotes}
              onChange={(e) => setStatusNotes(e.target.value)}
            />
            <div className="flex justify-end gap-2 pt-2 border-t border-amber-200">
              <ClayButton type="button" variant="ghost" size="sm" onClick={() => setStatusModalBooking(null)}>
                Cancel
              </ClayButton>
              <ClayButton type="submit" variant="primary" size="sm" isLoading={statusSaving}>
                Update Status
              </ClayButton>
            </div>
          </form>
        </ClayModal>
      )}

      {bulkModal && (
        <ClayModal
          isOpen={true}
          onClose={() => setBulkModal(null)}
          title={`Confirm Bulk ${bulkModal.action === 'PICKUP' ? 'Pickup Completion' : 'Status Update'}`}
          maxWidth="md"
        >
          <form onSubmit={handleBulkSubmit} className="space-y-3 text-xs">
            <p className="text-stone-700">
              This will update <strong>{bulkModal.bookingIds.length}</strong> selected booking(s).
              Each record is validated individually on the server.
            </p>
            {bulkModal.action === 'STATUS' && (
              <ClaySelect
                label="Target Status *"
                value={bulkStatus}
                onChange={(e) => setBulkStatus(e.target.value)}
                options={[
                  { value: 'APPROVED', label: 'APPROVED' },
                  { value: 'PROCESSING', label: 'PROCESSING' },
                  { value: 'DISPATCHED', label: 'DISPATCHED' },
                  { value: 'IN_TRANSIT', label: 'IN_TRANSIT' },
                  { value: 'DELIVERED', label: 'DELIVERED' },
                ]}
              />
            )}
            <ClayInput
              label="Audit Notes"
              value={bulkNotes}
              onChange={(e) => setBulkNotes(e.target.value)}
              placeholder="Optional note for audit trail"
            />
            <div className="flex justify-end gap-2 pt-2 border-t border-amber-200">
              <ClayButton type="button" variant="ghost" size="sm" onClick={() => setBulkModal(null)}>
                Cancel
              </ClayButton>
              <ClayButton type="submit" variant="primary" size="sm" isLoading={bulkSaving}>
                Confirm Bulk Update
              </ClayButton>
            </div>
          </form>
        </ClayModal>
      )}

      {cfModalOpen && (
        <ClayModal
          isOpen={true}
          onClose={() => setCfModalOpen(false)}
          title="Admin Custom Field Definitions"
          maxWidth="lg"
        >
          <div className="space-y-4 text-xs">
            <form onSubmit={handleCreateCustomField} className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-end">
              <ClayInput
                label="Key *"
                value={cfKey}
                onChange={(e) => setCfKey(e.target.value)}
                placeholder="e.g. po_number"
              />
              <ClayInput
                label="Label *"
                value={cfLabel}
                onChange={(e) => setCfLabel(e.target.value)}
                placeholder="e.g. PO Number"
              />
              <ClaySelect
                label="Type"
                value={cfType}
                onChange={(e) => setCfType(e.target.value as any)}
                options={[
                  { value: 'TEXT', label: 'Text' },
                  { value: 'NUMBER', label: 'Number' },
                  { value: 'DATE', label: 'Date' },
                ]}
              />
              <ClayButton type="submit" variant="primary" size="sm">
                Add Field
              </ClayButton>
            </form>

            <div className="divide-y divide-amber-100 border border-amber-200 rounded-xl overflow-hidden">
              {cfList.length === 0 ? (
                <p className="p-4 text-center text-stone-500">No admin custom field definitions yet.</p>
              ) : (
                cfList.map((f) => (
                  <div key={f._id} className="p-3 flex items-center justify-between bg-white">
                    <div>
                      <span className="font-bold text-bookify-maroon">{f.label}</span>{' '}
                      <span className="font-mono text-stone-500">({f.key})</span> ·{' '}
                      <span className="text-stone-500">{f.fieldType}</span>
                    </div>
                    <ClayButton
                      size="sm"
                      variant={f.isActive ? 'outline' : 'ghost'}
                      onClick={async () => {
                        await adminUpdateCustomFieldDefinition(token, f._id, { isActive: !f.isActive });
                        const res = await adminGetCustomFieldDefinitions(token);
                        setCfList(res.data || []);
                      }}
                    >
                      {f.isActive ? 'Active (Disable)' : 'Inactive (Enable)'}
                    </ClayButton>
                  </div>
                ))
              )}
            </div>
          </div>
        </ClayModal>
      )}
    </div>
  );
}

export default function AdminBookingsPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-xs font-semibold text-stone-500">
          Loading Admin Bookings workspace...
        </div>
      }
    >
      <AdminBookingsContent />
    </Suspense>
  );
}
