import type { LobbyMode } from '../models/lobby';
import type { PreparedGame } from '../models/game';
import type { HttpClient } from './client';

export class GamesApi {
  constructor(private readonly client: HttpClient) {}

  list(mode: LobbyMode): Promise<PreparedGame[]> {
    const query = new URLSearchParams({ mode });
    return this.client.get<PreparedGame[]>(`/api/games?${query}`);
  }

  details(id: string): Promise<PreparedGame> {
    return this.client.get<PreparedGame>(`/api/games/${encodeURIComponent(id)}`);
  }
}
