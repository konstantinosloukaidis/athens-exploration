import { create } from 'zustand';
import type { LobbyDetails } from '../models/lobby';

type LobbyState = {
  details: LobbyDetails | null;
  setDetails(details: LobbyDetails | null): void;
};

export const useLobbyStore = create<LobbyState>((set) => ({
  details: null,
  setDetails: (details) => set({ details }),
}));
