import { indiaPostClient, IndiaPostApiError, IndiaPostClient } from './india-post.client.js';
import type {
  IndiaPostRetailServiceCode,
  IndiaPostServiceCode,
  IndiaPostTariffProviderResponse,
  NormalizedTariffResult,
} from './india-post.types.js';

export interface TariffCalculationInput {
  service: IndiaPostServiceCode;
  weightGrams: number;
  sourcePincode: string;
  destinationPincode: string;
  lengthCm?: number;
  widthCm?: number;
  heightCm?: number;
  insuranceValue?: number;
  pod?: boolean;
}

const PINCODE_REGEX = /^[1-9][0-9]{5}$/;

export class IndiaPostTariffService {
  constructor(private readonly client: IndiaPostClient = indiaPostClient) {}

  private validateCommon(input: TariffCalculationInput): void {
    if (!Number.isInteger(input.weightGrams) || input.weightGrams < 1 || input.weightGrams > 35000) {
      throw new IndiaPostApiError(
        'PROVIDER_REJECTED',
        'Article weight must be a whole number between 1 and 35,000 grams.',
        400
      );
    }
    if (!PINCODE_REGEX.test(input.sourcePincode) || !PINCODE_REGEX.test(input.destinationPincode)) {
      throw new IndiaPostApiError(
        'PROVIDER_REJECTED',
        'Source and destination PIN codes must be valid 6-digit Indian PIN codes.',
        400
      );
    }
    if (input.insuranceValue !== undefined && input.insuranceValue < 0) {
      throw new IndiaPostApiError('PROVIDER_REJECTED', 'Insurance value cannot be negative.', 400);
    }
  }

  private validateParcelDimensions(input: TariffCalculationInput): void {
    const hasAnyDim =
      (input.lengthCm ?? 0) > 0 || (input.widthCm ?? 0) > 0 || (input.heightCm ?? 0) > 0;
    if (!hasAnyDim) return;

    const l = input.lengthCm ?? 0;
    const w = input.widthCm ?? 0;
    const h = input.heightCm ?? 0;

    if (l < 14 || l > 150 || w < 9 || w > 150 || h < 1 || h > 150) {
      throw new IndiaPostApiError(
        'PROVIDER_REJECTED',
        'Parcel dimensions must be Length 14–150 cm, Width 9–150 cm, Height 1–150 cm.',
        400
      );
    }
  }

  private validateSpeedPostDimensions(input: TariffCalculationInput): void {
    const hasAnyDim =
      (input.lengthCm ?? 0) > 0 || (input.widthCm ?? 0) > 0 || (input.heightCm ?? 0) > 0;
    if (!hasAnyDim) return;

    const l = input.lengthCm ?? 0;
    const w = input.widthCm ?? 0;
    const h = input.heightCm ?? 0;

    if (input.weightGrams <= 500) {
      // SP_INLAND_DOC: Length 1-42 cm, Width 1-29 cm, Height 1-2 cm
      if (l < 1 || l > 42 || w < 1 || w > 29 || h < 1 || h > 2) {
        throw new IndiaPostApiError(
          'PROVIDER_REJECTED',
          'Speed Post Document (<= 500g) dimensions must be Length 1–42 cm, Width 1–29 cm, Height 1–2 cm.',
          400
        );
      }
    } else {
      this.validateParcelDimensions(input);
    }
  }

