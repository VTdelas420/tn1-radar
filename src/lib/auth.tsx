import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  reauthenticateWithPopup,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as fbSignOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db, isFirebaseEnabled } from './firebase';
import { cloudDeleteAccountData } from './ordersCloud';
import { isCurrentUserAdmin } from './persistence';
import { cloudFindSeller } from './sellersCloud';
import { forgetSongs } from './songs';

export type AccountRole = 'listener' | 'artist';

/** Public profile, stored at users/{uid}. */
export interface AccountProfile {
  uid: string;
  name: string;
  handle: string; // without "@"
  role: AccountRole;
  city?: string; // RA or Entorno city (artists)
  state?: string; // 'DF' | 'GO'
  bio?: string;
  links?: { instagram?: string; soundcloud?: string; bandcamp?: string; youtube?: string; spotify?: string };
  createdAt: number;
}

/** Why the login window was opened — shown as its subtitle. */
export type AuthReason = 'buy' | 'event' | 'report' | 'cd' | 'generic';

interface AuthContextValue {
  enabled: boolean;
  loading: boolean;
  user: User | null;
  profile: AccountProfile | null;
  isAdmin: boolean;
  /** The artist whose CDs this account sells in person, as the team set */
  sellsFor: string | null;
  /** Login window state (rendered by <AuthModals/> in App). */
  authModal: AuthReason | null;
  profileModal: { forceArtist: boolean } | null;
  openAuth: (reason?: AuthReason) => void;
  closeAuth: () => void;
  openProfileSetup: (forceArtist?: boolean) => void;
  closeProfileSetup: () => void;
  /**
   * Runs `action` once the visitor is signed in, opening the login first when needed.
   * With `artist`, it also needs an artist profile (visitors never fill one in).
   */
  requireAccount: (reason: AuthReason, action: () => void, opts?: { artist?: boolean }) => void;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
  /** Erases the account and what it keeps; refused while a paid CD is still to be handed over. */
  deleteAccount: () => Promise<'ok' | 'open-order'>;
  saveProfile: (data: Omit<AccountProfile, 'uid' | 'createdAt'>) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** Firebase error codes → short Portuguese messages. */
export function authErrorMessage(err: unknown): string {
  const code = (err as { code?: string })?.code ?? '';
  const map: Record<string, string> = {
    'auth/invalid-email': 'E-mail inválido.',
    'auth/invalid-credential': 'E-mail ou senha incorretos.',
    'auth/wrong-password': 'E-mail ou senha incorretos.',
    'auth/user-not-found': 'Não existe conta com esse e-mail.',
    'auth/email-already-in-use': 'Já existe uma conta com esse e-mail. Tente entrar.',
    'auth/weak-password': 'A senha precisa ter pelo menos 6 caracteres.',
    'auth/popup-closed-by-user': 'A janela do Google foi fechada antes de terminar.',
    'auth/popup-blocked': 'O navegador bloqueou a janela do Google. Permita pop-ups e tente de novo.',
    'auth/too-many-requests': 'Muitas tentativas. Espere um pouco e tente de novo.',
    'auth/network-request-failed': 'Sem conexão. Verifique a internet.',
    'auth/configuration-not-found': 'O login ainda não foi ativado no Firebase.',
    'auth/operation-not-allowed': 'Esse método de login ainda não foi ativado no Firebase.',
  };
  return map[code] ?? 'Não foi possível concluir. Tente de novo.';
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [loading, setLoading] = useState(isFirebaseEnabled);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<AccountProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [sellsFor, setSellsFor] = useState<string | null>(null);
  const [authModal, setAuthModal] = useState<AuthReason | null>(null);
  const [profileModal, setProfileModal] = useState<{ forceArtist: boolean } | null>(null);
  // Action waiting for login/profile to finish (e.g. "open the publish form")
  const [pending, setPending] = useState<{ action: () => void; artist: boolean } | null>(null);

  useEffect(() => {
    if (!auth) return;
    return onAuthStateChanged(auth, async (u) => {
      // Older versions signed visitors in anonymously; those sessions are not accounts
      if (u?.isAnonymous) {
        await fbSignOut(auth!);
        return;
      }
      // Until the profile arrives, nothing decides whether one is missing
      if (u) setLoading(true);
      setUser(u);
      if (!u) {
        setProfile(null);
        setIsAdmin(false);
        setSellsFor(null);
        setLoading(false);
        return;
      }
      try {
        const snap = await getDoc(doc(db!, 'users', u.uid));
        setProfile(snap.exists() ? (snap.data() as AccountProfile) : null);
      } catch (err) {
        console.error('Falha ao carregar perfil:', err);
        setProfile(null);
      }
      setIsAdmin(await isCurrentUserAdmin());
      const link = u.email && u.emailVerified ? await cloudFindSeller(db!, u.email).catch(() => null) : null;
      setSellsFor(link?.artistName ?? null);
      setLoading(false);
    });
  }, []);

  // After login: close the window and resume the pending action (the team's need an artist profile)
  useEffect(() => {
    if (loading || !user) return;
    if (authModal) setAuthModal(null);
    if (!pending) return;
    if (pending.artist && profile?.role !== 'artist') {
      if (!profileModal) setProfileModal({ forceArtist: true });
      return;
    }
    const run = pending.action;
    setPending(null);
    setProfileModal(null);
    run();
  }, [loading, user, profile, pending, authModal, profileModal]);

  const requireAccount = useCallback<AuthContextValue['requireAccount']>(
    (reason, action, opts) => {
      if (!isFirebaseEnabled) {
        action(); // local-only mode: no accounts
        return;
      }
      const needsArtist = Boolean(opts?.artist);
      if (user && (!needsArtist || profile?.role === 'artist')) {
        action();
        return;
      }
      setPending({ action, artist: needsArtist });
      if (!user) setAuthModal(reason);
      else setProfileModal({ forceArtist: needsArtist });
    },
    [user, profile]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      enabled: isFirebaseEnabled,
      loading,
      user,
      profile,
      isAdmin,
      sellsFor,
      authModal,
      profileModal,
      openAuth: (reason = 'generic') => setAuthModal(reason),
      closeAuth: () => {
        setAuthModal(null);
        setPending(null);
      },
      openProfileSetup: (forceArtist = false) => setProfileModal({ forceArtist }),
      closeProfileSetup: () => {
        setProfileModal(null);
        setPending(null);
      },
      requireAccount,
      signInWithGoogle: async () => {
        await signInWithPopup(auth!, new GoogleAuthProvider());
      },
      signInWithEmail: async (email, password) => {
        await signInWithEmailAndPassword(auth!, email.trim(), password);
      },
      signUpWithEmail: async (email, password) => {
        await createUserWithEmailAndPassword(auth!, email.trim(), password);
      },
      resetPassword: async (email) => {
        await sendPasswordResetEmail(auth!, email.trim());
      },
      signOut: async () => {
        setPending(null);
        await fbSignOut(auth!);
        await forgetSongs();
      },
      deleteAccount: async () => {
        if (!user) throw new Error('Entre na sua conta primeiro.');
        // Firebase only deletes an account that signed in just now: ask before erasing anything
        if (user.providerData.some((p) => p.providerId === 'google.com')) {
          await reauthenticateWithPopup(user, new GoogleAuthProvider());
        }
        const result = await cloudDeleteAccountData(db!, user.uid, sellsFor ? user.email!.toLowerCase() : undefined);
        if (result === 'ok') {
          await deleteUser(user);
          await forgetSongs();
        }
        return result;
      },
      saveProfile: async (data) => {
        if (!user) throw new Error('Entre na sua conta primeiro.');
        const full: AccountProfile = {
          ...data,
          handle: data.handle.replace(/^@+/, '').toLowerCase(),
          uid: user.uid,
          createdAt: profile?.createdAt ?? Date.now(),
        };
        await setDoc(doc(db!, 'users', user.uid), full);
        setProfile(full);
        setProfileModal(null);
      },
    }),
    [loading, user, profile, isAdmin, sellsFor, authModal, profileModal, requireAccount]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
