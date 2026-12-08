export type IndiaPostRetailServiceCode =
  | 'DOMESTIC_LETTER'
  | 'DOMESTIC_PARCEL'
  | 'SPEED_POST';

export type IndiaPostServiceCode =
  | IndiaPostRetailServiceCode
  | 'BUSINESS_PARCEL';

export interface IndiaPostLoginResponse {
  success: boolean;
  message?: string;
  data?: {
    access_token: string;
    refresh_token?: string;
    id_token?: string;
    expires_in?: number;
    refresh_expires_in?: number;
  };
}

export interface IndiaPostTariffProviderResponse {
  success: boolean;
  product_code?: string;
  article_type?: string;
  weight?: number;
  chargeable_weight?: number;
  volumetric_weight?: number;
  source_pincode?: number | string;
  destination_pincode?: number | string;
  is_local?: boolean;
  distance_km?: number;
  base_tariff?: number;
  vas_charges?: number | Record<string, number>;
  cod_charges?: number;
  cgst?: number;
  sgst?: number;
  igst?: number;
  total_tax?: number;
  final_amount?: number;
  currency?: string;
  is_document?: boolean;
  delivery_type?: string;
  timestamp?: string;
  message?: string;
}

export interface NormalizedTariffResult {
  service: IndiaPostServiceCode;
  rateTypeLabel: string;
  productCode: string;
  articleType?: string;
  actualWeightGrams: number;
  chargeableWeightGrams?: number;
  volumetricWeightGrams?: number;
  sourcePincode: string;
  destinationPincode: string;
  isLocal?: boolean;
  distanceKm?: number;
  baseTariff?: number;
  vasChargesTotal?: number;
  vasChargesBreakdown?: Record<string, number>;
  insuranceCharges?: number;
  podCharges?: number;
  codCharges?: number;
  cgst?: number;
  sgst?: number;
  igst?: number;
  totalTax?: number;
  finalAmount: number;
  currency: string;
  isDocument?: boolean;
  deliveryType?: string;
  timestamp?: string;
}

export interface IndiaPostTrackingBookingDetails {
  article_number: string;
  booked_at?: string | null;
  booked_on?: string | null;
  origin_pincode?: string | null;
  destination_pincode?: string | null;
  tariff?: number | null;
  article_type?: string | null;
  delivery_location?: string | null;
  delivery_confirmed_on?: string | null;
}

export interface IndiaPostTrackingEvent {
  date?: string | null;
  time?: string | null;
  office?: string | null;
  officeid?: string | null;
  event?: string | null;
  remarks?: string | null;
  rts?: boolean | null;
}

export interface IndiaPostTrackingArticleRecord {
  booking_details?: IndiaPostTrackingBookingDetails | null;
  tracking_details?: IndiaPostTrackingEvent[] | null;
  del_status?: {
    del_status?: string | null;
  } | null;
}

export interface IndiaPostBulkTrackingProviderResponse {
  status_code?: number;
  success: boolean;
  message?: string;
  data?: IndiaPostTrackingArticleRecord[] | null;
}
