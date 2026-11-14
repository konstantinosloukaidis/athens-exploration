// TODO: Delete these design-preview fixtures when backend data is connected.
import type { LobbyPreview } from './types';

export const cityLobbyPreviews: LobbyPreview[] = [
  {
    id: 'city-acropolis',
    title: 'Acropolis Circuit',
    status: 'inRoute',
    playerCount: 2,
    capacity: 2,
    isGameMaster: true,
    availability: 'fullParty',
    inviteCode: 'AKR-94',
  },
  {
    id: 'city-plaka',
    title: 'Plaka Secrets & Anafiotika',
    status: 'waiting',
    playerCount: 1,
    capacity: 2,
    isGameMaster: false,
    availability: 'awaitingHost',
    inviteCode: 'PLK-22',
  },
];

export const museumLobbyPreviews: LobbyPreview[] = [
  {
    id: 'museum-acropolis',
    title: 'Acropolis Museum Quest',
    status: 'slotOpen',
    playerCount: 1,
    capacity: 2,
    isGameMaster: true,
    inviteCode: 'MSM-401',
  },
];

export const emptyLobbyPreviews: LobbyPreview[] = [];
