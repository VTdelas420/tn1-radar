import React, { useState } from 'react';
import { Flag } from 'lucide-react';
import { shownName } from '../data/artists';
import { useAuth } from '../lib/auth';
import type { OwnedCd } from '../lib/cdStore';
import { isFirebaseEnabled } from '../lib/firebase';
import { reportContent } from '../lib/persistence';
import type { MusicProject } from '../types/music';
import type { Stock } from '../utils/orders';
import { BuyDisc } from './BuyDisc';
import { CaseStage } from './CaseStage';
import { iconButton, PageBar, ShareButton } from './PageBar';

interface ProjectDetailViewProps {
  project: MusicProject;
  /** This page's address, to share */
  path: string;
  onBack: () => void;
  onOpenArtist: () => void;
  /** This browser has the CD of this release (redeemed code) */
  ownedCd?: OwnedCd;
  stock?: Stock;
  /** The artist left something on the map */
  hasMusic: boolean;
  onBuy: () => void;
  onOpenScanner: () => void;
}

/** A disc opened from the map or from its artist: the same case and the same button as in the shop. */
export const ProjectDetailView: React.FC<ProjectDetailViewProps> = ({
  project,
  path,
  onBack,
  onOpenArtist,
  ownedCd,
  stock,
  hasMusic,
  onBuy,
  onOpenScanner,
}) => {
  const { requireAccount } = useAuth();
  const [reportOpen, setReportOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [reportState, setReportState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');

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
        <ShareButton text={`${project.title}, de ${shownName(project.artistName)}`} path={path} />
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

      <h1 className="sr-only">
        {project.title}, de {shownName(project.artistName)}
      </h1>
      <CaseStage discs={[project]} screen="disc">
        {() => (
          <>
            <BuyDisc
              project={project}
              ownedCd={ownedCd}
              stock={stock}
              hasMusic={hasMusic}
              onBuy={onBuy}
              onOpenArtist={onOpenArtist}
              onOpenScanner={onOpenScanner}
            />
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
                  {reportState === 'error' && <p role="alert" className="text-sm text-red-400">Não deu para enviar. Tente de novo.</p>}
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
          </>
        )}
      </CaseStage>
    </div>
  );
};
