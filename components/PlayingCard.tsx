import React from 'react';
import { Card } from '../types';

interface Props {
  card: Card;
  onClick?: () => void;
  disabled?: boolean;
  selected?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  faceDown?: boolean;
}

const PlayingCard: React.FC<Props> = ({ 
  card, 
  onClick, 
  disabled = false, 
  selected = false, 
  size = 'md',
  className = '',
  faceDown = false
}) => {
  const isRed = card.suit === 'H' || card.suit === 'D';
  
  const suitIcons: Record<string, string> = {
    H: '♥',
    D: '♦',
    C: '♣',
    S: '♠',
  };

  const sizeClasses = {
    sm: 'w-12 h-16 text-xs',
    md: 'w-20 h-28 text-base sm:w-24 sm:h-36 sm:text-lg',
    lg: 'w-32 h-48 text-2xl',
  };

  if (faceDown) {
    return (
      <div 
        className={`
          ${sizeClasses[size]} 
          bg-blue-800 border-2 border-white rounded-lg shadow-md 
          bg-opacity-90 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]
          ${className}
        `}
      >
        <div className="w-full h-full flex items-center justify-center">
            <div className="w-8 h-8 rounded-full bg-blue-900 border border-blue-400"></div>
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={!disabled ? onClick : undefined}
      className={`
        relative ${sizeClasses[size]} 
        bg-white rounded-lg shadow-lg select-none transition-transform duration-200 
        flex flex-col justify-between p-1 sm:p-2
        ${disabled ? 'opacity-50 cursor-not-allowed grayscale' : 'cursor-pointer hover:-translate-y-2'}
        ${selected ? 'ring-4 ring-yellow-400 -translate-y-4' : ''}
        ${isRed ? 'text-red-600' : 'text-black'}
        ${className}
      `}
    >
      {/* Top Left */}
      <div className="flex flex-col leading-none items-center w-4 sm:w-6">
        <span className="font-bold">{card.rank}</span>
        <span className="text-lg sm:text-xl">{suitIcons[card.suit]}</span>
      </div>

      {/* Center Big Icon */}
      <div className="absolute inset-0 flex justify-center items-center pointer-events-none">
        <span className="text-4xl sm:text-5xl opacity-20">{suitIcons[card.suit]}</span>
      </div>

      {/* Bottom Right (Inverted) */}
      <div className="flex flex-col leading-none items-center w-4 sm:w-6 self-end rotate-180">
        <span className="font-bold">{card.rank}</span>
        <span className="text-lg sm:text-xl">{suitIcons[card.suit]}</span>
      </div>
    </div>
  );
};

export default PlayingCard;