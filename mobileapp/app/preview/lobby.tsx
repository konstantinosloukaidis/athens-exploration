import { useRouter } from 'expo-router';
import ExpeditionPartyLobbyScreen from '../../src/features/expeditionPreview/ExpeditionPartyLobbyScreen';
import { useExpeditionPreviewStore } from '../../src/stores/expeditionPreviewStore';

export default function ExpeditionPreviewLobbyRoute() {
  const router = useRouter();
  const selfReady = useExpeditionPreviewStore((state) => state.selfReady);
  const partnerReady = useExpeditionPreviewStore((state) => state.partnerReady);
  const setSelfReady = useExpeditionPreviewStore((state) => state.setSelfReady);
  const simulatePartnerReady = useExpeditionPreviewStore((state) => state.simulatePartnerReady);
  const start = useExpeditionPreviewStore((state) => state.start);

  return (
    <ExpeditionPartyLobbyScreen
      selfReady={selfReady}
      partnerReady={partnerReady}
      onSetSelfReady={setSelfReady}
      onSimulatePartnerReady={simulatePartnerReady}
      onStart={() => {
        start();
        if (useExpeditionPreviewStore.getState().started) router.push('/preview/threads');
      }}
    />
  );
}
