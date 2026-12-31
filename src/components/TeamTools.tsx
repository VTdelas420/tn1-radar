import React from 'react';
import { CalendarPlus, MicVocal, ReceiptText, Shield } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { GlassGroup } from './GlassGroup';

export interface TeamToolsProps {
  isTeam: boolean;
  /** Artists with a disc out have their own area: page, notes, music on the map and sale in person */
  onOpenArtistArea?: () => void;
  onOpenSales: () => void;
  onOpenNewEvent: () => void;
  onOpenModeration: () => void;
}

/** In the profile: the way to the artist's area, and the tools of the team. Visitors see nothing. */
export const TeamTools: React.FC<TeamToolsProps> = ({ isTeam, onOpenArtistArea, onOpenSales, onOpenNewEvent, onOpenModeration }) => {
  const { isAdmin } = useAuth();
  const tools: { label: string; Icon: typeof Shield; run: () => void }[] = [
    ...(onOpenArtistArea ? [{ label: 'Área do artista', Icon: MicVocal, run: onOpenArtistArea }] : []),
    ...(isTeam
      ? [
          { label: 'Vendas', Icon: ReceiptText, run: onOpenSales },
          { label: 'Novo evento', Icon: CalendarPlus, run: onOpenNewEvent },
        ]
      : []),
    ...(isAdmin ? [{ label: 'Denúncias', Icon: Shield, run: onOpenModeration }] : []),
  ];
  if (tools.length === 0) return null;
  return (
    <section aria-label={isTeam ? 'Ferramentas da equipe' : 'Atalhos'}>
      {isTeam && (
        <>
          <h2 className="text-lg font-bold text-ink">Equipe</h2>
          <p className="text-[15px] text-muted">Só a equipe vê esta parte.</p>
        </>
      )}
      <GlassGroup className="mt-3">
        <ul className="grid grid-cols-2">
          {tools.map(({ label, Icon, run }) => (
            <li key={label}>
              <button
                data-glass
                onClick={run}
                className="w-full min-h-[60px] px-4 flex items-center gap-2.5 text-left text-[15px] font-bold text-ink"
              >
                <Icon className="w-5 h-5 shrink-0" aria-hidden="true" /> {label}
              </button>
            </li>
          ))}
        </ul>
      </GlassGroup>
    </section>
  );
};
