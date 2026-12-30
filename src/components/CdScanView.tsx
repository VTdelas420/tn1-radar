import React, { useCallback, useEffect, useRef, useState } from 'react';
import { shownName } from '../data/artists';
import { CdScanner } from './CdScanner';
import { redeemCode, type OwnedCd, type RedeemResult } from '../lib/cdStore';
import { useAuth } from '../lib/auth';
import type { MusicProject } from '../types/music';

interface CdScanViewProps {
  projects: MusicProject[];
  /** Code that came in the QR link (…/resgatar?codigo=…) */
  initialCode?: string;
  /** The initial code was tried, so it is not tried again when the screen opens next time */
  onInitialCodeUsed?: () => void;
  onRedeemed: (owned: OwnedCd) => void;
  /** To "Meus discos", where the disc is kept */
  onOpenLibrary: () => void;
  /** Only for who sells in person: sells the copy that was scanned */
  onSell?: (code: string) => void;
  /** The disc's page, with the artist's video and the player */
  onOpenDisc: (project: MusicProject) => void;
}

const ERRORS: Record<Exclude<RedeemResult, { ok: true }>['reason'], string> = {
  formato: 'Esse código não está completo. São 12 letras e números, como ABCD-EFGH-JKMN.',
  nao_existe: 'Não encontramos esse código. Confira se digitou igual ao do CD.',
  usado: 'Esse código já foi usado. Cada CD libera o disco uma vez só.',
  travado: 'Este CD ainda não foi vendido pelo app. Peça para quem vendeu registrar a venda: o disco abre na hora.',
  ja_tem: 'Você já tem esse disco em Meus discos.',
  falha: 'Não deu para conferir o código agora. Veja se a internet está funcionando e tente de novo.',
};

const primary = 'w-full min-h-[56px] rounded-2xl bg-action hover:bg-action-hover disabled:opacity-40 text-white font-bold';
const secondary = 'w-full min-h-[56px] rounded-2xl bg-control hover:bg-control-hover text-ink font-bold';

/** "Escanear CD": the QR code (or the typed code) that comes with each CD puts the disc in "Meus discos". */
export const CdScanView: React.FC<CdScanViewProps> = ({ projects, initialCode, onInitialCodeUsed, onRedeemed, onOpenLibrary, onSell, onOpenDisc }) => {
  const { loading, requireAccount } = useAuth();
  const [mode, setMode] = useState<'scan' | 'type'>(initialCode ? 'type' : 'scan');
  const [typed, setTyped] = useState(initialCode ?? '');
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<RedeemResult | null>(null);
  const autoTried = useRef(false);
  // Keep the callbacks stable so a parent re-render doesn't restart the camera
  const onRedeemedRef = useRef(onRedeemed);
  onRedeemedRef.current = onRedeemed;
  const onInitialUsedRef = useRef(onInitialCodeUsed);
  onInitialUsedRef.current = onInitialCodeUsed;

  const redeem = useCallback(async (input: string) => {
    setBusy(true);
    try {
      const res = await redeemCode(input);
      setOutcome(res);
      if (res.ok) onRedeemedRef.current(res.owned);
    } catch (err) {
      console.error('Falha ao resgatar o código:', err);
      setOutcome({ ok: false, reason: 'falha' });
    } finally {
      setBusy(false);
    }
  }, []);

  // The disc goes to the person's account: without one, the login opens and the code waits, typed in
  const submit = useCallback(
    (input: string) => {
      setTyped(input);
      setMode('type');
      requireAccount('cd', () => void redeem(input));
    },
    [redeem, requireAccount]
  );

  // The QR link opens straight into the redeem
  useEffect(() => {
    if (initialCode && !loading && !autoTried.current) {
      autoTried.current = true;
      submit(initialCode);
      onInitialUsedRef.current?.();
    }
  }, [initialCode, submit, loading]);

  const projectOf = (id?: string) => projects.find((p) => p.id === id);
  const switchMode = (next: 'scan' | 'type') => {
    setOutcome(null);
    setTyped('');
    setMode(next);
  };

  if (outcome?.ok) {
    const { owned } = outcome;
    const project = projectOf(owned.projectId);
    return (
      <div className="max-w-sm mx-auto pt-4 text-center" role="status">
        {project && <img src={project.coverArt} alt="" className="w-full aspect-square object-cover rounded-3xl" />}
        <h1 className="mt-7 text-3xl font-bold text-ink">{owned.projectTitle} é seu</h1>
        <p className="mt-1 text-muted">
          {shownName(owned.artistName)} · cópia {owned.copy} de {owned.of}
        </p>
        <div className="mt-7 space-y-3">
          {project ? (
            <button onClick={() => onOpenDisc(project)} className={primary}>
              Abrir o disco
            </button>
          ) : (
            <button onClick={onOpenLibrary} className={primary}>
              Ver em Meus discos
            </button>
          )}
          <button onClick={() => switchMode('scan')} className={secondary}>
            Escanear outro CD
          </button>
        </div>
      </div>
    );
  }

  const failure = outcome && !outcome.ok ? outcome : null;

  return (
    <div className="max-w-sm mx-auto pt-4 space-y-5">
      <div>
        <h1 className="text-3xl font-bold text-ink">Escanear CD</h1>
        <p className="mt-1 text-muted">O código vem dentro do CD e vale uma vez.</p>
      </div>

      {failure && (
        <div role="alert" className="p-4 rounded-2xl bg-amber-950 text-amber-300">
          <p>{ERRORS[failure.reason]}</p>
          {failure.reason === 'ja_tem' && (
            <button onClick={onOpenLibrary} className="min-h-[44px] font-bold underline underline-offset-4">
              Ver em Meus discos
            </button>
          )}
          {failure.reason === 'travado' && onSell && (
            <button onClick={() => onSell(typed)} className="min-h-[44px] font-bold underline underline-offset-4">
              Vender este CD
            </button>
          )}
        </div>
      )}

      {mode === 'scan' ? (
        <>
          {busy ? <p className="py-20 text-center text-muted">Conferindo o código…</p> : <CdScanner onResult={submit} />}
          <button onClick={() => switchMode('type')} className="w-full min-h-[48px] text-muted hover:text-ink">
            Digitar o código
          </button>
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit(typed);
          }}
          className="space-y-3"
        >
          <input
            aria-label="Código do CD"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            placeholder="ABCD-EFGH-JKMN"
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            className="w-full min-h-[60px] px-4 rounded-2xl bg-control text-ink placeholder-muted text-center font-mono text-lg tracking-widest uppercase"
          />
          <button type="submit" disabled={busy || !typed.trim()} className={primary}>
            {busy ? 'Conferindo…' : 'Guardar o disco'}
          </button>
          <button type="button" onClick={() => switchMode('scan')} className="w-full min-h-[48px] text-muted hover:text-ink">
            Usar a câmera
          </button>
        </form>
      )}
    </div>
  );
};
