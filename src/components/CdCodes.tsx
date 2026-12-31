import React, { useEffect, useMemo, useState } from 'react';
import { shownName } from '../data/artists';
import { createPortal } from 'react-dom';
import QRCode from 'qrcode';
import { ChevronDown, FileDown, Plus, Printer, Trash2 } from 'lucide-react';
import { createPressing, deletePressing, listCodes, undoRedeem, type CdCopyCode } from '../lib/cdStore';
import { isFirebaseEnabled } from '../lib/firebase';
import { listAllOrders, listStock } from '../lib/ordersStore';
import { autoPix, isTestShop } from '../lib/sales';
import { formatCode, isLocked, redeemLink } from '../utils/cdCodes';
import { discCount, freeCodes, type DiscCount, type FreeCodes } from '../utils/orders';
import { ArtistCopies } from './ArtistCopies';
import { DiscSongs } from './DiscSongs';
import { FieldGroup, FieldRow } from './BoxParts';
import { GlassGroup } from './GlassGroup';
import { WhereCds } from './WhereCds';
import type { MusicProject } from '../types/music';

/** Address printed in the QR codes. Set VITE_PUBLIC_URL to the real one before sending codes to print. */
export const publicBaseUrl = (): string => import.meta.env.VITE_PUBLIC_URL || location.origin;

function QrImage({ text, className }: { text: string; className?: string }) {
  const [src, setSrc] = useState<string>();
  useEffect(() => {
    QRCode.toDataURL(text, { margin: 1, width: 240, errorCorrectionLevel: 'M' }).then(setSrc);
  }, [text]);
  return src ? <img src={src} alt="" className={className} /> : <div className={className} />;
}

function csvFor(project: MusicProject, codes: CdCopyCode[], base: string): string {
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const rows = [['lancamento', 'artista', 'tiragem', 'copia', 'de', 'codigo', 'link_do_qr']];
  codes.forEach((c) =>
    rows.push([project.title, shownName(project.artistName), String(c.batch), String(c.copy), String(c.of), formatCode(c.code), redeemLink(c.code, base)])
  );
  return '﻿' + rows.map((r) => r.map(esc).join(',')).join('\r\n');
}

interface CdCodesProps {
  project: MusicProject;
  /** A new list each time the stock changes: the numbers are read again */
  counted: unknown;
  /** Opens "Escanear CD" with this code typed in (to test on this device) */
  onTestRedeem: (code: string) => void;
  /** A code was freed again (testing), so this browser no longer has the CD */
  onChanged?: () => void;
}

