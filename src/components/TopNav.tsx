import React, { useEffect, useRef, useState } from 'react';
import { CalendarPlus, Disc3, LogIn, LogOut, MapPin, Menu, Pencil, Plus, ScanLine, Shield, Store, User, X } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { iconButton } from './PageBar';

export type AppTab = 'shop' | 'cd' | 'map' | 'profile';

const AREAS: { id: AppTab; label: string; Icon: typeof MapPin }[] = [
  { id: 'shop', label: 'Loja', Icon: Store },
  { id: 'profile', label: 'Meus discos', Icon: Disc3 },
  { id: 'map', label: 'Mapa', Icon: MapPin },
];

interface TopNavProps {
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  /** The TN1 team gets the publishing items */
  isTeam: boolean;
  onOpenNewProject: () => void;
  onOpenNewEvent: () => void;
  onOpenModeration: () => void;
  /** The signed-in artist's own page */
  onOpenMyPage?: () => void;
}

/** One bar for the whole app: the menu, the name, and the two things people do most (scan, see their discs). */
export const TopNav: React.FC<TopNavProps> = ({
  activeTab,
  setActiveTab,
  isTeam,
  onOpenNewProject,
  onOpenNewEvent,
  onOpenModeration,
  onOpenMyPage,
}) => {
  const { enabled, user, profile, isAdmin, openAuth, openProfileSetup, signOut } = useAuth();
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
    ...(isTeam
      ? [
          { label: 'Novo disco', Icon: Plus, run: onOpenNewProject },
          { label: 'Novo evento', Icon: CalendarPlus, run: onOpenNewEvent },
        ]
      : []),
    ...(isAdmin ? [{ label: 'Denúncias', Icon: Shield, run: onOpenModeration }] : []),
    ...(enabled && !user ? [{ label: 'Entrar', Icon: LogIn, run: () => openAuth('generic') }] : []),
    ...(onOpenMyPage ? [{ label: 'Minha página', Icon: User, run: onOpenMyPage }] : []),
    ...(enabled && user
      ? [
          { label: profile ? 'Editar perfil' : 'Criar perfil', Icon: Pencil, run: () => openProfileSetup(false) },
          { label: 'Sair', Icon: LogOut, run: () => void signOut() },
        ]
      : []),
  ];
  const pick = (run: () => void) => () => {
    setOpen(false);
    run();
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-[72px] flex items-center justify-between">
        <div className="relative flex items-center gap-1">
          <button
            ref={menuButton}
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={open}
            className={iconButton}
          >
            {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
          <button
            onClick={() => setActiveTab('shop')}
            aria-label="TN1, ir para a loja"
            className="min-h-[44px] px-1.5 flex items-center gap-2 text-xl font-bold text-neutral-900"
          >
            TN1
            <svg viewBox="0 0 10 9" className="w-3 h-3 text-athos-600" aria-hidden="true">
              <path d="M0 0h10L5 9z" fill="currentColor" />
            </svg>
          </button>

          {open && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} aria-hidden="true" />
              <nav
                aria-label="Menu"
                className="absolute left-0 top-full z-50 w-64 py-2 rounded-3xl bg-white shadow-[0_12px_48px_rgba(0,0,0,0.16)]"
              >
                {AREAS.map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    onClick={pick(() => setActiveTab(id))}
                    aria-current={activeTab === id ? 'page' : undefined}
                    className={`w-full min-h-[60px] px-6 flex items-center gap-4 text-left text-lg text-neutral-900 hover:bg-neutral-50 ${
                      activeTab === id ? 'font-bold' : ''
                    }`}
                  >
                    <Icon className="w-6 h-6" /> {label}
                  </button>
                ))}
                {small.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-neutral-100">
                    {small.map(({ label, Icon, run }) => (
                      <button
                        key={label}
                        onClick={pick(run)}
                        className="w-full min-h-[48px] px-6 flex items-center gap-4 text-left text-[15px] text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900"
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
            className="w-11 h-11 rounded-2xl bg-neutral-900 hover:bg-neutral-700 text-white flex items-center justify-center"
          >
            <ScanLine className="w-5 h-5" />
          </button>
          <button
            onClick={() => setActiveTab('profile')}
            aria-label="Meus discos"
            aria-current={activeTab === 'profile' ? 'page' : undefined}
            className={iconButton}
          >
            <User className="w-6 h-6" />
          </button>
        </div>
      </div>
    </header>
  );
};
