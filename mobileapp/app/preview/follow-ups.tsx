import { Redirect, useRouter } from 'expo-router';
import OptionalFollowUpsScreen from '../../src/features/expeditionPreview/OptionalFollowUpsScreen';
import { previewFollowUps, previewLocations, previewThreads } from '../../src/features/expeditionPreview/previewData';
import { useExpeditionPreviewStore } from '../../src/stores/expeditionPreviewStore';

export default function ExpeditionPreviewFollowUpsRoute() {
  const router = useRouter();
  const started = useExpeditionPreviewStore((state) => state.started);
  const finished = useExpeditionPreviewStore((state) => state.finished);
  const completedLocationIds = useExpeditionPreviewStore((state) => state.completedLocationIds);
  const followUpAnswers = useExpeditionPreviewStore((state) => state.followUpAnswers);
  const answerFollowUp = useExpeditionPreviewStore((state) => state.answerFollowUp);
  const totalLocations = previewThreads.reduce((total, thread) => total + thread.locationIds.length, 0);
  const followUp = Object.values(previewLocations)
    .flatMap((location) => (
      location.followUpId && completedLocationIds.includes(location.id) ? [location.followUpId] : []
    ))
    .find((id) => followUpAnswers[id] === undefined);
  const destination = completedLocationIds.length === totalLocations ? '/preview/finish' : '/preview/threads';

  if (!started) return <Redirect href="/preview/lobby" />;
  if (finished) return <Redirect href="/lobbies" />;
  if (!followUp) return <Redirect href={destination} />;

  const item = previewFollowUps[followUp];
  return (
    <OptionalFollowUpsScreen
      followUp={item}
      selectedOptionIndex={followUpAnswers[followUp]}
      answered={followUpAnswers[followUp] !== undefined}
      correctOptionIndex={item.correctOptionIndex}
      onSelectOption={(index) => {
        answerFollowUp(followUp, index);
        if (useExpeditionPreviewStore.getState().followUpAnswers[followUp] !== undefined) {
          router.push(destination);
        }
      }}
      onContinueLocationPlay={() => router.push(destination)}
      onSkip={() => router.push(destination)}
    />
  );
}
