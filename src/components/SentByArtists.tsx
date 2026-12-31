import React, { useEffect, useState } from 'react';
import { shownName } from '../data/artists';
import { decideDrop, listSent, placeSongAddress, usePlaceCovers } from '../lib/dropsStore';
import { holdPlayer } from '../lib/player';
import { prepareSong } from '../lib/songs';
import { isPlaceMusic, type ArtistDrop, type PlaceMusic } from '../types/artistDrops';
import type { MusicProject } from '../types/music';
import { GlassGroup } from './GlassGroup';

const main = 'min-h-[48px] px-5 glass-action font-bold disabled:opacity-40';
const quiet = 'min-h-[48px] px-3 text-muted hover:text-ink disabled:opacity-40';
const link = 'min-h-[44px] inline-flex items-center text-ink underline underline-offset-4';

/** For the team: music waits here for a yes, and what is out can be hidden. */
export const SentByArtists: React.FC<{ projects: MusicProject[]; onChanged: () => void }> = ({ projects, onChanged }) => {
  const [sent, setSent] = useState<ArtistDrop[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const covers = usePlaceCovers(sent.filter(isPlaceMusic), true);

  const load = () => listSent([...new Set(projects.filter((p) => p.cd).map((p) => p.artistName))]).then(setSent);
  useEffect(() => {
    load().catch((err) => {
      console.error('Falha ao ler o que os artistas mandaram:', err);
      setError('Não deu para ler o que os artistas mandaram.');
    });
  }, []);

  const decide = async (drop: ArtistDrop, status: 'live' | 'hidden') => {
    setBusy(true);
    setError(null);
    try {
      await decideDrop(drop, status);
      await load();
      onChanged();
    } catch (err) {
      console.error('Falha ao decidir:', err);
      setError('Não deu para salvar. Tente de novo.');
    } finally {
      setBusy(false);
    }
  };

  const waiting = sent.filter((d) => d.status === 'waiting');
  const live = sent.filter((d) => d.status === 'live');
  if (waiting.length + live.length === 0 && !error) return null;

  const line = (d: ArtistDrop) => {
    const place = isPlaceMusic(d) ? `Música em ${d.city}, ${d.state}` : `Recado em ${projects.find((p) => p.id === d.projectId)?.title ?? 'um disco'}`;
    return (
      <li key={d.id} data-glass className="p-4">
        <div className="flex items-start gap-4">
          {isPlaceMusic(d) && <img src={covers[d.id]?.cover} alt="" className="w-20 h-20 rounded-2xl object-cover bg-control shrink-0" />}
          <div className="min-w-0">
            <p className="font-bold text-ink break-words whitespace-pre-line">{isPlaceMusic(d) ? d.title : d.text}</p>
            <p className="text-sm text-muted">
              {shownName(d.artistName)} · {place}
            </p>
          </div>
        </div>
        {isPlaceMusic(d) && d.status === 'waiting' && <Check drop={d} back={covers[d.id]?.back} />}
        <div className="mt-2 flex flex-wrap gap-2">
          {d.status === 'waiting' && (
            <button disabled={busy} onClick={() => decide(d, 'live')} className={main}>
              Publicar
            </button>
          )}
          <button
            disabled={busy}
            onClick={() => confirm(d.status === 'waiting' ? 'Recusar? O artista vê que a equipe não publicou.' : 'Esconder de todo mundo?') && decide(d, 'hidden')}
            className={quiet}
          >
            {d.status === 'waiting' ? 'Recusar' : 'Esconder'}
          </button>
        </div>
      </li>
    );
  };

  return (
    <section aria-labelledby="sent-by-artists">
      <h2 id="sent-by-artists" className="text-lg font-bold text-ink">
        Dos artistas
      </h2>
      {error && (
        <p role="alert" className="mt-2 text-amber-300">
          {error}
        </p>
      )}
      {waiting.length > 0 && (
        <>
          <p className="text-sm text-muted">Esperando a equipe. Ouça e veja antes de publicar.</p>
          <GlassGroup className="mt-3"><ul>{waiting.map(line)}</ul></GlassGroup>
        </>
      )}
      {live.length > 0 && (
        <>
          <p className="mt-4 text-sm text-muted">No ar.</p>
          <GlassGroup className="mt-3"><ul>{live.map(line)}</ul></GlassGroup>
        </>
      )}
    </section>
  );
};

/** Listening to the songs and seeing the place before saying yes. */
const Check: React.FC<{ drop: PlaceMusic; back?: string }> = ({ drop, back }) => {
  const [playing, setPlaying] = useState<{ index: number; url?: string }>();
  const [failed, setFailed] = useState(false);
  const listen = async (index: number) => {
    setFailed(false);
    setPlaying({ index });
    try {
      const url = await prepareSong(placeSongAddress(drop, index));
      setPlaying((now) => (now?.index === index ? { index, url } : now));
    } catch {
      setFailed(true);
      setPlaying(undefined);
    }
  };
  return (
    <div className="mt-3">
      {back && <img src={back} alt="Contracapa" className="mb-3 w-full max-w-xs rounded-2xl" />}
      {drop.text && <p className="text-ink whitespace-pre-line break-words">{drop.text}</p>}
      <a href={`https://www.google.com/maps/search/?api=1&query=${drop.coordinates.lat},${drop.coordinates.lng}`} target="_blank" rel="noreferrer" className={link}>
        Ver o lugar
      </a>
      <GlassGroup className="mt-2"><ol>
        {drop.songs.map((song, i) => (
          <li key={i}>
            <button data-glass onClick={() => listen(i)} aria-pressed={playing?.index === i} className={`w-full min-h-[48px] px-4 text-left ${playing?.index === i ? 'text-ink font-bold' : 'text-muted hover:text-ink'}`}>
              {i + 1}. {song.title}
              {playing?.index === i && !playing.url && ' (abrindo…)'}
            </button>
          </li>
        ))}
      </ol></GlassGroup>
      {playing?.url && <TeamAudio key={playing.url} src={playing.url} />}
      {failed && (
        <p role="alert" className="text-amber-300">
          A faixa não abriu. Tente de novo.
        </p>
      )}
    </div>
  );
};

/** The app's own music waits while the team listens */
const TeamAudio: React.FC<{ src: string }> = ({ src }) => {
  useEffect(holdPlayer, []);
  return <audio src={src} controls autoPlay className="mt-2 w-full" />;
};
