import { ICarrierAdapter } from '../carrier.types.js';
import { ENV } from '../../../config/env.js';

export class RailwayAdapter implements ICarrierAdapter {
  carrierCode = 'RAILWAY_PARCEL';
  carrierName = 'Indian Railways Parcel Management System (PMS)';

  isAuthorizedAndEnabled(): boolean {
    return ENV.ENABLE_RAILWAY_INTEGRATION === true;
  }

  async checkServiceability(originPincode: string, destinationPincode: string): Promise<{ serviceable: boolean; message: string }> {
    if (!this.isAuthorizedAndEnabled()) {
      return {
        serviceable: false,
        message: 'Indian Railways bulk cargo adapter is pending station parcel office verification.',
      };
    }

    return {
      serviceable: true,
      message: 'Udaipur City Railway Station parcel facility available.',
    };
  }
}

export const railwayAdapter = new RailwayAdapter();

