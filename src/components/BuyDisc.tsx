import React, { useState } from 'react';
import type { OwnedCd } from '../lib/cdStore';
import type { MusicProject } from '../types/music';
import { discFacts } from '../utils/discFacts';
import { listenLink } from '../utils/listen';
import { formatBrl } from '../utils/monetization';

interface BuyDiscProps {
  project: MusicProject;
  ownedCd?: OwnedCd;
  onOpenArtist: () => void;
  onOpenScanner: () => void;
}

const quiet = 'min-h-[44px] text-muted hover:text-ink underline decoration-line underline-offset-4';

/** Under a disc's case, in the shop and on its own page: the name, the price and the one button to buy it. */
export const BuyDisc: React.FC<BuyDiscProps> = ({ project, ownedCd, onOpenArtist, onOpenScanner }) => {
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
            {project.artistName}
          </button>
        </div>
        {forSale && <p className="shrink-0 pt-1.5 text-2xl font-bold text-ink">{formatBrl(project.priceBrl)}</p>}
      </div>

      {/* Shop front only: there is no checkout yet, and the button says so when tapped */}
      {forSale &&
        (askedToBuy ? (
          <p role="status" className="mt-3 p-4 rounded-2xl bg-panel text-ink">
            As vendas ainda não abriram. Em breve você compra este CD por aqui.
          </p>
        ) : (
          <button
            onClick={() => setAskedToBuy(true)}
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
