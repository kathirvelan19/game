import { GameState, Player, GameStatus, PlayerRole, Clue } from '../types';
import { LOCAL_STORAGE_GAME_PREFIX, LOCAL_STORAGE_SESSION_KEY, WORDS, MAX_ROUNDS } from '../constants';
import { v4 as uuidv4 } from 'uuid';

interface SessionData {
  gameId: string | null;
  playerId: string | null;
}

export const gameSyncService = {
  // --- Session Management ---
  loadSession(): SessionData {
    const sessionStr = localStorage.getItem(LOCAL_STORAGE_SESSION_KEY);
    return sessionStr ? JSON.parse(sessionStr) : { gameId: null, playerId: null };
  },

  saveSession(session: SessionData) {
    localStorage.setItem(LOCAL_STORAGE_SESSION_KEY, JSON.stringify(session));
  },

  clearSession() {
    localStorage.removeItem(LOCAL_STORAGE_SESSION_KEY);
  },

  // --- Game State Management ---
  getGameKey(gameId: string): string {
    return `${LOCAL_STORAGE_GAME_PREFIX}${gameId}`;
  },

  loadGame(gameId: string): GameState | null {
    const gameStr = localStorage.getItem(this.getGameKey(gameId));
    return gameStr ? JSON.parse(gameStr) : null;
  },

  saveGame(game: GameState) {
    localStorage.setItem(this.getGameKey(game.id), JSON.stringify(game));
    // Dispatch a custom event to notify other tabs (in case StorageEvent doesn't trigger reliably for same-origin changes in all browsers/environments)
    window.dispatchEvent(new CustomEvent('mindMeldGameUpdate', { detail: game }));
  },

  // --- Game Actions ---
  createGame(playerName: string): { gameId: string; playerId: string; initialState: GameState } {
    const gameId = uuidv4().slice(0, 6).toUpperCase();
    const playerId = uuidv4();
    const newPlayer: Player = {
      id: playerId,
      name: playerName,
      isHost: true,
      teamId: 'A', // Default team for host
      role: PlayerRole.Host,
    };

    const initialState: GameState = {
      id: gameId,
      status: GameStatus.Lobby,
      players: [newPlayer],
      currentRound: 0,
      secretWord: '',
      clues: [],
      mergedClue: '',
      guesserGuess: '',
      scoreTeamA: 0,
      scoreTeamB: 0,
      roundMessage: 'Waiting for players to join...',
      currentGuesserId: null,
      currentClueGiverIds: [],
    };

    this.saveGame(initialState);
    this.saveSession({ gameId, playerId });
    return { gameId, playerId, initialState };
  },

  joinGame(gameId: string, playerName: string): { player: Player; initialState: GameState } | null {
    const game = this.loadGame(gameId);
    if (!game) {
      throw new Error('Game not found.');
    }

    // Check if player already exists
    const existingPlayer = game.players.find(p => p.name === playerName);
    if (existingPlayer) {
      this.saveSession({ gameId, playerId: existingPlayer.id });
      return { player: existingPlayer, initialState: game };
    }

    const playerId = uuidv4();
    const newPlayer: Player = {
      id: playerId,
      name: playerName,
      isHost: false,
      teamId: game.players.length % 2 === 0 ? 'A' : 'B', // Auto-assign teams
      role: PlayerRole.Observer,
    };

    game.players.push(newPlayer);
    this.saveGame(game);
    this.saveSession({ gameId, playerId });
    return { player: newPlayer, initialState: game };
  },

  updateGame(gameId: string, updateFn: (gameState: GameState) => GameState): GameState | null {
    const game = this.loadGame(gameId);
    if (game) {
      const updatedGame = updateFn(game);
      this.saveGame(updatedGame);
      return updatedGame;
    }
    return null;
  },

  // --- Game Logic ---
  startGame(gameId: string): GameState | null {
    return this.updateGame(gameId, (game) => {
      if (game.players.length < 2) { // Minimum 2 players to start
        throw new Error("Need at least 2 players to start the game.");
      }
      game.status = GameStatus.ClueGiving;
      game.currentRound = 1;
      this.assignRolesForRound(game);
      game.roundMessage = `Round ${game.currentRound}: Clue Givers, submit your clues for "${game.secretWord}"!`;
      return game;
    });
  },

  assignRolesForRound(game: GameState) {
    const allPlayers = [...game.players];
    // Rotate guesser role
    const currentGuesserIndex = allPlayers.findIndex(p => p.id === game.currentGuesserId);
    const nextGuesserIndex = (currentGuesserIndex + 1) % allPlayers.length;
    game.currentGuesserId = allPlayers[nextGuesserIndex].id;

    // Select a random secret word
    game.secretWord = WORDS[Math.floor(Math.random() * WORDS.length)];
    game.clues = [];
    game.mergedClue = '';
    game.guesserGuess = '';

    // Assign roles for the new round
    game.players = game.players.map(p => {
      p.hasSubmittedClue = false;
      p.hasGuessed = false;
      if (p.id === game.currentGuesserId) {
        p.role = PlayerRole.Guesser;
      } else {
        p.role = PlayerRole.ClueGiver;
      }
      return p;
    });

    game.currentClueGiverIds = game.players
      .filter(p => p.role === PlayerRole.ClueGiver)
      .map(p => p.id);
  },

  submitClue(gameId: string, playerId: string, clue: string): GameState | null {
    return this.updateGame(gameId, (game) => {
      if (game.status !== GameStatus.ClueGiving) {
        throw new Error("Cannot submit clue, not in clue giving phase.");
      }
      const player = game.players.find(p => p.id === playerId);
      if (player && !player.hasSubmittedClue) {
        game.clues.push({ playerId, clue });
        player.hasSubmittedClue = true;
      }
      return game;
    });
  },

  submitGuess(gameId: string, playerId: string, guess: string): GameState | null {
    return this.updateGame(gameId, (game) => {
      if (game.status !== GameStatus.Guessing) {
        throw new Error("Cannot submit guess, not in guessing phase.");
      }
      const player = game.players.find(p => p.id === playerId);
      if (player && player.id === game.currentGuesserId && !player.hasGuessed) {
        game.guesserGuess = guess;
        player.hasGuessed = true;
      }
      return game;
    });
  },

  endRound(gameId: string, guessCorrect: boolean): GameState | null {
    return this.updateGame(gameId, (game) => {
      game.status = GameStatus.RoundEnd;
      const guesser = game.players.find(p => p.id === game.currentGuesserId);
      const clueGiversCount = game.clues.length;

      if (guessCorrect) {
        game.roundMessage = `Correct! The word was "${game.secretWord}".`;
        if (guesser?.teamId === 'A') {
          game.scoreTeamA += (clueGiversCount > 0 ? clueGiversCount : 1); // Score based on number of clue givers
        } else if (guesser?.teamId === 'B') {
          game.scoreTeamB += (clueGiversCount > 0 ? clueGiversCount : 1);
        }
      } else {
        game.roundMessage = `Incorrect! The word was "${game.secretWord}".`;
      }

      return game;
    });
  },

  startNextRound(gameId: string): GameState | null {
    return this.updateGame(gameId, (game) => {
      game.currentRound++;
      if (game.currentRound > MAX_ROUNDS) {
        game.status = GameStatus.GameOver;
        game.roundMessage = "Game Over!";
      } else {
        game.status = GameStatus.ClueGiving;
        this.assignRolesForRound(game);
        game.roundMessage = `Round ${game.currentRound}: Clue Givers, submit your clues for "${game.secretWord}"!`;
      }
      return game;
    });
  },

  resetGame(gameId: string): GameState | null {
    const session = this.loadSession();
    if (!session.playerId) {
      throw new Error("Cannot reset game without a player session.");
    }
    const hostPlayer = {
      id: session.playerId,
      name: gameId, // Use gameId temporarily for player name here
      isHost: true,
      teamId: 'A',
      role: PlayerRole.Host,
    };
     const initialState: GameState = {
      id: gameId,
      status: GameStatus.Lobby,
      players: [hostPlayer],
      currentRound: 0,
      secretWord: '',
      clues: [],
      mergedClue: '',
      guesserGuess: '',
      scoreTeamA: 0,
      scoreTeamB: 0,
      roundMessage: 'Waiting for players to join...',
      currentGuesserId: null,
      currentClueGiverIds: [],
    };
    this.saveGame(initialState);
    return initialState;
  }
};