/** The CD codes of a release: one per copy, to print in the booklet or on a card inside the CD. */
export const CdCodes: React.FC<CdCodesProps> = ({ project, counted, onTestRedeem, onChanged }) => {
  const [codes, setCodes] = useState<CdCopyCode[] | null>(null);
  /** The same numbers as in Estoque */
  const [where, setWhere] = useState<(DiscCount & { codes: FreeCodes }) | null>(null);
  const [count, setCount] = useState(String(project.cd ? project.cd.copies || '' : 100));
  const [busy, setBusy] = useState(false);
  /** The form for one more pressing, behind the + */
  const [isAdding, setIsAdding] = useState(false);
  /** The pressing whose codes are showing; closed at first, for they are many */
  const [shownBatch, setShownBatch] = useState<number | null>(null);
  const [printBatch, setPrintBatch] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const base = publicBaseUrl();
  const isLocalBase = /localhost|127\.0\.0\.1|\[::1\]/.test(base);

  const reload = () =>
    Promise.all([listCodes(project.id), listStock(), listAllOrders()])
      .then(([list, stock, orders]) => {
        setCodes(list);
        const paid = orders.filter((o) => !autoPix || o.paidAt);
        const count = discCount(project.id, stock.find((s) => s.projectId === project.id), paid, list);
        setWhere({ ...count, codes: freeCodes(project.id, count.here, paid, list) });
      })
      .catch((err) => {
        console.error('Falha ao ler os códigos:', err);
        setFailed(true);
      });
  useEffect(() => {
    reload();
  }, [project.id, counted]);

  const batches = useMemo(() => {
    const map = new Map<number, CdCopyCode[]>();
    (codes ?? []).forEach((c) => map.set(c.batch, [...(map.get(c.batch) ?? []), c]));
    return [...map.entries()].sort((a, b) => b[0] - a[0]);
  }, [codes]);

  // Print only the chosen pressing: the app is hidden and only the sheet goes to paper
  useEffect(() => {
    if (printBatch === null) return;
    document.body.classList.add('tn1-printing');
    const after = () => setPrintBatch(null);
    window.addEventListener('afterprint', after, { once: true });
    // Each QR code is drawn on its own: printing before the last one would leave blank cards
    const t = setInterval(() => {
      const cards = document.querySelectorAll('.tn1-print-sheet [data-card]');
      const drawn = document.querySelectorAll<HTMLImageElement>('.tn1-print-sheet img');
      if (cards.length === 0 || drawn.length < cards.length || [...drawn].some((img) => !img.complete)) return;
      clearInterval(t);
      window.print();
    }, 200);
    return () => {
      clearInterval(t);
      window.removeEventListener('afterprint', after);
      document.body.classList.remove('tn1-printing');
    };
  }, [printBatch]);

  const n = Math.floor(Number(count));
  const validCount = Number.isFinite(n) && n >= 1 && n <= 5000;

  const generate = async () => {
    if (!validCount) return;
    setBusy(true);
    setFailed(false);
    try {
      await createPressing(project, n);
      await reload();
      setIsAdding(false);
    } catch (err) {
      console.error('Falha ao gerar os códigos:', err);
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  const downloadCsv = (list: CdCopyCode[], batch: number) => {
    const blob = new Blob([csvFor(project, list, base)], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${project.title} - tiragem ${batch} - codigos.csv`.replace(/[\\/:*?"<>|]+/g, '');
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  };

  const printing = batches.find(([b]) => b === printBatch)?.[1] ?? [];
  const hint =
    project.cd?.status === 'want'
      ? 'Mande para a gráfica junto com o encarte.'
      : 'Ponha um em cada CD, num adesivo ou num cartão.';
  const isFirst = batches.length === 0;
  const second = 'min-h-[48px] px-3 glass-button font-bold text-[15px] text-ink flex items-center justify-center gap-2';

  const tool = 'w-11 h-11 shrink-0 grid place-items-center text-muted';

  const make = (
    <section aria-label={isFirst ? 'Primeira tiragem' : 'Nova tiragem'} className="space-y-3">
      <FieldGroup>
        <FieldRow name={isFirst ? 'Quantos CDs' : 'Nova tiragem'}>
          <input type="number" min={1} max={5000} value={count} onChange={(e) => setCount(e.target.value)} placeholder="100" aria-label="Quantos CDs" className="count font-bold tabular-nums" />
        </FieldRow>
      </FieldGroup>
      <button onClick={generate} disabled={busy || !validCount} className={`w-full min-h-[52px] font-bold disabled:opacity-40 ${isFirst ? 'glass-action' : 'glass-button text-ink'}`}>
        {busy ? 'Gerando…' : 'Gerar códigos'}
      </button>
      {failed && (
        <p role="alert" className="text-amber-300">
          Não deu para falar com o banco de dados. Tente de novo.
        </p>
      )}
      {isLocalBase ? (
        <p className="text-[15px] text-amber-300">Só para teste: estes códigos abrem só neste computador. Não mande para a gráfica.</p>
      ) : (
        !isFirebaseEnabled && <p className="text-[15px] text-muted">Demonstração: os códigos ficam só neste navegador.</p>
      )}
    </section>
  );

  return (
    <div className="space-y-6">
      {codes !== null && isFirst && <p className="text-[15px] leading-relaxed text-muted">Cada CD leva um código, que vale uma vez. {hint}</p>}
      {isFirst && make}
      {where && !isFirst && (
        <div className="space-y-2 text-center">
          <WhereCds here={where.here} withArtist={where.withArtist} />
          {where.codes.noCd > 0 && (
            <p className="text-[15px] text-muted">
              {where.codes.noCd === 1 ? '1 código ainda sem CD.' : `${where.codes.noCd} códigos ainda sem CD.`} Quando ficar pronto, adicione no Estoque.
            </p>
          )}
          {where.codes.noCode > 0 && (
            <p className="text-[15px] text-amber-300">
              {where.codes.noCode === 1 ? 'Falta código para 1 CD da TN1.' : `Falta código para ${where.codes.noCode} CDs da TN1.`} Gere uma nova tiragem.
            </p>
          )}
        </div>
      )}

      {batches.map(([batch, list]) => {
        const used = list.filter((c) => c.redeemedAt).length;
        const theirs = list.filter((c) => isLocked(c) && !c.redeemedAt).length;
        return (
          <section key={batch} aria-label={`${batch}ª tiragem`} className="space-y-3">
            <div className="pl-5 flex items-center">
              <div className="flex-1 min-w-0">
              <h4 className="px-0 font-bold text-ink">{batch}ª tiragem</h4>
              <span className="block text-[15px] text-muted tabular-nums">
                {batches.length > 1 && `${theirs} com o artista, `}
                {used} de {list.length} {used === 1 ? 'usado' : 'usados'}
              </span>
              </div>
              {batch === batches[0][0] && (
                <button onClick={() => setIsAdding(!isAdding)} aria-expanded={isAdding} aria-label="Nova tiragem" title="Nova tiragem" className={`${tool} hover:text-ink`}>
                  <Plus className={`w-6 h-6 transition-transform motion-reduce:transition-none ${isAdding ? 'rotate-45' : ''}`} aria-hidden="true" />
                </button>
              )}
              {!list.some((c) => c.redeemedAt || c.saleId || c.withArtist) && (
                <button
                  onClick={async () => {
                    if (!confirm(`Apagar a ${batch}ª tiragem e os ${list.length} códigos?`)) return;
                    await deletePressing(project.id, batch);
                    reload();
                  }}
                  aria-label={`Apagar a ${batch}ª tiragem`}
                  title="Apagar esta tiragem"
                  className={`${tool} hover:text-red-400`}
                >
                  <Trash2 className="w-5 h-5" aria-hidden="true" />
                </button>
              )}
            </div>
            {batch === batches[0][0] && isAdding && make}
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => setPrintBatch(batch)} className={second}>
                <Printer className="w-5 h-5 text-athos-300" aria-hidden="true" /> Imprimir
              </button>
              <button onClick={() => downloadCsv(list, batch)} aria-label="Baixar a lista para a gráfica" className={second}>
                <FileDown className="w-5 h-5 text-athos-300" aria-hidden="true" /> Gráfica
              </button>
            </div>
            <button onClick={() => setShownBatch(shownBatch === batch ? null : batch)} aria-expanded={shownBatch === batch} className="w-full min-h-[44px] pl-5 pr-3 flex items-center justify-between text-[15px] text-muted hover:text-ink">
              {shownBatch === batch ? 'Esconder os códigos' : list.length === 1 ? 'Ver o código' : `Ver os ${list.length} códigos`}
              <ChevronDown className={`w-5 h-5 transition-transform motion-reduce:transition-none ${shownBatch === batch ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button>
            {/* The glass is inside what scrolls, to go along with the rows */}
            {shownBatch === batch && <div className="scroll-list max-h-56 rounded-[28px]"><GlassGroup><ul>
              {list.map((c) => (
                <li key={c.code} data-glass className="min-h-[60px] py-2 pl-4 pr-2 flex items-center gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="font-mono text-[15px] font-bold tracking-wide text-ink whitespace-nowrap">{formatCode(c.code)}</p>
                    <p className="text-sm text-muted">
                      Cópia {c.copy} ·{' '}
                      {c.redeemedAt ? (
                        <span className="text-athos-300">usado em {new Date(c.redeemedAt).toLocaleDateString('pt-BR')}</span>
                      ) : isLocked(c) ? (
                        <span className="text-amber-300">com o artista</span>
                      ) : c.saleId ? (
                        'vendido em mãos'
                      ) : (
                        'livre'
                      )}
                    </p>
                  </div>
                  {/* Codes go to who scans them on their own; freeing one by hand is only for trying the screens */}
                  {isTestShop && (
                    <button
                      className="min-h-[44px] px-2 text-[15px] text-athos-300 hover:text-ink"
                      title={c.redeemedAt ? 'Só para testes: libera o código de novo e tira o disco de quem usou' : 'Só para testes: usa o código neste aparelho'}
                      onClick={async () => {
                        if (!c.redeemedAt) return onTestRedeem(c.code);
                        await undoRedeem(c.code);
                        await reload();
                        onChanged?.();
                      }}
                    >
                      {c.redeemedAt ? 'Liberar' : 'Testar'}
                    </button>
                  )}
                </li>
              ))}
            </ul></GlassGroup></div>}
            <ArtistCopies copies={list} onChanged={async () => {
              await reload();
              onChanged?.();
            }} />
          </section>
        );
      })}

      {isFirebaseEnabled && project.player && <DiscSongs project={project} />}

      {/* Print sheet: one card per CD, to cut out or send to the printer as reference */}
      {printBatch !== null &&
        createPortal(
          <div className="tn1-print-sheet print-sheet">
            <div className="grid grid-cols-3 gap-3">
              {printing.map((c) => (
                <div key={c.code} data-card className="break-inside-avoid border border-black/30 rounded p-3 text-center text-black">
                  <QrImage text={redeemLink(c.code, base)} className="mx-auto w-28 h-28" />
                  <p className="mt-2 font-mono text-sm font-bold tracking-wider">{formatCode(c.code)}</p>
                  <p className="text-[10px] leading-tight mt-1">
                    {project.title} · {shownName(project.artistName)}
                  </p>
                  <p className="text-[10px] leading-tight">
                    Cópia {c.copy} de {c.of}
                  </p>
                  <p className="text-[9px] leading-tight mt-1 text-black/60">Escaneie no app da TN1 para abrir o disco</p>
                </div>
              ))}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
