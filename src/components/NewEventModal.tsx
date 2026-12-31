import React, { useEffect, useMemo, useState } from 'react';
import { X, MapPin } from 'lucide-react';
import { FieldGroup, FieldRow } from './BoxParts';
import { PinDropMiniMap } from './PinDropMiniMap';
import { REGION_LOCATIONS, REGION_NAME, findRegionLocation, isInRegion } from '../config/region';
import { isEventVisible, recurrenceText, type CityEvent, type EventRecurrence } from '../types/events';

interface NewEventModalProps {
  /** Inside its tile (TeamTools), instead of a window over the page */
  inline?: boolean;
  onClose: () => void;
  onSaveEvent: (event: CityEvent) => void;
  /** An event to edit; without it the form creates a new one */
  initial?: CityEvent | null;
}

const HOUR = 3_600_000;

const note = 'px-5 text-[15px] text-muted';

function todayIso() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}

/** "YYYY-MM-DD" and "HH:MM" of a timestamp, in local time */
function localParts(ms: number) {
  const d = new Date(ms);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  const iso = d.toISOString();
  return { date: iso.slice(0, 10), time: iso.slice(11, 16) };
}

function isHttpUrl(text: string) {
  try {
    const u = new URL(text);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

/** Form to put an event happening in the city on the map (a triangle pin). */
export const NewEventModal: React.FC<NewEventModalProps> = ({ onClose, onSaveEvent, initial, inline = false }) => {
  const startPlace =
    (initial && findRegionLocation(initial.city, initial.state)) ||
    REGION_LOCATIONS[0];
  const start = initial ? localParts(initial.startsAt) : null;
  const end = initial ? localParts(initial.endsAt) : null;

  const [title, setTitle] = useState(initial?.title ?? '');
  const [date, setDate] = useState(start?.date ?? todayIso());
  const [startTime, setStartTime] = useState(start?.time ?? '20:00');
  const [endTime, setEndTime] = useState(end?.time ?? '23:00');
  const [venueName, setVenueName] = useState(initial?.venueName ?? '');
  const [address, setAddress] = useState(initial?.address ?? '');
  const [placeKey, setPlaceKey] = useState(`${startPlace.n}|${startPlace.uf}`);
  const [coords, setCoords] = useState(initial?.coordinates ?? { lat: startPlace.lat, lng: startPlace.lng });
  const [link, setLink] = useState(initial?.link ?? '');
  const [recurrence, setRecurrence] = useState<EventRecurrence>(initial?.recurrence ?? 'none');
  const [repeatUntil, setRepeatUntil] = useState(initial?.repeatUntil ? localParts(initial.repeatUntil).date : '');
  const [error, setError] = useState<string | null>(null);

  const [placeName, placeUf] = placeKey.split('|');

  useEffect(() => {
    // In the box of the launches there is no window to close, only what was typed to lose
    if (inline) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, inline]);

  const choosePlace = (key: string) => {
    setPlaceKey(key);
    const [n, uf] = key.split('|');
    const loc = findRegionLocation(n, uf);
    if (loc) setCoords({ lat: loc.lat, lng: loc.lng });
  };

  // Start/end as timestamps; an end time earlier than the start means the next day
  const times = useMemo(() => {
    const startsAt = new Date(`${date}T${startTime}:00`).getTime();
    let endsAt = new Date(`${date}T${endTime}:00`).getTime();
    if (Number.isFinite(endsAt) && endsAt <= startsAt) endsAt += 24 * HOUR;
    return { startsAt, endsAt };
  }, [date, startTime, endTime]);

  const endsNextDay = useMemo(() => {
    const s = new Date(times.startsAt);
    const e = new Date(times.endsAt);
    return Number.isFinite(times.endsAt) && e.getDate() !== s.getDate();
  }, [times]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (title.trim().length < 3) return setError('Dê um nome ao evento.');
    if (venueName.trim().length < 2) return setError('Diga onde vai ser (o nome do lugar).');
    if (!Number.isFinite(times.startsAt) || !Number.isFinite(times.endsAt)) return setError('Confira o dia e os horários.');
    const repeating = recurrence !== 'none';
    const untilMs = repeating && repeatUntil ? new Date(`${repeatUntil}T23:59:59`).getTime() : undefined;
    if (untilMs !== undefined && untilMs < times.startsAt) return setError('A data final da repetição tem que ser depois do primeiro dia.');
    if (!isEventVisible({ startsAt: times.startsAt, endsAt: times.endsAt, recurrence, repeatUntil: untilMs } as CityEvent))
      return setError(repeating ? 'Não sobra nenhuma data depois de hoje. Confira o dia e o "até quando".' : 'Esse horário já passou. Confira o dia e o horário de término.');
    if (times.endsAt - times.startsAt > 3 * 24 * HOUR) return setError('Um evento pode durar até 3 dias.');
    if (!isInRegion(coords.lat, coords.lng)) return setError(`O evento precisa ser no ${REGION_NAME}.`);
    // "QNM 12" is a block, fine; "nº 45" or ", 45" is a house number, not shown
    if (/(n[ºo°]\.?\s*\d|,\s*\d{1,5}\b|\bn[úu]mero\b)/i.test(address))
      return setError('No endereço, coloque só a rua, quadra ou bairro, sem o número.');
    if (link.trim() && !isHttpUrl(link.trim())) return setError('O link precisa começar com https://');

    const event: CityEvent = {
      id: initial?.id ?? `evt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: initial?.createdAt,
      title: title.trim().slice(0, 120),
      startsAt: times.startsAt,
      endsAt: times.endsAt,
      recurrence: repeating ? recurrence : undefined,
      repeatUntil: untilMs,
      venueName: venueName.trim().slice(0, 120),
      address: address.trim().slice(0, 160) || undefined,
      city: placeName,
      state: placeUf,
      coordinates: coords,
      link: link.trim() || undefined,
    };
    onSaveEvent(event);
  };

  /** The day, the hours and the repetition, all in one field */
  const when = (
    <fieldset>
      <legend className="sr-only">Dia e horário</legend>
      <FieldGroup>
        <div className="grid grid-cols-2 divide-x divide-line">
          <input type="date" aria-label="Dia" value={date} min={initial ? undefined : todayIso()} onChange={(e) => setDate(e.target.value)} />
          <select aria-label="Repete?" value={recurrence} onChange={(e) => setRecurrence(e.target.value as EventRecurrence)}>
            <option value="none">Só nesse dia</option>
            <option value="weekly">Toda semana</option>
            <option value="biweekly">A cada 15 dias</option>
          </select>
        </div>
        <div className="grid grid-cols-2 divide-x divide-line">
          <label>
            <span>Das</span>
            <input type="time" aria-label="Começa" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
          </label>
          <label>
            <span>às</span>
            <input type="time" aria-label="Termina" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
          </label>
        </div>
        {recurrence !== 'none' && (
          <label>
            <span>Até (opcional)</span>
            <input type="date" aria-label="Repete até quando (opcional)" value={repeatUntil} min={date} onChange={(e) => setRepeatUntil(e.target.value)} />
          </label>
        )}
      </FieldGroup>
    </fieldset>
  );

  return (
    <div className={inline ? '' : 'fixed inset-0 z-50 flex items-start justify-center p-3 sm:p-4 overflow-y-auto bg-black/70 animate-in fade-in duration-200'}>
      <div
        role={inline ? undefined : 'dialog'}
        aria-modal={inline ? undefined : true}
        aria-label={initial ? 'Editar evento' : 'Novo evento'}
        className={inline ? '' : 'relative w-full max-w-2xl glass-sheet overflow-hidden my-auto'}
      >
        {!inline && <div className="p-4 sm:p-5 border-b border-line flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-base font-bold text-ink">{initial ? 'Editar evento' : 'Novo evento no mapa'}</h3>
            <p className="text-xs text-muted">
              O que vale a pena no {REGION_NAME}, nosso ou não. Aparece como um triângulo até acabar.
            </p>
          </div>
          <button
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] shrink-0 flex items-center justify-center rounded-2xl text-muted hover:text-ink hover:bg-control-hover transition-colors"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>}

        <form onSubmit={submit} className={`flex flex-col ${inline ? '' : 'max-h-[calc(100dvh-8.5rem)] sm:max-h-[80vh]'}`}>
          <div className={`${inline ? 'space-y-4' : 'space-y-4 p-4 sm:p-6 overflow-y-auto overscroll-contain flex-1'}`}>
            <FieldGroup>
              <FieldRow name="Evento">
                <input className="font-bold" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} placeholder="Nome do evento" />
              </FieldRow>
              <FieldRow name="Link">
                <input type="url" inputMode="url" value={link} onChange={(e) => setLink(e.target.value)} maxLength={500} placeholder="https:// (opcional)" />
              </FieldRow>
            </FieldGroup>

            {when}
            {recurrence !== 'none' && Number.isFinite(times.startsAt) ? (
              <p className={note}>
                {recurrenceText({ startsAt: times.startsAt, recurrence } as CityEvent)}
                {repeatUntil ? ', até a data escolhida.' : ', sem data para acabar.'}
              </p>
            ) : (
              endsNextDay && <p className={note}>Termina no dia seguinte.</p>
            )}

            <FieldGroup>
              <FieldRow name="Lugar">
                <input value={venueName} onChange={(e) => setVenueName(e.target.value)} maxLength={120} placeholder="Nome do lugar" />
              </FieldRow>
              <FieldRow name="Cidade">
                <select value={placeKey} onChange={(e) => choosePlace(e.target.value)}>
                  <optgroup label="Distrito Federal">
                    {REGION_LOCATIONS.filter((c) => c.uf === 'DF').map((c) => (
                      <option key={c.n} value={`${c.n}|${c.uf}`}>{c.n}</option>
                    ))}
                  </optgroup>
                  <optgroup label="Entorno (GO)">
                    {REGION_LOCATIONS.filter((c) => c.uf === 'GO').map((c) => (
                      <option key={c.n} value={`${c.n}|${c.uf}`}>{c.n}</option>
                    ))}
                  </optgroup>
                </select>
              </FieldRow>
              <FieldRow name="Rua">
                <input value={address} onChange={(e) => setAddress(e.target.value)} maxLength={160} placeholder="Sem número (opcional)" />
              </FieldRow>
            </FieldGroup>
            <PinDropMiniMap
              lat={coords.lat}
              lng={coords.lng}
              focusKey={placeKey}
              shape="event"
              onChange={(lat, lng) => setCoords({ lat, lng })}
              hint="Toque no mapa ou arraste a caixinha."
            />

            {error && (
              <p role="alert" className="px-5 text-amber-300">
                {error}
              </p>
            )}
          </div>

          <div className={`flex flex-col justify-between gap-2 shrink-0 ${inline ? 'mt-5' : 'p-3 sm:p-4 sm:px-6 border-t border-line sm:flex-row sm:items-center sm:gap-3'}`}>
            {!inline && <span className="text-xs text-muted flex items-center gap-1.5 min-w-0">
              <MapPin className="w-3.5 h-3.5 text-athos-300 shrink-0" />
              <span className="truncate">Local: {placeName} ({placeUf})</span>
            </span>}
            <div className="flex items-center justify-end gap-2 sm:gap-3">
              {!inline && (
                <button type="button" onClick={onClose} className="min-h-[44px] px-4 py-2 font-medium text-muted hover:text-ink">
                  Cancelar
                </button>
              )}
              <button type="submit" className={inline ? 'flex-1 min-h-[56px] px-4 glass-action font-bold' : 'flex-1 sm:flex-none min-h-[44px] px-4 sm:px-6 py-2.5 glass-action font-bold text-sm'}>
                {initial ? 'Salvar alterações' : 'Publicar evento'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
