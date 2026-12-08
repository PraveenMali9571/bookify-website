'use client';

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ChevronDown,
  Edit2,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  User,
  MapPin,
  Package,
  Receipt,
  Building2,
  FileText,
  ClipboardList,
  Plus,
  Copy,
  Check,
  Phone,
} from 'lucide-react';
import { ClayCard } from '@/components/ui/ClayCard';
import { ClayInput } from '@/components/ui/ClayInput';
import { ClaySelect } from '@/components/ui/ClaySelect';
import { ClayButton } from '@/components/ui/ClayButton';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  customerGetProfile,
  customerBookParcel,
  customerUpdateProfileAddress,
  customerUploadBusinessLogo,
  customerUpdateBusinessProfile,
  resolveApiAssetUrl,
} from '@/lib/api';
import { BusinessBrandingFields, BusinessLogoPayload } from '@/components/forms/BusinessBrandingFields';
import { volumetricWeightKg, chargeableWeightKg } from '@/lib/shipping';
import { useLanguage } from '@/i18n/LanguageContext';
import {
  SectionCustomFieldsHeaderAction,
  SectionCustomFieldsList,
  BoxCustomField,
} from '@/components/forms/SectionCustomFields';
import { AddressEditModalForm } from '@/components/forms/AddressEditModalForm';

