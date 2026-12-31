import React, { useEffect, useRef, useState } from 'react';
import { formatDuration } from '../utils/duration';
import { barsAt, loadBars } from '../utils/songBars';
import { GROOVES, grooveLight, type GrooveLight } from '../lib/grooveLight';
import { windowEye } from '../lib/windowEye';

interface RadioLineProps {
  /** The exact place in the song now, in seconds */
  clock: () => number;
  /** File with the song's bars; without it the threads lie still and only the light moves */
  src?: string;
  playing: boolean;
  /** The person has started listening; before that the display is off */
  on: boolean;
  time: number;
  length: number;
  onSeek: (seconds: number) => void;
  /** Receives how strong the lows are now (0 to 1), for the light behind the case */
  pulse: React.RefObject<number>;
}

/** How much of the sound passes from one groove to the one behind in a second */
const FLOW = 11;
/** Points of sound along each groove, drawn as one soft curve */
const POINTS = 15;
/** Slow to rise and slower to fall: it breathes with the music, instead of jumping */
const RISE = 9;
const FALL = 2.6;
/** Only what jumps above the last moments of the song is a peak: how long it remembers, in seconds, and where a peak begins and is whole */
const MEMORY = 1.6;
const PEAK = [0.1, 0.4];
/** How fast the swell runs along the grooves, in radians per second */
const SWELL = 1.5;
/** Paused, the light goes out in this many seconds */
const GOODBYE = 1.4;
/**
 * The song on a stage: the roof of the bar under it (Faixas, Informações), which never moves, is lit up to where the song is,
 * with a soft glow there. It is all fine lines, the grooves of the disc; they lie still and rise only with
 * the peaks of the music, most in the middle, each one passing them on to the next, towards the edges. All of it leans a little with the cases.
 * Paused, the waves lie down and the stage still shows the place; before the first song it is not lit.
 * For who asked for less movement, or without the song's bars, only the light of the stage moves.
 * A hidden slider on top of it takes the finger and the keyboard.
 */
