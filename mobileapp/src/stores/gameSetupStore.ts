import { create } from 'zustand';
import type { GameId } from '../models/game';

type GameSetupState = {
  selectedGameId: GameId | null;
  selectGame(gameId: GameId): void;
};

export const useGameSetupStore = create<GameSetupState>((set) => ({
  selectedGameId: null,
  selectGame: (selectedGameId) => set({ selectedGameId }),
}));
