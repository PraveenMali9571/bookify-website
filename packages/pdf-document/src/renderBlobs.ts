import React from 'react';
import { DocumentProps, pdf } from '@react-pdf/renderer';
import { SingleShipmentPdfDocument, SingleShipmentPdfDocumentProps } from './SingleShipmentPdfDocument.js';
import { BulkShipmentPdfDocument, BulkShipmentPdfDocumentProps } from './BulkShipmentPdfDocument.js';

export async function renderSingleShipmentPdfBlob(
  props: SingleShipmentPdfDocumentProps
): Promise<Blob> {
  return pdf(
    React.createElement(SingleShipmentPdfDocument, props) as unknown as React.ReactElement<DocumentProps>
  ).toBlob();
}

export async function renderBulkShipmentPdfBlob(
  props: BulkShipmentPdfDocumentProps
): Promise<Blob> {
  return pdf(
    React.createElement(BulkShipmentPdfDocument, props) as unknown as React.ReactElement<DocumentProps>
  ).toBlob();
}
