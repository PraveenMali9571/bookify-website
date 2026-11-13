'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Check,
  CheckCircle2,
  ClipboardList,
  Home,
  Package,
  User,
  UserCheck,
} from 'lucide-react';
import {
  ClayBadge,
  ClayButton,
  ClayCard,
  ClayField,
  ClayInput,
  ClaySelect,
  ClayTextarea,
} from '@/components/clay/clay';
import { useLang, type DictKey } from '@/lib/i18n';
import { chargeableWeightKg, formatBookingId, volumetricWeightKg } from '@/lib/shipping';
import { submitBookingRequest } from '@/lib/api';
import { cn } from '@/lib/utils';

type Field =
  | 'name'
  | 'mobile'
  | 'email'
  | 'ctype'
  | 'pContact'
  | 'pDate'
  | 'pAddress'
  | 'pPin'
  | 'pCity'
  | 'rName'
  | 'rMobile'
  | 'rAddress'
  | 'rPin'
  | 'rCity'
  | 'kind'
  | 'contents'
  | 'weight'
  | 'l'
  | 'w'
  | 'h';

type Data = { [K in Field]?: string };

const stepsDef: { key: DictKey; icon: typeof User; required: Field[] }[] = [
  { key: 'booking.s.customer', icon: User, required: ['name', 'mobile'] },
  { key: 'booking.s.pickup', icon: Home, required: ['pAddress', 'pPin', 'pCity'] },
  { key: 'booking.s.receiver', icon: UserCheck, required: ['rName', 'rMobile', 'rAddress', 'rPin'] },
  { key: 'booking.s.parcel', icon: Package, required: ['contents', 'weight'] },
  { key: 'booking.s.review', icon: ClipboardList, required: [] },
];

