import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { OwnedCd } from '../lib/cdStore';
import type { MusicProject } from '../types/music';
import { releaseText } from '../utils/discFacts';
import { projectLinks } from '../utils/listen';
import { GlassGroup } from './GlassGroup';

/** "Informações", beside the songs: what is known about the disc, its credits and this copy. Empty facts stay out. */
export const DiscProject: React.FC<{ disc: MusicProject; cd?: OwnedCd }> = ({ disc, cd }) => {
  const links = projectLinks(disc);
  const story = [disc.description, disc.linerNotes].filter(Boolean).join('\n\n');
  const minutes = Math.round(disc.tracks.reduce((sum, t) => sum + t.durationSec, 0) / 60);
  const facts: [string, string | false | undefined][] = [
    ['Lançamento', releaseText(disc.releaseDate)],
    [disc.fromMap ? 'Resgatado em' : 'Lugar', [disc.city, disc.state].filter(Boolean).join(', ')],
    ['Formato', disc.cd && 'CD'],
    ['Duração', minutes > 0 && `${minutes} min`],
    ...(disc.credits ?? []),
    ['Sua cópia', cd && `${cd.copy} de ${cd.of}`],
    ['Seu desde', cd && new Date(cd.redeemedAt).toLocaleDateString('pt-BR')],
  ];
  return (
    <div>
      <dl className="glass-panel px-5 py-2">
        {facts.map(
          ([label, value]) =>
            value && (
              <div key={label} className="min-h-[46px] py-2 flex items-center justify-between gap-6 border-b border-line/60 last:border-0">
                <dt className="text-muted">{label}</dt>
                <dd className="text-right text-ink">{value}</dd>
              </div>
            )
        )}
      </dl>
      {story && <p className="mt-5 text-ink leading-relaxed whitespace-pre-line">{story}</p>}
      {links.length > 0 && (
        <GlassGroup className="mt-3">
          <ul>
            {links.map((link) => (
              <li key={link.url}>
                <a
                  data-glass
                  href={link.url}
                  target="_blank"
                  rel="noreferrer"
                  className="min-h-[50px] px-4 flex items-center justify-between gap-4 text-ink"
                >
                  {link.name} <ArrowUpRight className="w-5 h-5 shrink-0 text-muted" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </GlassGroup>
      )}
    </div>
  );
};
