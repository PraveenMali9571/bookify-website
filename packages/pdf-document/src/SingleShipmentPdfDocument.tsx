import React from 'react';
import { Document, Page, StyleSheet } from '@react-pdf/renderer';
import { BOOKIFY_PDF_THEME } from './theme.js';
import { buildShipmentSpecRows, CustomerSafeSlipData } from './dataContract.js';
import { ShipmentSlipCard } from './ShipmentSlipCard.js';

export interface SingleShipmentPdfDocumentProps {
  slip: CustomerSafeSlipData;
  isHi?: boolean;
  businessLogoSrc?: string;
  bookifyLogoSrc?: string;
  renderBorder?: (dims: { paddingPt: number }) => React.ReactNode;
}

const SINGLE_PAGE_WIDTH_PT = 460;
const SINGLE_PAGE_PADDING_PT = 8;

/**
 * Estimates compact content-driven page height for an individual shipment slip
 * so there is no excessive A4 whitespace below the slip while never clipping content.
 */
export function estimateSingleSlipPageHeightPt(slip: CustomerSafeSlipData, isHi = false): number {
  const senderAddr = [
    slip.pickupAddress.addressLine1,
    slip.pickupAddress.addressLine2,
    slip.pickupAddress.landmark,
  ]
    .filter(Boolean)
    .join(', ');
  const receiverAddr = [
    slip.receiverAddress.addressLine1,
    slip.receiverAddress.addressLine2,
    slip.receiverAddress.landmark,
  ]
    .filter(Boolean)
    .join(', ');

  const charsPerLine = 26;
  const senderLines = Math.max(1, Math.ceil(senderAddr.length / charsPerLine));
  const receiverLines = Math.max(1, Math.ceil(receiverAddr.length / charsPerLine));

  const sec1Count = slip.customFields.filter((f) => f.section === 1).length;
  const sec2Count = slip.customFields.filter((f) => f.section === 2).length;
  const specCount = buildShipmentSpecRows(slip, isHi).length;

  const senderBoxH = 68 + senderLines * 12.5 + sec1Count * 14;
  const receiverBoxH =
    72 +
    receiverLines * 12.5 +
    (slip.receiverAddress.preferredTimeSlot ? 14 : 0) +
    sec2Count * 14;
  const addrRowH = Math.max(senderBoxH, receiverBoxH);

  const specsH = Math.ceil(specCount / 2) * 15 + (slip.parcel.contentsDescription ? 18 : 0) + 12;
  const handlingH = slip.handlingInstructions.length > 0 ? 18 : 0;
  const headerH = 38;
  const footerH = 34;
  const chromeAndPaddingH = (SINGLE_PAGE_PADDING_PT + 20 + 7) * 2 + 24;

  const total = Math.ceil(chromeAndPaddingH + headerH + addrRowH + specsH + handlingH + footerH);
  return Math.max(290, total);
}

const styles = StyleSheet.create({
  page: {
    padding: SINGLE_PAGE_PADDING_PT,
    backgroundColor: BOOKIFY_PDF_THEME.colors.surface,
  },
});

export function SingleShipmentPdfDocument({
  slip,
  isHi = false,
  businessLogoSrc,
  bookifyLogoSrc,
  renderBorder,
}: SingleShipmentPdfDocumentProps) {
  const estimatedH = estimateSingleSlipPageHeightPt(slip, isHi);
  const pageSize =
    estimatedH <= 790
      ? { width: SINGLE_PAGE_WIDTH_PT, height: estimatedH }
      : { width: SINGLE_PAGE_WIDTH_PT, height: 841.89 };

  const cardWidthPt = SINGLE_PAGE_WIDTH_PT - SINGLE_PAGE_PADDING_PT * 2;
  const cardHeightPt = pageSize.height - SINGLE_PAGE_PADDING_PT * 2;

  return (
    <Document title={`Bookify Shipment Slip ${slip.bookingId}`} author="Bookify Logistics">
      <Page size={pageSize} style={styles.page}>
        <ShipmentSlipCard
          slip={slip}
          compact={false}
          isHi={isHi}
          businessLogoSrc={businessLogoSrc}
          bookifyLogoSrc={bookifyLogoSrc}
          cardWidthPt={cardWidthPt}
          cardHeightPt={cardHeightPt}
          renderBorder={renderBorder}
        />
      </Page>
    </Document>
  );
}
