import React, { useState } from 'react';
import { Flag, Play, RotateCw } from 'lucide-react';
import { useAuth } from '../lib/auth';
import type { OwnedCd } from '../lib/cdStore';
import { isFirebaseEnabled } from '../lib/firebase';
import { reportContent } from '../lib/persistence';
import type { MusicProject } from '../types/music';
import { listenLink } from '../utils/listen';
import { formatBrl } from '../utils/monetization';
import { iconButton, PageBar, ShareButton } from './PageBar';

interface ProjectDetailViewProps {
  project: MusicProject;
  onBack: () => void;
  onOpenArtist: () => void;
  /** This browser has the CD of this release (redeemed code) */
  ownedCd?: OwnedCd;
  onOpenScanner: () => void;
}

const clock = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;

/** A disc: the cover (it flips), the CD, where to listen, and the tracks in the artist's order. */
export const ProjectDetailView: React.FC<ProjectDetailViewProps> = ({ project, onBack, onOpenArtist, ownedCd, onOpenScanner }) => {
  const { requireAccount } = useAuth();
  const [showBack, setShowBack] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [reportState, setReportState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');

  const art = project.artwork;
  const listen = listenLink(project);
  const totalSec = project.tracks.reduce((sum, t) => sum + t.durationSec, 0);
  const facts = [
    `${project.tracks.length} ${project.tracks.length === 1 ? 'faixa' : 'faixas'}`,
    totalSec > 0 && `${Math.max(1, Math.round(totalSec / 60))} min`,
  ].filter(Boolean);

  const sendReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reason.trim().length < 5) return;
    setReportState('sending');
    try {
      await reportContent('project', project.id, project.title, reason);
      setReportState('sent');
    } catch {
      setReportState('error');
    }
  };

  return (
    <div className="max-w-5xl mx-auto">
      <PageBar onBack={onBack}>
        <ShareButton text={`${project.title}, de ${project.artistName}`} />
        {isFirebaseEnabled && (
          <button
            onClick={() => requireAccount('report', () => setReportOpen(true))}
            aria-label="Denunciar este disco"
            className={iconButton}
          >
            <Flag className="w-5 h-5" />
          </button>
        )}
      </PageBar>

      <div className="md:grid md:grid-cols-2 md:gap-14 md:items-start md:pt-4">
        {/* Cover; tapping it (or the corner button) shows the back */}
        <div className="relative max-w-md mx-auto md:max-w-none md:mx-0 md:sticky md:top-24">
          {art?.backCover ? (
            <button
              onClick={() => setShowBack((v) => !v)}
              aria-label={showBack ? 'Ver a capa' : 'Ver a contracapa'}
              className="block w-full aspect-square rounded-3xl [perspective:1400px]"
            >
              <span
                className={`relative block w-full h-full transition-transform duration-700 [transform-style:preserve-3d] ${
                  showBack ? '[transform:rotateY(180deg)]' : ''
                }`}
              >
                <img
                  src={project.coverArt}
                  alt={`Capa de ${project.title}`}
                  className="absolute inset-0 w-full h-full object-cover rounded-3xl [backface-visibility:hidden]"
                />
                <img
                  src={art.backCover}
                  alt={`Contracapa de ${project.title}`}
                  className="absolute inset-0 w-full h-full object-cover rounded-3xl [backface-visibility:hidden] [transform:rotateY(180deg)]"
                />
              </span>
              <span
                aria-hidden="true"
                className="absolute right-3 top-3 w-12 h-12 rounded-2xl bg-neutral-900 text-white flex items-center justify-center"
              >
                <RotateCw className="w-6 h-6" />
              </span>
            </button>
          ) : (
            <img
              src={project.coverArt}
              alt={`Capa de ${project.title}`}
              className="w-full aspect-square object-cover rounded-3xl bg-neutral-100"
            />
          )}
        </div>

        <div className="mt-8 md:mt-0">
          <h1 className="text-3xl md:text-4xl font-bold text-neutral-900 break-words">{project.title}</h1>
          <p className="mt-1 text-neutral-500">
            <button
              onClick={onOpenArtist}
              className="min-h-[44px] -my-2.5 text-neutral-900 underline decoration-neutral-300 underline-offset-4 hover:decoration-neutral-900"
            >
              {project.artistName}
            </button>{' '}
            · {facts.join(' · ')}
          </p>

          <div className="mt-6 space-y-3">
            {listen && (
              <a
                href={listen.url}
                target="_blank"
                rel="noreferrer"
                className="min-h-[56px] rounded-2xl bg-neutral-900 hover:bg-neutral-700 text-white font-bold flex items-center justify-center gap-2.5"
              >
                {art?.arrow ? <img src={art.arrow} alt="" className="w-4 h-4 object-contain" /> : <Play className="w-5 h-5 fill-current" />}{' '}
                {listen.label}
              </a>
            )}
            {ownedCd ? (
              <p className="min-h-[56px] px-5 rounded-2xl bg-neutral-100 text-neutral-900 font-bold flex items-center justify-center text-center">
                Este CD é seu · cópia {ownedCd.copy} de {ownedCd.of}
              </p>
            ) : (
              project.cd && (
                <>
                  <button
                    onClick={onOpenScanner}
                    className="w-full min-h-[56px] rounded-2xl bg-neutral-100 hover:bg-neutral-200 text-neutral-900 font-bold"
                  >
                    Já tenho este CD
                  </button>
                  <p className="text-center text-[15px] text-neutral-500">
                    {project.priceBrl > 0 && `CD por ${formatBrl(project.priceBrl)}. `}A venda pelo app abre em breve.
                  </p>
                </>
              )
            )}
          </div>

          <ol className="mt-8" aria-label="Faixas">
            {project.tracks.map((t) => (
              <li key={t.id} className="min-h-[56px] flex items-center gap-5">
                <span className="w-5 text-right text-neutral-400 tabular-nums">{t.trackNumber}</span>
                <span className="flex-1 min-w-0 font-bold text-neutral-900 break-words">{t.title}</span>
                {t.durationSec > 0 && <span className="text-[15px] text-neutral-500 tabular-nums">{clock(t.durationSec)}</span>}
              </li>
            ))}
          </ol>

          {project.description && <p className="mt-8 text-neutral-700 leading-relaxed whitespace-pre-line">{project.description}</p>}
          {project.linerNotes && (
            <p className="mt-6 text-[15px] text-neutral-500 leading-relaxed whitespace-pre-line">{project.linerNotes}</p>
          )}
          {art?.photos?.map((photo) => (
            <img key={photo.src} src={photo.src} alt={photo.alt} loading="lazy" className="mt-8 w-full rounded-3xl" />
          ))}
          {/* The logo file is white: drawn in black on this page */}
          {art?.logo && <img src={art.logo} alt="" className="mt-10 h-7 w-auto brightness-0" />}

          {reportOpen &&
            (reportState === 'sent' ? (
              <p role="status" className="mt-10 text-neutral-700">
                Denúncia enviada. A equipe vai olhar.
              </p>
            ) : (
              <form onSubmit={sendReport} className="mt-10 space-y-3">
                <label htmlFor="report-reason" className="block font-bold text-neutral-900">
                  O que há de errado com este disco?
                </label>
                <textarea
                  id="report-reason"
                  rows={3}
                  autoFocus
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  maxLength={1000}
                  className="w-full p-4 rounded-2xl bg-neutral-100 text-neutral-900"
                />
                {reportState === 'error' && <p className="text-sm text-red-700">Não deu para enviar. Tente de novo.</p>}
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={reason.trim().length < 5 || reportState === 'sending'}
                    className="min-h-[48px] px-5 rounded-2xl bg-neutral-900 text-white font-bold disabled:opacity-40"
                  >
                    {reportState === 'sending' ? 'Enviando…' : 'Enviar'}
                  </button>
                  <button type="button" onClick={() => setReportOpen(false)} className="min-h-[48px] px-5 text-neutral-500">
                    Cancelar
                  </button>
                </div>
              </form>
            ))}
        </div>
      </div>
    </div>
  );
};
