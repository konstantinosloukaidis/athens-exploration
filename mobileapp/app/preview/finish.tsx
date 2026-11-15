import { Redirect, useRouter } from 'expo-router';
import AllLocationsCompletedScreen from '../../src/features/expeditionPreview/AllLocationsCompletedScreen';
import { previewFollowUps, previewLocations, previewThreads } from '../../src/features/expeditionPreview/previewData';
import { useExpeditionPreviewStore } from '../../src/stores/expeditionPreviewStore';

export default function ExpeditionPreviewFinishRoute() {
  const router = useRouter();
  const started = useExpeditionPreviewStore((state) => state.started);
  const completedLocationIds = useExpeditionPreviewStore((state) => state.completedLocationIds);
  const followUpAnswers = useExpeditionPreviewStore((state) => state.followUpAnswers);
  const finish = useExpeditionPreviewStore((state) => state.finish);
  const totalLocationCount = previewThreads.reduce((total, thread) => total + thread.locationIds.length, 0);
  const hasUnansweredFollowUp = Object.values(previewLocations).some(
    (location) => location.followUpId
      && completedLocationIds.includes(location.id)
      && followUpAnswers[location.followUpId] === undefined
      && previewFollowUps[location.followUpId] !== undefined,
  );

  if (!started) return <Redirect href="/preview/lobby" />;
  if (completedLocationIds.length !== totalLocationCount) return <Redirect href="/preview/threads" />;

  return (
    <AllLocationsCompletedScreen
      completedLocationCount={completedLocationIds.length}
      totalLocationCount={totalLocationCount}
      sessionCapMinutes={30}
      followUpsAvailable={hasUnansweredFollowUp}
      onOpenFollowUps={() => {
        if (hasUnansweredFollowUp) router.replace('/preview/follow-ups');
      }}
      onFinish={() => {
        finish();
        if (useExpeditionPreviewStore.getState().finished) router.replace('/lobbies');
      }}
    />
  );
}
