import type { HttpClient } from './client';
import type { AccountSummary } from '../models/account';

export class AdminApi {
  constructor(private readonly client: HttpClient) {}

  listAccounts(): Promise<AccountSummary[]> {
    return this.client.get<AccountSummary[]>('/api/admin/accounts');
  }
}
