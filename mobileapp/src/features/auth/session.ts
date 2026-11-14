import { AuthApi } from '../../api/auth';
import { ApiError } from '../../api/client';
import { getSessionClient } from '../../api/sessionClient';
import { useAuthStore } from '../../stores/authStore';
import { useGameSetupStore } from '../../stores/gameSetupStore';
import { useLobbyModeStore } from '../../stores/lobbyModeStore';

function invalidateSession(revision: number): void {
  const state = useAuthStore.getState();
  if (state.revision !== revision) return;
  if (state.status === 'authenticated' && state.account) {
    useGameSetupStore.setState({ selectedGameId: null });
    useLobbyModeStore.setState({ mode: 'city', refreshVersion: 0 });
  }
  state.setSession(null, 'anonymous');
}

export async function signIn(email: string, password: string): Promise<void> {
  const revision = useAuthStore.getState().revision;
  const auth = new AuthApi(getSessionClient());
  await auth.login(email.trim(), password);
  if (useAuthStore.getState().revision !== revision) return;
  try {
    const account = await auth.currentAccount();
    const state = useAuthStore.getState();
    if (state.revision === revision) state.setSession(account, 'authenticated');
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) invalidateSession(revision);
    throw error;
  }
}

export async function signOut(): Promise<void> {
  const revision = useAuthStore.getState().revision;
  try {
    await new AuthApi(getSessionClient()).logout();
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) invalidateSession(revision);
    throw error;
  }
  invalidateSession(revision);
}
