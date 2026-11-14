import { create } from 'zustand';
import type { LobbyMode } from '../models/lobby';

type LobbyModeState = {
  mode: LobbyMode;
  refreshVersion: number;
  setMode(mode: LobbyMode): void;
  refreshLobbies(): void;
};

export const useLobbyModeStore = create<LobbyModeState>((set) => ({
  mode: 'city',
  refreshVersion: 0,
  setMode: (mode) => set({ mode }),
  refreshLobbies: () => set((state) => ({ refreshVersion: state.refreshVersion + 1 })),
}));
