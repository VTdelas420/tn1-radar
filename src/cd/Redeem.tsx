import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, KeyRound, ScanLine } from 'lucide-react';
import { formatCode, parseCode } from './codes';
import { redeemCode } from './store';
import { Scanner } from './Scanner';
import { Button, Cover, inputClass } from './ui';
import { navigate } from './router';
import type { RedeemResult } from './types';

const MESSAGES: Record<Exclude<RedeemResult, { ok: true }>['reason'], string> = {
  formato: 'Esse código não está completo. Ele tem 12 letras e números, como ABCD-EFGH-JKMN.',
  nao_existe: 'Não encontramos esse código. Confira as letras no encarte.',
  usado: 'Esse código já foi usado. Cada CD libera o disco para uma pessoa só.',
  ja_tem: 'Esse disco já está na sua estante. O código não foi usado e pode ir para outra pessoa.',
};

/** Typing or scanning the code from the booklet. Opened directly by the QR link (/resgatar?codigo=…). */
export function Redeem({ initialCode, onRedeemed }: { initialCode?: string; onRedeemed: () => void }) {
  const [mode, setMode] = useState<'camera' | 'digitar'>(initialCode ? 'digitar' : 'camera');
  const [value, setValue] = useState(() => (initialCode ? formatCode(parseCode(initialCode) ?? initialCode) : ''));
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<RedeemResult | null>(null);
  const autoTried = useRef(false);

  const submit = useCallback(
    async (input: string) => {
      setBusy(true);
      setOutcome(null);
      try {
        const res = await redeemCode(input);
        setOutcome(res);
        // The code is now used: drop it from the address so a reload doesn't try it again
        if (location.search) history.replaceState(null, '', '/resgatar');
        if (res.ok) onRedeemed();
      } finally {
        setBusy(false);
      }
    },
    [onRedeemed]
  );

  // Coming from the QR link: try right away
  useEffect(() => {
    if (initialCode && !autoTried.current) {
      autoTried.current = true;
      submit(initialCode);
    }
  }, [initialCode, submit]);

  const onScan = useCallback(
    (text: string) => {
      const code = parseCode(text);
      setMode('digitar');
      setValue(code ? formatCode(code) : text);
      submit(text);
    },
    [submit]
  );

  if (outcome?.ok) {
    return (
      <div className="mx-auto max-w-sm text-center space-y-6 py-6">
        <Cover blobId={outcome.album.coverBlobId} title={outcome.album.title} className="mx-auto w-56 rounded-xl shadow-2xl shadow-athos-900/50" />
        <div className="space-y-2">
          <p className="flex items-center justify-center gap-2 text-sm text-athos-300">
            <CheckCircle2 className="w-4 h-4" aria-hidden /> Disco na sua estante
          </p>
          <h1 className="text-2xl font-bold">{outcome.album.title}</h1>
          <p className="text-concreto">{outcome.album.artistName}</p>
          <p className="text-xs text-white/40">
            Cópia {outcome.item.copy} de {outcome.item.of}
            {outcome.item.batch > 1 ? `, ${outcome.item.batch}ª tiragem` : ''}
          </p>
        </div>
        <Button onClick={() => navigate(`/album/${outcome.album.id}`, true)} className="w-full">
          Abrir o disco
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-sm space-y-5 py-4">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold">Adicionar um CD</h1>
        <p className="text-sm text-concreto">O código está no encarte do disco. Ele vale uma vez.</p>
      </div>

      <div className="grid grid-cols-2 gap-1 rounded-full bg-white/5 p-1 text-sm" role="tablist">
        {(['camera', 'digitar'] as const).map((m) => (
          <button
            key={m}
            role="tab"
            aria-selected={mode === m}
            onClick={() => setMode(m)}
            className={`flex items-center justify-center gap-2 rounded-full py-2 ${mode === m ? 'bg-white/10 text-azulejo' : 'text-concreto'}`}
          >
            {m === 'camera' ? <ScanLine className="w-4 h-4" aria-hidden /> : <KeyRound className="w-4 h-4" aria-hidden />}
            {m === 'camera' ? 'Escanear' : 'Digitar'}
          </button>
        ))}
      </div>

      {mode === 'camera' ? (
        <Scanner onResult={onScan} />
      ) : (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            submit(value);
          }}
        >
          <input
            className={`${inputClass} text-center font-mono text-lg tracking-[0.2em] uppercase py-3`}
            placeholder="XXXX-XXXX-XXXX"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            aria-label="Código do encarte"
            autoFocus
          />
          <Button type="submit" disabled={busy || !value.trim()} className="w-full">
            {busy ? 'Conferindo…' : 'Liberar o disco'}
          </Button>
        </form>
      )}

      {outcome && !outcome.ok && (
        <div className="rounded-xl border border-ipe/30 bg-ipe/5 p-4 text-sm text-azulejo space-y-3" role="alert">
          <p>{MESSAGES[outcome.reason]}</p>
          {outcome.reason === 'ja_tem' && outcome.album && (
            <Button variant="ghost" onClick={() => navigate(`/album/${outcome.album!.id}`)}>
              Abrir {outcome.album.title}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
