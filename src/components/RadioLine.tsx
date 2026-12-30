import React, { useEffect, useRef, useState } from 'react';
import { formatDuration } from '../utils/duration';
import { createSpectrum, loadSong, type Spectrum } from '../utils/spectrum';

interface RadioLineProps {
  audio: React.RefObject<HTMLAudioElement | null>;
  src: string;
  /** The song after this one, read early so its bars are ready on time */
  nextSrc?: string;
  playing: boolean;
  /** The person has started listening; before that the display is off */
  on: boolean;
  time: number;
  length: number;
  onSeek: (seconds: number) => void;
  /** Receives how strong the lows are now (0 to 1), for the light behind the case */
  pulse: React.RefObject<number>;
}

/** The display's little blocks, in px */
const PITCH = 10;
const BLOCK = { width: 7, height: 4, gap: 2 };
/** What is still to play is this faint, and the light fades between the two over a few bars */
const AHEAD = 0.42;
const FADE = 3;
/** A bar that rises comes out of the black: its light is only full this many blocks up */
const DAWN = 3;
/** Blocks above the bottom row at full strength */
const ROWS = 6;
/** How fast a bar falls, and its peak after resting on top, in heights per second */
const FALL = 2.6;
/** When the song is paused they sink slower, while the light goes out in this many seconds */
const SINK = 0.7;
const GOODBYE = 1.4;
const PEAK_FALL = 0.7;
const PEAK_REST = 0.35;

/**
 * The song on a small display, like the car radios of the 2000s: the bars rise with
 * the music, lit where it has already played and faint ahead. Paused, they sink and fade away;
 * before the first song, it is off.
 * A hidden slider on top of it takes the finger and the keyboard.
 */
