import { Redirect, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import ExpeditionPage from '../../src/features/expedition/ExpeditionPage';
import FollowUpsScreen from '../../src/features/expedition/FollowUpsScreen';
import { usePlaySessionController } from '../../src/features/expedition/usePlaySessionController';

export default function FollowUpsRoute() {
  const { sessionId, locationId } = useLocalSearchParams<{ sessionId?: string; locationId?: string }>();
  const id = typeof sessionId === 'string' && /^[1-9][0-9]*$/.test(sessionId) ? Number(sessionId) : undefined;
  const validId = id !== undefined && Number.isSafeInteger(id);
  const router = useRouter();
  const { t } = useTranslation();
  const [questionId, setQuestionId] = useState<number>();
  const {
    session,
    loading,
    error,
    offline,
    superseded,
    countdown,
    locked,
    run,
    load,
    takeover,
  } = usePlaySessionController(id ?? 0, validId);
  const questions = session?.followUps.filter((item) => !locationId || item.locationId === Number(locationId)) ?? [];
  const question = questions.find((item) => item.id === questionId)
    ?? questions.find((item) => item.selectedOptionPosition === null)
    ?? questions[0];
  const destination = session?.status === 'playing' ? '/play/threads' : '/play/finish';

  useFocusEffect(useCallback(() => {
    if (validId) void load();
  }, [validId, load]));

  if (!validId || id === undefined) return <Redirect href="/lobbies" />;
  if (session?.status === 'finished' || session?.status === 'expired' || session && !question) {
    return <Redirect href={{ pathname: destination, params: { sessionId: id } }} />;
  }

  const leave = () => router.replace({ pathname: destination, params: { sessionId: id } });
  return (
    <ExpeditionPage
      title={t('expedition.followUps.title')}
      loading={loading}
      error={error}
      countdown={countdown.formatted}
      expired={countdown.expired}
      offline={offline}
      superseded={superseded}
      onRetry={load}
      onTakeover={takeover}
      onBack={leave}
    >
      {question && (
        <FollowUpsScreen
          question={question}
          loading={loading}
          locked={locked}
          onAnswer={(position) => {
            setQuestionId(question.id);
            void run((client) => client.answerFollowUp(id, question.id, position));
          }}
          onContinue={() => {
            const next = questions.find((item) => item.id !== question.id && item.selectedOptionPosition === null);
            if (next) setQuestionId(next.id);
            else leave();
          }}
          onSkip={leave}
        />
      )}
    </ExpeditionPage>
  );
}
