import React from 'react';
import LoadingSpinner from './LoadingSpinner';

interface MergedClueDisplayProps {
  mergedClue: string;
  isLoading: boolean;
}

const MergedClueDisplay: React.FC<MergedClueDisplayProps> = ({ mergedClue, isLoading }) => {
  return (
    <div className="flex flex-col items-center space-y-4">
      <h3 className="text-2xl font-bold text-gray-200">Team Clue:</h3>
      {isLoading ? (
        <LoadingSpinner />
      ) : (
        <div className="bg-indigo-700 bg-opacity-70 p-5 rounded-xl shadow-lg border-2 border-indigo-500">
          <p className="text-3xl sm:text-4xl font-extrabold text-white tracking-wide">{mergedClue || "Waiting for clues..."}</p>
        </div>
      )}
    </div>
  );
};

export default MergedClueDisplay;
