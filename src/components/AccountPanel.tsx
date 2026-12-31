import React, { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { askInstall, useInstall } from '../lib/install';
import { GlassGroup } from './GlassGroup';

const row = 'w-full min-h-[54px] px-4 flex items-center justify-between gap-4 text-left text-ink';
const go = <ChevronRight className="w-5 h-5 shrink-0 text-muted" aria-hidden="true" />;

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
    <section aria-label="Conta">
      {user && (
        <p className="mb-3 text-muted truncate">{user.displayName || user.email}</p>
      )}
      <GlassGroup>
        {install && (
          <button
            data-glass
            onClick={() => (install === 'ask' ? void askInstall() : setShowsHow(!showsHow))}
            aria-expanded={install === 'by-hand' ? showsHow : undefined}
            className={row}
          >
            Instalar o app {go}
          </button>
        )}
        <button data-glass onClick={onOpenPrivacy} className={row}>
          Privacidade {go}
        </button>
        <button data-glass onClick={onOpenTerms} className={row}>
          Termos de compra {go}
        </button>
        {user && (
          <button data-glass onClick={() => void signOut()} className={row}>
            Sair
          </button>
        )}
        {user && !asking && (
          <button data-glass onClick={() => setAsking(true)} className={`${row} text-muted`}>
            Apagar minha conta
          </button>
        )}
      </GlassGroup>
      {install === 'by-hand' && showsHow && (
        <p className="mt-3 p-5 glass-panel text-ink">
          No Safari, toque em Compartilhar e depois em Adicionar à Tela de Início. O ícone da TN1 aparece junto dos seus aplicativos. Na primeira vez, entre de novo
          com a sua conta.
        </p>
      )}
      {user && asking && (
        <div className="mt-3 p-5 glass-panel">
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
              className="min-h-[48px] px-5 rounded-full bg-red-950 text-red-400 font-bold disabled:opacity-40"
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
