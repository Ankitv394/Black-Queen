import { Card, Player, Rank, Suit, SUITS, RANKS } from '../types';

// --- Helpers ---

export const createDeck = (): Card[] => {
  const deck: Card[] = [];
  SUITS.forEach((suit) => {
    RANKS.forEach((rank) => {
      let value = RANKS.indexOf(rank) + 2; // 2=2, ... A=14
      let scoreValue = 0;
      if (suit === 'H') scoreValue = 1;
      if (suit === 'S' && rank === 'Q') scoreValue = 13;

      deck.push({
        id: `${rank}${suit}`,
        suit,
        rank,
        value,
        scoreValue,
      });
    });
  });
  return shuffleDeck(deck);
};

export const shuffleDeck = (deck: Card[]): Card[] => {
  const newDeck = [...deck];
  for (let i = newDeck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newDeck[i], newDeck[j]] = [newDeck[j], newDeck[i]];
  }
  return newDeck;
};

export const sortHand = (hand: Card[]): Card[] => {
  return [...hand].sort((a, b) => {
    if (a.suit !== b.suit) return SUITS.indexOf(a.suit) - SUITS.indexOf(b.suit);
    return a.value - b.value;
  });
};

// --- Rule Engine ---

export const isValidMove = (
  card: Card,
  hand: Card[],
  trick: { card: Card; playerId: number }[],
  // Params kept for signature compatibility but ignored for relaxed rules
  isFirstTrick?: boolean, 
  heartsBroken?: boolean, 
  isLeading?: boolean
): boolean => {
  // Simplified Rules requested by User:
  // "Baki me user computer koi chal sakta hai" (In the rest, user/computer can play any).
  // "Keval pehli chal me chidi ka ekka se hoga" (Only first move is A♣ - Handled in App logic/Bot logic).
  
  // 1. Leading: Can lead any card (Hearts included, no wait for break).
  if (trick.length === 0) {
      return true;
  }

  // 2. Following: Must follow suit if possible.
  const leadCard = trick[0].card;
  const hasLeadSuit = hand.some(c => c.suit === leadCard.suit);

  if (hasLeadSuit) {
    // Must follow suit
    return card.suit === leadCard.suit;
  } else {
    // Sloughing: Can play ANY card (Points, Queen, Hearts allowed even on first trick).
    return true;
  }
};

// --- Bot AI ---

export const getBotMove = (
  hand: Card[],
  trick: { card: Card; playerId: number }[],
  isFirstTrick: boolean,
  heartsBroken: boolean
): Card => {
  const isLeading = trick.length === 0;
  
  // Filter for legal moves first
  const legalMoves = hand.filter(c => 
    isValidMove(c, hand, trick, isFirstTrick, heartsBroken, isLeading)
  );

  // Fallback (should not happen if logic is correct)
  if (legalMoves.length === 0) return hand[0];

  // 1. LEADING
  if (isLeading) {
    // Try to lead low cards to avoid winning tricks later
    // Prefer leading suits where we have few cards but are safe
    const safeMoves = legalMoves.sort((a, b) => a.value - b.value);
    return safeMoves[0];
  }

  // 2. FOLLOWING
  const leadCard = trick[0].card;
  const followingSuit = legalMoves.filter(c => c.suit === leadCard.suit);

  if (followingSuit.length > 0) {
    // We must follow suit.
    // Check if we are winning the trick currently?
    const currentHighVal = Math.max(...trick.filter(t => t.card.suit === leadCard.suit).map(t => t.card.value));
    
    // Play the highest card that is LOWER than the current high (to duck), 
    // OR play the lowest card if we must go higher.
    
    // Sort our suit cards ascending
    const sortedSuit = followingSuit.sort((a, b) => a.value - b.value);
    
    // If the last player played a high card, we might be safe playing high too, 
    // but safest simple strategy: Play lowest possible card to avoid winning.
    return sortedSuit[0]; 
  }

  // 3. SLOUGHING (Void in suit)
  // This is the chance to dump the Queen or high Hearts!
  const queenSpades = legalMoves.find(c => c.suit === 'S' && c.rank === 'Q');
  if (queenSpades) return queenSpades;

  const aceSpades = legalMoves.find(c => c.suit === 'S' && c.rank === 'A');
  if (aceSpades) return aceSpades; // Dump A♠ to protect from catching Q♠ later if we didn't have it
  
  const kingSpades = legalMoves.find(c => c.suit === 'S' && c.rank === 'K');
  if (kingSpades) return kingSpades;

  // Dump highest Heart
  const hearts = legalMoves.filter(c => c.suit === 'H').sort((a, b) => b.value - a.value);
  if (hearts.length > 0) return hearts[0];

  // Dump highest value card generally
  return legalMoves.sort((a, b) => b.value - a.value)[0];
};

export const evaluateTrickWinner = (trick: { card: Card; playerId: number }[]): number => {
  if (trick.length === 0) return -1;
  const leadSuit = trick[0].card.suit;
  
  // Filter for cards following suit
  const followers = trick.filter(t => t.card.suit === leadSuit);
  
  // Sort by value descending
  followers.sort((a, b) => b.card.value - a.card.value);
  
  return followers[0].playerId;
};