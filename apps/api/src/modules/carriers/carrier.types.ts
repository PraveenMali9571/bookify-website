export interface ICarrierAdapter {
  carrierCode: string;
  carrierName: string;
  isAuthorizedAndEnabled(): boolean;
  checkServiceability(originPincode: string, destinationPincode: string): Promise<{ serviceable: boolean; message: string }>;
  createShipmentBooking?(bookingData: any): Promise<{ trackingNumber: string; labelUrl?: string }>;
  trackShipment?(trackingNumber: string): Promise<any>;
}

