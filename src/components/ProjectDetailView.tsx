import React, { useState } from 'react';
import { Flag, Play, ShoppingBag } from 'lucide-react';
import { useAuth } from '../lib/auth';
import type { OwnedCd } from '../lib/cdStore';
import { isFirebaseEnabled } from '../lib/firebase';
import { reportContent } from '../lib/persistence';
import { dropsPromise } from '../types/artistDrops';
import type { MusicProject } from '../types/music';
import { discFacts } from '../utils/discFacts';
import { listenLink } from '../utils/listen';
import { formatBrl } from '../utils/monetization';
import { iconButton, PageBar, ShareButton } from './PageBar';

interface ProjectDetailViewProps {
  project: MusicProject;
  onBack: () => void;
  onOpenArtist: () => void;
  /** This browser has the CD of this release (redeemed code) */
  ownedCd?: OwnedCd;
  /** The artist has already left something on the map for who has their disc */
  artistOnMap: boolean;
  onOpenScanner: () => void;
}

/** A disc: the cover (it flips), the CD, where to listen, and a few words. */
export const ProjectDetailView: React.FC<ProjectDetailViewProps> = ({ project, onBack, onOpenArtist, ownedCd, artistOnMap, onOpenScanner }) => {
  const { requireAccount } = useAuth();
  const [showBack, setShowBack] = useState(false);
  const [askedToBuy, setAskedToBuy] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [reportState, setReportState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');

  const art = project.artwork;
  const listen = listenLink(project);
  const facts = discFacts(project);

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
        {/* The back cover peeks out from behind; tapping swaps the two */}
        <div className="relative max-w-md mx-auto md:max-w-none md:mx-0 md:sticky md:top-24">
          {art?.backCover ? (
            <button
              onClick={() => setShowBack((v) => !v)}
              aria-label={showBack ? 'Ver a capa' : 'Ver a contracapa'}
              className="relative block w-full aspect-[100/92] rounded-3xl"
            >
              {[
                { src: project.coverArt, alt: `Capa de ${project.title}`, front: !showBack },
                { src: art.backCover, alt: `Contracapa de ${project.title}`, front: showBack },
              ].map(({ src, alt, front }) => (
                <img
                  key={src}
                  src={src}
                  alt={front ? alt : ''}
                  className={`absolute left-0 top-0 h-full aspect-square object-cover rounded-3xl transition-all duration-500 ease-in-out ${
                    front ? 'z-10 shadow-[6px_0_24px_rgba(0,0,0,0.6)]' : 'translate-x-[12%] scale-[0.93] brightness-75'
                  }`}
                />
              ))}
            </button>
          ) : (
            <img
              src={project.coverArt}
              alt={`Capa de ${project.title}`}
              className="w-full aspect-square object-cover rounded-3xl bg-control"
            />
          )}
        </div>

        <div className="mt-8 md:mt-0">
          <h1 className="text-3xl md:text-4xl font-bold text-ink break-words">{project.title}</h1>
          <p className="mt-1 text-muted">
            <button
              onClick={onOpenArtist}
              className="min-h-[44px] -my-2.5 text-ink underline decoration-muted underline-offset-4 hover:decoration-ink"
            >
              {project.artistName}
            </button>{' '}
            {facts && `· ${facts}`}
          </p>

          {project.cd && !ownedCd && project.priceBrl > 0 && (
            <div className="mt-6">
              <p className="text-3xl font-bold text-ink">{formatBrl(project.priceBrl)}</p>
              <p className="text-[15px] text-muted">CD físico</p>
              {artistOnMap && <p className="mt-4 text-ink leading-relaxed">{dropsPromise(project.artistName)}</p>}
              {/* Shop front only: there is no checkout yet, and the button says so when tapped */}
              {askedToBuy ? (
                <p role="status" className="mt-4 p-4 rounded-2xl bg-panel text-ink">
                  As vendas ainda não abriram. Em breve você compra este CD por aqui.
                </p>
              ) : (
                <button
                  onClick={() => setAskedToBuy(true)}
                  className="mt-4 w-full min-h-[56px] rounded-2xl bg-action hover:bg-action-hover text-white font-bold flex items-center justify-center gap-2.5"
                >
                  <ShoppingBag className="w-5 h-5" /> Comprar
                </button>
              )}
            </div>
          )}

          <div className="mt-3 space-y-3">
            {listen && (
              <a
                href={listen.url}
                target="_blank"
                rel="noreferrer"
                className="min-h-[56px] rounded-2xl bg-control hover:bg-control-hover text-ink font-bold flex items-center justify-center gap-2.5"
              >
                {art?.arrow ? <img src={art.arrow} alt="" className="w-4 h-4 object-contain" /> : <Play className="w-5 h-5 fill-current" />}{' '}
                {listen.label}
              </a>
            )}
            {ownedCd ? (
              <p className="min-h-[56px] px-5 rounded-2xl bg-control text-ink font-bold flex items-center justify-center text-center">
                Este CD é seu · cópia {ownedCd.copy} de {ownedCd.of}
              </p>
            ) : project.cd && (
              <button
                onClick={onOpenScanner}
                className="w-full min-h-[56px] rounded-2xl bg-control hover:bg-control-hover text-ink font-bold"
              >
                Já tenho este CD
              </button>
            )}
          </div>

          {project.description && <p className="mt-8 text-ink leading-relaxed whitespace-pre-line">{project.description}</p>}
          {project.linerNotes && (
            <p className="mt-6 text-[15px] text-muted leading-relaxed whitespace-pre-line">{project.linerNotes}</p>
          )}

          {reportOpen &&
            (reportState === 'sent' ? (
              <p role="status" className="mt-10 text-ink">
                Denúncia enviada. A equipe vai olhar.
              </p>
            ) : (
              <form onSubmit={sendReport} className="mt-10 space-y-3">
                <label htmlFor="report-reason" className="block font-bold text-ink">
                  O que há de errado com este disco?
                </label>
                <textarea
                  id="report-reason"
                  rows={3}
                  autoFocus
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  maxLength={1000}
                  className="w-full p-4 rounded-2xl bg-control text-ink"
                />
                {reportState === 'error' && <p className="text-sm text-red-400">Não deu para enviar. Tente de novo.</p>}
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={reason.trim().length < 5 || reportState === 'sending'}
                    className="min-h-[48px] px-5 rounded-2xl bg-action text-white font-bold disabled:opacity-40"
                  >
                    {reportState === 'sending' ? 'Enviando…' : 'Enviar'}
                  </button>
                  <button type="button" onClick={() => setReportOpen(false)} className="min-h-[48px] px-5 text-muted">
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
