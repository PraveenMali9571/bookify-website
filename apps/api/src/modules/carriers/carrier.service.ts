import { ICarrierAdapter } from './carrier.types.js';
import { indiaPostAdapter } from './adapters/india-post.adapter.js';
import { railwayAdapter } from './adapters/railway.adapter.js';
import { privateCourierAdapter } from './adapters/private-courier.adapter.js';

export class CarrierService {
  private adapters: Map<string, ICarrierAdapter> = new Map();

  constructor() {
    this.adapters.set(indiaPostAdapter.carrierCode, indiaPostAdapter);
    this.adapters.set(railwayAdapter.carrierCode, railwayAdapter);
    this.adapters.set(privateCourierAdapter.carrierCode, privateCourierAdapter);
  }

  getAdapter(carrierCode: string): ICarrierAdapter | undefined {
    return this.adapters.get(carrierCode);
  }

  getAvailableCarriers(): { code: string; name: string; enabled: boolean }[] {
    return Array.from(this.adapters.values()).map((a) => ({
      code: a.carrierCode,
      name: a.carrierName,
      enabled: a.isAuthorizedAndEnabled(),
    }));
  }
}

export const carrierService = new CarrierService();

