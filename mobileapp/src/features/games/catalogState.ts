import type { GameId } from '../../models/game';

type CatalogAction = {
  type: 'toggle' | 'expand';
  id: GameId;
};

export function catalogReducer(expandedIds: GameId[], action: CatalogAction): GameId[] {
  const expanded = expandedIds.includes(action.id);
  if (action.type === 'toggle' && expanded) return expandedIds.filter((id) => id !== action.id);
  return expanded ? expandedIds : [...expandedIds, action.id];
}
