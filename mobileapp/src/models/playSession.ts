export type ExpeditionThread = {
  position: number;
  totalLocations: number;
  completedLocations: number;
};

export type ExpeditionLocation = {
  id: number;
  threadPosition: number;
  position: number;
  clue: string;
  completed: boolean;
  explanation?: string | null;
};

export type ExpeditionFollowUp = {
  id: number;
  locationId: number;
  prompt: string;
  options: { position: number; text: string }[];
  selectedOptionPosition: number | null;
  correctOptionPosition: number | null;
  explanation: string | null;
};

export type PlaySessionDetails = {
  id: number;
  lobbyId: number;
  title: string;
  status: 'playing' | 'completed' | 'finished' | 'expired';
  deadline: string;
  durationMinutes: number;
  activeThreadPosition: number;
  currentLocationId: number | null;
  threads: ExpeditionThread[];
  locations: ExpeditionLocation[];
  followUps: ExpeditionFollowUp[];
};
