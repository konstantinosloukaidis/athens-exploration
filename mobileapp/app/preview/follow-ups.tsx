import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import OptionalFollowUpsScreen from '../../src/features/expeditionPreview/OptionalFollowUpsScreen';
import {
  previewFollowUps,
  previewLocations,
  previewThreads,
  type PreviewFollowUpId,
} from '../../src/features/expeditionPreview/previewData';
import { useExpeditionPreviewStore } from '../../src/stores/expeditionPreviewStore';

export default function ExpeditionPreviewFollowUpsRoute() {
  const router = useRouter();
  const params = useLocalSearchParams<{ followUpId?: PreviewFollowUpId }>();
  const started = useExpeditionPreviewStore((state) => state.started);
  const finished = useExpeditionPreviewStore((state) => state.finished);
  const completedLocationIds = useExpeditionPreviewStore((state) => state.completedLocationIds);
  const followUpAnswers = useExpeditionPreviewStore((state) => state.followUpAnswers);
  const answerFollowUp = useExpeditionPreviewStore((state) => state.answerFollowUp);
  const totalLocations = previewThreads.reduce((total, thread) => total + thread.locationIds.length, 0);
  const unlockedFollowUpIds = Object.values(previewLocations)
    .flatMap((location) => (
      location.followUpId && completedLocationIds.includes(location.id) ? [location.followUpId] : []
    ));
  const followUpId = unlockedFollowUpIds.includes(params.followUpId as PreviewFollowUpId)
    ? params.followUpId as PreviewFollowUpId
    : unlockedFollowUpIds.find((id) => followUpAnswers[id] === undefined);
  const destination = completedLocationIds.length === totalLocations ? '/preview/finish' : '/preview/threads';

  if (!started) return <Redirect href="/preview/lobby" />;
  if (finished) return <Redirect href="/lobbies" />;
  if (!followUpId) return <Redirect href={destination} />;

  const item = previewFollowUps[followUpId];
  const answered = followUpAnswers[followUpId] !== undefined;
  return (
    <OptionalFollowUpsScreen
      followUp={item}
      selectedOptionIndex={followUpAnswers[followUpId]}
      answered={answered}
      correctOptionIndex={item.correctOptionIndex}
      onSelectOption={(index) => {
        answerFollowUp(followUpId, index);
      }}
      onContinueLocationPlay={() => router.replace(destination)}
      onSkip={() => {
        if (!answered) router.replace(destination);
      }}
    />
  );
}
