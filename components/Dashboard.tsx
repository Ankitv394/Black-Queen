
import React, { useState } from 'react';
import { UserProfile } from '../types';
import { TRANSLATIONS, Language } from '../utils/translations';

interface Props {
    profile: UserProfile;
    onPlay: () => void;
    onLogout: () => void;
    onUpdateProfile: (name: string, mobile: string, avatarId: string, botNames?: string[]) => void;
    theme: 'light' | 'dark';
    onToggleTheme: () => void;
    language: Language;
    onSetLanguage: (lang: Language) => void;
}

const AVATARS = ["🧑", "👩", "👨‍🦱", "👩‍🦰", "🧔", "👵", "🦁", "🐯", "🤖", "👽", "🤠", "😎"];

export default function Dashboard({ profile, onPlay, onLogout, onUpdateProfile, theme, onToggleTheme, language, onSetLanguage }: Props) {
    // Edit Profile State
    const [showEditModal, setShowEditModal] = useState(false);
    const [editName, setEditName] = useState(profile.name);
    const [editMobile, setEditMobile] = useState(profile.mobile);
    const [editAvatar, setEditAvatar] = useState(profile.avatarId || "🧑");
    const [error, setError] = useState('');

    // Bot Name State
    const [showBotModal, setShowBotModal] = useState(false);
    const [bot1Name, setBot1Name] = useState(profile.botNames?.[0] || 'A');
    const [bot2Name, setBot2Name] = useState(profile.botNames?.[1] || 'B');
    const [bot3Name, setBot3Name] = useState(profile.botNames?.[2] || 'C');

    // Rules Modal State
    const [showRulesModal, setShowRulesModal] = useState(false);

    const t = TRANSLATIONS[language];

    const handleOpenEdit = () => {
        setEditName(profile.name);
        setEditMobile(profile.mobile);
        setEditAvatar(profile.avatarId || "🧑");
        setError('');
        setShowEditModal(true);
    };

    const handleSaveProfile = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editName.trim() || !editMobile.trim()) {
            setError(t.FILL_FIELDS);
            return;
        }
        if (editMobile.length < 10) {
            setError(t.INVALID_MOBILE);
            return;
        }
        onUpdateProfile(editName, editMobile, editAvatar, profile.botNames);
        setShowEditModal(false);
    };

    const handleSaveBots = (e: React.FormEvent) => {
        e.preventDefault();
        const newBotNames = [
            bot1Name.trim() || 'A',
            bot2Name.trim() || 'B',
            bot3Name.trim() || 'C'
        ];
        onUpdateProfile(profile.name, profile.mobile, profile.avatarId, newBotNames);
        setShowBotModal(false);
    };

    const isDark = theme === 'dark';

    // "Winzo-like" UI Variables
    const mainBg = isDark 
        ? 'bg-slate-900' 
        : 'bg-indigo-50'; // Softer blue background
    
    const cardBg = isDark 
        ? 'bg-slate-800 border-slate-700' 
        : 'bg-white border-white shadow-lg shadow-indigo-100';

    return (
        <div className={`h-screen w-screen flex flex-col relative font-sans transition-colors duration-300 ${mainBg} overflow-hidden`}>
             
             {/* Decorative Background Blobs */}
             <div className="absolute top-0 left-0 w-64 h-64 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob"></div>
             <div className="absolute top-0 right-0 w-64 h-64 bg-yellow-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-2000"></div>
             <div className="absolute -bottom-32 left-20 w-80 h-80 bg-pink-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-4000"></div>

             {/* Top Bar - Glassmorphism */}
             <div className={`px-5 py-4 flex justify-between items-center z-10 sticky top-0 backdrop-blur-md border-b border-white/10 ${isDark ? 'bg-slate-900/80' : 'bg-white/60'}`}>
                 <div className="flex items-center gap-3">
                     <div 
                        onClick={handleOpenEdit}
                        className="relative cursor-pointer group"
                     >
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-violet-500 to-fuchsia-500 flex items-center justify-center text-2xl shadow-lg border-2 border-white ring-2 ring-violet-200">
                            {profile.avatarId || "🧑"}
                        </div>
                        <div className="absolute -bottom-1 -right-1 bg-white rounded-full p-0.5 shadow">
                            <svg className="w-3 h-3 text-violet-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                        </div>
                     </div>
                     <div>
                         <div className={`font-black text-lg leading-tight ${isDark ? 'text-white' : 'text-slate-800'}`}>
                             {profile.name}
                         </div>
                         <div className={`text-xs font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{profile.mobile}</div>
                     </div>
                 </div>
                 
                 <div className="flex items-center gap-2">
                    {/* Language Switcher - Pill Shape */}
                    <button 
                        onClick={() => onSetLanguage(language === 'en' ? 'hi' : 'en')} 
                        className="relative overflow-hidden rounded-full border border-violet-200 shadow-sm group"
                    >
                        <div className={`flex items-center ${language === 'en' ? 'bg-indigo-600' : 'bg-orange-500'} text-white`}>
                            <span className="px-3 py-1.5 text-xs font-bold w-12 text-center transition-all">
                                {language === 'en' ? 'EN' : 'हिंदी'}
                            </span>
                        </div>
                    </button>

                    <button 
                        onClick={onLogout} 
                        className="w-8 h-8 rounded-full bg-red-50 text-red-500 flex items-center justify-center hover:bg-red-100 transition-colors"
                    >
                         <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />
                        </svg>
                    </button>
                 </div>
             </div>

             <div className="flex-1 p-5 flex flex-col items-center gap-6 overflow-y-auto z-10 w-full max-w-lg mx-auto">
                 
                 {/* Hero Section Split: Title (Left) + Rules (Right) */}
                 <div className="w-full flex gap-3 h-32">
                     {/* Blue Hero Card */}
                     <div className="flex-[2] bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-700 rounded-[2rem] p-5 shadow-xl shadow-indigo-200 relative overflow-hidden flex flex-col justify-center border-b-4 border-indigo-900">
                         {/* Pattern Overlay */}
                         <div className="absolute inset-0 opacity-10 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]"></div>
                         <h2 className="text-2xl font-black text-white italic tracking-wide relative z-10 drop-shadow-md">
                            {t.APP_NAME}
                         </h2>
                         <div className="flex gap-2 mt-2 relative z-10">
                             <span className="bg-white/20 text-white text-[10px] font-bold px-2 py-0.5 rounded-md backdrop-blur-sm">4P</span>
                             <span className="bg-white/20 text-white text-[10px] font-bold px-2 py-0.5 rounded-md backdrop-blur-sm">No Joker</span>
                         </div>
                     </div>

                     {/* Rules Box - Right Side */}
                     <button 
                        onClick={() => setShowRulesModal(true)}
                        className="flex-1 bg-gradient-to-br from-fuchsia-500 to-pink-600 rounded-[2rem] p-3 shadow-xl shadow-pink-200 flex flex-col items-center justify-center text-white border-b-4 border-pink-800 active:translate-y-1 active:border-b-0 transition-all cursor-pointer group"
                     >
                         <div className="text-3xl mb-1 group-hover:scale-110 transition-transform">📜</div>
                         <div className="text-[10px] font-black uppercase text-center leading-tight">
                            {language === 'en' ? 'Game Rules' : 'नियम'}
                         </div>
                     </button>
                 </div>

                 {/* Play Button */}
                 <div className="w-full">
                    <button 
                        onClick={onPlay}
                        className="w-full relative group"
                    >
                        <div className="absolute -inset-1 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-[2rem] blur opacity-40 group-hover:opacity-75 transition duration-200"></div>
                        <div className="relative w-full bg-gradient-to-r from-yellow-400 to-orange-500 hover:from-yellow-300 hover:to-orange-400 text-black font-black text-2xl py-6 rounded-[2rem] shadow-xl border-b-[6px] border-orange-700 active:border-b-0 active:translate-y-1.5 transition-all flex items-center justify-center gap-3">
                            <span className="text-3xl drop-shadow-sm">▶️</span>
                            <span className="tracking-wider uppercase drop-shadow-sm text-amber-900">{t.PLAY_GAME}</span>
                        </div>
                    </button>
                 </div>

                 {/* Bot Names Button */}
                 <button 
                    onClick={() => setShowBotModal(true)}
                    className={`w-full p-4 rounded-3xl border-2 flex items-center justify-between transition-all active:scale-95 ${cardBg} ${isDark ? 'hover:bg-slate-700' : 'hover:bg-indigo-50 border-indigo-100'}`}
                 >
                     <div className="flex items-center gap-3">
                         <div className="w-10 h-10 rounded-full bg-cyan-100 text-cyan-600 flex items-center justify-center text-xl">🤖</div>
                         <div className="text-left">
                            <div className={`font-bold text-sm ${isDark ? 'text-white' : 'text-slate-800'}`}>{t.BOT_NAMES}</div>
                            <div className="text-[10px] text-slate-400">{t.OTHER_PLAYERS}</div>
                         </div>
                     </div>
                     <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center">
                         <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4 text-slate-400">
                             <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                         </svg>
                     </div>
                 </button>

                 {/* Stats Grid */}
                 <div className="w-full grid grid-cols-2 gap-4">
                     <div className={`p-4 rounded-3xl border-2 flex flex-col items-center justify-center gap-1 transition-colors ${cardBg} ${isDark ? 'border-slate-700' : 'border-indigo-50'}`}>
                         <div className="text-2xl">🎮</div>
                         <div className={`text-2xl font-black ${isDark ? 'text-white' : 'text-slate-800'}`}>{profile.gamesPlayed}</div>
                         <div className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">{t.MATCHES_PLAYED}</div>
                     </div>
                     <div className={`p-4 rounded-3xl border-2 flex flex-col items-center justify-center gap-1 transition-colors ${cardBg} ${isDark ? 'border-slate-700' : 'border-indigo-50'}`}>
                         <div className="text-2xl">🏆</div>
                         <div className="text-2xl font-black text-green-500">{profile.gamesWon}</div>
                         <div className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">{t.WON}</div>
                     </div>
                 </div>

             </div>

             {/* Rules Modal */}
             {showRulesModal && (
                 <div className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
                     <div className={`${isDark ? 'bg-slate-800 border-slate-600 text-white' : 'bg-white border-white text-slate-800'} w-full max-w-lg p-6 rounded-[2rem] shadow-2xl border-4 relative max-h-[85vh] overflow-y-auto animate-scale-up`}>
                        <div className="absolute top-4 right-4">
                            <button onClick={() => setShowRulesModal(false)} className="w-8 h-8 rounded-full bg-slate-100 hover:bg-red-100 text-slate-500 hover:text-red-500 flex items-center justify-center transition-colors">
                                ✕
                            </button>
                        </div>
                        <h3 className="text-2xl font-black mb-6 text-center bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-violet-600 uppercase tracking-wide">
                            {t.RULES_HEADING}
                        </h3>
                        <div className="space-y-4 text-sm font-medium leading-relaxed">
                            <p className="bg-indigo-50 text-indigo-800 p-3 rounded-xl border border-indigo-100">{t.RULE_1}</p>
                            <p className="pl-2 border-l-4 border-blue-500">{t.RULE_2}</p>
                            <p className="pl-2 border-l-4 border-purple-500">{t.RULE_3}</p>
                            <p className="font-bold text-slate-600 dark:text-slate-300">{t.RULE_4}</p>
                            <div className="flex gap-2 items-center bg-red-50 text-red-800 p-3 rounded-xl border border-red-100">
                                <span className="text-2xl">💔</span>
                                <p>{t.RULE_5}</p>
                            </div>
                            <p>{t.RULE_6}</p>
                            <p className="text-green-600 font-bold bg-green-50 p-2 rounded-lg text-center">{t.RULE_7}</p>
                        </div>
                        <button onClick={() => setShowRulesModal(false)} className="w-full mt-8 py-4 bg-slate-800 hover:bg-slate-700 text-white rounded-2xl font-bold shadow-lg">
                            {t.CANCEL}
                        </button>
                     </div>
                 </div>
             )}

             {/* Edit Profile Modal */}
             {showEditModal && (
                 <div className="absolute inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-sm">
                     <div className={`${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-white'} w-full max-w-sm p-6 rounded-[2rem] shadow-2xl border-4 animate-scale-up`}>
                         <h3 className={`text-xl font-black mb-6 text-center ${isDark ? 'text-white' : 'text-slate-800'}`}>{t.EDIT_PROFILE}</h3>
                         <form onSubmit={handleSaveProfile} className="space-y-4">
                            <div>
                                <label className="block text-slate-400 text-xs font-bold mb-2 uppercase tracking-wide">{t.SELECT_AVATAR}</label>
                                <div className="grid grid-cols-4 gap-2">
                                    {AVATARS.map(av => (
                                        <button 
                                            key={av}
                                            type="button"
                                            onClick={() => setEditAvatar(av)}
                                            className={`text-2xl p-2 rounded-xl transition-all ${editAvatar === av ? 'bg-blue-100 ring-2 ring-blue-500 scale-110' : 'bg-slate-50 hover:bg-slate-100'}`}
                                        >
                                            {av}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className="space-y-3">
                                <input 
                                    type="text" 
                                    value={editName}
                                    onChange={(e) => setEditName(e.target.value)}
                                    placeholder={t.NAME}
                                    className="w-full rounded-xl p-3 bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-slate-700"
                                />
                                <input 
                                    type="tel" 
                                    value={editMobile}
                                    onChange={(e) => setEditMobile(e.target.value)}
                                    placeholder={t.MOBILE}
                                    className="w-full rounded-xl p-3 bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-slate-700"
                                />
                            </div>
                            {error && <p className="text-red-500 text-xs font-bold text-center">{error}</p>}
                            <div className="flex gap-3 pt-4">
                                <button 
                                    type="button" 
                                    onClick={() => setShowEditModal(false)}
                                    className="flex-1 py-3 rounded-xl font-bold bg-slate-100 text-slate-500 hover:bg-slate-200 transition-colors"
                                >
                                    {t.CANCEL}
                                </button>
                                <button 
                                    type="submit" 
                                    className="flex-1 py-3 bg-blue-600 hover:bg-blue-700 rounded-xl text-white font-bold shadow-lg shadow-blue-200 transition-colors"
                                >
                                    {t.SAVE}
                                </button>
                            </div>
                         </form>
                     </div>
                 </div>
             )}

             {/* Bot Name Modal */}
             {showBotModal && (
                 <div className="absolute inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-sm">
                     <div className={`${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-white'} w-full max-w-sm p-6 rounded-[2rem] shadow-2xl border-4 animate-scale-up`}>
                         <h3 className={`text-xl font-black mb-6 text-center ${isDark ? 'text-white' : 'text-slate-800'}`}>{t.OTHER_PLAYERS}</h3>
                         <form onSubmit={handleSaveBots} className="space-y-3">
                            {[{label: t.LEFT_PLAYER, val: bot1Name, set: setBot1Name}, {label: t.TOP_PLAYER, val: bot2Name, set: setBot2Name}, {label: t.RIGHT_PLAYER, val: bot3Name, set: setBot3Name}].map((item, i) => (
                                <div key={i}>
                                    <label className="text-xs font-bold text-slate-400 ml-1">{item.label}</label>
                                    <input type="text" value={item.val} onChange={(e) => item.set(e.target.value)} className="w-full rounded-xl p-3 bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-green-500 font-bold text-slate-700" />
                                </div>
                            ))}

                            <div className="flex gap-3 pt-4">
                                <button 
                                    type="button" 
                                    onClick={() => setShowBotModal(false)}
                                    className="flex-1 py-3 rounded-xl font-bold bg-slate-100 text-slate-500 hover:bg-slate-200"
                                >
                                    {t.CANCEL}
                                </button>
                                <button 
                                    type="submit" 
                                    className="flex-1 py-3 bg-green-500 hover:bg-green-600 rounded-xl text-white font-bold shadow-lg shadow-green-200"
                                >
                                    {t.SAVE_NAMES}
                                </button>
                            </div>
                         </form>
                     </div>
                 </div>
             )}
        </div>
    );
}
