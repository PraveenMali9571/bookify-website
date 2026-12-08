const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

let activeRefreshPromise: Promise<boolean> | null = null;

async function refreshCustomerToken(): Promise<boolean> {
  if (activeRefreshPromise) {
    return activeRefreshPromise;
  }

  activeRefreshPromise = (async () => {
    try {
      const url = `${API_BASE_URL}/customers/refresh`;
      const res = await fetch(url, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
      });

      if (!res.ok) {
        return false;
      }

      const data = await res.json();
      if (data?.success && typeof window !== 'undefined' && data?.data?.customer) {
        localStorage.setItem('bookify_customer_data', JSON.stringify(data.data.customer));
      }
      return Boolean(data?.success);
    } catch {
      return false;
    } finally {
      activeRefreshPromise = null;
    }
  })();

  return activeRefreshPromise;
}

async function fetcher(endpoint: string, options: RequestInit = {}, isRetry = false): Promise<any> {
  const url = `${API_BASE_URL}${endpoint}`;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  let response: Response;
  try {
    response = await fetch(url, {
      ...options,
      credentials: 'include',
      headers,
    });
  } catch {
    throw new Error(
      `Unable to reach the Bookify API server (${API_BASE_URL}). Please ensure the backend server is running and accessible.`
    );
  }

  const rawText = await response.text().catch(() => '');
  let data: any = null;
  if (rawText) {
    try {
      data = JSON.parse(rawText);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const plainFallback =
      rawText && !rawText.trim().startsWith('<') ? rawText.trim().slice(0, 300) : '';
    const errorMsg =
      data?.error ||
      data?.message ||
      plainFallback ||
      `Request failed with status ${response.status}`;

    // Handle 401 Unauthorized
    if (response.status === 401 && typeof window !== 'undefined') {
      const isAuthEndpoint =
        endpoint.startsWith('/auth/login') ||
        endpoint.startsWith('/customers/login') ||
        endpoint.startsWith('/customers/refresh');

      // Attempt silent HttpOnly cookie refresh for customer routes before logging out
      if (!isAuthEndpoint && !isRetry && endpoint.startsWith('/customers')) {
        const refreshed = await refreshCustomerToken();
        if (refreshed) {
          return fetcher(endpoint, { ...options, headers }, true);
        }
      }

      // If refresh failed or for admin 401s, perform clean redirection
      if (!isAuthEndpoint) {
        const path = window.location.pathname;
        if (path.startsWith('/admin') && path !== '/admin/login') {
          localStorage.removeItem('bookify_admin_token');
          localStorage.removeItem('bookify_admin_user');
          window.location.replace('/admin/login');
        } else if (
          path.startsWith('/customer') &&
          path !== '/customer/login' &&
          path !== '/customer/register' &&
          path !== '/customer/setup-password'
        ) {
          import('./pdfCache')
            .then(({ pdfCache }) => pdfCache.invalidateOnLogout())
            .catch(() => {});
          localStorage.removeItem('bookify_customer_data');
          window.location.replace('/customer/login');
        }
      }
    }

    throw new Error(errorMsg);
  }

  return data;
}

// ------------------------------------------
// Public API Calls
// ------------------------------------------

export async function submitBookingRequest(bookingData: any) {
  return fetcher('/bookings', {
    method: 'POST',
    body: JSON.stringify(bookingData),
  });
}

export async function submitConnectLead(leadData: any) {
  return fetcher('/leads/connect', {
    method: 'POST',
    body: JSON.stringify(leadData),
  });
}

export async function submitVisitorLead(visitorData: any) {
  return fetcher('/leads/visitor', {
    method: 'POST',
    body: JSON.stringify(visitorData),
  });
}

export async function fetchPublicDocuments() {
  return fetcher('/documents/public');
}

export async function fetchPublishedBlogs() {
  return fetcher('/blogs');
}

export async function fetchBlogBySlug(slug: string) {
  return fetcher(`/blogs/${slug}`);
}

// ------------------------------------------
// Protected Admin API Calls
// ------------------------------------------

export async function adminLogin(credentials: { email: string; pass: string }) {
  return fetcher('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: credentials.email, password: credentials.pass }),
  });
}

