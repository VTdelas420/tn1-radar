import React, { useState } from 'react';
import { useAuth } from '../lib/auth';
import { askInstall, useInstall } from '../lib/install';

const quiet = 'min-h-[44px] text-muted hover:text-ink underline decoration-line underline-offset-4';

interface AccountPanelProps {
  onOpenPrivacy: () => void;
  onOpenTerms: () => void;
}

/** Who is signed in, signing out, the app on the home screen, the legal pages and deleting the account. */
export const AccountPanel: React.FC<AccountPanelProps> = ({ onOpenPrivacy, onOpenTerms }) => {
  const { user, sellsFor, signOut, deleteAccount } = useAuth();
  const install = useInstall();
  const [showsHow, setShowsHow] = useState(false);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const remove = async () => {
    setBusy(true);
    setProblem(null);
    try {
      if ((await deleteAccount()) === 'open-order')
        setProblem('Você tem um pedido em andamento. Depois da entrega, dá para apagar a conta.');
    } catch (err) {
      console.error('Falha ao apagar a conta:', err);
      setProblem('Não deu para apagar a conta. Tente de novo.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-label="Conta" className="max-w-lg mx-auto text-sm">
      {user && (
        <p className="text-muted flex items-center gap-3">
          <span className="truncate">{user.displayName || user.email}</span>
          <button onClick={() => void signOut()} className="min-h-[44px] shrink-0 text-ink underline underline-offset-4">
            Sair
          </button>
        </p>
      )}
      <div className="flex flex-wrap gap-x-6">
        {install && (
          <button
            onClick={() => (install === 'ask' ? void askInstall() : setShowsHow(!showsHow))}
            aria-expanded={install === 'by-hand' ? showsHow : undefined}
            className={quiet}
          >
            Instalar o app
          </button>
        )}
        <button onClick={onOpenPrivacy} className={quiet}>
          Privacidade
        </button>
        <button onClick={onOpenTerms} className={quiet}>
          Termos de compra
        </button>
        {user && !asking && (
          <button onClick={() => setAsking(true)} className={quiet}>
            Apagar minha conta
          </button>
        )}
      </div>
      {install === 'by-hand' && showsHow && (
        <p className="mt-3 p-5 rounded-3xl bg-panel text-base text-ink">
          No Safari, toque em Compartilhar e depois em Adicionar à Tela de Início. O ícone da TN1 aparece junto dos seus aplicativos. Na primeira vez, entre de novo
          com a sua conta.
        </p>
      )}
      {user && asking && (
        <div className="mt-3 p-5 rounded-3xl bg-panel text-base">
          <p className="text-ink">
            Seu login e sua lista de discos somem e não dá para desfazer. Os códigos já usados não valem de novo.
            {sellsFor && ' O que você mandou para quem tem seu disco some junto, até a música que já resgataram.'}
          </p>
          {problem && (
            <p role="alert" className="mt-3 text-amber-300">
              {problem}
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              onClick={remove}
              disabled={busy}
              className="min-h-[48px] px-5 rounded-2xl bg-red-950 text-red-400 font-bold disabled:opacity-40"
            >
              {busy ? 'Apagando…' : 'Apagar de vez'}
            </button>
            <button
              onClick={() => {
                setAsking(false);
                setProblem(null);
              }}
              disabled={busy}
              className="min-h-[48px] px-5 text-muted"
            >
              Manter a conta
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
