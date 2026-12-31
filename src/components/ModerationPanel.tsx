import React, { useEffect, useState } from 'react';
import { GlassGroup } from './GlassGroup';
import { EyeOff, Check } from 'lucide-react';
import { dismissReport, hideReportedContent, listReports, type ContentReport } from '../lib/persistence';

/** Admin-only list of reports, inside its tile (TeamTools): hide the content for everyone, or dismiss the report. */
export const ModerationPanel: React.FC = () => {
  const [reports, setReports] = useState<ContentReport[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = () =>
    listReports()
      .then(setReports)
      .catch((err) => {
        console.error(err);
        setError('Não foi possível carregar as denúncias (só administradores têm acesso).');
      });

  useEffect(() => {
    load();
  }, []);

  const act = async (r: ContentReport, fn: (r: ContentReport) => Promise<void>) => {
    setBusyId(r.id);
    setError(null);
    try {
      await fn(r);
      setReports((prev) => prev?.filter((x) => x.id !== r.id) ?? null);
    } catch (err) {
      console.error(err);
      setError('Não foi possível concluir. Tente de novo.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-3">
      {error && <p role="alert" className="text-red-400">{error}</p>}
      {reports === null && !error && <p className="text-sm text-muted">Carregando…</p>}
      {reports?.length === 0 && <p className="text-sm text-muted">Nenhuma denúncia pendente.</p>}
      {reports && reports.length > 0 && <GlassGroup>{reports.map((r) => (
        <div key={r.id} data-glass className="p-4 space-y-2">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs text-muted">
                {{ project: 'Lançamento', event: 'Evento', drop: 'Música no mapa' }[r.targetType]} ·{' '}
                {new Date(r.createdAt).toLocaleString('pt-BR')}
              </p>
              <p className="text-sm font-semibold text-ink truncate">{r.targetTitle}</p>
            </div>
          </div>
          <p className="text-sm text-ink whitespace-pre-wrap">{r.reason || '(sem motivo)'}</p>
          <div className="flex gap-2 pt-1">
            {r.targetType !== 'project' && <button
              disabled={busyId === r.id}
              onClick={() => act(r, hideReportedContent)}
              className="min-h-[44px] px-4 glass-button text-red-400 text-sm font-semibold flex items-center gap-1.5 disabled:opacity-50"
            >
              <EyeOff className="w-4 h-4" /> Ocultar para todos
            </button>}
            <button
              disabled={busyId === r.id}
              onClick={() => act(r, dismissReport)}
              className="min-h-[44px] px-4 glass-button text-ink text-sm font-semibold flex items-center gap-1.5 disabled:opacity-50"
            >
              <Check className="w-4 h-4" /> Manter (descartar denúncia)
            </button>
          </div>
        </div>
      ))}</GlassGroup>}
    </div>
  );
};
