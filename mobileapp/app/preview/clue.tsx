import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import ThreadDetailScreen from '../../src/features/expeditionPreview/ThreadDetailScreen';
import {
  getCurrentLocationId,
  previewLocations,
  previewThreads,
  type PreviewFollowUpId,
  type PreviewLocationId,
} from '../../src/features/expeditionPreview/previewData';
import { useExpeditionPreviewStore } from '../../src/stores/expeditionPreviewStore';

export default function ExpeditionPreviewClueRoute() {
  const router = useRouter();
  const params = useLocalSearchParams<{ locationId?: PreviewLocationId }>();
  const started = useExpeditionPreviewStore((state) => state.started);
  const finished = useExpeditionPreviewStore((state) => state.finished);
  const activeThreadId = useExpeditionPreviewStore((state) => state.activeThreadId);
  const completedLocationIds = useExpeditionPreviewStore((state) => state.completedLocationIds);
  const simulateArrival = useExpeditionPreviewStore((state) => state.simulateArrival);
  const currentLocationId = getCurrentLocationId(activeThreadId, completedLocationIds);
  const requestedLocationId = params.locationId;
  const requestedLocation = requestedLocationId && previewLocations[requestedLocationId];
  const thread = previewThreads.find(({ id }) => id === activeThreadId);
  const totalLocations = previewThreads.reduce((total, item) => total + item.locationIds.length, 0);
  const hasCompletedRequestedLocation = !!requestedLocationId && completedLocationIds.includes(requestedLocationId);
  const location = (() => {
    if (!requestedLocationId) {
      return currentLocationId ? previewLocations[currentLocationId] : undefined;
    }
    if (!requestedLocation || requestedLocation.threadId !== activeThreadId) return undefined;
    if (requestedLocationId === currentLocationId || hasCompletedRequestedLocation) return requestedLocation;
    return undefined;
  })();

  if (!started) return <Redirect href="/preview/lobby" />;
  if (finished) return <Redirect href="/lobbies" />;
  if (!location || !thread) {
    return <Redirect href={completedLocationIds.length === totalLocations ? '/preview/finish' : '/preview/threads'} />;
  }

  const continueAfterArrival = (locationId: PreviewLocationId, followUpId?: PreviewFollowUpId) => {
    const current = useExpeditionPreviewStore.getState();
    if (!current.completedLocationIds.includes(locationId)) return;
    if (current.completedLocationIds.length === totalLocations) {
      router.replace('/preview/finish');
    } else if (followUpId && current.followUpAnswers[followUpId] === undefined) {
      router.replace(`/preview/follow-ups?followUpId=${followUpId}`);
    } else {
      router.replace('/preview/threads');
    }
  };
  const completed = completedLocationIds.includes(location.id);
  const questionNumber = thread.locationIds.indexOf(location.id) + 1;

  return (
    <ThreadDetailScreen
      location={location}
      questionNumber={questionNumber}
      questionCount={thread.locationIds.length}
      completed={completed}
      onSimulateArrival={() => {
        simulateArrival(location.id);
      }}
      onBack={() => {
        continueAfterArrival(location.id, location.followUpId);
      }}
    />
  );
}
