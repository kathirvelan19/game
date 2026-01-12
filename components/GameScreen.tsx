import React from 'react';
import { GameState, PlayerRole, GameStatus } from '../types';
import ClueInput from './ClueInput';
import GuesserInput from './GuesserInput';
import MergedClueDisplay from './MergedClueDisplay';
import Button from './Button';
import LoadingSpinner from './LoadingSpinner';
import MessageBar from './MessageBar';

interface GameScreenProps {
  game: GameState;
  currentPlayerId: string;
  playerRole: PlayerRole;
  currentTeam: string | undefined;
  onClueSubmit: (clue: string) => void;
  onGuessSubmit: (guess: string) => void;
  onNextRound: () => void;
  onResetGame: () => void;
  isGeminiLoading: boolean;
  message: string | null;
  messageType: 'info' | 'error' | 'success';
}

const GameScreen: React.FC<GameScreenProps> = ({
  game,
  currentPlayerId,
  playerRole,
  currentTeam,
  onClueSubmit,
  onGuessSubmit,
  onNextRound,
  onResetGame,
  isGeminiLoading,
  message,
  messageType,
}) => {
  const currentPlayer = game.players.find(p => p.id === currentPlayerId);
  const isHost = currentPlayer?.isHost;

  const getRoleDescription = (role: PlayerRole) => {
    switch (role) {
      case PlayerRole.Guesser: return "You are the Guesser!";
      case PlayerRole.ClueGiver: return "You are a Clue Giver!";
      case PlayerRole.Observer: return "You are an Observer for this round.";
      default: return "";
    }
  };

  const currentGuesserName = game.players.find(p => p.id === game.currentGuesserId)?.name;
  const allCluesSubmitted = game.currentClueGiverIds.length > 0 && game.clues.length === game.currentClueGiverIds.length;
  const hasCurrentPlayerSubmittedClue = game.clues.some(c => c.playerId === currentPlayerId);

  return (
    <div className="flex flex-col items-center justify-center space-y-8 p-4 text-center">
      <h2 className="text-3xl sm:text-4xl font-extrabold text-white">Round {game.currentRound}</h2>
      <p className="text-xl text-gray-200">Your Team: <span className={`font-bold ${currentTeam === 'A' ? 'text-blue-400' : 'text-green-400'}`}>{currentTeam}</span></p>
      <p className="text-2xl font-semibold text-indigo-300">{getRoleDescription(playerRole)}</p>
      <p className="text-lg text-gray-300">Guesser for this round: <span className="font-bold text-pink-300">{currentGuesserName}</span></p>


      <MessageBar message={message} type={messageType} />

      {game.status === GameStatus.ClueGiving && (
        <>
          {playerRole === PlayerRole.ClueGiver && (
            <ClueInput
              secretWord={game.secretWord}
              onClueSubmit={onClueSubmit}
              hasSubmitted={hasCurrentPlayerSubmittedClue}
              isLoading={isGeminiLoading}
              message={message}
              messageType={messageType}
            />
          )}
          {playerRole === PlayerRole.Guesser && (
            <div className="bg-gray-800 p-6 rounded-xl shadow-lg w-full max-w-lg">
              <p className="text-xl text-gray-200 mb-4">Clue givers are submitting their clues for "{game.secretWord}".</p>
              <p className="text-2xl font-bold text-yellow-300">Wait for your merged clue!</p>
              {isGeminiLoading && <LoadingSpinner />}
            </div>
          )}
          {playerRole === PlayerRole.Observer && (
             <div className="bg-gray-800 p-6 rounded-xl shadow-lg w-full max-w-lg">
              <p className="text-xl text-gray-200 mb-4">Clue givers are submitting their clues for "{game.secretWord}".</p>
              <p className="text-2xl font-bold text-yellow-300">Observe and learn!</p>
              {isGeminiLoading && <LoadingSpinner />}
            </div>
          )}
          {allCluesSubmitted && !game.mergedClue && isHost && (
             <p className="text-indigo-300 font-medium text-lg">All clues submitted! Generating merged clue...</p>
          )}
        </>
      )}

      {(game.status === GameStatus.Guessing || game.status === GameStatus.ClueGiving && allCluesSubmitted) && game.mergedClue && (
        <>
          {playerRole === PlayerRole.Guesser ? (
            <GuesserInput
              mergedClue={game.mergedClue}
              onGuessSubmit={onGuessSubmit}
              hasGuessed={!!game.guesserGuess}
              isLoading={isGeminiLoading}
              message={message}
              messageType={messageType}
            />
          ) : (
            <div className="flex flex-col items-center space-y-4 w-full max-w-lg">
              <p className="text-xl text-gray-200">The guesser is trying to guess based on this merged clue:</p>
              <MergedClueDisplay mergedClue={game.mergedClue} isLoading={isGeminiLoading} />
              {playerRole === PlayerRole.ClueGiver && <p className="text-gray-300 text-lg mt-4">Good luck, {currentGuesserName}!</p>}
            </div>
          )}
        </>
      )}

      {game.status === GameStatus.RoundEnd && (
        <div className="flex flex-col items-center space-y-6 w-full max-w-lg bg-gray-800 p-8 rounded-xl shadow-2xl">
          <p className="text-3xl font-extrabold text-green-400">{game.roundMessage}</p>
          <p className="text-xl text-gray-200">Scores:</p>
          <div className="flex justify-around w-full text-2xl font-bold">
            <span className="text-blue-400">Team A: {game.scoreTeamA}</span>
            <span className="text-green-400">Team B: {game.scoreTeamB}</span>
          </div>
          {isHost && (
            <div className="sticky bottom-0 bg-gray-900 bg-opacity-80 p-4 rounded-t-lg shadow-lg w-full flex justify-center">
              <Button onClick={onNextRound} className="w-full">
                {game.currentRound < game.players.length ? 'Next Round' : 'See Final Scores'}
              </Button>
            </div>
          )}
        </div>
      )}

      {game.status === GameStatus.GameOver && (
        <div className="flex flex-col items-center space-y-8 w-full max-w-xl bg-gray-800 p-10 rounded-xl shadow-2xl">
          <h3 className="text-5xl font-extrabold text-red-400">Game Over!</h3>
          <p className="text-2xl text-gray-200">Final Scores:</p>
          <div className="flex justify-around w-full text-3xl font-extrabold">
            <span className="text-blue-400">Team A: {game.scoreTeamA}</span>
            <span className="text-green-400">Team B: {game.scoreTeamB}</span>
          </div>
          <p className="text-3xl font-extrabold">
            {game.scoreTeamA > game.scoreTeamB
              ? <span className="text-blue-500">Team A Wins!</span>
              : game.scoreTeamB > game.scoreTeamA
              ? <span className="text-green-500">Team B Wins!</span>
              : <span className="text-yellow-400">It's a Tie!</span>
            }
          </p>
          {isHost && (
            <div className="sticky bottom-0 bg-gray-900 bg-opacity-80 p-4 rounded-t-lg shadow-lg w-full flex justify-center">
              <Button onClick={onResetGame} variant="secondary" className="w-full">
                Play Again
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default GameScreen;
