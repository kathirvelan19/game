import React from 'react';
import { Player, GameState, PlayerRole } from '../types';
import Button from './Button';
import QRCodeDisplay from './QRCodeDisplay';

interface PlayerSetupScreenProps {
  game: GameState;
  currentPlayerId: string;
  onStartGame: () => void;
  message: string | null;
  messageType: 'info' | 'error' | 'success';
}

const PlayerSetupScreen: React.FC<PlayerSetupScreenProps> = ({
  game,
  currentPlayerId,
  onStartGame,
  message,
  messageType,
}) => {
  const isHost = game.players.find(p => p.id === currentPlayerId)?.isHost;
  const gameLink = `${window.location.origin}${window.location.pathname}#join=${game.id}`;

  const playersTeamA = game.players.filter(p => p.teamId === 'A');
  const playersTeamB = game.players.filter(p => p.teamId === 'B');

  const canStartGame = game.players.length >= 2;

  return (
    <div className="flex flex-col items-center justify-center space-y-6 p-4 text-center">
      <h2 className="text-3xl sm:text-4xl font-extrabold text-white">Game Lobby</h2>
      <p className="text-xl text-gray-200">Game Code: <span className="font-mono bg-gray-700 px-3 py-1 rounded-md text-indigo-300">{game.id}</span></p>

      {isHost && (
        <div className="flex flex-col items-center space-y-4">
          <QRCodeDisplay text={gameLink} size={180} />
          <p className="text-gray-300 text-sm">Scan this QR code or share the game code with your friends!</p>
        </div>
      )}

      {message && (
        <div className={`p-3 rounded-lg w-full max-w-sm ${messageType === 'error' ? 'bg-red-500' : 'bg-blue-500'} text-white`}>
          {message}
        </div>
      )}

      <div className="w-full max-w-2xl bg-gray-800 rounded-lg p-6 shadow-xl">
        <h3 className="text-2xl font-bold mb-4 text-indigo-400">Players Joined ({game.players.length})</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div>
            <h4 className="text-xl font-semibold mb-2 text-blue-300">Team A</h4>
            <ul className="space-y-2">
              {playersTeamA.map((player) => (
                <li key={player.id} className="bg-gray-700 p-3 rounded-md flex justify-between items-center text-lg">
                  <span>{player.name} {player.id === currentPlayerId && "(You)"}</span>
                  {player.isHost && <span className="text-yellow-400 text-sm font-medium">HOST</span>}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="text-xl font-semibold mb-2 text-green-300">Team B</h4>
            <ul className="space-y-2">
              {playersTeamB.map((player) => (
                <li key={player.id} className="bg-gray-700 p-3 rounded-md flex justify-between items-center text-lg">
                  <span>{player.name} {player.id === currentPlayerId && "(You)"}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {isHost && (
        <div className="w-full max-w-sm sticky bottom-0 bg-gray-900 bg-opacity-80 p-4 rounded-t-lg shadow-lg flex justify-center">
          <Button
            onClick={onStartGame}
            disabled={!canStartGame}
            className="w-full"
          >
            {canStartGame ? 'Start Game' : `Need ${2 - game.players.length} more player(s) to start`}
          </Button>
        </div>
      )}
    </div>
  );
};

export default PlayerSetupScreen;
