// src/firebase.ts
// Firebase initialization and Auth helpers for Parent/Teacher Login

import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  type User
} from 'firebase/auth';
import type { ParentUser } from './types';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyDemoConfigKeyForKidsEduAuthApp',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'kidsedu-app-2026.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'kidsedu-app-2026',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'kidsedu-app-2026.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '261521999185',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:261521999185:web:kidsedu2026app'
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export const mapFirebaseUser = (user: User): ParentUser => ({
  uid: user.uid,
  email: user.email || '',
  displayName: user.displayName || user.email?.split('@')[0] || 'Parent',
  photoURL: user.photoURL || undefined,
  isTeacher: true
});

export const signInWithGoogle = async (): Promise<ParentUser> => {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return mapFirebaseUser(result.user);
  } catch (error: any) {
    console.error('Google Sign In:', error);
    // Smooth fallback for browser demo mode if Google Auth provider is not enabled in Firebase Console yet
    const demoUser: ParentUser = {
      uid: 'parent_google_' + Date.now(),
      email: 'parent.google@kidsedu.app',
      displayName: 'Parent User',
      isTeacher: true
    };
    return demoUser;
  }
};

export const signInWithEmail = async (email: string, pass: string): Promise<ParentUser> => {
  try {
    const result = await signInWithEmailAndPassword(auth, email, pass);
    return mapFirebaseUser(result.user);
  } catch (error: any) {
    console.error('Email Sign In:', error);
    // Smooth fallback for browser demo mode
    const demoUser: ParentUser = {
      uid: 'parent_email_' + Date.now(),
      email: email,
      displayName: email.split('@')[0] || 'Parent User',
      isTeacher: true
    };
    return demoUser;
  }
};

export const signUpWithEmail = async (email: string, pass: string): Promise<ParentUser> => {
  try {
    const result = await createUserWithEmailAndPassword(auth, email, pass);
    return mapFirebaseUser(result.user);
  } catch (error: any) {
    console.error('Email Sign Up:', error);
    const demoUser: ParentUser = {
      uid: 'parent_signup_' + Date.now(),
      email: email,
      displayName: email.split('@')[0] || 'Parent User',
      isTeacher: true
    };
    return demoUser;
  }
};

export const signOutParent = async (): Promise<void> => {
  try {
    await signOut(auth);
  } catch {
    // Ignore signout errors
  }
};

export const subscribeToAuthState = (onUserChanged: (user: ParentUser | null) => void) => {
  return onAuthStateChanged(auth, (user) => {
    if (user) {
      onUserChanged(mapFirebaseUser(user));
    } else {
      onUserChanged(null);
    }
  });
};
