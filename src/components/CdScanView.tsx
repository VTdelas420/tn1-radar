import React, { useCallback, useEffect, useRef, useState } from 'react';
import { shownName } from '../data/artists';
import { CdScanner } from './CdScanner';
import { redeemCode, type OwnedCd, type RedeemResult } from '../lib/cdStore';
import { activateCode, cancelOrder, pretendPixArrived } from '../lib/ordersStore';
import { autoPix } from '../lib/sales';
import { formatBrl } from '../utils/monetization';
import type { Order } from '../utils/orders';
import { PixToPay } from './PixToPay';
import { useAuth } from '../lib/auth';
import { parseCode } from '../utils/cdCodes';
import type { MusicProject } from '../types/music';

interface CdScanViewProps {
  projects: MusicProject[];
  /** Code that came in the QR link (…/resgatar?codigo=…) */
  initialCode?: string;
  /** The initial code was tried, so it is not tried again when the screen opens next time */
  onInitialCodeUsed?: () => void;
  onRedeemed: (owned: OwnedCd) => void;
  /** A copy was bought by its code: the stock changed */
  onSold: () => void;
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
  sem_preco: 'Este disco ainda não está à venda.',
  fora_estoque: 'Este CD não está no estoque da TN1. Fale com a gente antes de pagar.',
  falha: 'Não deu para conferir o código agora. Veja se a internet está funcionando e tente de novo.',
};

const primary = 'w-full min-h-[56px] rounded-2xl bg-action hover:bg-action-hover disabled:opacity-40 text-white font-bold';
const secondary = 'w-full min-h-[56px] rounded-2xl bg-control hover:bg-control-hover text-ink font-bold';

/** The code that comes with each CD (typed, or its QR code) puts the disc in "Meus discos". When the copy was not paid for yet, its Pix comes first. */
export const CdScanView: React.FC<CdScanViewProps> = ({ projects, initialCode, onInitialCodeUsed, onRedeemed, onSold, onOpenLibrary, onSell, onOpenDisc }) => {
  const { loading, requireAccount } = useAuth();
  const [mode, setMode] = useState<'scan' | 'type'>(initialCode || autoPix ? 'type' : 'scan');
  const [typed, setTyped] = useState(initialCode ?? '');
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<RedeemResult | null>(null);
  /** The copy of this code still has to be paid for */
  const [sale, setSale] = useState<Order | null>(null);
  const autoTried = useRef(false);
  // Keep the callbacks stable so a parent re-render doesn't restart the camera
  const onRedeemedRef = useRef(onRedeemed);
  onRedeemedRef.current = onRedeemed;
  const onSoldRef = useRef(onSold);
  onSoldRef.current = onSold;
  const onInitialUsedRef = useRef(onInitialCodeUsed);
  onInitialUsedRef.current = onInitialCodeUsed;

  const redeem = useCallback(async (input: string) => {
    setBusy(true);
    try {
      const res = await activateCode(input);
      if ('sale' in res) {
        setOutcome(null);
        setSale(res.sale);
        return;
      }
      setOutcome(res);
      if (res.ok) {
        onRedeemedRef.current(res.owned);
        // It may have closed an order
        onSoldRef.current();
      }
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

  /** The Pix arrived: the disc goes to the library and leaves the stock */
  const paid = async (order: Order) => {
    setBusy(true);
    try {
      await pretendPixArrived(order);
      const res = await redeemCode(order.code!);
      setOutcome(res);
      if (res.ok) onRedeemed(res.owned);
      onSold();
    } catch (err) {
      console.error('Falha ao liberar o disco:', err);
      setOutcome({ ok: false, reason: 'falha' });
    } finally {
      setSale(null);
      setBusy(false);
    }
  };
  const giveUp = async (order: Order) => {
    await cancelOrder(order).catch((err) => console.error('Falha ao cancelar:', err));
    setSale(null);
    setTyped('');
  };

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
          <button onClick={() => switchMode(autoPix ? 'type' : 'scan')} className={secondary}>
            {autoPix ? 'Ativar outro CD' : 'Escanear outro CD'}
          </button>
        </div>
      </div>
    );
  }

  if (sale)
    return (
      <div className="max-w-sm mx-auto pt-4">
        <div className="flex items-center gap-4">
          <img src={projectOf(sale.projectId)?.coverArt} alt="" className="w-20 h-20 rounded-2xl object-cover bg-control shrink-0" />
          <div className="min-w-0">
            <h1 className="text-2xl font-bold text-ink truncate">{sale.projectTitle}</h1>
            <p className="text-muted">
              {shownName(sale.artistName)} · cópia {sale.copy}
            </p>
            <p className="text-lg font-bold text-ink">{formatBrl(sale.priceBrl)}</p>
          </div>
        </div>
        <p className="my-5 text-ink">Pague o Pix. Quando ele cair, o disco entra sozinho em Meus discos.</p>
        <PixToPay order={sale} />
        <button onClick={() => void paid(sale)} disabled={busy} className={`mt-6 ${primary}`}>
          Teste: simular o Pix
        </button>
        <button onClick={() => void giveUp(sale)} disabled={busy} className="mt-2 w-full min-h-[48px] text-muted hover:text-ink">
          Cancelar
        </button>
      </div>
    );

  const failure = outcome && !outcome.ok ? outcome : null;

  return (
    <div className="max-w-sm mx-auto pt-4 space-y-5">
      <div>
        <h1 className="text-3xl font-bold text-ink">{autoPix ? 'Ativar CD' : 'Escanear CD'}</h1>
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
            onChange={(e) => {
              setTyped(e.target.value);
              // The last character is enough: the disc goes to the library without another tap
              if (!busy && parseCode(e.target.value)) submit(e.target.value);
            }}
            readOnly={busy}
            placeholder="ABCD-EFGH-JKMN"
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            className="w-full min-h-[60px] px-4 rounded-2xl bg-control text-ink placeholder-muted text-center font-mono text-lg tracking-widest uppercase"
          />
          <button type="submit" disabled={busy || !typed.trim()} className={primary}>
            {busy ? 'Conferindo…' : autoPix ? 'Continuar' : 'Guardar o disco'}
          </button>
          <button type="button" onClick={() => switchMode('scan')} className="w-full min-h-[48px] text-muted hover:text-ink">
            Usar a câmera
          </button>
        </form>
      )}
    </div>
  );
};
