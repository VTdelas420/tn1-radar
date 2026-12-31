import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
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
import { auth, db, isFirebaseEnabled } from './firebase';
import { cloudDeleteAccountData } from './ordersCloud';
import { insist } from '../utils/insist';
import { isCurrentUserAdmin } from './persistence';
import { cloudFindSeller } from './sellersCloud';
import { stopPlayer } from './player';
import { forgetSongs } from './songs';

/** Why the login window was opened — shown as its subtitle. */
export type AuthReason = 'buy' | 'report' | 'cd' | 'place' | 'generic';

interface AuthContextValue {
  enabled: boolean;
  loading: boolean;
  user: User | null;
  isAdmin: boolean;
  /** The artist whose CDs this account sells in person, as the team set */
  sellsFor: string | null;
  /** Login window state (rendered by <AuthModals/> in App). */
  authModal: AuthReason | null;
  openAuth: (reason?: AuthReason) => void;
  closeAuth: () => void;
  /** Runs `action` once the visitor is signed in, opening the login first when needed. */
  requireAccount: (reason: AuthReason, action: () => void) => void;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
  /** Erases the account and what it keeps; refused while a paid CD is still to be handed over. */
  deleteAccount: () => Promise<'ok' | 'open-order'>;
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
    'auth/unauthorized-domain': `Este endereço (${location.hostname}) não está liberado para o login. Entre por tn1-app.web.app.`,
    'auth/web-storage-unsupported': 'O navegador está bloqueando cookies. Libere para este site e tente de novo.',
    'auth/user-disabled': 'Esta conta foi desativada.',
    'auth/network-request-failed': 'Sem conexão. Verifique a internet.',
    'auth/configuration-not-found': 'O login ainda não foi ativado no Firebase.',
    'auth/operation-not-allowed': 'Esse método de login ainda não foi ativado no Firebase.',
  };
  if (map[code]) return map[code];
  // Without the code, nobody can tell what went wrong on someone else's device
  console.error('Falha no login:', err);
  return `Não foi possível concluir. Tente de novo.${code ? ` (${code.replace('auth/', '')})` : ''}`;
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [loading, setLoading] = useState(isFirebaseEnabled);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [sellsFor, setSellsFor] = useState<string | null>(null);
  const [authModal, setAuthModal] = useState<AuthReason | null>(null);
  // Action waiting for the login to finish (e.g. "keep this disc")
  const [pending, setPending] = useState<{ action: () => void } | null>(null);

  const lastUid = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (!auth) return;
    return onAuthStateChanged(auth, async (u) => {
      // Older versions signed visitors in anonymously; those sessions are not accounts
      if (u?.isAnonymous) {
        await fbSignOut(auth!);
        return;
      }
      // Until we know what this account may do
      if (u) setLoading(true);
      // Whoever comes in starts with nothing: never with what the account before could do
      if (u?.uid !== lastUid.current) {
        setIsAdmin(false);
        setSellsFor(null);
        if (lastUid.current) void forgetSongs();
      }
      lastUid.current = u?.uid;
      setUser(u);
      if (!u) {
        setIsAdmin(false);
        setSellsFor(null);
        setLoading(false);
        return;
      }
      // Failing to ask is not a no: it would hide the team's and the artist's tools
      const [admin, link] = await Promise.all([
        insist(isCurrentUserAdmin, false),
        u.email && u.emailVerified ? insist(() => cloudFindSeller(db!, u.email!), null) : null,
      ]);
      // Another account came in, or this one left, while we asked
      if (auth!.currentUser?.uid !== u.uid) return;
      setIsAdmin(admin);
      setSellsFor(link?.artistName ?? null);
      setLoading(false);
    });
  }, []);

  // After login: close the window and resume the pending action
  useEffect(() => {
    if (loading || !user) return;
    if (authModal) setAuthModal(null);
    if (!pending) return;
    setPending(null);
    pending.action();
  }, [loading, user, pending, authModal]);

  const requireAccount = useCallback<AuthContextValue['requireAccount']>(
    (reason, action) => {
      // Without the database there are no accounts
      if (!isFirebaseEnabled || user) return action();
      setPending({ action });
      setAuthModal(reason);
    },
    [user]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      enabled: isFirebaseEnabled,
      loading,
      user,
      isAdmin,
      sellsFor,
      authModal,
      openAuth: (reason = 'generic') => setAuthModal(reason),
      closeAuth: () => {
        setAuthModal(null);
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
        stopPlayer();
        await forgetSongs();
      },
      deleteAccount: async () => {
        if (!user) throw new Error('Entre na sua conta primeiro.');
        // Firebase only deletes an account that signed in just now: ask before erasing anything
        if (user.providerData.some((p) => p.providerId === 'google.com')) {
          await reauthenticateWithPopup(user, new GoogleAuthProvider());
        }
        const result = await cloudDeleteAccountData(db!, user.uid, sellsFor ? { email: user.email!.toLowerCase(), name: sellsFor } : undefined);
        if (result === 'ok') {
          await deleteUser(user);
          stopPlayer();
          await forgetSongs();
        }
        return result;
      },
    }),
    [loading, user, isAdmin, sellsFor, authModal, requireAccount]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
