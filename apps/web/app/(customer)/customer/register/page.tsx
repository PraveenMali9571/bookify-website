'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { MessageCircle, Phone } from 'lucide-react';
import { ClayCard } from '@/components/ui/ClayCard';
import { ClayInput } from '@/components/ui/ClayInput';
import { ClayButton } from '@/components/ui/ClayButton';
import { BusinessBrandingFields, BusinessLogoPayload } from '@/components/forms/BusinessBrandingFields';
import { customerRegister } from '@/lib/api';
import { CONTACT_NUMBERS, whatsappLink } from '@/lib/shipping';

const INDIAN_MOBILE_REGEX = /^[6-9][0-9]{9}$/;
const INDIAN_PINCODE_REGEX = /^[1-9][0-9]{5}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface RegistrationFieldErrors {
  fullName?: string;
  mobile?: string;
  email?: string;
  dob?: string;
  addressLine1?: string;
  landmark?: string;
  addressLine2?: string;
  city?: string;
  state?: string;
  pincode?: string;
}

export default function CustomerRegisterPage() {
  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [dob, setDob] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [businessLogoData, setBusinessLogoData] = useState<BusinessLogoPayload | null>(null);
  const [addressLine1, setAddressLine1] = useState('');
  const [addressLine2, setAddressLine2] = useState('');
  const [landmark, setLandmark] = useState('');
  const [city, setCity] = useState('Udaipur');
  const [state, setState] = useState('Rajasthan');
  const [pincode, setPincode] = useState('313001');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<RegistrationFieldErrors>({});
  const [registeredSuccess, setRegisteredSuccess] = useState(false);
  const [registeredIdentity, setRegisteredIdentity] = useState<{
    customerId?: string;
    customerCode?: string;
    loginId?: string;
  } | null>(null);

  const clearFieldError = (field: keyof RegistrationFieldErrors) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const validateAllFields = (): RegistrationFieldErrors => {
    const errors: RegistrationFieldErrors = {};

    const trimmedName = fullName.trim();
    if (!trimmedName) {
      errors.fullName = 'Full name is required.';
    } else if (trimmedName.length < 2) {
      errors.fullName = 'Full name must be at least 2 characters.';
    } else if (trimmedName.length > 100) {
      errors.fullName = 'Full name cannot exceed 100 characters.';
    }

    const trimmedMobile = mobile.trim();
    if (!trimmedMobile) {
      errors.mobile = '10-digit mobile number is required.';
    } else if (!INDIAN_MOBILE_REGEX.test(trimmedMobile)) {
      errors.mobile = 'Enter a valid 10-digit Indian mobile number starting with 6–9.';
    }

    const trimmedEmail = email.trim();
    if (trimmedEmail && !EMAIL_REGEX.test(trimmedEmail)) {
      errors.email = 'Please enter a valid email address.';
    }

    if (dob) {
      const parsedDob = new Date(dob);
      const today = new Date();
      today.setHours(23, 59, 59, 999);
      if (isNaN(parsedDob.getTime())) {
        errors.dob = 'Please enter a valid date of birth.';
      } else if (parsedDob > today) {
        errors.dob = 'Date of birth cannot be in the future.';
      }
    }

    const trimmedAddr1 = addressLine1.trim();
    if (!trimmedAddr1) {
      errors.addressLine1 = 'House / Building / Street address is required.';
    } else if (trimmedAddr1.length < 5) {
      errors.addressLine1 = 'Address must be at least 5 characters.';
    } else if (trimmedAddr1.length > 200) {
      errors.addressLine1 = 'Address cannot exceed 200 characters.';
    }

    if (landmark.trim().length > 100) {
      errors.landmark = 'Area / Landmark cannot exceed 100 characters.';
    }

    if (addressLine2.trim().length > 200) {
      errors.addressLine2 = 'Apartment / Suite cannot exceed 200 characters.';
    }

    const trimmedCity = city.trim();
    if (!trimmedCity) {
      errors.city = 'City is required.';
    } else if (trimmedCity.length < 2 || trimmedCity.length > 50) {
      errors.city = 'City must be between 2 and 50 characters.';
    }

    const trimmedState = state.trim();
    if (!trimmedState) {
      errors.state = 'State is required.';
    } else if (trimmedState.length < 2 || trimmedState.length > 50) {
      errors.state = 'State must be between 2 and 50 characters.';
    }

    const trimmedPincode = pincode.trim();
    if (!trimmedPincode) {
      errors.pincode = '6-digit PIN code is required.';
    } else if (!INDIAN_PINCODE_REGEX.test(trimmedPincode)) {
      errors.pincode = 'Enter a valid 6-digit Indian PIN code (e.g. 313001).';
    }

    return errors;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const validationErrors = validateAllFields();
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      setError('Please fix the highlighted fields before submitting.');
      return;
    }

    setFieldErrors({});
    setLoading(true);

    try {
      const res: any = await customerRegister({
        fullName: fullName.trim(),
        mobile: mobile.trim(),
        email: email.trim() || undefined,
        dob: dob || undefined,
        businessName: businessName.trim() || undefined,
        businessLogoData: businessLogoData
          ? {
              fileName: businessLogoData.fileName,
              mimeType: businessLogoData.mimeType,
              dataBase64: businessLogoData.dataBase64,
            }
          : undefined,
        addressLine1: addressLine1.trim(),
        addressLine2: addressLine2.trim() || undefined,
        landmark: landmark.trim() || undefined,
        city: city.trim(),
        state: state.trim(),
        pincode: pincode.trim(),
      });

      setRegisteredIdentity({
        customerId: res?.data?.customerId,
        customerCode: res?.data?.customerCode,
        loginId: res?.data?.loginId,
      });
      setRegisteredSuccess(true);
    } catch (err: any) {
      const msg = String(err?.message || '');
      if (msg.includes('Failed to fetch') || msg.includes('503') || msg.toLowerCase().includes('temporarily unavailable')) {
        setError(
          'Registration service is temporarily unavailable because the server or database is offline. Your form details are preserved—please try again in a few moments.'
        );
      } else {
        setError(msg || 'Registration failed. Please review your details.');
      }
    } finally {
      setLoading(false);
    }
  };

  if (registeredSuccess) {
    const primaryContact = CONTACT_NUMBERS[0];
    const notifyMessage = [
      'Hello Bookify Team,',
      'I have submitted a new Customer Account Registration for verification.',
      '',
      `Applicant: ${fullName.trim()} (${mobile.trim()})`,
      registeredIdentity?.loginId ? `Login ID: ${registeredIdentity.loginId}` : null,
      registeredIdentity?.customerId ? `Customer ID: ${registeredIdentity.customerId}` : null,
      `Address: ${addressLine1.trim()}, ${city.trim()}, ${state.trim()} - ${pincode.trim()}`,
      'Account Status: PENDING ADMINISTRATIVE APPROVAL',
      '',
      'Please verify and approve my account. Thank you!',
    ]
      .filter(Boolean)
      .join('\n');

    return (
      <div className="min-h-screen bg-bookify-cream flex items-center justify-center p-4">
        <ClayCard variant="raised" className="max-w-lg w-full text-center py-10 px-6 sm:px-8 space-y-6">
          <div className="w-16 h-16 bg-amber-100 text-amber-800 rounded-full flex items-center justify-center mx-auto text-3xl font-extrabold border-2 border-amber-300 shadow-clay-card">
            ⏳
          </div>
          <h2 className="text-2xl font-black text-bookify-maroon font-serif">
            Registration Submitted Successfully!
          </h2>
          <div className="p-4 rounded-xl bg-bookify-cream-light border border-amber-200 text-center text-xs text-stone-700 space-y-2">
            <p className="font-semibold text-bookify-brown text-center">
              Applicant: <span className="text-bookify-maroon font-bold">{fullName}</span> ({mobile})
            </p>
            {registeredIdentity?.loginId && (
              <div className="p-2.5 rounded-lg bg-white border border-amber-300 space-y-0.5">
                <span className="text-[10px] uppercase font-bold text-stone-500 block">
                  Permanent Login ID (Active After Approval)
                </span>
                <p className="font-mono text-base font-black text-bookify-maroon">
                  {registeredIdentity.loginId}
                </p>
                {registeredIdentity.customerCode && (
                  <p className="font-mono text-[11px] text-stone-500">
                    Parcel Prefix: <strong>{registeredIdentity.customerCode}</strong> · {registeredIdentity.customerId}
                  </p>
                )}
              </div>
            )}
            <p className="font-semibold text-bookify-brown text-center">
              Address: {addressLine1}, {city}, {state} - {pincode}
            </p>
            <p className="text-stone-500 pt-1 text-center">
              Account Status: <strong className="text-amber-800">PENDING ADMINISTRATIVE APPROVAL</strong>
            </p>
          </div>
          <p className="text-xs text-stone-600 leading-relaxed">
            Our operations team has received your registration request. Once verified, your unique{' '}
            <strong>Customer ID (BK-CUS-XXXXXX)</strong> and password setup link will be issued to your mobile number.
          </p>

          {/* Notify Operations Team via WhatsApp or Call */}
          <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200/80 space-y-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-bookify-maroon">
              Notify Operations Desk for Faster Approval
            </p>
            <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
              <a
                href={whatsappLink(primaryContact, notifyMessage)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-colors"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Notify on WhatsApp</span>
              </a>
              <a
                href={`tel:+91${primaryContact}`}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-bookify-maroon hover:bg-bookify-maroon/90 text-white text-xs font-bold shadow-sm transition-colors"
              >
                <Phone className="h-4 w-4" />
                <span>Call +91 {primaryContact}</span>
              </a>
            </div>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/customer/login">
              <ClayButton variant="primary" size="md" className="w-full sm:w-auto">
                Go to Sign In
              </ClayButton>
            </Link>
            <Link href="/">
              <ClayButton variant="ghost" size="md" className="w-full sm:w-auto">
                Back to Home
              </ClayButton>
            </Link>
          </div>
        </ClayCard>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bookify-cream flex items-center justify-center p-4 py-12">
      <ClayCard variant="raised" className="max-w-xl w-full p-6 sm:p-10 space-y-6">
        <div className="text-center">
          <span className="text-xs font-black tracking-widest uppercase text-bookify-gold text-center block">
            CUSTOMER ENROLLMENT
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-bookify-maroon font-serif mt-1 text-center">
            Register Customer Account
          </h1>
          <p className="text-xs text-stone-600 mt-1 text-center">
            Create an approved Bookify portal account for parcel booking, daily registers, and shipment slips.
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-3 sm:space-y-4">
          <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
            <ClayInput
              label="Full Name *"
              placeholder="e.g. Rahul Sharma"
              value={fullName}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                setFullName(e.target.value);
                clearFieldError('fullName');
              }}
              error={fieldErrors.fullName}
              required
            />
            <ClayInput
              label=" Mobile Number *"
              placeholder="e.g. 9876543210"
              type="tel"
              maxLength={10}
              value={mobile}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                setMobile(e.target.value.replace(/\D/g, ''));
                clearFieldError('mobile');
              }}
              error={fieldErrors.mobile}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
            <ClayInput
              label="Email Address (Optional)"
              placeholder="e.g. rahul@example.com"
              type="email"
              value={email}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                setEmail(e.target.value);
                clearFieldError('email');
              }}
              error={fieldErrors.email}
            />
            <ClayInput
              label="Date of Birth (Optional)"
              type="date"
              max={new Date().toISOString().split('T')[0]}
              value={dob}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                setDob(e.target.value);
                clearFieldError('dob');
              }}
              error={fieldErrors.dob}
            />
          </div>

          <div className="pt-2 border-t border-amber-200/80">
            <h3 className="text-xs font-bold uppercase tracking-wider text-bookify-maroon mb-3">
              Business Branding for Shipment Slips (Optional)
            </h3>
            <BusinessBrandingFields
              businessName={businessName}
              onBusinessNameChange={setBusinessName}
              logoPreviewUrl={businessLogoData?.previewUrl}
              onLogoSelected={(payload) => setBusinessLogoData(payload)}
              onLogoCleared={() => setBusinessLogoData(null)}
              disabled={loading}
              compactMobileGrid
            />
          </div>

          <div className="pt-2 border-t border-amber-200/80">
            <h3 className="text-xs font-bold uppercase tracking-wider text-bookify-maroon mb-3">
              Registered Dispatch / KYC Address
            </h3>
            <div className="space-y-3">
              <ClayInput
                label="House / Building / Street Address *"
                placeholder="e.g. 14, City Center Mall, MG Road"
                value={addressLine1}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                  setAddressLine1(e.target.value);
                  clearFieldError('addressLine1');
                }}
                error={fieldErrors.addressLine1}
                required
              />
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                <ClayInput
                  label="Area / Landmark (Optional)"
                  placeholder="e.g. Near Delhi Gate"
                  value={landmark}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                    setLandmark(e.target.value);
                    clearFieldError('landmark');
                  }}
                  error={fieldErrors.landmark}
                />
                <ClayInput
                  label="Apartment / Suite (Optional)"
                  placeholder="e.g. Flat 302"
                  value={addressLine2}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                    setAddressLine2(e.target.value);
                    clearFieldError('addressLine2');
                  }}
                  error={fieldErrors.addressLine2}
                />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
                <ClayInput
                  label="City *"
                  value={city}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                    setCity(e.target.value);
                    clearFieldError('city');
                  }}
                  error={fieldErrors.city}
                  required
                />
                <ClayInput
                  label="State *"
                  value={state}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                    setState(e.target.value);
                    clearFieldError('state');
                  }}
                  error={fieldErrors.state}
                  required
                />
                <div className="col-span-2 sm:col-span-1">
                  <ClayInput
                    label="PIN Code *"
                    maxLength={6}
                    value={pincode}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                      setPincode(e.target.value.replace(/\D/g, ''));
                      clearFieldError('pincode');
                    }}
                    error={fieldErrors.pincode}
                    required
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4">
            <ClayButton variant="primary" size="lg" className="w-full" type="submit" isLoading={loading}>
              Submit Registration for Verification
            </ClayButton>
          </div>

          <div className="text-center pt-2 text-xs text-stone-600">
            Already have an approved account?{' '}
            <Link href="/customer/login" className="font-bold text-bookify-maroon hover:underline">
              Sign In Here
            </Link>
          </div>
        </form>
      </ClayCard>
    </div>
  );
}
