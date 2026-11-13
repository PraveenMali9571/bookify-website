'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, MessageCircle, Package, X } from 'lucide-react';
import { ClayButton } from '@/components/clay/clay';
import { useLang, type DictKey } from '@/lib/i18n';
import { WhatsAppDialog } from '@/components/site/whatsapp-dialog';
import { cn } from '@/lib/utils';

const links: { href: string; key: DictKey }[] = [
  { href: '/', key: 'nav.home' },
  { href: '/booking', key: 'nav.book' },
  { href: '/design-system', key: 'nav.design' },
  { href: '/workflow', key: 'nav.workflow' },
  { href: '/admin', key: 'nav.admin' },
];

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label="Bookify home">
      <span className="clay-maroon inline-flex h-10 w-10 items-center justify-center rounded-2xl shadow-sm">
        <Package className="h-5 w-5" />
      </span>
      <span className="font-display text-2xl font-bold tracking-tight text-primary">
        Book<span className="text-gradient-gold">ify</span>
      </span>
    </Link>
  );
}

export function LangToggle() {
  const { lang, setLang } = useLang();
  return (
    <div
      role="group"
      aria-label="Language"
      className="clay-pressed flex rounded-full p-1 text-xs font-bold"
    >
      {(['en', 'hi'] as const).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLang(l)}
          aria-pressed={lang === l}
          className={cn(
            'rounded-full px-3 py-1.5 transition-all cursor-pointer',
            lang === l ? 'clay-maroon' : 'text-muted-foreground hover:text-primary'
          )}
        >
          {l === 'en' ? 'EN' : 'हिं'}
        </button>
      ))}
    </div>
  );
}

export function SiteHeader() {
  const { t } = useLang();
  const pathname = usePathname();
  const [waOpen, setWaOpen] = useState(false);
  const [menu, setMenu] = useState(false);

  return (
    <header className="sticky top-0 z-40 px-4 pt-4">
      <div className="clay mx-auto flex max-w-7xl items-center justify-between gap-4 rounded-full px-4 py-2.5 md:px-6 shadow-md">
        <Logo />
        <nav className="hidden items-center gap-1 lg:flex">
          {links.map((l) => {
            const isActive = pathname === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                className={cn(
                  'rounded-full px-4 py-2 text-sm font-semibold transition-colors',
                  isActive
                    ? 'bg-secondary text-primary font-bold shadow-sm'
                    : 'text-muted-foreground hover:text-primary'
                )}
              >
                {t(l.key)}
              </Link>
            );
          })}
        </nav>
        <div className="flex items-center gap-2">
          <LangToggle />
          <ClayButton
            variant="whatsapp"
            size="sm"
            onClick={() => setWaOpen(true)}
            className="hidden sm:inline-flex"
          >
            <MessageCircle /> {t('cta.whatsapp')}
          </ClayButton>
          <button
            type="button"
            className="clay-sm inline-flex h-10 w-10 items-center justify-center rounded-full text-primary lg:hidden cursor-pointer"
            onClick={() => setMenu((m) => !m)}
            aria-label="Toggle menu"
            aria-expanded={menu}
          >
            {menu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {menu && (
        <nav className="clay mx-auto mt-3 flex max-w-7xl flex-col gap-1 p-3 lg:hidden animate-rise shadow-xl">
          {links.map((l) => {
            const isActive = pathname === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setMenu(false)}
                className={cn(
                  'rounded-2xl px-4 py-3 font-semibold transition-colors',
                  isActive
                    ? 'bg-secondary text-primary font-bold'
                    : 'text-foreground hover:text-primary'
                )}
              >
                {t(l.key)}
              </Link>
            );
          })}
          <div className="pt-2 sm:hidden">
            <ClayButton
              variant="whatsapp"
              size="md"
              onClick={() => {
                setMenu(false);
                setWaOpen(true);
              }}
              className="w-full"
            >
              <MessageCircle /> {t('cta.whatsapp')}
            </ClayButton>
          </div>
        </nav>
      )}

      <WhatsAppDialog open={waOpen} onOpenChange={setWaOpen} />
    </header>
  );
}
