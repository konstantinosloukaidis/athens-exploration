export type LobbyMode = 'city' | 'museum';

export type LobbySummary = {
  id: string;
  title: string;
  status: 'waiting' | 'inRoute';
  playerCount: number;
  capacity: number;
  isGameMaster: boolean;
};

export type LobbyDetails = {
  id: string;
  game: {
    id: string;
    version: number;
    mode: LobbyMode;
    title: string;
  };
  status: string;
  capacity: number;
  playerCount: number;
  followUpsEnabled: boolean | null;
  everyoneReady: boolean;
  participants: {
    accountId: string;
    gameMaster: boolean;
    ready: boolean;
    teamNumber: number;
  }[];
  playSessionId: string | null;
  startedAt: string | null;
  deadline: string | null;
};
