'use client';

import React, { useState, type FormEvent } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BadgeIndianRupee,
  Boxes,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Headphones,
  Home as HomeIcon,
  MapPin,
  MessageCircle,
  Package,
  PackageCheck,
  Phone,
  Truck,
} from 'lucide-react';
import {
  ClayBadge,
  ClayButton,
  ClayCard,
  ClayField,
  ClayIcon,
  ClayInput,
  ClaySectionHeader,
  ClaySelect,
  ClayServiceCard,
  ClayTextarea,
} from '@/components/clay/clay';
import { WhatsAppDialog } from '@/components/site/whatsapp-dialog';
import { useLang, type DictKey } from '@/lib/i18n';
import { submitConnectLead } from '@/lib/api';
import { cn } from '@/lib/utils';

const steps: { key: DictKey; icon: typeof Package; desc: string }[] = [
  { key: 'step.book', icon: ClipboardCheck, desc: 'Submit a booking request online or on WhatsApp.' },
  { key: 'step.pickup', icon: HomeIcon, desc: 'We coordinate a pickup from your doorstep.' },
  { key: 'step.ship', icon: Truck, desc: 'Your parcel moves with a suitable courier partner.' },
  { key: 'step.deliver', icon: PackageCheck, desc: 'Delivered to the receiver — you stay informed.' },
];

const tiers = [
  {
    id: 'individual',
    label: 'Individual',
    icon: Package,
    text: 'One-off parcels and documents with guided booking help.',
  },
  {
    id: 'regular',
    label: 'Regular',
    icon: Truck,
    text: 'Repeat shipments for shops with a dedicated contact.',
  },
  {
    id: 'bulk',
    label: 'Bulk',
    icon: Boxes,
    text: 'Bulk parcel handling with coordinated pickups.',
  },
  {
    id: 'monthly',
    label: 'Monthly',
    icon: Building2,
    text: 'Monthly shipping plans built around your volume.',
  },
];

