'use client';

import React, { useEffect, useState } from 'react';
import { ClayModal } from '@/components/ui/ClayModal';
import { ClayInput } from '@/components/ui/ClayInput';
import { ClaySelect } from '@/components/ui/ClaySelect';
import { ClayButton } from '@/components/ui/ClayButton';
import { ClayBadge } from '@/components/ui/ClayBadge';
import { PdfDocumentViewer } from '@/components/shipment/PdfDocumentViewer';
import {
  adminFetchSingleBookingPdfBlob,
  adminGetBookingById,
  adminUpdateBookingDetails,
  adminUpdateBookingPickup,
  adminUpdateBookingPayment,
} from '@/lib/api';
import { buildBookingPdfFilename, printPdfBytes, savePdfBytesToDevice } from '@/lib/pdfDeviceAdapter';
import { volumetricWeightKg, chargeableWeightKg, whatsappLink } from '@/lib/shipping';

/* =========================================================
   1. PREFILLED BOOKING DETAIL & EDIT MODAL
   ========================================================= */
export function PrefilledBookingFormModal({
  bookingId,
  token,
  onClose,
  onSaved,
}: {
  bookingId: string;
  token: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [booking, setBooking] = useState<any>(null);
  const [dirty, setDirty] = useState(false);

  // Editable form state
  const [receiverContact, setReceiverContact] = useState('');
  const [receiverMobile, setReceiverMobile] = useState('');
  const [receiverLine1, setReceiverLine1] = useState('');
  const [receiverCity, setReceiverCity] = useState('');
  const [receiverState, setReceiverState] = useState('');
  const [receiverPin, setReceiverPin] = useState('');
  const [contents, setContents] = useState('');
  const [actualWeight, setActualWeight] = useState('0.5');
  const [lengthCm, setLengthCm] = useState('10');
  const [widthCm, setWidthCm] = useState('10');
  const [heightCm, setHeightCm] = useState('10');
  const [boxesCount, setBoxesCount] = useState('1');
  const [assignedCarrier, setAssignedCarrier] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [finalPriceInr, setFinalPriceInr] = useState('');
  const [internalNotes, setInternalNotes] = useState('');
  const [customFields, setCustomFields] = useState<
    Array<{ key: string; label: string; fieldType: 'TEXT' | 'NUMBER' | 'DATE'; value: string }>
  >([]);

  useEffect(() => {
    setLoading(true);
    setError('');
    adminGetBookingById(token, bookingId)
      .then((res) => {
        const b = res.data;
        setBooking(b);
        setReceiverContact(b.receiverAddress?.contactPerson || '');
        setReceiverMobile(b.receiverAddress?.mobile || '');
        setReceiverLine1(b.receiverAddress?.addressLine1 || '');
        setReceiverCity(b.receiverAddress?.city || '');
        setReceiverState(b.receiverAddress?.state || '');
        setReceiverPin(b.receiverAddress?.pincode || '');
        setContents(b.parcel?.contentsDescription || '');
        setActualWeight(String(b.parcel?.actualWeightKg ?? 0.5));
        setLengthCm(String(b.parcel?.lengthCm ?? 10));
        setWidthCm(String(b.parcel?.widthCm ?? 10));
        setHeightCm(String(b.parcel?.heightCm ?? 10));
        setBoxesCount(String(b.shipmentBilling?.boxesCount ?? 1));
        setAssignedCarrier(b.assignedCarrier || '');
        setTrackingNumber(b.carrierTrackingNumber || '');
        setFinalPriceInr(typeof b.finalPriceInr === 'number' ? String(b.finalPriceInr) : '');
        setInternalNotes(b.internalNotes || '');
        setCustomFields(Array.isArray(b.customFields) ? b.customFields : []);
        setDirty(false);
      })
      .catch((err) => setError(err?.message || 'Failed to load booking details'))
      .finally(() => setLoading(false));
  }, [bookingId, token]);

  const handleClose = () => {
    if (dirty && !window.confirm('You have unsaved changes. Discard and close?')) {
      return;
    }
    onClose();
  };

  const isDispatchedLocked =
    booking &&
    ['DISPATCHED', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED'].includes(booking.status);

  const volWt = volumetricWeightKg(
    Number(lengthCm) || 0,
    Number(widthCm) || 0,
    Number(heightCm) || 0
  );
  const chgWt = chargeableWeightKg(Number(actualWeight) || 0, volWt);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!booking) return;
    setSaving(true);
    setError('');

    try {
      const payload: any = {
        assignedCarrier: assignedCarrier || undefined,
        carrierTrackingNumber: trackingNumber || undefined,
        internalNotes: internalNotes || undefined,
        finalPriceInr: finalPriceInr.trim() !== '' ? Number(finalPriceInr) : undefined,
        customFields,
        expectedUpdatedAt: booking.updatedAt,
      };

      if (!isDispatchedLocked) {
        payload.receiverAddress = {
          ...booking.receiverAddress,
          contactPerson: receiverContact,
          mobile: receiverMobile,
          addressLine1: receiverLine1,
          city: receiverCity,
          state: receiverState,
          pincode: receiverPin,
        };
        payload.parcel = {
          parcelType: booking.parcel?.parcelType || 'PACKAGE',
          contentsDescription: contents,
          actualWeightKg: Number(actualWeight),
          lengthCm: Number(lengthCm),
          widthCm: Number(widthCm),
          heightCm: Number(heightCm),
          declaredValueInr: booking.parcel?.declaredValueInr,
        };
        if (booking.shipmentBilling) {
          payload.shipmentBilling = {
            ...booking.shipmentBilling,
            boxesCount: Number(boxesCount) || 1,
          };
        }
      }

      await adminUpdateBookingDetails(token, booking.bookingId, payload);
      setDirty(false);
      onSaved();
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to save booking changes');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ClayModal
      isOpen={true}
      onClose={handleClose}
      title={`Booking Form: ${bookingId}`}
      maxWidth="xl"
    >
      {loading ? (
        <div className="py-10 text-center text-xs font-semibold text-stone-500">
          Loading booking record...
        </div>
      ) : !booking ? (
        <div className="p-4 text-xs text-red-700 font-semibold">{error || 'Booking not found.'}</div>
      ) : (
        <form
          onSubmit={handleSubmit}
          onChange={() => setDirty(true)}
          className="space-y-4 max-h-[75vh] overflow-y-auto pr-1 text-xs"
        >
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 font-semibold">
              {error}
            </div>
          )}

          {/* Read-only Immutable Identifiers */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-bookify-cream-light p-3 rounded-xl border border-amber-200">
            <div>
              <span className="text-[10px] uppercase text-stone-400 font-bold block">Booking ID</span>
              <span className="font-mono font-bold text-bookify-maroon">{booking.bookingId}</span>
            </div>
            <div>
              <span className="text-[10px] uppercase text-stone-400 font-bold block">Customer</span>
              <span className="font-bold">
                {booking.customerCustomId || booking.customerCode || booking.customer?.name}
              </span>
            </div>
            <div>
              <span className="text-[10px] uppercase text-stone-400 font-bold block">IST Date / Serial</span>
              <span className="font-mono">
                {booking.dateKey || 'Legacy'} {booking.dailySerial ? `#${booking.dailySerial}` : ''}
              </span>
            </div>
            <div>
              <span className="text-[10px] uppercase text-stone-400 font-bold block">Lifecycle</span>
              <ClayBadge variant="gold">{booking.status}</ClayBadge>
            </div>
          </div>

          {isDispatchedLocked && (
            <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900">
              Addresses and parcel dimensions are locked because status is <strong>{booking.status}</strong>. You may still update Carrier, AWB, Final Charge, Custom Fields, and Internal Notes.
            </div>
          )}

          {/* Sender Snapshot (Read-only summary) */}
          <div className="p-3 rounded-xl bg-stone-50 border border-stone-200">
            <p className="text-[10px] uppercase font-black text-stone-500 mb-1">
              Sender / Pickup Address (Read-Only Snapshot)
            </p>
            <p className="font-semibold">
              {booking.pickupAddress?.contactPerson} ({booking.pickupAddress?.mobile})
            </p>
            <p className="text-stone-600">
              {booking.pickupAddress?.addressLine1}, {booking.pickupAddress?.city},{' '}
              {booking.pickupAddress?.state} - {booking.pickupAddress?.pincode}
            </p>
          </div>

          {/* Receiver Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <ClayInput
              label="Receiver Name *"
              value={receiverContact}
              disabled={isDispatchedLocked}
              onChange={(e) => setReceiverContact(e.target.value)}
            />
            <ClayInput
              label="Receiver Mobile *"
              value={receiverMobile}
              disabled={isDispatchedLocked}
              onChange={(e) => setReceiverMobile(e.target.value)}
            />
            <div className="sm:col-span-2">
              <ClayInput
                label="Receiver Address Line 1 *"
                value={receiverLine1}
                disabled={isDispatchedLocked}
                onChange={(e) => setReceiverLine1(e.target.value)}
              />
            </div>
            <ClayInput
              label="City *"
              value={receiverCity}
              disabled={isDispatchedLocked}
              onChange={(e) => setReceiverCity(e.target.value)}
            />
            <div className="grid grid-cols-2 gap-2">
              <ClayInput
                label="State *"
                value={receiverState}
                disabled={isDispatchedLocked}
                onChange={(e) => setReceiverState(e.target.value)}
              />
              <ClayInput
                label="PIN Code *"
                value={receiverPin}
                disabled={isDispatchedLocked}
                onChange={(e) => setReceiverPin(e.target.value)}
              />
            </div>
          </div>

          {/* Parcel & Dimensions */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            <div className="col-span-2 sm:col-span-5">
              <ClayInput
                label="Contents Description *"
                value={contents}
                disabled={isDispatchedLocked}
                onChange={(e) => setContents(e.target.value)}
              />
            </div>
            <ClayInput
              label="Weight (kg)"
              type="number"
              step="0.01"
              value={actualWeight}
              disabled={isDispatchedLocked}
              onChange={(e) => setActualWeight(e.target.value)}
            />
            <ClayInput
              label="L (cm)"
              type="number"
              value={lengthCm}
              disabled={isDispatchedLocked}
              onChange={(e) => setLengthCm(e.target.value)}
            />
            <ClayInput
              label="W (cm)"
              type="number"
              value={widthCm}
              disabled={isDispatchedLocked}
              onChange={(e) => setWidthCm(e.target.value)}
            />
            <ClayInput
              label="H (cm)"
              type="number"
              value={heightCm}
              disabled={isDispatchedLocked}
              onChange={(e) => setHeightCm(e.target.value)}
            />
            <ClayInput
              label="Boxes"
              type="number"
              value={boxesCount}
              disabled={isDispatchedLocked}
              onChange={(e) => setBoxesCount(e.target.value)}
            />
          </div>
          <p className="text-[11px] font-mono text-stone-500">
            Computed Volumetric: {volWt.toFixed(2)} kg · Chargeable: {chgWt.toFixed(2)} kg
          </p>

          {/* Carrier, AWB & Authoritative Charge */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <ClayInput
              label="Assigned Carrier"
              value={assignedCarrier}
              onChange={(e) => setAssignedCarrier(e.target.value)}
              placeholder="e.g. India Post Speed Post"
            />
            <ClayInput
              label="Tracking / AWB Number"
              value={trackingNumber}
              onChange={(e) => setTrackingNumber(e.target.value)}
              placeholder="e.g. ED123456789IN"
            />
            <ClayInput
              label="Final Booking Charge (INR)"
              type="number"
              step="0.01"
              value={finalPriceInr}
              onChange={(e) => setFinalPriceInr(e.target.value)}
              placeholder="Not recorded"
            />
          </div>

          <ClayInput
            label="Internal Operations Notes"
            value={internalNotes}
            onChange={(e) => setInternalNotes(e.target.value)}
          />

          {/* Custom Fields */}
          {customFields.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-amber-200">
              <p className="text-[11px] font-bold text-bookify-maroon">Custom Fields</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {customFields.map((cf, idx) => (
                  <ClayInput
                    key={cf.key}
                    label={cf.label}
                    value={cf.value}
                    maxLength={20}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCustomFields((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, value: val } : item))
                      );
                    }}
                  />
                ))}
              </div>
            </div>
          )}

          <div className="pt-3 border-t border-amber-200 flex justify-end gap-2">
            <ClayButton type="button" variant="ghost" size="sm" onClick={handleClose}>
              Cancel
            </ClayButton>
            <ClayButton type="submit" variant="primary" size="md" isLoading={saving}>
              Save Changes
            </ClayButton>
          </div>
        </form>
      )}
    </ClayModal>
  );
}

