import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import QRCode from 'qrcode';
import { Disc3, FileDown, Printer, RotateCcw, Trash2, X } from 'lucide-react';
import { createPressing, deletePressing, listCodes, undoRedeem, type CdCopyCode } from '../lib/cdStore';
import { isFirebaseEnabled } from '../lib/firebase';
import { formatCode, isLocked, redeemLink } from '../utils/cdCodes';
import { ArtistCopies } from './ArtistCopies';
import { DiscSongs } from './DiscSongs';
import { useDialog } from '../lib/useDialog';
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
    rows.push([project.title, project.artistName, String(c.batch), String(c.copy), String(c.of), formatCode(c.code), redeemLink(c.code, base)])
  );
  return '﻿' + rows.map((r) => r.map(esc).join(',')).join('\r\n');
}

interface CdCodesModalProps {
  project: MusicProject;
  onClose: () => void;
  /** Opens "Escanear CD" with this code typed in (to test on this device) */
  onTestRedeem: (code: string) => void;
  /** A code was freed again (testing), so this browser no longer has the CD */
  onChanged?: () => void;
}

/** The CD codes of a release: one per copy, to print in the booklet or on a card inside the CD. */
export const CdCodesModal: React.FC<CdCodesModalProps> = ({ project, onClose, onTestRedeem, onChanged }) => {
  const box = useDialog(onClose);
  const [codes, setCodes] = useState<CdCopyCode[] | null>(null);
  const [count, setCount] = useState(String(project.cd ? project.cd.copies || '' : 100));
  const [busy, setBusy] = useState(false);
  const [printBatch, setPrintBatch] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const base = publicBaseUrl();
  const isLocalBase = /localhost|127\.0\.0\.1|\[::1\]/.test(base);

  const reload = () =>
    listCodes(project.id)
      .then(setCodes)
      .catch((err) => {
        console.error('Falha ao ler os códigos:', err);
        setFailed(true);
      });
  useEffect(() => {
    reload();
  }, [project.id]);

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

  const change = async (step: () => Promise<unknown>) => {
    setBusy(true);
    setFailed(false);
    try {
      await step();
      await reload();
    } catch (err) {
      console.error('Falha ao mudar os códigos:', err);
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
  const cdLabel = project.cd?.status === 'want' ? 'Os CDs ainda vão ser feitos' : 'Os CDs já estão prontos';
  const cdHint =
    project.cd?.status === 'want'
      ? 'Mande os códigos para a gráfica junto com o encarte: cada CD sai com o seu.'
      : 'Imprima os códigos e coloque um em cada CD, num adesivo ou num cartão dentro da caixa.';

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-3 sm:p-4 overflow-y-auto overscroll-contain bg-black/70" ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Códigos do CD">
      <div className="relative w-full max-w-2xl bg-panel border border-line rounded-3xl shadow-xl my-auto">
        <div className="p-4 sm:p-5 border-b border-line flex items-center gap-4">
          <img src={project.coverArt} alt="" className="w-14 h-14 rounded-2xl object-cover border border-line shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-athos-300 flex items-center gap-1.5">
              <Disc3 className="w-3.5 h-3.5" /> Códigos do CD
            </p>
            <h3 className="text-base font-bold text-ink truncate">{project.title}</h3>
            <p className="text-xs text-muted truncate">
              {project.artistName}
              {project.cd ? ` · ${cdLabel}` : ''}
            </p>
          </div>
          <button
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] shrink-0 flex items-center justify-center rounded-2xl text-muted hover:text-ink hover:bg-control-hover"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-6">
          <p className="text-sm text-ink leading-relaxed">
            Cada CD tem um código diferente, que coloca o disco em "Meus discos" de quem comprou. Cada código vale uma vez. {cdHint}
          </p>

          {codes !== null && batches.length === 0 && (
            <p className="text-sm text-muted">Ainda não tem códigos. Gere a primeira tiragem abaixo.</p>
          )}

          <section className="p-4 bg-control border border-line rounded-2xl space-y-3">
            <h4 className="text-sm font-bold text-ink">{batches.length ? 'Nova tiragem' : 'Primeira tiragem'}</h4>
            <div className="flex flex-wrap items-end gap-3">
              <div className="w-36">
                <label htmlFor="cd-count" className="text-xs text-muted block mb-1">
                  Quantos CDs
                </label>
                <input
                  id="cd-count"
                  type="number"
                  min={1}
                  max={5000}
                  value={count}
                  onChange={(e) => setCount(e.target.value)}
                  className="w-full min-h-[44px] px-3 bg-panel border border-line rounded-2xl text-ink focus:outline-none focus:border-athos-400"
                />
              </div>
              <button
                onClick={() => validCount && change(() => createPressing(project, n))}
                disabled={busy || !validCount}
                className="min-h-[44px] px-5 rounded-2xl bg-action hover:bg-action-hover disabled:opacity-50 text-white font-bold text-sm"
              >
                {busy ? 'Gerando…' : 'Gerar códigos'}
              </button>
            </div>
            {isLocalBase && (
              <p className="text-xs text-amber-300 leading-relaxed">
                Os QR codes estão apontando para {base}, que só funciona neste computador. Para testar está ótimo; antes de mandar para a
                gráfica, o app precisa estar publicado no endereço certo (VITE_PUBLIC_URL).
              </p>
            )}
            {failed && (
              <p role="alert" className="text-sm text-red-400">
                Não deu para falar com o banco de dados. Tente de novo.
              </p>
            )}
            {!isFirebaseEnabled && <p className="text-xs text-muted">Por enquanto os códigos ficam guardados só neste navegador.</p>}
          </section>

          {isFirebaseEnabled && project.player && <DiscSongs project={project} />}

          {batches.map(([batch, list]) => {
            const used = list.filter((c) => c.redeemedAt).length;
            return (
              <section key={batch} className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-bold text-ink">
                      {batch}ª tiragem · {list.length} CDs
                    </h4>
                    <p className="text-xs text-muted">
                      {used} {used === 1 ? 'código usado' : 'códigos usados'}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => setPrintBatch(batch)}
                      className="min-h-[44px] px-3 rounded-2xl border border-line text-ink hover:border-athos-400 text-xs font-semibold flex items-center gap-1.5"
                    >
                      <Printer className="w-4 h-4" /> Imprimir
                    </button>
                    <button
                      onClick={() => downloadCsv(list, batch)}
                      className="min-h-[44px] px-3 rounded-2xl border border-line text-ink hover:border-athos-400 text-xs font-semibold flex items-center gap-1.5"
                    >
                      <FileDown className="w-4 h-4" /> Lista para a gráfica
                    </button>
                    {used === 0 && !list.some((c) => c.saleId) && (
                      <button
                        onClick={async () => {
                          if (!confirm(`Apagar a ${batch}ª tiragem e os ${list.length} códigos?`)) return;
                          await change(() => deletePressing(project.id, batch));
                        }}
                        className="min-h-[44px] px-3 rounded-2xl border border-red-900 text-red-400 hover:bg-red-950 text-xs font-semibold flex items-center gap-1.5"
                      >
                        <Trash2 className="w-4 h-4" /> Apagar
                      </button>
                    )}
                  </div>
                </div>
                <ArtistCopies copies={list} onChanged={reload} />
                <div className="max-h-72 overflow-auto rounded-2xl border border-line">
                  <table className="w-full text-sm">
                    <thead className="sticky top-0 bg-panel text-left text-xs uppercase tracking-wider text-muted">
                      <tr className="border-b border-line">
                        <th className="px-3 py-2 font-medium">Cópia</th>
                        <th className="px-3 py-2 font-medium">Código</th>
                        <th className="px-3 py-2 font-medium">Situação</th>
                        <th className="px-3 py-2" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {list.map((c) => (
                        <tr key={c.code}>
                          <td className="px-3 py-2 tabular-nums text-muted">
                            {c.copy}/{c.of}
                          </td>
                          <td className="px-3 py-2 font-mono tracking-wider text-ink whitespace-nowrap">{formatCode(c.code)}</td>
                          <td className="px-3 py-2 whitespace-nowrap">
                            {c.redeemedAt ? (
                              <span className="text-athos-300">Usado em {new Date(c.redeemedAt).toLocaleDateString('pt-BR')}</span>
                            ) : isLocked(c) ? (
                              <span className="text-amber-300">Com o artista</span>
                            ) : (
                              <span className="text-muted">{c.saleId ? 'Vendido em mãos' : 'Livre'}</span>
                            )}
                          </td>
                          <td className="px-3 py-2 text-right whitespace-nowrap">
                            {c.redeemedAt ? (
                              <button
                                className="min-h-[44px] inline-flex items-center gap-1 text-xs text-muted hover:text-ink"
                                onClick={async () => {
                                  await change(() => undoRedeem(c.code));
                                  onChanged?.();
                                }}
                                title="Só para testes: libera o código de novo e tira o disco de quem usou"
                              >
                                <RotateCcw className="w-3.5 h-3.5" /> Liberar de novo
                              </button>
                            ) : (
                              <button onClick={() => onTestRedeem(c.code)} className="min-h-[44px] text-xs text-athos-300 hover:underline">
                                Testar resgate
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            );
          })}
        </div>
      </div>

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
                    {project.title} · {project.artistName}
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
