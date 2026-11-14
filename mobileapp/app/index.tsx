import { useRouter } from 'expo-router';
import { useLobbyModeStore } from '../src/stores/lobbyModeStore';
import ModeSelectionScreen from '../src/features/modes/ModeSelectionScreen';

export default function Index() {
  const router = useRouter();
  const setMode = useLobbyModeStore((state) => state.setMode);

  return (
    <ModeSelectionScreen
      onSelectMode={(mode) => {
        setMode(mode);
        router.push('/lobbies');
      }}
    />
  );
}
