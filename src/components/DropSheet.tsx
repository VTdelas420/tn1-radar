import React from 'react';
import { ArrowUpRight, X } from 'lucide-react';
import { useEscape } from '../lib/useEscape';
import { DROP_LABEL, type ArtistDrop } from '../types/artistDrops';
import { webLink } from '../utils/listen';

/** The artist's face: their photo, or the initial while there is none. */
export const ArtistFace: React.FC<{ drop: ArtistDrop; className: string }> = ({ drop, className }) =>
  drop.artistPhoto ? (
    <img src={drop.artistPhoto} alt="" className={`${className} rounded-full object-cover bg-control shrink-0`} />
  ) : (
    <span aria-hidden="true" className={`${className} rounded-full bg-athos-600 text-white font-bold flex items-center justify-center shrink-0`}>
      {drop.artistName.trim().charAt(0).toUpperCase()}
    </span>
  );

/** Something the artist left on the map, open for who has a disc by them. */
export const DropSheet: React.FC<{ drop: ArtistDrop; onClose: () => void; onDelete?: () => void }> = ({ drop, onClose, onDelete }) => {
  useEscape(true, onClose);
  const video = webLink(drop.videoUrl);
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="drop-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md max-h-[85dvh] overflow-y-auto p-6 pb-10 sm:pb-6 bg-panel rounded-t-3xl sm:rounded-3xl"
      >
        <div className="flex items-center gap-4">
          <ArtistFace drop={drop} className="w-14 h-14 text-xl" />
          <div className="flex-1 min-w-0">
            <p className="font-bold text-ink truncate">{drop.artistName}</p>
            <p className="text-[15px] text-muted truncate">
              {DROP_LABEL[drop.kind]} em {drop.city}
            </p>
          </div>
          <button
            onClick={onClose}
            autoFocus
            aria-label="Fechar"
            className="w-11 h-11 -mr-2 shrink-0 self-start flex items-center justify-center text-muted hover:text-ink"
          >
            <X className="w-6 h-6" />
          </button>
        </div>
        {drop.photoUrl && <img src={drop.photoUrl} alt={drop.title} className="mt-6 w-full rounded-3xl bg-control" />}
        <h2 id="drop-title" className="mt-6 text-2xl font-bold leading-tight text-ink break-words">
          {drop.title}
        </h2>
        {drop.text && <p className="mt-3 text-ink leading-relaxed whitespace-pre-line break-words">{drop.text}</p>}
        {video && (
          <a
            href={video.url}
            target="_blank"
            rel="noreferrer"
            className="mt-6 min-h-[56px] px-5 rounded-2xl bg-action hover:bg-action-hover text-white font-bold flex items-center justify-center gap-2.5"
          >
            Ver o vídeo <ArrowUpRight className="w-5 h-5" />
          </a>
        )}
        {onDelete && (
          <button onClick={onDelete} className="mt-4 w-full min-h-[48px] text-muted hover:text-ink">
            Tirar do mapa
          </button>
        )}
      </div>
    </div>
  );
};
