export type LobbyMode = 'city' | 'museum';

export type LobbySummary = {
  id: number;
  title: string;
  status: 'waiting' | 'inRoute' | 'finished';
  playerCount: number;
  capacity: number;
  isGameMaster: boolean;
};

export type LobbyDetails = {
  id: number;
  game: {
    id: number;
    version: number;
    mode: LobbyMode;
    title: string;
  } | null;
  status: string;
  capacity: number;
  playerCount: number;
  followUpsEnabled: boolean | null;
  everyoneReady: boolean;
  participants: {
    accountId: number;
    gameMaster: boolean;
    ready: boolean;
    teamNumber: number;
  }[];
  playSessionId: number | null;
  startedAt: string | null;
  deadline: string | null;
};

export type InvitationDetails = {
  lobbyId: number;
  invitationToken: string;
};
