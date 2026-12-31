import React from 'react';
import { ArrowLeft, ScanLine, Search, User } from 'lucide-react';
import type { AppTab } from '../utils/routes';
import { iconButton } from './PageBar';
import { Tn1Logo } from './Tn1Logo';

/** Moves the blue light of `.glow` (index.css) to where the mouse is */
const followMouse = (e: React.PointerEvent<HTMLElement>) => {
  const box = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--glow-x', `${e.clientX - box.left}px`);
  e.currentTarget.style.setProperty('--glow-y', `${e.clientY - box.top}px`);
};

interface TopNavProps {
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  /** The team has its profile in the dock, with all it runs */
  isTeam: boolean;
  /** With the discs, in the corner; the map has its own search */
  onSearch?: () => void;
  /** A disc opened from somewhere else: the way back takes that corner */
  onBack?: () => void;
}

/** The top of the app: the logo, the scanner and the person's account. The areas are in the dock (AreaDock). */
export const TopNav: React.FC<TopNavProps> = ({ activeTab, setActiveTab, isTeam, onSearch, onBack }) => {
  /** With the discs, the logo is over the CD, which it lights */
  const isOverCd = onSearch !== undefined || onBack !== undefined;
  return (
  // The map fills the whole screen, so the bar floats over it
  <header className={`sticky top-0 z-40 ${activeTab === 'map' && !onBack ? '' : 'top-bar bg-page/90 backdrop-blur'}`}>
    <div className="max-w-6xl mx-auto px-6 h-[72px] flex items-center justify-between">
      {isOverCd && (
        <button
          onClick={onBack ?? onSearch}
          aria-label={onBack ? 'Voltar' : 'Pesquisar artista ou disco'}
          className={`quiet ${iconButton} -ml-2.5`}
        >
          {onBack ? <ArrowLeft className="w-6 h-6" /> : <Search className="w-5 h-5" />}
        </button>
      )}
      {/* Another place, another logo: the light on the cases slides from one to the other */}
      <button
        key={isOverCd ? 'middle' : 'corner'}
        onClick={() => setActiveTab('map')}
        aria-label="TN1, ir para o mapa"
        className={`min-h-[44px] flex items-center text-ink ${isOverCd ? 'absolute left-1/2 -translate-x-1/2 px-3' : 'pr-3'}`}
      >
        {/* The light on the cases comes from here (logoLight.ts) */}
        <span data-logo-light className="block">
          <Tn1Logo className="tn1-glow h-4 text-white" />
        </span>
      </button>

      {/* The person icon has air around it: pulled out so it ends where the page does */}
      <div className={`quiet flex items-center gap-2 ${isTeam ? '' : '-mr-2.5'}`}>
        <button
          onClick={() => setActiveTab('cd')}
          aria-label="Escanear CD"
          aria-current={activeTab === 'cd' ? 'page' : undefined}
          className="glass-button w-11 h-11 flex items-center justify-center text-ink"
        >
          <ScanLine className="w-5 h-5" />
        </button>
        {!isTeam && (
          <button
            onClick={() => setActiveTab('account')}
            onPointerMove={followMouse}
            aria-label="Meu perfil"
            aria-current={activeTab === 'account' ? 'page' : undefined}
            className={`${iconButton} glow ${activeTab === 'account' ? 'bg-control' : ''}`}
          >
            <User className="w-6 h-6" />
          </button>
        )}
      </div>
    </div>
  </header>
  );
};
