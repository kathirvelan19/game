import React, { useState } from 'react';
import Button from './Button';
import LoadingSpinner from './LoadingSpinner';

interface GuesserInputProps {
  mergedClue: string;
  onGuessSubmit: (guess: string) => void;
  hasGuessed: boolean;
  isLoading: boolean;
  message: string | null;
  messageType?: 'info' | 'error' | 'success';
}

const GuesserInput: React.FC<GuesserInputProps> = ({ mergedClue, onGuessSubmit, hasGuessed, isLoading, message, messageType = 'info' }) => {
  const [guess, setGuess] = useState('');

  const handleSubmit = () => {
    if (guess.trim() && !hasGuessed) {
      onGuessSubmit(guess.trim());
    }
  };

  return (
    <div className="flex flex-col items-center space-y-6">
      <h3 className="text-3xl font-extrabold text-purple-300">Your Turn to Guess!</h3>
      <p className="text-xl text-gray-200">Your team's merged clue is:</p>
      {isLoading ? (
        <LoadingSpinner />
      ) : (
        <div className="bg-indigo-600 bg-opacity-80 p-6 rounded-xl shadow-lg border-2 border-indigo-400">
          <p className="text-4xl sm:text-5xl font-bold text-white tracking-wide">{mergedClue || "..."}</p>
        </div>
      )}

      {message && (
        <div className={`p-3 rounded-lg w-full max-w-md ${messageType === 'error' ? 'bg-red-500' : 'bg-blue-500'} text-white`}>
          {message}
        </div>
      )}

      <div className="w-full max-w-md flex flex-col sm:flex-row gap-4">
        <input
          type="text"
          placeholder={hasGuessed ? "Guess submitted!" : "Your guess..."}
          value={guess}
          onChange={(e) => setGuess(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
          className="flex-grow p-4 bg-gray-700 text-white border border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 placeholder-gray-400 text-xl"
          maxLength={50}
          disabled={hasGuessed || isLoading || !mergedClue}
          aria-label="Guess input"
        />
        <Button onClick={handleSubmit} isLoading={isLoading} disabled={!guess.trim() || hasGuessed || !mergedClue} className="flex-shrink-0">
          {hasGuessed ? 'Guessed!' : 'Submit Guess'}
        </Button>
      </div>
    </div>
  );
};

export default GuesserInput;
