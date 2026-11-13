'use client';

import React, { useState } from 'react';
import {
  ArrowDown,
  CheckCircle2,
  ClipboardCheck,
  Database,
  FileSpreadsheet,
  Globe,
  Lock,
  MessageCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Truck,
  User,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { ClayBadge, ClayCard, ClaySectionHeader } from '@/components/clay/clay';
import { cn } from '@/lib/utils';

type Node = {
  title: string;
  detail: string;
  icon: typeof User;
  tone?: 'maroon' | 'gold' | 'cream';
};

type Flow = {
  id: string;
  label: string;
  summary: string;
  nodes: Node[];
  branch?: { yes: Node; no: Node };
};

const flows: Flow[] = [
  {
    id: 'journey',
    label: 'Customer journey',
    summary: 'How a visitor becomes a customer on the Bookify website.',
    nodes: [
      {
        title: 'Lands on website',
        detail: 'Arrives from Google, WhatsApp or a referral. Chooses English or हिन्दी.',
        icon: Globe,
      },
      {
        title: 'Explores services',
        detail: 'Parcel, courier, doorstep pickup and business shipping cards.',
        icon: Search,
      },
      {
        title: 'Chooses a channel',
        detail: 'Book a Parcel form, WhatsApp number popup, click-to-call or Connect With Us.',
        icon: MessageCircle,
        tone: 'gold',
      },
      {
        title: 'Submits request',
        detail: 'Booking or enquiry details with contact consent.',
        icon: ClipboardCheck,
      },
      {
        title: 'Team follows up',
        detail: 'Bookify staff confirm pickup, carrier and price.',
        icon: CheckCircle2,
        tone: 'maroon',
      },
    ],
  },
  {
    id: 'booking',
    label: 'Booking lifecycle',
    summary: 'From form submission to admin decision and doorstep pickup.',
    nodes: [
      {
        title: 'Customer submits booking',
        detail: 'Customer, pickup, receiver and parcel details plus terms acceptance.',
        icon: User,
      },
      {
        title: 'Server validates',
        detail: 'Every field checked again on the server — never trust the browser alone.',
        icon: ShieldCheck,
      },
      {
        title: 'Booking ID generated',
        detail: 'Unique ID in the format BKF-YYYYMMDD-XXXXXX, created on the server.',
        icon: Sparkles,
        tone: 'gold',
      },
      {
        title: 'Saved to database',
        detail: 'Stored as the source of truth with status PENDING_REVIEW.',
        icon: Database,
      },
      {
        title: 'Confirmation shown',
        detail: 'Customer sees the booking ID and next steps.',
        icon: CheckCircle2,
      },
      {
        title: 'Admin reviews',
        detail: 'Operations staff check serviceability, weight and price in Udaipur.',
        icon: ClipboardCheck,
        tone: 'maroon',
      },
    ],
    branch: {
      yes: {
        title: 'Approve → Processing',
        detail: 'Carrier booking and tracking number are added as separate later steps.',
        icon: Truck,
      },
      no: {
        title: 'Reject → Rejected',
        detail: 'Reason recorded; customer is informed.',
        icon: XCircle,
      },
    },
  },
  {
    id: 'leads',
    label: 'Leads & popup',
    summary: 'Capturing enquiries without being pushy.',
    nodes: [
      {
        title: 'Visitor browses',
        detail: 'Anonymous analytics are recorded separately from any personal data.',
        icon: Globe,
      },
      {
        title: 'Welcome popup (once per session)',
        detail: '"Welcome to Bookify — Need help with shipping?"',
        icon: Sparkles,
        tone: 'gold',
      },
      {
        title: 'Visitor chooses to share',
        detail: 'Name, mobile, customer type, requirement and consent — only when submitted.',
        icon: UserPlus,
      },
      {
        title: 'Lead saved',
        detail: 'Appears in Lead Management for authorised staff.',
        icon: Database,
      },
      {
        title: 'Callback / quote',
        detail: 'Business enquiries get a "Request a Business Quote" follow-up.',
        icon: MessageCircle,
        tone: 'maroon',
      },
    ],
  },
  {
    id: 'sheets',
    label: 'Google Sheets sync',
    summary: 'Reporting copy that can never lose a booking.',
    nodes: [
      {
        title: 'Record saved in database',
        detail: 'Database remains the single source of truth.',
        icon: Database,
      },
      {
        title: 'Sync job created',
        detail: 'Queued in the background so the customer never waits.',
        icon: RefreshCw,
      },
      {
        title: 'Row written to sheet',
        detail:
          'Tabs: Bookings, Customers, Leads, Business Enquiries, Pickups, Payments, Daily Reports.',
        icon: FileSpreadsheet,
        tone: 'gold',
      },
      {
        title: 'Status recorded',
        detail: 'Failures retried; booking ID prevents duplicate rows.',
        icon: CheckCircle2,
        tone: 'maroon',
      },
    ],
  },
  {
    id: 'admin',
    label: 'Admin pricing access',
    summary: 'Rates and calculators stay private.',
    nodes: [
      {
        title: 'Staff logs in',
        detail: 'Separate account per staff member; no shared passwords.',
        icon: Lock,
      },
      {
        title: 'Role & permission check',
        detail: 'pricing.view, pricing.calculate, pricing.update… checked on every request.',
        icon: ShieldCheck,
        tone: 'gold',
      },
      {
        title: 'Rate chart & calculators',
        detail: 'Retail rate chart, volumetric and price calculators — never shown to the public.',
        icon: ClipboardCheck,
      },
      {
        title: 'Changes audited',
        detail: 'Every rate change is logged and versioned for past bookings.',
        icon: Database,
        tone: 'maroon',
      },
    ],
  },
];

const publicPages = [
  'Home',
  'About Us',
  'Services',
  'Book a Parcel',
  'Business Shipping',
  'Connect With Us',
  'Blogs',
  'Blog Details',
  'Documents & Registrations',
  'Contact Us',
  'Privacy Policy',
  'Terms & Conditions',
];

const privatePages = [
  'Admin Dashboard',
  'Booking Management',
  'Retail Rate Chart',
  'Retail Price Calculator',
  'Volumetric Calculator',
  'Volume Discounts',
  'Customers',
  'Leads',
  'Google Sheets Sync',
  'Documents',
  'Blog Management',
  'Users & Roles',
  'Reports',
  'Audit Logs',
];

const phases = [
  { n: 0, t: 'Audit', d: 'Review repository, assets, logo and open business decisions.' },
  { n: 1, t: 'Foundation', d: 'Project setup, database, logging, testing base.' },
  { n: 2, t: 'Design system & public site', d: 'Clay theme, navigation, Home/About/Services/Contact, EN/HI, WhatsApp.' },
  { n: 3, t: 'Booking & leads', d: 'Booking form, IDs, status workflow, Connect form, visitor popup.' },
  { n: 4, t: 'Auth & admin', d: 'Secure login, roles, dashboard, bookings, customers, audit logs.' },
  { n: 5, t: 'Private pricing', d: 'Rates, slabs, volumetric & price calculators, rate history.' },
  { n: 6, t: 'Sheets & notifications', d: 'Background sync, retries, duplicate prevention.' },
  { n: 7, t: 'Documents & blogs', d: 'Registration documents, bilingual blog editor, SEO.' },
  { n: 8, t: 'Carrier integrations', d: 'Only verified, approved partner workflows.' },
  { n: 9, t: 'SEO & production', d: 'Sitemap, structured data, performance, security, launch.' },
];

function NodeCard({
  node,
  active,
  onClick,
  index,
}: {
  node: Node;
  active: boolean;
  onClick: () => void;
  index?: number;
}) {
  const Icon = node.icon;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'flex w-full items-center gap-4 rounded-3xl p-4 text-left transition-all duration-300 cursor-pointer',
        active ? 'clay ring-2 ring-gold' : 'clay-sm hover:-translate-y-0.5'
      )}
    >
      <span
        className={cn(
          'inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl',
          node.tone === 'gold'
            ? 'clay-gold'
            : node.tone === 'maroon' || active
            ? 'clay-maroon'
            : 'clay-pressed text-primary'
        )}
      >
        <Icon className="h-5 w-5" />
      </span>
      <span className="min-w-0">
        {index !== undefined && (
          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold">
            Step {index + 1}
          </span>
        )}
        <span className="block font-semibold leading-snug">{node.title}</span>
      </span>
    </button>
  );
}

