export type LobbyMode = 'city' | 'museum';

export type LobbySummary = {
  id: string;
  title: string;
  status: 'waiting' | 'inRoute';
  playerCount: number;
  capacity: number;
  isGameMaster: boolean;
};