/* =========================================================
   2. PICKUP MANAGEMENT MODAL
   ========================================================= */
export function PickupActionModal({
  booking,
  token,
  userRole,
  onClose,
  onUpdated,
}: {
  booking: any;
  token: string;
  userRole: string;
  onClose: () => void;
  onUpdated: () => void;
}) {
  const isCompleted = booking.pickup?.status === 'COMPLETED';
  const [status, setStatus] = useState<'PENDING' | 'COMPLETED'>('COMPLETED');
  const [notes, setNotes] = useState(booking.pickup?.notes || '');
  const [correctionReason, setCorrectionReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await adminUpdateBookingPickup(token, booking.bookingId, {
        status,
        notes: notes || undefined,
        correctionReason: isCompleted ? correctionReason : undefined,
      });
      onUpdated();
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to update pickup status');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ClayModal
      isOpen={true}
      onClose={onClose}
      title={`Pickup State: ${booking.bookingId}`}
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        <div className="p-3 rounded-xl bg-bookify-cream-light border border-amber-200">
          <p>
            Current Pickup State: <strong>{booking.pickup?.status || 'UNKNOWN (Historical)'}</strong>
          </p>
          {booking.pickup?.completedAt && (
            <p className="text-stone-500 mt-1">
              Completed: {new Date(booking.pickup.completedAt).toLocaleString('en-IN')} by{' '}
              {booking.pickup.recordedBy || 'Admin'}
            </p>
          )}
        </div>

        {error && (
          <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 font-semibold">
            {error}
          </div>
        )}

        <ClaySelect
          label="Set Pickup Status"
          value={status}
          onChange={(e) => setStatus(e.target.value as 'PENDING' | 'COMPLETED')}
          options={[
            { value: 'COMPLETED', label: 'COMPLETED — Parcel Picked Up' },
            { value: 'PENDING', label: 'PENDING — Awaiting Pickup' },
          ]}
        />

        <ClayInput
          label="Pickup Notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="e.g. Collected by runner at 4:30 PM"
        />

        {isCompleted && (
          <div className="space-y-2 p-3 rounded-xl bg-amber-50 border border-amber-300">
            <p className="font-bold text-amber-900">
              Correction Policy: Modifying a completed pickup requires SUPER_ADMIN and an audit reason.
            </p>
            {userRole !== 'SUPER_ADMIN' && (
              <p className="text-red-700 font-semibold">
                Your role ({userRole}) cannot correct completed pickups.
              </p>
            )}
            <ClayInput
              label="Correction Reason *"
              value={correctionReason}
              onChange={(e) => setCorrectionReason(e.target.value)}
              placeholder="Explain why the completed pickup is being corrected..."
            />
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2 border-t border-amber-200">
          <ClayButton type="button" variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </ClayButton>
          <ClayButton
            type="submit"
            variant="primary"
            size="sm"
            isLoading={saving}
            disabled={isCompleted && userRole !== 'SUPER_ADMIN'}
          >
            Confirm Pickup Update
          </ClayButton>
        </div>
      </form>
    </ClayModal>
  );
}

/* =========================================================
   3. PAYMENT RECORDING MODAL
   ========================================================= */
export function PaymentActionModal({
  booking,
  token,
  userRole,
  onClose,
  onUpdated,
}: {
  booking: any;
  token: string;
  userRole: string;
  onClose: () => void;
  onUpdated: () => void;
}) {
  const isCompleted = booking.payment?.status === 'COMPLETED';
  const [status, setStatus] = useState<'PENDING' | 'COMPLETED'>('COMPLETED');
  const [amountInr, setAmountInr] = useState(
    typeof booking.payment?.amountInr === 'number'
      ? String(booking.payment.amountInr)
      : typeof booking.finalPriceInr === 'number'
      ? String(booking.finalPriceInr)
      : ''
  );
  const [mode, setMode] = useState(booking.payment?.mode || 'UPI');
  const [reference, setReference] = useState(booking.payment?.reference || '');
  const [notes, setNotes] = useState(booking.payment?.notes || '');
  const [correctionReason, setCorrectionReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await adminUpdateBookingPayment(token, booking.bookingId, {
        status,
        amountInr: status === 'COMPLETED' ? Number(amountInr) : undefined,
        mode,
        reference: reference || undefined,
        notes: notes || undefined,
        correctionReason: isCompleted ? correctionReason : undefined,
      });
      onUpdated();
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to record payment');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ClayModal
      isOpen={true}
      onClose={onClose}
      title={`Payment Recording: ${booking.bookingId}`}
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        <div className="p-3 rounded-xl bg-bookify-cream-light border border-amber-200 space-y-1">
          <p>
            Current Payment State: <strong>{booking.payment?.status || 'UNKNOWN (Historical)'}</strong>
          </p>
          <p>
            Authoritative Booking Charge:{' '}
            <strong>
              {typeof booking.finalPriceInr === 'number'
                ? `₹${booking.finalPriceInr.toLocaleString('en-IN')}`
                : 'Not Recorded (will be set on completion)'}
            </strong>
          </p>
          {booking.payment?.completedAt && (
            <p className="text-stone-500">
              Recorded: {new Date(booking.payment.completedAt).toLocaleString('en-IN')} by{' '}
              {booking.payment.recordedBy || 'Admin'}
            </p>
          )}
        </div>

        {error && (
          <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 font-semibold">
            {error}
          </div>
        )}

        <ClaySelect
          label="Payment Status"
          value={status}
          onChange={(e) => setStatus(e.target.value as 'PENDING' | 'COMPLETED')}
          options={[
            { value: 'COMPLETED', label: 'COMPLETED — Full Payment Received' },
            { value: 'PENDING', label: 'PENDING — Payment Due' },
          ]}
        />

        {status === 'COMPLETED' && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <ClayInput
                label="Amount Received (INR) *"
                type="number"
                step="0.01"
                value={amountInr}
                onChange={(e) => setAmountInr(e.target.value)}
                placeholder="e.g. 250"
              />
              <ClaySelect
                label="Payment Mode"
                value={mode}
                onChange={(e) => setMode(e.target.value)}
                options={[
                  { value: 'UPI', label: 'UPI' },
                  { value: 'CASH', label: 'Cash' },
                  { value: 'BANK_TRANSFER', label: 'Bank Transfer' },
                  { value: 'COD', label: 'COD Settlement' },
                  { value: 'PREPAID', label: 'Prepaid Ledger' },
                  { value: 'OTHER', label: 'Other' },
                ]}
              />
            </div>
            <ClayInput
              label="Transaction / Receipt Reference"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="e.g. UPI Ref 432109876543"
            />
          </>
        )}

        <ClayInput
          label="Payment Notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />

        {isCompleted && (
          <div className="space-y-2 p-3 rounded-xl bg-amber-50 border border-amber-300">
            <p className="font-bold text-amber-900">
              Correction Policy: Modifying a completed payment requires SUPER_ADMIN and an audit reason.
            </p>
            {userRole !== 'SUPER_ADMIN' && (
              <p className="text-red-700 font-semibold">
                Your role ({userRole}) cannot correct completed payments.
              </p>
            )}
            <ClayInput
              label="Correction Reason *"
              value={correctionReason}
              onChange={(e) => setCorrectionReason(e.target.value)}
              placeholder="Explain why this payment record is being corrected..."
            />
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2 border-t border-amber-200">
          <ClayButton type="button" variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </ClayButton>
          <ClayButton
            type="submit"
            variant="primary"
            size="sm"
            isLoading={saving}
            disabled={isCompleted && userRole !== 'SUPER_ADMIN'}
          >
            Confirm Payment Record
          </ClayButton>
        </div>
      </form>
    </ClayModal>
  );
}

/* =========================================================
   4. PRINTABLE SLIP PREVIEW MODAL (ACTUAL PDF VIEWER)
   ========================================================= */
export function PrintSlipPreviewModal({
  booking,
  onClose,
}: {
  booking: any;
  onClose: () => void;
}) {
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [pdfLoading, setPdfLoading] = useState(true);
  const [pdfError, setPdfError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setPdfLoading(true);
    setPdfError('');
    setPdfBytes(null);

    const token =
      typeof window !== 'undefined' ? localStorage.getItem('bookify_admin_token') || '' : '';

    adminFetchSingleBookingPdfBlob(token, booking.bookingId)
      .then(async (blob) => {
        if (cancelled) return;
        setPdfBytes(new Uint8Array(await blob.arrayBuffer()));
      })
      .catch((err: any) => {
        if (!cancelled) setPdfError(err?.message || 'Failed to load shipment PDF.');
      })
      .finally(() => {
        if (!cancelled) setPdfLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [booking.bookingId]);

  return (
    <ClayModal
      isOpen={true}
      onClose={onClose}
      title={`Consignment Slip: ${booking.bookingId}`}
      maxWidth="xl"
    >
      <div className="space-y-4 max-h-[80vh] overflow-y-auto">
        <div className="flex justify-end gap-2 print:hidden">
          {pdfBytes && (
            <ClayButton
              variant="outline"
              size="sm"
              onClick={() => void savePdfBytesToDevice(pdfBytes, buildBookingPdfFilename(booking.bookingId))}
            >
              Save PDF
            </ClayButton>
          )}
          <ClayButton
            variant="primary"
            size="sm"
            disabled={!pdfBytes}
            onClick={() => pdfBytes && void printPdfBytes(pdfBytes)}
          >
            Print Slip
          </ClayButton>
        </div>
        <PdfDocumentViewer
          pdfBytes={pdfBytes}
          loading={pdfLoading}
          error={pdfError}
          title={booking.bookingId}
        />
      </div>
    </ClayModal>
  );
}

/* =========================================================
   5. WHATSAPP MANUAL CLICK-TO-CHAT PREVIEW MODAL
   ========================================================= */
export function WhatsAppPreviewModal({
  recipientLabel,
  mobile,
  initialMessage,
  onClose,
}: {
  recipientLabel: string;
  mobile: string;
  initialMessage: string;
  onClose: () => void;
}) {
  const [targetMobile, setTargetMobile] = useState(mobile);
  const [message, setMessage] = useState(initialMessage);

  const handleOpenWhatsApp = () => {
    const clean = targetMobile.replace(/\D/g, '').slice(-10);
    if (clean.length < 10) {
      alert('Please enter a valid 10-digit mobile number.');
      return;
    }
    window.open(whatsappLink(clean, message), '_blank', 'noopener,noreferrer');
    onClose();
  };

  return (
    <ClayModal
      isOpen={true}
      onClose={onClose}
      title="Manual WhatsApp Communication"
      maxWidth="md"
    >
      <div className="space-y-3 text-xs">
        <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">
          This opens WhatsApp click-to-chat in a new tab. PDFs or Excel files are <strong>not</strong> attached automatically — please download and attach them manually in WhatsApp if needed.
        </div>

        <p className="font-semibold text-stone-700">
          Intended Recipient: <strong>{recipientLabel}</strong>
        </p>

        <ClayInput
          label="Recipient 10-Digit Mobile *"
          value={targetMobile}
          onChange={(e) => setTargetMobile(e.target.value)}
        />

        <div>
          <label className="block text-xs font-bold text-bookify-brown mb-1">
            Message Preview
          </label>
          <textarea
            rows={5}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full rounded-xl border border-amber-200 p-2.5 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-bookify-maroon"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-amber-200">
          <ClayButton type="button" variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </ClayButton>
          <ClayButton type="button" variant="primary" size="sm" onClick={handleOpenWhatsApp}>
            Open WhatsApp
          </ClayButton>
        </div>
      </div>
    </ClayModal>
  );
}
