import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import { doc, onSnapshot, updateDoc } from 'firebase/firestore';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import type { UserData } from '@/types/models';

import { auth, db } from './firebase';
import { signInWithGoogle, signOutFromGoogle } from './google-sign-in';

interface AuthContextValue {
  /** Firebase Auth user; null when signed out. */
  user: User | null;
  /** users/{uid} document; null until onboarding has created it. */
  userData: UserData | null;
  /** True until the first auth state (and user document, if signed in) is known. */
  loading: boolean;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [userDataReady, setUserDataReady] = useState(false);

  useEffect(
    () =>
      onAuthStateChanged(auth, (next) => {
        setUser(next);
        setAuthReady(true);
      }),
    [],
  );

  const uid = user?.uid;
  useEffect(() => {
    setUserData(null);
    setUserDataReady(!uid);
    if (!uid) return;

    return onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        setUserData(snap.exists() ? (snap.data() as UserData) : null);
        setUserDataReady(true);
      },
      (error) => {
        console.error('Failed to load user document', error);
        setUserDataReady(true);
      },
    );
  }, [uid]);

  const value: AuthContextValue = {
    user,
    userData,
    loading: !authReady || !userDataReady,
    signInWithEmail: async (email, password) => {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    },
    signUpWithEmail: async (email, password) => {
      await createUserWithEmailAndPassword(auth, email.trim(), password);
    },
    signInWithGoogle: async () => {
      await signInWithGoogle();
    },
    sendPasswordReset: async (email) => {
      await sendPasswordResetEmail(auth, email.trim());
    },
    signOut: async () => {
      if (uid) {
        // Same as the web app: stop showing this user as running on crew maps.
        await updateDoc(doc(db, 'users', uid), {
          isRunning: false,
          activeRunStatus: 'offline',
        }).catch(() => {});
      }
      await signOutFromGoogle();
      await firebaseSignOut(auth);
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside <AuthProvider>');
  return value;
}

/** Korean message for a Firebase Auth error. */
export function authErrorMessage(error: unknown): string {
  const code = (error as { code?: string } | null)?.code ?? '';
  switch (code) {
    case 'auth/invalid-email':
      return '이메일 형식이 올바르지 않습니다.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return '이메일 또는 비밀번호가 올바르지 않습니다.';
    case 'auth/email-already-in-use':
      return '이미 가입된 이메일입니다.';
    case 'auth/weak-password':
      return '비밀번호는 6자 이상이어야 합니다.';
    case 'auth/operation-not-allowed':
      return '이메일 로그인이 Firebase에서 꺼져 있습니다.';
    case 'auth/network-request-failed':
      return '네트워크 연결을 확인해 주세요.';
    case 'auth/missing-email':
      return '이메일을 입력해 주세요.';
    case 'auth/too-many-requests':
      return '시도가 너무 많습니다. 잠시 후 다시 시도해 주세요.';
    default:
      return error instanceof Error ? error.message : '로그인에 실패했습니다.';
  }
}
