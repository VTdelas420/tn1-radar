import React, { useEffect, useState } from 'react';
import { useDialog } from '../lib/useDialog';
import { X, EyeOff, Check, Shield } from 'lucide-react';
import { dismissReport, hideReportedContent, listReports, type ContentReport } from '../lib/persistence';

/** Admin-only list of reports: hide the content for everyone, or dismiss the report. */
export const ModerationPanel: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const box = useDialog(onClose);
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
    <div className="fixed inset-0 z-[70] flex items-start justify-center p-3 sm:p-4 overflow-y-auto overscroll-contain bg-black/70">
      <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Denúncias" className="w-full max-w-2xl bg-panel border border-line rounded-3xl shadow-xl my-auto">
        <div className="p-5 border-b border-line flex items-center justify-between">
          <h2 className="text-lg font-bold text-ink flex items-center gap-2">
            <Shield className="w-5 h-5 text-amber-300" aria-hidden="true" /> Denúncias
          </h2>
          <button onClick={onClose} aria-label="Fechar" className="w-11 h-11 -m-2 shrink-0 flex items-center justify-center text-muted hover:text-ink">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 space-y-3">
          {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
          {reports === null && !error && <p className="text-sm text-muted">Carregando…</p>}
          {reports?.length === 0 && <p className="text-sm text-muted">Nenhuma denúncia pendente.</p>}
          {reports?.map((r) => (
            <div key={r.id} className="p-3.5 rounded-2xl bg-control border border-line space-y-2">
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
                  className="min-h-[44px] px-3 rounded-lg bg-red-950 border border-red-900 text-red-400 text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50"
                >
                  <EyeOff className="w-4 h-4" /> Ocultar para todos
                </button>}
                <button
                  disabled={busyId === r.id}
                  onClick={() => act(r, dismissReport)}
                  className="min-h-[44px] px-3 rounded-lg bg-control border border-line text-ink text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Check className="w-4 h-4" /> Manter (descartar denúncia)
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
