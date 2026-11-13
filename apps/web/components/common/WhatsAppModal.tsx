'use client';

import React from 'react';
import { ClayModal } from '../ui/ClayModal';
import { ClayButton } from '../ui/ClayButton';
import { useLanguage } from '../../i18n/LanguageContext';

interface WhatsAppModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const WhatsAppModal: React.FC<WhatsAppModalProps> = ({ isOpen, onClose }) => {
  const { t } = useLanguage();

  const openWhatsAppChat = (phoneNumber: string) => {
    const message = encodeURIComponent(
      'Hello Bookify Logistics! I would like to inquire about your parcel and courier shipping services in Udaipur.'
    );
    window.open(`https://wa.me/91${phoneNumber}?text=${message}`, '_blank');
    onClose();
  };

  return (
    <ClayModal isOpen={isOpen} onClose={onClose} title={t.whatsappModal.title} maxWidth="md">
      <p className="text-sm text-bookify-brown/80 mb-6">{t.whatsappModal.subtitle}</p>

      <div className="space-y-4">
        {/* Coordinator 1 */}
        <div className="p-4 rounded-2xl bg-bookify-cream-light border border-amber-200/80 shadow-clay-card flex items-center justify-between">
          <div>
            <h4 className="font-bold text-bookify-maroon text-base">{t.whatsappModal.coordinator1}</h4>
            <p className="text-sm font-semibold text-stone-600 tracking-wide mt-0.5">
              {t.whatsappModal.number1}
            </p>
          </div>
          <ClayButton
            variant="gold"
            size="sm"
            onClick={() => openWhatsAppChat('9571612594')}
          >
            {t.whatsappModal.startChat}
          </ClayButton>
        </div>

        {/* Coordinator 2 */}
        <div className="p-4 rounded-2xl bg-bookify-cream-light border border-amber-200/80 shadow-clay-card flex items-center justify-between">
          <div>
            <h4 className="font-bold text-bookify-maroon text-base">{t.whatsappModal.coordinator2}</h4>
            <p className="text-sm font-semibold text-stone-600 tracking-wide mt-0.5">
              {t.whatsappModal.number2}
            </p>
          </div>
          <ClayButton
            variant="gold"
            size="sm"
            onClick={() => openWhatsAppChat('9166882968')}
          >
            {t.whatsappModal.startChat}
          </ClayButton>
        </div>
      </div>

      <div className="mt-6 pt-4 border-t border-amber-200 flex justify-end">
        <ClayButton variant="ghost" size="sm" onClick={onClose}>
          Close
        </ClayButton>
      </div>
    </ClayModal>
  );
};

