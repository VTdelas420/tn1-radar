import React, { useState } from 'react';
import { ArrowUpRight, ChevronRight } from 'lucide-react';
import type { OwnedCd } from '../lib/cdStore';
import type { MusicProject } from '../types/music';
import { artistInfo, shownName } from '../data/artists';
import { musicPromise } from '../types/artistDrops';
import { discFacts } from '../utils/discFacts';
import { listenLink } from '../utils/listen';
import { formatBrl } from '../utils/monetization';
import type { Stock } from '../utils/orders';
import { GlassGroup } from './GlassGroup';

interface BuyDiscProps {
  project: MusicProject;
  ownedCd?: OwnedCd;
  /** CDs ready to sell; undefined while the shop is not selling this disc */
  stock?: Stock;
  /** The artist already has music in the city, so the disc can promise it */
  hasMusic: boolean;
  onBuy: () => void;
  onOpenArtist: () => void;
  onOpenScanner: () => void;
}

const row = 'w-full min-h-[52px] px-4 flex items-center justify-between gap-4 text-left text-ink';
const mark = 'w-5 h-5 shrink-0 text-muted';

/** Under a disc's case, in the shop and on its own page: the name, the price and the one button to buy it. */
export const BuyDisc: React.FC<BuyDiscProps> = ({ project, ownedCd, stock, hasMusic, onBuy, onOpenArtist, onOpenScanner }) => {
  const [askedToBuy, setAskedToBuy] = useState(false);
  const listen = listenLink(project);
  const forSale = project.cd && !ownedCd && project.priceBrl > 0;
  const story = [project.description, project.linerNotes].filter(Boolean).join('\n\n');

  return (
    <>
      <div className="flex items-start justify-between gap-5">
        <div className="min-w-0" aria-live="polite">
          <h2 className="text-3xl md:text-4xl leading-tight font-bold text-ink break-words">{project.title}</h2>
          <button onClick={onOpenArtist} className="min-h-[44px] -mt-1 text-lg text-muted hover:text-ink">
            {shownName(project.artistName)}
          </button>
        </div>
        {forSale && <p className="shrink-0 pt-1.5 text-2xl font-bold text-ink">{formatBrl(stock?.priceBrl ?? project.priceBrl)}</p>}
      </div>

      {forSale &&
        ((stock?.available ?? 1) < 1 ? (
          <p className="mt-3 min-h-[56px] glass-panel text-muted font-bold flex items-center justify-center">Esgotado</p>
        ) : askedToBuy && !stock ? (
          <p role="status" className="mt-3 p-5 glass-panel text-ink">
            As vendas ainda não abriram. Em breve você compra este CD por aqui.
          </p>
        ) : (
          <button
            onClick={() => (stock ? onBuy() : setAskedToBuy(true))}
            className="glass-action mt-3 w-full min-h-[56px] font-bold"
          >
            Comprar
          </button>
        ))}
      {ownedCd && (
        <p className="mt-3 min-h-[56px] px-5 glass-panel text-ink font-bold flex items-center justify-center text-center">
          Este CD é seu · cópia {ownedCd.copy} de {ownedCd.of}
        </p>
      )}

      {hasMusic && (
        <p className="mt-4 text-ink leading-relaxed">
          {musicPromise(shownName(project.artistName), artistInfo(project.artistName)?.article, ownedCd !== undefined)}
        </p>
      )}

      {(listen || (project.cd && !ownedCd)) && (
        <GlassGroup className="mt-4">
          {listen && (
            <a data-glass href={listen.url} target="_blank" rel="noreferrer" className={row}>
              {listen.label} <ArrowUpRight className={mark} aria-hidden="true" />
            </a>
          )}
          {project.cd && !ownedCd && (
            <button data-glass onClick={onOpenScanner} className={row}>
              Já tenho este CD <ChevronRight className={mark} aria-hidden="true" />
            </button>
          )}
        </GlassGroup>
      )}
      <p className="mt-4 text-sm text-muted">{[project.cd && 'CD físico', discFacts(project)].filter(Boolean).join(' · ')}</p>
      {story && <p className="mt-6 text-ink leading-relaxed whitespace-pre-line">{story}</p>}
    </>
  );
};
