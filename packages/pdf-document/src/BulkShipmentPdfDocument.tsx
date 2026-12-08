import React from 'react';
import { Document, Page, View, StyleSheet } from '@react-pdf/renderer';
import { CustomerSafeSlipData } from './dataContract.js';
import { ShipmentSlipCard } from './ShipmentSlipCard.js';

export interface BulkShipmentPdfDocumentProps {
  slips: CustomerSafeSlipData[];
  isHi?: boolean;
  bookifyLogoSrc?: string;
  businessLogosByUrl?: Record<string, string>;
}

// A4 portrait (210mm x 297mm = 595.28pt x 841.89pt)
// 8mm page margin = 22.68pt, 4mm gap = 11.34pt, cell width = 95mm = 269.29pt
const PAGE_MARGIN_PT = 22.68;
const GRID_GAP_PT = 11.34;
const CELL_WIDTH_PT = 269.29;

const styles = StyleSheet.create({
  page: {
    padding: PAGE_MARGIN_PT,
    backgroundColor: '#FFFFFF',
    flexDirection: 'column',
    justifyContent: 'flex-start',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: GRID_GAP_PT,
  },
  lastRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 0,
  },
  cell: {
    width: CELL_WIDTH_PT,
  },
});

function chunkArray<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

export function BulkShipmentPdfDocument({
  slips,
  isHi = false,
  bookifyLogoSrc,
  businessLogosByUrl = {},
}: BulkShipmentPdfDocumentProps) {
  const pages = slips.length > 0 ? chunkArray(slips, 4) : [[]];

  return (
    <Document title="Bookify Bulk Shipment Slips" author="Bookify">
      {pages.map((pageSlips, pageIdx) => {
        const topRow = pageSlips.slice(0, 2);
        const bottomRow = pageSlips.slice(2, 4);

        return (
          <Page key={pageIdx} size="A4" style={styles.page}>
            {topRow.length > 0 ? (
              <View style={bottomRow.length > 0 ? styles.row : styles.lastRow} wrap={false}>
                {topRow.map((slip, idx) => {
                  const bizUrl = slip.senderBusiness?.businessLogoUrl;
                  return (
                    <View key={slip.bookingId || `top-${idx}`} style={styles.cell}>
                      <ShipmentSlipCard
                        slip={slip}
                        compact
                        isHi={isHi}
                        cardWidthPt={CELL_WIDTH_PT}
                        cardHeightPt={360}
                        businessLogoSrc={bizUrl ? businessLogosByUrl[bizUrl] : undefined}
                        bookifyLogoSrc={bookifyLogoSrc}
                      />
                    </View>
                  );
                })}
                {topRow.length === 1 ? <View style={styles.cell} /> : null}
              </View>
            ) : null}

            {bottomRow.length > 0 ? (
              <View style={styles.lastRow} wrap={false}>
                {bottomRow.map((slip, idx) => {
                  const bizUrl = slip.senderBusiness?.businessLogoUrl;
                  return (
                    <View key={slip.bookingId || `bot-${idx}`} style={styles.cell}>
                      <ShipmentSlipCard
                        slip={slip}
                        compact
                        isHi={isHi}
                        cardWidthPt={CELL_WIDTH_PT}
                        cardHeightPt={360}
                        businessLogoSrc={bizUrl ? businessLogosByUrl[bizUrl] : undefined}
                        bookifyLogoSrc={bookifyLogoSrc}
                      />
                    </View>
                  );
                })}
                {bottomRow.length === 1 ? <View style={styles.cell} /> : null}
              </View>
            ) : null}
          </Page>
        );
      })}
    </Document>
  );
}
