import React, { useState } from 'react';
import Button from './Button';
import QRCodeDisplay from './QRCodeDisplay';

interface LobbyScreenProps {
  onCreateGame: (playerName: string) => void;
  onJoinGame: (gameId: string, playerName: string) => void;
  message: string | null;
  messageType: 'info' | 'error' | 'success';
}

const LobbyScreen: React.FC<LobbyScreenProps> = ({ onCreateGame, onJoinGame, message, messageType }) => {
  const [playerName, setPlayerName] = useState('');
  const [joinGameId, setJoinGameId] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [isJoining, setIsJoining] = useState(false);

  const handleCreate = () => {
    if (playerName.trim()) {
      setIsCreating(true);
      onCreateGame(playerName);
    }
  };

  const handleJoin = () => {
    if (joinGameId.trim() && playerName.trim()) {
      setIsJoining(true);
      onJoinGame(joinGameId, playerName);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center space-y-8 p-4 text-center">
      <h1 className="text-4xl sm:text-5xl font-extrabold text-white leading-tight">Mind Meld</h1>
      <p className="text-lg sm:text-xl text-gray-200 max-w-lg">
        Guess the secret word! Work with your team to provide clues that, when merged by AI, guide the guesser.
      </p>

      {message && (
        <div className={`p-3 rounded-lg w-full max-w-sm ${messageType === 'error' ? 'bg-red-500' : 'bg-blue-500'} text-white`}>
          {message}
        </div>
      )}

      <div className="w-full max-w-sm flex flex-col space-y-6">
        <input
          type="text"
          placeholder="Enter your name"
          value={playerName}
          onChange={(e) => setPlayerName(e.target.value)}
          className="p-3 bg-gray-700 text-white border border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 placeholder-gray-400 text-lg"
          disabled={isCreating || isJoining}
          aria-label="Your name"
        />

        <div className="flex flex-col space-y-4">
          <Button onClick={handleCreate} isLoading={isCreating} disabled={!playerName.trim()} className="w-full">
            Create New Game
          </Button>

          <div className="relative flex items-center">
            <div className="flex-grow border-t border-gray-600"></div>
            <span className="flex-shrink mx-4 text-gray-400 text-lg">OR</span>
            <div className="flex-grow border-t border-gray-600"></div>
          </div>

          <input
            type="text"
            placeholder="Enter Game Code"
            value={joinGameId}
            onChange={(e) => setJoinGameId(e.target.value)}
            className="p-3 bg-gray-700 text-white border border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 placeholder-gray-400 text-lg uppercase"
            maxLength={6}
            disabled={isCreating || isJoining}
            aria-label="Game code"
          />
          <Button onClick={handleJoin} isLoading={isJoining} disabled={!joinGameId.trim() || !playerName.trim()} className="w-full">
            Join Game
          </Button>
        </div>
      </div>
    </div>
  );
};

export default LobbyScreen;
