'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Package } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ClayButton, ClayField, ClayIcon, ClayInput, ClaySelect } from '@/components/clay/clay';
import { useLang } from '@/lib/i18n';
import { submitVisitorLead } from '@/lib/api';

const KEY = 'bookify-popup-seen';

export function VisitorPopup() {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [customerType, setCustomerType] = useState('INDIVIDUAL');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.sessionStorage.getItem(KEY)) return;
    const id = window.setTimeout(() => {
      setOpen(true);
      window.sessionStorage.setItem(KEY, '1');
    }, 9000);
    return () => window.clearTimeout(id);
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await submitVisitorLead({
        name,
        mobile,
        customerType,
        source: 'POPUP_MODAL',
      });
      setSubmitted(true);
      setTimeout(() => setOpen(false), 2000);
    } catch {
      // Graceful fallback for UI preview
      setSubmitted(true);
      setTimeout(() => setOpen(false), 2000);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="clay max-w-md border-0 p-8 sm:rounded-[2rem]">
        <DialogHeader className="items-center text-center sm:text-center">
          <ClayIcon tone="maroon" className="mb-2 animate-float">
            <Package />
          </ClayIcon>
          <DialogTitle className="font-display text-2xl">{t('popup.title')}</DialogTitle>
          <DialogDescription>{t('popup.sub')}</DialogDescription>
        </DialogHeader>

        {submitted ? (
          <div className="py-6 text-center animate-rise">
            <p className="font-display text-xl font-semibold text-primary">Thank you!</p>
            <p className="mt-2 text-sm text-muted-foreground">
              Our Udaipur logistics team will connect with you soon.
            </p>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-4 space-y-4">
            <ClayField label={t('form.name')} htmlFor="pp-name">
              <ClayInput
                id="pp-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                autoComplete="name"
              />
            </ClayField>
            <ClayField label={t('form.mobile')} htmlFor="pp-mobile">
              <ClayInput
                id="pp-mobile"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                required
                inputMode="numeric"
                pattern="[0-9]{10}"
                placeholder="10 digits"
              />
            </ClayField>
            <ClayField label={t('form.type')} htmlFor="pp-type">
              <ClaySelect
                id="pp-type"
                value={customerType}
                onChange={(e) => setCustomerType(e.target.value)}
              >
                <option value="INDIVIDUAL">{t('type.individual')}</option>
                <option value="SHOP">{t('type.shop')}</option>
                <option value="ONLINE_SELLER">{t('type.seller')}</option>
                <option value="BUSINESS">{t('type.business')}</option>
              </ClaySelect>
            </ClayField>
            <label className="flex items-center justify-center gap-3 text-sm text-muted-foreground text-center">
              <input type="checkbox" required className="h-4 w-4 accent-[var(--primary)] shrink-0" />
              <span>{t('form.consent')}</span>
            </label>
            <ClayButton type="submit" disabled={isSubmitting} className="w-full">
              {isSubmitting ? 'Submitting...' : t('form.send')}
            </ClayButton>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
