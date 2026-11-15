export type PreviewThreadId = 'thread-a' | 'thread-b';
export type PreviewLocationId = 'a-location-1' | 'a-location-2' | 'b-location-1';
export type PreviewFollowUpId = 'follow-up-a1';

export type PreviewThread = {
  id: PreviewThreadId;
  titleKey: string;
  locationIds: PreviewLocationId[];
};

export type PreviewLocation = {
  id: PreviewLocationId;
  threadId: PreviewThreadId;
  titleKey: string;
  clueKey: string;
  followUpId?: PreviewFollowUpId;
};

export type PreviewFollowUp = {
  id: PreviewFollowUpId;
  questionKey: string;
  optionKeys: string[];
  correctOptionIndex: number;
};

export const previewThreads: PreviewThread[] = [
  { id: 'thread-a', titleKey: 'expeditionPreview.content.threadA', locationIds: ['a-location-1', 'a-location-2'] },
  { id: 'thread-b', titleKey: 'expeditionPreview.content.threadB', locationIds: ['b-location-1'] },
];

export const previewLocations: Record<PreviewLocationId, PreviewLocation> = {
  'a-location-1': {
    id: 'a-location-1',
    threadId: 'thread-a',
    titleKey: 'expeditionPreview.content.locationA1',
    clueKey: 'expeditionPreview.content.clueA1',
    followUpId: 'follow-up-a1',
  },
  'a-location-2': {
    id: 'a-location-2',
    threadId: 'thread-a',
    titleKey: 'expeditionPreview.content.locationA2',
    clueKey: 'expeditionPreview.content.clueA2',
  },
  'b-location-1': {
    id: 'b-location-1',
    threadId: 'thread-b',
    titleKey: 'expeditionPreview.content.locationB1',
    clueKey: 'expeditionPreview.content.clueB1',
  },
};

export const previewFollowUps: Record<PreviewFollowUpId, PreviewFollowUp> = {
  'follow-up-a1': {
    id: 'follow-up-a1',
    questionKey: 'expeditionPreview.content.followUpQuestion',
    optionKeys: [
      'expeditionPreview.content.optionSophocles',
      'expeditionPreview.content.optionHomer',
      'expeditionPreview.content.optionHerodotus',
    ],
    correctOptionIndex: 0,
  },
};

export function getCurrentLocationId(
  threadId: PreviewThreadId,
  completedLocationIds: PreviewLocationId[],
): PreviewLocationId | undefined {
  const thread = previewThreads.find(({ id }) => id === threadId);
  return thread?.locationIds.find((id) => !completedLocationIds.includes(id));
}