export const RadioLine: React.FC<RadioLineProps> = ({ clock, src, playing, on, time, length, onSeek, pulse }) => {
  const host = useRef<HTMLDivElement>(null);
  const [light, setLight] = useState<GrooveLight | null>(null);
  /** How many times the phone took the drawing away */
  const [losses, setLosses] = useState(0);
  const song = useRef<Uint8Array | null>(null);
  const [width, setWidth] = useState(0);
  const [plain, setPlain] = useState(false);
  const [ready, setReady] = useState(false);
  const shine = useRef(0);
  /** The sound in each groove, from the middle of the stage to its edges */
  const grooves = useRef(Array.from({ length: GROOVES }, () => new Float32Array(POINTS)));
  /** What the last moments sounded like, at each point */
  const usual = useRef(new Float32Array(POINTS));
  const lamp = useRef(0);
  const lean = useRef({ x: 0, y: 0 });
  /** Where the swell is: it only runs with the music */
  const tide = useRef(0);

  useEffect(() => {
    song.current = null;
    setReady(false);
    setPlain(!src || window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, [src]);
  useEffect(() => {
    // The file is only read for songs that really play
    if (!playing || !src) return;
    let current = true;
    void loadBars(src).then((read) => {
      if (!current) return;
      if (!read) return setPlain(true);
      song.current = read;
      setReady(true);
    });
    return () => {
      current = false;
    };
  }, [src, playing]);

  useEffect(() => {
    const el = host.current!;
    const drawing = grooveLight(el, () => setLosses((n) => n + 1));
    setLight(drawing?.light ?? null);
    const resize = new ResizeObserver(() => setWidth(el.clientWidth));
    resize.observe(el);
    return () => {
      resize.disconnect();
      drawing?.release();
      pulse.current = 0;
    };
  }, [pulse, losses]);

  useEffect(() => {
    if (!light || !width) return;
    light.size(width, host.current!.clientHeight);
    const soft = (t: number) => t * t * (3 - 2 * t);
    let request = 0;
    let before = performance.now();

    /** The height of a groove's wave, from 0 to 1, at a place along the bar */
    const wave = (levels: Float32Array, along: number) => {
      const at = Math.min(1, Math.max(0, along)) * (POINTS - 1);
      const i = Math.min(POINTS - 2, Math.floor(at));
      const t = at - i;
      const level = (j: number) => levels[Math.min(POINTS - 1, Math.max(0, j))];
      // A B-spline: it never turns sharply, not even its slope
      return (
        (level(i - 1) * (1 - t) ** 3 +
          level(i) * (3 * t ** 3 - 6 * t ** 2 + 4) +
          level(i + 1) * (-3 * t ** 3 + 3 * t ** 2 + 3 * t + 1) +
          level(i + 2) * t ** 3) /
        6
      );
    };
    /** The swell runs along each groove and reaches the ones around it a little later */
    const rise = (g: number, along: number) => {
      // Both ends lie on the stage
      const calm = soft(Math.min(1, Math.min(along, 1 - along) / 0.16));
      const run = along * 7 - tide.current + g * 0.2;
      return calm * wave(grooves.current[g], along) * (1 + 0.28 * Math.sin(run) + 0.1 * Math.sin(run * 1.7));
    };

    const draw = (now: number) => {
      const dt = Math.min((now - before) / 1000, 0.05);
      before = now;
      const at = playing ? clock() : time;
      // Paused, pulling the song's place only moves the light of the stage
      const sound = playing && !plain && song.current ? barsAt(song.current, at, POINTS) : undefined;
      shine.current = playing || (plain && on) ? Math.min(1, shine.current + dt / 0.4) : Math.max(0, shine.current - dt / GOODBYE);
      const lit = on ? 0.55 + 0.45 * shine.current : 0;
      lamp.current += Math.max(-dt / 0.4, Math.min(dt / 0.4, lit - lamp.current));
      if (!plain) tide.current += dt * SWELL * shine.current;
      const [first, ...behind] = grooves.current;
      let lows = 0;
      for (let i = 0; i < POINTS; i++) {
        // Each point leans on its neighbours, so the curve has no teeth
        const level = sound ? (sound[Math.max(0, i - 1)] + 2 * sound[i] + sound[Math.min(POINTS - 1, i + 1)]) / 4 : 0;
        usual.current[i] += (level - usual.current[i]) * (1 - Math.exp(-dt / MEMORY));
        const to = Math.min(1, Math.max(0, (level - usual.current[i] - PEAK[0]) / (PEAK[1] - PEAK[0])));
        first[i] += (to - first[i]) * (1 - Math.exp(-(to > first[i] ? RISE : FALL) * dt));
        if (playing && i < 5) lows += (sound?.[i] ?? 0) / 5;
      }
      behind.forEach((groove, g) => {
        for (let i = 0; i < POINTS; i++) groove[i] += (grooves.current[g][i] - groove[i]) * (1 - Math.exp(-FLOW * dt));
      });
      const follow = plain ? 0 : 1 - Math.exp(-5 * dt);
      lean.current.x += (windowEye.x - lean.current.x) * follow;
      lean.current.y += (windowEye.y - lean.current.y) * follow;

      light.draw({ rise, played: Math.min(1, Math.max(0, at / (length || 1))), shine: shine.current, lamp: lamp.current, lean: lean.current });
      pulse.current = lows;
      request = requestAnimationFrame(next);
    };
    /** At rest there is nothing to draw again, unless the person moves */
    const next = (now: number) => {
      const { x, y } = lean.current;
      const moving = !plain && Math.abs(windowEye.x - x) + Math.abs(windowEye.y - y) > 0.002;
      const settled =
        shine.current === (plain && on ? 1 : 0) &&
        Math.abs(lamp.current - (on ? 0.55 + 0.45 * shine.current : 0)) < 0.001 && grooves.current[GROOVES - 1].every((level) => level < 0.004);
      if (playing || moving || !settled) draw(now);
      else request = requestAnimationFrame(next);
    };
    draw(before);
    return () => cancelAnimationFrame(request);
    // While it plays the song's own clock moves the light; `time` matters when someone pulls it at rest
  }, [clock, light, on, playing, plain, ready, width, length, pulse, playing ? 0 : time]);

  return (
    <div ref={host} className="relative z-10 mt-4 h-16 rounded-xl has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-athos-300">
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
        className="tn1-line absolute top-0 inset-x-0 w-full h-[calc(100%-4px)] opacity-0 cursor-pointer disabled:cursor-default"
      />
    </div>
  );
};
