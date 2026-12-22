import React, { useEffect, useMemo, useState } from 'react';
import { useEscape } from '../lib/useEscape';
import QRCode from 'qrcode';
import { doc, getDoc } from 'firebase/firestore';
import { X, Heart, Copy, CheckCircle2 } from 'lucide-react';
import type { MusicProject } from '../types/music';
import { db, isFirebaseEnabled } from '../lib/firebase';
import type { AccountProfile } from '../lib/auth';
import { buildPixPayload } from '../utils/pix';
import { formatBrl } from '../utils/monetization';

const PRESETS = [5, 10, 20, 50];

/**
 * Direct support: a Pix QR code to the artist's own key. TN1 never
 * touches the money and cannot see whether the payment happened.
 */
export const SupportPixModal: React.FC<{ project: MusicProject; onClose: () => void }> = ({ project, onClose }) => {
  useEscape(true, onClose);
  const ownerUid = (project as MusicProject & { ownerUid?: string }).ownerUid;
  const suggested = project.pricingModel === 'free' ? 10 : project.minPriceBrl || project.priceBrl || 10;
  const [artist, setArtist] = useState<AccountProfile | null | undefined>(undefined);
  const [amount, setAmount] = useState<number>(suggested);
  const [custom, setCustom] = useState('');
  const [qr, setQr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isFirebaseEnabled || !ownerUid) {
      setArtist(null);
      return;
    }
    getDoc(doc(db!, 'users', ownerUid))
      .then((snap) => setArtist(snap.exists() ? (snap.data() as AccountProfile) : null))
      .catch(() => setArtist(null));
  }, [ownerUid]);

  const payload = useMemo(() => {
    if (!artist?.pixKey || !(amount > 0)) return null;
    try {
      return buildPixPayload({
        key: artist.pixKey,
        name: artist.name,
        city: artist.city || project.city,
        amount,
        description: 'Apoio TN1 Radar',
        txid: 'TN1RADAR',
      });
    } catch {
      return null;
    }
  }, [artist, amount, project.city]);

  useEffect(() => {
    if (!payload) {
      setQr(null);
      return;
    }
    QRCode.toDataURL(payload, { margin: 1, width: 240, errorCorrectionLevel: 'M' })
      .then(setQr)
      .catch(() => setQr(null));
  }, [payload]);

  const copy = async () => {
    if (!payload) return;
    try {
      await navigator.clipboard.writeText(payload);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      /* clipboard blocked: the code is still visible to copy by hand */
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center p-3 sm:p-4 overflow-y-auto bg-black/30 ">
      <div role="dialog" aria-modal="true" aria-label="Apoiar com Pix" className="w-full max-w-md bg-white border border-neutral-200 rounded-3xl shadow-xl my-auto">
        <div className="p-5 border-b border-neutral-200 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-neutral-900 flex items-center gap-2">
              <Heart className="w-5 h-5 text-red-700" /> Apoiar {project.artistName}
            </h2>
            <p className="text-xs text-neutral-500 mt-1">
              O apoio vai direto para o Pix do artista, sem taxa e sem passar pela TN1.
            </p>
          </div>
          <button onClick={onClose} aria-label="Fechar" className="p-2 -m-2 text-neutral-500 hover:text-neutral-900">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {artist === undefined && <p className="text-sm text-neutral-500">Carregando…</p>}

          {artist !== undefined && !artist?.pixKey && (
            <p className="text-sm text-neutral-700">
              Este artista ainda não cadastrou uma chave Pix para receber apoio. Volte mais tarde.
            </p>
          )}

          {artist?.pixKey && (
            <>
              <div>
                <p className="text-xs font-medium text-neutral-700 mb-2">Quanto você quer apoiar?</p>
                <div className="grid grid-cols-4 gap-2">
                  {PRESETS.map((v) => (
                    <button
                      key={v}
                      onClick={() => {
                        setAmount(v);
                        setCustom('');
                      }}
                      aria-pressed={amount === v && !custom}
                      className={`min-h-[44px] rounded-2xl border text-sm font-bold tabular-nums ${
                        amount === v && !custom
                          ? 'bg-ipe/30 border-ipe text-neutral-900'
                          : 'bg-neutral-100 border-neutral-200 text-neutral-700 hover:text-neutral-900'
                      }`}
                    >
                      R$ {v}
                    </button>
                  ))}
                </div>
                <input
                  inputMode="decimal"
                  value={custom}
                  onChange={(e) => {
                    setCustom(e.target.value);
                    const v = Number(e.target.value.replace(',', '.'));
                    if (v > 0) setAmount(Math.round(v * 100) / 100);
                  }}
                  placeholder="Outro valor (R$)"
                  aria-label="Outro valor em reais"
                  className="mt-2 w-full min-h-[44px] px-3.5 py-2 bg-neutral-100 border border-neutral-200 rounded-2xl text-neutral-900 text-sm placeholder-neutral-400 focus:outline-none focus:border-neutral-900"
                />
              </div>

              <div className="flex flex-col items-center gap-3 p-4 rounded-2xl bg-white">
                {qr ? (
                  <img src={qr} alt={`QR Code Pix de ${formatBrl(amount)} para ${artist.name}`} className="w-56 h-56" />
                ) : (
                  <div className="w-56 h-56 flex items-center justify-center text-xs text-neutral-500">Gerando QR Code…</div>
                )}
                <p className="text-sm font-bold text-neutral-900">
                  {formatBrl(amount)} para {artist.name}
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-xs text-neutral-500">Ou use o Pix copia e cola no app do seu banco:</p>
                <div className="flex gap-2">
                  <input
                    readOnly
                    value={payload ?? ''}
                    aria-label="Código Pix copia e cola"
                    onFocus={(e) => e.target.select()}
                    className="flex-1 min-w-0 min-h-[44px] px-3 bg-neutral-100 border border-neutral-200 rounded-2xl text-neutral-700 text-xs"
                  />
                  <button
                    onClick={copy}
                    className="min-h-[44px] px-4 rounded-2xl bg-ipe hover:brightness-110 text-black text-sm font-bold flex items-center gap-1.5 shrink-0"
                  >
                    {copied ? <CheckCircle2 className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    {copied ? 'Copiado' : 'Copiar'}
                  </button>
                </div>
              </div>

              <p className="text-xs text-neutral-500 leading-relaxed">
                Confira no seu banco se o nome do recebedor é o do artista antes de confirmar. A TN1 não
                recebe, não guarda e não confirma pagamentos.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
