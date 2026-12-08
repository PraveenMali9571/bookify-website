import { ENV } from '../../config/env.js';
import type { IndiaPostLoginResponse } from './india-post.types.js';

export type IndiaPostErrorCode =
  | 'INTEGRATION_DISABLED'
  | 'MISSING_CREDENTIALS'
  | 'AUTH_FAILED'
  | 'PROVIDER_TIMEOUT'
  | 'PROVIDER_RATE_LIMITED'
  | 'PROVIDER_UNAVAILABLE'
  | 'PROVIDER_BAD_RESPONSE'
  | 'PROVIDER_REJECTED';

export class IndiaPostApiError extends Error {
  constructor(
    public readonly code: IndiaPostErrorCode,
    message: string,
    public readonly statusCode: number = 502
  ) {
    super(message);
    this.name = 'IndiaPostApiError';
  }
}

export interface IndiaPostClientConfig {
  baseUrl?: string;
  username?: string;
  password?: string;
  enabled?: boolean;
  timeoutMs?: number;
  fetchFn?: typeof fetch;
  nowFn?: () => number;
}

const DEFAULT_EXPIRES_IN_SECONDS = 900; // 15 minutes per India Post guide
const TOKEN_RENEWAL_BUFFER_MS = 60_000; // Renew 60s before expiry

/**
 * Shared backend-only client for India Post External Integration APIs.
 * Manages login token caching, early renewal, concurrent auth deduplication,
 * bounded timeouts, retries, and secret redaction.
 */
export class IndiaPostClient {
  private readonly baseUrl: string;
  private readonly username: string;
  private readonly password: string;
  private readonly enabled: boolean;
  private readonly timeoutMs: number;
  private readonly fetchFn: typeof fetch;
  private readonly nowFn: () => number;

  private cachedToken: string | null = null;
  private tokenExpiresAtMs = 0;
  private inFlightLogin: Promise<string> | null = null;

  constructor(config: IndiaPostClientConfig = {}) {
    this.baseUrl = (config.baseUrl ?? ENV.INDIA_POST_BASE_URL).replace(/\/+$/, '');
    this.username = config.username ?? ENV.INDIA_POST_USERNAME;
    this.password = config.password ?? ENV.INDIA_POST_PASSWORD;
    this.enabled = config.enabled ?? ENV.ENABLE_INDIA_POST_INTEGRATION;
    this.timeoutMs = config.timeoutMs ?? ENV.INDIA_POST_TIMEOUT_MS;
    this.fetchFn = config.fetchFn ?? fetch;
    this.nowFn = config.nowFn ?? (() => Date.now());
  }

  isConfigured(): boolean {
    return Boolean(this.enabled && this.baseUrl && this.username && this.password);
  }

  clearTokenCache(): void {
    this.cachedToken = null;
    this.tokenExpiresAtMs = 0;
  }

  private assertReady(): void {
    if (!this.enabled) {
      throw new IndiaPostApiError(
        'INTEGRATION_DISABLED',
        'India Post integration is currently disabled.',
        503
      );
    }
    if (!this.baseUrl || !this.username || !this.password) {
      throw new IndiaPostApiError(
        'MISSING_CREDENTIALS',
        'India Post provider credentials are not configured on the server.',
        503
      );
    }
  }

  private redactSecrets(text: string): string {
    let sanitized = text || '';
    for (const secret of [this.username, this.password, this.cachedToken]) {
      if (secret && secret.length >= 3) {
        sanitized = sanitized.split(secret).join('[REDACTED]');
      }
    }
    return sanitized;
  }