interface AddressData {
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

export default function CustomerBookParcelPage() {
  const router = useRouter();
  const { language } = useLanguage();
  const isHi = language === 'hi';

  // ----------------------------------------------------
  // Profile & Sender Address States
  // ----------------------------------------------------
  const [profile, setProfile] = useState<any>(null);
  const [profileAddress, setProfileAddress] = useState<AddressData>({
    name: '',
    mobile: '',
    addressLine1: '',
    addressLine2: '',
    landmark: '',
    city: 'Udaipur',
    state: 'Rajasthan',
    pincode: '313001',
  });

  // Current booking sender address (may be overridden temporarily)
  const [bookingSender, setBookingSender] = useState<AddressData>({
    name: '',
    mobile: '',
    addressLine1: '',
    addressLine2: '',
    landmark: '',
    city: 'Udaipur',
    state: 'Rajasthan',
    pincode: '313001',
  });
  const [isCustomBookingSender, setIsCustomBookingSender] = useState(false);

  // ----------------------------------------------------
  // Business Branding States (Profile + Booking Override)
  // ----------------------------------------------------
  const [profileBusiness, setProfileBusiness] = useState<{ businessName: string; businessLogoUrl: string }>({
    businessName: '',
    businessLogoUrl: '',
  });
  const [bookingBusiness, setBookingBusiness] = useState<{ businessName: string; businessLogoUrl: string }>({
    businessName: '',
    businessLogoUrl: '',
  });
  const [isCustomBookingBusiness, setIsCustomBookingBusiness] = useState(false);
  const [isEditBusinessModalOpen, setIsEditBusinessModalOpen] = useState(false);
  const [tempBusinessName, setTempBusinessName] = useState('');
  const [tempBusinessLogoUrl, setTempBusinessLogoUrl] = useState('');
  const [tempBusinessLogoPayload, setTempBusinessLogoPayload] = useState<BusinessLogoPayload | null>(null);
  const [tempClearLogo, setTempClearLogo] = useState(false);
  const [saveBusinessPermanently, setSaveBusinessPermanently] = useState(false);
  const [businessSaving, setBusinessSaving] = useState(false);
  const [businessError, setBusinessError] = useState('');

  // ----------------------------------------------------
  // Modals / Dialogs State
  // ----------------------------------------------------
  const [isEditBookingModalOpen, setIsEditBookingModalOpen] = useState(false);
  const [tempBookingSender, setTempBookingSender] = useState<AddressData>(bookingSender);
  const [editBookingError, setEditBookingError] = useState('');

  const [isResetProfileModalOpen, setIsResetProfileModalOpen] = useState(false);
  const [tempProfileAddress, setTempProfileAddress] = useState<AddressData>(profileAddress);
  const [confirmPermanentUpdate, setConfirmPermanentUpdate] = useState(false);
  const [profileUpdateLoading, setProfileUpdateLoading] = useState(false);
  const [profileUpdateError, setProfileUpdateError] = useState('');
  const [profileSuccessNotice, setProfileSuccessNotice] = useState('');

  // ----------------------------------------------------
  // Recipient Details
  // ----------------------------------------------------
  const [recipientName, setRecipientName] = useState('');
  const [recipientMobile, setRecipientMobile] = useState('');
  const [recipientAddress1, setRecipientAddress1] = useState('');
  const [recipientCity, setRecipientCity] = useState('');
  const [recipientState, setRecipientState] = useState('');
  const [recipientPincode, setRecipientPincode] = useState('');

  // ----------------------------------------------------
  // Shipment Specifications
  // ----------------------------------------------------
  const [parcelType, setParcelType] = useState<'DOCUMENT' | 'PACKAGE'>('PACKAGE');
  const [contents, setContents] = useState('');
  const [actualWeight, setActualWeight] = useState('1');
  const [lengthCm, setLengthCm] = useState('20');
  const [widthCm, setWidthCm] = useState('15');
  const [heightCm, setHeightCm] = useState('10');
  const [boxesCount, setBoxesCount] = useState('1');
  const [declaredValue, setDeclaredValue] = useState('500');

  // ----------------------------------------------------
  // ----------------------------------------------------
  // Billing Details
  // ----------------------------------------------------
  const [paymentMode, setPaymentMode] = useState<'PREPAID' | 'COD'>('PREPAID');
  const [codAmount, setCodAmount] = useState('');

  // ----------------------------------------------------
  // Dynamic Custom Fields per Box / Section (Max 5 each)
  // ----------------------------------------------------
  const [sectionCustomFields, setSectionCustomFields] = useState<Record<number, BoxCustomField[]>>({
    1: [],
    2: [],
    3: [],
    4: [],
  });

  const handleAddCustomField = (sec: number) => {
    setSectionCustomFields((prev) => {
      const list = prev[sec] || [];
      if (list.length >= 5) return prev;
      const newField: BoxCustomField = {
        id: `field_${sec}_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        name: isHi ? `कस्टम फ़ील्ड ${list.length + 1}` : `Custom Field ${list.length + 1}`,
        value: '',
      };
      return { ...prev, [sec]: [...list, newField] };
    });
    setOpenSections((prev) => ({ ...prev, [sec]: true }));
  };

  const handleUpdateCustomFieldName = (sec: number, fieldId: string, name: string) => {
    setSectionCustomFields((prev) => ({
      ...prev,
      [sec]: (prev[sec] || []).map((f) => (f.id === fieldId ? { ...f, name } : f)),
    }));
  };

  const handleUpdateCustomFieldValue = (sec: number, fieldId: string, value: string) => {
    setSectionCustomFields((prev) => ({
      ...prev,
      [sec]: (prev[sec] || []).map((f) => (f.id === fieldId ? { ...f, value } : f)),
    }));
  };

  const handleRemoveCustomField = (sec: number, fieldId: string) => {
    setSectionCustomFields((prev) => ({
      ...prev,
      [sec]: (prev[sec] || []).filter((f) => f.id !== fieldId),
    }));
  };

  const hasAnyCustomFieldOverLimit = useMemo(() => {
    return Object.values(sectionCustomFields).some((fields) =>
      fields.some((f) => f.value.trim().length > 20)
    );
  }, [sectionCustomFields]);

  // ----------------------------------------------------
  // Responsive Accordion Open/Collapse States
  // ----------------------------------------------------
  const [openSections, setOpenSections] = useState<Record<number, boolean>>({
    1: true,
    2: true,
    3: true,
    4: true,
  });

  const toggleSection = (sec: number) => {
    setOpenSections((prev) => ({ ...prev, [sec]: !prev[sec] }));
  };

  // ----------------------------------------------------
  // Submission & Result States
  // ----------------------------------------------------
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => {
    return typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `idem-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successBooking, setSuccessBooking] = useState<any>(null);
  const [copiedParcelId, setCopiedParcelId] = useState(false);

  const handleCopyParcelId = async (parcelId: string) => {
    try {
      await navigator.clipboard.writeText(parcelId);
      setCopiedParcelId(true);
      setTimeout(() => setCopiedParcelId(false), 2000);
    } catch {
      // Fallback ignored if clipboard unavailable
    }
  };

  // ----------------------------------------------------
  // Load Registered Profile Address
  // ----------------------------------------------------
  const fetchAndApplyProfile = () => {
    customerGetProfile()
      .then((res: any) => {
        if (res.data) {
          setProfile(res.data);
          const addr: AddressData = {
            name: res.data.fullName || '',
            mobile: res.data.mobile || '',
            addressLine1: res.data.registeredAddress?.addressLine1 || '',
            addressLine2: res.data.registeredAddress?.addressLine2 || '',
            landmark: res.data.registeredAddress?.landmark || '',
            city: res.data.registeredAddress?.city || 'Udaipur',
            state: res.data.registeredAddress?.state || 'Rajasthan',
            pincode: res.data.registeredAddress?.pincode || '313001',
          };
          setProfileAddress(addr);

          // Apply to booking sender if not customized
          setBookingSender((prev) => (isCustomBookingSender ? prev : addr));

          const biz = {
            businessName: res.data.businessName || '',
            businessLogoUrl: res.data.businessLogoUrl || '',
          };
          setProfileBusiness(biz);
          setBookingBusiness((prev) => (isCustomBookingBusiness ? prev : biz));
        }
      })
      .catch((err: any) => console.error('Failed to load customer profile address:', err));
  };

  useEffect(() => {
    fetchAndApplyProfile();
    // Preload PDF runtime, fonts & reusable Bookify logo once form is interactive (no PDF generation before submit)
    if (typeof window !== 'undefined') {
      const ric = (window as any).requestIdleCallback;
      if (typeof ric === 'function') {
        const id = ric(() => {
          void import('@/lib/clientPdfGenerator')
            .then(({ preloadClientPdfRuntime }) => preloadClientPdfRuntime())
            .catch(() => {});
        });
        return () => (window as any).cancelIdleCallback?.(id);
      }
      const timer = setTimeout(() => {
        void import('@/lib/clientPdfGenerator')
          .then(({ preloadClientPdfRuntime }) => preloadClientPdfRuntime())
          .catch(() => {});
      }, 150);
      return () => clearTimeout(timer);
    }
  }, []);

  // Compute live volumetric & chargeable weight
  const volWeight = volumetricWeightKg(
    parseFloat(lengthCm) || 0,
    parseFloat(widthCm) || 0,
    parseFloat(heightCm) || 0
  );
  const chgWeight = chargeableWeightKg(parseFloat(actualWeight) || 0, volWeight);

  // ----------------------------------------------------
  // Option 1 Handlers: Edit for This Booking Only
  // ----------------------------------------------------
  const handleOpenEditBookingModal = () => {
    setTempBookingSender({ ...bookingSender });
    setEditBookingError('');
    setIsEditBookingModalOpen(true);
  };

  const handleSaveBookingSender = (e: React.FormEvent) => {
    e.preventDefault();
    setEditBookingError('');

    if (tempBookingSender.mobile.trim().length !== 10) {
      setEditBookingError(
        isHi
          ? 'कृपया 10-अंकों का वैध मोबाइल नंबर दर्ज करें।'
          : 'Please enter a valid 10-digit mobile number.'
      );
      return;
    }

    if (tempBookingSender.pincode.trim().length !== 6) {
      setEditBookingError(
        isHi ? 'कृपया 6-अंकों का वैध पिन कोड दर्ज करें।' : 'Please enter a valid 6-digit PIN code.'
      );
      return;
    }

    if (!tempBookingSender.name.trim() || !tempBookingSender.addressLine1.trim() || !tempBookingSender.city.trim() || !tempBookingSender.state.trim()) {
      setEditBookingError(
        isHi ? 'कृपया सभी आवश्यक फ़ील्ड भरें।' : 'Please fill all required address fields.'
      );
      return;
    }

    setBookingSender({ ...tempBookingSender });
    setIsCustomBookingSender(true);
    setIsEditBookingModalOpen(false);
  };

  const handleRevertToProfile = () => {
    setBookingSender({ ...profileAddress });
    setIsCustomBookingSender(false);
  };

  const handleOpenEditBusinessModal = () => {
    setTempBusinessName(bookingBusiness.businessName || '');
    setTempBusinessLogoUrl(bookingBusiness.businessLogoUrl || '');
    setTempBusinessLogoPayload(null);
    setTempClearLogo(false);
    setSaveBusinessPermanently(false);
    setBusinessError('');
    setIsEditBusinessModalOpen(true);
  };

  const handleSaveBusinessModal = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusinessError('');
    setBusinessSaving(true);
    try {
      let resolvedLogoUrl = tempClearLogo ? '' : tempBusinessLogoUrl;
      if (tempBusinessLogoPayload) {
        const upRes: any = await customerUploadBusinessLogo({
          fileName: tempBusinessLogoPayload.fileName,
          mimeType: tempBusinessLogoPayload.mimeType,
          dataBase64: tempBusinessLogoPayload.dataBase64,
        });
        resolvedLogoUrl = upRes?.data?.url || '';
      }

      const nextBiz = {
        businessName: tempBusinessName.trim(),
        businessLogoUrl: resolvedLogoUrl,
      };

      if (saveBusinessPermanently) {
        await customerUpdateBusinessProfile({
          businessName: nextBiz.businessName,
          businessLogoUrl: nextBiz.businessLogoUrl || undefined,
          clearLogo: tempClearLogo && !tempBusinessLogoPayload,
        });
        setProfileBusiness(nextBiz);
        setBookingBusiness(nextBiz);
        setIsCustomBookingBusiness(false);
        setProfileSuccessNotice(
          isHi ? 'व्यवसाय ब्रांडिंग स्थायी रूप से अपडेट हो गई है!' : 'Business branding permanently updated!'
        );
        setTimeout(() => setProfileSuccessNotice(''), 5000);
      } else {
        setBookingBusiness(nextBiz);
        setIsCustomBookingBusiness(true);
      }
      setIsEditBusinessModalOpen(false);
    } catch (err: any) {
      setBusinessError(err?.message || 'Failed to save business branding.');
    } finally {
      setBusinessSaving(false);
    }
  };

  const handleRevertBusinessToProfile = () => {
    setBookingBusiness({ ...profileBusiness });
    setIsCustomBookingBusiness(false);
  };

  // ----------------------------------------------------
  // Option 2 Handlers: Permanent Profile Address Update
  // ----------------------------------------------------
  const handleOpenResetProfileModal = () => {
    setTempProfileAddress({ ...profileAddress });
    setConfirmPermanentUpdate(false);
    setProfileUpdateError('');
    setIsResetProfileModalOpen(true);
  };

  const handleSaveProfileAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileUpdateError('');

    if (!confirmPermanentUpdate) {
      setProfileUpdateError(
        isHi
          ? 'कृपया प्रोफ़ाइल पता स्थायी रूप से अपडेट करने की पुष्टि करें।'
          : 'Please check the confirmation box to permanently update your profile address.'
      );
      return;
    }

    if (tempProfileAddress.pincode.trim().length !== 6) {
      setProfileUpdateError(
        isHi ? 'कृपया 6-अंकों का वैध पिन कोड दर्ज करें।' : 'Please enter a valid 6-digit PIN code.'
      );
      return;
    }

    if (!tempProfileAddress.addressLine1.trim() || !tempProfileAddress.city.trim() || !tempProfileAddress.state.trim()) {
      setProfileUpdateError(
        isHi ? 'कृपया पता, शहर और राज्य दर्ज करें।' : 'Please enter address line 1, city, and state.'
      );
      return;
    }

    setProfileUpdateLoading(true);

    try {
      const res = await customerUpdateProfileAddress({
        addressLine1: tempProfileAddress.addressLine1.trim(),
        addressLine2: tempProfileAddress.addressLine2?.trim() || undefined,
        landmark: tempProfileAddress.landmark?.trim() || undefined,
        city: tempProfileAddress.city.trim(),
        state: tempProfileAddress.state.trim(),
        pincode: tempProfileAddress.pincode.trim(),
      });

      if (res?.data) {
        const updatedAddr: AddressData = {
          name: tempProfileAddress.name.trim() || profileAddress.name,
          mobile: tempProfileAddress.mobile.trim() || profileAddress.mobile,
          addressLine1: res.data.registeredAddress?.addressLine1 || tempProfileAddress.addressLine1,
          addressLine2: res.data.registeredAddress?.addressLine2 || tempProfileAddress.addressLine2,
          landmark: res.data.registeredAddress?.landmark || tempProfileAddress.landmark,
          city: res.data.registeredAddress?.city || tempProfileAddress.city,
          state: res.data.registeredAddress?.state || tempProfileAddress.state,
          pincode: res.data.registeredAddress?.pincode || tempProfileAddress.pincode,
        };

        setProfileAddress(updatedAddr);

        // Precedence rule: If no temporary override is active, update booking sender immediately
        if (!isCustomBookingSender) {
          setBookingSender(updatedAddr);
        }

        // Update localStorage cache
        try {
          const cached = localStorage.getItem('bookify_customer_data');
          if (cached) {
            const parsed = JSON.parse(cached);
            parsed.registeredAddress = res.data.registeredAddress;
            localStorage.setItem('bookify_customer_data', JSON.stringify(parsed));
          }
        } catch {}

        setProfileSuccessNotice(
          isHi
            ? 'आपका पंजीकृत प्रोफ़ाइल पता स्थायी रूप से अपडेट हो गया है!'
            : 'Your registered profile address has been permanently updated!'
        );
        setTimeout(() => setProfileSuccessNotice(''), 5000);
        setIsResetProfileModalOpen(false);
      }
    } catch (err: any) {
      setProfileUpdateError(err.message || (isHi ? 'प्रोफ़ाइल पता अपडेट करने में विफल।' : 'Failed to update profile address.'));
    } finally {
      setProfileUpdateLoading(false);
    }
  };

  // ----------------------------------------------------
  // Form Submission
  // ----------------------------------------------------
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (bookingSender.mobile.trim().length !== 10 || recipientMobile.trim().length !== 10) {
      setError(
        isHi
          ? 'कृपया भेजने वाले और प्राप्तकर्ता दोनों के लिए वैध 10-अंकों का मोबाइल नंबर दर्ज करें।'
          : 'Please provide valid 10-digit mobile numbers for both sender and recipient.'
      );
      return;
    }

    if (bookingSender.pincode.trim().length !== 6 || recipientPincode.trim().length !== 6) {
      setError(
        isHi
          ? 'कृपया 6-अंकों का वैध भारतीय पिन कोड दर्ज करें।'
          : 'Please provide valid 6-digit Indian PIN codes.'
      );
      return;
    }

    if (paymentMode === 'COD' && (!codAmount || parseFloat(codAmount) <= 0)) {
      setError(
        isHi
          ? 'कैश ऑन डिलीवरी (COD) मोड होने पर COD राशि 0 से अधिक होनी चाहिए।'
          : 'COD Amount must be greater than 0 when payment mode is COD.'
      );
      return;
    }

    if (hasAnyCustomFieldOverLimit) {
      setError(
        isHi
          ? 'कस्टम फ़ील्ड का मान अधिकतम 20 अक्षर हो सकता है।'
          : 'Custom field values cannot exceed 20 characters.'
      );
      return;
    }

    setSubmitting(true);

    const formattedCustomFields = Object.entries(sectionCustomFields).flatMap(([sec, fields]) =>
      fields
        .filter((f) => f.name.trim() && f.value.trim())
        .map((f, idx) => ({
          key: `sec${sec}_${idx + 1}_${f.name.toLowerCase().replace(/[^a-z0-9_-]/g, '_')}`,
          label: f.name.trim(),
          fieldType: 'TEXT' as const,
          value: f.value.trim(),
        }))
    );

    const payload = {
      senderBusiness:
        bookingBusiness.businessName || bookingBusiness.businessLogoUrl
          ? {
              businessName: bookingBusiness.businessName.trim() || undefined,
              businessLogoUrl: bookingBusiness.businessLogoUrl.trim() || undefined,
            }
          : undefined,
      sender: {
        name: bookingSender.name.trim(),
        mobile: bookingSender.mobile.trim(),
        addressLine1: bookingSender.addressLine1.trim(),
        addressLine2: bookingSender.addressLine2?.trim() || undefined,
        landmark: bookingSender.landmark?.trim() || undefined,
        city: bookingSender.city.trim(),
        state: bookingSender.state.trim(),
        pincode: bookingSender.pincode.trim(),
      },
      recipient: {
        name: recipientName.trim(),
        mobile: recipientMobile.trim(),
        addressLine1: recipientAddress1.trim(),
        city: recipientCity.trim(),
        state: recipientState.trim(),
        pincode: recipientPincode.trim(),
      },
      shipment: {
        parcelType,
        contentsDescription: contents.trim(),
        actualWeightKg: parseFloat(actualWeight) || 1,
        lengthCm: parseFloat(lengthCm) || 20,
        widthCm: parseFloat(widthCm) || 15,
        heightCm: parseFloat(heightCm) || 10,
        boxesCount: parseInt(boxesCount, 10) || 1,
        declaredValue: parseFloat(declaredValue) || 0,
      },
      billing: {
        paymentMode,
        codAmount: paymentMode === 'COD' ? parseFloat(codAmount) : 0,
      },
      handlingInstructions: [],
      customFields: formattedCustomFields,
      idempotencyKey,
    };

    try {
      const res = await customerBookParcel(undefined, payload);
      setSuccessBooking(res.data);
      if (res?.data) {
        void import('@/lib/clientPdfGenerator')
          .then(({ generateAndCacheClientShipmentPdf }) =>
            generateAndCacheClientShipmentPdf(res.data, { isHi })
          )
          .catch(() => {});
      }
    } catch (err: any) {
      setError(
        err.message ||
          (isHi
            ? 'पार्सल बुक करने में विफल। कृपया अपने विवरण की समीक्षा करें।'
            : 'Failed to book parcel. Please review your submission.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  // ----------------------------------------------------
  // Phase 6: Book Another Booking Action
  // ----------------------------------------------------
  const handleBookAnother = () => {
    setSuccessBooking(null);
    setError('');

    // Reset receiver
    setRecipientName('');
    setRecipientMobile('');
    setRecipientAddress1('');
    setRecipientCity('');
    setRecipientState('');
    setRecipientPincode('');

    // Reset parcel
    setParcelType('PACKAGE');
    setContents('');
    setActualWeight('1');
    setLengthCm('20');
    setWidthCm('15');
    setHeightCm('10');
    setBoxesCount('1');
    setDeclaredValue('500');

    // Reset billing
    setPaymentMode('PREPAID');
    setCodAmount('');

    // Clear dynamic custom fields across all boxes
    setSectionCustomFields({ 1: [], 2: [], 3: [], 4: [] });

    // Clear temporary booking sender override; reset to latest profile address
    setIsCustomBookingSender(false);
    setBookingSender({ ...profileAddress });

    // Generate fresh idempotency key
    setIdempotencyKey(
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `idem-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`
    );

    // Refresh profile in background
    fetchAndApplyProfile();

    // Reset accordion views
    setOpenSections({ 1: true, 2: true, 3: true, 4: true });
  };

  // ----------------------------------------------------
  // Render Success Screen
  // ----------------------------------------------------
  if (successBooking) {
    return (
      <div className="max-w-xl mx-auto py-4 sm:py-8 px-2">
        <ClayCard variant="raised" className="text-center !p-5 sm:!p-8 space-y-4 sm:space-y-5">
          <div className="w-12 h-12 sm:w-14 sm:h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-clay-card border-2 border-emerald-300">
            <CheckCircle2 className="w-7 h-7 sm:w-8 sm:h-8" />
          </div>
          <div className="space-y-1">
            <h2 className="text-xl sm:text-2xl font-black text-bookify-maroon font-serif">
              {isHi ? 'पार्सल सफलतापूर्वक बुक हो गया!' : 'Parcel Booked Successfully!'}
            </h2>
            <p className="text-xs text-stone-600 max-w-md mx-auto">
              {isHi
                ? 'आपकी खेप दैनिक प्रेषण रजिस्टर में दर्ज कर ली गई है। शिपमेंट रसीद प्रिंटिंग के लिए तैयार है।'
                : 'Your consignment has been recorded in the daily dispatch register. Shipment slip is ready for printing.'}
            </p>
          </div>

          <div className="max-w-md mx-auto">
            <div className="p-4 sm:p-5 rounded-2xl bg-bookify-cream border-2 border-bookify-gold shadow-xs text-center space-y-2.5">
              <span className="text-[10px] uppercase tracking-widest font-extrabold text-stone-500 block">
                {isHi ? 'पार्सल / बैग आईडी' : 'PARCEL / BAG ID'}
              </span>
              <p className="font-mono text-lg sm:text-2xl font-black text-bookify-maroon tracking-wide break-all">
                {successBooking.bookingId}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-stone-600">
                <span>
                  {isHi ? 'तारीख' : 'Date'}:{' '}
                  <strong className="font-mono text-stone-800">{successBooking.dateKey}</strong>
                </span>
                <span>
                  {isHi ? 'स्थिति' : 'Status'}:{' '}
                  <strong className="text-amber-800">
                    {successBooking.status || 'PENDING_REVIEW'}
                  </strong>
                </span>
              </div>
              <div className="pt-0.5">
                <button
                  type="button"
                  onClick={() => handleCopyParcelId(successBooking.bookingId)}
                  aria-live="polite"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-amber-50 border border-amber-300 text-xs font-bold text-bookify-maroon shadow-xs transition-all cursor-pointer"
                >
                  {copiedParcelId ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{isHi ? 'कॉपी हो गया' : 'Copied!'}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>{isHi ? 'आईडी कॉपी करें' : 'Copy Parcel / Bag ID'}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-2 sm:gap-2.5">
            <Link href={`/customer/shipment/${successBooking._id || successBooking.bookingId}`}>
              <ClayButton variant="primary" size="sm" className="inline-flex items-center gap-1.5">
                <FileText className="w-4 h-4" />
                <span>{isHi ? 'शिपमेंट रसीद देखें और प्रिंट करें' : 'View & Print Shipment Slip'}</span>
              </ClayButton>
            </Link>
            <Link href="/customer/bookings">
              <ClayButton variant="gold" size="sm" className="inline-flex items-center gap-1.5">
                <ClipboardList className="w-4 h-4" />
                <span>{isHi ? 'दैनिक रजिस्टर देखें' : 'Go to Daily Register'}</span>
              </ClayButton>
            </Link>
            <ClayButton
              variant="outline"
              size="sm"
              onClick={handleBookAnother}
              className="inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>{isHi ? 'नया पार्सल बुक करें' : 'Book Another Parcel'}</span>
            </ClayButton>
          </div>
        </ClayCard>
      </div>
    );
  }

  // ----------------------------------------------------
  // Main Booking Form with Responsive Accordions
  // ----------------------------------------------------
  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Compact Header */}
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-lg sm:text-xl font-black text-bookify-maroon font-serif">
          {isHi ? 'पार्सल कंसाइनमेंट बुक करें' : 'Book a Parcel Consignment'}
        </h1>
      </div>

      {/* Global Success / Error Banners */}
      {profileSuccessNotice && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-xs text-emerald-800 font-semibold flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>{profileSuccessNotice}</span>
        </div>
      )}

      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold leading-relaxed flex items-center gap-2">
          <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4">
        {/* ==================================================== */}
        {/* BUSINESS BRANDING (Optional, compact bar above grid) */}
        {/* ==================================================== */}
        <ClayCard variant="flat" className="!p-3 sm:!p-3.5 bg-white/95 border-amber-200/90">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <Building2 className="w-4 h-4 text-bookify-maroon shrink-0" />
              {bookingBusiness.businessLogoUrl && (
                <img
                  src={resolveApiAssetUrl(bookingBusiness.businessLogoUrl)}
                  alt="Business Logo"
                  className="h-7 w-auto max-w-[80px] object-contain rounded border border-amber-200 bg-white p-0.5 shrink-0"
                />
              )}
              <div className="flex items-center gap-2 flex-wrap min-w-0">
                <span className="text-xs font-bold uppercase tracking-wider text-bookify-maroon">
                  {isHi ? 'व्यवसाय ब्रांडिंग' : 'Business Branding'}
                </span>
                {bookingBusiness.businessName ? (
                  <span className="text-xs font-bold text-stone-800 truncate">
                    — {bookingBusiness.businessName}
                  </span>
                ) : (
                  <span className="text-[11px] text-stone-500 hidden sm:inline">
                    {bookingBusiness.businessLogoUrl
                      ? isHi ? '(केवल लोगो)' : '(Logo only)'
                      : isHi ? '(वैकल्पिक — स्लिप हेडर)' : '(Optional — slip header)'}
                  </span>
                )}
                {isCustomBookingBusiness ? (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 whitespace-nowrap">
                    {isHi ? 'केवल इस बुकिंग के लिए' : 'This Booking Only'}
                  </span>
                ) : (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-300 whitespace-nowrap">
                    {isHi ? 'प्रोफ़ाइल से' : 'Profile Default'}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleOpenEditBusinessModal}
                className="px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-bookify-maroon font-bold text-xs hover:bg-amber-100/60 transition-colors cursor-pointer"
              >
                {bookingBusiness.businessName || bookingBusiness.businessLogoUrl
                  ? isHi ? 'संपादित करें' : 'Edit Branding'
                  : isHi ? '+ ब्रांडिंग जोड़ें' : '+ Add Branding'}
              </button>
              {isCustomBookingBusiness && (
                <button
                  type="button"
                  onClick={handleRevertBusinessToProfile}
                  className="text-[11px] font-semibold text-stone-500 hover:text-stone-800 underline cursor-pointer"
                >
                  {isHi ? '↺ प्रोफ़ाइल लागू करें' : '↺ Revert'}
                </button>
              )}
            </div>
          </div>
        </ClayCard>

        {/* Symmetrical 2-Column Desktop Grid (1->2->3->4 exact DOM & tab order) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4 items-stretch">
        {/* ==================================================== */}
        {/* SECTION 1: Sender & Pickup Address (Accordion Card) */}
        {/* ==================================================== */}
        <ClayCard variant="raised" className="!p-3.5 sm:!p-5 space-y-3 h-full flex flex-col">
          <div
            className="flex items-center justify-between border-b border-amber-200/80 pb-2 cursor-pointer sm:cursor-default"
            onClick={() => toggleSection(1)}
          >
            {/* Left: Heading + Registered Profile Badge (Laptop view only) */}
            <div className="flex items-center gap-2 min-w-0">
              <User className="w-4 h-4 text-bookify-maroon shrink-0" />
              <h2 className="text-xs min-[380px]:text-sm font-bold uppercase tracking-wider text-bookify-maroon truncate">
                {isHi ? '1. भेजने वाले का पता एवं पिकअप' : '1. Sender & Pickup Address'}
              </h2>
              {/* Laptop view only badge (Desktop) */}
              <div className="hidden sm:inline-flex items-center">
                {isCustomBookingSender ? (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 whitespace-nowrap">
                    {isHi ? 'अस्थायी पता' : 'Temporary Override'}
                  </span>
                ) : (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-300 whitespace-nowrap">
                    {isHi ? 'पंजीकृत पता' : 'Registered Profile'}
                  </span>
                )}
              </div>
            </div>

            {/* Right: Mobile action buttons + Custom Field Add Button + Accordion Arrow */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {/* Mobile View: Edit for This Booking (icon only) & Reset Profile Address (icon + "Reset Add" text wrap) */}
              <div
                className="flex sm:hidden items-center gap-1.5"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Button 1: Edit for This Booking (Icon only) */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleOpenEditBookingModal();
                  }}
                  className="p-1.5 rounded-lg bg-white border border-amber-300 text-bookify-maroon hover:bg-amber-100/70 active:scale-95 transition-all shadow-xs flex items-center justify-center cursor-pointer"
                  title={isHi ? 'केवल इस बुकिंग के लिए पता बदलें' : 'Edit for This Booking'}
                  aria-label="Edit for This Booking"
                >
                  <Edit2 className="h-3.5 w-3.5 text-bookify-maroon" />
                </button>

                {/* Button 2: Reset Profile Address (Icon + "Reset Add" text inside wrap) */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleOpenResetProfileModal();
                  }}
                  className="px-2 py-1 rounded-lg bg-bookify-maroon text-white font-bold text-[11px] leading-tight hover:bg-bookify-maroon-dark active:scale-95 transition-all shadow-xs flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  title={isHi ? 'प्रोफ़ाइल पता अपडेट करें' : 'Reset Profile Address'}
                  aria-label="Reset Profile Address"
                >
                  <RotateCcw className="h-3 w-3 shrink-0" />
                  <span>{isHi ? 'रीसेट पता' : 'Reset Add'}</span>
                </button>
              </div>

              {/* Accordion Arrow (Mobile only) */}
              <ChevronDown
                className={`h-4 w-4 text-bookify-maroon transition-transform duration-200 sm:hidden shrink-0 ${
                  openSections[1] ? 'rotate-180' : ''
                }`}
              />
            </div>
          </div>

          {/* Section 1 Content (Always visible on desktop, toggleable on mobile) */}
          <div className={`${openSections[1] ? 'block' : 'hidden sm:block'} space-y-3`}>
            {/* Address Summary Box (Borderless & high-contrast on mobile; boxed on sm+) */}
            <div className="bg-transparent p-0 border-0 rounded-none sm:bg-amber-50/60 sm:p-3.5 sm:rounded-xl sm:border sm:border-amber-200/90 text-xs text-stone-800 sm:text-stone-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3">
              <div className="space-y-1">
                <p className="font-bold text-stone-900 text-sm flex items-center flex-wrap gap-1.5">
                  <span>{bookingSender.name || (isHi ? 'नाम लोड हो रहा है...' : 'Loading name...')}</span>
                  <span className="font-mono text-xs text-stone-700 sm:text-stone-600 font-semibold ml-1 inline-flex items-center gap-1">
                    <Phone className="w-3 h-3 text-bookify-maroon shrink-0" />
                    {bookingSender.mobile}
                  </span>
                  {/* On mobile, if customized, show subtle badge */}
                  {isCustomBookingSender && (
                    <span className="sm:hidden text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-200/80 text-amber-900">
                      {isHi ? 'अस्थायी पता' : 'Temporary'}
                    </span>
                  )}
                </p>
                <p className="text-stone-900 font-medium text-[13px] sm:text-xs sm:font-normal sm:text-stone-600 leading-relaxed">
                  {bookingSender.addressLine1}
                  {bookingSender.addressLine2 ? `, ${bookingSender.addressLine2}` : ''}
                  {bookingSender.landmark ? `, Landmark: ${bookingSender.landmark}` : ''}
                  {`, ${bookingSender.city}, ${bookingSender.state} - ${bookingSender.pincode}`}
                </p>
              </div>

              {/* Action Buttons for Sender Address: Laptop view vesa ka vesa, Revert only on Mobile if overridden */}
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {/* Desktop Buttons (Laptop view: vesa ka vesa) */}
                <div className="hidden sm:flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleOpenEditBookingModal}
                    className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-bookify-maroon font-bold text-xs hover:bg-amber-100/60 transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer"
                    title={isHi ? 'केवल इस बुकिंग के लिए पता बदलें' : 'Edit address for this booking only'}
                  >
                    <Edit2 className="h-3 w-3" />
                    <span>{isHi ? 'इस बुकिंग के लिए पता बदलें' : 'Edit for This Booking'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleOpenResetProfileModal}
                    className="px-3 py-1.5 rounded-lg bg-bookify-maroon text-white font-bold text-xs hover:bg-bookify-maroon-dark transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer"
                    title={isHi ? 'ग्राहक प्रोफ़ाइल में स्थायी पता अपडेट करें' : 'Update permanent registered profile address'}
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>{isHi ? 'प्रोफ़ाइल पता अपडेट करें' : 'Reset Profile Address'}</span>
                  </button>
                </div>

                {/* Revert to Profile button (visible on both mobile and desktop when overridden) */}
                {isCustomBookingSender && (
                  <button
                    type="button"
                    onClick={handleRevertToProfile}
                    className="text-[11px] font-semibold text-stone-500 hover:text-stone-800 underline transition-colors cursor-pointer"
                  >
                    {isHi ? '↺ प्रोफ़ाइल पता पुनः लागू करें' : '↺ Revert to Profile'}
                  </button>
                )}
              </div>
            </div>

            {/* Dynamic Custom Fields for Section 1 */}
            <SectionCustomFieldsList
              fields={sectionCustomFields[1] || []}
              onUpdateName={(id, name) => handleUpdateCustomFieldName(1, id, name)}
              onUpdateValue={(id, val) => handleUpdateCustomFieldValue(1, id, val)}
              onRemove={(id) => handleRemoveCustomField(1, id)}
              isHi={isHi}
            />
          </div>
        </ClayCard>

        {/* ==================================================== */}
        {/* SECTION 2: Destination / Receiver (Accordion Card) */}
        {/* ==================================================== */}
        <ClayCard variant="raised" className="!p-3.5 sm:!p-5 space-y-3 h-full flex flex-col">
          <div
            className="flex items-center justify-between border-b border-amber-200/80 pb-2 cursor-pointer sm:cursor-default"
            onClick={() => toggleSection(2)}
          >
            <div className="flex items-center gap-2 min-w-0">
              <MapPin className="w-4 h-4 text-bookify-maroon shrink-0" />
              <h2 className="text-xs min-[380px]:text-sm font-bold uppercase tracking-wider text-bookify-maroon truncate">
                {isHi ? '2. गंतव्य एवं प्राप्तकर्ता का विवरण' : '2. Destination / Recipient Details'}
              </h2>
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <SectionCustomFieldsHeaderAction
                fieldsCount={sectionCustomFields[2]?.length || 0}
                onAdd={() => handleAddCustomField(2)}
                isHi={isHi}
              />
              <ChevronDown
                className={`h-4 w-4 text-bookify-maroon transition-transform duration-200 sm:hidden shrink-0 ${
                  openSections[2] ? 'rotate-180' : ''
                }`}
              />
            </div>
          </div>

          <div className={`${openSections[2] ? 'block' : 'hidden sm:block'} space-y-3 sm:space-y-4`}>
            <div className="grid grid-cols-2 items-end gap-2.5 sm:gap-4">
              <ClayInput
                label={isHi ? 'प्राप्तकर्ता का नाम या व्यवसाय *' : 'Recipient Name / Business *'}
                placeholder={isHi ? 'उदा. अमित वर्मा / राज ट्रेडर्स' : 'e.g. Amit Verma / Raj Traders'}
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                required
              />
              <ClayInput
                label={isHi ? 'प्राथमिक मोबाइल नंबर *' : 'Primary Mobile *'}
                type="tel"
                maxLength={10}
                placeholder={isHi ? '10-अंकों का मोबाइल' : '10-digit mobile'}
                value={recipientMobile}
                onChange={(e) => setRecipientMobile(e.target.value.replace(/\D/g, ''))}
                required
              />
            </div>

            <ClayInput
              label={isHi ? 'डिलीवरी का पूरा पता *' : 'Complete Delivery Address *'}
              placeholder={isHi ? 'मकान/दुकान नं., भवन, क्षेत्र' : 'House/Office No., Building, Area'}
              value={recipientAddress1}
              onChange={(e) => setRecipientAddress1(e.target.value)}
              required
            />

            <div className="grid grid-cols-2 sm:grid-cols-3 items-end gap-2.5 sm:gap-3">
              <ClayInput
                label={isHi ? 'गंतव्य शहर *' : 'Destination City *'}
                placeholder={isHi ? 'उदा. जयपुर' : 'e.g. Jaipur'}
                value={recipientCity}
                onChange={(e) => setRecipientCity(e.target.value)}
                required
              />
              <ClayInput
                label={isHi ? 'गंतव्य राज्य *' : 'Destination State *'}
                placeholder={isHi ? 'उदा. राजस्थान' : 'e.g. Rajasthan'}
                value={recipientState}
                onChange={(e) => setRecipientState(e.target.value)}
                required
              />
              <div className="col-span-2 sm:col-span-1">
                <ClayInput
                  label={isHi ? '6-अंकों का पिन कोड *' : '6-Digit PIN Code *'}
                  maxLength={6}
                  placeholder={isHi ? 'उदा. 302001' : 'e.g. 302001'}
                  value={recipientPincode}
                  onChange={(e) => setRecipientPincode(e.target.value.replace(/\D/g, ''))}
                  required
                />
              </div>
            </div>

            {/* Dynamic Custom Fields for Section 2 */}
            <SectionCustomFieldsList
              fields={sectionCustomFields[2] || []}
              onUpdateName={(id, name) => handleUpdateCustomFieldName(2, id, name)}
              onUpdateValue={(id, val) => handleUpdateCustomFieldValue(2, id, val)}
              onRemove={(id) => handleRemoveCustomField(2, id)}
              isHi={isHi}
            />
          </div>
        </ClayCard>

        {/* ==================================================== */}
        {/* SECTION 3: Parcel Specs & Weight (Accordion Card) */}
        {/* ==================================================== */}
        <ClayCard variant="raised" className="!p-3.5 sm:!p-5 space-y-3 h-full flex flex-col">
          <div
            className="flex items-center justify-between border-b border-amber-200/80 pb-2 cursor-pointer sm:cursor-default"
            onClick={() => toggleSection(3)}
          >
            <div className="flex items-center gap-2 min-w-0">
              <Package className="w-4 h-4 text-bookify-maroon shrink-0" />
              <h2 className="text-xs min-[380px]:text-sm font-bold uppercase tracking-wider text-bookify-maroon truncate">
                {isHi ? '3. पार्सल विनिर्देश एवं वॉल्यूमेट्रिक वजन' : '3. Parcel Specifications & Volumetric Weight'}
              </h2>
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <SectionCustomFieldsHeaderAction
                fieldsCount={sectionCustomFields[3]?.length || 0}
                onAdd={() => handleAddCustomField(3)}
                isHi={isHi}
              />
              <ChevronDown
                className={`h-4 w-4 text-bookify-maroon transition-transform duration-200 sm:hidden shrink-0 ${
                  openSections[3] ? 'rotate-180' : ''
                }`}
              />
            </div>
          </div>

          <div className={`${openSections[3] ? 'block' : 'hidden sm:block'} space-y-4`}>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <ClaySelect
                label={isHi ? 'सामान की श्रेणी *' : 'Item Category *'}
                value={parcelType}
                onChange={(e) => setParcelType(e.target.value as any)}
                options={[
                  { value: 'PACKAGE', label: isHi ? 'पैकेज / बॉक्स / कार्टन' : 'Package / Box / Carton' },
                  { value: 'DOCUMENT', label: isHi ? 'दस्तावेज़ / कागज़ / लिफाफा' : 'Document / Paper / Envelop' },
                ]}
              />
              <div className="sm:col-span-2">
                <ClayInput
                  label={isHi ? 'सामान का विवरण *' : 'Contents Description *'}
                  placeholder={
                    isHi
                      ? 'उदा. लकड़ी के खिलौने, सूती साड़ियाँ, दस्तावेज़'
                      : 'e.g. Handcrafted Wooden Toys, Cotton Sarees, Documents'
                  }
                  value={contents}
                  onChange={(e) => setContents(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 items-end gap-2.5 sm:gap-3">
              <ClayInput
                label={isHi ? 'वास्तविक वजन (किलो) *' : 'Actual Wt (kg) *'}
                type="number"
                step="0.05"
                min="0.05"
                value={actualWeight}
                onChange={(e) => setActualWeight(e.target.value)}
                required
              />
              <ClayInput
                label={isHi ? 'लंबाई (सेमी) *' : 'Length (cm) *'}
                type="number"
                step="0.5"
                min="1"
                value={lengthCm}
                onChange={(e) => setLengthCm(e.target.value)}
                required
              />
              <ClayInput
                label={isHi ? 'चौड़ाई (सेमी) *' : 'Width (cm) *'}
                type="number"
                step="0.5"
                min="1"
                value={widthCm}
                onChange={(e) => setWidthCm(e.target.value)}
                required
              />
              <ClayInput
                label={isHi ? 'ऊंचाई (सेमी) *' : 'Height (cm) *'}
                type="number"
                step="0.5"
                min="1"
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                required
              />
              <ClayInput
                label={isHi ? 'बॉक्सों की संख्या *' : 'No. of Boxes *'}
                type="number"
                min="1"
                value={boxesCount}
                onChange={(e) => setBoxesCount(e.target.value)}
                required
              />
            </div>

            {/* Operational Weight Display */}
            <div className="p-3.5 rounded-xl bg-bookify-cream border border-bookify-gold flex flex-wrap items-center justify-between text-xs text-stone-700">
              <div>
                <span className="font-semibold">
                  {isHi ? 'गणना किया गया वॉल्यूमेट्रिक वजन:' : 'Calculated Volumetric Weight:'}{' '}
                </span>
                <strong className="font-mono text-bookify-maroon">{volWeight} kg</strong>{' '}
                <span className="text-[10px] text-stone-500">((L×W×H)/5000)</span>
              </div>
              <div>
                <span className="font-semibold">
                  {isHi ? 'चार्ज करने योग्य वजन:' : 'Chargeable Weight:'}{' '}
                </span>
                <strong className="font-mono text-bookify-maroon text-sm">{chgWeight} kg</strong>
              </div>
            </div>

            {/* Dynamic Custom Fields for Section 3 */}
            <SectionCustomFieldsList
              fields={sectionCustomFields[3] || []}
              onUpdateName={(id, name) => handleUpdateCustomFieldName(3, id, name)}
              onUpdateValue={(id, val) => handleUpdateCustomFieldValue(3, id, val)}
              onRemove={(id) => handleRemoveCustomField(3, id)}
              isHi={isHi}
            />
          </div>
        </ClayCard>

        {/* ==================================================== */}
        {/* SECTION 4: Billing & Declared Value (Accordion Card) */}
        {/* ==================================================== */}
        <ClayCard variant="raised" className="!p-3.5 sm:!p-5 space-y-3 h-full flex flex-col">
          <div
            className="flex items-center justify-between border-b border-amber-200/80 pb-2 cursor-pointer sm:cursor-default"
            onClick={() => toggleSection(4)}
          >
            <div className="flex items-center gap-2 min-w-0">
              <Receipt className="w-4 h-4 text-bookify-maroon shrink-0" />
              <h2 className="text-xs min-[380px]:text-sm font-bold uppercase tracking-wider text-bookify-maroon truncate">
                {isHi ? '4. बिलिंग एवं घोषित मूल्य' : '4. Billing & Declared Value'}
              </h2>
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <SectionCustomFieldsHeaderAction
                fieldsCount={sectionCustomFields[4]?.length || 0}
                onAdd={() => handleAddCustomField(4)}
                isHi={isHi}
              />
              <ChevronDown
                className={`h-4 w-4 text-bookify-maroon transition-transform duration-200 sm:hidden shrink-0 ${
                  openSections[4] ? 'rotate-180' : ''
                }`}
              />
            </div>
          </div>

          <div className={`${openSections[4] ? 'block' : 'hidden sm:block'} space-y-3 sm:space-y-4`}>
            <div
              className={`grid grid-cols-2 items-end ${
                paymentMode === 'COD' ? 'sm:grid-cols-3' : 'sm:grid-cols-2'
              } gap-2.5 sm:gap-4`}
            >
              <ClaySelect
                label={isHi ? 'भुगतान का प्रकार *' : 'Payment Mode *'}
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value as any)}
                options={[
                  {
                    value: 'PREPAID',
                    label: isHi ? 'प्रीपेड (ऑनलाइन / काउंटर डिपॉजिट)' : 'PREPAID (Online / Counter Deposit)',
                  },
                  { value: 'COD', label: isHi ? 'कैश ऑन डिलीवरी (COD)' : 'CASH ON DELIVERY (COD)' },
                ]}
              />

              {paymentMode === 'COD' && (
                <ClayInput
                  label={isHi ? 'वसूली जाने वाली COD राशि (₹) *' : 'COD Amount to Collect (₹) *'}
                  type="number"
                  min="1"
                  placeholder="e.g. 1500"
                  value={codAmount}
                  onChange={(e) => setCodAmount(e.target.value)}
                  required
                />
              )}

              <div className={paymentMode === 'COD' ? 'col-span-2 sm:col-span-1' : ''}>
                <ClayInput
                  label={isHi ? 'घोषित पार्सल मूल्य (₹) *' : 'Declared Parcel Value (₹) *'}
                  type="number"
                  min="0"
                  placeholder="e.g. 500"
                  value={declaredValue}
                  onChange={(e) => setDeclaredValue(e.target.value)}
                  required
                />
              </div>
            </div>

            {/* Dynamic Custom Fields for Section 4 */}
            <SectionCustomFieldsList
              fields={sectionCustomFields[4] || []}
              onUpdateName={(id, name) => handleUpdateCustomFieldName(4, id, name)}
              onUpdateValue={(id, val) => handleUpdateCustomFieldValue(4, id, val)}
              onRemove={(id) => handleRemoveCustomField(4, id)}
              isHi={isHi}
            />
          </div>
        </ClayCard>
        </div>

        {/* Submit Button */}
        <div className="pt-1 flex justify-end">
          <ClayButton
            variant="primary"
            size="lg"
            className="w-full lg:w-auto lg:min-w-[320px] text-sm sm:text-base py-3 sm:py-3.5 inline-flex items-center justify-center gap-2"
            type="submit"
            isLoading={submitting}
            disabled={hasAnyCustomFieldOverLimit}
          >
            <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
            <span>{isHi ? 'कंसाइनमेंट कन्फर्म और बुक करें' : 'Confirm & Book Consignment'}</span>
          </ClayButton>
        </div>
      </form>

      {/* ==================================================== */}
      {/* DIALOG 1: Edit for This Booking (Temporary Override) */}
      {/* ==================================================== */}
      <Dialog open={isEditBookingModalOpen} onOpenChange={setIsEditBookingModalOpen}>
        <DialogContent className="max-w-lg bg-bookify-cream border border-amber-200">
          <DialogHeader>
            <DialogTitle className="text-base sm:text-lg font-black text-bookify-maroon font-serif">
              {isHi ? 'भेजने वाले का पता बदलें (केवल इस बुकिंग के लिए)' : 'Edit Sender Address (This Booking Only)'}
            </DialogTitle>
            <DialogDescription className="text-xs text-stone-600">
              {isHi
                ? 'यह परिवर्तन केवल इस विशेष पार्सल बुकिंग पर लागू होगा। आपका स्थायी ग्राहक प्रोफ़ाइल पता अपरिवर्तित रहेगा।'
                : 'These changes will apply only to this specific consignment booking. Your permanent customer profile address will remain unchanged.'}
            </DialogDescription>
          </DialogHeader>

          {editBookingError && (
            <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-semibold">
              {editBookingError}
            </div>
          )}

          <AddressEditModalForm
            data={tempBookingSender}
            onChange={setTempBookingSender}
            onSubmit={handleSaveBookingSender}
            onCancel={() => setIsEditBookingModalOpen(false)}
            submitLabel={isHi ? 'केवल इस बुकिंग पर लागू करें' : 'Apply for This Booking Only'}
            submitMobileLabel={isHi ? 'लागू करें' : 'Apply'}
            isHi={isHi}
          >
            {/* Custom Fields inside Edit Sender Modal */}
            <div className="pt-2 border-t border-amber-200/80 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-bookify-maroon">
                  {isHi ? 'अतिरिक्त फ़ील्ड (वैकल्पिक)' : 'Custom Fields (Optional)'}
                </span>
                <SectionCustomFieldsHeaderAction
                  fieldsCount={sectionCustomFields[1]?.length || 0}
                  onAdd={() => handleAddCustomField(1)}
                  isHi={isHi}
                />
              </div>
              <SectionCustomFieldsList
                fields={sectionCustomFields[1] || []}
                onUpdateName={(id, name) => handleUpdateCustomFieldName(1, id, name)}
                onUpdateValue={(id, val) => handleUpdateCustomFieldValue(1, id, val)}
                onRemove={(id) => handleRemoveCustomField(1, id)}
                isHi={isHi}
              />
            </div>
          </AddressEditModalForm>
        </DialogContent>
      </Dialog>

      {/* ==================================================== */}
      {/* DIALOG 2: Reset Profile Address (Permanent Update)  */}
      {/* ==================================================== */}
      <Dialog open={isResetProfileModalOpen} onOpenChange={setIsResetProfileModalOpen}>
        <DialogContent className="max-w-lg bg-bookify-cream border border-amber-200">
          <DialogHeader>
            <DialogTitle className="text-base sm:text-lg font-black text-bookify-maroon font-serif">
              {isHi ? 'प्रोफ़ाइल पता रीसेट / अपडेट करें (स्थायी)' : 'Reset / Update Profile Address (Permanent)'}
            </DialogTitle>
            <DialogDescription className="text-xs text-amber-900 bg-amber-100/70 p-2.5 rounded-lg border border-amber-300">
              {isHi
                ? '⚠️ चेतावनी: यह स्थायी रूप से आपके Bookify ग्राहक खाते में आपका डिफ़ॉल्ट पंजीकृत पता अपडेट कर देगा। भविष्य की सभी बुकिंग्स में स्वचालित रूप से यही नया पता उपयोग होगा।'
                : '⚠️ Warning: This will permanently update your default registered address in your Bookify customer profile. Future bookings will use this newly saved address automatically.'}
            </DialogDescription>
          </DialogHeader>

          {profileUpdateError && (
            <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-semibold">
              {profileUpdateError}
            </div>
          )}

          <AddressEditModalForm
            data={tempProfileAddress}
            onChange={setTempProfileAddress}
            onSubmit={handleSaveProfileAddress}
            onCancel={() => setIsResetProfileModalOpen(false)}
            submitLabel={isHi ? 'स्थायी रूप से प्रोफ़ाइल पता सेव करें' : 'Save & Update Profile Permanently'}
            submitMobileLabel={isHi ? 'सेव करें' : 'Save'}
            submitDisabled={!confirmPermanentUpdate}
            loading={profileUpdateLoading}
            isHi={isHi}
            nameLabel={isHi ? 'ग्राहक का नाम *' : 'Customer Full Name *'}
            address1Label={isHi ? 'पिकअप का पूरा पता *' : 'Complete Registered Address *'}
            extraContent={
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-300/80 flex items-start gap-2.5">
                <input
                  type="checkbox"
                  id="confirmPermanent"
                  checked={confirmPermanentUpdate}
                  onChange={(e) => setConfirmPermanentUpdate(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded text-bookify-maroon focus:ring-bookify-maroon cursor-pointer shrink-0"
                  required
                />
                <label htmlFor="confirmPermanent" className="text-xs text-stone-800 font-semibold cursor-pointer">
                  {isHi
                    ? 'मैं पुष्टि करता/करती हूँ कि मैं अपना पंजीकृत प्रोफ़ाइल पता स्थायी रूप से अपडेट करना चाहता/चाहती हूँ।'
                    : 'I confirm that I want to permanently update my registered profile address.'}
                </label>
              </div>
            }
          />
        </DialogContent>
      </Dialog>

      {/* ==================================================== */}
      {/* DIALOG 3: Edit Business Branding                     */}
      {/* ==================================================== */}
      <Dialog open={isEditBusinessModalOpen} onOpenChange={setIsEditBusinessModalOpen}>
        <DialogContent className="max-w-lg bg-bookify-cream border border-amber-200">
          <DialogHeader>
            <DialogTitle className="text-base sm:text-lg font-black text-bookify-maroon font-serif">
              {isHi ? 'व्यवसाय ब्रांडिंग संपादित करें' : 'Edit Business Branding'}
            </DialogTitle>
            <DialogDescription className="text-xs text-stone-600">
              {isHi
                ? 'शिपमेंट स्लिप के ऊपरी-बाएँ भाग में दिखने वाला व्यवसाय नाम और लोगो चुनें।'
                : 'Customize the optional business name and logo shown on the top-left of your shipment slip.'}
            </DialogDescription>
          </DialogHeader>

          {businessError && (
            <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-semibold">
              {businessError}
            </div>
          )}

          <form onSubmit={handleSaveBusinessModal} className="space-y-4">
            <BusinessBrandingFields
              businessName={tempBusinessName}
              onBusinessNameChange={setTempBusinessName}
              logoPreviewUrl={tempBusinessLogoPayload?.previewUrl || (tempClearLogo ? '' : tempBusinessLogoUrl)}
              onLogoSelected={(payload) => {
                setTempBusinessLogoPayload(payload);
                setTempClearLogo(false);
              }}
              onLogoCleared={() => {
                setTempBusinessLogoPayload(null);
                setTempBusinessLogoUrl('');
                setTempClearLogo(true);
              }}
              isHi={isHi}
              disabled={businessSaving}
            />

            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 border border-amber-300/80 cursor-pointer">
              <input
                type="checkbox"
                checked={saveBusinessPermanently}
                onChange={(e) => setSaveBusinessPermanently(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded text-bookify-maroon cursor-pointer shrink-0"
              />
              <span className="text-xs text-stone-800 font-semibold text-left">
                {isHi
                  ? 'इसे मेरे ग्राहक प्रोफ़ाइल में स्थायी रूप से सेव करें (भविष्य की बुकिंग्स के लिए)'
                  : 'Save permanently to my customer profile for future bookings'}
              </span>
            </label>

            <DialogFooter className="grid grid-cols-2 gap-2 sm:flex sm:justify-end">
              <ClayButton
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsEditBusinessModalOpen(false)}
                disabled={businessSaving}
              >
                {isHi ? 'रद्द करें' : 'Cancel'}
              </ClayButton>
              <ClayButton type="submit" variant="primary" size="sm" isLoading={businessSaving}>
                {saveBusinessPermanently
                  ? isHi ? 'प्रोफ़ाइल में सेव करें' : 'Save Permanently'
                  : isHi ? 'इस बुकिंग पर लागू करें' : 'Apply for This Booking'}
              </ClayButton>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
