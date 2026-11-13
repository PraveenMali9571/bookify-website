import { ICarrierAdapter } from '../carrier.types.js';

export class PrivateCourierAdapter implements ICarrierAdapter {
  carrierCode = 'PRIVATE_COURIER_NETWORK';
  carrierName = 'Regional Courier & Surface Logistics';

  isAuthorizedAndEnabled(): boolean {
    return true; // Enabled for manual dispatch and commercial operations
  }

  async checkServiceability(originPincode: string, destinationPincode: string): Promise<{ serviceable: boolean; message: string }> {
    return {
      serviceable: true,
      message: 'Serviceable through regional express courier network.',
    };
  }
}

export const privateCourierAdapter = new PrivateCourierAdapter();

