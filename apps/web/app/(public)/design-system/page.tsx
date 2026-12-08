'use client';

import React, { useState } from 'react';
import { Check, Copy, Package, Truck, Users, Wallet, X } from 'lucide-react';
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
  ClayStatCard,
  ClayTable,
  ClayTd,
  ClayTextarea,
  ClayTh,
} from '@/components/clay/clay';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const palette = [
  {
    name: 'Deep Maroon',
    hex: '#800020',
    token: '--primary',
    use: 'Primary brand, buttons',
    cls: 'bg-primary text-primary-foreground',
  },
  {
    name: 'Warm Cream',
    hex: '#FFF5E6',
    token: '--background',
    use: 'Main background',
    cls: 'bg-background text-foreground ring-1 ring-border',
  },
  {
    name: 'Gold',
    hex: '#D6A84B',
    token: '--gold',
    use: 'Accents, highlights',
    cls: 'bg-gold text-gold-foreground',
  },
  {
    name: 'Dark Brown',
    hex: '#351B1B',
    token: '--foreground',
    use: 'Text',
    cls: 'bg-foreground text-background',
  },
  {
    name: 'White',
    hex: '#FFFFFF',
    token: '--surface',
    use: 'Contrast surfaces',
    cls: 'bg-surface text-foreground ring-1 ring-border',
  },
];

const support = [
  { name: 'Maroon Glow', cls: 'bg-primary-glow' },
  { name: 'Maroon Deep', cls: 'bg-primary-deep' },
  { name: 'Gold Soft', cls: 'bg-gold-soft' },
  { name: 'Sand', cls: 'bg-secondary' },
  { name: 'Success', cls: 'bg-success' },
  { name: 'Warning', cls: 'bg-warning' },
  { name: 'Info', cls: 'bg-info' },
  { name: 'Danger', cls: 'bg-destructive' },
];

function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-28 pt-16">
      <h2 className="mb-6 flex items-center gap-3 text-3xl font-semibold font-display">
        <span className="h-8 w-1.5 rounded-full bg-gradient-gold" /> {title}
      </h2>
      {children}
    </section>
  );
}

