import { Redirect, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiError } from '../../src/api/client';
import { PlaySessionsApi } from '../../src/api/playSessions';
import { getSessionClient } from '../../src/api/sessionClient';
import ExpeditionPage from '../../src/features/expedition/ExpeditionPage';
import FollowUpsScreen from '../../src/features/expedition/FollowUpsScreen';
import type { PlaySessionDetails } from '../../src/models/playSession';

export default function FollowUpsRoute() {
  const { sessionId, locationId } = useLocalSearchParams<{ sessionId?: string; locationId?: string }>();
  const id = typeof sessionId === 'string' && /^[1-9][0-9]*$/.test(sessionId) ? Number(sessionId) : undefined;
  const validId = id !== undefined && Number.isSafeInteger(id);
  const router = useRouter();
  const { t } = useTranslation();
  const api = useMemo(() => new PlaySessionsApi(getSessionClient()), []);
  const [session, setSession] = useState<PlaySessionDetails | null>(null);
  const [questionId, setQuestionId] = useState<number>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();
  const questions = session?.followUps.filter((item) => !locationId || item.locationId === Number(locationId)) ?? [];
  const question = questions.find((item) => item.id === questionId)
    ?? questions.find((item) => item.selectedOptionPosition === null)
    ?? questions[0];
  const destination = session?.status === 'playing' ? '/play/threads' : '/play/finish';

  const request = useCallback(async (action: () => Promise<PlaySessionDetails>) => {
    setLoading(true);
    setError(undefined);
    try {
      setSession(await action());
    } catch (failure) {
      setError(failure instanceof ApiError
        ? failure.detail || t('api.requestFailed', { status: failure.status })
        : t('api.networkFailed'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useFocusEffect(useCallback(() => {
    if (validId && id !== undefined) void request(() => api.details(id));
  }, [validId, id, api, request]));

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
      onRetry={() => request(() => api.details(id))}
      onBack={leave}
    >
      {question && (
        <FollowUpsScreen
          question={question}
          loading={loading}
          onAnswer={(position) => {
            setQuestionId(question.id);
            void request(() => api.answerFollowUp(id, question.id, position));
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
