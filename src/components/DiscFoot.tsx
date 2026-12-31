import React, { useState } from 'react';
import { shownName } from '../data/artists';
import { useAuth } from '../lib/auth';
import { isFirebaseEnabled } from '../lib/firebase';
import { reportContent } from '../lib/persistence';
import type { MusicProject } from '../types/music';
import { useShare } from './PageBar';

/** What is seldom needed speaks low */
export const quietLink = 'min-h-[48px] flex items-center gap-1.5 text-muted hover:text-ink';

/** The end of a disc's page: its own few links (`children`), to send it to someone, and to report it. */
export const DiscFoot: React.FC<{ disc: MusicProject; path: string; children?: React.ReactNode }> = ({ disc, path, children }) => {
  const { requireAccount } = useAuth();
  const { copied, share } = useShare(`${disc.title}, de ${shownName(disc.artistName)}`, path);
  const [reportOpen, setReportOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [reportState, setReportState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');

  const sendReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reason.trim().length < 5) return;
    setReportState('sending');
    try {
      await reportContent('project', disc.id, disc.title, reason);
      setReportState('sent');
    } catch {
      setReportState('error');
    }
  };

  return (
    <div className="mt-6">
      <div className="flex flex-wrap justify-center lg:justify-start gap-x-8">
        {children}
        <button onClick={share} className={quietLink}>
          {copied ? 'Link copiado' : 'Compartilhar'}
        </button>
        {isFirebaseEnabled && (
          <button onClick={() => requireAccount('report', () => setReportOpen(true))} className={quietLink}>
            Denunciar
          </button>
        )}
      </div>
      {reportOpen &&
        (reportState === 'sent' ? (
          <p role="status" className="mt-6 text-ink">
            Denúncia enviada. A equipe vai olhar.
          </p>
        ) : (
          <form onSubmit={sendReport} className="mt-6 space-y-3">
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
    </div>
  );
};
