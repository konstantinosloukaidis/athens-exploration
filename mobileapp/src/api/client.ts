type CsrfToken = {
  token: string;
  headerName: string;
  parameterName: string;
};

type UnauthorizedObserver = {
  capture(): number;
  notify(revision: number): void;
};

export class ApiError extends Error {
  readonly detail?: string;

  constructor(readonly status: number, detail?: string, readonly code?: string) {
    const normalizedDetail = detail?.trim() || undefined;
    super(normalizedDetail || `Athens API request failed (${status})`);
    this.name = 'ApiError';
    this.detail = normalizedDetail;
  }
}

function parseProblem(problem: unknown, status: number): { code?: string; detail?: string } {
  if (!problem || typeof problem !== 'object' || Array.isArray(problem)) return {};
  const record = problem as Record<string, unknown>;
  const code = typeof record.code === 'string' && record.code.trim() ? record.code.trim() : undefined;
  const rawDetail = typeof record.detail === 'string' && record.detail.trim() ? record.detail.trim() : undefined;
  const detail = rawDetail && (code !== undefined || status < 500) ? rawDetail : undefined;
  return { code, detail };
}

export class HttpClient {
  private readonly baseUrl: string;

  constructor(
    baseUrl = process.env.EXPO_PUBLIC_API_BASE_URL,
    private readonly unauthorized?: UnauthorizedObserver,
  ) {
    if (!baseUrl) {
      throw new Error('Set EXPO_PUBLIC_API_BASE_URL to the backend URL');
    }

    const url = new URL(baseUrl);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
      throw new Error('EXPO_PUBLIC_API_BASE_URL must be an HTTP(S) URL without credentials or query parameters');
    }
    this.baseUrl = baseUrl.replace(/\/+$/, '');
  }

  async get<T>(path: string, options: Omit<RequestInit, 'method' | 'body'> = {}): Promise<T> {
    const response = await this.request(path, { ...options, method: 'GET' });
    return response.json();
  }

  async request(path: string, options: RequestInit = {}): Promise<Response> {
    const method = (options.method ?? 'GET').toUpperCase();
    const revision = this.unauthorized?.capture();
    const headers = new Headers(options.headers);
    if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
      const csrf = await this.get<CsrfToken>('/api/auth/csrf', { signal: options.signal });
      headers.set(csrf.headerName, csrf.token);
    }

    const response = await fetch(`${this.baseUrl}${path}`, {
      ...options,
      method,
      credentials: 'include',
      headers,
    });
    if (!response.ok) {
      if (
        response.status === 401
        && path !== '/api/auth/login'
        && path !== '/api/auth/csrf'
        && revision !== undefined
      ) this.unauthorized?.notify(revision);
      const problem = await response.json().catch(() => null);
      const { code, detail } = parseProblem(problem, response.status);
      throw new ApiError(response.status, detail, code);
    }
    return response;
  }
}
