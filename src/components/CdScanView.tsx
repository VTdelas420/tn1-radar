import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Disc3, Keyboard, ScanLine } from 'lucide-react';
import { CdScanner } from './CdScanner';
import { redeemCode, type OwnedCd, type RedeemResult } from '../lib/cdStore';
import { formatCode } from '../utils/cdCodes';
import type { MusicProject } from '../types/music';

interface CdScanViewProps {
  projects: MusicProject[];
  owned: OwnedCd[];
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
  ja_tem: 'Você já tem esse disco na sua biblioteca. O código não foi gasto e pode ir para outra pessoa.',
};

/** "Escanear CD": the QR code (or the typed code) that comes with each CD puts the release in the library. */
export const CdScanView: React.FC<CdScanViewProps> = ({ projects, owned, initialCode, onInitialCodeUsed, onRedeemed, onOpenProject }) => {
  const [mode, setMode] = useState<'scan' | 'type'>(initialCode ? 'type' : 'scan');
  const [typed, setTyped] = useState(initialCode ?? '');
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<RedeemResult | null>(null);
  const autoTried = useRef(false);
  // The parent re-renders often (the player clock); keep the callbacks stable so the camera isn't restarted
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

  const onScan = useCallback((text: string) => submit(text), [submit]);
  const projectOf = (id?: string) => projects.find((p) => p.id === id);

  const success = outcome?.ok ? outcome.owned : null;
  const successProject = success ? projectOf(success.projectId) : undefined;
  const failure = outcome && !outcome.ok ? outcome : null;
  const failureProject = failure ? projectOf(failure.projectId) : undefined;

  return (
    <div className="max-w-xl mx-auto space-y-6 py-2 sm:py-4 animate-in fade-in duration-300">
      <header className="space-y-1.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-athos-300">
          <ScanLine className="w-4 h-4" />
          <span>ESCANEAR CD</span>
        </div>
        <h1 className="text-2xl font-bold text-white tracking-tight">Comprou um CD? Coloque o disco no app</h1>
        <p className="text-sm text-zinc-400 leading-relaxed">
          Cada CD vem com um QR code e um código de 12 letras. Escaneie ou digite, e o disco vai para a sua biblioteca, com as faixas
          para baixar. Cada código vale uma vez.
        </p>
      </header>

      {success ? (
        <section className="p-5 bg-zinc-950 border border-emerald-500/40 rounded-2xl space-y-4">
          <div className="flex items-center gap-4">
            {successProject ? (
              <img src={successProject.coverArt} alt="" className="w-20 h-20 rounded-xl object-cover border border-zinc-800 shrink-0" />
            ) : (
              <div className="w-20 h-20 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center shrink-0">
                <Disc3 className="w-8 h-8 text-zinc-600" />
              </div>
            )}
            <div className="min-w-0">
              <p className="text-xs font-semibold text-emerald-300 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" /> Disco na sua biblioteca
              </p>
              <h2 className="text-lg font-bold text-white truncate">{success.projectTitle}</h2>
              <p className="text-sm text-zinc-400 truncate">{success.artistName}</p>
              <p className="text-xs text-zinc-500 mt-0.5">
                Cópia {success.copy} de {success.of}
              </p>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            {successProject ? (
              <button
                onClick={() => onOpenProject(successProject)}
                className="min-h-[44px] px-5 rounded-xl bg-athos-600 hover:bg-athos-500 text-white font-bold text-sm"
              >
                Abrir o disco
              </button>
            ) : (
              <p className="text-xs text-zinc-400">Esse lançamento não está mais neste navegador.</p>
            )}
            <button
              onClick={() => {
                setOutcome(null);
                setTyped('');
                setMode('scan');
              }}
              className="min-h-[44px] px-5 rounded-xl border border-zinc-700 text-zinc-200 hover:border-athos-500 text-sm font-semibold"
            >
              Escanear outro CD
            </button>
          </div>
        </section>
      ) : (
        <section className="p-4 sm:p-5 bg-zinc-950 border border-zinc-800 rounded-2xl space-y-4">
          <div className="grid grid-cols-2 gap-1 p-1 bg-zinc-900 rounded-xl" role="tablist">
            {(
              [
                ['scan', 'Escanear', ScanLine],
                ['type', 'Digitar o código', Keyboard],
              ] as const
            ).map(([key, label, Icon]) => (
              <button
                key={key}
                role="tab"
                aria-selected={mode === key}
                onClick={() => {
                  setMode(key);
                  setOutcome(null);
                }}
                className={`min-h-[40px] rounded-lg text-sm font-semibold flex items-center justify-center gap-2 ${
                  mode === key ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Icon className="w-4 h-4" /> {label}
              </button>
            ))}
          </div>

          {mode === 'scan' ? (
            busy ? (
              <p className="text-sm text-zinc-400 text-center py-10">Conferindo o código…</p>
            ) : (
              <CdScanner onResult={onScan} />
            )
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submit(typed);
              }}
              className="space-y-3"
            >
              <label htmlFor="cd-code-input" className="text-xs font-medium text-zinc-300 block">
                Código do CD
              </label>
              <input
                id="cd-code-input"
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                placeholder="ABCD-EFGH-JKMN"
                autoCapitalize="characters"
                autoComplete="off"
                spellCheck={false}
                className="w-full min-h-[48px] px-4 bg-zinc-900 border border-zinc-800 rounded-xl text-white font-mono text-lg tracking-widest uppercase focus:outline-none focus:border-athos-500"
              />
              <button
                type="submit"
                disabled={busy || typed.trim().length === 0}
                className="w-full min-h-[48px] rounded-xl bg-athos-600 hover:bg-athos-500 disabled:opacity-50 text-white font-bold text-sm"
              >
                {busy ? 'Conferindo…' : 'Colocar o disco na biblioteca'}
              </button>
            </form>
          )}

          {failure && (
            <div role="alert" className="p-3 rounded-xl border border-amber-500/40 bg-amber-950/30 text-sm text-amber-100 space-y-2">
              <p>{ERRORS[failure.reason]}</p>
              {failureProject && failure.reason === 'ja_tem' && (
                <button onClick={() => onOpenProject(failureProject)} className="text-xs font-semibold text-athos-300 hover:underline">
                  Abrir {failureProject.title}
                </button>
              )}
            </div>
          )}
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-sm font-bold text-white">Seus CDs ({owned.length})</h2>
        {owned.length === 0 ? (
          <p className="text-sm text-zinc-500">Os discos que você escanear aparecem aqui e na sua biblioteca.</p>
        ) : (
          <ul className="space-y-2">
            {owned.map((cd) => {
              const project = projectOf(cd.projectId);
              return (
                <li key={cd.projectId}>
                  <button
                    onClick={() => project && onOpenProject(project)}
                    disabled={!project}
                    className="w-full p-3 bg-zinc-950 border border-zinc-800 rounded-xl flex items-center gap-3 text-left hover:border-zinc-700 disabled:opacity-60"
                  >
                    {project ? (
                      <img src={project.coverArt} alt="" className="w-12 h-12 rounded-lg object-cover shrink-0" />
                    ) : (
                      <div className="w-12 h-12 rounded-lg bg-zinc-900 flex items-center justify-center shrink-0">
                        <Disc3 className="w-5 h-5 text-zinc-600" />
                      </div>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-white truncate">{cd.projectTitle}</span>
                      <span className="block text-xs text-zinc-400 truncate">
                        {cd.artistName} · cópia {cd.copy} de {cd.of}
                      </span>
                    </span>
                    <span className="text-[11px] font-mono text-zinc-600 hidden sm:block">{formatCode(cd.code)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
};
