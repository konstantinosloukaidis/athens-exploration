import type { HttpClient } from './client';
import type { LobbyDetails, LobbyMode, LobbySummary } from '../models/lobby';

export type CreateLobbyRequest = {
  gameId: number;
  version: number;
  followUpsEnabled: boolean;
};

export class LobbiesApi {
  constructor(private readonly client: HttpClient) {}

  list(mode: LobbyMode): Promise<LobbySummary[]> {
    const query = new URLSearchParams({ mode });
    return this.client.get<LobbySummary[]>(`/api/lobbies?${query}`);
  }

  create(input: CreateLobbyRequest): Promise<LobbyDetails> {
    return this.client.request('/api/lobbies', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    }).then((response) => response.json());
  }

  join(invitationToken: string): Promise<LobbyDetails> {
    return this.client.request('/api/lobbies/join', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ invitationToken }),
    }).then((response) => response.json());
  }
}
