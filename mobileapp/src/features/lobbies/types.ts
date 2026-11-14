export type { LobbyMode } from '../../models/lobby';

export type LobbyPreview = {
  id: string;
  title: string;
  status: 'inRoute' | 'waiting' | 'slotOpen';
  playerCount: number;
  capacity: number;
  isGameMaster: boolean;
  availability?: 'fullParty' | 'awaitingHost';
  inviteCode?: string;
};