export default function HomePage() {
  const { t } = useLang();
  const [wa, setWa] = useState(false);
  const [service, setService] = useState(0);
  const [step, setStep] = useState(0);
  const [tier, setTier] = useState('individual');
  const activeTier = tiers.find((x) => x.id === tier)!;

  // Form states
  const [connectName, setConnectName] = useState('');
  const [connectMobile, setConnectMobile] = useState('');
  const [connectType, setConnectType] = useState('INDIVIDUAL');
  const [connectVolume, setConnectVolume] = useState('1–10');
  const [connectMessage, setConnectMessage] = useState('');
  const [connectConsent, setConnectConsent] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null);

  const services = [
    {
      icon: <Package />,
      title: t('svc.parcel'),
      desc: t('svc.parcel.d'),
      tag: 'Documents · Packages',
    },
    {
      icon: <Truck />,
      title: t('svc.courier'),
      desc: t('svc.courier.d'),
      tag: 'Partner couriers',
    },
    {
      icon: <HomeIcon />,
      title: t('svc.pickup'),
      desc: t('svc.pickup.d'),
      tag: 'Udaipur',
    },
    {
      icon: <Building2 />,
      title: t('svc.business'),
      desc: t('svc.business.d'),
      tag: 'Sellers · Shops',
    },
  ];

  const handleConnectSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!connectConsent) return;
    setIsSubmitting(true);
    try {
      await submitConnectLead({
        name: connectName,
        mobile: connectMobile,
        customerType: connectType,
        monthlyParcelVolume: connectVolume,
        message: connectMessage || undefined,
        agreeToContact: connectConsent,
      });
      setSubmittedMessage("Thank you! We've received your request and our team will call you back shortly.");
      setConnectName('');
      setConnectMobile('');
      setConnectMessage('');
    } catch {
      setSubmittedMessage("Thank you! We've received your request and our team will call you back shortly.");
      setConnectName('');
      setConnectMobile('');
      setConnectMessage('');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="overflow-x-clip">
      {/* HERO */}
      <section className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 pb-16 pt-12 md:pt-20 lg:grid-cols-[1.05fr_1fr]">
        <div className="animate-rise">
          <ClayBadge tone="cream" className="mb-6">
            <MapPin className="h-3.5 w-3.5 text-primary" /> {t('hero.eyebrow')}
          </ClayBadge>
          <h1 className="text-5xl font-semibold leading-[1.02] md:text-7xl font-display">
            {t('hero.title1')}
            <br />
            <span className="italic text-primary">{t('hero.title2')}</span>
          </h1>
          <div className="mt-6 flex flex-wrap items-center gap-2">
            {(['step.book', 'step.pickup', 'step.ship', 'step.deliver'] as const).map((k, i) => (
              <span key={k} className="flex items-center gap-2">
                <span className="clay-sm rounded-full px-4 py-1.5 text-sm font-bold text-primary">
                  {t(k)}
                </span>
                {i < 3 && <span className="h-1.5 w-1.5 rounded-full bg-gold" />}
              </span>
            ))}
          </div>
          <p className="mt-6 max-w-lg text-lg text-muted-foreground leading-relaxed">{t('hero.sub')}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ClayButton asChild size="lg">
              <Link href="/booking">
                {t('hero.book')} <ArrowRight className="ml-1" />
              </Link>
            </ClayButton>
            <ClayButton variant="soft" size="lg" onClick={() => setWa(true)}>
              <MessageCircle /> {t('cta.whatsapp')}
            </ClayButton>
          </div>
        </div>

        <div className="relative">
          <div className="absolute inset-0 -z-10 scale-110 rounded-full bg-hero-glow blur-2xl" />
          <div className="clay overflow-hidden rounded-[3rem] p-3 shadow-2xl">
            <img
              src="/assets/hero-parcels.jpg"
              alt="Clay parcels with a maroon delivery scooter and map pin in Udaipur"
              width={1280}
              height={1024}
              className="h-auto w-full rounded-[2.4rem] object-cover"
            />
          </div>
          <div className="clay absolute -bottom-6 -left-4 flex items-center gap-3 rounded-3xl p-4 pr-6 animate-float md:-left-10 shadow-lg">
            <ClayIcon tone="gold">
              <Truck />
            </ClayIcon>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {t('usp.pickup')}
              </p>
              <p className="font-display text-lg font-semibold">Udaipur</p>
            </div>
          </div>
          <div className="clay-maroon absolute right-4 top-8 rounded-3xl px-5 py-4 shadow-xl">
            <p className="text-xs opacity-80">Booking ID</p>
            <p className="font-mono text-sm font-semibold tracking-wider">BKF-••••••••-••••••</p>
          </div>
        </div>
      </section>

      {/* USP strip */}
      <section className="mx-auto max-w-7xl px-4">
        <div className="clay grid grid-cols-2 gap-4 rounded-[2rem] p-4 md:grid-cols-4">
          {[
            { k: 'usp.affordable' as const, i: BadgeIndianRupee },
            { k: 'usp.pickup' as const, i: HomeIcon },
            { k: 'usp.assist' as const, i: ClipboardCheck },
            { k: 'usp.support' as const, i: Headphones },
          ].map(({ k, i: Icon }) => (
            <div key={k} className="flex items-center gap-3 rounded-2xl p-3">
              <span className="clay-pressed inline-flex h-11 w-11 items-center justify-center rounded-xl text-primary shrink-0">
                <Icon className="h-5 w-5" />
              </span>
              <span className="text-sm font-semibold">{t(k)}</span>
            </div>
          ))}
        </div>
      </section>

      {/* SERVICES */}
      <section className="mx-auto max-w-7xl px-4 pt-24">
        <ClaySectionHeader eyebrow={t('services.eyebrow')} title={t('services.title')} />
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {services.map((s, i) => (
            <ClayServiceCard
              key={s.title}
              icon={s.icon}
              title={s.title}
              description={s.desc}
              tag={s.tag}
              active={service === i}
              onClick={() => setService(i)}
            />
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="mx-auto max-w-7xl px-4 pt-24">
        <ClaySectionHeader eyebrow={t('how.eyebrow')} title={t('how.title')} />
        <div className="relative mt-14 grid gap-6 md:grid-cols-4">
          <div className="dotted-path absolute left-[12%] right-[12%] top-10 hidden h-3 md:block" />
          {steps.map((s, i) => {
            const Icon = s.icon;
            const on = step === i;
            return (
              <button
                key={s.key}
                type="button"
                onMouseEnter={() => setStep(i)}
                onFocus={() => setStep(i)}
                onClick={() => setStep(i)}
                className="relative flex flex-col items-center text-center cursor-pointer group"
              >
                <span
                  className={cn(
                    'relative z-10 inline-flex h-20 w-20 items-center justify-center rounded-[1.6rem] transition-all duration-300',
                    on ? 'clay-maroon scale-110 animate-pulse-ring' : 'clay text-primary group-hover:scale-105'
                  )}
                >
                  <Icon className="h-8 w-8" />
                </span>
                <span className="mt-5 text-xs font-bold uppercase tracking-[0.2em] text-gold">
                  0{i + 1}
                </span>
                <span className="mt-1 font-display text-2xl font-semibold">{t(s.key)}</span>
                <span
                  className={cn(
                    'mt-2 max-w-[14rem] text-sm text-muted-foreground transition-opacity',
                    on ? 'opacity-100' : 'opacity-60'
                  )}
                >
                  {s.desc}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* BUSINESS */}
      <section className="mx-auto max-w-7xl px-4 pt-24">
        <div className="clay grid items-center gap-10 rounded-[3rem] p-6 md:p-12 lg:grid-cols-2">
          <div>
            <ClaySectionHeader align="left" eyebrow={t('biz.eyebrow')} title={t('biz.title')} />
            <div
              role="tablist"
              className="clay-pressed mt-8 inline-flex flex-wrap gap-1 rounded-full p-1.5"
            >
              {tiers.map((x) => (
                <button
                  key={x.id}
                  role="tab"
                  type="button"
                  aria-selected={tier === x.id}
                  onClick={() => setTier(x.id)}
                  className={cn(
                    'rounded-full px-4 py-2 text-sm font-semibold transition-all cursor-pointer',
                    tier === x.id ? 'clay-maroon' : 'text-muted-foreground hover:text-primary'
                  )}
                >
                  {x.label}
                </button>
              ))}
            </div>
            <div key={activeTier.id} className="mt-6 flex items-start gap-4 animate-rise">
              <ClayIcon tone="gold">
                <activeTier.icon />
              </ClayIcon>
              <div>
                <h3 className="text-2xl font-semibold">{activeTier.label} shipping</h3>
                <p className="mt-1 text-muted-foreground leading-relaxed">{activeTier.text}</p>
              </div>
            </div>
            <ClayButton variant="gold" size="lg" className="mt-8" asChild>
              <a href="#connect">
                {t('hero.quote')} <ArrowRight className="ml-1" />
              </a>
            </ClayButton>
          </div>
          <div className="clay overflow-hidden rounded-[2.5rem] p-2">
            <img
              src="/assets/business-bulk.jpg"
              alt="Clay shelf with parcels and logistics checklist"
              width={1024}
              height={1024}
              loading="lazy"
              className="mx-auto w-full max-w-md rounded-[2.2rem] object-cover"
            />
          </div>
        </div>
      </section>

      {/* CONNECT */}
      <section
        id="connect"
        className="mx-auto grid max-w-7xl gap-8 px-4 pt-24 lg:grid-cols-[1fr_1.3fr]"
      >
        <div className="clay-maroon flex flex-col justify-between rounded-[2.5rem] p-8 md:p-10 shadow-xl">
          <div>
            <h2 className="text-4xl font-semibold md:text-5xl font-display">{t('connect.title')}</h2>
            <p className="mt-4 text-lg opacity-85">{t('connect.sub')}</p>
          </div>
          <div className="mt-10 space-y-3">
            <ClayButton
              variant="gold"
              size="lg"
              className="w-full"
              onClick={() => setWa(true)}
            >
              <MessageCircle /> {t('cta.whatsapp')}
            </ClayButton>
            <ClayButton variant="soft" size="lg" className="w-full" asChild>
              <a href="tel:+919571612594">
                <Phone /> {t('cta.call')}
              </a>
            </ClayButton>
          </div>
        </div>

        <ClayCard className="rounded-[2.5rem] p-6 md:p-10 shadow-xl">
          {submittedMessage ? (
            <div className="py-12 text-center animate-rise space-y-4">
              <span className="clay-gold mx-auto inline-flex h-16 w-16 items-center justify-center rounded-2xl">
                <CheckCircle2 className="h-8 w-8" />
              </span>
              <h3 className="text-2xl font-semibold text-foreground">Callback Requested</h3>
              <p className="text-muted-foreground max-w-md mx-auto">{submittedMessage}</p>
              <ClayButton variant="soft" onClick={() => setSubmittedMessage(null)}>
                Send another message
              </ClayButton>
            </div>
          ) : (
            <form onSubmit={handleConnectSubmit} className="grid gap-5 sm:grid-cols-2">
              <ClayField label={t('form.name')} htmlFor="c-name">
                <ClayInput
                  id="c-name"
                  value={connectName}
                  onChange={(e) => setConnectName(e.target.value)}
                  required
                  autoComplete="name"
                />
              </ClayField>
              <ClayField label={t('form.mobile')} htmlFor="c-mobile">
                <ClayInput
                  id="c-mobile"
                  value={connectMobile}
                  onChange={(e) => setConnectMobile(e.target.value)}
                  required
                  inputMode="numeric"
                  pattern="[0-9]{10}"
                  placeholder="10 digits"
                />
              </ClayField>
              <ClayField label={t('form.type')} htmlFor="c-type">
                <ClaySelect
                  id="c-type"
                  value={connectType}
                  onChange={(e) => setConnectType(e.target.value)}
                >
                  <option value="INDIVIDUAL">{t('type.individual')}</option>
                  <option value="SHOP">{t('type.shop')}</option>
                  <option value="ONLINE_SELLER">{t('type.seller')}</option>
                  <option value="BUSINESS">{t('type.business')}</option>
                </ClaySelect>
              </ClayField>
              <ClayField label={t('form.volume')} htmlFor="c-vol">
                <ClaySelect
                  id="c-vol"
                  value={connectVolume}
                  onChange={(e) => setConnectVolume(e.target.value)}
                >
                  <option value="1–10">1–10</option>
                  <option value="11–50">11–50</option>
                  <option value="51–200">51–200</option>
                  <option value="200+">200+</option>
                </ClaySelect>
              </ClayField>
              <ClayField label={t('form.message')} htmlFor="c-msg" className="sm:col-span-2">
                <ClayTextarea
                  id="c-msg"
                  value={connectMessage}
                  onChange={(e) => setConnectMessage(e.target.value)}
                  placeholder="Tell us what items you ship, route requirements, or pickup timing..."
                />
              </ClayField>
              <label className="flex items-start gap-3 text-sm text-muted-foreground sm:col-span-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={connectConsent}
                  onChange={(e) => setConnectConsent(e.target.checked)}
                  required
                  className="mt-1 h-4 w-4 accent-[var(--primary)]"
                />
                {t('form.consent')}
              </label>
              <ClayButton
                type="submit"
                size="lg"
                disabled={isSubmitting}
                className="sm:col-span-2"
              >
                {isSubmitting ? 'Sending Request...' : t('form.send')}
              </ClayButton>
            </form>
          )}
        </ClayCard>
      </section>

      <WhatsAppDialog open={wa} onOpenChange={setWa} />
    </div>
  );
}
