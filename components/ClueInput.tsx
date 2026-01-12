import React, { useState } from 'react';
import Button from './Button';

interface ClueInputProps {
  secretWord: string;
  onClueSubmit: (clue: string) => void;
  hasSubmitted: boolean;
  isLoading: boolean;
  message: string | null;
  messageType?: 'info' | 'error' | 'success';
}

const ClueInput: React.FC<ClueInputProps> = ({ secretWord, onClueSubmit, hasSubmitted, isLoading, message, messageType = 'info' }) => {
  const [clue, setClue] = useState('');

  const handleSubmit = () => {
    if (clue.trim() && !hasSubmitted) {
      onClueSubmit(clue.trim());
      setClue(''); // Clear input after submitting
    }
  };

  return (
    <div className="flex flex-col items-center space-y-6">
      <h3 className="text-3xl font-extrabold text-yellow-300">Your Turn to Give a Clue!</h3>
      <p className="text-xl text-gray-200">The secret word is: <span className="font-bold text-indigo-400 uppercase">{secretWord}</span></p>
      <p className="text-lg text-gray-300">Enter a single word clue to help the guesser.</p>

      {message && (
        <div className={`p-3 rounded-lg w-full max-w-md ${messageType === 'error' ? 'bg-red-500' : 'bg-blue-500'} text-white`}>
          {message}
        </div>
      )}

      <div className="w-full max-w-md flex flex-col sm:flex-row gap-4">
        <input
          type="text"
          placeholder={hasSubmitted ? "Clue submitted!" : "Your clue word..."}
          value={clue}
          onChange={(e) => setClue(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
          className="flex-grow p-4 bg-gray-700 text-white border border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 placeholder-gray-400 text-xl"
          maxLength={20}
          disabled={hasSubmitted || isLoading}
          aria-label="Clue input"
        />
        <Button onClick={handleSubmit} isLoading={isLoading} disabled={!clue.trim() || hasSubmitted} className="flex-shrink-0">
          {hasSubmitted ? 'Submitted' : 'Submit Clue'}
        </Button>
      </div>
      {hasSubmitted && <p className="text-green-400 text-lg font-medium">Waiting for other clues...</p>}
    </div>
  );
};

export default ClueInput;
