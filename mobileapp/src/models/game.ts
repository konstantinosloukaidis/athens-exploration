export type GameId = number;

export type PreparedCitySettings = {
  durationMinutes: number;
  playerCapacity: number;
  threadCount: number;
  locationsPerThread: number[];
  maxActiveThreads: number;
  optionalFollowUpsUnscored: boolean;
  teamCount: number;
  playersPerTeam: number;
};

export type PreparedMuseumSettings = {
  durationMinutes: number;
  playerCapacity: number;
  questionCount: number;
  teamCount: number;
  playersPerTeam: number;
};

type PreparedGameBase = {
  id: GameId;
  version: number;
  title: string;
  description: string;
  demo: boolean;
  premium: boolean;
};

export type PreparedCityGame = PreparedGameBase & {
  mode: 'city';
  settings: PreparedCitySettings;
};

export type PreparedMuseumGame = PreparedGameBase & {
  mode: 'museum';
  settings: PreparedMuseumSettings;
};

export type PreparedGame = PreparedCityGame | PreparedMuseumGame;
