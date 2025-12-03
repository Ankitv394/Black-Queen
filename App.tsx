
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Card, Player, GameState, PlayedCard, UserProfile, ViewState } from './types';
import { createDeck, sortHand, isValidMove, getBotMove, evaluateTrickWinner, shuffleDeck } from './utils/gameLogic';
import { playCardSnap, playShuffleSound, vibrateDevice } from './utils/soundEffects';
import { TRANSLATIONS, Language } from './utils/translations';
import { loginOrRegisterUser, saveUserToDb } from './utils/adminLogic';
import PlayingCard from './components/PlayingCard';
import LoginScreen from './components/LoginScreen';
import Dashboard from './components/Dashboard';
import AdminPanel from './components/AdminPanel';

// Bot Setup
const BOT_DELAY_MS = 1000;
const TURN_TIMEOUT_MS = 10000; 

export default function App() {
  // --- Global App State ---
  const [view, setView] = useState<ViewState>('LOGIN');
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [language, setLanguage] = useState<Language>('en'); 

  // Admin State
  const [adminUsername, setAdminUsername] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminError, setAdminError] = useState('');

  // --- Game State ---
  const [players, setPlayers] = useState<Player[]>([]);
  const [gameState, setGameState] = useState<GameState>(GameState.START);
  const [currentTrick, setCurrentTrick] = useState<PlayedCard[]>([]);
  const [turn, setTurn] = useState<number>(-1); // Player ID
  const [roundNumber, setRoundNumber] = useState<number>(1);
  const [heartsBroken, setHeartsBroken] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string>("");
  const [lastTrickWinner, setLastTrickWinner] = useState<string | null>(null);
  const [showQueenAlert, setShowQueenAlert] = useState(false);
  const [showHeartsBrokenAlert, setShowHeartsBrokenAlert] = useState(false);
  
  // Animation State for Trick Collection
  const [collectingWinner, setCollectingWinner] = useState<number | null>(null);

  // Rule State
  const [queenTaker, setQueenTaker] = useState<number | null>(null); 
  const [prevRoundQueenTaker, setPrevRoundQueenTaker] = useState<number | null>(null); 

  // Animation State
  const [isDealing, setIsDealing] = useState(false);
  const [dealingCards, setDealingCards] = useState<number>(0); 
  const [tableScale, setTableScale] = useState(1);

  // Timer Ref for vibration
  const turnTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Helper for translations
  const t = TRANSLATIONS[language];

  // --- Initialization ---
  
  useEffect(() => {
    // We check local storage for persistence on refresh, but now strictly validate against our "DB"
    const savedProfile = localStorage.getItem('bq_user_profile');
    if (savedProfile) {
      const parsed = JSON.parse(savedProfile);
      // Validate login again to check for blocks
      const result = loginOrRegisterUser(parsed.name, parsed.mobile);
      
      if (result.success && result.user) {
         setUserProfile(result.user);
         if (result.user.theme) setTheme(result.user.theme);
         if (result.user.language) setLanguage(result.user.language);
         setView('DASHBOARD');
      } else {
         // If blocked or invalid, clear persistent storage
         localStorage.removeItem('bq_user_profile');
         setView('LOGIN');
      }
    }

    // Handle resizing for game board
    const handleResize = () => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        const minDim = Math.min(w, h);
        if (minDim < 380) {
            setTableScale(0.65);
        } else if (minDim < 500) {
            setTableScale(0.75);
        } else {
            setTableScale(1);
        }
    };
    
    window.addEventListener('resize', handleResize);
    handleResize();
    return () => window.removeEventListener('resize', handleResize);

  }, []);

  const handleLogin = (name: string, mobile: string) => {
    // Use the central logic
    const result = loginOrRegisterUser(name, mobile);
    
    if (result.success && result.user) {
        // Save current session
        localStorage.setItem('bq_user_profile', JSON.stringify(result.user));
        setUserProfile(result.user);
        if (result.user.language) setLanguage(result.user.language);
        setTheme('light');
        setView('DASHBOARD');
    } else {
        // Show Block Message
        if (result.message === 'BLOCK_MSG') {
            alert(t.BLOCKED_MSG);
        }
    }
  };

  const handleAdminAuth = (e: React.FormEvent) => {
      e.preventDefault();
      if (adminUsername === 'admin' && adminPassword === 'admin123') {
          setView('ADMIN_PANEL');
          setAdminError('');
      } else {
          setAdminError('Invalid Credentials');
      }
  };

  const handleLogout = () => {
    localStorage.removeItem('bq_user_profile');
    setUserProfile(null);
    setView('LOGIN');
  };

  const handleUpdateProfile = (name: string, mobile: string, avatarId: string, botNames?: string[]) => {
    if (!userProfile) return;
    const updatedProfile = {
        ...userProfile,
        name,
        mobile,
        avatarId,
        botNames
    };
    // Save to Local Session
    localStorage.setItem('bq_user_profile', JSON.stringify(updatedProfile));
    // Save to Central Mock DB
    saveUserToDb(updatedProfile);
    
    setUserProfile(updatedProfile);
  };

  const handleToggleTheme = () => {
      const newTheme: 'light' | 'dark' = theme === 'light' ? 'dark' : 'light';
      setTheme(newTheme);
      if (userProfile) {
          const updated: UserProfile = { ...userProfile, theme: newTheme };
          setUserProfile(updated);
          localStorage.setItem('bq_user_profile', JSON.stringify(updated));
          saveUserToDb(updated);
      }
  };

  const handleSetLanguage = (lang: Language) => {
      setLanguage(lang);
      if (userProfile) {
          const updated: UserProfile = { ...userProfile, language: lang };
          setUserProfile(updated);
          localStorage.setItem('bq_user_profile', JSON.stringify(updated));
          saveUserToDb(updated);
      }
  }

  // --- Game Flow Control ---

  const initGame = () => {
    if (!userProfile) return;
    
    const bNames = userProfile.botNames || ['A', 'B', 'C'];

    const initialPlayers: Player[] = [
      { id: 0, name: userProfile.name, hand: [], roundScore: 0, totalScore: 0, isBot: false, position: 'bottom', avatar: userProfile.avatarId || '🧑' },
      { id: 1, name: bNames[0], hand: [], roundScore: 0, totalScore: 0, isBot: true, position: 'left', avatar: '🤖' },
      { id: 2, name: bNames[1], hand: [], roundScore: 0, totalScore: 0, isBot: true, position: 'top', avatar: '🦁' },
      { id: 3, name: bNames[2], hand: [], roundScore: 0, totalScore: 0, isBot: true, position: 'right', avatar: '🐯' },
    ];
    
    setPlayers(initialPlayers);
    setRoundNumber(1);
    setGameState(GameState.SHUFFLING); 
    setView('GAME');
    setStatusMessage(t.DECK_READY);
    setCurrentTrick([]);
    setLastTrickWinner(null);
    setQueenTaker(null);
    setPrevRoundQueenTaker(null);
    setShowQueenAlert(false);
    setShowHeartsBrokenAlert(false);
    setCollectingWinner(null);
  };

  const startShuffleAndDeal = () => {
    setIsDealing(true);
    setStatusMessage(t.SHUFFLING);
    playShuffleSound(); 
    
    setTimeout(() => {
      setStatusMessage(t.DEALING);
      let count = 0;
      const interval = setInterval(() => {
        count += 4;
        setDealingCards(count);
        playCardSnap(); // Sound effect on deal
        if (count >= 52) {
          clearInterval(interval);
          finishDealing();
        }
      }, 50); 
    }, 3000); 
  };

  const finishDealing = () => {
    setIsDealing(false);
    setDealingCards(0);
    startRound();
  };

  const startRound = () => {
    const deck = createDeck();
    const newPlayers = players.map(p => ({ ...p, roundScore: 0, hand: [] as Card[] }));
    
    for (let i = 0; i < 4; i++) {
      newPlayers[i].hand = sortHand(deck.slice(i * 13, (i + 1) * 13));
    }

    setPlayers(newPlayers);
    setGameState(GameState.PLAYING);
    setCurrentTrick([]);
    setHeartsBroken(false);
    setShowHeartsBrokenAlert(false);
    setLastTrickWinner(null);
    setQueenTaker(null);
    setCollectingWinner(null);

    // Determine starter
    let starterId = 0;
    if (roundNumber === 1) {
      // Find A♣
      for (let i = 0; i < 4; i++) {
        if (newPlayers[i].hand.some(c => c.suit === 'C' && c.rank === 'A')) {
          starterId = i;
          break;
        }
      }
      setStatusMessage(language === 'en' 
        ? `${newPlayers[starterId].name} has A♣ and starts!`
        : `${newPlayers[starterId].name} के पास A♣ है, वो शुरू करेगा!`
      );
    } else {
      if (prevRoundQueenTaker !== null) {
          starterId = (prevRoundQueenTaker + 3) % 4;
          const takerName = players.find(p => p.id === prevRoundQueenTaker)?.name || "Unknown";
          setStatusMessage(language === 'en'
            ? `${takerName} took Queen. ${newPlayers[starterId].name} starts!`
            : `${takerName} ने बेगम ली। ${newPlayers[starterId].name} शुरू करेगा!`
          );
      } else {
          const sortedByTotal = [...newPlayers].sort((a,b) => a.totalScore - b.totalScore);
          starterId = sortedByTotal[0].id;
          setStatusMessage(language === 'en'
            ? `${newPlayers[starterId].name} leads (lowest score).`
            : `${newPlayers[starterId].name} शुरू करेगा (सबसे कम स्कोर)।`
          );
      }
    }

    setTurn(starterId);
  };

  // --- Turn Handling ---

  useEffect(() => {
    if (turnTimeoutRef.current) {
        clearTimeout(turnTimeoutRef.current);
        turnTimeoutRef.current = null;
    }

    if (gameState !== GameState.PLAYING) return;
    if (currentTrick.length === 4) return; 
    if (collectingWinner !== null) return; // Don't process turns while animating

    const currentPlayer = players[turn];
    if (!currentPlayer) return;

    // IF USER TURN
    if (currentPlayer.id === 0 && !currentPlayer.isBot) {
        turnTimeoutRef.current = setTimeout(() => {
            vibrateDevice([200, 100, 200, 100, 200]); 
        }, TURN_TIMEOUT_MS);
    }

    // IF BOT TURN
    if (currentPlayer.isBot) {
      const timer = setTimeout(() => {
        const isLeading = currentTrick.length === 0;
        const isFirstTrick = players[0].hand.length === 13; 
        
        let move: Card | null = null;
        if (roundNumber === 1 && isFirstTrick && isLeading) {
            const aceClub = currentPlayer.hand.find(c => c.suit === 'C' && c.rank === 'A');
            if (aceClub) move = aceClub;
        }

        if (!move) {
            move = getBotMove(currentPlayer.hand, currentTrick, isFirstTrick, heartsBroken);
        }
        
        playCard(currentPlayer.id, move);
      }, BOT_DELAY_MS);
      return () => clearTimeout(timer);
    }

    return () => {
        if (turnTimeoutRef.current) {
            clearTimeout(turnTimeoutRef.current);
        }
    };
  }, [turn, gameState, currentTrick, players, heartsBroken, roundNumber, collectingWinner]);

  // --- Actions ---

  const playCard = (playerId: number, card: Card) => {
    if (turnTimeoutRef.current) {
        clearTimeout(turnTimeoutRef.current);
        turnTimeoutRef.current = null;
    }

    playCardSnap(); 

    // Visual Alerts
    if (card.suit === 'S' && card.rank === 'Q') {
        setShowQueenAlert(true);
        setTimeout(() => setShowQueenAlert(false), 2500);
    }
    if (card.suit === 'H' && !heartsBroken) {
        setHeartsBroken(true);
        setShowHeartsBrokenAlert(true);
        setTimeout(() => setShowHeartsBrokenAlert(false), 2000);
    }

    const newPlayers = [...players];
    const pIndex = newPlayers.findIndex(p => p.id === playerId);
    newPlayers[pIndex].hand = newPlayers[pIndex].hand.filter(c => c.id !== card.id);
    setPlayers(newPlayers);

    const newTrick = [...currentTrick, { playerId, card }];
    setCurrentTrick(newTrick);

    if (newTrick.length === 4) {
      handleTrickEnd(newTrick, newPlayers);
    } else {
      setTurn((turn + 1) % 4);
    }
  };

  const handleTrickEnd = (trick: PlayedCard[], currentPlayers: Player[]) => {
    const winnerId = evaluateTrickWinner(trick);
    const points = trick.reduce((sum, t) => sum + t.card.scoreValue, 0);

    const hasQueen = trick.some(t => t.card.suit === 'S' && t.card.rank === 'Q');
    if (hasQueen) {
        setQueenTaker(winnerId);
    }

    setLastTrickWinner(`${currentPlayers[winnerId].name} ${t.TRICK_WON} (${points} ${t.POINTS})`);

    // PAUSE for viewing (1.5s), THEN ANIMATE (0.5s), THEN CLEAR
    setTimeout(() => {
        // Trigger Animation: Cards fly to winner
        setCollectingWinner(winnerId);
        
        // Wait for animation to finish
        setTimeout(() => {
             setCollectingWinner(null);
             
             const newPlayers = [...currentPlayers];
             const winnerIndex = newPlayers.findIndex(p => p.id === winnerId);
             newPlayers[winnerIndex].roundScore += points;
             setPlayers(newPlayers);
       
             setCurrentTrick([]);
             
             if (newPlayers[0].hand.length === 0) {
               endRound(newPlayers);
             } else {
               setTurn(winnerId);
             }
        }, 500); // 0.5s animation duration

    }, 1500); // 1.5s static display
  };

  const endRound = (currentPlayers: Player[]) => {
    const newPlayers = currentPlayers.map(p => ({
      ...p,
      totalScore: p.totalScore + p.roundScore
    }));
    
    if (queenTaker !== null) {
        setPrevRoundQueenTaker(queenTaker);
    } 

    setPlayers(newPlayers);

    if (newPlayers.some(p => p.totalScore >= 100)) {
      setGameState(GameState.GAME_OVER);
      updateStats(newPlayers);
    } else {
      setGameState(GameState.ROUND_OVER);
    }
  };
  
  const updateStats = (finalPlayers: Player[]) => {
      if (!userProfile) return;
      
      const sorted = [...finalPlayers].sort((a,b) => a.totalScore - b.totalScore);
      const isWinner = sorted[0].id === 0;
      
      const newProfile = {
          ...userProfile,
          gamesPlayed: userProfile.gamesPlayed + 1,
          gamesWon: isWinner ? userProfile.gamesWon + 1 : userProfile.gamesWon
      };
      
      localStorage.setItem('bq_user_profile', JSON.stringify(newProfile));
      setUserProfile(newProfile);
      saveUserToDb(newProfile); // Update Central DB
  };

  const nextRound = () => {
      setRoundNumber(r => r + 1);
      setGameState(GameState.SHUFFLING); 
  };

  // --- User Interaction ---

  const handleCardClick = (card: Card) => {
    if (gameState !== GameState.PLAYING) return;
    if (turn !== 0) return; 
    if (currentTrick.length === 4) return; 
    if (collectingWinner !== null) return;

    const isLeading = currentTrick.length === 0;
    const isFirstTrick = players[0].hand.length === 13;

    if (roundNumber === 1 && isFirstTrick && isLeading) {
        const hasAceClub = players[0].hand.some(c => c.suit === 'C' && c.rank === 'A');
        if (hasAceClub) {
             if (!(card.suit === 'C' && card.rank === 'A')) {
                 setStatusMessage(t.MUST_PLAY_AC);
                 return;
             }
        }
    }

    if (!isValidMove(card, players[0].hand, currentTrick, isFirstTrick, heartsBroken, isLeading)) {
      setStatusMessage(t.INVALID_MOVE);
      return;
    }

    setStatusMessage("");
    playCard(0, card);
  };

  const getPlayerPositionClass = (pos: string) => {
    switch (pos) {
      case 'top': return 'top-0 left-1/2 -translate-x-1/2 pt-4';
      case 'left': return 'top-1/2 left-0 -translate-y-1/2 -rotate-90 origin-left pl-4'; 
      case 'right': return 'top-1/2 right-0 -translate-y-1/2 rotate-90 origin-right pr-4';
      case 'bottom': return 'bottom-0 left-1/2 -translate-x-1/2 pb-4';
      default: return '';
    }
  };

  // --- View Rendering ---

  if (view === 'LOGIN') {
      return <LoginScreen 
          onLogin={handleLogin} 
          onAdminLogin={() => setView('ADMIN_LOGIN')}
          language={language} 
          onSetLanguage={handleSetLanguage} 
      />;
  }

  if (view === 'ADMIN_LOGIN') {
      return (
          <div className="h-screen w-screen bg-gray-900 flex items-center justify-center p-4">
              <div className="bg-white p-8 rounded-lg shadow-xl w-full max-w-sm">
                  <h2 className="text-2xl font-bold mb-6 text-gray-800 text-center">Admin Login</h2>
                  <form onSubmit={handleAdminAuth} className="space-y-4">
                      <div>
                          <label className="block text-sm font-bold text-gray-600 mb-1">Username</label>
                          <input 
                            type="text" 
                            value={adminUsername}
                            onChange={(e) => setAdminUsername(e.target.value)}
                            className="w-full border p-2 rounded text-black bg-gray-50"
                          />
                      </div>
                      <div>
                          <label className="block text-sm font-bold text-gray-600 mb-1">Password</label>
                          <input 
                            type="password" 
                            value={adminPassword}
                            onChange={(e) => setAdminPassword(e.target.value)}
                            className="w-full border p-2 rounded text-black bg-gray-50"
                          />
                      </div>
                      {adminError && <div className="text-red-500 text-sm">{adminError}</div>}
                      <button type="submit" className="w-full bg-blue-800 text-white font-bold py-3 rounded hover:bg-blue-900">Login</button>
                      <button type="button" onClick={() => setView('LOGIN')} className="w-full text-gray-500 text-sm py-2">Back to User Login</button>
                  </form>
              </div>
          </div>
      );
  }

  if (view === 'ADMIN_PANEL') {
      return <AdminPanel onLogout={() => setView('LOGIN')} language={language} />;
  }

  if (view === 'DASHBOARD') {
      return <Dashboard 
        profile={userProfile!} 
        onPlay={initGame} 
        onLogout={handleLogout} 
        onUpdateProfile={handleUpdateProfile}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        language={language}
        onSetLanguage={handleSetLanguage}
      />;
  }

  // --- GAME VIEW ---
  return (
    <div className="h-screen w-screen bg-green-900 flex flex-col items-center overflow-hidden relative font-sans">
      
      <div className="absolute inset-0 opacity-20 pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/felt.png')]"></div>
      
      <style>{`
        @keyframes riffleLeft {
            0%, 100% { transform: translateX(0) rotate(-5deg); }
            50% { transform: translateX(-30px) rotate(-10deg); }
        }
        @keyframes riffleRight {
            0%, 100% { transform: translateX(0) rotate(5deg); }
            50% { transform: translateX(30px) rotate(10deg); }
        }
      `}</style>

      {/* Header */}
      <div className="z-10 w-full p-2 bg-black/50 backdrop-blur-md flex justify-between items-center text-white shadow-lg border-b border-white/10">
        <button onClick={() => setView('DASHBOARD')} className="text-xs bg-white/10 px-2 py-1 rounded hover:bg-white/20">{t.EXIT}</button>
        <div className="text-center">
             <h1 className="text-xl font-bold text-yellow-400 drop-shadow-md">{t.APP_NAME}</h1>
             <div className="text-xs text-gray-300">{t.ROUND} {roundNumber}</div>
        </div>
        <div className="text-xs w-10"></div>
      </div>

      {/* Persistent Scoreboard */}
      <div className="absolute top-12 left-2 z-40 bg-black/70 backdrop-blur-md border border-white/10 rounded-lg p-2 shadow-xl w-32 pointer-events-none select-none">
          <h3 className="text-[10px] uppercase text-gray-400 font-bold mb-1 border-b border-white/10 pb-1">{t.TOTAL_SCORE}</h3>
          <div className="flex flex-col gap-1">
              {players.map(p => (
                  <div key={p.id} className="flex justify-between items-center text-xs">
                      <span className={`${p.id === 0 ? 'text-yellow-400 font-bold' : 'text-white'}`}>{p.name}</span>
                      <span className="font-mono">{p.totalScore}</span>
                  </div>
              ))}
          </div>
      </div>

      {/* ALERT: QUEEN WARNING */}
      {showQueenAlert && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 animate-bounce pointer-events-none">
            <div className="bg-red-600 text-white font-black text-xl px-8 py-4 rounded-full border-4 border-yellow-400 shadow-[0_0_50px_rgba(220,38,38,0.9)] flex items-center gap-3">
                <span className="text-4xl">👸</span>
                <span>{t.QUEEN_WARNING}</span>
            </div>
        </div>
      )}

      {/* ALERT: HEARTS BROKEN */}
      {showHeartsBrokenAlert && (
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 z-50 animate-pulse pointer-events-none">
            <div className="bg-pink-600 text-white font-bold text-lg px-6 py-2 rounded-full border-2 border-white shadow-xl flex items-center gap-2">
                {t.HEARTS_BROKEN}
            </div>
        </div>
      )}

      {/* Main Table */}
      <div className="flex-1 w-full h-full relative perspective-1000 overflow-hidden flex items-center justify-center">
        <div 
            className="relative w-[800px] h-[600px] transition-transform duration-300"
            style={{ transform: `scale(${tableScale})` }}
        >
            {/* Opponents */}
            {gameState !== GameState.SHUFFLING && players.filter(p => p.id !== 0).map((player) => (
            <div key={player.id} className={`absolute ${getPlayerPositionClass(player.position)} flex flex-col items-center z-10`}>
                <div className={`bg-black/60 px-3 py-1 rounded-full mb-1 border border-white/10 backdrop-blur flex items-center gap-2 shadow-lg transition-all duration-300 ${turn === player.id ? 'ring-4 ring-yellow-400 scale-110 bg-black/80' : ''}`}>
                    <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-sm font-bold border border-blue-400 shadow-inner">
                        {player.avatar}
                    </div>
                    <div className="text-sm font-bold text-white">{player.name}</div>
                    <div className="text-xs text-red-300 font-mono bg-black/50 px-1 rounded ml-1">+{player.roundScore}</div>
                </div>
                <div className="flex -space-x-12">
                    {player.hand.map((card, idx) => (
                        <PlayingCard key={card.id} card={card} faceDown size="sm" className="shadow-lg" />
                    ))}
                </div>
            </div>
            ))}

            {/* Shuffling */}
            {gameState === GameState.SHUFFLING && (
                <div className="absolute inset-0 flex flex-col items-center justify-center z-30">
                    {!isDealing ? (
                        <div className="text-center">
                            {/* Animated Riffle Shuffle Visual */}
                            <div className="mb-8 relative w-48 h-32 flex justify-center items-center">
                                {/* Left Packet */}
                                <div className="absolute w-20 h-28 bg-blue-800 border-2 border-white rounded-lg shadow-xl" 
                                     style={{ animation: 'riffleLeft 0.5s infinite ease-in-out' }}>
                                    <div className="w-full h-full opacity-50 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]"></div>
                                </div>
                                {/* Right Packet */}
                                <div className="absolute w-20 h-28 bg-blue-700 border-2 border-white rounded-lg shadow-xl"
                                     style={{ animation: 'riffleRight 0.5s infinite ease-in-out', zIndex: 5 }}>
                                     <div className="w-full h-full opacity-50 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]"></div>
                                </div>
                            </div>

                            <button 
                                onClick={startShuffleAndDeal}
                                className="bg-yellow-500 hover:bg-yellow-600 text-black font-bold py-3 px-8 rounded-full shadow-lg transform transition active:scale-95 text-xl border-2 border-yellow-700"
                            >
                                {t.SHUFFLE_DEAL}
                            </button>
                        </div>
                    ) : (
                        <div className="relative w-full h-full">
                            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                            <div className="w-24 h-36 bg-blue-800 border border-white rounded-lg shadow-xl"></div>
                            </div>
                            {Array.from({ length: dealingCards }).map((_, i) => {
                                const target = i % 4;
                                let x = 0, y = 0;
                                if(target === 0) y = 250;
                                if(target === 1) x = -300;
                                if(target === 2) y = -250;
                                if(target === 3) x = 300;
                                return (
                                    <div 
                                        key={i} 
                                        className="absolute top-1/2 left-1/2 w-12 h-16 bg-blue-700 border border-white rounded shadow-md transition-all duration-300 ease-out"
                                        style={{ 
                                            transform: `translate(${x}px, ${y}px) rotate(${i*10}deg)`,
                                            opacity: 0,
                                            animation: `deal 0.5s forwards ${i * 0.05}s`
                                        }}
                                    />
                                )
                            })}
                        </div>
                    )}
                </div>
            )}

            {/* Trick Area */}
            {gameState === GameState.PLAYING && (
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 flex justify-center items-center z-20 pointer-events-none">
                    <div className="absolute -top-24 w-[400px] -left-[68px] text-center pointer-events-none z-50">
                        <div className="text-yellow-300 font-bold text-lg drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)] animate-pulse bg-black/40 rounded px-2 inline-block">
                            {statusMessage}
                        </div>
                        {lastTrickWinner && (
                            <div className="mt-2 block w-max mx-auto bg-black/90 text-yellow-300 px-4 py-2 rounded-full border border-yellow-500 shadow-xl text-md font-bold animate-bounce z-50">
                                {lastTrickWinner}
                            </div>
                        )}
                    </div>

                    {currentTrick.map((played, idx) => {
                        let transform = '';
                        
                        // Default trick positions
                        if (played.playerId === 0) transform = 'translate(0px, 60px)';
                        if (played.playerId === 1) transform = 'translate(-80px, 0px) rotate(90deg)';
                        if (played.playerId === 2) transform = 'translate(0px, -60px)';
                        if (played.playerId === 3) transform = 'translate(80px, 0px) rotate(-90deg)';

                        // Collection Animation: Fly to winner
                        let transitionClass = 'transition-all duration-300';
                        if (collectingWinner !== null) {
                            transitionClass = 'transition-all duration-500 ease-in';
                            if (collectingWinner === 0) transform = 'translate(0px, 400px) scale(0.5)';
                            if (collectingWinner === 1) transform = 'translate(-400px, 0px) scale(0.5)';
                            if (collectingWinner === 2) transform = 'translate(0px, -400px) scale(0.5)';
                            if (collectingWinner === 3) transform = 'translate(400px, 0px) scale(0.5)';
                        }

                        return (
                            <div 
                                key={played.card.id} 
                                className={`absolute flex flex-col items-center justify-center ${transitionClass}`}
                                style={{ transform: transform, zIndex: idx + 10 }}
                            >
                                <div className="relative group">
                                    <PlayingCard card={played.card} size="md" className="shadow-2xl" />
                                </div>
                            </div>
                        )
                    })}
                </div>
            )}

            {/* User Hand */}
            {gameState !== GameState.SHUFFLING && (
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-full max-w-3xl flex flex-col items-center z-30">
                    <div className={`mb-2 bg-black/70 px-4 py-1 rounded-full border border-yellow-500/30 flex items-center gap-4 text-white shadow-lg backdrop-blur-sm transition-all duration-300 ${turn === 0 ? 'ring-4 ring-yellow-400 bg-black/80 scale-105' : ''}`}>
                        <div className="w-8 h-8 rounded-full bg-yellow-500 flex items-center justify-center text-lg border-2 border-white/20 shadow-inner">
                            {userProfile?.avatarId || '🧑'}
                        </div>
                        <span className="font-bold text-yellow-400">{userProfile?.name} (You)</span>
                        <div className="h-4 w-px bg-white/20"></div>
                        <span className="text-gray-300 text-sm">{t.POINTS}: <span className="text-red-400 font-mono text-lg">{players[0]?.roundScore}</span></span>
                    </div>
                    
                    <div className="flex justify-center -space-x-8 hover:-space-x-4 transition-all duration-300 w-full overflow-visible px-4 py-4">
                        {players[0]?.hand.map((card, idx) => {
                            const isMyTurn = turn === 0 && gameState === GameState.PLAYING && currentTrick.length < 4 && collectingWinner === null;
                            const isLeading = currentTrick.length === 0;
                            const isFirstTrick = players[0].hand.length === 13;
                            let isForcedFirstCard = false;
                            if (roundNumber === 1 && isFirstTrick && isLeading) {
                                if (card.suit === 'C' && card.rank === 'A') isForcedFirstCard = true;
                            }

                            return (
                                <div key={card.id} className="relative transition-all duration-200 hover:-translate-y-6 hover:z-50" style={{ zIndex: idx }}>
                                    <PlayingCard 
                                        card={card} 
                                        onClick={() => handleCardClick(card)}
                                        disabled={!isMyTurn}
                                        size="md"
                                        className={`${isForcedFirstCard ? 'ring-4 ring-green-500 animate-pulse shadow-[0_0_20px_rgba(34,197,94,0.8)] scale-110 -translate-y-4' : ''}`}
                                    />
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
      </div>

      {/* Round Over Modal */}
      {gameState === GameState.ROUND_OVER && (
        <div className="absolute inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-stone-800 text-white p-6 rounded-2xl w-full max-w-sm shadow-2xl border border-stone-600 transform scale-100 animate-[deal_0.3s_ease-out]">
            <h2 className="text-2xl font-bold mb-4 text-center text-yellow-500">{t.ROUND} {roundNumber}</h2>
            <div className="space-y-3 mb-6">
                {players.map(p => (
                    <div key={p.id} className="flex justify-between items-center p-3 bg-stone-700 rounded-lg border border-stone-600">
                        <div className="flex items-center gap-2">
                             <div className={`w-2 h-full rounded-l ${p.id===0 ? 'bg-yellow-500' : 'bg-gray-500'}`}></div>
                             <span className={p.id===0 ? "text-yellow-300 font-bold" : "text-gray-300"}>{p.name}</span>
                        </div>
                        <div className="text-right flex items-center gap-3">
                            <span className="text-red-400 font-bold bg-black/30 px-2 py-1 rounded">+{p.roundScore}</span>
                            <span className="text-xs text-gray-500 w-16 text-right">{t.TOTAL_SCORE}: {p.totalScore}</span>
                        </div>
                    </div>
                ))}
            </div>
            <button onClick={nextRound} className="w-full py-4 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-500 hover:to-green-600 rounded-xl font-bold text-lg shadow-lg border border-green-500/30">
                Next {t.ROUND}
            </button>
          </div>
        </div>
      )}

      {/* Game Over Modal */}
      {gameState === GameState.GAME_OVER && (
        <div className="absolute inset-0 bg-black/90 z-50 flex items-center justify-center p-4">
          <div className="bg-stone-900 text-white p-8 rounded-3xl w-full max-w-md text-center border-4 border-yellow-600 relative overflow-hidden shadow-[0_0_50px_rgba(234,179,8,0.3)]">
             <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-red-500 via-yellow-500 to-blue-500"></div>
            
            <h2 className="text-4xl font-black mb-1 text-yellow-400 drop-shadow-lg uppercase tracking-wider">{t.GAME_OVER}</h2>
            <p className="text-xs text-gray-400 mb-6 uppercase tracking-widest border-b border-gray-700 pb-2">{t.ENTRY_FEE}</p>
            
            {(() => {
                const sorted = [...players].sort((a,b) => a.totalScore - b.totalScore);
                const winner1 = sorted[0];
                const winner2 = sorted[1];
                const loser2 = sorted[2];
                const loser1 = sorted[3]; 
                const isUserWinner1 = winner1.id === 0;

                return (
                    <div className="mb-8">
                        {isUserWinner1 ? (
                             <>
                                <p className="text-2xl font-bold mb-6 text-green-400 animate-pulse">{t.YOU_WON}</p>
                                {/* Confetti Effect only on win */}
                                <div className="fixed inset-0 pointer-events-none" style={{zIndex: 0}}>
                                    {[...Array(20)].map((_, i) => (
                                        <div 
                                            key={i} 
                                            className="absolute w-2 h-2 bg-yellow-400 rounded-sm"
                                            style={{
                                                top: '-10px',
                                                left: `${Math.random() * 100}%`,
                                                animation: `confetti-fall ${2 + Math.random() * 3}s linear infinite`,
                                                backgroundColor: ['#facc15', '#ef4444', '#3b82f6', '#22c55e'][Math.floor(Math.random() * 4)]
                                            }}
                                        ></div>
                                    ))}
                                </div>
                             </>
                        ) : (
                             <p className="text-xl font-bold mb-6 text-gray-300">{t.GAME_OVER}</p>
                        )}
                       
                        <div className="bg-stone-800 rounded-xl overflow-hidden border border-stone-700 text-left relative z-10">
                            {/* 1st Winner */}
                            <div className="flex justify-between items-center p-3 bg-green-900/40 border-b border-stone-700">
                                <div className="flex items-center gap-2">
                                    <span className="text-xl">🏆</span>
                                    <div>
                                        <div className={`font-bold ${winner1.id===0 ? 'text-green-300' : 'text-white'}`}>{winner1.name} <span className="text-xs opacity-70">(1st)</span></div>
                                        <div className="text-xs text-gray-400">{t.TOTAL_SCORE}: {winner1.totalScore}</div>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <div className="text-green-400 font-bold text-lg">+ ₹20</div>
                                    <div className="text-[10px] text-green-500/80">{t.PROFIT}: ₹10</div>
                                </div>
                            </div>
                            {/* 2nd Winner */}
                            <div className="flex justify-between items-center p-3 bg-green-900/20 border-b border-stone-700">
                                <div className="flex items-center gap-2">
                                    <span className="text-xl">🥈</span>
                                    <div>
                                        <div className={`font-bold ${winner2.id===0 ? 'text-green-200' : 'text-gray-200'}`}>{winner2.name} <span className="text-xs opacity-70">(2nd)</span></div>
                                        <div className="text-xs text-gray-400">{t.TOTAL_SCORE}: {winner2.totalScore}</div>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <div className="text-green-300 font-bold text-lg">+ ₹15</div>
                                    <div className="text-[10px] text-green-500/80">{t.PROFIT}: ₹5</div>
                                </div>
                            </div>
                            {/* 2nd Loser */}
                            <div className="flex justify-between items-center p-3 bg-red-900/10 border-b border-stone-700">
                                <div className="flex items-center gap-2">
                                    <span className="text-xl opacity-50">🥉</span>
                                    <div>
                                        <div className={`font-bold ${loser2.id===0 ? 'text-orange-200' : 'text-gray-400'}`}>{loser2.name} <span className="text-xs opacity-70">(3rd)</span></div>
                                        <div className="text-xs text-gray-400">{t.TOTAL_SCORE}: {loser2.totalScore}</div>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <div className="text-orange-400 font-bold text-lg">- ₹5</div>
                                    <div className="text-[10px] text-orange-500/80">₹5 {t.LOST}</div>
                                </div>
                            </div>
                             {/* 1st Loser */}
                             <div className="flex justify-between items-center p-3 bg-red-900/30">
                                <div className="flex items-center gap-2">
                                    <span className="text-xl">💀</span>
                                    <div>
                                        <div className={`font-bold ${loser1.id===0 ? 'text-red-300' : 'text-gray-400'}`}>{loser1.name} <span className="text-xs opacity-70">(Last)</span></div>
                                        <div className="text-xs text-gray-400">{t.TOTAL_SCORE}: {loser1.totalScore}</div>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <div className="text-red-500 font-bold text-lg">- ₹10</div>
                                    <div className="text-[10px] text-red-500/80">₹10 {t.LOST}</div>
                                </div>
                            </div>
                        </div>
                    </div>
                )
            })()}

            <button onClick={() => setView('DASHBOARD')} className="w-full py-4 bg-blue-600 hover:bg-blue-500 rounded-xl font-bold shadow-xl transition-transform active:scale-95">
                {t.DASHBOARD_BTN}
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
