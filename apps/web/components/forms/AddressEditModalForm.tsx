'use client';

import React from 'react';
import { ClayInput } from '@/components/ui/ClayInput';
import { ClayButton } from '@/components/ui/ClayButton';
import { DialogFooter } from '@/components/ui/dialog';

export interface AddressFormData {
  name: string;
  mobile: string;
  alternateMobile?: string;
  addressLine1: string;
  addressLine2?: string;
  landmark?: string;
  city: string;
  state: string;
  pincode: string;
}

interface AddressEditModalFormProps {
  data: AddressFormData;
  onChange: (updated: AddressFormData) => void;
  onSubmit: (e: React.FormEvent) => void;
  onCancel: () => void;
  submitLabel: string;
  submitMobileLabel?: string;
  submitDisabled?: boolean;
  loading?: boolean;
  isHi?: boolean;
  nameLabel?: string;
  address1Label?: string;
  extraContent?: React.ReactNode;
  children?: React.ReactNode;
}

/**
 * Shared, reusable address form for both:
 * 1. "Edit Sender Address (This Booking Only)"
 * 2. "Reset / Update Profile Address (Permanent)"
 *
 * Provides a clean, compact, balanced 2-column layout on mobile view to eliminate
 * vertical stretching and prevent duplicate code.
 */
export function AddressEditModalForm({
  data,
  onChange,
  onSubmit,
  onCancel,
  submitLabel,
  submitMobileLabel,
  submitDisabled = false,
  loading = false,
  isHi = false,
  nameLabel,
  address1Label,
  extraContent,
  children,
}: AddressEditModalFormProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-2.5 sm:space-y-3 pt-1 sm:pt-2">
      {/* Row 1: Name & Mobile (2 columns on mobile and desktop) */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
        <ClayInput
          label={nameLabel || (isHi ? 'भेजने वाले का पूरा नाम *' : 'Sender Full Name *')}
          placeholder={isHi ? 'उदा. चेतन माली' : 'e.g. Chetan Mali'}
          value={data.name}
          onChange={(e) => onChange({ ...data, name: e.target.value })}
          required
        />
        <ClayInput
          label={isHi ? 'मोबाइल नंबर *' : 'Sender Mobile *'}
          type="tel"
          maxLength={10}
          placeholder="10-digit mobile"
          value={data.mobile}
          onChange={(e) =>
            onChange({
              ...data,
              mobile: e.target.value.replace(/\D/g, ''),
            })
          }
          required
        />
      </div>

      {/* Row 2: Complete Pickup Address (Full width) */}
      <ClayInput
        label={address1Label || (isHi ? 'पिकअप का पूरा पता *' : 'Complete Pickup / Return Address *')}
        placeholder="Flat/House No., Building, Street"
        value={data.addressLine1}
        onChange={(e) => onChange({ ...data, addressLine1: e.target.value })}
        required
      />

      {/* Row 3: Address Line 2 & Landmark (2 columns on mobile and desktop) */}
      <div className="grid grid-cols-2 items-end gap-2.5 sm:gap-3">
        <ClayInput
          label={isHi ? 'पता पंक्ति 2 (वैकल्पिक)' : 'Address Line 2 (Optional)'}
          placeholder="Area / Locality"
          value={data.addressLine2 || ''}
          onChange={(e) => onChange({ ...data, addressLine2: e.target.value })}
        />
        <ClayInput
          label={isHi ? 'लैंडमार्क (वैकल्पिक)' : 'Landmark (Optional)'}
          placeholder="Nearby Landmark"
          value={data.landmark || ''}
          onChange={(e) => onChange({ ...data, landmark: e.target.value })}
        />
      </div>

      {/* Row 4: City, State, PIN (2 cols on mobile with PIN in row 5 left half, 3 cols on desktop) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 items-end gap-2.5 sm:gap-3">
        <ClayInput
          label={isHi ? 'शहर *' : 'City *'}
          placeholder="e.g. Udaipur"
          value={data.city}
          onChange={(e) => onChange({ ...data, city: e.target.value })}
          required
        />
        <ClayInput
          label={isHi ? 'राज्य *' : 'State *'}
          placeholder="e.g. Rajasthan"
          value={data.state}
          onChange={(e) => onChange({ ...data, state: e.target.value })}
          required
        />
        <div className="col-span-1">
          <ClayInput
            label={isHi ? 'पिन कोड *' : 'PIN Code *'}
            maxLength={6}
            placeholder="e.g. 313001"
            value={data.pincode}
            onChange={(e) =>
              onChange({
                ...data,
                pincode: e.target.value.replace(/\D/g, ''),
              })
            }
            required
          />
        </div>
      </div>

      {/* Children slot (e.g. Custom Fields in Edit Sender) */}
      {children}

      {/* Extra content (e.g., Confirmation Checkbox for Reset Profile) */}
      {extraContent}

      {/* Footer Buttons (2 columns grid on mobile, flex-end on desktop) */}
      <DialogFooter className="pt-2 sm:pt-3 grid grid-cols-2 gap-2 sm:flex sm:flex-row sm:justify-end">
        <ClayButton
          type="button"
          variant="outline"
          size="sm"
          className="w-full sm:w-auto"
          onClick={onCancel}
          disabled={loading}
        >
          {isHi ? 'रद्द करें' : 'Cancel'}
        </ClayButton>
        <ClayButton
          type="submit"
          variant="primary"
          size="sm"
          className="w-full sm:w-auto"
          isLoading={loading}
          disabled={loading || submitDisabled}
        >
          <span className="sm:hidden">{submitMobileLabel || (isHi ? 'लागू करें' : 'Apply')}</span>
          <span className="hidden sm:inline">{submitLabel}</span>
        </ClayButton>
      </DialogFooter>
    </form>
  );
}
