import {
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  auth,
  BOOTSTRAP_ADMIN_EMAILS,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { todayDateKey } from '../lib/validation';
import type { Profile, UserPrivate } from '../types';

function mapAuthError(err: unknown): string {
  const code = typeof err === 'object' && err && 'code' in err ? String(err.code) : '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Wrong email or password.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/operation-not-allowed':
    case 'auth/configuration-not-found':
      return 'Email & password sign-in is not enabled yet in Firebase Console. Enable it under Authentication → Sign-in method.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the sign-in popup. Please allow popups and try again.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return '';
    case 'auth/requires-recent-login':
      return 'For your security, please sign out, sign back in, and try deleting your account again.';
    case 'auth/user-mismatch':
      return 'Please verify using the same account you are currently signed in with.';
    default:
      return 'Authentication failed. Please try again.';
  }
}

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  emailVerified: boolean;
  profile: Profile | null;
  privateInfo: UserPrivate | null;
  isAdmin: boolean;
  loading: boolean;
  authError: string;
  clearAuthError: () => void;
  accountDeletedNotice: string;
  clearAccountDeletedNotice: () => void;
  signInWithGoogle: () => Promise<User | null>;
  signInWithEmail: (email: string, password: string) => Promise<User | null>;
  registerWithEmail: (fullName: string, email: string, password: string) => Promise<User | null>;
  sendPasswordReset: (email: string) => Promise<boolean>;
  resendVerificationEmail: () => Promise<boolean>;
  checkEmailVerified: () => Promise<boolean>;
  deleteAccount: (password?: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  authReady: false,
  emailVerified: false,
  profile: null,
  privateInfo: null,
  isAdmin: false,
  loading: true,
  authError: '',
  clearAuthError: () => {},
  accountDeletedNotice: '',
  clearAccountDeletedNotice: () => {},
  signInWithGoogle: async () => null,
  signInWithEmail: async () => null,
  registerWithEmail: async () => null,
  sendPasswordReset: async () => false,
  resendVerificationEmail: async () => false,
  checkEmailVerified: async () => false,
  deleteAccount: async () => ({ ok: false }),
  logout: async () => {},
  refreshProfile: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [privateInfo, setPrivateInfo] = useState<UserPrivate | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');
  const [accountDeletedNotice, setAccountDeletedNotice] = useState('');
  const recordedLoginForUid = useRef<string | null>(null);

  const loadUserRecords = useCallback(async (firebaseUser: User, recordLogin: boolean) => {
    const uid = firebaseUser.uid;
    try {
      const [profileSnap, privateSnap, adminSnap] = await Promise.all([
        getDoc(doc(db, 'profiles', uid)),
        getDoc(doc(db, 'user_private', uid)),
        getDoc(doc(db, 'admins', uid)).catch(() => null),
      ]);

      const loadedProfile = profileSnap.exists()
        ? ({ id: profileSnap.id, ...(profileSnap.data() as Omit<Profile, 'id'>) } as Profile)
        : null;
      const loadedPrivate = privateSnap.exists()
        ? (privateSnap.data() as UserPrivate)
        : null;

      const userEmail = firebaseUser.email?.toLowerCase() ?? '';
      const emailAdmin =
        firebaseUser.emailVerified &&
        BOOTSTRAP_ADMIN_EMAILS.some((adminEmail) => adminEmail.toLowerCase() === userEmail);
      const docAdmin = Boolean(adminSnap && adminSnap.exists());

      setProfile(loadedProfile);
      setPrivateInfo(loadedPrivate);
      setIsAdmin(Boolean(emailAdmin || docAdmin));

      if (
        recordLogin &&
        loadedPrivate &&
        loadedPrivate.accountStatus !== 'suspended' &&
        recordedLoginForUid.current !== uid
      ) {
        recordedLoginForUid.current = uid;
        const today = todayDateKey();
        const isNewDay = loadedPrivate.lastLoginDateKey !== today;
        const nextTotalDays = loadedPrivate.totalLoginDays + (isNewDay ? 1 : 0);
        try {
          await updateDoc(doc(db, 'user_private', uid), {
            lastLoginAt: serverTimestamp(),
            lastLoginDateKey: today,
            totalLoginDays: nextTotalDays,
            updatedAt: serverTimestamp(),
          });
          setPrivateInfo({
            ...loadedPrivate,
            lastLoginDateKey: today,
            totalLoginDays: nextTotalDays,
          });
        } catch (err) {
          console.error('Failed to record login timestamp:', err);
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `profiles/${uid}`);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        recordedLoginForUid.current = null;
        setEmailVerified(false);
        setProfile(null);
        setPrivateInfo(null);
        setIsAdmin(false);
        setLoading(false);
        return;
      }

      setAccountDeletedNotice('');

      const verified = Boolean(nextUser.emailVerified);
      setEmailVerified(verified);

      if (!verified) {
        setProfile(null);
        setPrivateInfo(null);
        setIsAdmin(false);
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        await loadUserRecords(nextUser, true);
      } catch (err) {
        setAuthError(
          err instanceof Error ? 'Unable to load your profile. Please try again.' : 'Sign-in error.',
        );
      } finally {
        setLoading(false);
      }
    });
    return unsubscribe;
  }, [loadUserRecords]);

  const signInWithGoogle = useCallback(async (): Promise<User | null> => {
    setAuthError('');
    try {
      const result = await signInWithPopup(auth, googleProvider);
      return result.user;
    } catch (err) {
      const msg = mapAuthError(err);
      if (msg) setAuthError(msg);
      return null;
    }
  }, []);

  const signInWithEmail = useCallback(
    async (email: string, password: string): Promise<User | null> => {
      setAuthError('');
      try {
        const result = await signInWithEmailAndPassword(auth, email.trim(), password);
        return result.user;
      } catch (err) {
        setAuthError(mapAuthError(err));
        return null;
      }
    },
    [],
  );

  const registerWithEmail = useCallback(
    async (fullName: string, email: string, password: string): Promise<User | null> => {
      setAuthError('');
      try {
        const result = await createUserWithEmailAndPassword(auth, email.trim(), password);
        const cleanName = fullName.trim().slice(0, 100);
        if (cleanName) {
          await updateProfile(result.user, { displayName: cleanName }).catch(() => {});
        }
        await sendEmailVerification(result.user);
        return result.user;
      } catch (err) {
        setAuthError(mapAuthError(err));
        return null;
      }
    },
    [],
  );

  const sendPasswordReset = useCallback(async (email: string): Promise<boolean> => {
    setAuthError('');
    try {
      await sendPasswordResetEmail(auth, email.trim());
      return true;
    } catch (err) {
      setAuthError(mapAuthError(err));
      return false;
    }
  }, []);

  const resendVerificationEmail = useCallback(async (): Promise<boolean> => {
    const current = auth.currentUser;
    if (!current) return false;
    setAuthError('');
    try {
      await sendEmailVerification(current);
      return true;
    } catch (err) {
      setAuthError(mapAuthError(err));
      return false;
    }
  }, []);

  const checkEmailVerified = useCallback(async (): Promise<boolean> => {
    const current = auth.currentUser;
    if (!current) return false;
    setAuthError('');
    try {
      await reload(current);
      await current.getIdToken(true);
      const verified = Boolean(current.emailVerified);
      setEmailVerified(verified);
      if (verified) {
        setLoading(true);
        try {
          await loadUserRecords(current, true);
        } finally {
          setLoading(false);
        }
      }
      return verified;
    } catch (err) {
      setAuthError(mapAuthError(err));
      return false;
    }
  }, [loadUserRecords]);

  const deleteAccount = useCallback(
    async (password?: string): Promise<{ ok: boolean; error?: string }> => {
      const current = auth.currentUser;
      if (!current) return { ok: false, error: 'You are not signed in.' };

      const hasPassword = current.providerData.some((p) => p.providerId === 'password');
      const hasGoogle = current.providerData.some((p) => p.providerId === 'google.com');

      try {
        if (hasPassword && current.email) {
          if (!password) {
            return { ok: false, error: 'Enter your current password to continue.' };
          }
          const credential = EmailAuthProvider.credential(current.email, password);
          await reauthenticateWithCredential(current, credential);
        } else if (hasGoogle) {
          await reauthenticateWithPopup(current, googleProvider);
        }
      } catch (err) {
        const mapped = mapAuthError(err);
        return {
          ok: false,
          error: mapped || 'Verification was cancelled. Your account was not deleted.',
        };
      }

      const uid = current.uid;
      try {
        if (current.emailVerified) {
          const [samplesSnap, favsSnap] = await Promise.all([
            getDocs(query(collection(db, 'profiles', uid, 'samples'), limit(50))),
            getDocs(query(collection(db, 'profiles', uid, 'favorites'), limit(100))),
          ]);
          const batch = writeBatch(db);
          samplesSnap.docs.forEach((d) => batch.delete(d.ref));
          favsSnap.docs.forEach((d) => batch.delete(d.ref));
          batch.delete(doc(db, 'profiles', uid));
          batch.delete(doc(db, 'user_private', uid));
          await batch.commit();
        }
        await deleteUser(current);
        recordedLoginForUid.current = null;
        setProfile(null);
        setPrivateInfo(null);
        setIsAdmin(false);
        setAccountDeletedNotice('Your account and profile data have been permanently deleted.');
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: mapAuthError(err) || 'Could not delete your account. Please try again.',
        };
      }
    },
    [],
  );

  const logout = useCallback(async () => {
    setAuthError('');
    recordedLoginForUid.current = null;
    await signOut(auth);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!auth.currentUser || !auth.currentUser.emailVerified) return;
    await loadUserRecords(auth.currentUser, false);
  }, [loadUserRecords]);

  const clearAuthError = useCallback(() => setAuthError(''), []);
  const clearAccountDeletedNotice = useCallback(() => setAccountDeletedNotice(''), []);

  const value = useMemo(
    () => ({
      user,
      authReady,
      emailVerified,
      profile,
      privateInfo,
      isAdmin,
      loading,
      authError,
      clearAuthError,
      accountDeletedNotice,
      clearAccountDeletedNotice,
      signInWithGoogle,
      signInWithEmail,
      registerWithEmail,
      sendPasswordReset,
      resendVerificationEmail,
      checkEmailVerified,
      deleteAccount,
      logout,
      refreshProfile,
    }),
    [
      user,
      authReady,
      emailVerified,
      profile,
      privateInfo,
      isAdmin,
      loading,
      authError,
      clearAuthError,
      accountDeletedNotice,
      clearAccountDeletedNotice,
      signInWithGoogle,
      signInWithEmail,
      registerWithEmail,
      sendPasswordReset,
      resendVerificationEmail,
      checkEmailVerified,
      deleteAccount,
      logout,
      refreshProfile,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
