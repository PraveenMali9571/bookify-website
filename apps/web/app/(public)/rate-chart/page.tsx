import React from 'react';
import type { Metadata } from 'next';
import { RateChartClient } from './rate-chart-client';

export const metadata: Metadata = {
  title: 'India Post & Domestic Courier Rate Chart | Bookify Udaipur',
  description:
    'Transparent postal tariff schedule, Speed Post slabs, standard parcel charges, and interactive volumetric weight calculator in Udaipur, Rajasthan.',
};

export default function RateChartPage() {
  return <RateChartClient />;
}
