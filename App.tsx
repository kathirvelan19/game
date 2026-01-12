import React, { useState, useEffect, useCallback, useRef } from 'react';
import { GameState, Player, GameStatus, PlayerRole } from './types';
import { gameSyncService } from './services/gameSyncService';
import { geminiService } from './services/geminiService';
import LobbyScreen from './components/LobbyScreen';
import PlayerSetupScreen from './components/PlayerSetupScreen';
import GameScreen from './components/GameScreen';
import MessageBar from './components/MessageBar';

interface Session {
  gameId: string | null;
  playerId: string | null;
}

const App: React.FC = () => {
  const [session, setSession] = useState<Session>(gameSyncService.loadSession());
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [currentPlayer, setCurrentPlayer] = useState<Player | null>(null);
  const [playerRole, setPlayerRole] = useState<PlayerRole>(PlayerRole.Observer);
  const [isGeminiLoading, setIsGeminiLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [messageType, setMessageType] = useState<'info' | 'error' | 'success'>('info');

  const gameIdRef = useRef<string | null>(session.gameId);

  // Initialize game state on component mount or session change
  useEffect(() => {
    if (session.gameId && session.playerId) {
      const loadedGame = gameSyncService.loadGame(session.gameId);
      if (loadedGame) {
        setGameState(loadedGame);
        const player = loadedGame.players.find(p => p.id === session.playerId);
        setCurrentPlayer(player || null);
      } else {
        // Game not found, clear session
        gameSyncService.clearSession();
        setSession({ gameId: null, playerId: null });
        setMessage("Game not found. Please create or join a new game.");
        setMessageType('error');
      }
    }
  }, [session]);

  // Update player role when game state or current player changes
  useEffect(() => {
    if (gameState && currentPlayer) {
      const updatedPlayer = gameState.players.find(p => p.id === currentPlayer.id);
      if (updatedPlayer) {
        setCurrentPlayer(updatedPlayer); // Ensure current player object is always up-to-date from game state
        let role = PlayerRole.Observer;
        if (updatedPlayer.isHost) {
          role = PlayerRole.Host;
        }
        if (gameState.currentGuesserId === updatedPlayer.id) {
          role = PlayerRole.Guesser;
        } else if (gameState.currentClueGiverIds.includes(updatedPlayer.id)) {
          role = PlayerRole.ClueGiver;
        }
        setPlayerRole(role);
      }
    }
  }, [gameState, currentPlayer]);

  // Handle URL hash for joining games
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.slice(1);
      const params = new URLSearchParams(hash);
      const joinGameId = params.get('join');
      if (joinGameId && !session.gameId) {
        // Prompt user for name if not already in a game
        if (!session.playerId) {
          setMessage(`Enter your name to join game: ${joinGameId}`);
          setMessageType('info');
        }
      }
    };

    window.addEventListener('hashchange', handleHashChange);
    handleHashChange(); // Run on initial load
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [session.gameId, session.playerId]);


  // Effect for StorageEvent and CustomEvent to sync game state across tabs
  useEffect(() => {
    const handleStorageChange = (event: StorageEvent) => {
      if (gameIdRef.current && event.key === gameSyncService.getGameKey(gameIdRef.current)) {
        const updatedGame = event.newValue ? JSON.parse(event.newValue) : null;
        if (updatedGame) {
          setGameState(updatedGame);
        }
      }
    };

    const handleCustomGameUpdate = (event: Event) => {
      const customEvent = event as CustomEvent<GameState>;
      if (gameIdRef.current && customEvent.detail.id === gameIdRef.current) {
        setGameState(customEvent.detail);
      }
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('mindMeldGameUpdate', handleCustomGameUpdate);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('mindMeldGameUpdate', handleCustomGameUpdate);
    };
  }, []); // Empty dependency array means this runs once on mount. gameIdRef is used to avoid stale closure.

  // Game logic orchestrator effect
  useEffect(() => {
    const gameId = gameIdRef.current;
    if (!gameState || !gameId || !currentPlayer?.isHost || isGeminiLoading) return; // Only host orchestrates

    const checkAndAdvanceGame = async () => {
      if (gameState.status === GameStatus.ClueGiving) {
        const allCluesSubmitted = gameState.currentClueGiverIds.length > 0 && gameState.clues.length === gameState.currentClueGiverIds.length;
        if (allCluesSubmitted && !gameState.mergedClue) {
          setIsGeminiLoading(true);
          try {
            const cluesText = gameState.clues.map(c => c.clue);
            const mergedClue = await geminiService.mergeClues(gameState.secretWord, cluesText);
            setGameState((prev) => {
              if (!prev) return null;
              const updated = { ...prev, mergedClue, status: GameStatus.Guessing, roundMessage: "Guesser's turn!" };
              gameSyncService.saveGame(updated);
              return updated;
            });
            setMessage("Merged clue generated!");
            setMessageType('success');
          } catch (error) {
            setMessage(`Error generating merged clue: ${error instanceof Error ? error.message : String(error)}`);
            setMessageType('error');
            // Potentially reset state or allow retry
          } finally {
            setIsGeminiLoading(false);
          }
        }
      } else if (gameState.status === GameStatus.Guessing && gameState.guesserGuess) {
        setIsGeminiLoading(true); // For guess evaluation
        try {
          const isCorrect = await geminiService.evaluateGuess(gameState.secretWord, gameState.guesserGuess);
          setGameState((prev) => {
            if (!prev) return null;
            const updated = gameSyncService.endRound(gameId, isCorrect);
            if (!updated) return prev; // Should not happen
            return updated;
          });
          setMessage(isCorrect ? "Guess was correct!" : "Guess was incorrect.");
          setMessageType(isCorrect ? 'success' : 'error');
        } catch (error) {
          setMessage(`Error evaluating guess: ${error instanceof Error ? error.message : String(error)}`);
          setMessageType('error');
        } finally {
          setIsGeminiLoading(false);
        }
      }
    };
    checkAndAdvanceGame();
  }, [gameState, currentPlayer?.isHost, isGeminiLoading]); // eslint-disable-line react-hooks/exhaustive-deps


  const handleCreateGame = useCallback((playerName: string) => {
    try {
      const { gameId, playerId, initialState } = gameSyncService.createGame(playerName);
      gameIdRef.current = gameId; // Update ref for storage event listener
      setSession({ gameId, playerId });
      setGameState(initialState);
      setMessage("Game created! Share the code.");
      setMessageType('success');
    } catch (error) {
      setMessage(`Failed to create game: ${error instanceof Error ? error.message : String(error)}`);
      setMessageType('error');
    }
  }, []);

  const handleJoinGame = useCallback((gameId: string, playerName: string) => {
    try {
      const { player, initialState } = gameSyncService.joinGame(gameId, playerName);
      gameIdRef.current = gameId; // Update ref for storage event listener
      setSession({ gameId, playerId: player.id });
      setGameState(initialState);
      setMessage(`Joined game ${gameId}!`);
      setMessageType('success');
    } catch (error) {
      setMessage(`Failed to join game: ${error instanceof Error ? error.message : String(error)}`);
      setMessageType('error');
    }
  }, []);

  const handleStartGame = useCallback(() => {
    if (!session.gameId || !currentPlayer?.isHost) return;
    try {
      const updatedGame = gameSyncService.startGame(session.gameId);
      if (updatedGame) {
        setGameState(updatedGame);
        setMessage("Game started! Round 1 begins.");
        setMessageType('info');
      }
    } catch (error) {
      setMessage(`Error starting game: ${error instanceof Error ? error.message : String(error)}`);
      setMessageType('error');
    }
  }, [session.gameId, currentPlayer?.isHost]);

  const handleClueSubmit = useCallback((clue: string) => {
    if (!session.gameId || !session.playerId) return;
    try {
      const updatedGame = gameSyncService.submitClue(session.gameId, session.playerId, clue);
      if (updatedGame) {
        setGameState(updatedGame);
        setMessage("Clue submitted!");
        setMessageType('success');
      }
    } catch (error) {
      setMessage(`Error submitting clue: ${error instanceof Error ? error.message : String(error)}`);
      setMessageType('error');
    }
  }, [session.gameId, session.playerId]);

  const handleGuessSubmit = useCallback((guess: string) => {
    if (!session.gameId || !session.playerId) return;
    try {
      const updatedGame = gameSyncService.submitGuess(session.gameId, session.playerId, guess);
      if (updatedGame) {
        setGameState(updatedGame);
        setMessage("Guess submitted!");
        setMessageType('success');
      }
    } catch (error) {
      setMessage(`Error submitting guess: ${error instanceof Error ? error.message : String(error)}`);
      setMessageType('error');
    }
  }, [session.gameId, session.playerId]);

  const handleNextRound = useCallback(() => {
    if (!session.gameId || !currentPlayer?.isHost) return;
    try {
      const updatedGame = gameSyncService.startNextRound(session.gameId);
      if (updatedGame) {
        setGameState(updatedGame);
        setMessage(`Starting Round ${updatedGame.currentRound}!`);
        setMessageType('info');
      }
    } catch (error) {
      setMessage(`Error starting next round: ${error instanceof Error ? error.message : String(error)}`);
      setMessageType('error');
    }
  }, [session.gameId, currentPlayer?.isHost]);

  const handleResetGame = useCallback(() => {
    if (!session.gameId || !currentPlayer?.isHost) return;
     try {
      const updatedGame = gameSyncService.resetGame(session.gameId);
       if (updatedGame) {
        setGameState(updatedGame);
        gameSyncService.clearSession(); // Clear session for all players
        setSession({ gameId: null, playerId: null }); // Reset local session
        setMessage("Game reset. All players sent to lobby.");
        setMessageType('info');
      }
     } catch (error) {
       setMessage(`Error resetting game: ${error instanceof Error ? error.message : String(error)}`);
       setMessageType('error');
     }
  }, [session.gameId, currentPlayer?.isHost]);


  if (!session.gameId || !gameState) {
    const currentHash = window.location.hash.slice(1);
    const params = new URLSearchParams(currentHash);
    const joinCodeFromUrl = params.get('join');

    return (
      <LobbyScreen
        onCreateGame={handleCreateGame}
        onJoinGame={(gameId, playerName) => {
          if (joinCodeFromUrl) {
            window.location.hash = ''; // Clear hash after use
          }
          handleJoinGame(gameId, playerName);
        }}
        message={message}
        messageType={messageType}
      />
    );
  }

  // Determine which screen to render based on game status
  switch (gameState.status) {
    case GameStatus.Lobby:
    case GameStatus.PlayerSetup:
      return (
        <PlayerSetupScreen
          game={gameState}
          currentPlayerId={session.playerId!}
          onStartGame={handleStartGame}
          message={message}
          messageType={messageType}
        />
      );
    case GameStatus.ClueGiving:
    case GameStatus.Guessing:
    case GameStatus.RoundEnd:
    case GameStatus.GameOver:
      return (
        <GameScreen
          game={gameState}
          currentPlayerId={session.playerId!}
          playerRole={playerRole}
          currentTeam={currentPlayer?.teamId}
          onClueSubmit={handleClueSubmit}
          onGuessSubmit={handleGuessSubmit}
          onNextRound={handleNextRound}
          onResetGame={handleResetGame}
          isGeminiLoading={isGeminiLoading}
          message={message}
          messageType={messageType}
        />
      );
    default:
      return <div className="text-red-500">Error: Unknown game state.</div>;
  }
};

export default App;
