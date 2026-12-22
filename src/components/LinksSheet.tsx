import React from 'react';
import { ArrowUpRight, X } from 'lucide-react';
import { useEscape } from '../lib/useEscape';
import type { MusicProject } from '../types/music';
import { projectLinks } from '../utils/listen';

/** Opened by a cover in "Meus discos": the places this project is on (Spotify, YouTube…). */
export const LinksSheet: React.FC<{ project: MusicProject; onClose: () => void }> = ({ project, onClose }) => {
  useEscape(true, onClose);
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="links-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-sm max-h-[85dvh] overflow-y-auto p-6 pb-10 sm:pb-6 bg-panel rounded-t-3xl sm:rounded-3xl"
      >
        <div className="flex items-center gap-4">
          <img src={project.coverArt} alt="" className="w-16 h-16 rounded-2xl object-cover bg-control shrink-0" />
          <div className="flex-1 min-w-0">
            <h2 id="links-title" className="text-xl font-bold leading-tight truncate">
              {project.title}
            </h2>
            <p className="text-muted truncate">{project.artistName}</p>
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
        <ul className="mt-6 space-y-3">
          {projectLinks(project).map((link) => (
            <li key={link.url}>
              <a
                href={link.url}
                target="_blank"
                rel="noreferrer"
                className="min-h-[56px] px-5 rounded-2xl bg-control hover:bg-control-hover font-bold flex items-center justify-between gap-3"
              >
                <span className="truncate">{link.name}</span>
                <ArrowUpRight className="w-5 h-5 text-muted shrink-0" />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};
