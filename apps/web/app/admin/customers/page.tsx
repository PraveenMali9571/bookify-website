'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { ClayTable } from '../../../components/ui/ClayTable';
import { ClayBadge } from '../../../components/ui/ClayBadge';
import { ClayButton } from '../../../components/ui/ClayButton';
import { ClayModal } from '../../../components/ui/ClayModal';
import { ClayInput } from '../../../components/ui/ClayInput';
import { ClayCard } from '../../../components/ui/ClayCard';
import { ClayStatCard } from '../../../components/ui/ClayStatCard';
import { CompactFilterBar } from '../../../components/admin/bookings/CompactFilterBar';
import {
  adminGetCustomers,
  adminApproveCustomer,
  adminRejectCustomer,
  adminSuspendCustomer,
} from '../../../lib/api';
import { whatsappLink } from '../../../lib/shipping';
import { Users, CheckCircle2, Clock, Ban, XCircle, ListFilter, Eye } from 'lucide-react';

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [searchDebounced, setSearchDebounced] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Selected customer for viewing details
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);

  // Modals
  const [approveModalCustomer, setApproveModalCustomer] = useState<any>(null);
  const [approvedResult, setApprovedResult] = useState<{
    customerId: string;
    customerCode?: string;
    loginId?: string;
    setupToken: string;
    setupUrl: string;
    customer: any;
  } | null>(null);

  const [rejectModalCustomer, setRejectModalCustomer] = useState<any>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const [suspendModalCustomer, setSuspendModalCustomer] = useState<any>(null);
  const [suspensionReason, setSuspensionReason] = useState('');

  const [actionLoading, setActionLoading] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [fetchError, setFetchError] = useState('');

  useEffect(() => {
    const t = setTimeout(() => {
      setSearchDebounced(searchTerm);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchTerm]);

  const fetchCustomersList = useCallback(() => {
    const token = localStorage.getItem('bookify_admin_token') || '';
    if (!token) {
      setFetchError('Admin session token missing. Please sign out and log in again.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setFetchError('');
    adminGetCustomers(token, {
      status: statusFilter || undefined,
      search: searchDebounced || undefined,
      page,
      limit: 20,
    })
      .then((res) => {
        setCustomers(res.data?.items || []);
        setTotal(res.data?.total || 0);
        setTotalPages(res.data?.totalPages || 1);
      })
      .catch((err) => {
        setFetchError(err?.message || 'Failed to load customers from API.');
        setCustomers([]);
      })
      .finally(() => setLoading(false));
  }, [statusFilter, searchDebounced, page]);

  useEffect(() => {
    fetchCustomersList();
  }, [fetchCustomersList]);

  useEffect(() => {
    const handleLiveCustomerUpdate = () => {
      fetchCustomersList();
    };
    window.addEventListener('bookify:admin-customer-updated', handleLiveCustomerUpdate);
    return () => window.removeEventListener('bookify:admin-customer-updated', handleLiveCustomerUpdate);
  }, [fetchCustomersList]);

  const handleApprove = async () => {
    if (!approveModalCustomer) return;
    const token = localStorage.getItem('bookify_admin_token') || '';
    setActionLoading(true);

    try {
      const res = await adminApproveCustomer(token, approveModalCustomer._id);
      const siteUrl = window.location.origin;
      const setupUrl = `${siteUrl}/customer/setup-password?token=${res.data.setupToken}`;

      setApprovedResult({
        customerId: res.data.customerId,
        customerCode: res.data.customerCode,
        loginId: res.data.loginId,
        setupToken: res.data.setupToken,
        setupUrl,
        customer: approveModalCustomer,
      });

      fetchCustomersList();
    } catch (err: any) {
      alert(err.message || 'Failed to approve customer');
      setApproveModalCustomer(null);
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectModalCustomer || !rejectionReason.trim()) return;

    const token = localStorage.getItem('bookify_admin_token') || '';
    setActionLoading(true);

    try {
      await adminRejectCustomer(token, rejectModalCustomer._id, rejectionReason);
      setRejectModalCustomer(null);
      setRejectionReason('');
      fetchCustomersList();
    } catch (err: any) {
      alert(err.message || 'Failed to reject registration');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSuspend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!suspendModalCustomer || !suspensionReason.trim()) return;

    const token = localStorage.getItem('bookify_admin_token') || '';
    setActionLoading(true);

    try {
      await adminSuspendCustomer(token, suspendModalCustomer._id, suspensionReason);
      setSuspendModalCustomer(null);
      setSuspensionReason('');
      fetchCustomersList();
    } catch (err: any) {
      alert(err.message || 'Failed to suspend customer account');
    } finally {
      setActionLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PENDING_APPROVAL':
        return <ClayBadge variant="amber">PENDING APPROVAL</ClayBadge>;
      case 'APPROVED':
        return <ClayBadge variant="green">APPROVED</ClayBadge>;
      case 'REJECTED':
        return <ClayBadge variant="maroon">REJECTED</ClayBadge>;
      case 'SUSPENDED':
        return <ClayBadge variant="slate">SUSPENDED</ClayBadge>;
      default:
        return <ClayBadge variant="slate">{status}</ClayBadge>;
    }
  };

  const pageApproved = customers.filter((c) => c.status === 'APPROVED').length;
  const pagePending = customers.filter((c) => c.status === 'PENDING_APPROVAL').length;
  const pageSuspended = customers.filter((c) => c.status === 'SUSPENDED').length;
  const pageRejected = customers.filter((c) => c.status === 'REJECTED').length;

  return (
    <div className="space-y-3">
      {/* Compact Page Header */}
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-lg sm:text-xl font-black text-bookify-maroon font-serif">
          Customers
        </h1>
      </div>

      {/* Compact Top KPIs: 3-col mobile, 5-col desktop */}
      <div className="grid grid-cols-3 lg:grid-cols-5 gap-2">
        <ClayStatCard compact icon={<Users />} title="Total Matched" value={total} />
        <ClayStatCard compact icon={<CheckCircle2 />} title="Approved (Pg)" value={pageApproved} />
        <ClayStatCard compact icon={<Clock />} title="Pending (Pg)" value={pagePending} />
        <ClayStatCard compact icon={<Ban />} title="Suspended (Pg)" value={pageSuspended} />
        <ClayStatCard compact icon={<XCircle />} title="Rejected (Pg)" value={pageRejected} />
      </div>

      {/* Persistent Icon-Based Filter Toolbar */}
      <CompactFilterBar
        searchValue={searchTerm}
        searchPlaceholder="Name, Mobile, BK-CUS, Login ID..."
        onSearchChange={setSearchTerm}
        onRefresh={fetchCustomersList}
        onResetAll={() => {
          setSearchTerm('');
          setStatusFilter('');
          setPage(1);
        }}
        filters={[
          {
            id: 'customerStatus',
            label: 'Status',
            value: statusFilter,
            defaultValue: '',
            icon: <ListFilter />,
            onChange: (val) => {
              setStatusFilter(val);
              setPage(1);
            },
            options: [
              { value: '', label: 'All Statuses' },
              { value: 'PENDING_APPROVAL', label: 'Pending Approval' },
              { value: 'APPROVED', label: 'Approved' },
              { value: 'REJECTED', label: 'Rejected' },
              { value: 'SUSPENDED', label: 'Suspended' },
            ],
          },
        ]}
      />

      {fetchError && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold">
          {fetchError}
        </div>
      )}

      {/* Desktop Customers Table */}
      <div className="hidden md:block">
        <ClayTable
          headers={[
            'Customer ID',
            'Full Name',
            'Mobile',
            'City / State',
            'PIN',
            'Registered',
            'Status',
            'Actions',
          ]}
        >
          {loading ? (
            <tr>
              <td colSpan={8} className="text-center py-8 text-stone-500 font-semibold text-xs">
                Loading customers...
              </td>
            </tr>
          ) : customers.length === 0 ? (
            <tr>
              <td colSpan={8} className="text-center py-8 text-stone-500 text-xs">
                No customer records match filter criteria.
              </td>
            </tr>
          ) : (
            customers.map((c) => (
              <tr key={c._id} className="hover:bg-amber-50/50 transition-colors text-left">
                <td className="px-3 py-2 font-mono font-bold text-xs text-bookify-maroon whitespace-nowrap">
                  <div>{c.loginId || c.customerId || <span className="text-stone-400 italic font-sans font-normal">Pending</span>}</div>
                  {c.loginId && c.customerId && (
                    <div className="text-[10px] text-stone-500 font-normal">{c.customerId}</div>
                  )}
                </td>
                <td className="px-3 py-2 font-semibold text-xs text-stone-800">
                  {c.fullName}
                </td>
                <td className="px-3 py-2 font-mono text-xs text-stone-700 whitespace-nowrap">
                  {c.mobile}
                </td>
                <td className="px-3 py-2 text-xs text-stone-600">
                  {c.registeredAddress?.city}, {c.registeredAddress?.state}
                </td>
                <td className="px-3 py-2 font-mono text-xs text-stone-600 whitespace-nowrap">
                  {c.registeredAddress?.pincode}
                </td>
                <td className="px-3 py-2 text-xs text-stone-500 whitespace-nowrap">
                  {c.createdAt ? new Date(c.createdAt).toLocaleDateString('en-IN') : '—'}
                </td>
                <td className="px-3 py-2 whitespace-nowrap">
                  {getStatusBadge(c.status)}
                </td>
                <td className="px-3 py-2 whitespace-nowrap">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setSelectedCustomer(c)}
                      aria-label={`View ${c.fullName}`}
                      className="px-2 py-1 text-xs font-semibold rounded-lg bg-amber-100 text-amber-900 hover:bg-amber-200 transition-colors inline-flex items-center gap-1"
                    >
                      <Eye className="w-3 h-3" />
                      <span>View</span>
                    </button>

                    {c.status === 'PENDING_APPROVAL' && (
                      <>
                        <button
                          type="button"
                          onClick={() => setApproveModalCustomer(c)}
                          className="px-2 py-1 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => setRejectModalCustomer(c)}
                          className="px-2 py-1 text-xs font-semibold rounded-lg bg-red-600 text-white hover:bg-red-700 transition-colors"
                        >
                          Reject
                        </button>
                      </>
                    )}

                    {c.status === 'APPROVED' && (
                      <button
                        type="button"
                        onClick={() => setSuspendModalCustomer(c)}
                        className="px-2 py-1 text-xs font-semibold rounded-lg bg-stone-200 text-stone-800 hover:bg-stone-300 transition-colors"
                      >
                        Suspend
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))
          )}
        </ClayTable>
      </div>

      {/* Mobile Responsive Customer Card Grid (2-col on >= sm, 1-col on narrow mobile) */}
      <div className="md:hidden">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-32 rounded-clay bg-white/80 border border-amber-200 animate-pulse" />
            ))}
          </div>
        ) : customers.length === 0 ? (
          <ClayCard variant="flat" className="!p-6 text-center text-xs text-stone-500">
            No customer records match filter criteria.
          </ClayCard>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {customers.map((c) => (
              <ClayCard key={c._id} variant="flat" className="!p-3 space-y-2 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-black text-bookify-maroon truncate">{c.fullName}</h3>
                    <p className="font-mono text-[11px] text-stone-500 truncate">
                      {c.loginId || c.customerId || 'Pending ID'}
                    </p>
                  </div>
                  {getStatusBadge(c.status)}
                </div>

                <div className="bg-bookify-cream/60 rounded-lg px-2.5 py-1.5 border border-amber-100 space-y-0.5 text-[11px]">
                  <p className="font-mono font-semibold text-stone-700">{c.mobile}</p>
                  <p className="text-stone-600 truncate">
                    {c.registeredAddress?.city}, {c.registeredAddress?.state} - {c.registeredAddress?.pincode}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1 border-t border-amber-100">
                  <span className="text-[10px] text-stone-400">
                    {c.createdAt ? new Date(c.createdAt).toLocaleDateString('en-IN') : '—'}
                  </span>
                  <div className="flex flex-wrap gap-1">
                    <button
                      type="button"
                      onClick={() => setSelectedCustomer(c)}
                      className="px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-amber-100 text-amber-900"
                    >
                      View
                    </button>
                    {c.status === 'PENDING_APPROVAL' && (
                      <>
                        <button
                          type="button"
                          onClick={() => setApproveModalCustomer(c)}
                          className="px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => setRejectModalCustomer(c)}
                          className="px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-red-600 text-white"
                        >
                          Reject
                        </button>
                      </>
                    )}
                    {c.status === 'APPROVED' && (
                      <button
                        type="button"
                        onClick={() => setSuspendModalCustomer(c)}
                        className="px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-stone-200 text-stone-800"
                      >
                        Suspend
                      </button>
                    )}
                  </div>
                </div>
              </ClayCard>
            ))}
          </div>
        )}
      </div>

      {/* Pagination */}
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
              onClick={() => setPage((p) => p - 1)}
            >
              Prev
            </ClayButton>
            <ClayButton
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </ClayButton>
          </div>
        </div>
      )}

      {/* MODAL 1: View Customer Full Details */}
      <ClayModal
        isOpen={!!selectedCustomer}
        onClose={() => setSelectedCustomer(null)}
        title="Customer Complete Details"
        maxWidth="lg"
      >
        {selectedCustomer && (
          <div className="space-y-4 text-xs text-stone-700">
            <div className="grid grid-cols-2 gap-4 p-4 rounded-xl bg-bookify-cream border border-amber-200">
              <div>
                <p className="text-[10px] uppercase font-bold text-stone-500">Full Name</p>
                <p className="font-bold text-sm text-bookify-maroon mt-0.5">{selectedCustomer.fullName}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase font-bold text-stone-500">Customer Identity</p>
                <p className="font-mono font-bold text-sm text-bookify-maroon mt-0.5">
                  {selectedCustomer.loginId || selectedCustomer.customerId || 'Not Assigned (Pending)'}
                </p>
                {selectedCustomer.customerCode && (
                  <p className="font-mono text-[11px] text-stone-500">
                    Code: {selectedCustomer.customerCode} · {selectedCustomer.customerId}
                  </p>
                )}
              </div>
              <div>
                <p className="text-[10px] uppercase font-bold text-stone-500">Mobile Number</p>
                <p className="font-mono text-sm mt-0.5">{selectedCustomer.mobile}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase font-bold text-stone-500">Email Address</p>
                <p className="mt-0.5">{selectedCustomer.email || 'None Provided'}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase font-bold text-stone-500">Account Status</p>
                <div className="mt-1">{getStatusBadge(selectedCustomer.status)}</div>
              </div>
              <div>
                <p className="text-[10px] uppercase font-bold text-stone-500">Registration Date</p>
                <p className="mt-0.5">{new Date(selectedCustomer.createdAt).toLocaleString('en-IN')}</p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-white border border-amber-200 space-y-2">
              <h4 className="font-bold text-bookify-maroon text-sm">Registered KYC Address</h4>
              <p className="text-stone-800 font-medium">
                {selectedCustomer.registeredAddress?.addressLine1}
                {selectedCustomer.registeredAddress?.addressLine2 && `, ${selectedCustomer.registeredAddress.addressLine2}`}
              </p>
              {selectedCustomer.registeredAddress?.landmark && (
                <p className="text-stone-500">Landmark: {selectedCustomer.registeredAddress.landmark}</p>
              )}
              <p className="text-stone-700 font-semibold">
                {selectedCustomer.registeredAddress?.city}, {selectedCustomer.registeredAddress?.state} -{' '}
                <span className="font-mono text-bookify-maroon">{selectedCustomer.registeredAddress?.pincode}</span>
              </p>
            </div>

            {selectedCustomer.rejectionReason && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-800">
                <span className="font-bold">Rejection Reason:</span> {selectedCustomer.rejectionReason}
              </div>
            )}

            {selectedCustomer.suspensionReason && (
              <div className="p-3 bg-stone-100 border border-stone-300 rounded-xl text-stone-800">
                <span className="font-bold">Suspension Reason:</span> {selectedCustomer.suspensionReason}
              </div>
            )}

            <div className="flex justify-end pt-2">
              <ClayButton variant="ghost" size="sm" onClick={() => setSelectedCustomer(null)}>
                Close
              </ClayButton>
            </div>
          </div>
        )}
      </ClayModal>

      {/* MODAL 2: Approve Customer Confirmation */}
      <ClayModal
        isOpen={!!approveModalCustomer && !approvedResult}
        onClose={() => setApproveModalCustomer(null)}
        title="Approve Customer Registration"
        maxWidth="md"
      >
        {approveModalCustomer && (
          <div className="space-y-4">
            <p className="text-sm text-stone-700">
              Are you sure you want to approve customer registration for{' '}
              <strong className="text-bookify-maroon">{approveModalCustomer.fullName}</strong> (
              {approveModalCustomer.mobile})?
            </p>
            <p className="text-xs text-stone-500">
              Approving will automatically allocate the next unique Customer ID (e.g. BK-CUS-000001) and generate a secure 24-hour single-use password setup link.
            </p>

            <div className="flex justify-end space-x-2 pt-4 border-t border-amber-200">
              <ClayButton
                variant="ghost"
                size="sm"
                onClick={() => setApproveModalCustomer(null)}
                disabled={actionLoading}
              >
                Cancel
              </ClayButton>
              <ClayButton
                variant="primary"
                size="sm"
                onClick={handleApprove}
                isLoading={actionLoading}
              >
                Confirm Approval & Generate ID
              </ClayButton>
            </div>
          </div>
        )}
      </ClayModal>

      {/* MODAL 3: Approval Success & Credential Dispatch */}
      <ClayModal
        isOpen={!!approvedResult}
        onClose={() => {
          setApprovedResult(null);
          setApproveModalCustomer(null);
        }}
        title="✓ Customer Approved & Credentials Generated"
        maxWidth="md"
      >
        {approvedResult && (
          <div className="space-y-4 text-xs">
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 space-y-2">
              <p className="font-bold text-sm">Account Activated Successfully</p>
              <p>
                Customer: <strong>{approvedResult.customer.fullName}</strong> ({approvedResult.customer.mobile})
              </p>
              <div className="flex items-center justify-between bg-white p-2.5 rounded-lg border border-emerald-200">
                <div>
                  <span className="text-[10px] uppercase font-bold text-stone-500">Allocated Login / Customer ID:</span>
                  <p className="font-mono text-base font-extrabold text-bookify-maroon">
                    {approvedResult.loginId || approvedResult.customerId}
                  </p>
                  {approvedResult.loginId && (
                    <p className="font-mono text-[11px] text-stone-500">
                      Customer ID: {approvedResult.customerId} · Code: {approvedResult.customerCode}
                    </p>
                  )}
                </div>
                <ClayButton
                  variant="gold"
                  size="sm"
                  onClick={() => copyToClipboard(approvedResult.loginId || approvedResult.customerId)}
                >
                  Copy ID
                </ClayButton>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-bookify-brown block">Single-Use Password Setup Link (Valid 24h):</label>
              <div className="flex items-center space-x-2">
                <input
                  type="text"
                  readOnly
                  value={approvedResult.setupUrl}
                  className="w-full text-xs font-mono p-2 rounded-lg bg-stone-100 border border-stone-300 select-all"
                />
                <ClayButton
                  variant="primary"
                  size="sm"
                  onClick={() => copyToClipboard(approvedResult.setupUrl)}
                >
                  {copiedLink ? 'Copied!' : 'Copy'}
                </ClayButton>
              </div>
            </div>

            {/* Instant WhatsApp Dispatch Trigger */}
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-2">
              <p className="font-bold text-bookify-maroon">Send to Customer via WhatsApp</p>
              <p className="text-stone-600">
                Click below to open a pre-filled WhatsApp message directly to the customer&apos;s mobile number:
              </p>
              <ClayButton
                variant="gold"
                size="md"
                className="w-full"
                onClick={() => {
                  const idSummary = approvedResult.loginId
                    ? `Login ID: ${approvedResult.loginId} (Customer ID: ${approvedResult.customerId})`
                    : `Customer ID: ${approvedResult.customerId}`;
                  const message = `Hello ${approvedResult.customer.fullName}! Your Bookify logistics account has been approved.\n\nYour ${idSummary}\n\nPlease click the link below to set your password and access your dashboard:\n${approvedResult.setupUrl}\n\nThank you for choosing Bookify Logistics!`;
                  window.open(whatsappLink(approvedResult.customer.mobile, message), '_blank');
                }}
              >
                💬 Open in WhatsApp & Send Credentials
              </ClayButton>
            </div>

            <div className="flex justify-end pt-2">
              <ClayButton
                variant="ghost"
                size="sm"
                onClick={() => {
                  setApprovedResult(null);
                  setApproveModalCustomer(null);
                }}
              >
                Done
              </ClayButton>
            </div>
          </div>
        )}
      </ClayModal>

      {/* MODAL 4: Reject Customer with Mandatory Reason */}
      <ClayModal
        isOpen={!!rejectModalCustomer}
        onClose={() => setRejectModalCustomer(null)}
        title="Reject Customer Registration"
        maxWidth="md"
      >
        {rejectModalCustomer && (
          <form onSubmit={handleReject} className="space-y-4">
            <p className="text-sm text-stone-700">
              Reject registration for{' '}
              <strong className="text-bookify-maroon">{rejectModalCustomer.fullName}</strong>. Please enter the reason for rejection:
            </p>

            <ClayInput
              label="Rejection Reason"
              placeholder="e.g. Incomplete address, unverifiable mobile number..."
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              required
            />

            <div className="flex justify-end space-x-2 pt-4 border-t border-amber-200">
              <ClayButton
                variant="ghost"
                size="sm"
                onClick={() => setRejectModalCustomer(null)}
                disabled={actionLoading}
              >
                Cancel
              </ClayButton>
              <ClayButton
                variant="primary"
                size="sm"
                type="submit"
                disabled={!rejectionReason.trim()}
                isLoading={actionLoading}
              >
                Reject Registration
              </ClayButton>
            </div>
          </form>
        )}
      </ClayModal>

      {/* MODAL 5: Suspend Customer with Mandatory Reason */}
      <ClayModal
        isOpen={!!suspendModalCustomer}
        onClose={() => setSuspendModalCustomer(null)}
        title="Suspend Customer Account"
        maxWidth="md"
      >
        {suspendModalCustomer && (
          <form onSubmit={handleSuspend} className="space-y-4">
            <p className="text-sm text-stone-700">
              Suspend account for{' '}
              <strong className="text-bookify-maroon">{suspendModalCustomer.fullName}</strong> (
              {suspendModalCustomer.customerId}). This will immediately block their login and booking capabilities.
            </p>

            <ClayInput
              label="Suspension Reason"
              placeholder="e.g. Account security dispute, policy breach..."
              value={suspensionReason}
              onChange={(e) => setSuspensionReason(e.target.value)}
              required
            />

            <div className="flex justify-end space-x-2 pt-4 border-t border-amber-200">
              <ClayButton
                variant="ghost"
                size="sm"
                onClick={() => setSuspendModalCustomer(null)}
                disabled={actionLoading}
              >
                Cancel
              </ClayButton>
              <ClayButton
                variant="primary"
                size="sm"
                type="submit"
                disabled={!suspensionReason.trim()}
                isLoading={actionLoading}
              >
                Suspend Account
              </ClayButton>
            </div>
          </form>
        )}
      </ClayModal>
    </div>
  );
}
