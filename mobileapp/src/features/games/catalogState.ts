export type CatalogState = {
  selectedId: string;
  expandedIds: string[];
};

type CatalogAction = {
  type: 'toggle' | 'select';
  id: string;
};

export function catalogReducer(state: CatalogState, action: CatalogAction): CatalogState {
  const expanded = state.expandedIds.includes(action.id);
  if (action.type === 'toggle') {
    return {
      ...state,
      expandedIds: expanded
        ? state.expandedIds.filter((id) => id !== action.id)
        : [...state.expandedIds, action.id],
    };
  }
  return {
    selectedId: action.id,
    expandedIds: expanded ? state.expandedIds : [...state.expandedIds, action.id],
  };
}
