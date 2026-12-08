import React from 'react';
import { DocumentProps, renderToBuffer } from '@react-pdf/renderer';
import { SingleShipmentPdfDocument, SingleShipmentPdfDocumentProps } from './SingleShipmentPdfDocument.js';
import { BulkShipmentPdfDocument, BulkShipmentPdfDocumentProps } from './BulkShipmentPdfDocument.js';

export async function renderSingleShipmentPdfBuffer(
  props: SingleShipmentPdfDocumentProps
): Promise<Buffer> {
  return renderToBuffer(
    React.createElement(SingleShipmentPdfDocument, props) as unknown as React.ReactElement<DocumentProps>
  );
}

export async function renderBulkShipmentPdfBuffer(
  props: BulkShipmentPdfDocumentProps
): Promise<Buffer> {
  return renderToBuffer(
    React.createElement(BulkShipmentPdfDocument, props) as unknown as React.ReactElement<DocumentProps>
  );
}
