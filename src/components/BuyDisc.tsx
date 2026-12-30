import React, { useState } from 'react';
import type { OwnedCd } from '../lib/cdStore';
import type { MusicProject } from '../types/music';
import { artistInfo, shownName } from '../data/artists';
import { musicPromise } from '../types/artistDrops';
import { discFacts } from '../utils/discFacts';
import { listenLink } from '../utils/listen';
import { formatBrl } from '../utils/monetization';
import type { Stock } from '../utils/orders';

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

const quiet = 'min-h-[44px] text-muted hover:text-ink underline decoration-line underline-offset-4';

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
        (stock?.available === 0 ? (
          <p className="mt-3 min-h-[56px] rounded-2xl bg-panel text-muted font-bold flex items-center justify-center">Esgotado</p>
        ) : askedToBuy && !stock ? (
          <p role="status" className="mt-3 p-4 rounded-2xl bg-panel text-ink">
            As vendas ainda não abriram. Em breve você compra este CD por aqui.
          </p>
        ) : (
          <button
            onClick={() => (stock ? onBuy() : setAskedToBuy(true))}
            className="mt-3 w-full min-h-[56px] rounded-2xl bg-action hover:bg-action-hover text-white font-bold"
          >
            Comprar
          </button>
        ))}
      {ownedCd && (
        <p className="mt-3 min-h-[56px] px-5 rounded-2xl bg-control text-ink font-bold flex items-center justify-center text-center">
          Este CD é seu · cópia {ownedCd.copy} de {ownedCd.of}
        </p>
      )}

      {hasMusic && (
        <p className="mt-4 text-ink leading-relaxed">
          {musicPromise(shownName(project.artistName), artistInfo(project.artistName)?.article, ownedCd !== undefined)}
        </p>
      )}

      <div className="mt-3 flex flex-wrap gap-x-6">
        {listen && (
          <a href={listen.url} target="_blank" rel="noreferrer" className={`${quiet} inline-flex items-center`}>
            {listen.label}
          </a>
        )}
        {project.cd && !ownedCd && (
          <button onClick={onOpenScanner} className={quiet}>
            Já tenho este CD
          </button>
        )}
      </div>
      <p className="mt-3 text-sm text-muted">{[project.cd && 'CD físico', discFacts(project)].filter(Boolean).join(' · ')}</p>
      {story && <p className="mt-6 text-ink leading-relaxed whitespace-pre-line">{story}</p>}
    </>
  );
};
