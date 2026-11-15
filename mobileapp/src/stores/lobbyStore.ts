import { create } from 'zustand';
import type { PreparedGame } from '../models/game';
import type { LobbyDetails } from '../models/lobby';

type LobbyState = {
  details: LobbyDetails | null;
  game: PreparedGame | null;
  setActiveLobby(details: LobbyDetails, game: PreparedGame | null): void;
  updateDetails(details: LobbyDetails): void;
  clear(): void;
};

export const useLobbyStore = create<LobbyState>((set) => ({
  details: null,
  game: null,
  setActiveLobby: (details, game) => set({ details, game }),
  updateDetails: (details) => set({ details }),
  clear: () => set({ details: null, game: null }),
}));