  private normalizeResponse(
    service: IndiaPostServiceCode,
    rateTypeLabel: string,
    input: TariffCalculationInput,
    raw: IndiaPostTariffProviderResponse
  ): NormalizedTariffResult {
    if (!raw.success || typeof raw.final_amount !== 'number') {
      throw new IndiaPostApiError(
        'PROVIDER_BAD_RESPONSE',
        raw.message || 'India Post tariff response was incomplete.',
        502
      );
    }

    let vasChargesTotal: number | undefined;
    let vasChargesBreakdown: Record<string, number> | undefined;
    let insuranceCharges: number | undefined;
    let podCharges: number | undefined;

    if (typeof raw.vas_charges === 'number') {
      vasChargesTotal = raw.vas_charges;
    } else if (raw.vas_charges && typeof raw.vas_charges === 'object') {
      vasChargesBreakdown = raw.vas_charges;
      vasChargesTotal = Object.values(raw.vas_charges).reduce(
        (sum, val) => sum + (typeof val === 'number' ? val : 0),
        0
      );
      if (typeof raw.vas_charges.INSVAL === 'number') {
        insuranceCharges = raw.vas_charges.INSVAL;
      }
      if (typeof raw.vas_charges.POD === 'number') {
        podCharges = raw.vas_charges.POD;
      }
    }

    return {
      service,
      rateTypeLabel,
      productCode: raw.product_code || service,
      articleType: raw.article_type,
      actualWeightGrams: raw.weight ?? input.weightGrams,
      chargeableWeightGrams: raw.chargeable_weight,
      volumetricWeightGrams: raw.volumetric_weight,
      sourcePincode: String(raw.source_pincode ?? input.sourcePincode),
      destinationPincode: String(raw.destination_pincode ?? input.destinationPincode),
      isLocal: raw.is_local,
      distanceKm: raw.distance_km,
      baseTariff: raw.base_tariff,
      vasChargesTotal,
      vasChargesBreakdown,
      insuranceCharges,
      podCharges,
      codCharges: raw.cod_charges,
      cgst: raw.cgst,
      sgst: raw.sgst,
      igst: raw.igst,
      totalTax: raw.total_tax,
      finalAmount: raw.final_amount,
      currency: raw.currency || 'INR',
      isDocument: raw.is_document,
      deliveryType: raw.delivery_type,
      timestamp: raw.timestamp,
    };
  }

  async calculateRetail(
    input: Omit<TariffCalculationInput, 'service'> & { service: IndiaPostRetailServiceCode }
  ): Promise<NormalizedTariffResult> {
    this.validateCommon(input);

    if (input.service === 'DOMESTIC_LETTER') {
      throw new IndiaPostApiError(
        'PROVIDER_UNAVAILABLE',
        'Domestic Letter live tariff API contract is not yet available from India Post.',
        501
      );
    }

    if (input.service === 'DOMESTIC_PARCEL') {
      throw new IndiaPostApiError(
        'PROVIDER_UNAVAILABLE',
        'Domestic Parcel live tariff API contract is not yet available from India Post.',
        501
      );
    }

    if (input.service !== 'SPEED_POST') {
      throw new IndiaPostApiError('PROVIDER_REJECTED', 'Unsupported retail service.', 400);
    }

    this.validateSpeedPostDimensions(input);

    const raw = await this.client.request<IndiaPostTariffProviderResponse>(
      '/v1/speed-post/tariffs',
      {
        method: 'GET',
        query: {
          'product-code': 'SP',
          weight: input.weightGrams,
          'source-pincode': input.sourcePincode,
          'destination-pincode': input.destinationPincode,
          length: input.lengthCm ?? 0,
          width: input.widthCm ?? 0,
          height: input.heightCm ?? 0,
          INS: input.insuranceValue && input.insuranceValue > 0 ? input.insuranceValue : undefined,
          POD: input.pod ? 'YES' : undefined,
        },
      }
    );

    return this.normalizeResponse('SPEED_POST', 'Speed Post Retail Tariff', input, raw);
  }

  async calculateBusiness(
    input: Omit<TariffCalculationInput, 'service'> & { service?: 'BUSINESS_PARCEL' }
  ): Promise<NormalizedTariffResult> {
    const normalizedInput: TariffCalculationInput = {
      ...input,
      service: 'BUSINESS_PARCEL',
    };
    this.validateCommon(normalizedInput);
    this.validateParcelDimensions(normalizedInput);

    const raw = await this.client.request<IndiaPostTariffProviderResponse>(
      '/v1/business-parcel-tariff/calculate',
      {
        method: 'GET',
        query: {
          'product-code': 'BP',
          weight: normalizedInput.weightGrams,
          'source-pincode': normalizedInput.sourcePincode,
          'destination-pincode': normalizedInput.destinationPincode,
          length: normalizedInput.lengthCm ?? 0,
          width: normalizedInput.widthCm ?? 0,
          height: normalizedInput.heightCm ?? 0,
          ins:
            normalizedInput.insuranceValue && normalizedInput.insuranceValue > 0
              ? normalizedInput.insuranceValue
              : undefined,
        },
      }
    );

    return this.normalizeResponse('BUSINESS_PARCEL', 'Business Parcel Tariff', normalizedInput, raw);
  }
}

export const indiaPostTariffService = new IndiaPostTariffService();