  private async fetchWithTimeout(url: string, init: RequestInit): Promise<Response> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      return await this.fetchFn(url, { ...init, signal: controller.signal });
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        throw new IndiaPostApiError(
          'PROVIDER_TIMEOUT',
          'India Post service timed out. Please try again.',
          504
        );
      }
      throw new IndiaPostApiError(
        'PROVIDER_UNAVAILABLE',
        'Unable to reach India Post service.',
        502
      );
    } finally {
      clearTimeout(timer);
    }
  }

  async getAccessToken(): Promise<string> {
    this.assertReady();

    const now = this.nowFn();
    if (this.cachedToken && now < this.tokenExpiresAtMs - TOKEN_RENEWAL_BUFFER_MS) {
      return this.cachedToken;
    }

    if (this.inFlightLogin) {
      return this.inFlightLogin;
    }

    this.inFlightLogin = this.authenticate().finally(() => {
      this.inFlightLogin = null;
    });

    return this.inFlightLogin;
  }

  private async authenticate(): Promise<string> {
    const loginUrl = `${this.baseUrl}/v1/access/login`;
    const response = await this.fetchWithTimeout(loginUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: this.username,
        password: this.password,
      }),
    });

    let payload: IndiaPostLoginResponse | null = null;
    try {
      payload = (await response.json()) as IndiaPostLoginResponse;
    } catch {
      payload = null;
    }

    if (!response.ok || !payload?.success || !payload.data?.access_token) {
      this.clearTokenCache();
      const rawMsg = payload?.message ? this.redactSecrets(payload.message) : '';
      const safeDetail = rawMsg ? ` (${rawMsg})` : '';
      throw new IndiaPostApiError(
        'AUTH_FAILED',
        `India Post authentication failed${safeDetail}.`,
        502
      );
    }

    const expiresInSec =
      typeof payload.data.expires_in === 'number' && payload.data.expires_in > 0
        ? payload.data.expires_in
        : DEFAULT_EXPIRES_IN_SECONDS;

    this.cachedToken = payload.data.access_token;
    this.tokenExpiresAtMs = this.nowFn() + expiresInSec * 1000;
    return this.cachedToken;
  }

  async request<T>(
    path: string,
    options: {
      method?: 'GET' | 'POST';
      query?: Record<string, string | number | undefined>;
      body?: unknown;
    } = {}
  ): Promise<T> {
    this.assertReady();
    const method = options.method ?? 'GET';

    // Ensure path is relative and cannot override base host
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    const url = new URL(`${this.baseUrl}${cleanPath}`);
    if (options.query) {
      for (const [k, v] of Object.entries(options.query)) {
        if (v !== undefined && v !== '') {
          url.searchParams.set(k, String(v));
        }
      }
    }

    const executeOnce = async (): Promise<{ res: Response; raw: string }> => {
      const token = await this.getAccessToken();
      const headers: Record<string, string> = {
        Authorization: `Bearer ${token}`,
      };
      let bodyStr: string | undefined;
      if (options.body !== undefined) {
        headers['Content-Type'] = 'application/json';
        bodyStr = JSON.stringify(options.body);
      }
      const res = await this.fetchWithTimeout(url.toString(), {
        method,
        headers,
        body: bodyStr,
      });
      const raw = await res.text().catch(() => '');
      return { res, raw };
    };

    let attempt = await executeOnce();

    // Retry once on 401 after clearing cached token
    if (attempt.res.status === 401) {
      this.clearTokenCache();
      attempt = await executeOnce();
    } else if (method === 'GET' && attempt.res.status >= 500) {
      // Bounded single retry for idempotent GET on transient 5xx
      attempt = await executeOnce();
    }

    if (attempt.res.status === 429) {
      throw new IndiaPostApiError(
        'PROVIDER_RATE_LIMITED',
        'India Post service is temporarily rate-limiting requests. Please retry shortly.',
        429
      );
    }

    let parsed: any = null;
    if (attempt.raw) {
      try {
        parsed = JSON.parse(attempt.raw);
      } catch {
        parsed = null;
      }
    }

    if (!attempt.res.ok) {
      const providerMsg =
        typeof parsed?.message === 'string' && parsed.message
          ? this.redactSecrets(parsed.message)
          : `India Post request failed with status ${attempt.res.status}.`;
      throw new IndiaPostApiError(
        attempt.res.status >= 500 ? 'PROVIDER_UNAVAILABLE' : 'PROVIDER_REJECTED',
        providerMsg,
        attempt.res.status >= 500 ? 502 : 400
      );
    }

    if (!parsed || typeof parsed !== 'object') {
      throw new IndiaPostApiError(
        'PROVIDER_BAD_RESPONSE',
        'Received an invalid response from India Post.',
        502
      );
    }

    return parsed as T;
  }
}

export const indiaPostClient = new IndiaPostClient();
