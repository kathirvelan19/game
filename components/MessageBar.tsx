import React from 'react';

interface MessageBarProps {
  message: string | null;
  type?: 'info' | 'error' | 'success';
}

const MessageBar: React.FC<MessageBarProps> = ({ message, type = 'info' }) => {
  if (!message) {
    return null;
  }

  const baseStyles = 'p-4 rounded-lg mt-4 text-center';
  const typeStyles = {
    info: 'bg-blue-600 text-blue-100',
    error: 'bg-red-600 text-red-100',
    success: 'bg-green-600 text-green-100',
  };

  return (
    <div className={`${baseStyles} ${typeStyles[type]}`}>
      <p className="font-medium text-lg">{message}</p>
    </div>
  );
};

export default MessageBar;