export const RadioLine: React.FC<RadioLineProps> = ({ audio, src, nextSrc, playing, on, time, length, onSeek, pulse }) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const spectrum = useRef<Spectrum | null>(null);
  const [width, setWidth] = useState(0);
  /** The file could not be read: a still row of blocks shows how far along the song is */
  const [plain, setPlain] = useState(false);
  const [ready, setReady] = useState(false);
  const bars = Math.floor((width + PITCH - BLOCK.width) / PITCH);
  /** Pulling the song's place while it is paused lights the bars until this moment */
  const litUntil = useRef(0);
  const shine = useRef(0);
  const levels = useRef<{ level: number; peak: number; rest: number }[]>([]);

  useEffect(() => {
    spectrum.current = null;
    setReady(false);
    setPlain(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, [src, bars]);
  useEffect(() => {
    // The file is only read for songs that really play
    if (!playing || !bars) return;
    let current = true;
    void loadSong(src).then((song) => {
      if (!current) return;
      if (!song) return setPlain(true);
      spectrum.current ??= createSpectrum(song.samples, song.rate, bars);
      setReady(true);
      if (nextSrc) void loadSong(nextSrc);
    });
    return () => {
      current = false;
    };
  }, [src, nextSrc, playing, bars]);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const resize = new ResizeObserver(() => setWidth(el.clientWidth));
    resize.observe(el);
    return () => {
      resize.disconnect();
      pulse.current = 0;
    };
  }, [pulse]);

  useEffect(() => {
    const el = canvas.current;
    const pen = el?.getContext('2d');
    if (!el || !pen || !bars) return;
    const height = el.clientHeight;
    const sharp = Math.min(3, window.devicePixelRatio || 1);
    el.width = Math.round(width * sharp);
    el.height = Math.round(height * sharp);
    pen.scale(sharp, sharp);
    const colours = getComputedStyle(el);
    const [deep, middle, light] = ['action', 'athos-400', 'athos-200'].map((name) => colours.getPropertyValue(`--color-${name}`));
    // The blocks fill the whole width, whatever it is
    const pitch = (width - BLOCK.width) / Math.max(1, bars - 1);
    const floor = height - 12;
    // The bars go from the logo's blue at the bottom to almost white at the top
    const glow = pen.createLinearGradient(0, floor, 0, floor - ROWS * (BLOCK.height + BLOCK.gap));
    glow.addColorStop(0, deep);
    glow.addColorStop(0.55, middle);
    glow.addColorStop(1, light);
    const block = (bar: number, row: number) =>
      pen.fillRect(bar * pitch, floor - row * (BLOCK.height + BLOCK.gap), BLOCK.width, BLOCK.height);
    let request = 0;
    let before = performance.now();

    const draw = (now: number) => {
      const dt = Math.min((now - before) / 1000, 0.05);
      before = now;
      const at = audio.current?.currentTime ?? time;
      const active = playing || now < litUntil.current;
      const sound = active && !plain ? spectrum.current?.at(at) : undefined;
      // While the song is still being read, a low wave crosses the display, like a radio tuning in
      const tuning = active && !plain && !sound ? ((now / 1200) % 1) * (bars + 14) - 7 : null;
      shine.current = plain || active ? 1 : Math.max(0, shine.current - dt / GOODBYE);
      // From before the first bar to after the last, so both ends are fully dark and fully lit
      const gone = Math.min(1, at / (length || 1)) * (bars + FADE);
      pen.clearRect(0, 0, width, height);
      let lows = 0;
      for (let i = 0; i < bars; i++) {
        const b = (levels.current[i] ??= { level: 0, peak: 0, rest: 0 });
        const to = sound?.[i] ?? (tuning === null ? 0 : 0.42 * Math.exp(-(((i - tuning) / 3) ** 2)));
        b.level = to > b.level ? b.level + (to - b.level) * (1 - Math.exp(-30 * dt)) : Math.max(to, b.level - (active ? FALL : SINK) * dt);
        if (b.level >= b.peak) {
          b.peak = b.level;
          b.rest = PEAK_REST;
        } else if ((b.rest -= dt) < 0) b.peak = Math.max(0, b.peak - PEAK_FALL * dt);
        if (playing && i < bars / 5) lows += b.level / Math.ceil(bars / 5);

        const lit = b.level * ROWS;
        const top = Math.round(b.peak * ROWS);
        const past = Math.min(1, Math.max(0, (gone - i) / FADE));
        const power = (AHEAD + (1 - AHEAD) * past) * shine.current;
        pen.fillStyle = glow;
        for (let row = 0; row < lit + 1; row++) {
          const dark = plain ? 0 : 0.85 * Math.max(0, 1 - row / DAWN);
          // The highest block lights up little by little, instead of blinking
          pen.globalAlpha = power * (1 - dark) * (plain ? 1 : Math.min(1, lit + 1 - row, lit));
          block(i, row);
        }
        pen.globalAlpha = power * Math.min(1, b.peak * ROWS);
        pen.fillStyle = light;
        if (top > lit) block(i, top);
      }
      pulse.current = lows;
      // Once the bars are gone there is nothing to redraw
      if (active || (!plain && shine.current > 0)) request = requestAnimationFrame(draw);
    };
    draw(before);
    return () => cancelAnimationFrame(request);
    // While it plays the song's own clock moves the row; `time` matters when someone pulls it at rest
  }, [audio, playing, plain, ready, width, bars, length, pulse, playing ? 0 : time]);

  return (
    <div className="relative h-14 mt-2 rounded-xl has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-athos-300">
      <canvas ref={canvas} aria-hidden className="absolute inset-0 w-full h-full" />
      <input
        type="range"
        min={0}
        max={length || 1}
        step={1}
        value={Math.min(time, length)}
        disabled={!on}
        onChange={(e) => {
          litUntil.current = performance.now() + 900;
          onSeek(Number(e.target.value));
        }}
        aria-label="Ponto da música"
        aria-valuetext={`${formatDuration(time)} de ${formatDuration(length)}`}
        className="tn1-line absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-default"
      />
    </div>
  );
};
