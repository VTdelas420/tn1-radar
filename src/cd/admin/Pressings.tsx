import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Eye, FileDown, Pencil, Printer, RotateCcw, Trash2 } from 'lucide-react';
import { Button, Cover, Field, inputClass } from '../ui';
import { createPressing, deletePressing, getAlbum, listCodes, undoRedeem } from '../store';
import { formatCode, redeemLink } from '../codes';
import { linkProps, navigate } from '../router';
import type { CdAlbum, CopyCode } from '../types';

/** Address printed in the QR codes. Set VITE_PUBLIC_URL to the real one before sending codes to print. */
export const publicBaseUrl = (): string => import.meta.env.VITE_PUBLIC_URL || location.origin;

function QrImage({ text, className }: { text: string; className?: string }) {
  const [src, setSrc] = useState<string>();
  useEffect(() => {
    QRCode.toDataURL(text, { margin: 1, width: 240, errorCorrectionLevel: 'M' }).then(setSrc);
  }, [text]);
  return src ? <img src={src} alt="" className={className} /> : <div className={className} />;
}

function csvFor(album: CdAlbum, codes: CopyCode[], base: string): string {
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const rows = [['disco', 'artista', 'tiragem', 'copia', 'de', 'codigo', 'link_do_qr']];
  codes.forEach((c) => rows.push([album.title, album.artistName, String(c.batch), String(c.copy), String(c.of), formatCode(c.code), redeemLink(c.code, base)]));
  return '﻿' + rows.map((r) => r.map(esc).join(',')).join('\r\n');
}

