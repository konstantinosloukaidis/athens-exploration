import { create } from 'zustand';
import type { GameId } from '../models/game';

type GameSetupState = {
  selectedGameId: GameId;
  selectGame(gameId: GameId): void;
};

export const useGameSetupStore = create<GameSetupState>((set) => ({
  selectedGameId: 'plaka',
  selectGame: (selectedGameId) => set({ selectedGameId }),
}));
