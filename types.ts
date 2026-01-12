export enum GameStatus {
  Lobby = 'Lobby',
  PlayerSetup = 'PlayerSetup',
  ClueGiving = 'ClueGiving',
  Guessing = 'Guessing',
  RoundEnd = 'RoundEnd',
  GameOver = 'GameOver',
}

export enum PlayerRole {
  Host = 'Host',
  Guesser = 'Guesser',
  ClueGiver = 'ClueGiver',
  Observer = 'Observer', // Not active in the current round
}

export interface Player {
  id: string;
  name: string;
  isHost: boolean;
  teamId: string; // 'A' or 'B'
  role: PlayerRole; // Guesser, ClueGiver, Observer
  hasSubmittedClue?: boolean; // For clue givers
  hasGuessed?: boolean; // For guesser
}

export interface Clue {
  playerId: string;
  clue: string;
}

export interface GameState {
  id: string; // Unique game code
  status: GameStatus;
  players: Player[];
  currentRound: number;
  secretWord: string;
  clues: Clue[]; // Individual clues submitted by clue givers
  mergedClue: string; // AI-generated merged clue
  guesserGuess: string;
  scoreTeamA: number;
  scoreTeamB: number;
  roundMessage: string; // Message to display for the current round
  currentGuesserId: string | null;
  currentClueGiverIds: string[];
}
