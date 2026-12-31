import React from 'react';
import type { OwnedCd } from '../lib/cdStore';
import { playDisc } from '../lib/player';
import { withSongs } from '../lib/songs';
import type { MusicProject } from '../types/music';
import { playableTracks } from '../utils/discExtras';
import { copyText } from '../utils/cdCodes';
import { DiscName } from './DiscName';

/** The disc that a code has just opened: first its plastic comes off, then it says whose it is. After that it is a disc like the others */
export interface FreshDisc {
  id: string;
  step: 'wrapped' | 'mine' | 'open';
}

interface NewDiscProps {
  disc: MusicProject;
  cd?: OwnedCd;
  step: 'wrapped' | 'mine';
  /** Takes the plastic off without pulling the tape */
  onPull: () => void;
  onOpen: () => void;
  onOpenArtist: () => void;
}

/** Under a CD that has just become the person's, in the place of its songs. The disc already is in the account: leaving here loses nothing. */
export const NewDisc: React.FC<NewDiscProps> = ({ disc, cd, step, onPull, onOpen, onOpenArtist }) => {
  const songs = playableTracks(withSongs(disc, true));
  if (step === 'wrapped')
    return (
      <>
        <DiscName disc={disc} onOpenArtist={onOpenArtist} />
        <div className="disc-rest rise mt-3 text-center lg:text-left">
          <p className="text-ink">Puxe a fita azul para abrir</p>
          <button onClick={onPull} className="mt-1 min-h-[48px] px-4 lg:px-0 text-muted hover:text-ink">
            Abrir sem puxar
          </button>
        </div>
      </>
    );
  return (
    <div role="status" className="disc-rest rise rise--still pt-2 lg:pt-0 text-center lg:text-left">
      <h1 className="text-[22px] md:text-2xl lg:text-4xl leading-tight font-bold text-ink break-words text-balance">{disc.title} é seu</h1>
      {cd && <p className="mt-1.5 text-muted">{copyText(cd)}</p>}
      <button
        onClick={() => {
          // Asked for by this touch, the music may start by itself after the trailer
          if (songs.length > 0) playDisc(disc, songs, 0, true);
          onOpen();
        }}
        className="glass-button shop-buy mt-6 block"
      >
        {songs.length > 0 ? 'Ouvir' : 'Ver o disco'}
      </button>
    </div>
  );
};