/** The pressings (tiragens) of an album: generate codes, print them, see which were used. */
export function Pressings({ albumId }: { albumId: string }) {
  const [album, setAlbum] = useState<CdAlbum | null | undefined>(undefined);
  const [codes, setCodes] = useState<CopyCode[]>([]);
  const [count, setCount] = useState('50');
  const [busy, setBusy] = useState(false);
  const [printBatch, setPrintBatch] = useState<number | null>(null);
  const base = publicBaseUrl();
  const isLocalBase = /localhost|127\.0\.0\.1|\[::1\]/.test(base);

  const reload = async () => setCodes(await listCodes(albumId));
  useEffect(() => {
    getAlbum(albumId).then((a) => setAlbum(a ?? null));
    reload();
  }, [albumId]);

  const batches = useMemo(() => {
    const map = new Map<number, CopyCode[]>();
    codes.forEach((c) => map.set(c.batch, [...(map.get(c.batch) ?? []), c]));
    return [...map.entries()].sort((a, b) => b[0] - a[0]);
  }, [codes]);

  // Print only the chosen pressing, then go back to normal
  useEffect(() => {
    if (printBatch === null) return;
    const after = () => setPrintBatch(null);
    window.addEventListener('afterprint', after, { once: true });
    const t = setTimeout(() => window.print(), 800);
    return () => {
      clearTimeout(t);
      window.removeEventListener('afterprint', after);
    };
  }, [printBatch]);

  if (album === undefined) return <p className="text-concreto">Carregando…</p>;
  if (album === null) return <p className="text-concreto">Álbum não encontrado.</p>;

  const n = Math.floor(Number(count));
  const validCount = Number.isFinite(n) && n >= 1 && n <= 5000;

  const generate = async () => {
    if (!validCount) return;
    setBusy(true);
    try {
      await createPressing(albumId, n);
      await reload();
    } finally {
      setBusy(false);
    }
  };

  const downloadCsv = (list: CopyCode[], batch: number) => {
    const blob = new Blob([csvFor(album, list, base)], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${album.title} - tiragem ${batch} - codigos.csv`.replace(/[\\/:*?"<>|]+/g, '');
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  };

  const printing = batches.find(([b]) => b === printBatch)?.[1] ?? [];

  return (
    <>
      <div className="space-y-8 pb-16 print:hidden">
        <header className="flex flex-wrap items-center gap-5">
          <Cover blobId={album.coverBlobId} title={album.title} className="w-24 rounded-lg" />
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl font-bold truncate">{album.title}</h1>
            <p className="text-concreto">{album.artistName}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" onClick={() => navigate(`/admin/album/${album.id}`)}>
              <Pencil className="w-4 h-4" /> Editar disco
            </Button>
            <Button variant="ghost" onClick={() => navigate(`/album/${album.id}?previa=1`)}>
              <Eye className="w-4 h-4" /> Ver como ouvinte
            </Button>
          </div>
        </header>

        <section className="rounded-2xl border border-white/10 p-5 space-y-4">
          <div>
            <h2 className="font-semibold">Nova tiragem</h2>
            <p className="text-sm text-concreto">Cada CD da tiragem recebe um código diferente, que libera o disco uma vez.</p>
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <div className="w-40">
              <Field label="Quantos CDs">
                <input className={inputClass} type="number" min={1} max={5000} value={count} onChange={(e) => setCount(e.target.value)} />
              </Field>
            </div>
            <Button onClick={generate} disabled={busy || !validCount}>
              {busy ? 'Gerando…' : 'Gerar códigos'}
            </Button>
          </div>
          {isLocalBase && (
            <p className="text-xs text-ipe/90">
              Os QR codes estão apontando para {base}, que só funciona neste computador. Para testar aqui está ótimo; antes de mandar para a gráfica,
              o endereço público do app precisa estar definido (VITE_PUBLIC_URL).
            </p>
          )}
        </section>

        {batches.map(([batch, list]) => {
          const used = list.filter((c) => c.redeemedAt).length;
          return (
            <section key={batch} className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-semibold">
                    {batch}ª tiragem · {list.length} CDs
                  </h2>
                  <p className="text-sm text-concreto">
                    {used} {used === 1 ? 'código usado' : 'códigos usados'}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="ghost" onClick={() => setPrintBatch(batch)}>
                    <Printer className="w-4 h-4" /> Imprimir
                  </Button>
                  <Button variant="ghost" onClick={() => downloadCsv(list, batch)}>
                    <FileDown className="w-4 h-4" /> Lista para a gráfica
                  </Button>
                  {used === 0 && (
                    <Button
                      variant="danger"
                      onClick={async () => {
                        if (!confirm(`Apagar a ${batch}ª tiragem e os ${list.length} códigos?`)) return;
                        await deletePressing(albumId, batch);
                        reload();
                      }}
                    >
                      <Trash2 className="w-4 h-4" /> Apagar tiragem
                    </Button>
                  )}
                </div>
              </div>
              <div className="overflow-x-auto rounded-xl border border-white/10">
                <table className="w-full text-sm">
                  <thead className="text-left text-xs uppercase tracking-wider text-concreto">
                    <tr className="border-b border-white/10">
                      <th className="px-3 py-2 font-medium">Cópia</th>
                      <th className="px-3 py-2 font-medium">Código</th>
                      <th className="px-3 py-2 font-medium">Situação</th>
                      <th className="px-3 py-2" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {list.map((c) => (
                      <tr key={c.code}>
                        <td className="px-3 py-2 tabular-nums text-concreto">
                          {c.copy}/{c.of}
                        </td>
                        <td className="px-3 py-2 font-mono tracking-wider">{formatCode(c.code)}</td>
                        <td className="px-3 py-2">
                          {c.redeemedAt ? (
                            <span className="text-athos-300">Usado em {new Date(c.redeemedAt).toLocaleDateString('pt-BR')}</span>
                          ) : (
                            <span className="text-concreto">Livre</span>
                          )}
                        </td>
                        <td className="px-3 py-2 text-right whitespace-nowrap">
                          {c.redeemedAt ? (
                            <button
                              className="inline-flex items-center gap-1 text-xs text-concreto hover:text-azulejo"
                              onClick={async () => {
                                await undoRedeem(c.code);
                                reload();
                              }}
                              title="Só para testes: libera o código de novo e tira o disco da estante deste aparelho"
                            >
                              <RotateCcw className="w-3.5 h-3.5" /> Liberar de novo
                            </button>
                          ) : (
                            <a {...linkProps(`/resgatar?codigo=${formatCode(c.code)}`)} className="text-xs text-athos-300 hover:underline">
                              Testar resgate
                            </a>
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

      {/* Print sheet: one card per CD, to cut out or send to the printer as reference */}
      {printBatch !== null && (
        <div className="hidden print:block print-sheet">
          <div className="grid grid-cols-3 gap-3">
            {printing.map((c) => (
              <div key={c.code} className="break-inside-avoid border border-black/30 rounded p-3 text-center text-black">
                <QrImage text={redeemLink(c.code, base)} className="mx-auto w-28 h-28" />
                <p className="mt-2 font-mono text-sm font-bold tracking-wider">{formatCode(c.code)}</p>
                <p className="text-[10px] leading-tight mt-1">
                  {album.title} · {album.artistName}
                </p>
                <p className="text-[10px] leading-tight">
                  Cópia {c.copy} de {c.of}
                </p>
                <p className="text-[9px] leading-tight mt-1 text-black/60">Escaneie no app TN1 para ter o disco no digital</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
