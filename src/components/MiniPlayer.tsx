import React from 'react';
import { Pause, Play } from 'lucide-react';
import { shownName } from '../data/artists';
import { togglePlayer, useDiscOnScreen, usePlayer, useSongTime } from '../lib/player';

/** What is playing, in the glass of the dock, while the person is somewhere else in the app. Its own disc in "Meus discos" needs no bar. */
export const MiniPlayer: React.FC<{ onOpen: (discId: string) => void }> = ({ onOpen }) => {
  const now = usePlayer();
  const onScreen = useDiscOnScreen();
  const shown = now !== null && onScreen !== now.disc.id;
  const time = useSongTime(shown);
  if (!shown) return null;
  const { disc, tracks, index, playing, loading, failed, length } = now;
  return (
    <section aria-label="Tocando agora" className="mini-player">
      <button onClick={() => onOpen(disc.id)} className="flex-1 min-w-0 h-full pl-2 flex items-center gap-3 text-left">
        <img src={disc.coverArt} alt="" className="w-10 h-10 rounded-xl object-cover bg-control shrink-0" />
        <span className="min-w-0">
          <span className="block truncate text-[15px] leading-5 font-bold text-ink">{tracks[index].title}</span>
          <span role={failed ? 'alert' : undefined} className={`block truncate text-[13px] leading-[18px] ${failed ? 'text-amber-300' : 'text-muted'}`}>
            {failed ? 'Não deu para tocar. Tente de novo.' : shownName(disc.artistName)}
          </span>
          <span className="sr-only">Abrir o disco {disc.title}</span>
        </span>
      </button>
      <button
        onClick={togglePlayer}
        aria-label={playing ? 'Pausar' : loading ? 'Carregando' : 'Tocar'}
        aria-busy={loading}
        className="w-14 h-full shrink-0 grid place-items-center text-ink aria-busy:animate-pulse"
      >
        {playing ? <Pause className="w-6 h-6 fill-current" /> : <Play className="w-6 h-6 fill-current ml-0.5" />}
      </button>
      {/* The seam between the music and the areas is a thread of light, as long as what has played */}
      <span aria-hidden="true" className="mini-thread">
        <span key={tracks[index].id} style={{ scale: `${length ? Math.min(1, time / length) : 0} 1` }} />
      </span>
    </section>
  );
};
