import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy } from 'lucide-react';
import { isTestShop, seller } from '../lib/sales';
import type { Order } from '../utils/orders';
import { buildPixPayload } from '../utils/pix';

interface PixToPayProps {
  order: Order;
  /** Who pays is the one holding this device: on a phone, the QR code waits to be asked for */
  own?: boolean;
  onCopied?: () => void;
}

/** The Pix of one order: the code to copy and its QR, for exactly this amount and with the order's number inside. */
export const PixToPay: React.FC<PixToPayProps> = ({ order, own, onCopied }) => {
  const [showsQr, setShowsQr] = useState(() => !own || !matchMedia('(pointer: coarse)').matches);
  /** Copying did not work here: the code itself, to select by hand */
  const [byHand, setByHand] = useState(false);
  const [qr, setQr] = useState<string>();
  const [copied, setCopied] = useState(false);
  /** It did its part, and the light goes to the next step */
  const [done, setDone] = useState(false);
  const payload = useMemo(
    () =>
      buildPixPayload({
        key: seller.pixKey,
        name: seller.pixName,
        city: seller.pixCity,
        amount: order.priceBrl,
        txid: `TN1${order.number}`,
      }),
    [order.number, order.priceBrl]
  );
  useEffect(() => {
    QRCode.toDataURL(payload, { margin: 2, width: 480, errorCorrectionLevel: 'M' }).then(setQr);
  }, [payload]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(payload);
      setCopied(true);
      if (own) setDone(true);
      onCopied?.();
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setByHand(true);
    }
  };

  return (
    <section aria-label="Pix">
      {isTestShop && <p className="mb-4 p-4 rounded-2xl bg-amber-950 text-amber-300">Teste: este Pix não existe. Não pague.</p>}
      {showsQr && (
        <div className="mb-8 p-4 rounded-3xl bg-white w-fit mx-auto">
          {qr ? <img src={qr} alt="QR code do Pix" className="w-56 h-56" /> : <div className="w-56 h-56" />}
        </div>
      )}
      <button
        onClick={copy}
        className={`${done ? 'glass-button text-ink' : 'rounded-full bg-ipe hover:brightness-105 text-black'} w-full min-h-[56px] font-bold flex items-center justify-center gap-2.5`}
      >
        {copied ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
        <span aria-live="polite">{copied ? 'Código copiado' : 'Copiar código do Pix'}</span>
      </button>
      {byHand && <p className="mt-4 text-sm text-ink break-all select-all">{payload}</p>}
      {!showsQr && (
        <button onClick={() => setShowsQr(true)} className="mt-2 w-full min-h-[48px] text-muted hover:text-ink">
          Mostrar o QR code
        </button>
      )}
      <p className="mt-4 text-center text-muted">
        Recebe: <span className="text-ink">{seller.pixName}</span>. Confira o nome antes de pagar.
      </p>
    </section>
  );
};
