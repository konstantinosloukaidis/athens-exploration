import { HttpClient } from './client';
import { useAuthStore } from '../stores/authStore';
import { useGameSetupStore } from '../stores/gameSetupStore';
import { useLobbyModeStore } from '../stores/lobbyModeStore';

let client: HttpClient | undefined;

export function getSessionClient(): HttpClient {
  return client ??= new HttpClient(undefined, {
    capture: () => useAuthStore.getState().revision,
    notify: (revision) => {
      const state = useAuthStore.getState();
      if (state.revision !== revision || state.status !== 'authenticated' || !state.account) return;
      useGameSetupStore.setState({ selectedGameId: null });
      useLobbyModeStore.setState({ mode: 'city', refreshVersion: 0 });
      state.setSession(null, 'anonymous');
    },
  });
}
