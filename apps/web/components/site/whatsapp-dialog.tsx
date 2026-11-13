'use client';

import React from 'react';
import { MessageCircle, Phone } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { CONTACT_NUMBERS, whatsappLink } from '@/lib/shipping';
import { useLang } from '@/lib/i18n';
import { ClayIcon } from '@/components/clay/clay';

export function WhatsAppDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const { t } = useLang();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="clay max-w-md border-0 p-8 sm:rounded-[2rem]">
        <DialogHeader className="items-center text-center sm:text-center">
          <ClayIcon tone="gold" className="mb-2">
            <MessageCircle />
          </ClayIcon>
          <DialogTitle className="font-display text-2xl">{t('wa.title')}</DialogTitle>
          <DialogDescription>{t('wa.sub')}</DialogDescription>
        </DialogHeader>
        <div className="mt-4 space-y-3">
          {CONTACT_NUMBERS.map((n, i) => (
            <div
              key={n}
              className="clay-sm flex items-center justify-between gap-3 rounded-2xl p-3 pl-5"
            >
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Line {i + 1}
                </p>
                <p className="font-display text-lg font-semibold">
                  +91 {n.slice(0, 5)} {n.slice(5)}
                </p>
              </div>
              <div className="flex gap-2">
                <a
                  href={`tel:+91${n}`}
                  aria-label={`Call +91 ${n}`}
                  className="clay-sm inline-flex h-11 w-11 items-center justify-center rounded-full text-primary hover:scale-105 transition-transform"
                >
                  <Phone className="h-4 w-4" />
                </a>
                <a
                  href={whatsappLink(n)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-success px-4 text-sm font-semibold text-success-foreground shadow-[var(--shadow-clay-sm)] hover:brightness-110 transition-all"
                >
                  <MessageCircle className="h-4 w-4" /> Chat
                </a>
              </div>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
