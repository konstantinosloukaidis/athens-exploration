import type { HttpClient } from './client';
import type { LobbyMode, LobbySummary } from '../models/lobby';

export class LobbiesApi {
  constructor(private readonly client: HttpClient) {}

  list(mode: LobbyMode): Promise<LobbySummary[]> {
    const query = new URLSearchParams({ mode });
    return this.client.get<LobbySummary[]>(`/api/lobbies?${query}`);
  }
}
