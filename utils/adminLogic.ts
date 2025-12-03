
import { UserProfile } from '../types';

const DB_KEY = 'bq_users_db';

// Simulate fetching all users from a backend
export const getAllUsers = (): UserProfile[] => {
  const data = localStorage.getItem(DB_KEY);
  return data ? JSON.parse(data) : [];
};

// Simulate logging in or registering a user
export const loginOrRegisterUser = (name: string, mobile: string): { success: boolean; user?: UserProfile; message?: string } => {
  const users = getAllUsers();
  
  // Check if exists
  let user = users.find(u => u.mobile === mobile);

  if (user) {
    // Check if blocked
    if (user.isBlocked) {
      return { success: false, message: 'BLOCK_MSG' };
    }
    // Update name if changed on login (optional, but good for UX)
    user.name = name; 
    saveUserToDb(user); // Save updated name
    return { success: true, user };
  } else {
    // Register new
    const newUser: UserProfile = {
      id: Date.now().toString(),
      name,
      mobile,
      gamesPlayed: 0,
      gamesWon: 0,
      theme: 'light',
      avatarId: '🧑',
      botNames: ['A', 'B', 'C'],
      language: 'en',
      isBlocked: false
    };
    users.push(newUser);
    localStorage.setItem(DB_KEY, JSON.stringify(users));
    return { success: true, user: newUser };
  }
};

// Save a single user state back to the "DB"
export const saveUserToDb = (updatedUser: UserProfile) => {
  const users = getAllUsers();
  const index = users.findIndex(u => u.mobile === updatedUser.mobile);
  if (index !== -1) {
    users[index] = updatedUser;
    localStorage.setItem(DB_KEY, JSON.stringify(users));
  }
};

// --- Admin Functions ---

export const adminUpdateUser = (updatedUser: UserProfile) => {
    saveUserToDb(updatedUser);
};

export const adminBlockUser = (mobile: string, blockStatus: boolean) => {
    const users = getAllUsers();
    const user = users.find(u => u.mobile === mobile);
    if (user) {
        user.isBlocked = blockStatus;
        localStorage.setItem(DB_KEY, JSON.stringify(users));
    }
};

export const adminDeleteUser = (mobile: string) => {
    let users = getAllUsers();
    users = users.filter(u => u.mobile !== mobile);
    localStorage.setItem(DB_KEY, JSON.stringify(users));
};
