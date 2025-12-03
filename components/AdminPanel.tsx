
import React, { useState, useEffect } from 'react';
import { UserProfile } from '../types';
import { getAllUsers, adminBlockUser, adminUpdateUser } from '../utils/adminLogic';
import { TRANSLATIONS, Language } from '../utils/translations';

interface Props {
    onLogout: () => void;
    language: Language;
}

export default function AdminPanel({ onLogout, language }: Props) {
    const [users, setUsers] = useState<UserProfile[]>([]);
    const [search, setSearch] = useState('');
    const [editingUser, setEditingUser] = useState<UserProfile | null>(null);

    const t = TRANSLATIONS[language];

    useEffect(() => {
        loadUsers();
    }, []);

    const loadUsers = () => {
        const all = getAllUsers();
        setUsers(all);
    };

    const handleToggleBlock = (mobile: string, currentStatus: boolean | undefined) => {
        adminBlockUser(mobile, !currentStatus);
        loadUsers(); // Refresh
    };

    const handleSaveEdit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingUser) {
            adminUpdateUser(editingUser);
            setEditingUser(null);
            loadUsers();
        }
    };

    const filteredUsers = users.filter(u => 
        u.name.toLowerCase().includes(search.toLowerCase()) || 
        u.mobile.includes(search)
    );

    return (
        // Added text-gray-900 to override the global text-white from body
        <div className="h-screen w-screen bg-gray-100 text-gray-900 flex flex-col font-sans">
            {/* Header */}
            <div className="bg-slate-800 text-white p-4 flex justify-between items-center shadow-md">
                <h1 className="text-xl font-bold flex items-center gap-2">
                    🛡️ {t.ADMIN_PANEL}
                </h1>
                <button onClick={onLogout} className="bg-red-500 hover:bg-red-600 px-4 py-2 rounded text-sm font-bold text-white">
                    {t.LOGOUT}
                </button>
            </div>

            <div className="flex-1 p-6 overflow-hidden flex flex-col max-w-5xl mx-auto w-full">
                
                {/* Stats */}
                <div className="grid grid-cols-3 gap-4 mb-6">
                    <div className="bg-white p-4 rounded-lg shadow border-l-4 border-blue-500 text-gray-800">
                        <div className="text-gray-500 text-xs font-bold uppercase">Total Users</div>
                        <div className="text-2xl font-bold">{users.length}</div>
                    </div>
                    <div className="bg-white p-4 rounded-lg shadow border-l-4 border-green-500 text-gray-800">
                        <div className="text-gray-500 text-xs font-bold uppercase">Active</div>
                        <div className="text-2xl font-bold">{users.filter(u => !u.isBlocked).length}</div>
                    </div>
                    <div className="bg-white p-4 rounded-lg shadow border-l-4 border-red-500 text-gray-800">
                        <div className="text-gray-500 text-xs font-bold uppercase">Blocked</div>
                        <div className="text-2xl font-bold">{users.filter(u => u.isBlocked).length}</div>
                    </div>
                </div>

                {/* Search */}
                <div className="mb-4">
                    <input 
                        type="text" 
                        placeholder="Search by Name or Mobile..." 
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full p-3 rounded-lg border border-gray-300 shadow-sm focus:ring-2 focus:ring-blue-500 outline-none text-gray-900 bg-white"
                    />
                </div>

                {/* Table */}
                <div className="bg-white rounded-lg shadow overflow-hidden flex-1 overflow-y-auto">
                    <table className="w-full text-left border-collapse">
                        <thead className="bg-gray-50 sticky top-0">
                            <tr>
                                <th className="p-4 border-b text-xs font-bold text-gray-500 uppercase">User</th>
                                <th className="p-4 border-b text-xs font-bold text-gray-500 uppercase">Mobile</th>
                                <th className="p-4 border-b text-xs font-bold text-gray-500 uppercase">Stats</th>
                                <th className="p-4 border-b text-xs font-bold text-gray-500 uppercase text-center">{t.STATUS}</th>
                                <th className="p-4 border-b text-xs font-bold text-gray-500 uppercase text-right">{t.ACTIONS}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {filteredUsers.map(user => (
                                <tr key={user.mobile} className="hover:bg-gray-50 transition-colors">
                                    <td className="p-4 flex items-center gap-3">
                                        <span className="text-2xl">{user.avatarId || '🧑'}</span>
                                        <span className="font-medium text-gray-800">{user.name}</span>
                                    </td>
                                    <td className="p-4 text-gray-600 font-mono">{user.mobile}</td>
                                    <td className="p-4 text-sm text-gray-700">
                                        <div>Matches: {user.gamesPlayed}</div>
                                        <div className="text-green-600">Won: {user.gamesWon}</div>
                                    </td>
                                    <td className="p-4 text-center">
                                        {user.isBlocked ? (
                                            <span className="bg-red-100 text-red-700 px-2 py-1 rounded text-xs font-bold">{t.BLOCKED}</span>
                                        ) : (
                                            <span className="bg-green-100 text-green-700 px-2 py-1 rounded text-xs font-bold">{t.ACTIVE}</span>
                                        )}
                                    </td>
                                    <td className="p-4 text-right space-x-2">
                                        <button 
                                            onClick={() => setEditingUser({...user})}
                                            className="text-blue-600 hover:text-blue-800 font-medium text-sm border border-blue-200 px-3 py-1 rounded hover:bg-blue-50"
                                        >
                                            Edit
                                        </button>
                                        <button 
                                            onClick={() => handleToggleBlock(user.mobile, user.isBlocked)}
                                            className={`text-sm font-medium px-3 py-1 rounded border ${user.isBlocked ? 'text-green-600 border-green-200 hover:bg-green-50' : 'text-red-600 border-red-200 hover:bg-red-50'}`}
                                        >
                                            {user.isBlocked ? t.UNBLOCK : t.BLOCK}
                                        </button>
                                    </td>
                                </tr>
                            ))}
                            {filteredUsers.length === 0 && (
                                <tr>
                                    <td colSpan={5} className="p-8 text-center text-gray-500">No users found.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Edit Modal */}
            {editingUser && (
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white p-6 rounded-lg shadow-xl w-full max-w-sm text-gray-900">
                        <h3 className="text-lg font-bold mb-4">Edit User</h3>
                        <form onSubmit={handleSaveEdit} className="space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-gray-500 mb-1">Name</label>
                                <input 
                                    type="text" 
                                    value={editingUser.name} 
                                    onChange={e => setEditingUser({...editingUser, name: e.target.value})}
                                    className="w-full border p-2 rounded text-gray-900 bg-white border-gray-300"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-500 mb-1">Mobile</label>
                                <input 
                                    type="text" 
                                    value={editingUser.mobile} 
                                    onChange={e => setEditingUser({...editingUser, mobile: e.target.value})}
                                    className="w-full border p-2 rounded text-gray-900 bg-white border-gray-300"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-500 mb-1">Avatar</label>
                                <input 
                                    type="text" 
                                    value={editingUser.avatarId} 
                                    onChange={e => setEditingUser({...editingUser, avatarId: e.target.value})}
                                    className="w-full border p-2 rounded text-gray-900 bg-white border-gray-300"
                                />
                            </div>
                            <div className="flex gap-2 pt-2">
                                <button type="button" onClick={() => setEditingUser(null)} className="flex-1 bg-gray-200 p-2 rounded font-bold text-gray-700">Cancel</button>
                                <button type="submit" className="flex-1 bg-blue-600 p-2 rounded font-bold text-white">Save</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
