'use client';

import React, { useEffect, useState } from 'react';
import { ClayTable } from '../../../components/ui/ClayTable';
import { ClayBadge } from '../../../components/ui/ClayBadge';
import { ClayButton } from '../../../components/ui/ClayButton';
import { ClayModal } from '../../../components/ui/ClayModal';
import { ClaySelect } from '../../../components/ui/ClaySelect';
import { ClayInput } from '../../../components/ui/ClayInput';
import { adminGetBookings, adminUpdateBookingStatus } from '../../../lib/api';

export default function AdminBookingsPage() {
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  // Selected booking for action modal
  const [selectedBooking, setSelectedBooking] = useState<any>(null);
  const [newStatus, setNewStatus] = useState('APPROVED');
  const [notes, setNotes] = useState('');
  const [assignedCarrier, setAssignedCarrier] = useState('Regional Express Courier');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

  const fetchBookingsList = () => {
    const token = localStorage.getItem('bookify_admin_token') || '';
    if (!token) return;

    setLoading(true);
    adminGetBookings(token, {
      status: statusFilter || undefined,
      search: searchTerm || undefined,
    })
      .then((res) => setBookings(res.data?.items || []))
      .catch((err) => console.error('Failed to load bookings:', err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchBookingsList();
  }, [statusFilter]);

  const handleStatusUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBooking) return;

    const token = localStorage.getItem('bookify_admin_token') || '';
    setIsUpdating(true);

    try {
      await adminUpdateBookingStatus(token, selectedBooking.bookingId, {
        status: newStatus,
        notes,
        assignedCarrier: assignedCarrier || undefined,
        carrierTrackingNumber: trackingNumber || undefined,
      });

      setSelectedBooking(null);
      fetchBookingsList();
    } catch (err: any) {
      alert(err.message || 'Failed to update booking status');
    } finally {
      setIsUpdating(false);
    }
  };

  const getStatusBadgeVariant = (st: string) => {
    switch (st) {
      case 'PENDING_REVIEW':
        return 'amber';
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
        return 'slate';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-bookify-maroon font-serif">
            Booking Requests Management
          </h1>
          <p className="text-xs text-stone-600 mt-0.5">
            Review customer parcel submissions, verify details, and manage dispatch pipeline.
          </p>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs font-semibold px-3 py-2 rounded-xl border border-amber-200 bg-white"
          >
            <option value="">All Statuses</option>
            <option value="PENDING_REVIEW">Pending Review</option>
            <option value="APPROVED">Approved</option>
            <option value="PROCESSING">Processing</option>
            <option value="DISPATCHED">Dispatched</option>
            <option value="DELIVERED">Delivered</option>
            <option value="REJECTED">Rejected</option>
          </select>

          <ClayButton variant="primary" size="sm" onClick={fetchBookingsList}>
            Refresh
          </ClayButton>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12 text-stone-500 font-semibold">Loading bookings...</div>
      ) : bookings.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-2xl border border-amber-200 text-stone-600">
          No bookings match the selected criteria.
        </div>
      ) : (
        <ClayTable
          headers={[
            'Booking ID',
            'Date',
            'Customer',
            'Pickup (Origin)',
            'Receiver (Dest)',
            'Parcel Spec',
            'Status',
            'Actions',
          ]}
        >
          {bookings.map((b) => (
            <tr key={b.bookingId} className="hover:bg-amber-50/50 transition-colors">
              <td className="px-5 py-4 font-mono font-bold text-xs text-bookify-maroon">
                {b.bookingId}
              </td>
              <td className="px-5 py-4 text-xs whitespace-nowrap">
                {new Date(b.createdAt).toLocaleDateString('en-IN')}
              </td>
              <td className="px-5 py-4 text-xs">
                <p className="font-bold text-stone-800">{b.customer.name}</p>
                <p className="text-stone-500">{b.customer.mobile}</p>
              </td>
              <td className="px-5 py-4 text-xs">
                <p className="font-semibold">{b.pickupAddress.city} ({b.pickupAddress.pincode})</p>
                <p className="text-stone-400 text-[11px] truncate max-w-[150px]">{b.pickupAddress.addressLine1}</p>
              </td>
              <td className="px-5 py-4 text-xs">
                <p className="font-semibold">{b.receiverAddress.city} ({b.receiverAddress.pincode})</p>
                <p className="text-stone-400 text-[11px]">{b.receiverAddress.contactPerson}</p>
              </td>
              <td className="px-5 py-4 text-xs whitespace-nowrap">
                <p>{b.parcel.actualWeightKg} kg ({b.parcel.parcelType})</p>
                <p className="text-[11px] text-stone-400">
                  {b.parcel.lengthCm}×{b.parcel.widthCm}×{b.parcel.heightCm} cm
                </p>
              </td>
              <td className="px-5 py-4 whitespace-nowrap">
                <ClayBadge variant={getStatusBadgeVariant(b.status) as any}>
                  {b.status}
                </ClayBadge>
              </td>
              <td className="px-5 py-4 text-xs whitespace-nowrap">
                <ClayButton
                  variant="gold"
                  size="sm"
                  onClick={() => {
                    setSelectedBooking(b);
                    setNewStatus(b.status === 'PENDING_REVIEW' ? 'APPROVED' : b.status);
                  }}
                >
                  Manage Status
                </ClayButton>
              </td>
            </tr>
          ))}
        </ClayTable>
      )}

      {/* Booking Review & Status Update Modal */}
      {selectedBooking && (
        <ClayModal
          isOpen={true}
          onClose={() => setSelectedBooking(null)}
          title={`Manage Consignment: ${selectedBooking.bookingId}`}
          maxWidth="lg"
        >
          <form onSubmit={handleStatusUpdate} className="space-y-4 text-xs sm:text-sm">
            <div className="grid grid-cols-2 gap-4 bg-bookify-cream-light p-3 rounded-xl border border-amber-200">
              <div>
                <p className="text-stone-400 font-semibold uppercase text-[10px]">Customer</p>
                <p className="font-bold">{selectedBooking.customer.name} ({selectedBooking.customer.mobile})</p>
              </div>
              <div>
                <p className="text-stone-400 font-semibold uppercase text-[10px]">Route</p>
                <p className="font-bold">
                  {selectedBooking.pickupAddress.pincode} → {selectedBooking.receiverAddress.pincode} ({selectedBooking.receiverAddress.city})
                </p>
              </div>
            </div>

            <ClaySelect
              label="Update Operational Status *"
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value)}
              options={[
                { value: 'APPROVED', label: 'APPROVED - Booking Accepted' },
                { value: 'PROCESSING', label: 'PROCESSING - Pickup In Progress' },
                { value: 'DISPATCHED', label: 'DISPATCHED - Handed to Carrier' },
                { value: 'DELIVERED', label: 'DELIVERED - Completed' },
                { value: 'REJECTED', label: 'REJECTED - Non-Serviceable / Prohibited' },
                { value: 'CANCELLED', label: 'CANCELLED - Cancelled by Shipper' },
              ]}
            />

            <ClayInput
              label="Assigned Carrier / Logistics Network"
              value={assignedCarrier}
              onChange={(e) => setAssignedCarrier(e.target.value)}
              placeholder="e.g. Regional Express Courier / Intra-City Van"
            />

            <ClayInput
              label="Carrier Tracking / Airway Bill (AWB)"
              value={trackingNumber}
              onChange={(e) => setTrackingNumber(e.target.value)}
              placeholder="e.g. AWB987654321"
            />

            <ClayInput
              label="Internal Operations Notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Scheduled for morning pickup at 11 AM"
            />

            <div className="pt-3 border-t border-amber-200 flex justify-end gap-3">
              <ClayButton
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setSelectedBooking(null)}
              >
                Cancel
              </ClayButton>
              <ClayButton type="submit" variant="primary" size="md" isLoading={isUpdating}>
                Update Booking
              </ClayButton>
            </div>
          </form>
        </ClayModal>
      )}
    </div>
  );
}

