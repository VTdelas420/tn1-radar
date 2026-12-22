import React, { useEffect, useState } from 'react';
import { useEscape } from '../lib/useEscape';
import { X, EyeOff, Check, Shield } from 'lucide-react';
import { dismissReport, hideReportedContent, listReports, type ContentReport } from '../lib/persistence';

/** Admin-only list of reports: hide the content for everyone, or dismiss the report. */
export const ModerationPanel: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  useEscape(true, onClose);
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
      setError(
        'Não foi possível concluir. Os discos do coletivo que vêm no app não podem ser ocultados por aqui.'
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center p-3 sm:p-4 overflow-y-auto bg-black/30 ">
      <div role="dialog" aria-modal="true" aria-label="Moderação" className="w-full max-w-2xl bg-white border border-neutral-200 rounded-3xl shadow-xl my-auto">
        <div className="p-5 border-b border-neutral-200 flex items-center justify-between">
          <h2 className="text-lg font-bold text-neutral-900 flex items-center gap-2">
            <Shield className="w-5 h-5 text-amber-800" /> Moderação
          </h2>
          <button onClick={onClose} aria-label="Fechar" className="p-2 -m-2 text-neutral-500 hover:text-neutral-900">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 space-y-3">
          {error && <p className="text-xs text-red-700">{error}</p>}
          {reports === null && !error && <p className="text-sm text-neutral-500">Carregando…</p>}
          {reports?.length === 0 && <p className="text-sm text-neutral-500">Nenhuma denúncia pendente.</p>}
          {reports?.map((r) => (
            <div key={r.id} className="p-3.5 rounded-2xl bg-neutral-100 border border-neutral-200 space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs text-neutral-500">
                    {r.targetType === 'project' ? 'Lançamento' : 'Evento'} ·{' '}
                    {new Date(r.createdAt).toLocaleString('pt-BR')}
                  </p>
                  <p className="text-sm font-semibold text-neutral-900 truncate">{r.targetTitle}</p>
                </div>
              </div>
              <p className="text-sm text-neutral-700 whitespace-pre-wrap">{r.reason || '(sem motivo)'}</p>
              <div className="flex gap-2 pt-1">
                <button
                  disabled={busyId === r.id}
                  onClick={() => act(r, hideReportedContent)}
                  className="min-h-[44px] px-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50"
                >
                  <EyeOff className="w-4 h-4" /> Ocultar para todos
                </button>
                <button
                  disabled={busyId === r.id}
                  onClick={() => act(r, dismissReport)}
                  className="min-h-[44px] px-3 rounded-lg bg-neutral-200 border border-neutral-300 text-neutral-900 text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50"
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
