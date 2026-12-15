import type { HttpClient } from './client';
import type { InvitationDetails, LobbyDetails, LobbyMode, LobbySummary } from '../models/lobby';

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

  async join(invitationToken: string): Promise<LobbyDetails> {
    const response = await this.client.request('/api/lobbies/join', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({invitationToken}),
    });
    return await response.json();
  }

  details(lobbyId: number): Promise<LobbyDetails> {
    return this.client.get<LobbyDetails>(`/api/lobbies/${lobbyId}`);
  }

  invitation(lobbyId: number): Promise<InvitationDetails> {
    return this.client.get<InvitationDetails>(`/api/lobbies/${lobbyId}/invitation`);
  }

  async setReadiness(lobbyId: number, ready: boolean): Promise<LobbyDetails> {
    const response = await this.client.request(`/api/lobbies/readiness`, {
      method: 'PUT',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({lobbyId, ready}),
    });
    return await response.json();
  }

  async start(lobbyId: number): Promise<LobbyDetails> {
    const response = await this.client.request(`/api/lobbies/start`, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({lobbyId}),
    });
    return await response.json();
  }
}
