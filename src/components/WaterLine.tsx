import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { formatDuration } from '../utils/duration';
import { loadCoverLights } from '../utils/coverLight';
import { barsAt, loadBars } from '../utils/songBars';
import { isWaking } from '../lib/useQuiet';
import { touchWater, type WaterState } from '../lib/water';

interface WaterLineProps {
  /** The exact place in the song now, in seconds */
  clock: () => number;
  /** File with the song's bars; without it the water only moves by itself */
  src?: string;
  /** The disc's cover, which gives its colours to the light on the water */
  cover: string;
  playing: boolean;
  /** The person has started listening; before that the water is dark */
  on: boolean;
  time: number;
  length: number;
  onSeek: (seconds: number) => void;
  /** Pauses, or goes on */
  onToggle: () => void;
  /** To the next song; false when there is none */
  onNext: () => boolean;
  /** What the water under the case follows (src/lib/water.ts) */
  water: React.RefObject<WaterState>;
  /** Its place on the page, in front of the case (CaseStage) */
  shore: HTMLElement | null;
}

/** The low half of the sound, which is what moves water */
const POINTS = 15;
const LOW = 7;
const RISE = 9;
const FALL = 2.6;
/** Only what jumps above the last moments of the song is a peak: how long it remembers, in seconds, and where a peak begins and is whole */
const MEMORY = 1.6;
const PEAK = [0.04, 0.28];
/** When the song changes the light goes back over the water like a tide, in this many seconds: at least, and more for all the way */
const TIDE = [0.4, 1.6];
/** The mirror lights up in this many seconds, and goes out more slowly */
const HELLO = 0.8;
const GOODBYE = 1.4;
/** The finger has to go this far to pull the song: less is only a touch on the water */
const PULL = 8;
/** And leaves a new ring at every so many pixels */
const WAKE = 26;
/** Two touches within this many milliseconds are one double touch */
const DOUBLE = 420;

/**
 * The water in front of the case, for the hand and the ear: it tells the scene how the music sounds and where it is.
 * Pulling sideways anywhere on it moves the song, from where it is, as the finger moves; a touch pauses, or goes on, and two
 * quick ones pass to the next song. The first touch acts at once, without waiting for a second. The page still scrolls over it.
 * The keyboard and the screen readers have a slider, which the finger does not touch, and the buttons of the page.
 */
