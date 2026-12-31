import React, { useEffect, useState } from 'react';
import { shownName } from '../data/artists';
import { REGION_LOCATIONS } from '../config/region';
import { DELIVERY, PICKUP_POINTS, type DeliveryId } from '../config/sales';
import { useAuth } from '../lib/auth';
import { createOrder, findWaitingOrder } from '../lib/ordersStore';
import type { MusicProject } from '../types/music';
import { formatBrl } from '../utils/monetization';
import { cleanPhone, formError, type Order, type OrderForm, type Stock } from '../utils/orders';
import { PageBar } from './PageBar';

interface CheckoutViewProps {
  project: MusicProject;
  /** undefined: the shop is not selling this disc now */
  stock?: Stock;
  onBack: () => void;
  onOrdered: (order: Order) => void;
}

const field = 'mt-2 w-full min-h-[52px] px-5 rounded-3xl bg-control text-ink placeholder-muted font-normal aria-invalid:outline-2 aria-invalid:outline-amber-300';
const link = 'text-ink underline underline-offset-4';
const FIELDS = ['name', 'phone', 'region', 'place'] as const;

/** What is missing, right under where it goes */
const Missing: React.FC<{ children: string }> = ({ children }) => (
  <span id="missing" role="alert" className="mt-2 px-1 block font-normal text-amber-300">
    {children}
  </span>
);

/** Buying a CD: how it is received and by whom. The account is only asked on the way to the Pix, which is on the next screen, inside the order. */
export const CheckoutView: React.FC<CheckoutViewProps> = ({ project, stock, onBack, onOrdered }) => {
  const { enabled, loading, user, requireAccount } = useAuth();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [region, setRegion] = useState('');
  const [delivery, setDelivery] = useState<DeliveryId>(PICKUP_POINTS.length ? 'retirada' : 'uber');
  const [address, setAddress] = useState('');
  const [point, setPoint] = useState(PICKUP_POINTS.length === 1 ? PICKUP_POINTS[0] : '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** The field that is missing, and what it says */
  const [missing, setMissing] = useState<{ field: string; text: string } | null>(null);
  const signedOut = enabled && !user;

  useEffect(() => {
    if (user?.displayName) setName((n) => n || user.displayName!);
  }, [user]);

  // Someone who already has an order of this disc waiting goes back to its Pix
  useEffect(() => {
    if (loading || signedOut || busy) return;
    let current = true;
    findWaitingOrder(project.id)
      .then((order) => current && order && onOrdered(order))
      .catch((err) => console.error('Falha ao procurar um pedido aberto:', err));
    return () => {
      current = false;
    };
  }, [project.id, loading, signedOut]);

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = { buyerName: name.trim(), phone, delivery, region, place: delivery === 'retirada' ? point : address.trim() };
    const problem = formError(form);
    if (problem) {
      // Straight to what is missing
      const at = FIELDS[[form.buyerName.length < 2, !cleanPhone(phone), !region, true].indexOf(true)];
      setMissing({ field: at, text: problem });
      const input = e.currentTarget.elements.namedItem(at);
      (input instanceof RadioNodeList ? (input[0] as HTMLElement) : (input as HTMLElement | null))?.focus();
      return;
    }
    setMissing(null);
    requireAccount('buy', () => void order({ ...form, phone: cleanPhone(phone)! }));
  };

  const order = async (form: OrderForm) => {
    setError(null);
    setBusy(true);
    try {
      onOrdered(await createOrder(project.id, form));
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

  const wrong = (at: (typeof FIELDS)[number]) =>
    missing?.field === at ? { 'aria-invalid': true as const, 'aria-describedby': 'missing' } : {};
  const say = (at: (typeof FIELDS)[number]) => missing?.field === at && <Missing>{missing.text}</Missing>;

  return (
    <div className="rise max-w-lg mx-auto">
      <PageBar onBack={onBack} />
      <div className="flex items-center gap-5">
        <img src={project.coverArt} alt="" className="w-24 h-24 rounded-3xl object-cover bg-control" />
        <div className="min-w-0 flex-1">
          <h1 className="text-3xl leading-tight font-bold text-ink break-words">{project.title}</h1>
          <p className="mt-1 text-lg text-muted truncate">{shownName(project.artistName)}</p>
        </div>
      </div>

      {!stock || stock.available < 1 ? (
        <p role="status" className="mt-10 p-5 glass-panel text-ink">
          {stock ? 'As cópias deste disco acabaram.' : 'Este disco não está à venda agora.'}
        </p>
      ) : (
        <form onSubmit={submit} noValidate className="mt-12">
          <fieldset>
            <legend className="text-xl font-bold text-ink">Como receber</legend>
            <div className="mt-3 p-1.5 glass-panel">
              {DELIVERY.filter((d) => d.id !== 'retirada' || PICKUP_POINTS.length > 0).map((d) => (
                <label key={d.id} className="px-4 py-3.5 rounded-[22px] flex items-center gap-4 cursor-pointer transition-colors duration-500 has-[:checked]:bg-control">
                  <input type="radio" name="delivery" checked={delivery === d.id} onChange={() => setDelivery(d.id)} className="w-5 h-5 shrink-0 accent-[var(--color-athos-300)]" />
                  <span>
                    <span className="block font-bold text-ink">{d.label}</span>
                    <span className="block text-sm text-muted">{d.about}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <label className="mt-5 block font-bold text-ink">
            {delivery === 'retirada' ? 'Ponto de retirada' : 'Endereço de entrega'}
            {delivery === 'retirada' ? (
              <select name="place" value={point} onChange={(e) => setPoint(e.target.value)} {...wrong('place')} className={field}>
                <option value="" disabled>
                  Escolha
                </option>
                {PICKUP_POINTS.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            ) : (
              <input
                name="place"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                maxLength={120}
                autoComplete="street-address"
                placeholder="Rua ou quadra, número e bairro"
                {...wrong('place')}
                className={field}
              />
            )}
            {say('place')}
          </label>

          <h2 className="mt-12 text-xl font-bold text-ink">Quem recebe</h2>
          <div className="mt-4 space-y-5">
            <label className="block font-bold text-ink">
              Seu nome
              <input name="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={80} {...wrong('name')} className={field} />
              {say('name')}
            </label>
            <label className="block font-bold text-ink">
              WhatsApp, com DDD
              <input
                name="phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                type="tel"
                autoComplete="tel-national"
                placeholder="61 99999-9999"
                maxLength={20}
                {...wrong('phone')}
                className={field}
              />
              {say('phone')}
            </label>
            <label className="block font-bold text-ink">
              Sua cidade
              <select name="region" value={region} onChange={(e) => setRegion(e.target.value)} {...wrong('region')} className={field}>
                <option value="" disabled>
                  Escolha
                </option>
                {REGION_LOCATIONS.map((c) => (
                  <option key={`${c.n}, ${c.uf}`}>
                    {c.n}, {c.uf}
                  </option>
                ))}
              </select>
              {say('region')}
            </label>
          </div>

          {error && (
            <p role="alert" className="mt-8 text-amber-300">
              {error}
            </p>
          )}
          <button type="submit" disabled={busy || loading} className="glass-action mt-12 w-full min-h-[56px] font-bold disabled:opacity-40">
            {busy ? 'Fazendo o pedido…' : `Ir para o Pix · ${formatBrl(stock.priceBrl)}`}
          </button>
          <p className="mt-5 text-sm text-muted">
            {signedOut && 'Antes do Pix, você entra com a sua conta: o pedido fica guardado nela. '}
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
