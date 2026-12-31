import React, { useState } from 'react';
import { ArrowUpRight, X } from 'lucide-react';
import { shownName } from '../data/artists';
import { decideDrop, usePlaceCovers } from '../lib/dropsStore';
import { isFirebaseEnabled } from '../lib/firebase';
import { reportContent } from '../lib/persistence';
import { useDistance } from '../lib/useDistance';
import { useDialog } from '../lib/useDialog';
import { OPEN_METERS, SURE_METERS, distanceText, songCount, type PlaceMusic } from '../types/artistDrops';

interface DropSheetProps {
  drop: PlaceMusic;
  /** The person already has it */
  redeemed: boolean;
  isTeam: boolean;
  /** Who sees it can tell the team about something wrong */
  canReport: boolean;
  /** The person is in the place and wants the music */
  onRedeem: () => Promise<void>;
  /** Goes to it in "Meus discos" */
  onListen: () => void;
  onHidden: () => void;
  onClose: () => void;
}

const main = 'mt-6 w-full min-h-[56px] px-5 rounded-2xl bg-action hover:bg-action-hover text-white font-bold flex items-center justify-center gap-2.5 disabled:opacity-40';
const quiet = 'mt-3 w-full min-h-[48px] text-muted hover:text-ink';

/** Music an artist left in a place of the city: what it is, how far it is, and getting it there. */
export const DropSheet: React.FC<DropSheetProps> = ({ drop, redeemed, isTeam, canReport, onRedeem, onListen, onHidden, onClose }) => {
  const box = useDialog(onClose);
  const [problem, setProblem] = useState<string | null>(null);
  const [reason, setReason] = useState<string>();
  const [reported, setReported] = useState(false);
  const cover = usePlaceCovers([drop])[drop.id]?.cover;

  const hide = async () => {
    if (!confirm(`Esconder "${drop.title}" de todo mundo, até de quem já resgatou?`)) return;
    try {
      await decideDrop(drop, 'hidden');
      onHidden();
    } catch (err) {
      console.error('Falha ao esconder:', err);
      setProblem('Não deu para esconder. Tente de novo.');
    }
  };
  const report = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await reportContent('drop', `${drop.id}/${drop.artistName}`, `${drop.title}, de ${drop.artistName}`, reason!);
      setReported(true);
    } catch {
      setProblem('Não deu para enviar. Tente de novo.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70" onClick={onClose}>
      <div
        ref={box}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="drop-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md max-h-[88dvh] overflow-y-auto overscroll-contain p-6 pb-14 sm:pb-6 bg-panel rounded-t-3xl sm:rounded-3xl"
      >
        <div className="flex items-center gap-4">
          {cover ? (
            <img src={cover} alt="" className="w-24 h-24 rounded-2xl object-cover bg-control shrink-0" />
          ) : (
            <span className="w-24 h-24 rounded-2xl bg-control shrink-0" />
          )}
          <div className="flex-1 min-w-0">
            <h2 id="drop-title" className="text-2xl font-bold leading-tight text-ink break-words">
              {drop.title}
            </h2>
            <p className="mt-1 text-ink truncate">{shownName(drop.artistName)}</p>
            <p className="text-[15px] text-muted truncate">
              {songCount(drop.songs.length)} em {drop.city}
            </p>
          </div>
          <button onClick={onClose} autoFocus aria-label="Fechar" className="w-11 h-11 -mr-2 shrink-0 self-start flex items-center justify-center text-muted hover:text-ink">
            <X className="w-6 h-6" />
          </button>
        </div>
        {drop.text && <p className="mt-5 text-ink leading-relaxed whitespace-pre-line break-words">{drop.text}</p>}

        {redeemed ? (
          <button onClick={onListen} className={main}>
            Ouvir em Meus discos
          </button>
        ) : (
          <WayThere drop={drop} onRedeem={onRedeem} />
        )}

        {problem && (
          <p role="alert" className="mt-4 text-amber-300">
            {problem}
          </p>
        )}
        {isTeam ? (
          <button onClick={hide} className={quiet}>
            Esconder de todos
          </button>
        ) : (
          canReport &&
          isFirebaseEnabled &&
          (reported ? (
            <p role="status" className="mt-5 text-muted">
              Denúncia enviada. A equipe vai olhar.
            </p>
          ) : reason === undefined ? (
            <button onClick={() => setReason('')} className={quiet}>
              Denunciar
            </button>
          ) : (
            <form onSubmit={report} className="mt-6">
              <label className="block font-bold text-ink">
                O que há de errado?
                <textarea
                  rows={3}
                  autoFocus
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  maxLength={1000}
                  className="mt-2 w-full p-4 rounded-2xl bg-control text-ink font-normal"
                />
              </label>
              <button
                type="submit"
                disabled={reason.trim().length < 5}
                className="mt-2 w-full min-h-[48px] rounded-2xl bg-control hover:bg-control-hover text-ink font-bold disabled:opacity-40"
              >
                Enviar
              </button>
            </form>
          ))
        )}
      </div>
    </div>
  );
};

/** The music only opens there: how far it is, and the button when the person arrives. */
const WayThere: React.FC<{ drop: PlaceMusic; onRedeem: () => Promise<void> }> = ({ drop, onRedeem }) => {
  const [asked, setAsked] = useState(false);
  const [busy, setBusy] = useState(false);
  const distance = useDistance(drop.coordinates, asked);
  const near = distance.state === 'found' && distance.meters <= OPEN_METERS;
  // With a weak signal the phone may only think it is here
  const arrived = near && distance.accuracy <= SURE_METERS;

  return (
    <>
      <p aria-live="polite" className="mt-5 text-3xl font-bold text-ink">
        {distance.state === 'found' && (arrived ? 'Você chegou' : near ? 'O sinal está fraco' : distanceText(distance.meters - OPEN_METERS))}
        {distance.state === 'looking' && 'Procurando onde você está…'}
      </p>
      <p className="mt-2 text-ink leading-relaxed">
        {distance.state === 'denied'
          ? 'O navegador não deixou ver sua localização. Libere nas configurações do site e tente de novo.'
          : distance.state === 'failed'
            ? 'Não deu para achar sua localização. Tente num lugar aberto.'
            : arrived
              ? 'Resgate e a música fica em Meus discos para sempre.'
              : near
                ? 'O celular ainda não sabe direito onde você está. Vá para um lugar aberto e veja se a localização exata está ligada.'
                : 'Esta música só abre no lugar. Chegue perto para resgatar.'}
      </p>
      {!arrived && (
        <p className="mt-4 p-4 rounded-2xl bg-control text-[15px] text-ink">
          Vá de dia, se puder. Sua localização é usada só agora e não fica guardada.
        </p>
      )}
      {arrived ? (
        <button
          onClick={() => {
            setBusy(true);
            void onRedeem().finally(() => setBusy(false));
          }}
          disabled={busy}
          className={main}
        >
          Resgatar
        </button>
      ) : asked && (distance.state === 'looking' || distance.state === 'found') ? (
        <a href={`https://www.google.com/maps/dir/?api=1&destination=${drop.coordinates.lat},${drop.coordinates.lng}`} target="_blank" rel="noreferrer" className={main}>
          Como chegar <ArrowUpRight className="w-5 h-5" />
        </a>
      ) : (
        <button
          onClick={() => {
            // A new try after a refusal starts over
            setAsked(false);
            setTimeout(() => setAsked(true));
          }}
          className={main}
        >
          Ver quanto falta
        </button>
      )}
    </>
  );
};
