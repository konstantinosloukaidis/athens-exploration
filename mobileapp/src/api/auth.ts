import type { HttpClient } from './client';
import type { Account } from '../models/account';

export class AuthApi {
  constructor(private readonly client: HttpClient) {}

  async login(email: string, password: string): Promise<void> {
    await this.client.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ email, password }).toString(),
    });
  }

  currentAccount(): Promise<Account> {
    return this.client.get<Account>('/api/auth/me');
  }

  async logout(): Promise<void> {
    await this.client.request('/api/auth/logout', { method: 'POST' });
  }
}
