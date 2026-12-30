import React, { useEffect, useRef, useState } from 'react';
import { CalendarPlus, Disc3, MapPin, Menu, HandCoins, ReceiptText, ScanLine, Shield, Store, User, X } from 'lucide-react';
import { useAuth } from '../lib/auth';
import type { AppTab } from '../utils/routes';
import { iconButton } from './PageBar';
import { Tn1Logo } from './Tn1Logo';

const AREAS: { id: AppTab; label: string; about: string; Icon: typeof MapPin }[] = [
  { id: 'shop', label: 'Loja', about: 'Adquira os CDs da TN1', Icon: Store },
  { id: 'map', label: 'Mapa', about: 'Artistas, discos e eventos do DF', Icon: MapPin },
];

/** Moves the blue light of `.glow` (index.css) to where the mouse is */
const followMouse = (e: React.PointerEvent<HTMLElement>) => {
  const box = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--glow-x', `${e.clientX - box.left}px`);
  e.currentTarget.style.setProperty('--glow-y', `${e.clientY - box.top}px`);
};

interface TopNavProps {
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  /** The TN1 team gets the publishing items */
  isTeam: boolean;
  /** Artists with a disc out sell their CDs in person */
  canSell: boolean;
  /** The same artists send things to who has their discs */
  hasFans: boolean;
  /** Something an artist sent that this person has not seen: a dot on the profile */
  hasNews: boolean;
  onOpenNewEvent: () => void;
  onOpenModeration: () => void;
}

/** One bar for the whole app: the menu, the name, the scanner and the person's profile (their discs and account). */
export const TopNav: React.FC<TopNavProps> = ({
  activeTab,
  setActiveTab,
  isTeam,
  canSell,
  hasFans,
  hasNews,
  onOpenNewEvent,
  onOpenModeration,
}) => {
  const { isAdmin } = useAuth();
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      menuButton.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const small: { label: string; Icon: typeof MapPin; run: () => void }[] = [
    ...(canSell ? [{ label: 'Vender em mãos', Icon: HandCoins, run: () => setActiveTab('hand') }] : []),
    ...(hasFans ? [{ label: 'Para quem tem o disco', Icon: Disc3, run: () => setActiveTab('fans') }] : []),
    ...(isTeam
      ? [
          { label: 'Vendas', Icon: ReceiptText, run: () => setActiveTab('sales') },
          { label: 'Novo evento', Icon: CalendarPlus, run: onOpenNewEvent },
        ]
      : []),
    ...(isAdmin ? [{ label: 'Denúncias', Icon: Shield, run: onOpenModeration }] : []),
  ];
  // The map fills the whole screen, so the bar floats over it
  const overMap = activeTab === 'map';
  const pick = (run: () => void) => () => {
    setOpen(false);
    run();
  };

  return (
    <header className={`sticky top-0 z-40 ${overMap ? '' : 'bg-page/90 backdrop-blur'}`}>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-[72px] flex items-center justify-between">
        <div className="relative flex items-center gap-1">
          <button
            ref={menuButton}
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={open}
            onPointerMove={followMouse}
            className={`${iconButton} glow`}
          >
            {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
          <button
            onClick={() => setActiveTab('shop')}
            aria-label="TN1, ir para a loja"
            className="min-h-[44px] px-1.5 flex items-center text-ink"
          >
            {/* The light on the cases comes from here (logoLight.ts) */}
            <span data-logo-light className="block">
              <Tn1Logo className="h-3.5" />
            </span>
          </button>
          {/* The other screens have their name as a title */}
          {overMap && <span aria-hidden="true" className="ml-1.5 pl-3 border-l border-line font-bold text-ink">Mapa</span>}

          {open && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} aria-hidden="true" />
              <nav
                aria-label="Menu"
                className="absolute left-0 top-full z-50 w-[min(20rem,calc(100vw-2rem))] p-2 rounded-3xl bg-panel shadow-[0_12px_48px_rgba(0,0,0,0.6)]"
              >
                {AREAS.map(({ id, label, about, Icon }) => {
                  const here = activeTab === id;
                  return (
                    <button
                      key={id}
                      onClick={pick(() => setActiveTab(id))}
                      onPointerMove={followMouse}
                      aria-current={here ? 'page' : undefined}
                      className="glow w-full min-h-[72px] px-3 rounded-2xl flex items-center gap-4 text-left text-ink"
                    >
                      {/* Blue only on the page that is open; the mouse brings just the light behind */}
                      <span
                        className={`w-12 h-12 shrink-0 rounded-2xl flex items-center justify-center text-white ${
                          here ? 'bg-action' : 'bg-control'
                        }`}
                      >
                        <Icon className="w-6 h-6" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-lg leading-tight font-bold">{label}</span>
                        <span className="block mt-0.5 text-sm text-muted">{about}</span>
                      </span>
                    </button>
                  );
                })}
                {small.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-line">
                    {small.map(({ label, Icon, run }) => (
                      <button
                        key={label}
                        onClick={pick(run)}
                        onPointerMove={followMouse}
                        className="glow w-full min-h-[48px] px-6 rounded-2xl flex items-center gap-4 text-left text-[15px] text-ink"
                      >
                        <Icon className="w-5 h-5 mx-0.5" /> {label}
                      </button>
                    ))}
                  </div>
                )}
              </nav>
            </>
          )}
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => setActiveTab('cd')}
            aria-label="Escanear CD"
            aria-current={activeTab === 'cd' ? 'page' : undefined}
            className="w-11 h-11 rounded-2xl flex items-center justify-center bg-action hover:bg-action-hover text-white"
          >
            <ScanLine className="w-5 h-5" />
          </button>
          <button
            onClick={() => setActiveTab('profile')}
            onPointerMove={followMouse}
            aria-label={hasNews ? 'Meu perfil, com novidade' : 'Meu perfil'}
            aria-current={activeTab === 'profile' ? 'page' : undefined}
            className={`${iconButton} glow ${activeTab === 'profile' ? 'bg-control' : ''}`}
          >
            <span className="relative">
              <User className="w-6 h-6" />
              {hasNews && <span className="absolute -top-0.5 -right-1 w-2.5 h-2.5 rounded-full bg-athos-300" />}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
};
