
import React, { useState } from 'react';
import { TRANSLATIONS, Language } from '../utils/translations';

interface Props {
    onLogin: (name: string, mobile: string) => void;
    onAdminLogin: () => void; // New prop for admin route
    language: Language;
    onSetLanguage: (lang: Language) => void;
}

export default function LoginScreen({ onLogin, onAdminLogin, language, onSetLanguage }: Props) {
    const [name, setName] = useState('');
    const [mobile, setMobile] = useState('');
    const [error, setError] = useState('');

    const t = TRANSLATIONS[language];

    // Handle Name Input: Allow only letters and spaces
    const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value;
        if (/^[a-zA-Z\s]*$/.test(val)) {
            setName(val);
        }
    };

    // Handle Mobile Input: Allow only numbers, max 10
    const handleMobileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value;
        if (/^\d*$/.test(val)) {
            if (val.length <= 10) {
                setMobile(val);
            }
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        
        // Trim inputs
        const trimmedName = name.trim();
        const trimmedMobile = mobile.trim();

        if (!trimmedName || !trimmedMobile) {
            setError(t.FILL_FIELDS);
            return;
        }

        // Strict Name Validation: At least 3 chars
        if (trimmedName.length < 3) {
            setError(t.INVALID_NAME);
            return;
        }

        // Check for dummy names (e.g. AAAAA) - Checks if all chars are the same
        if (/^([a-zA-Z])\1+$/.test(trimmedName.replace(/\s/g, ''))) {
            setError(t.INVALID_NAME_DUMMY);
            return;
        }

        // Strict Indian Mobile Validation: 10 digits, starts with 6,7,8,9
        const indianMobileRegex = /^[6-9]\d{9}$/;
        if (!indianMobileRegex.test(trimmedMobile)) {
            setError(t.INVALID_MOBILE);
            return;
        }

        // Check for dummy numbers (e.g. 9999999999) - Checks if all digits are the same
        if (/^(\d)\1{9}$/.test(trimmedMobile)) {
             setError(t.INVALID_MOBILE_DUMMY);
             return;
        }

        onLogin(trimmedName, trimmedMobile);
    };

    return (
        <div className="h-screen w-screen bg-slate-900 flex flex-col items-center justify-center p-6 relative overflow-hidden text-gray-800">
            <div className="absolute inset-0 opacity-10 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] pointer-events-none"></div>
            
            {/* Language Toggle */}
            <div className="absolute top-4 right-4 z-20 flex gap-2">
                <button 
                    onClick={() => onSetLanguage('en')}
                    className={`px-3 py-1 rounded-full text-sm font-bold border transition-colors ${language === 'en' ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-800 text-gray-400 border-gray-700'}`}
                >
                    EN
                </button>
                <button 
                    onClick={() => onSetLanguage('hi')}
                    className={`px-3 py-1 rounded-full text-sm font-bold border transition-colors ${language === 'hi' ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-800 text-gray-400 border-gray-700'}`}
                >
                    हिंदी
                </button>
            </div>

            <div className="z-10 w-full max-w-md bg-white p-8 rounded-2xl shadow-2xl border border-gray-200 relative">
                <div className="text-center mb-8">
                    <h1 className="text-4xl font-black text-blue-600 mb-2 drop-shadow-sm">{t.APP_NAME}</h1>
                    <p className="text-gray-500 text-sm">{language === 'en' ? 'Secure Login' : 'सुरक्षित लॉगिन'}</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div>
                        <label className="block text-gray-600 text-sm font-bold mb-2">{t.ENTER_NAME}</label>
                        <input 
                            type="text" 
                            value={name}
                            onChange={handleNameChange}
                            className="w-full bg-gray-50 text-black border border-gray-300 rounded-lg py-3 px-4 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all font-bold"
                        />
                    </div>
                    <div>
                        <label className="block text-gray-600 text-sm font-bold mb-2">{t.MOBILE_NUMBER}</label>
                        <input 
                            type="tel" 
                            value={mobile}
                            onChange={handleMobileChange}
                            className="w-full bg-gray-50 text-black border border-gray-300 rounded-lg py-3 px-4 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all font-mono font-bold tracking-widest"
                        />
                    </div>

                    {error && <div className="bg-red-50 border-l-4 border-red-500 text-red-700 p-3 text-sm font-bold animate-pulse">{error}</div>}

                    <button 
                        type="submit"
                        className="w-full bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-bold py-4 rounded-xl shadow-lg transform transition active:scale-95"
                    >
                        {t.SUBMIT_PLAY}
                    </button>
                </form>

                {/* Secret Admin Button */}
                <div className="flex justify-center mt-6">
                    <button 
                        onClick={onAdminLogin}
                        className="text-xs text-gray-400 hover:text-blue-500 font-bold border border-gray-200 px-3 py-1 rounded hover:border-blue-300 transition-colors"
                    >
                        {t.ADMIN_LOGIN}
                    </button>
                </div>
            </div>
            
            <div className="mt-8 text-center text-gray-400 text-xs opacity-70">
                {t.LOGIN_FOOTER}
            </div>
        </div>
    );
}
