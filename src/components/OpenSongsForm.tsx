import React, { useState } from 'react';
import { saveDiscOpening } from '../lib/discOpenings';
import type { DiscOpening, MusicProject } from '../types/music';
import { dayOf, dayStart, firstOpening } from '../utils/openSongs';
import { FieldGroup, FieldRow, Switch } from './BoxParts';

const NOTE = 'mt-3 px-5 text-[15px] leading-relaxed text-muted';

/** The artist chooses which songs anyone hears before buying the CD, when the disc comes to Spotify and whether one song is only on the CD. */
export const OpenSongsForm: React.FC<{ discs: MusicProject[]; onSaved: () => void }> = ({ discs, onSaved }) => {
  const [id, setId] = useState(discs[0].id);
  const disc = discs.find((d) => d.id === id) ?? discs[0];
  return (
    <div className="mt-6">
      {discs.length > 1 && (
        <FieldGroup className="mb-3">
          <FieldRow name="Disco">
            <select value={id} onChange={(e) => setId(e.target.value)}>
              {discs.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.title}
                </option>
              ))}
            </select>
          </FieldRow>
        </FieldGroup>
      )}
      <Choices key={disc.id} disc={disc} onSaved={onSaved} />
    </div>
  );
};

const Choices: React.FC<{ disc: MusicProject; onSaved: () => void }> = ({ disc, onSaved }) => {
  const [opening, setOpening] = useState<DiscOpening>(() => disc.opening ?? firstOpening(disc));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { open, bonus, opensAt } = opening;
  const isOut = opensAt !== undefined && opensAt <= Date.now();
  const tracks = [...disc.tracks].sort((a, b) => a.trackNumber - b.trackNumber);
  const isOpen = (n: number) => n !== bonus && (isOut || open.includes(n));
  const opened = tracks.filter((t) => isOpen(t.trackNumber)).length;
  const closed = tracks.length - opened;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await saveDiscOpening(disc, { ...opening, open: open.filter((n) => n !== bonus) });
    } catch (err) {
      console.error('Falha ao salvar as faixas abertas:', err);
      setBusy(false);
      return setError(
        (err as { code?: string }).code === 'permission-denied'
          ? 'Este disco ainda não está no estoque. Peça para a equipe da TN1 pôr e tente de novo.'
          : 'Não deu para salvar. Veja a internet e tente de novo.'
      );
    }
    onSaved();
  };

  return (
    <form onSubmit={submit} noValidate>
      <p className="px-5 text-[15px] leading-relaxed text-muted">
        {isOut
          ? 'Este disco já está no Spotify, então aqui ele também toca inteiro. Só a faixa bônus continua no CD.'
          : 'Escolha as faixas que qualquer pessoa ouve antes de comprar o CD.'}
      </p>
      {!isOut && (
        <>
          <FieldGroup className="mt-3">
            {tracks.map((t) => (
              <label key={t.id}>
                <span className="field-key min-w-0 truncate">
                  <span className="inline-block w-7 tabular-nums">{t.trackNumber}</span>
                  <span className={isOpen(t.trackNumber) ? 'text-ink' : ''}>{t.title}</span>
                </span>
                <Switch
                  on={isOpen(t.trackNumber)}
                  disabled={t.trackNumber === bonus}
                  onChange={(on) => setOpening({ ...opening, open: on ? [...open, t.trackNumber] : open.filter((n) => n !== t.trackNumber) })}
                />
              </label>
            ))}
          </FieldGroup>
          <p role="status" className={NOTE}>
            {opened === 0
              ? 'Nenhuma faixa aberta. Só ouve quem tem o CD.'
              : `${opened} ${opened === 1 ? 'faixa aberta' : 'faixas abertas'}${closed > 0 ? `, ${closed} só com o CD` : ''}`}
          </p>
        </>
      )}
      <FieldGroup className="mt-5">
        {/* With a link to Spotify and out, there is no day left to choose */}
        {!(isOut && disc.listenUrl) && (
          <FieldRow name="Sai no Spotify em">
            <input
              type="date"
              value={opensAt ? dayOf(opensAt) : ''}
              onChange={(e) => setOpening({ ...opening, opensAt: e.target.value ? dayStart(e.target.value) : undefined })}
            />
          </FieldRow>
        )}
        <FieldRow name="Faixa bônus">
          <select value={bonus ?? ''} onChange={(e) => setOpening({ ...opening, bonus: e.target.value ? Number(e.target.value) : undefined })}>
            <option value="">Nenhuma</option>
            {tracks.map((t) => (
              <option key={t.id} value={t.trackNumber}>
                {t.title}
              </option>
            ))}
          </select>
        </FieldRow>
      </FieldGroup>
      <p className={NOTE}>
        {!isOut && 'No dia em que o disco sai no Spotify, todas as faixas abrem aqui também. '}
        A faixa bônus só toca para quem tem o CD, sempre.
      </p>
      {error && (
        <p role="alert" className="mt-4 text-amber-300">
          {error}
        </p>
      )}
      <button type="submit" disabled={busy} className="mt-6 w-full min-h-[56px] glass-action font-bold disabled:opacity-40">
        Salvar
      </button>
    </form>
  );
};
