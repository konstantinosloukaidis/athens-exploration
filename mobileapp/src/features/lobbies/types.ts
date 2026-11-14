export type LobbyMode = 'city' | 'museum';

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
