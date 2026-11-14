import type { GamePreview } from '../../models/game';

// TODO: Delete these design-preview fixtures when backend data is connected.
export const gameCatalogPreviews = [
  { id: 'acropolis', image: require('../../../assets/games/acropolis.jpg') },
  { id: 'plaka', image: require('../../../assets/games/plaka.jpg') },
  { id: 'agora', image: require('../../../assets/games/agora.jpg') },
] as const satisfies readonly GamePreview[];

export function findGamePreview(id: unknown): GamePreview | undefined {
  return gameCatalogPreviews.find((game) => game.id === id);
}