export async function adminGetBookings(
  token: string,
  query: {
    status?: string;
    search?: string;
    customerId?: string;
    dateKey?: string;
    unlinkedOnly?: boolean;
    page?: number;
    limit?: number;
  } = {}
) {
  const params = new URLSearchParams();
  if (query.status) params.append('status', query.status);
  if (query.search) params.append('search', query.search);
  if (query.customerId) params.append('customerId', query.customerId);
  if (query.dateKey) params.append('dateKey', query.dateKey);
  if (query.unlinkedOnly) params.append('unlinkedOnly', 'true');
  if (query.page) params.append('page', query.page.toString());
  if (query.limit) params.append('limit', query.limit.toString());

  return fetcher(`/bookings?${params.toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function adminGetBookingById(token: string, bookingId: string) {
  return fetcher(`/bookings/${encodeURIComponent(bookingId)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function adminUpdateBookingStatus(
  token: string,
  bookingId: string,
  update: {
    status: string;
    notes?: string;
    assignedCarrier?: string;
    carrierTrackingNumber?: string;
    finalPriceInr?: number;
  }
) {
  return fetcher(`/bookings/${encodeURIComponent(bookingId)}/status`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(update),
  });
}

export async function adminGetCustomerBookingSummaries(
  token: string,
  query: {
    search?: string;
    customerStatus?: string;
    operationalFilter?: string;
    page?: number;
    limit?: number;
  } = {},
  signal?: AbortSignal
) {
  const params = new URLSearchParams();
  if (query.search) params.append('search', query.search);
  if (query.customerStatus) params.append('customerStatus', query.customerStatus);
  if (query.operationalFilter) params.append('operationalFilter', query.operationalFilter);
  if (query.page) params.append('page', query.page.toString());
  if (query.limit) params.append('limit', query.limit.toString());

  return fetcher(`/bookings/admin/customers?${params.toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
    signal,
  });
}

export async function adminGetCustomerCalendar(
  token: string,
  customerId: string,
  month: string,
  signal?: AbortSignal
) {
  return fetcher(
    `/bookings/admin/customers/${encodeURIComponent(customerId)}/calendar?month=${encodeURIComponent(month)}`,
    {
      headers: { Authorization: `Bearer ${token}` },
      signal,
    }
  );
}

export async function adminGetCustomerDateBookings(
  token: string,
  customerId: string,
  query: {
    date: string;
    status?: string;
    pickupStatus?: string;
    paymentStatus?: string;
    search?: string;
    page?: number;
    limit?: number;
  },
  signal?: AbortSignal
) {
  const params = new URLSearchParams();
  params.append('date', query.date);
  if (query.status) params.append('status', query.status);
  if (query.pickupStatus) params.append('pickupStatus', query.pickupStatus);
  if (query.paymentStatus) params.append('paymentStatus', query.paymentStatus);
  if (query.search) params.append('search', query.search);
  if (query.page) params.append('page', query.page.toString());
  if (query.limit) params.append('limit', query.limit.toString());

  return fetcher(`/bookings/admin/customers/${encodeURIComponent(customerId)}/by-date?${params.toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
    signal,
  });
}

export async function adminUpdateBookingDetails(token: string, bookingId: string, payload: any) {
  return fetcher(`/bookings/${encodeURIComponent(bookingId)}`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
}

export async function adminUpdateBookingPickup(
  token: string,
  bookingId: string,
  payload: { status: 'PENDING' | 'COMPLETED'; completedAt?: string; notes?: string; correctionReason?: string }
) {
  return fetcher(`/bookings/${encodeURIComponent(bookingId)}/pickup`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
}

export async function adminUpdateBookingPayment(
  token: string,
  bookingId: string,
  payload: {
    status: 'PENDING' | 'COMPLETED';
    amountInr?: number;
    completedAt?: string;
    reference?: string;
    mode?: string;
    notes?: string;
    correctionReason?: string;
  }
) {
  return fetcher(`/bookings/${encodeURIComponent(bookingId)}/payment`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
}

export async function adminBulkUpdateBookings(
  token: string,
  payload: {
    bookingIds: string[];
    action: 'STATUS' | 'PICKUP';
    status?: string;
    pickupStatus?: 'PENDING' | 'COMPLETED';
    completedAt?: string;
    notes?: string;
    assignedCarrier?: string;
  }
) {
  return fetcher('/bookings/admin/bulk', {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
}

export async function adminFetchSingleBookingPdfBlob(token: string, bookingId: string): Promise<Blob> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';
  const res = await fetch(`${apiUrl}/bookings/${encodeURIComponent(bookingId)}/pdf`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const errJson = await res.json().catch(() => null);
    throw new Error(errJson?.error || `Failed to download PDF (status ${res.status})`);
  }
  return res.blob();
}

export async function adminFetchBatchBookingsPdfBlob(
  token: string,
  customerId: string,
  dateKey: string
): Promise<Blob> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';
  const res = await fetch(
    `${apiUrl}/bookings/admin/customers/${encodeURIComponent(customerId)}/pdf?date=${encodeURIComponent(dateKey)}`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  if (!res.ok) {
    const errJson = await res.json().catch(() => null);
    throw new Error(errJson?.error || `Failed to download batch PDF (status ${res.status})`);
  }
  return res.blob();
}

export async function adminFetchBookingsExcelBlob(
  token: string,
  query: { customerId?: string; date?: string }
): Promise<{ blob: Blob; fileName: string }> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';
  const params = new URLSearchParams();
  if (query.customerId) params.append('customerId', query.customerId);
  if (query.date) params.append('date', query.date);

  const res = await fetch(`${apiUrl}/bookings/admin/export/excel?${params.toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const errJson = await res.json().catch(() => null);
    throw new Error(errJson?.error || `Failed to download Excel (status ${res.status})`);
  }
  const cd = res.headers.get('Content-Disposition') || '';
  const match = cd.match(/filename="([^"]+)"/);
  const fileName = match?.[1] || `Bookify_Bookings_${query.date || 'Export'}.xlsx`;
  return { blob: await res.blob(), fileName };
}

export async function adminGetCustomFieldDefinitions(token: string, activeOnly = false) {
  return fetcher(`/bookings/admin/custom-fields?activeOnly=${activeOnly ? 'true' : 'false'}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function adminCreateCustomFieldDefinition(token: string, payload: any) {
  return fetcher('/bookings/admin/custom-fields', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
}

export async function adminUpdateCustomFieldDefinition(token: string, id: string, payload: any) {
  return fetcher(`/bookings/admin/custom-fields/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
}

export async function adminGetRates(token: string) {
  return fetcher('/pricing/rates', {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function adminCalculatePrice(token: string, calculationInput: any) {
  return fetcher('/pricing/calculate', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(calculationInput),
  });
}

export async function adminCreateRate(token: string, rateData: any) {
  return fetcher('/pricing/rates', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(rateData),
  });
}

export async function adminGetLeads(token: string) {
  return fetcher('/leads', {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function adminGetSyncJobs(token: string) {
  return fetcher('/sheets/jobs', {
    headers: { Authorization: `Bearer ${token}` },
  });
}

// ------------------------------------------
// Admin Customer Management APIs
// ------------------------------------------

export async function adminGetCustomers(
  token: string,
  query: { status?: string; search?: string; page?: number; limit?: number } = {}
) {
  const params = new URLSearchParams();
  if (query.status) params.append('status', query.status);
  if (query.search) params.append('search', query.search);
  if (query.page) params.append('page', query.page.toString());
  if (query.limit) params.append('limit', query.limit.toString());

  return fetcher(`/customers/admin?${params.toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function adminGetCustomerById(token: string, id: string) {
  return fetcher(`/customers/admin/${id}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function adminApproveCustomer(token: string, id: string) {
  return fetcher(`/customers/admin/${id}/approve`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function adminRejectCustomer(token: string, id: string, reason: string) {
  return fetcher(`/customers/admin/${id}/reject`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ reason }),
  });
}

export async function adminSuspendCustomer(token: string, id: string, reason: string) {
  return fetcher(`/customers/admin/${id}/suspend`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ reason }),
  });
}

export async function adminGetNotifications(token: string, isRead?: boolean) {
  const params = new URLSearchParams();
  if (typeof isRead === 'boolean') params.append('isRead', isRead.toString());

  return fetcher(`/notifications?${params.toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function adminMarkNotificationRead(token: string, id: string) {
  return fetcher(`/notifications/${id}/read`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function adminGetUnreadNotificationCount(token: string) {
  return fetcher('/notifications/unread-count', {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function adminMarkAllNotificationsRead(token: string) {
  return fetcher('/notifications/mark-all-read', {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
  });
}

// ------------------------------------------
// Customer Portal APIs
// ------------------------------------------

export async function customerRegister(data: any) {
  return fetcher('/customers/register', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function customerVerifyToken(token: string) {
  return fetcher(`/customers/verify-token?token=${encodeURIComponent(token)}`);
}

export async function customerSetupPassword(payload: { token: string; password: string; confirmPassword: string }) {
  return fetcher('/customers/setup-password', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function customerLogin(credentials: { identifier: string; password: string }) {
  const res = await fetcher('/customers/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  });
  if (typeof window !== 'undefined' && res?.data) {
    const cid = res.data.id || res.data._id;
    if (cid) {
      import('./pdfCache')
        .then(({ pdfCache }) => pdfCache.setActiveCustomer(String(cid)))
        .catch(() => {});
    }
  }
  return res;
}

export async function customerRefreshToken() {
  return fetcher('/customers/refresh', {
    method: 'POST',
  });
}

export async function customerLogout() {
  let cachedCustomerId: string | undefined;
  if (typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem('bookify_customer_data');
      if (raw) {
        const parsed = JSON.parse(raw);
        cachedCustomerId = parsed?.id || parsed?._id;
      }
    } catch {}
  }
  try {
    await fetcher('/customers/logout', {
      method: 'POST',
    });
  } catch {
    // Ignore network error on logout
  } finally {
    if (typeof window !== 'undefined') {
      try {
        const { pdfCache } = await import('./pdfCache');
        await pdfCache.invalidateOnLogout(cachedCustomerId);
      } catch {}
      localStorage.removeItem('bookify_customer_data');
      window.location.replace('/customer/login');
    }
  }
}

export async function customerGetProfile(token?: string) {
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  return fetcher('/customers/me', { headers });
}

export async function customerBookParcel(token: string | undefined, bookingData: any) {
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  return fetcher('/customers/bookings', {
    method: 'POST',
    headers,
    body: JSON.stringify(bookingData),
  });
}

export async function customerGetBookings(
  token?: string,
  query: { page?: number; limit?: number; status?: string; search?: string } = {}
) {
  const params = new URLSearchParams();
  if (query.page) params.append('page', query.page.toString());
  if (query.limit) params.append('limit', query.limit.toString());
  if (query.status) params.append('status', query.status);
  if (query.search) params.append('search', query.search);

  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  return fetcher(`/customers/bookings?${params.toString()}`, {
    headers,
  });
}

export async function customerGetTodayBookings(token?: string, date?: string) {
  const params = new URLSearchParams();
  if (date) params.append('date', date);

  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  return fetcher(`/customers/bookings/today?${params.toString()}`, {
    headers,
  });
}

export async function customerGetBookingById(token: string | undefined, id: string) {
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  return fetcher(`/customers/bookings/${id}`, {
    headers,
  });
}

export async function customerUpdateProfileAddress(addressData: {
  addressLine1: string;
  addressLine2?: string;
  landmark?: string;
  city: string;
  state: string;
  pincode: string;
}) {
  return fetcher('/customers/address', {
    method: 'PATCH',
    body: JSON.stringify(addressData),
  });
}

export async function customerUploadBusinessLogo(payload: {
  fileName: string;
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp';
  dataBase64: string;
}) {
  return fetcher('/customers/business-logo', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function customerUpdateBusinessProfile(payload: {
  businessName?: string;
  businessLogoUrl?: string;
  clearLogo?: boolean;
}) {
  return fetcher('/customers/business-profile', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function customerFetchBookingPdfBlob(id: string): Promise<Blob> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';
  const res = await fetch(`${apiUrl}/customers/bookings/${encodeURIComponent(id)}/pdf`, {
    credentials: 'include',
  });
  if (!res.ok) {
    const errJson = await res.json().catch(() => null);
    throw new Error(errJson?.error || `Failed to download PDF (${res.status})`);
  }
  return res.blob();
}

export async function customerFetchBulkPdfBlob(date?: string): Promise<Blob> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';
  const params = new URLSearchParams();
  if (date) params.append('date', date);
  const res = await fetch(`${apiUrl}/customers/bookings/export/pdf?${params.toString()}`, {
    credentials: 'include',
  });
  if (!res.ok) {
    const errJson = await res.json().catch(() => null);
    throw new Error(errJson?.error || `Failed to download bulk PDF (${res.status})`);
  }
  return res.blob();
}

export function resolveApiAssetUrl(relativeOrAbsoluteUrl?: string): string {
  if (!relativeOrAbsoluteUrl) return '';
  if (/^https?:\/\//i.test(relativeOrAbsoluteUrl) || relativeOrAbsoluteUrl.startsWith('data:')) {
    return relativeOrAbsoluteUrl;
  }
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';
  const origin = apiUrl.replace(/\/api\/v1\/?$/, '');
  return `${origin}${relativeOrAbsoluteUrl.startsWith('/') ? '' : '/'}${relativeOrAbsoluteUrl}`;
}

// =========================================================================
// INDIA POST TARIFF & CONSIGNMENT TRACKING APIs
// =========================================================================

export type IndiaPostRetailService = 'DOMESTIC_LETTER' | 'DOMESTIC_PARCEL' | 'SPEED_POST';

export interface IndiaPostTariffQuote {
  service: string;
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

export interface IndiaPostTrackingEventDto {
  date: string | null;
  time: string | null;
  office: string | null;
  officeId: string | null;
  event: string;
  remarks: string | null;
  rts: boolean;
}

export interface IndiaPostConsignmentTrackingDto {
  articleNumber: string;
  bookedAt: string | null;
  bookedOn: string | null;
  originPincode: string | null;
  destinationPincode: string | null;
  tariff: number | null;
  articleType: string | null;
  deliveryLocation: string | null;
  deliveryConfirmedOn: string | null;
  deliveryStatus: string;
  hasRts: boolean;
  events: IndiaPostTrackingEventDto[];
}

export interface IndiaPostBulkTrackingDto {
  requestedCount: number;
  validCount: number;
  invalidArticles: string[];
  duplicateCount: number;
  results: IndiaPostConsignmentTrackingDto[];
  missingArticles: string[];
}

export async function calculateIndiaPostRetailTariff(payload: {
  service: IndiaPostRetailService;
  weightGrams: number;
  sourcePincode: string;
  destinationPincode: string;
  lengthCm?: number;
  widthCm?: number;
  heightCm?: number;
  insuranceValue?: number;
  pod?: boolean;
}): Promise<{ success: boolean; data: IndiaPostTariffQuote }> {
  return fetcher('/india-post/tariffs/retail', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function adminCalculateIndiaPostBusinessTariff(
  token: string,
  payload: {
    weightGrams: number;
    sourcePincode: string;
    destinationPincode: string;
    lengthCm?: number;
    widthCm?: number;
    heightCm?: number;
    insuranceValue?: number;
  }
): Promise<{ success: boolean; data: IndiaPostTariffQuote }> {
  return fetcher('/india-post/tariffs/business', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ service: 'BUSINESS_PARCEL', ...payload }),
  });
}

export async function customerTrackConsignment(
  articleNumber: string
): Promise<{ success: boolean; data: IndiaPostConsignmentTrackingDto }> {
  return fetcher(`/tracking/customer/${encodeURIComponent(articleNumber.trim().toUpperCase())}`);
}

export async function adminTrackConsignment(
  token: string,
  articleNumber: string
): Promise<{ success: boolean; data: IndiaPostConsignmentTrackingDto }> {
  return fetcher(`/tracking/admin/${encodeURIComponent(articleNumber.trim().toUpperCase())}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function adminBulkTrackConsignments(
  token: string,
  articles: string[]
): Promise<{ success: boolean; data: IndiaPostBulkTrackingDto }> {
  return fetcher('/tracking/admin/bulk', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ articles }),
  });
}