export const WaterLine: React.FC<WaterLineProps> = ({ clock, src, cover, playing, on, time, length, onSeek, onToggle, onNext, water, shore }) => {
  const pad = useRef<HTMLDivElement>(null);
  const [song, setSong] = useState<Uint8Array | null>(null);
  const [colours, setColours] = useState<Float32Array | null>(null);
  const [pulling, setPulling] = useState(false);
  const grab = useRef<{ x: number; y: number; from: number; wake: number; at: number; moved: boolean; waking: boolean } | null>(null);
  /** The touch that has just ended, until its click arrives */
  const ended = useRef<typeof grab.current>(null);
  /** The touch before: when it began, and whether it paused the song or made it go on */
  const tapped = useRef({ at: -Infinity, turned: false });
  const part = Math.min(1, Math.max(0, time / (length || 1)));

  useEffect(() => {
    setSong(null);
    // The file is only read for songs that really play
    if (!playing || !src) return;
    let current = true;
    void loadBars(src).then((read) => current && setSong(read));
    return () => {
      current = false;
    };
  }, [src, playing]);
  useEffect(() => {
    if (!on) return;
    let current = true;
    void loadCoverLights(cover).then((read) => current && setColours(read));
    return () => {
      current = false;
    };
  }, [cover, on]);

  useEffect(() => {
    const state = water.current;
    state.pad = pad.current;
    return () => {
      if (state.pad === pad.current) state.pad = null;
      state.bass = state.level = 0;
    };
  }, [water, shore]);

  /** What the last moments sounded like */
  const usual = useRef(0);
  /** How far the light still is from the song's place, and since when it is on its way there */
  const tide = useRef({ aim: -1, from: 0, age: 0 });
  useEffect(() => {
    const state = water.current;
    let request = 0;
    let before = performance.now();
    const step = (now: number) => {
      const dt = Math.min((now - before) / 1000, 0.05);
      before = now;
      const at = playing ? clock() : time;
      const sound = playing && song ? barsAt(song, at, POINTS) : undefined;
      const mean = (count: number) => (sound ? sound.slice(0, count).reduce((sum, v) => sum + v, 0) / count : 0);
      const low = mean(LOW);
      usual.current += (low - usual.current) * (1 - Math.exp(-dt / MEMORY));
      const peak = Math.min(1, Math.max(0, (low - usual.current - PEAK[0]) / (PEAK[1] - PEAK[0])));
      const to = Math.min(1, peak + low * 0.25);
      state.level += (to - state.level) * (1 - Math.exp(-(to > state.level ? RISE : FALL) * dt));
      state.bass = mean(5);
      const aim = Math.min(1, Math.max(0, at / (length || 1)));
      const flow = tide.current;
      // Under the finger the light is where the finger puts it
      if (grab.current?.moved) flow.from = 0;
      else if (Math.abs(aim - flow.aim) > 0.02) {
        flow.from = state.played - aim;
        flow.age = 0;
      }
      flow.aim = aim;
      flow.age += dt;
      const gone = Math.min(1, flow.age / (TIDE[0] + TIDE[1] * Math.abs(flow.from)));
      if (gone === 1) flow.from = 0;
      state.played = aim + flow.from * (1 - gone * gone * (3 - 2 * gone));
      state.lamp = playing && colours ? Math.min(1, state.lamp + dt / HELLO) : Math.max(0, state.lamp - dt / GOODBYE);
      const mark = on && colours ? (playing ? 1 : 0.5) : 0;
      state.mark += Math.max(-dt / 0.6, Math.min(dt / 0.6, mark - state.mark));
      if (colours) state.cover = colours;
      // At rest nothing changes: this starts over when something does
      if (playing || flow.from || state.lamp > 0 || state.level > 0.004 || Math.abs(state.mark - mark) > 0.001) request = requestAnimationFrame(step);
    };
    step(before);
    return () => cancelAnimationFrame(request);
    // While it plays the song's own clock moves the light; `time` matters when someone pulls it at rest
  }, [clock, song, colours, on, playing, length, water, playing ? 0 : time]);

  const letGo = () => {
    grab.current = null;
    setPulling(false);
  };
  const tap = (at: number, waking: boolean) => {
    if (!on) return;
    const { at: before, turned } = tapped.current;
    if (at - before < DOUBLE) {
      tapped.current = { at: -Infinity, turned: false };
      // After the last song there is nothing: the first touch is undone
      if (!onNext() && turned) onToggle();
      return;
    }
    // The touch that only brings the page back presses nothing
    tapped.current = { at, turned: !waking };
    if (!waking) onToggle();
  };
  if (!shore) return null;
  return createPortal(
    <div
      className={`water-pad ${pulling ? 'cursor-grabbing' : on ? 'cursor-pointer' : ''}`}
      onPointerDown={(e) => {
        if (e.button || !e.isPrimary) return;
        grab.current = { x: e.clientX, y: e.clientY, from: time, wake: e.clientX, at: e.timeStamp, moved: false, waking: isWaking(e.nativeEvent) };
        e.currentTarget.setPointerCapture(e.pointerId);
        touchWater(water.current, e.clientX, e.clientY, 1);
      }}
      onPointerMove={(e) => {
        const held = grab.current;
        if (!held || !e.isPrimary) return;
        if (Math.hypot(e.clientX - held.x, e.clientY - held.y) > PULL) held.moved = true;
        if (Math.abs(e.clientX - held.wake) > WAKE) {
          held.wake = e.clientX;
          touchWater(water.current, e.clientX, e.clientY, 0.55);
        }
        const by = e.clientX - held.x;
        if (!on || (!pulling && Math.abs(by) < PULL)) return;
        if (!pulling) setPulling(true);
        onSeek(Math.min(length, Math.max(0, held.from + (by / (pad.current?.clientWidth || 1)) * length)));
      }}
      onPointerUp={(e) => {
        if (!e.isPrimary) return;
        ended.current = grab.current;
        letGo();
      }}
      onPointerCancel={letGo}
      // On the click, and not as the finger leaves: it is what lets an iPhone start the sound
      onClick={() => {
        const held = ended.current;
        ended.current = null;
        if (held && !held.moved) tap(held.at, held.waking);
      }}
    >
      {/* From the song's beginning to its end */}
      <div ref={pad} className="water-line__way">
        <input
          type="range"
          min={0}
          max={length || 1}
          step={1}
          value={Math.min(time, length)}
          disabled={!on}
          onChange={(e) => onSeek(Number(e.target.value))}
          aria-label="Ponto da música"
          aria-valuetext={`${formatDuration(time)} de ${formatDuration(length)}`}
          className="absolute inset-0 w-full h-full opacity-0 pointer-events-none"
        />
        {/* Only where there is no water: a device without 3D, or a phone on its side */}
        {on && (
          <span aria-hidden className="water-line__plain">
            <span style={{ transform: `scaleX(${part})` }} />
          </span>
        )}
        <span
          aria-hidden
          style={{ left: `clamp(1.5rem, ${part * 100}%, 100% - 1.5rem)` }}
          className={`water-line__time ${pulling ? '' : 'opacity-0'}`}
        >
          {formatDuration(time)}
        </span>
      </div>
    </div>,
    shore
  );
};
