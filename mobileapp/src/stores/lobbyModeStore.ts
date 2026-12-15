import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import type { LobbyMode } from '../models/lobby';

export const LOBBY_MODE_STORAGE_KEY = 'athens-exploration.lobby-mode';

type LobbyModeState = {
  mode: LobbyMode;
  refreshVersion: number;
  setMode(mode: LobbyMode): void;
  refreshLobbies(): void;
};

export function parseLobbyMode(value: unknown): LobbyMode | undefined {
  return value === 'city' || value === 'museum' ? value : undefined;
}

function createMemoryStorage(): StateStorage {
  const entries = new Map<string, string>();
  return {
    getItem: (name) => entries.get(name) ?? null,
    setItem: (name, value) => {
      entries.set(name, value);
    },
    removeItem: (name) => {
      entries.delete(name);
    },
  };
}

export function getLobbyModeStorage(): StateStorage {
  const memory = createMemoryStorage();
  const storage = (globalThis as { localStorage?: Partial<StateStorage> }).localStorage;
  if (
    !storage ||
    typeof storage.getItem !== 'function' ||
    typeof storage.setItem !== 'function' ||
    typeof storage.removeItem !== 'function'
  ) {
    return memory;
  }
  return {
    getItem: (name) => {
      try {
        return storage.getItem!(name);
      } catch {
        return memory.getItem(name);
      }
    },
    setItem: (name, value) => {
      try {
        storage.setItem!(name, value);
      } catch {
        memory.setItem(name, value);
      }
    },
    removeItem: (name) => {
      try {
        storage.removeItem!(name);
      } catch {
        memory.removeItem(name);
      }
    },
  };
}

export const useLobbyModeStore = create<LobbyModeState>()(
  persist(
    (set) => ({
      mode: 'city',
      refreshVersion: 0,
      setMode: (mode) => set({ mode: parseLobbyMode(mode) ?? 'city' }),
      refreshLobbies: () => set((state) => ({ refreshVersion: state.refreshVersion + 1 })),
    }),
    {
      name: LOBBY_MODE_STORAGE_KEY,
      storage: createJSONStorage(getLobbyModeStorage),
      partialize: (state) => ({ mode: state.mode }),
      merge: (persistedState, currentState) => {
        const persistedMode = parseLobbyMode(
          (persistedState as Partial<LobbyModeState> | undefined)?.mode,
        );
        return {
          ...currentState,
          mode: persistedMode ?? currentState.mode,
        };
      },
    },
  ),
);
