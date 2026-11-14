export type Account = {
  id: string;
  email: string;
};

type CsrfToken = {
  token: string;
  headerName: string;
  parameterName: string;
};

export class ApiError extends Error {
  constructor(readonly status: number) {
    super(`Athens API request failed (${status})`);
  }
}

export class AthensApi {
  private readonly baseUrl: string;

  constructor(baseUrl = process.env.EXPO_PUBLIC_API_BASE_URL) {
    if (!baseUrl) {
      throw new Error('Set EXPO_PUBLIC_API_BASE_URL to the backend URL');
    }

    const url = new URL(baseUrl);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
      throw new Error('EXPO_PUBLIC_API_BASE_URL must be an HTTP(S) URL without credentials or query parameters');
    }
    this.baseUrl = baseUrl.replace(/\/+$/, '');
  }

  async login(email: string, password: string): Promise<void> {
    const csrf = await this.getCsrfToken();
    const response = await fetch(`${this.baseUrl}/api/auth/login`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        [csrf.headerName]: csrf.token,
      },
      body: new URLSearchParams({ email, password }).toString(),
    });
    if (!response.ok) {
      throw new ApiError(response.status);
    }
  }

  async currentAccount(): Promise<Account> {
    return this.request<Account>('/api/auth/me');
  }

  async logout(): Promise<void> {
    const csrf = await this.getCsrfToken();
    const response = await fetch(`${this.baseUrl}/api/auth/logout`, {
      method: 'POST',
      credentials: 'include',
      headers: { [csrf.headerName]: csrf.token },
    });
    if (!response.ok) {
      throw new ApiError(response.status);
    }
  }

  private async getCsrfToken(): Promise<CsrfToken> {
    const response = await fetch(`${this.baseUrl}/api/auth/csrf`, { credentials: 'include' });
    if (!response.ok) {
      throw new ApiError(response.status);
    }
    return (await response.json()) as CsrfToken;
  }

  private async request<T>(path: string): Promise<T> {
    const response = await fetch(`${this.baseUrl}${path}`, { credentials: 'include' });
    if (!response.ok) {
      throw new ApiError(response.status);
    }
    return (await response.json()) as T;
  }
}
