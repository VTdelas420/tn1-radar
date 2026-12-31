import React from 'react';
import { LayoutGrid, Library, MapPin, Store } from 'lucide-react';
import { GlassBar, type GlassItem } from './GlassBar';
import type { AppTab } from '../utils/routes';

const icon = (Icon: typeof MapPin) => <Icon className="w-[22px] h-[22px]" />;
const areas = (hasNews: boolean, isTeam: boolean): GlassItem<AppTab>[] => [
  { id: 'shop', label: 'Loja', drawn: icon(Store) },
  { id: 'map', label: 'Mapa', drawn: icon(MapPin) },
  {
    id: 'profile',
    label: hasNews ? 'Meus discos, com novidade' : 'Meus discos',
    drawn: (
      <span className="relative">
        {icon(Library)}
        {hasNews && <span className="absolute -top-1 -right-1.5 w-2.5 h-2.5 rounded-full bg-athos-300" />}
      </span>
    ),
  },
  ...(isTeam ? [{ id: 'account' as const, label: 'Gestão', drawn: icon(LayoutGrid) }] : []),
];
const SIZE = { area: 64, side: 9, bar: 58, lens: 46, magnify: 1.1 };

interface AreaDockProps {
  /** The area on screen; the scanner is not in the dock, and lights nothing */
  current: AppTab;
  onPick: (tab: AppTab) => void;
  /** Something an artist sent that this person has not seen: a dot on their discs */
  hasNews: boolean;
  /** Only the team has the profile here, with all it runs; for everyone else it is at the top (TopNav) */
  isTeam: boolean;
}

/** What opens from the profile keeps it lit */
const IN_PROFILE: AppTab[] = ['sales', 'hand', 'fans', 'privacy', 'terms'];

/** The app's areas, floating over the foot of every page. */
export const AreaDock: React.FC<AreaDockProps> = ({ current, onPick, hasNews, isTeam }) => (
  <GlassBar items={areas(hasNews, isTeam)} current={IN_PROFILE.includes(current) ? 'account' : current} onPick={onPick} className="dock" label="Seções" size={SIZE} pages />
);
