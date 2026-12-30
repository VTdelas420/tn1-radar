import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy } from 'lucide-react';
import { isTestShop, seller } from '../lib/sales';
import type { Order } from '../utils/orders';
import { buildPixPayload } from '../utils/pix';

/** The Pix of one order: the code to copy and its QR, for exactly this amount and with the order's number inside. */
export const PixToPay: React.FC<{ order: Order }> = ({ order }) => {
  const [qr, setQr] = useState<string>();
  const [copied, setCopied] = useState(false);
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
      setTimeout(() => setCopied(false), 2500);
    } catch {
      /* the code is on the screen, to select by hand */
    }
  };

  return (
    <section aria-label="Pix">
      {isTestShop && <p className="mb-4 p-4 rounded-2xl bg-amber-950 text-amber-300">Teste: este Pix não existe. Não pague.</p>}
      <div className="p-4 rounded-3xl bg-white w-fit mx-auto">
        {qr ? <img src={qr} alt="QR code do Pix" className="w-56 h-56" /> : <div className="w-56 h-56" />}
      </div>
      <button
        onClick={copy}
        className="mt-5 w-full min-h-[56px] rounded-2xl bg-ipe hover:brightness-105 text-black font-bold flex items-center justify-center gap-2.5"
      >
        {copied ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
        <span aria-live="polite">{copied ? 'Código copiado' : 'Copiar código do Pix'}</span>
      </button>
      <p className="mt-3 text-sm text-muted break-all select-all">{payload}</p>
      <p className="mt-3 text-sm text-muted">
        Recebe: <span className="text-ink">{seller.pixName}</span>. Confira o nome antes de pagar.
      </p>
    </section>
  );
};
