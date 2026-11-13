const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

async function fetcher(endpoint: string, options: RequestInit = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  const response = await fetch(url, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const errorMsg = data?.error || data?.message || `Request failed with status ${response.status}`;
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

export async function adminGetBookings(token: string, query: { status?: string; search?: string; page?: number } = {}) {
  const params = new URLSearchParams();
  if (query.status) params.append('status', query.status);
  if (query.search) params.append('search', query.search);
  if (query.page) params.append('page', query.page.toString());

  return fetcher(`/bookings?${params.toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function adminUpdateBookingStatus(
  token: string,
  bookingId: string,
  update: { status: string; notes?: string; assignedCarrier?: string; carrierTrackingNumber?: string }
) {
  return fetcher(`/bookings/${bookingId}/status`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(update),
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

