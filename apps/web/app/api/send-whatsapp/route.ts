import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const { fullName, phone, pickupLocation, shipmentDetails, customerType, service } = body;

    // Validate required fields
    if (!fullName || typeof fullName !== 'string' || !fullName.trim()) {
      return NextResponse.json(
        { success: false, error: 'Full Name is required.' },
        { status: 400 }
      );
    }

    const rawPhone = typeof phone === 'string' ? phone.trim() : '';
    const digitsOnly = rawPhone.replace(/\D/g, '');
    if (digitsOnly.length < 10) {
      return NextResponse.json(
        { success: false, error: 'A valid 10-digit Phone/WhatsApp number is required.' },
        { status: 400 }
      );
    }

    if (!pickupLocation || typeof pickupLocation !== 'string' || !pickupLocation.trim()) {
      return NextResponse.json(
        { success: false, error: 'Pickup Location is required.' },
        { status: 400 }
      );
    }

    if (!shipmentDetails || typeof shipmentDetails !== 'string' || !shipmentDetails.trim()) {
      return NextResponse.json(
        { success: false, error: 'Shipment Details are required.' },
        { status: 400 }
      );
    }

    const cleanPhone = digitsOnly.length === 10 ? `+91 ${digitsOnly}` : `+${digitsOnly}`;
    const targetWhatsApp = '919571612594'; // Destination WhatsApp number for Bookify Udaipur Hub Desk

    const timestamp = new Date().toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      dateStyle: 'medium',
      timeStyle: 'short',
    });

    const formattedMessage =
      `📦 *New Shipment Inquiry — Bookify Udaipur*\n` +
      `━━━━━━━━━━━━━━━━━━━━━\n` +
      `👤 *Name:* ${fullName.trim()}\n` +
      `📞 *Phone / WhatsApp:* ${cleanPhone}\n` +
      `📍 *Pickup Location:* ${pickupLocation.trim()}\n` +
      (customerType ? `🏷️ *Customer Type:* ${customerType}\n` : '') +
      (service ? `🚚 *Service:* ${service}\n` : '') +
      `📝 *Shipment Details:*\n${shipmentDetails.trim()}\n` +
      `━━━━━━━━━━━━━━━━━━━━━\n` +
      `⏰ *Received:* ${timestamp} IST\n` +
      `🌐 *Source:* Bookify Interactive Web Modal`;

    // WhatsApp Cloud API Integration
    const cloudApiToken = process.env.WHATSAPP_CLOUD_API_TOKEN || process.env.WHATSAPP_API_TOKEN;
    const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;

    let cloudApiStatus = 'mocked';

    if (cloudApiToken && phoneNumberId) {
      try {
        const cloudApiRes = await fetch(
          `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`,
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${cloudApiToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              messaging_product: 'whatsapp',
              recipient_type: 'individual',
              to: targetWhatsApp,
              type: 'text',
              text: {
                preview_url: false,
                body: formattedMessage,
              },
            }),
          }
        );

        if (cloudApiRes.ok) {
          cloudApiStatus = 'sent';
          console.log(`[WhatsApp Cloud API] Message dispatched successfully to +${targetWhatsApp}`);
        } else {
          const errData = await cloudApiRes.json().catch(() => null);
          console.error('[WhatsApp Cloud API Error]', errData);
          cloudApiStatus = 'failed_remote';
        }
      } catch (cloudErr) {
        console.error('[WhatsApp Cloud API Network Error]', cloudErr);
        cloudApiStatus = 'network_error';
      }
    } else {
      console.log(
        `[WhatsApp Cloud API Mock Mode]\n` +
        `Target Number: +${targetWhatsApp}\n` +
        `Message:\n${formattedMessage}\n` +
        `(Configure WHATSAPP_CLOUD_API_TOKEN & WHATSAPP_PHONE_NUMBER_ID in .env to send via Meta Cloud API)`
      );
    }

    // Also persist lead to backend CRM / API if available
    try {
      const backendUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';
      await fetch(`${backendUrl}/leads/connect`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          mobileNumber: digitsOnly.slice(-10),
          pickupLocation: pickupLocation.trim(),
          enquiryMessage: shipmentDetails.trim(),
          customerType: customerType || 'INDIVIDUAL',
          serviceRequired: service || 'Shipment Inquiry',
          preferredContact: 'WHATSAPP',
          agreeConsent: true,
          source: 'popup_modal',
        }),
      }).catch(() => null);
    } catch {
      // Non-critical background save
    }

    // Generate WhatsApp direct chat link
    const whatsappUrl = `https://wa.me/${targetWhatsApp}?text=${encodeURIComponent(formattedMessage)}`;

    return NextResponse.json({
      success: true,
      message: 'Sent to Udaipur Hub Desk! Our team will call you shortly.',
      status: cloudApiStatus,
      whatsappUrl,
    });
  } catch (error: any) {
    console.error('Error in /api/send-whatsapp:', error);
    return NextResponse.json(
      {
        success: false,
        error: error?.message || 'Internal server error while processing WhatsApp inquiry.',
      },
      { status: 500 }
    );
  }
}
