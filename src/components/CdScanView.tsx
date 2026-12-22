import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CdScanner } from './CdScanner';
import { redeemCode, type OwnedCd, type RedeemResult } from '../lib/cdStore';
import type { MusicProject } from '../types/music';

interface CdScanViewProps {
  projects: MusicProject[];
  /** Code that came in the QR link (…/resgatar?codigo=…) */
  initialCode?: string;
  /** The initial code was tried, so it is not tried again when the screen opens next time */
  onInitialCodeUsed?: () => void;
  onRedeemed: (owned: OwnedCd) => void;
  onOpenProject: (project: MusicProject) => void;
}

const ERRORS: Record<Exclude<RedeemResult, { ok: true }>['reason'], string> = {
  formato: 'Esse código não está completo. São 12 letras e números, como ABCD-EFGH-JKMN.',
  nao_existe: 'Não encontramos esse código. Confira se digitou igual ao do CD.',
  usado: 'Esse código já foi usado. Cada CD libera o disco uma vez só.',
  ja_tem: 'Você já tem esse disco. O código não foi gasto e pode ir para outra pessoa.',
};

const primary = 'w-full min-h-[56px] rounded-2xl bg-neutral-900 hover:bg-neutral-700 disabled:opacity-40 text-white font-bold';
const secondary = 'w-full min-h-[56px] rounded-2xl bg-neutral-100 hover:bg-neutral-200 text-neutral-900 font-bold';

/** "Escanear CD": the QR code (or the typed code) that comes with each CD puts the disc in "Meus discos". */
export const CdScanView: React.FC<CdScanViewProps> = ({ projects, initialCode, onInitialCodeUsed, onRedeemed, onOpenProject }) => {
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

  const submit = useCallback(async (input: string) => {
    setBusy(true);
    try {
      const res = await redeemCode(input);
      setOutcome(res);
      if (res.ok) onRedeemedRef.current(res.owned);
    } catch (err) {
      console.error('Falha ao resgatar o código:', err);
      setOutcome({ ok: false, reason: 'nao_existe' });
    } finally {
      setBusy(false);
    }
  }, []);

  // The QR link opens straight into the redeem
  useEffect(() => {
    if (initialCode && !autoTried.current) {
      autoTried.current = true;
      submit(initialCode);
      onInitialUsedRef.current?.();
    }
  }, [initialCode, submit]);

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
        <h1 className="mt-7 text-3xl font-bold text-neutral-900">{owned.projectTitle} é seu</h1>
        <p className="mt-1 text-neutral-500">
          {owned.artistName} · cópia {owned.copy} de {owned.of}
        </p>
        <div className="mt-7 space-y-3">
          {project && (
            <button onClick={() => onOpenProject(project)} className={primary}>
              Abrir o disco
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
  const failureProject = failure?.reason === 'ja_tem' ? projectOf(failure.projectId) : undefined;

  return (
    <div className="max-w-sm mx-auto pt-4 space-y-5">
      <div>
        <h1 className="text-3xl font-bold text-neutral-900">Escanear CD</h1>
        <p className="mt-1 text-neutral-500">O código vem dentro do CD e vale uma vez.</p>
      </div>

      {failure && (
        <div role="alert" className="p-4 rounded-2xl bg-amber-50 text-amber-900">
          <p>{ERRORS[failure.reason]}</p>
          {failureProject && (
            <button onClick={() => onOpenProject(failureProject)} className="min-h-[44px] font-bold underline underline-offset-4">
              Abrir {failureProject.title}
            </button>
          )}
        </div>
      )}

      {mode === 'scan' ? (
        <>
          {busy ? <p className="py-20 text-center text-neutral-500">Conferindo o código…</p> : <CdScanner onResult={submit} />}
          <button onClick={() => switchMode('type')} className="w-full min-h-[48px] text-neutral-500 hover:text-neutral-900">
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
            className="w-full min-h-[60px] px-4 rounded-2xl bg-neutral-100 text-neutral-900 placeholder-neutral-400 text-center font-mono text-lg tracking-widest uppercase"
          />
          <button type="submit" disabled={busy || !typed.trim()} className={primary}>
            {busy ? 'Conferindo…' : 'Guardar o disco'}
          </button>
          <button type="button" onClick={() => switchMode('scan')} className="w-full min-h-[48px] text-neutral-500 hover:text-neutral-900">
            Usar a câmera
          </button>
        </form>
      )}
    </div>
  );
};
