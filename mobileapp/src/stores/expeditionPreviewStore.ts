import { create } from 'zustand';
import {
  getCurrentLocationId,
  previewFollowUps,
  previewLocations,
  previewThreads,
  type PreviewFollowUpId,
  type PreviewLocationId,
  type PreviewThreadId,
} from '../features/expeditionPreview/previewData';

type PreviewState = {
  selfReady: boolean;
  partnerReady: boolean;
  started: boolean;
  activeThreadId: PreviewThreadId;
  completedLocationIds: PreviewLocationId[];
  followUpAnswers: Partial<Record<PreviewFollowUpId, number>>;
  finished: boolean;
  setSelfReady(ready: boolean): void;
  simulatePartnerReady(): void;
  start(): void;
  selectThread(id: PreviewThreadId): void;
  simulateArrival(id: PreviewLocationId): void;
  answerFollowUp(id: PreviewFollowUpId, optionIndex: number): void;
  finish(): void;
  reset(): void;
};

const createInitialState = () => ({
  selfReady: false,
  partnerReady: false,
  started: false,
  activeThreadId: 'thread-a' as const,
  completedLocationIds: [] as PreviewLocationId[],
  followUpAnswers: {} as Partial<Record<PreviewFollowUpId, number>>,
  finished: false,
});

export const useExpeditionPreviewStore = create<PreviewState>((set, get) => ({
  ...createInitialState(),
  setSelfReady: (selfReady) => {
    if (!get().started) set({ selfReady });
  },
  simulatePartnerReady: () => {
    if (!get().started) set({ partnerReady: true });
  },
  start: () => {
    const { selfReady, partnerReady, started } = get();
    if (!started && selfReady && partnerReady) set({ started: true });
  },
  selectThread: (activeThreadId) => {
    const state = get();
    if (state.started && getCurrentLocationId(activeThreadId, state.completedLocationIds)) {
      set({ activeThreadId });
    }
  },
  simulateArrival: (id) => {
    const state = get();
    if (
      state.started
      && getCurrentLocationId(state.activeThreadId, state.completedLocationIds) === id
    ) {
      set({ completedLocationIds: [...state.completedLocationIds, id] });
    }
  },
  answerFollowUp: (id, optionIndex) => {
    const state = get();
    const followUp = previewFollowUps[id];
    const unlocked = Object.values(previewLocations).some(
      (location) => location.followUpId === id && state.completedLocationIds.includes(location.id),
    );
    if (
      state.started
      && !state.finished
      && unlocked
      && followUp
      && optionIndex >= 0
      && optionIndex < followUp.optionKeys.length
      && state.followUpAnswers[id] === undefined
    ) {
      set({ followUpAnswers: { ...state.followUpAnswers, [id]: optionIndex } });
    }
  },
  finish: () => {
    const state = get();
    if (state.started && state.completedLocationIds.length === previewThreads.reduce(
      (total, thread) => total + thread.locationIds.length,
      0,
    )) {
      set({ finished: true });
    }
  },
  reset: () => set(createInitialState()),
}));
