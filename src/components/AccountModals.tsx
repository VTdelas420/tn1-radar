import React, { useState } from 'react';
import { useDialog } from '../lib/useDialog';
import { X, Mail } from 'lucide-react';
import { isUsingEmulators } from '../lib/firebase';
import { authErrorMessage, useAuth, type AuthReason } from '../lib/auth';

const REASON_TEXT: Record<AuthReason, string> = {
  buy: 'O pedido fica guardado na sua conta, para você acompanhar a entrega.',
  report: 'Entre para denunciar um conteúdo.',
  cd: 'O disco fica guardado na sua conta e aparece em qualquer celular em que você entrar.',
  place: 'A música fica guardada na sua conta e aparece em qualquer celular em que você entrar.',
  generic: 'Seus discos ficam guardados na sua conta e aparecem em qualquer celular.',
};

/**
 * E-mail and password login. Off on the site until it is turned on in the Firebase console
 * (Authentication > Sign-in method); the emulators always have it.
 */
const EMAIL_LOGIN = isUsingEmulators;

const inputClass =
  'w-full min-h-[44px] px-3.5 py-2 bg-control border border-line rounded-2xl text-ink placeholder-muted focus:outline-none focus:border-athos-400';

const Shell: React.FC<{ title: string; subtitle?: string; onClose: () => void; children: React.ReactNode }> = ({
  title,
  subtitle,
  onClose,
  children,
}) => {
  const box = useDialog(onClose);
  return (
  <div className="fixed inset-0 z-[70] flex items-start justify-center p-3 sm:p-4 overflow-y-auto overscroll-contain bg-black/70">
    <div
      ref={box}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="relative w-full max-w-md bg-panel border border-line rounded-3xl shadow-xl my-auto"
    >
      <div className="p-5 border-b border-line flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-ink">{title}</h2>
          {subtitle && <p className="text-xs text-muted mt-1">{subtitle}</p>}
        </div>
        <button onClick={onClose} aria-label="Fechar" className="w-11 h-11 -m-2 shrink-0 flex items-center justify-center text-muted hover:text-ink">
          <X className="w-5 h-5" />
        </button>
      </div>
      <div className="p-5">{children}</div>
    </div>
  </div>
  );
};

const LoginModal: React.FC<{ reason: AuthReason }> = ({ reason }) => {
  const { closeAuth, signInWithGoogle, signInWithEmail, signUpWithEmail, resetPassword } = useAuth();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      await fn();
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Shell
      title={mode === 'signin' ? 'Entrar na TN1' : 'Criar conta na TN1'}
      subtitle={REASON_TEXT[reason]}
      onClose={closeAuth}
    >
      <button
        type="button"
        disabled={busy}
        onClick={() => run(signInWithGoogle)}
        className="w-full min-h-[48px] flex items-center justify-center gap-2.5 rounded-2xl bg-control border border-line text-ink font-semibold text-sm hover:bg-control-hover disabled:opacity-60"
      >
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.7v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z" />
          <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z" />
          <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1z" />
          <path fill="#EA4335" d="M12 4.8c1.8 0 3.4.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z" />
        </svg>
        Continuar com Google
      </button>

      {!EMAIL_LOGIN && error && <p role="alert" className="mt-3 text-sm text-red-400">{error}</p>}
      {EMAIL_LOGIN && (<>
      <div className="flex items-center gap-3 my-4 text-xs text-muted">
        <div className="h-px flex-1 bg-control" /> ou com e-mail <div className="h-px flex-1 bg-control" />
      </div>

      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          run(() => (mode === 'signin' ? signInWithEmail(email, password) : signUpWithEmail(email, password)));
        }}
      >
        <input
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="seu@email.com"
          aria-label="E-mail"
          className={inputClass}
        />
        <input
          type="password"
          required
          minLength={6}
          autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={mode === 'signin' ? 'Senha' : 'Crie uma senha (mín. 6 caracteres)'}
          aria-label="Senha"
          className={inputClass}
        />
        {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
        {info && <p role="status" className="text-sm text-emerald-400">{info}</p>}
        <button
          type="submit"
          disabled={busy}
          className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-2xl bg-action hover:bg-action-hover text-white font-bold text-sm disabled:opacity-60"
        >
          <Mail className="w-4 h-4" />
          {busy ? 'Aguarde…' : mode === 'signin' ? 'Entrar com e-mail' : 'Criar conta'}
        </button>
      </form>

      <div className="mt-4 flex items-center justify-between text-sm">
        <button
          type="button"
          className="min-h-[44px] text-athos-300 hover:text-ink"
          onClick={() => {
            setMode(mode === 'signin' ? 'signup' : 'signin');
            setError(null);
            setInfo(null);
          }}
        >
          {mode === 'signin' ? 'Não tem conta? Criar conta' : 'Já tem conta? Entrar'}
        </button>
        {mode === 'signin' && (
          <button
            type="button"
            className="min-h-[44px] text-muted hover:text-ink"
            onClick={() => {
              if (!email.trim()) {
                setError('Digite seu e-mail acima para receber o link.');
                return;
              }
              run(async () => {
                await resetPassword(email);
                setInfo('Enviamos um link para redefinir a senha.');
              });
            }}
          >
            Esqueci a senha
          </button>
        )}
      </div>
      </>)}
      <p className="mt-4 text-sm text-muted">
        Ao entrar, você concorda com o{' '}
        <a href="/privacidade" target="_blank" className="text-ink underline underline-offset-4">
          aviso de privacidade
        </a>
        .
      </p>
    </Shell>
  );
};

/** The login window, when open. Mount once, near the root. */
export const AccountModals: React.FC = () => {
  const { authModal, user } = useAuth();
  if (authModal && !user) return <LoginModal reason={authModal} />;
  return null;
};
