import React, { useEffect, useRef, useState } from 'react';
import { shownName } from '../data/artists';
import type { OwnedCd } from '../lib/cdStore';
import type { DiscList } from '../lib/discList';
import { stillWater, type WaterState } from '../lib/water';
import type { MusicProject } from '../types/music';
import { bringToFront, CaseStage } from './CaseStage';
import { DiscName } from './DiscName';
import { DiscWater } from './DiscPlayer';
import { DiscSearch } from './DiscSearch';
import { NewDisc, type FreshDisc } from './NewDisc';
import { copyText } from '../utils/cdCodes';

interface DiscsViewProps {
  list: DiscList;
  /** The disc in the address, if there is one: it comes first */
  startId?: string;
  /** Everything about the disc in front, under its CD (OpenDisc) */
  page: (disc: MusicProject) => React.ReactNode;
  /** Another disc came to the front */
  onFront: (disc: MusicProject) => void;
  priceOf: (disc: MusicProject) => number;
  /** The person's copy of a disc */
  cdOf: (disc: MusicProject) => OwnedCd | undefined;
  /** The disc a code has just opened */
  fresh?: FreshDisc;
  onFresh: (step: FreshDisc['step']) => void;
  /** CDs of the person whose disc is not in the app now */
  missing: OwnedCd[];
  onOpenArtist: (artistName: string) => void;
  /** Opened by the magnifier at the top (TopNav) */
  isSearching: boolean;
  onCloseSearch: () => void;
}

/** The draw that was already shown: until another, the list opens on the disc the person was on */
let opened = -1;

/**
 * The discs: each CD in its case over the water, going around with no end, the person's first, and under the one in front
 * its songs, always there. The ones the person does not have are in their plastic. One screen: nothing opens or closes.
 */
export const DiscsView: React.FC<DiscsViewProps> = ({
  list, startId, page, onFront, priceOf, cdOf, fresh, onFresh, missing, onOpenArtist, isSearching, onCloseSearch,
}) => {
  const { discs, isMine, places, draw } = list;
  // After a new draw it opens on the first disc, and the person's may arrive a moment later: until a hand touches the screen, it is the first that counts.
  // From then on the disc in front stays there, whatever comes around it
  const start = useRef({ waits: opened !== draw, id: undefined as string | undefined });
  if (startId) start.current.waits = false;
  if (start.current.waits) start.current.id = discs[0]?.id;
  const first = start.current.id;
  const hasDiscs = discs.length > 0;
  useEffect(() => {
    if (hasDiscs) opened = draw;
  }, [draw, hasDiscs]);

  const water = useRef<WaterState>(stillWater());
  /** "Abrir sem puxar" */
  const [isPulled, setIsPulled] = useState(false);
  return (
    // One thing lit at a time: the CD. The bars at the top and at the foot step back (index.css)
    <div data-calm onPointerDownCapture={() => (start.current.waits = false)}>
      {hasDiscs ? (
        <CaseStage
          key={first}
          discs={discs}
          screen="discs"
          startId={startId ?? first}
          places={places}
          isMine={isMine}
          priceOf={priceOf}
          wrappedId={fresh?.step === 'wrapped' ? fresh.id : undefined}
          isPulled={isPulled}
          onUnwrapped={() => onFresh('mine')}
          water={water}
          onFront={(disc) => {
            start.current.waits = false;
            // Whoever passes on has already seen that it is theirs
            if (fresh && fresh.step !== 'open' && fresh.id !== disc.id) onFresh('open');
            onFront(disc);
          }}
        >
          {(disc, index, shore) => {
            const place = places.find((p) => p.includes(index)) ?? [index];
            const next = discs[place[(place.indexOf(index) + 1) % place.length]];
            const cd = cdOf(disc);
            if (fresh?.id === disc.id && fresh.step !== 'open')
              return (
                <NewDisc
                  disc={disc}
                  cd={cd}
                  step={fresh.step}
                  onPull={() => setIsPulled(true)}
                  onOpen={() => onFresh('open')}
                  onOpenArtist={() => onOpenArtist(disc.artistName)}
                />
              );
            return (
              <>
                <DiscWater key={`water ${disc.id}`} disc={disc} water={water} shore={shore} />
                <DiscName
                  disc={disc}
                  onOpenArtist={() => onOpenArtist(disc.artistName)}
                  copy={cd && copyText(cd)}
                  others={place.length - 1}
                  onOther={() => bringToFront('discs', next.id)}
                />
                {/* Each disc has its own page, hence the key; the music does not stop with it (src/lib/player.ts) */}
                <React.Fragment key={disc.id}>{page(disc)}</React.Fragment>
              </>
            );
          }}
        </CaseStage>
      ) : (
        <>
          <h1 className="pt-3 text-3xl font-bold text-ink">Discos</h1>
          {missing.length === 0 && <p className="py-20 text-center text-muted">Os primeiros discos estão chegando.</p>}
        </>
      )}
      {missing.length > 0 && (
        <ul className="mt-10 mx-auto max-w-sm space-y-3 text-center">
          {missing.map((cd) => (
            <li key={cd.projectId}>
              <p className="font-bold text-ink">{cd.projectTitle}</p>
              <p className="text-[15px] text-muted">{shownName(cd.artistName)} · página fora do ar neste momento</p>
            </li>
          ))}
        </ul>
      )}
      {isSearching && (
        <DiscSearch
          discs={discs}
          isMine={isMine}
          onPick={(disc) => {
            onCloseSearch();
            bringToFront('discs', disc.id);
          }}
          onClose={onCloseSearch}
        />
      )}
    </div>
  );
};
