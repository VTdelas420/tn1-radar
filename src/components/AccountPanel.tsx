import React, { useState } from 'react';
import { ChevronRight, Download, ExternalLink, FileText, Lock, LogOut, Trash2 } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { askInstall, useInstall } from '../lib/install';
import { routePath } from '../utils/routes';
import { GlassGroup } from './GlassGroup';

const row = 'w-full min-h-[60px] px-4 flex items-center gap-4 text-left font-bold text-ink';
const Row: React.FC<{ Icon: typeof Lock; children: React.ReactNode }> = ({ Icon, children }) => (
  <>
    <Icon className="w-6 h-6 shrink-0 text-athos-300" strokeWidth={1.6} aria-hidden="true" />
    <span className="flex-1 min-w-0">{children}</span>
  </>
);
const go = <ChevronRight className="w-5 h-5 shrink-0 text-muted" aria-hidden="true" />;

const away = <ExternalLink className="w-5 h-5 shrink-0 text-muted" aria-hidden="true" />;

interface AccountPanelProps {
  /** Without it, the privacy notice has a tile of its own */
  hasPrivacy: boolean;
}

/** Who is signed in, signing out, the app on the home screen, the legal pages and deleting the account. */
export const AccountPanel: React.FC<AccountPanelProps> = ({ hasPrivacy }) => {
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
        <div className="mb-3">
          <p className="text-lg font-bold text-ink truncate">{user.displayName || user.email}</p>
          {user.displayName && <p className="text-[15px] text-muted truncate">{user.email}</p>}
        </div>
      )}
      <GlassGroup>
        {install && (
          <button
            data-glass
            onClick={() => (install === 'ask' ? void askInstall() : setShowsHow(!showsHow))}
            aria-expanded={install === 'by-hand' ? showsHow : undefined}
            className={row}
          >
            <Row Icon={Download}>Instalar o app</Row> {go}
          </button>
        )}
        {hasPrivacy && (
          <a data-glass href={routePath({ tab: 'privacy' })} target="_blank" className={row}>
            <Row Icon={Lock}>Privacidade</Row> {away}
          </a>
        )}
        <a data-glass href={routePath({ tab: 'terms' })} target="_blank" className={row}>
          <Row Icon={FileText}>Termos de compra</Row> {away}
        </a>
        {user && (
          <button data-glass onClick={() => void signOut()} className={row}>
            <Row Icon={LogOut}>Sair</Row>
          </button>
        )}
        {user && !asking && (
          <button data-glass onClick={() => setAsking(true)} className={row}>
            <Row Icon={Trash2}>Apagar minha conta</Row>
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
