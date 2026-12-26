import {
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged as firebaseOnAuthStateChanged,
  type User
} from 'firebase/auth';
import { auth, isFirebaseActive } from '../firebase/config';
import type { AdminUser } from '../types';

const ADMIN_STORAGE_KEY = 'greenshadow_admin_auth_v2';

export const getLocalAdminUser = (): AdminUser | null => {
  if (!isFirebaseActive()) return null;
  try {
    const saved = localStorage.getItem(ADMIN_STORAGE_KEY);
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
};

export async function createAdminAccount(_email: string, _password: string, _name?: string): Promise<AdminUser> {
  throw new Error('Staff accounts can only be created by the owner in the Firebase Console.');
}

export async function loginAdmin(email: string, password: string): Promise<AdminUser> {
  if (isFirebaseActive() && auth) {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user: User = userCredential.user;
      const adminData: AdminUser = {
        id: user.uid,
        email: user.email || email,
        name: user.displayName || email.split('@')[0] || 'Staff Member',
        role: 'admin'
      };
      localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(adminData));
      return adminData;
    } catch (err: any) {
      console.error('Firebase Auth error:', err);
      let userFriendlyMsg = 'Authentication failed. Please verify credentials.';
      if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        userFriendlyMsg = 'Invalid email or password. Please check your staff credentials.';
      } else if (err.code === 'auth/too-many-requests') {
        userFriendlyMsg = 'Too many failed login attempts. Access temporarily restricted.';
      }
      throw new Error(userFriendlyMsg);
    }
  }

  // Fail closed: without Firebase Auth there is no way to verify a staff member
  throw new Error('Staff login is unavailable until Firebase Authentication is configured.');
}

export async function logoutAdmin(): Promise<void> {
  localStorage.removeItem(ADMIN_STORAGE_KEY);
  if (isFirebaseActive() && auth) {
    try {
      await firebaseSignOut(auth);
    } catch (err) {
      console.warn('Firebase logout warning:', err);
    }
  }
}

export function subscribeToAdminAuth(callback: (user: AdminUser | null) => void): () => void {
  if (isFirebaseActive() && auth) {
    return firebaseOnAuthStateChanged(auth, (user) => {
      if (user) {
        const admin: AdminUser = {
          id: user.uid,
          email: user.email || 'staff@thegreenshadow.com',
          name: user.displayName || 'Restaurant Staff',
          role: 'admin'
        };
        localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(admin));
        callback(admin);
      } else {
        localStorage.removeItem(ADMIN_STORAGE_KEY);
        callback(null);
      }
    });
  }

  // No auth backend: nobody is signed in
  localStorage.removeItem(ADMIN_STORAGE_KEY);
  callback(null);
  return () => {};
}
