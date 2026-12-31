import React, { useEffect, useState } from 'react';
import { shownName } from '../data/artists';
import { REGION_LOCATIONS } from '../config/region';
import { DELIVERY, PICKUP_POINTS, type DeliveryId } from '../config/sales';
import { useAuth } from '../lib/auth';
import { createOrder, findWaitingOrder } from '../lib/ordersStore';
import type { MusicProject } from '../types/music';
import { formatBrl } from '../utils/monetization';
import { cleanPhone, formError, type Order, type Stock } from '../utils/orders';
import { PageBar } from './PageBar';

interface CheckoutViewProps {
  project: MusicProject;
  /** undefined: the shop is not selling this disc now */
  stock?: Stock;
  onBack: () => void;
  onOrdered: (order: Order) => void;
}

const field = 'mt-2 w-full min-h-[52px] px-4 rounded-2xl bg-control text-ink placeholder-muted';
const link = 'text-ink underline underline-offset-4';

/** Buying a CD: who receives it and how. The Pix comes on the next screen, inside the order. */
export const CheckoutView: React.FC<CheckoutViewProps> = ({ project, stock, onBack, onOrdered }) => {
  const { enabled, loading, user, requireAccount } = useAuth();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [region, setRegion] = useState('');
  const [delivery, setDelivery] = useState<DeliveryId>('uber');
  const [address, setAddress] = useState('');
  const [point, setPoint] = useState(PICKUP_POINTS.length === 1 ? PICKUP_POINTS[0] : '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const signedOut = enabled && !user;

  useEffect(() => {
    if (user?.displayName) setName((n) => n || user.displayName!);
  }, [user]);

  // Someone who already has an order of this disc waiting goes back to its Pix
  useEffect(() => {
    if (loading || signedOut) return;
    let current = true;
    findWaitingOrder(project.id)
      .then((order) => current && order && onOrdered(order))
      .catch((err) => console.error('Falha ao procurar um pedido aberto:', err));
    return () => {
      current = false;
    };
  }, [project.id, loading, signedOut]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const form = { buyerName: name.trim(), phone, delivery, region, place: delivery === 'retirada' ? point : address.trim() };
    const problem = formError(form);
    if (problem) {
      // Straight to what is missing
      const missing = [form.buyerName.length < 2, !cleanPhone(phone), !region, true].indexOf(true);
      (e.currentTarget as HTMLFormElement).querySelectorAll<HTMLElement>('input, select')[missing]?.focus();
      return setError(problem);
    }
    setError(null);
    setBusy(true);
    try {
      onOrdered(await createOrder(project.id, { ...form, phone: cleanPhone(phone)! }));
    } catch (err) {
      console.error('Falha ao fazer o pedido:', err);
      const reason = err instanceof Error ? err.message : '';
      setError(
        reason === 'sold-out'
          ? 'As cópias deste disco acabaram.'
          : reason === 'too-many'
            ? 'Você já fez muitos pedidos deste disco. Fale com a gente.'
            : 'Não deu para fazer o pedido. Veja a internet e tente de novo.'
      );
      setBusy(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto">
      <PageBar onBack={onBack} />
      <h1 className="text-3xl font-bold text-ink">Comprar o CD</h1>
      <div className="mt-6 flex items-center gap-4">
        <img src={project.coverArt} alt="" className="w-20 h-20 rounded-2xl object-cover bg-control" />
        <div className="min-w-0 flex-1">
          <p className="text-lg font-bold text-ink truncate">{project.title}</p>
          <p className="text-muted truncate">{shownName(project.artistName)}</p>
        </div>
        {stock && <p className="text-xl font-bold text-ink">{formatBrl(stock.priceBrl)}</p>}
      </div>

      {!stock ? (
        <p role="status" className="mt-8 p-4 rounded-2xl bg-panel text-ink">
          Este disco não está à venda agora.
        </p>
      ) : stock.available < 1 ? (
        <p role="status" className="mt-8 p-4 rounded-2xl bg-panel text-ink">
          As cópias deste disco acabaram.
        </p>
      ) : signedOut ? (
        <div className="mt-8">
          <p className="text-ink">Entre para comprar. O pedido fica guardado na sua conta.</p>
          <button
            onClick={() => requireAccount('buy', () => {})}
            disabled={loading}
            className="mt-4 w-full min-h-[56px] rounded-2xl bg-action hover:bg-action-hover text-white font-bold disabled:opacity-40"
          >
            Entrar
          </button>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="mt-8 space-y-6">
          <label className="block font-bold text-ink">
            Seu nome
            <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={80} className={`${field} font-normal`} />
          </label>
          <label className="block font-bold text-ink">
            WhatsApp, com DDD
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              type="tel"
              autoComplete="tel-national"
              placeholder="61 99999-9999"
              maxLength={20}
              className={`${field} font-normal`}
            />
          </label>
          <fieldset>
            <legend className="font-bold text-ink">Como receber</legend>
            <div className="mt-2 space-y-2">
              {DELIVERY.filter((d) => d.id !== 'retirada' || PICKUP_POINTS.length > 0).map((d) => (
                <label key={d.id} className="p-4 rounded-2xl bg-panel flex items-center gap-4 cursor-pointer has-[:checked]:bg-control">
                  <input type="radio" name="delivery" checked={delivery === d.id} onChange={() => setDelivery(d.id)} className="w-5 h-5 shrink-0 accent-[var(--color-athos-300)]" />
                  <span>
                    <span className="block font-bold text-ink">{d.label}</span>
                    <span className="block text-sm text-muted">{d.about}</span>
                  </span>
                </label>
              ))}
            </div>
            <p className="mt-2 text-sm text-muted">Por enquanto, só no DF e Entorno.</p>
          </fieldset>
          <label className="block font-bold text-ink">
            Sua cidade
            <select value={region} onChange={(e) => setRegion(e.target.value)} className={`${field} font-normal`}>
              <option value="" disabled>
                Escolha
              </option>
              {REGION_LOCATIONS.map((c) => (
                <option key={`${c.n}, ${c.uf}`}>
                  {c.n}, {c.uf}
                </option>
              ))}
            </select>
          </label>
          {delivery === 'retirada' ? (
            <label className="block font-bold text-ink">
              Ponto de retirada
              <select value={point} onChange={(e) => setPoint(e.target.value)} className={`${field} font-normal`}>
                <option value="" disabled>
                  Escolha
                </option>
                {PICKUP_POINTS.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </label>
          ) : (
            <label className="block font-bold text-ink">
              Endereço de entrega
              <input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                maxLength={120}
                autoComplete="street-address"
                placeholder="Rua ou quadra, número e bairro"
                className={`${field} font-normal`}
              />
            </label>
          )}
          {error && (
            <p role="alert" className="text-amber-300">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[56px] rounded-2xl bg-action hover:bg-action-hover text-white font-bold disabled:opacity-40"
          >
            {busy ? 'Fazendo o pedido…' : 'Ir para o Pix'}
          </button>
          <p className="text-sm text-muted">
            Ao continuar, você aceita os{' '}
            <a href="/termos" target="_blank" className={link}>
              termos de compra
            </a>{' '}
            e o{' '}
            <a href="/privacidade" target="_blank" className={link}>
              aviso de privacidade
            </a>
            .
          </p>
        </form>
      )}
    </div>
  );
};