export default function DesignSystemPage() {
  const [copied, setCopied] = useState<string | null>(null);
  const [modal, setModal] = useState(false);
  const [svc, setSvc] = useState(0);

  const copy = async (hex: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(hex).catch(() => {});
    }
    setCopied(hex);
    setTimeout(() => setCopied(null), 1500);
  };

  const nav = [
    'colours',
    'type',
    'surfaces',
    'buttons',
    'forms',
    'badges',
    'cards',
    'table',
    'modal',
    'rules',
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 pt-12 pb-24">
      <ClaySectionHeader
        eyebrow="Bookify UI Kit"
        title={
          <>
            Maroon · Cream · <span className="text-gradient-gold">Gold</span> Clay
          </>
        }
        description="The colour theme, typography and tactile components behind the Bookify website. Click any swatch to copy its hex."
      />

      <nav className="clay sticky top-24 z-30 mx-auto mt-10 flex max-w-fit flex-wrap justify-center gap-1 rounded-full p-1.5 shadow-md">
        {nav.map((n) => (
          <a
            key={n}
            href={`#${n}`}
            className="rounded-full px-3.5 py-1.5 text-xs font-bold capitalize text-muted-foreground hover:bg-secondary hover:text-primary transition-colors"
          >
            {n}
          </a>
        ))}
      </nav>

      <Section id="colours" title="Colour palette">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {palette.map((c) => (
            <button
              key={c.hex}
              type="button"
              onClick={() => copy(c.hex)}
              className="clay group overflow-hidden rounded-3xl p-2 text-center transition-transform hover:-translate-y-1 cursor-pointer"
            >
              <div
                className={`flex h-36 items-end justify-between rounded-[1.25rem] p-4 ${c.cls}`}
              >
                <span className="font-mono text-sm font-bold">{c.hex}</span>
                {copied === c.hex ? (
                  <span className="text-xs font-bold bg-background/80 text-foreground px-2 py-0.5 rounded-full">
                    Copied!
                  </span>
                ) : (
                  <Copy className="h-4 w-4 opacity-0 transition-opacity group-hover:opacity-100" />
                )}
              </div>
              <div className="p-3 text-center">
                <p className="font-display text-lg font-semibold text-center">{c.name}</p>
                <p className="text-xs text-muted-foreground text-center">{c.use}</p>
                <p className="mt-1 font-mono text-[11px] text-primary">{c.token}</p>
              </div>
            </button>
          ))}
        </div>
        <div className="mt-6 grid grid-cols-4 gap-3 md:grid-cols-8">
          {support.map((s) => (
            <div key={s.name} className="clay-sm rounded-2xl p-2">
              <div className={`h-14 rounded-xl ${s.cls}`} />
              <p className="mt-2 text-center text-[11px] font-semibold text-foreground">{s.name}</p>
            </div>
          ))}
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <div className="bg-gradient-maroon flex h-24 items-end rounded-3xl p-4 text-sm font-semibold text-primary-foreground shadow-md">
            Maroon gradient
          </div>
          <div className="bg-gradient-gold flex h-24 items-end rounded-3xl p-4 text-sm font-semibold text-gold-foreground shadow-md">
            Gold gradient
          </div>
          <div className="clay flex h-24 items-end rounded-3xl p-4 text-sm font-semibold shadow-md">
            Cream clay surface
          </div>
        </div>
      </Section>

      <Section id="type" title="Typography">
        <ClayCard className="grid gap-8 rounded-[2rem] md:grid-cols-2">
          <div className="space-y-4">
            <p className="text-xs font-bold uppercase tracking-widest text-gold">
              Display — Fraunces
            </p>
            <p className="font-display text-6xl font-semibold leading-none">Aa</p>
            <p className="font-display text-5xl font-semibold">Your Parcel</p>
            <p className="font-display text-3xl italic text-primary">Shipping Partner</p>
            <p className="font-display text-xl">Heading 4 · Section titles</p>
          </div>
          <div className="space-y-4">
            <p className="text-xs font-bold uppercase tracking-widest text-gold">
              Body — Plus Jakarta Sans · Hindi — Mukta
            </p>
            <p className="text-lg font-semibold">Book • Pickup • Ship • Deliver</p>
            <p className="text-base text-muted-foreground leading-relaxed">
              Reliable parcel and courier solutions for individuals, shops and growing businesses.
            </p>
            <p className="text-lg font-semibold">पार्सल बुक करें · हमसे जुड़ें · घर से पिकअप</p>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
              Eyebrow label
            </p>
          </div>
        </ClayCard>
      </Section>

      <Section id="surfaces" title="Clay surfaces & radius">
        <div className="grid gap-6 md:grid-cols-5">
          {[
            { c: 'clay', l: 'Raised' },
            { c: 'clay-sm rounded-3xl', l: 'Raised small' },
            { c: 'clay-pressed rounded-3xl', l: 'Pressed / input' },
            { c: 'clay-maroon rounded-3xl', l: 'Maroon clay' },
            { c: 'clay-gold rounded-3xl', l: 'Gold clay' },
          ].map((s) => (
            <div
              key={s.l}
              className={`flex h-32 items-end p-5 text-sm font-semibold rounded-3xl ${s.c}`}
            >
              {s.l}
            </div>
          ))}
        </div>
      </Section>

      <Section id="buttons" title="ClayButton">
        <ClayCard className="space-y-6 rounded-[2rem]">
          <div className="flex flex-wrap items-center gap-4">
            <ClayButton>Primary</ClayButton>
            <ClayButton variant="gold">Gold</ClayButton>
            <ClayButton variant="soft">Soft</ClayButton>
            <ClayButton variant="outline">Outline</ClayButton>
            <ClayButton variant="ghost">Ghost</ClayButton>
            <ClayButton variant="whatsapp">WhatsApp</ClayButton>
            <ClayButton disabled>Disabled</ClayButton>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <ClayButton size="sm">Small</ClayButton>
            <ClayButton size="md">Medium</ClayButton>
            <ClayButton size="lg">Large</ClayButton>
            <ClayButton size="icon" aria-label="Parcel">
              <Package />
            </ClayButton>
            <ClayButton size="icon" variant="gold" aria-label="Truck">
              <Truck />
            </ClayButton>
          </div>
        </ClayCard>
      </Section>

      <Section id="forms" title="ClayInput · ClaySelect · Textarea">
        <ClayCard className="grid gap-5 rounded-[2rem] md:grid-cols-3">
          <ClayField label="Default" htmlFor="ds-1" hint="Helper text sits here">
            <ClayInput id="ds-1" placeholder="Customer name" />
          </ClayField>
          <ClayField label="Error" htmlFor="ds-2" error="Enter a 10-digit mobile number">
            <ClayInput id="ds-2" defaultValue="95716" aria-invalid />
          </ClayField>
          <ClayField label="Select" htmlFor="ds-3">
            <ClaySelect id="ds-3">
              <option>Individual</option>
              <option>Shop</option>
              <option>Business</option>
            </ClaySelect>
          </ClayField>
          <ClayField label="Textarea" htmlFor="ds-4" className="md:col-span-3">
            <ClayTextarea id="ds-4" placeholder="Tell us about your shipping needs" />
          </ClayField>
        </ClayCard>
      </Section>

      <Section id="badges" title="ClayBadge & icons">
        <ClayCard className="flex flex-wrap items-center gap-3 rounded-[2rem]">
          <ClayBadge tone="maroon">Maroon</ClayBadge>
          <ClayBadge tone="gold">Gold</ClayBadge>
          <ClayBadge tone="cream">Cream</ClayBadge>
          <ClayBadge tone="warning">Pending review</ClayBadge>
          <ClayBadge tone="info">Processing</ClayBadge>
          <ClayBadge tone="success">Delivered</ClayBadge>
          <ClayBadge tone="danger">Rejected</ClayBadge>
          <span className="mx-2 h-8 w-px bg-border" />
          <ClayIcon>
            <Package />
          </ClayIcon>
          <ClayIcon tone="gold">
            <Truck />
          </ClayIcon>
          <ClayIcon tone="cream">
            <Users />
          </ClayIcon>
        </ClayCard>
      </Section>

      <Section id="cards" title="ClayStatCard · ClayServiceCard">
        <div className="grid gap-5 md:grid-cols-3">
          <ClayStatCard label="New bookings" value="24" trend="Sample value" icon={<Package />} />
          <ClayStatCard
            label="Open leads"
            value="12"
            trend="Sample value"
            icon={<Users />}
            tone="maroon"
          />
          <ClayStatCard
            label="Business quotes"
            value="5"
            trend="Sample value"
            icon={<Wallet />}
            tone="gold"
          />
        </div>
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {['Parcel Booking', 'Doorstep Pickup', 'Business Shipping'].map((s, i) => (
            <ClayServiceCard
              key={s}
              icon={i === 0 ? <Package /> : i === 1 ? <Truck /> : <Users />}
              title={s}
              description="Click to see the selected state with a gold ring."
              tag="Service"
              active={svc === i}
              onClick={() => setSvc(i)}
            />
          ))}
        </div>
      </Section>

      <Section id="table" title="ClayTable">
        <ClayTable>
          <thead>
            <tr>
              <ClayTh>Booking ID</ClayTh>
              <ClayTh>Customer</ClayTh>
              <ClayTh>Route</ClayTh>
              <ClayTh>Status</ClayTh>
            </tr>
          </thead>
          <tbody>
            <tr>
              <ClayTd className="font-mono font-semibold text-primary">
                BKF-20261113-A1B2C3
              </ClayTd>
              <ClayTd>Sample Customer</ClayTd>
              <ClayTd>313001 → 110001</ClayTd>
              <ClayTd>
                <ClayBadge tone="warning">Pending review</ClayBadge>
              </ClayTd>
            </tr>
            <tr>
              <ClayTd className="font-mono font-semibold text-primary">
                BKF-20261113-D4E5F6
              </ClayTd>
              <ClayTd>Sample Shop</ClayTd>
              <ClayTd>313001 → 400001</ClayTd>
              <ClayTd>
                <ClayBadge tone="info">Processing</ClayBadge>
              </ClayTd>
            </tr>
          </tbody>
        </ClayTable>
      </Section>

      <Section id="modal" title="ClayModal">
        <ClayButton onClick={() => setModal(true)}>Open modal</ClayButton>
        <Dialog open={modal} onOpenChange={setModal}>
          <DialogContent className="clay max-w-md border-0 p-8 sm:rounded-[2rem]">
            <DialogHeader>
              <DialogTitle className="font-display text-2xl">Clay modal</DialogTitle>
              <DialogDescription>
                Used for WhatsApp number selection, visitor popup and confirmations.
              </DialogDescription>
            </DialogHeader>
            <div className="mt-6 flex justify-end gap-2">
              <ClayButton variant="ghost" onClick={() => setModal(false)}>
                Cancel
              </ClayButton>
              <ClayButton onClick={() => setModal(false)}>Confirm</ClayButton>
            </div>
          </DialogContent>
        </Dialog>
      </Section>

      <Section id="rules" title="Do & don't">
        <div className="grid gap-6 md:grid-cols-2">
          <ClayCard className="rounded-[2rem]">
            <p className="mb-4 flex items-center gap-2 font-display text-xl font-semibold text-success">
              <Check className="h-5 w-5" /> Do
            </p>
            <ul className="space-y-2 text-sm text-muted-foreground">
              {[
                'Soft raised cards with rounded corners',
                'Maroon for primary actions, gold for highlights',
                'Pressed inputs with a clear gold focus ring',
                'Tactile icon containers',
                'Plain, readable tables',
              ].map((x) => (
                <li key={x}>• {x}</li>
              ))}
            </ul>
          </ClayCard>
          <ClayCard className="rounded-[2rem]">
            <p className="mb-4 flex items-center gap-2 font-display text-xl font-semibold text-destructive">
              <X className="h-5 w-5" /> Don&apos;t
            </p>
            <ul className="space-y-2 text-sm text-muted-foreground">
              {[
                'Stack heavy shadows or many decorative layers',
                'Use low-contrast text on cream',
                'Animate the booking form heavily',
                'Put clay effects inside table cells',
                'Claim cheapest, fastest or guaranteed delivery',
              ].map((x) => (
                <li key={x}>• {x}</li>
              ))}
            </ul>
          </ClayCard>
        </div>
      </Section>
    </div>
  );
}
