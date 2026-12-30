import React, { useEffect, useRef, useState } from 'react';
import type { CaseScene } from '../lib/caseScene';
import type { MusicProject } from '../types/music';
import { DiscCover } from './DiscCover';

interface CaseStageProps {
  discs: MusicProject[];
  /** Which screen this is: each one remembers the disc the person was on */
  screen: 'shop' | 'library' | 'disc';
  /** Comes to the front first, instead of the one remembered */
  startId?: string;
  /** How strong the music's lows are now (0 to 1), for the light behind the case */
  pulse?: React.RefObject<number>;
  /** Everything about the disc in front, shown under the cases; `spin` turns its case once */
  children: (disc: MusicProject, index: number, spin: () => void) => React.ReactNode;
}

const lastSeen: Partial<Record<CaseStageProps['screen'], string>> = {};

/** CDs in their acrylic cases, in 3D: pull sideways to pass them, touch one to turn it. */
export const CaseStage: React.FC<CaseStageProps> = ({ discs, screen, startId, pulse, children }) => {
  const stage = useRef<HTMLDivElement>(null);
  const scene = useRef<CaseScene | null>(null);
  const [front, setFront] = useState(() => {
    const wanted = startId ?? lastSeen[screen];
    return Math.max(0, discs.findIndex((d) => d.id === wanted));
  });
  const [away, setAway] = useState(false);
  /** The plain cover holds the place until the 3D is ready, and stays when the device has none */
  const [state, setState] = useState<'loading' | 'ready' | 'flat'>('loading');
  const index = Math.min(front, discs.length - 1);
  const disc = discs[index];

  const shown = useRef(disc.id);
  shown.current = disc.id;
  useEffect(() => {
    lastSeen[screen] = disc.id;
  }, [screen, disc.id]);

  /** The disc asked for may arrive after the screen opens (its cover is still coming) */
  const awaited = useRef(startId && disc.id !== startId ? startId : undefined);
  const ids = discs.map((d) => d.id).join();
  useEffect(() => {
    let current = true;
    if (awaited.current && discs.some((d) => d.id === awaited.current)) {
      shown.current = awaited.current;
      awaited.current = undefined;
    }
    // More discs may arrive after the screen opened: stay on the one in front
    const start = Math.max(0, discs[index]?.id === shown.current ? index : discs.findIndex((d) => d.id === shown.current));
    setFront(start);
    setState('loading');
    import('../lib/caseScene')
      .then(({ createCaseScene }) => {
        if (!current || !stage.current) return;
        scene.current = createCaseScene(
          stage.current,
          discs.map((d) => ({ cover: d.coverArt, back: d.artwork?.backCover, tint: d.accentColor })),
          {
            start,
            intro: true,
            bass: () => pulse?.current ?? 0,
            onFront: setFront,
            onAway: setAway,
            onReady: () => current && setState('ready'),
          }
        );
      })
      .catch(() => current && setState('flat'));
    return () => {
      current = false;
      scene.current?.dispose();
      scene.current = null;
    };
  }, [ids]);

  return (
    <div className="tn1-discs">
      <div className="tn1-discs__top">
        {discs.length > 1 && (
          <p className="text-center text-sm text-muted tabular-nums">
            {index + 1} de {discs.length}
          </p>
        )}
        {state === 'flat' ? (
          <div className="pb-4">
            <div className="max-w-xs mx-auto">
              <DiscCover key={index} project={disc} />
            </div>
            {discs.length > 1 && (
              <div className="mt-4 flex justify-center gap-3">
                {([['Anterior', -1], ['Próximo', 1]] as const).map(([label, by]) => (
                  <button
                    key={label}
                    onClick={() => setFront(index + by)}
                    disabled={!discs[index + by]}
                    className="min-h-[44px] px-5 rounded-2xl bg-control hover:bg-control-hover text-ink disabled:opacity-40"
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div
            ref={stage}
            tabIndex={0}
            role="group"
            aria-label={
              discs.length > 1
                ? 'Discos. Setas para passar, Enter para virar a caixinha.'
                : `${disc.title}. Enter para virar a caixinha.`
            }
            className={`tn1-stage ${state === 'ready' ? 'is-ready' : ''}`}
          >
            <img src={disc.coverArt} alt="" className="tn1-stage__cover" />
          </div>
        )}
      </div>
      <div className={`tn1-discs__page transition-opacity duration-200 ${away ? 'opacity-0' : ''}`}>
        {children(disc, index, () => scene.current?.spin())}
      </div>
    </div>
  );
};
