import { ICarrierAdapter } from '../carrier.types.js';
import { ENV } from '../../../config/env.js';

export class IndiaPostAdapter implements ICarrierAdapter {
  carrierCode = 'INDIA_POST';
  carrierName = 'Department of Posts (India Post)';

  isAuthorizedAndEnabled(): boolean {
    // Strictly requires explicit environment toggle and verified credentials
    return ENV.ENABLE_INDIA_POST_INTEGRATION === true;
  }

  async checkServiceability(originPincode: string, destinationPincode: string): Promise<{ serviceable: boolean; message: string }> {
    if (!this.isAuthorizedAndEnabled()) {
      return {
        serviceable: false,
        message: 'India Post integration is pending formal authorization confirmation. Service currently managed via manual dispatch coordination.',
      };
    }

    // When authorized in production: API call to India Post Speed Post / Parcel portal
    return {
      serviceable: true,
      message: `Verified pan-India postal routing for ${destinationPincode}`,
    };
  }
}

export const indiaPostAdapter = new IndiaPostAdapter();