export default function WorkflowPage() {
  const [flowId, setFlowId] = useState('booking');
  const flow = flows.find((f) => f.id === flowId)!;
  const [sel, setSel] = useState<Node>(flow.nodes[0]!);
  const [phase, setPhase] = useState(2);

  const pickFlow = (id: string) => {
    setFlowId(id);
    setSel(flows.find((f) => f.id === id)!.nodes[0]!);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 pt-12 pb-24">
      <ClaySectionHeader
        eyebrow="Workflow structure"
        title="How Bookify works, end to end"
        description="Pick a flow, then click any step to see what happens there."
      />

      <div
        role="tablist"
        className="clay-pressed mx-auto mt-10 flex max-w-fit flex-wrap justify-center gap-1 rounded-[1.75rem] p-1.5"
      >
        {flows.map((f) => (
          <button
            key={f.id}
            role="tab"
            type="button"
            aria-selected={flowId === f.id}
            onClick={() => pickFlow(f.id)}
            className={cn(
              'rounded-full px-4 py-2 text-sm font-semibold transition-all cursor-pointer',
              flowId === f.id ? 'clay-maroon' : 'text-muted-foreground hover:text-primary'
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div key={flow.id} className="mt-10 grid gap-8 lg:grid-cols-[1fr_380px] animate-rise">
        <div>
          <p className="mb-5 text-center text-muted-foreground lg:text-left">{flow.summary}</p>
          <div className="mx-auto max-w-xl space-y-2">
            {flow.nodes.map((n, i) => (
              <div key={n.title}>
                <NodeCard
                  node={n}
                  index={i}
                  active={sel.title === n.title}
                  onClick={() => setSel(n)}
                />
                {(i < flow.nodes.length - 1 || flow.branch) && (
                  <div className="flex justify-center py-1 text-gold">
                    <ArrowDown className="h-5 w-5" />
                  </div>
                )}
              </div>
            ))}
            {flow.branch && (
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div>
                  <ClayBadge tone="success" className="mb-2">
                    Approve
                  </ClayBadge>
                  <NodeCard
                    node={flow.branch.yes}
                    active={sel.title === flow.branch.yes.title}
                    onClick={() => setSel(flow.branch!.yes)}
                  />
                </div>
                <div>
                  <ClayBadge tone="danger" className="mb-2">
                    Reject
                  </ClayBadge>
                  <NodeCard
                    node={flow.branch.no}
                    active={sel.title === flow.branch.no.title}
                    onClick={() => setSel(flow.branch!.no)}
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        <aside className="lg:sticky lg:top-28 lg:self-start">
          <div key={sel.title} className="clay-maroon rounded-[2rem] p-8 animate-rise shadow-2xl">
            <span className="clay-gold inline-flex h-14 w-14 items-center justify-center rounded-2xl">
              <sel.icon className="h-6 w-6 text-foreground" />
            </span>
            <p className="mt-6 text-xs font-bold uppercase tracking-[0.2em] text-gold">
              {flow.label}
            </p>
            <h3 className="mt-2 text-3xl font-semibold font-display">{sel.title}</h3>
            <p className="mt-4 leading-relaxed opacity-85">{sel.detail}</p>
          </div>
        </aside>
      </div>

      {/* Site map */}
      <section className="pt-24">
        <ClaySectionHeader eyebrow="Site map" title="Public pages vs. private admin" />
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <ClayCard className="rounded-[2rem] shadow-lg">
            <div className="mb-5 flex items-center gap-3">
              <span className="clay-gold inline-flex h-11 w-11 items-center justify-center rounded-xl">
                <Globe className="h-5 w-5 text-foreground" />
              </span>
              <div>
                <p className="font-display text-xl font-semibold">Public website</p>
                <p className="text-xs text-muted-foreground">
                  Indexed by search engines · EN + हिन्दी
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {publicPages.map((p) => (
                <ClayBadge key={p} tone="cream">
                  {p}
                </ClayBadge>
              ))}
            </div>
          </ClayCard>
          <ClayCard className="rounded-[2rem] shadow-lg">
            <div className="mb-5 flex items-center gap-3">
              <span className="clay-maroon inline-flex h-11 w-11 items-center justify-center rounded-xl">
                <Lock className="h-5 w-5" />
              </span>
              <div>
                <p className="font-display text-xl font-semibold">Admin & staff</p>
                <p className="text-xs text-muted-foreground">
                  Login + permission required · never indexed
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {privatePages.map((p) => (
                <ClayBadge key={p} tone="maroon">
                  {p}
                </ClayBadge>
              ))}
            </div>
          </ClayCard>
        </div>
      </section>

      {/* Roadmap */}
      <section className="pt-24">
        <ClaySectionHeader eyebrow="Build roadmap" title="Ten phases from audit to launch" />
        <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_1fr]">
          <ol className="grid grid-cols-5 gap-3">
            {phases.map((p) => (
              <li key={p.n}>
                <button
                  type="button"
                  onClick={() => setPhase(p.n)}
                  aria-pressed={phase === p.n}
                  className={cn(
                    'flex aspect-square w-full flex-col items-center justify-center rounded-2xl font-display transition-all cursor-pointer',
                    phase === p.n
                      ? 'clay-maroon scale-105 shadow-md'
                      : p.n < phase
                      ? 'clay-gold'
                      : 'clay-sm text-primary'
                  )}
                >
                  <span className="text-[10px] font-sans font-bold uppercase tracking-wider opacity-70">
                    Phase
                  </span>
                  <span className="text-2xl font-semibold">{p.n}</span>
                </button>
              </li>
            ))}
          </ol>
          <ClayCard key={phase} className="rounded-[2rem] animate-rise shadow-lg">
            <ClayBadge tone="gold">Phase {phase}</ClayBadge>
            <h3 className="mt-4 text-3xl font-semibold font-display">{phases[phase]?.t}</h3>
            <p className="mt-3 text-muted-foreground leading-relaxed">{phases[phase]?.d}</p>
            {phase === 2 && (
              <p className="mt-4 text-sm font-semibold text-primary">
                ← This UI kit covers this phase.
              </p>
            )}
          </ClayCard>
        </div>
      </section>
    </div>
  );
}
