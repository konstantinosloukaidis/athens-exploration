import { Redirect, useRouter } from 'expo-router';
import ThreadSelectionOverviewScreen from '../../src/features/expeditionPreview/ThreadSelectionOverviewScreen';
import { getCurrentLocationId, previewThreads } from '../../src/features/expeditionPreview/previewData';
import { useExpeditionPreviewStore } from '../../src/stores/expeditionPreviewStore';

export default function ExpeditionPreviewThreadsRoute() {
  const router = useRouter();
  const started = useExpeditionPreviewStore((state) => state.started);
  const finished = useExpeditionPreviewStore((state) => state.finished);
  const activeThreadId = useExpeditionPreviewStore((state) => state.activeThreadId);
  const completedLocationIds = useExpeditionPreviewStore((state) => state.completedLocationIds);
  const selectThread = useExpeditionPreviewStore((state) => state.selectThread);

  if (!started) return <Redirect href="/preview/lobby" />;
  if (finished) return <Redirect href="/lobbies" />;

  return (
    <ThreadSelectionOverviewScreen
      activeThreadId={activeThreadId}
      threads={previewThreads}
      completedLocationIds={completedLocationIds}
      onSelectThread={selectThread}
      onContinue={() => {
        const locationId = getCurrentLocationId(activeThreadId, completedLocationIds);
        if (locationId) router.replace(`/preview/clue?locationId=${locationId}`);
      }}
    />
  );
}
