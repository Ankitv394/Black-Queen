
export type Suit = 'H' | 'D' | 'C' | 'S'; // Hearts, Diamonds, Clubs, Spades
export type Rank = '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K' | 'A';

export interface Card {
  id: string;
  suit: Suit;
  rank: Rank;
  value: number; // 2-14 for comparison
  scoreValue: number; // Points (1 for Hearts, 13 for Q♠)
}

export interface Player {
  id: number;
  name: string;
  hand: Card[];
  roundScore: number;
  totalScore: number;
  isBot: boolean;
  position: 'bottom' | 'left' | 'top' | 'right';
  avatar: string; // Emoji or image URL
}

export interface PlayedCard {
  playerId: number;
  card: Card;
}

export interface UserProfile {
  id: string; // Unique ID (timestamp + random)
  name: string;
  mobile: string;
  gamesPlayed: number;
  gamesWon: number;
  theme?: 'light' | 'dark';
  avatarId: string; 
  botNames?: string[]; 
  language?: 'en' | 'hi';
  isBlocked?: boolean; // Admin can block user
}

export enum GameState {
  START = 'START',
  SHUFFLING = 'SHUFFLING', // Visual state for shuffling/dealing
  PLAYING = 'PLAYING',
  ROUND_OVER = 'ROUND_OVER',
  GAME_OVER = 'GAME_OVER',
}

export type ViewState = 'LOGIN' | 'DASHBOARD' | 'GAME' | 'ADMIN_LOGIN' | 'ADMIN_PANEL';

export const SUITS: Suit[] = ['C', 'D', 'S', 'H'];
export const RANKS: Rank[] = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
