import { useRouter } from 'expo-router';
import ModeSelectionScreen from '../src/features/modes/ModeSelectionScreen';

export default function Index() {
  const router = useRouter();

  return (
    <ModeSelectionScreen
      onSelectMode={(mode) =>
        router.push({ pathname: '/lobbies/[mode]', params: { mode } })
      }
    />
  );
}
