'use client';

import React from 'react';
import { WhatsAppInquiryModal, type WhatsAppInquiryModalProps } from './whatsapp-inquiry-modal';

export { WhatsAppInquiryModal };

export function WhatsAppDialog(props: WhatsAppInquiryModalProps) {
  return <WhatsAppInquiryModal {...props} />;
}
