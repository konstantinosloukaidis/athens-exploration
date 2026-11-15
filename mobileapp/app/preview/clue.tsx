import { Redirect, useRouter } from 'expo-router';
import ThreadDetailScreen from '../../src/features/expeditionPreview/ThreadDetailScreen';
import {
  getCurrentLocationId,
  previewLocations,
  previewThreads,
} from '../../src/features/expeditionPreview/previewData';
import { useExpeditionPreviewStore } from '../../src/stores/expeditionPreviewStore';

export default function ExpeditionPreviewClueRoute() {
  const router = useRouter();
  const started = useExpeditionPreviewStore((state) => state.started);
  const finished = useExpeditionPreviewStore((state) => state.finished);
  const activeThreadId = useExpeditionPreviewStore((state) => state.activeThreadId);
  const completedLocationIds = useExpeditionPreviewStore((state) => state.completedLocationIds);
  const simulateArrival = useExpeditionPreviewStore((state) => state.simulateArrival);
  const locationId = getCurrentLocationId(activeThreadId, completedLocationIds);
  const location = locationId && previewLocations[locationId];
  const thread = previewThreads.find(({ id }) => id === activeThreadId);
  const totalLocations = previewThreads.reduce((total, item) => total + item.locationIds.length, 0);

  if (!started) return <Redirect href="/preview/lobby" />;
  if (finished) return <Redirect href="/lobbies" />;
  if (!location || !thread) {
    return <Redirect href={completedLocationIds.length === totalLocations ? '/preview/finish' : '/preview/threads'} />;
  }

  const continueAfterArrival = () => {
    const current = useExpeditionPreviewStore.getState();
    const followUpId = location.followUpId;
    if (!current.completedLocationIds.includes(location.id)) {
      router.push('/preview/threads');
    } else if (followUpId && current.followUpAnswers[followUpId] === undefined) {
      router.push('/preview/follow-ups');
    } else if (current.completedLocationIds.length === totalLocations) {
      router.push('/preview/finish');
    } else {
      router.push('/preview/threads');
    }
  };

  return (
    <ThreadDetailScreen
      location={location}
      questionNumber={thread.locationIds.filter((id) => completedLocationIds.includes(id)).length + 1}
      questionCount={thread.locationIds.length}
      completed={false}
      onSimulateArrival={() => {
        simulateArrival(location.id);
        continueAfterArrival();
      }}
      onBack={continueAfterArrival}
    />
  );
}