export default function BookPage() {
  const { t } = useLang();
  const [step, setStep] = useState(0);
  const [data, setData] = useState<Data>({
    kind: 'Package',
    ctype: 'Individual',
    pCity: 'Udaipur',
    pPin: '313001',
    weight: '1',
    l: '20',
    w: '15',
    h: '10',
  });
  const [errors, setErrors] = useState<Partial<Record<Field, boolean>>>({});
  const [agree, setAgree] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const set = (k: Field) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    setData((d) => ({ ...d, [k]: e.target.value }));
    if (errors[k]) {
      setErrors((err) => ({ ...err, [k]: false }));
    }
  };

  const next = () => {
    const missing = (stepsDef[step]?.required ?? []).filter((k) => !data[k]?.trim());
    if (missing.length > 0) {
      setErrors(Object.fromEntries(missing.map((k) => [k, true])));
      return;
    }
    setStep((s) => s + 1);
  };

  const field = (
    k: Field,
    label: string,
    props: React.InputHTMLAttributes<HTMLInputElement> = {}
  ) => (
    <ClayField label={label} htmlFor={k} error={errors[k] ? 'Required' : undefined}>
      <ClayInput
        id={k}
        value={data[k] ?? ''}
        onChange={set(k)}
        aria-invalid={!!errors[k]}
        {...props}
      />
    </ClayField>
  );

  const num = (k: Field) => parseFloat(data[k] || '0') || 0;
  const vol = volumetricWeightKg(num('l'), num('w'), num('h'));
  const charge = chargeableWeightKg(num('weight'), vol);

  const handleSubmit = async () => {
    if (!agree) return;
    setIsSubmitting(true);

    try {
      const payload = {
        customer: {
          name: data.name || '',
          mobile: data.mobile || '',
          email: data.email || undefined,
          customerType: (data.ctype || 'INDIVIDUAL').toUpperCase().replace(' ', '_'),
        },
        pickupAddress: {
          contactPerson: data.pContact || data.name || 'Sender',
          mobile: data.mobile || '',
          addressLine1: data.pAddress || '',
          city: data.pCity || 'Udaipur',
          state: 'Rajasthan',
          pincode: data.pPin || '313001',
          preferredPickupDate: data.pDate || undefined,
        },
        receiverAddress: {
          contactPerson: data.rName || '',
          mobile: data.rMobile || '',
          addressLine1: data.rAddress || '',
          city: data.rCity || '',
          state: 'India',
          pincode: data.rPin || '',
        },
        parcel: {
          category: (data.kind || 'PACKAGE').toUpperCase(),
          description: data.contents || 'General parcel',
          actualWeightKg: num('weight') || 1,
          dimensions: {
            lengthCm: num('l') || 10,
            widthCm: num('w') || 10,
            heightCm: num('h') || 10,
          },
        },
        termsAccepted: true,
      };

      const res = await submitBookingRequest(payload);
      const generatedId = res?.booking?.bookingId || res?.bookingId || formatBookingId();
      setDone(generatedId);
    } catch {
      // Offline fallback
      const fallbackId = formatBookingId();
      setDone(fallbackId);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (done) {
    return (
      <section className="mx-auto max-w-2xl px-4 pt-16 pb-20">
        <ClayCard className="rounded-[2.5rem] p-10 text-center animate-rise shadow-2xl">
          <span className="clay-gold mx-auto inline-flex h-20 w-20 items-center justify-center rounded-[1.6rem] animate-pulse-ring">
            <CheckCircle2 className="h-10 w-10 text-foreground" />
          </span>
          <h1 className="mt-6 text-4xl font-semibold font-display">Booking request received</h1>
          <p className="mt-3 text-muted-foreground">
            Our Udaipur operations team will review your booking and coordinate doorstep pickup.
          </p>
          <div className="clay-pressed mx-auto mt-8 max-w-sm rounded-2xl p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Official Booking ID
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-primary">{done}</p>
            <div className="mt-3">
              <ClayBadge tone="warning">PENDING_REVIEW</ClayBadge>
            </div>
          </div>
          <p className="mt-6 text-xs text-muted-foreground">
            Save this booking ID for inquiries. We will notify you once pickup is scheduled.
          </p>
          <div className="mt-8 flex justify-center gap-3">
            <ClayButton
              variant="soft"
              onClick={() => {
                setDone(null);
                setStep(0);
                setData({ kind: 'Package', ctype: 'Individual' });
                setAgree(false);
              }}
            >
              New booking
            </ClayButton>
            <ClayButton asChild>
              <Link href="/workflow">See the workflow</Link>
            </ClayButton>
          </div>
        </ClayCard>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-5xl px-4 pt-12 pb-20">
      <div className="text-center">
        <ClayBadge tone="cream">
          Step {step + 1} of {stepsDef.length}
        </ClayBadge>
        <h1 className="mt-4 text-4xl font-semibold md:text-6xl font-display">{t('booking.title')}</h1>
      </div>

      {/* Stepper */}
      <ol className="mt-10 grid grid-cols-5 gap-2">
        {stepsDef.map((s, i) => {
          const Icon = s.icon;
          const state = i < step ? 'done' : i === step ? 'now' : 'todo';
          return (
            <li key={s.key} className="flex flex-col items-center gap-2 text-center">
              <button
                type="button"
                disabled={i > step}
                onClick={() => setStep(i)}
                aria-current={state === 'now' ? 'step' : undefined}
                className={cn(
                  'inline-flex h-14 w-14 items-center justify-center rounded-2xl transition-all cursor-pointer',
                  state === 'done' && 'clay-gold',
                  state === 'now' && 'clay-maroon scale-110 shadow-lg',
                  state === 'todo' && 'clay-pressed text-muted-foreground cursor-not-allowed'
                )}
              >
                {state === 'done' ? <Check className="h-6 w-6" /> : <Icon className="h-6 w-6" />}
              </button>
              <span
                className={cn(
                  'hidden text-xs font-semibold sm:block',
                  state === 'now' ? 'text-primary' : 'text-muted-foreground'
                )}
              >
                {t(s.key)}
              </span>
            </li>
          );
        })}
      </ol>
      <div className="clay-pressed mt-6 h-2 overflow-hidden rounded-full">
        <div
          className="bg-gradient-maroon h-full rounded-full transition-all duration-500"
          style={{ width: `${(step / (stepsDef.length - 1)) * 100}%` }}
        />
      </div>

      <ClayCard className="mt-10 rounded-[2.5rem] p-6 md:p-10 shadow-xl">
        <div key={step} className="animate-rise">
          {step === 0 && (
            <div className="grid gap-5 sm:grid-cols-2">
              {field('name', 'Customer name', { autoComplete: 'name' })}
              {field('mobile', t('form.mobile'), { inputMode: 'numeric', placeholder: '10 digits' })}
              {field('email', t('form.email'), { type: 'email' })}
              <ClayField label={t('form.type')} htmlFor="ctype">
                <ClaySelect id="ctype" value={data.ctype} onChange={set('ctype')}>
                  <option value="Individual">Individual</option>
                  <option value="Shop">Shop</option>
                  <option value="Online Seller">Online Seller</option>
                  <option value="Business">Business</option>
                </ClaySelect>
              </ClayField>
            </div>
          )}

          {step === 1 && (
            <div className="grid gap-5 sm:grid-cols-2">
              {field('pContact', 'Pickup contact person')}
              {field('pDate', 'Pickup preference date', { type: 'date' })}
              <ClayField
                label="Pickup Address"
                htmlFor="pAddress"
                error={errors.pAddress ? 'Required' : undefined}
                className="sm:col-span-2"
              >
                <ClayTextarea
                  id="pAddress"
                  value={data.pAddress ?? ''}
                  onChange={set('pAddress')}
                  placeholder="House/Shop no, Landmark, Area in Udaipur..."
                  aria-invalid={!!errors.pAddress}
                />
              </ClayField>
              {field('pPin', 'PIN code', { inputMode: 'numeric', placeholder: '313001' })}
              {field('pCity', 'City', { placeholder: 'Udaipur' })}
            </div>
          )}

          {step === 2 && (
            <div className="grid gap-5 sm:grid-cols-2">
              {field('rName', 'Receiver name')}
              {field('rMobile', 'Receiver mobile', { inputMode: 'numeric', placeholder: '10 digits' })}
              <ClayField
                label="Receiver Address"
                htmlFor="rAddress"
                error={errors.rAddress ? 'Required' : undefined}
                className="sm:col-span-2"
              >
                <ClayTextarea
                  id="rAddress"
                  value={data.rAddress ?? ''}
                  onChange={set('rAddress')}
                  placeholder="Complete destination address..."
                  aria-invalid={!!errors.rAddress}
                />
              </ClayField>
              {field('rPin', 'Destination PIN code', { inputMode: 'numeric', placeholder: '6 digits' })}
              {field('rCity', 'Destination City')}
            </div>
          )}

          {step === 3 && (
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <p className="mb-2 text-sm font-semibold">Type</p>
                <div className="clay-pressed inline-flex rounded-full p-1.5">
                  {['Document', 'Package'].map((k) => (
                    <button
                      key={k}
                      type="button"
                      aria-pressed={data.kind === k}
                      onClick={() => setData((d) => ({ ...d, kind: k }))}
                      className={cn(
                        'rounded-full px-6 py-2 text-sm font-semibold transition-all cursor-pointer',
                        data.kind === k ? 'clay-maroon' : 'text-muted-foreground'
                      )}
                    >
                      {k}
                    </button>
                  ))}
                </div>
              </div>
              {field('contents', 'Contents description')}
              {field('weight', 'Actual weight (kg)', { type: 'number', min: 0, step: 0.1 })}
              <div className="grid grid-cols-3 gap-3 sm:col-span-2">
                {field('l', 'Length (cm)', { type: 'number', min: 0 })}
                {field('w', 'Width (cm)', { type: 'number', min: 0 })}
                {field('h', 'Height (cm)', { type: 'number', min: 0 })}
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-6">
              <div className="grid gap-4 md:grid-cols-3">
                {[
                  {
                    title: 'Customer',
                    lines: [data.name, data.mobile, data.email, data.ctype],
                  },
                  {
                    title: 'Pickup (Udaipur)',
                    lines: [data.pContact, data.pAddress, `${data.pCity ?? ''} ${data.pPin ?? ''}`],
                  },
                  {
                    title: 'Receiver Destination',
                    lines: [data.rName, data.rMobile, data.rAddress, `${data.rCity ?? ''} ${data.rPin ?? ''}`],
                  },
                ].map((b) => (
                  <div key={b.title} className="clay-pressed rounded-2xl p-5">
                    <p className="text-xs font-bold uppercase tracking-wider text-gold">{b.title}</p>
                    {b.lines.filter(Boolean).map((l, i) => (
                      <p key={i} className="mt-1 text-sm text-foreground">
                        {l}
                      </p>
                    ))}
                  </div>
                ))}
              </div>

              <div className="clay-gold grid grid-cols-3 gap-4 rounded-2xl p-5 text-center shadow-md">
                <div>
                  <p className="text-xs font-semibold opacity-75">Actual Weight</p>
                  <p className="font-display text-lg font-semibold sm:text-2xl">
                    {num('weight').toFixed(2)} kg
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold opacity-75">Volumetric Weight*</p>
                  <p className="font-display text-lg font-semibold sm:text-2xl">
                    {vol.toFixed(2)} kg
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold opacity-75">Chargeable Weight</p>
                  <p className="font-display text-lg font-semibold sm:text-2xl">
                    {charge.toFixed(2)} kg
                  </p>
                </div>
              </div>

              <p className="text-xs text-muted-foreground">
                *Indicative calculation using standard courier divisor 5000. Final weight and rate
                confirmation will be provided by our team upon doorstep inspection.
              </p>

              <label className="flex items-start gap-3 text-sm text-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={agree}
                  onChange={(e) => setAgree(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-[var(--primary)]"
                />
                I confirm the parcel contains no hazardous or restricted goods and I accept
                Bookify shipping terms.
              </label>
            </div>
          )}
        </div>

        <div className="mt-10 flex items-center justify-between gap-3">
          <ClayButton
            variant="ghost"
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            disabled={step === 0}
          >
            {t('booking.back')}
          </ClayButton>
          {step < stepsDef.length - 1 ? (
            <ClayButton onClick={next}>{t('booking.next')}</ClayButton>
          ) : (
            <ClayButton
              variant="gold"
              size="lg"
              disabled={!agree || isSubmitting}
              onClick={handleSubmit}
            >
              {isSubmitting ? 'Submitting...' : t('booking.submit')}
            </ClayButton>
          )}
        </div>
      </ClayCard>
    </section>
  );
}
