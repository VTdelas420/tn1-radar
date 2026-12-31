import '../../src/index.css';
import { createCaseScene } from '../../src/lib/caseScene';
import { TN1_DISCS, LIBRARY_SAMPLE_IDS } from '../../src/data/tn1Discs';
import { shownName } from '../../src/data/artists';
import { loadCoverLights } from '../../src/utils/coverLight';
import { BARS, FRAMES_PER_SECOND, barsAt, loadBars } from '../../src/utils/songBars';
import { formatDuration } from '../../src/utils/duration';
import { COLS, INNER, ROWS, SPIN, createDisc } from './disc.js';

const $ = (s) => document.querySelector(s);
const discs = LIBRARY_SAMPLE_IDS.map((id) => TN1_DISCS.find((d) => d.id === id));
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const stage = $('.tn1-stage');
const pad = $('#pad');
const surface = createDisc($('#disc'));

/* ---- Each disc: where its songs begin, its colours, and how loud each moment is ---- */
const albums = discs.map((disc) => {
  const starts = [0];
  disc.tracks.forEach((t) => starts.push(starts.at(-1) + t.durationSec));
  const total = starts.at(-1);
  const cuts = new Float32Array(16);
  starts.forEach((s, i) => (cuts[i] = s / total));
  return { disc, starts, total, cuts, at: 0 };
});
const ready = (album) =>
  (album.ready ??= (async () => {
    const [tones, bars, file] = await Promise.all([
      loadCoverLights(album.disc.coverArt),
      Promise.all(album.disc.tracks.map((t) => (t.bars ? loadBars(t.bars) : null))),
      fetch(album.disc.coverArt).then((r) => r.blob()),
    ]);
    album.tones = tones;
    album.bars = bars;
    album.cover = await createImageBitmap(file, { resizeWidth: 256, resizeHeight: 256, resizeQuality: 'high' });
    const loud = new Float32Array(2048);
    for (let i = 0; i < loud.length; i++) {
      const sec = (i / loud.length) * album.total;
      const s = songAt(album, sec);
      const song = bars[s];
      if (!song) continue;
      const from = Math.floor((sec - album.starts[s]) * FRAMES_PER_SECOND) * BARS;
      let sum = 0;
      for (let k = 0; k < BARS * 8; k++) sum += song[from + k] ?? 0;
      loud[i] = sum / (BARS * 8);
    }
    const sorted = [...loud].sort((a, b) => a - b);
    const [low, high] = [sorted[100], sorted[1980]];
    album.loud = Uint8Array.from(loud, (v) => 255 * Math.min(1, Math.max(0, (v - low) / (high - low || 1))));
  })());
const songAt = (album, sec) => {
  let i = 0;
  while (i < album.disc.tracks.length - 1 && sec >= album.starts[i + 1]) i++;
  return i;
};

/* ---- Sound ---- */
const audio = new Audio();
audio.preload = 'auto';
let playing = null; // the album in the speaker
let song = -1;
let shown = albums[0];
const place = (album, sec, go) => {
  const i = songAt(album, sec);
  const within = Math.max(0, sec - album.starts[i]);
  album.at = sec;
  if (playing !== album || song !== i) {
    playing = album;
    song = i;
    audio.src = album.disc.tracks[i].audio;
    if (within > 0.2) audio.addEventListener('loadedmetadata', () => (audio.currentTime = within), { once: true });
  } else audio.currentTime = within;
  if (go) void audio.play().catch(() => {});
  tell();
};
const now = (album) => (playing === album && !turning && audio.readyState > 0 ? Math.min(album.total, album.starts[song] + audio.currentTime) : album.at);
audio.addEventListener('ended', () => {
  if (song < playing.disc.tracks.length - 1) place(playing, playing.starts[song + 1] + 0.01, true);
  else {
    playing.at = 0;
    playing = null;
    song = -1;
    tell();
  }
});
const on = () => playing === shown && !audio.paused;
const toggle = () => {
  if (on()) audio.pause();
  else if (playing === shown) void audio.play();
  else place(shown, shown.at, true);
};
audio.addEventListener('play', () => tell());
audio.addEventListener('pause', () => {
  if (playing) playing.at = now(playing);
  tell();
});

/* ---- Words ---- */
let words = '';
function tell() {
  const heard = shown.at > 0 || playing === shown;
  const i = songAt(shown, turning ? shown.at : now(shown));
  const title = heard ? shown.disc.tracks[i].title : shown.disc.title;
  const under = heard ? `${shown.disc.title.replace(/\.$/, '.')}  ·  ${shownName(shown.disc.artistName)}` : shownName(shown.disc.artistName);
  if (words !== title + under) {
    words = title + under;
    const name = $('#name');
    name.style.opacity = 0;
    setTimeout(() => {
      name.children[0].textContent = title;
      name.children[1].textContent = under;
      name.style.opacity = 1;
    }, turning ? 60 : 180);
    $('#songs').replaceChildren(
      ...shown.disc.tracks.map((t, n) => {
        const b = document.createElement('button');
        [t.trackNumber, t.title, formatDuration(t.durationSec)].forEach((v) => b.append(Object.assign(document.createElement('span'), { textContent: v })));
        if (heard && n === i) b.setAttribute('aria-current', 'true');
        b.onclick = () => {
          place(shown, shown.starts[n] + 0.01, true);
          document.body.classList.remove('listing');
        };
        return b;
      })
    );
  }
  $('#glyph').classList.toggle('off', on() || turning);
  $('#time').classList.toggle('off', !turning);
  pad.setAttribute('aria-label', on() ? 'Pausar' : 'Tocar');
}
$('#songs-button').onclick = () => document.body.classList.add('listing');
addEventListener('pointerdown', (e) => {
  if (!e.target.closest('#songs, #songs-button')) document.body.classList.remove('listing');
});

/** Left alone with the music, the screen keeps only the disc */
let touched = performance.now();
for (const kind of ['pointerdown', 'pointermove', 'keydown']) addEventListener(kind, () => (touched = performance.now()), { passive: true });

/* ---- The hand: turning the disc walks along its groove; a touch plays and pauses ---- */
let turning = false;
let finger = { x: 0, z: 0, press: 0, down: false, ring: 0 };
let grab = null;
let speed = 0; // turns per second, after the finger leaves
let asked = 0;
const move = (by) => {
  const before = songAt(shown, shown.at);
  const mark = Math.floor((shown.at / shown.total) * SPIN * 12);
  shown.at = Math.min(shown.total - 0.5, Math.max(0, shown.at + (by * shown.total) / SPIN));
  if (songAt(shown, shown.at) !== before) navigator.vibrate?.(14);
  else if (Math.floor((shown.at / shown.total) * SPIN * 12) !== mark) navigator.vibrate?.(3);
  const i = songAt(shown, shown.at);
  $('#time').textContent = formatDuration(shown.at - shown.starts[i]);
  // Within the song the sound follows the hand; another song waits for it to let go
  if (playing === shown && i === song && performance.now() - asked > 140) {
    asked = performance.now();
    audio.currentTime = shown.at - shown.starts[i];
  }
  tell();
};
const release = () => {
  turning = false;
  speed = 0;
  place(shown, shown.at, grab?.was ?? resume);
};
let resume = false;
pad.addEventListener('pointerdown', (e) => {
  pad.setPointerCapture(e.pointerId);
  const [x, z] = surface.under(e.clientX, e.clientY);
  shown.at = now(shown);
  resume = turning ? resume : on();
  speed = 0;
  grab = { angle: Math.atan2(z, x), far: 0, time: performance.now(), x: e.clientX, y: e.clientY, last: performance.now(), was: resume };
  finger = { ...finger, x, z, down: true };
});
pad.addEventListener('pointermove', (e) => {
  const [x, z] = surface.under(e.clientX, e.clientY);
  if (!grab) return;
  finger.x = x;
  finger.z = z;
  grab.far = Math.max(grab.far, Math.hypot(e.clientX - grab.x, e.clientY - grab.y));
  const angle = Math.atan2(z, x);
  let by = angle - grab.angle;
  by -= Math.round(by / (2 * Math.PI)) * 2 * Math.PI;
  if (grab.far < 9) return;
  grab.angle = angle;
  // Too near the middle the angle runs away from the finger
  by *= Math.min(1, Math.hypot(x, z) / 0.35) / (2 * Math.PI);
  turning = true;
  const t = performance.now();
  speed = speed * 0.7 + (by / Math.max(0.004, (t - grab.last) / 1000)) * 0.3;
  grab.last = t;
  move(by);
});
const up = () => {
  if (!grab) return;
  finger.down = false;
  finger.ring = 1;
  const g = grab;
  if (g.far < 9) {
    grab = null;
    if (turning) release();
    else toggle();
  } else {
    if (performance.now() - g.last > 80) speed = 0;
    grab = null;
    if (Math.abs(speed) < 0.15 || still) release();
  }
};
pad.addEventListener('pointerup', up);
pad.addEventListener('pointercancel', up);
pad.addEventListener('keydown', (e) => {
  const by = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5 }[e.key];
  if (by) place(shown, Math.min(shown.total - 1, Math.max(0, now(shown) + by)), on());
  else if (e.key === 'Enter' || e.key === ' ') toggle();
  else return;
  e.preventDefault();
});

/* ---- The light on the disc follows the phone or the mouse ---- */
let aim = 0.5;
let sheen = 0.5;
addEventListener('pointermove', (e) => e.pointerType === 'mouse' && (aim = e.clientX / innerWidth), { passive: true });
addEventListener('deviceorientation', (e) => e.gamma !== null && (aim = 0.5 + Math.max(-1, Math.min(1, e.gamma / 35)) * 0.5));

/* ---- The sound, from the middle of the disc to its edge ---- */
const POINTS = 15;
const usual = new Float32Array(POINTS);
const level = new Float32Array(POINTS);
const ripples = new Float32Array(COLS * ROWS);
let bass = 0;
function hear(dt) {
  const bars = on() && !turning ? shown.bars?.[song] : null;
  const heard = bars ? barsAt(bars, audio.currentTime, POINTS) : null;
  let lows = 0;
  for (let i = 0; i < POINTS; i++) {
    const v = heard ? (heard[Math.max(0, i - 1)] + 2 * heard[i] + heard[Math.min(POINTS - 1, i + 1)]) / 4 : 0;
    usual[i] += (v - usual[i]) * (1 - Math.exp(-dt / 1.6));
    const to = Math.min(1, Math.max(0, (v - usual[i] - 0.06) / 0.34));
    level[i] += (to - level[i]) * (1 - Math.exp(-(to > level[i] ? 13 : 4) * dt));
    if (heard && i < 5) lows += heard[i] / 5;
  }
  bass += (lows - bass) * (1 - Math.exp(-dt * 12));
  const at = (j) => level[Math.min(POINTS - 1, Math.max(0, j))];
  // Mostly one round wave, as on water; each part of the sound only leans it a little
  const whole = level.reduce((a, b) => a + b, 0) / POINTS;
  const flow = Math.min(1, dt * 40);
  for (let r = ROWS - 1; r > 0; r--) for (let c = 0; c < COLS; c++) ripples[r * COLS + c] += (ripples[(r - 1) * COLS + c] - ripples[r * COLS + c]) * flow;
  for (let c = 0; c < COLS; c++) {
    const x = (c / (COLS - 1)) * (POINTS - 1);
    const i = Math.min(POINTS - 2, Math.floor(x));
    const t = x - i;
    const band = (at(i - 1) * (1 - t) ** 3 + at(i) * (3 * t ** 3 - 6 * t ** 2 + 4) + at(i + 1) * (-3 * t ** 3 + 3 * t ** 2 + 3 * t + 1) + at(i + 2) * t ** 3) / 6;
    ripples[c] = Math.min(1, whole * 1.05 + band * 0.32);
  }
}

/* ---- Places ---- */
function layout() {
  const [w, h] = [innerWidth, innerHeight];
  const tall = Math.min(w, h * 0.42);
  document.documentElement.style.setProperty('--stage', `${tall}px`);
  const wide = Math.min((tall * 0.76 * 1.42) / 1.25, w * 0.8);
  const high = (wide * 1.25) / 1.42;
  const foot = 48 + tall / 2 + high / 2;
  const r = Math.min(w * 0.455, h * 0.225, 250);
  const at = { x: w / 2, y: foot + r * surface.reach.back * 0.93, r };
  surface.size(w, h, at, [w / 2 - wide * 0.43, foot, wide * 0.93, high]);
  Object.assign(pad.style, { left: `${at.x - r}px`, width: `${2 * r}px`, top: `${at.y - r * surface.reach.back}px`, height: `${r * (surface.reach.back + surface.reach.front)}px` });
  Object.assign($('#heart').style, { left: `${at.x}px`, top: `${at.y}px` });
  $('#name').style.top = `${at.y + r * surface.reach.front + Math.min(34, h * 0.03)}px`;
}
addEventListener('resize', layout);
layout();

/* ---- The cases ---- */
let born = 0;
const show = (i) => {
  shown = albums[i];
  turning = false;
  born = 0;
  tell();
  const mine = shown;
  void ready(mine).then(() => {
    if (shown !== mine) return;
    surface.loud(mine.loud);
    surface.cover(mine.cover);
    mine.here = true;
  });
};
createCaseScene($('.tn1-stage__scene'), discs.map((d) => ({ cover: d.coverArt, back: d.artwork?.backCover, tint: d.accentColor })), {
  start: 0,
  intro: true,
  bass: () => bass,
  onFront: show,
  onAway: () => {},
  onReady: () => stage.classList.add('is-ready'),
});
show(0);

/* ---- Every moment ---- */
let lit = 0;
let tide = 0;
let last = performance.now();
const plain = new Float32Array(15).fill(0.8);
const tones = new Float32Array(15).fill(0.8);
export const pace = { frames: 0, spent: 0 };
function frame(t) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (t - last) / 1000);
  last = t;
  const start = performance.now();
  if (turning && !grab) {
    // Let go with a push, it goes on for a moment
    speed *= Math.exp(-dt * 3.2);
    move(speed * dt);
    if (Math.abs(speed) < 0.06) release();
  }
  hear(dt);
  const want = on() || turning ? 1 : 0;
  lit += (want - lit) * (1 - Math.exp(-dt * (want ? 4 : 2.6)));
  born = Math.min(1, born + (shown.here ? dt / 1.1 : 0));
  tide += dt * 1.5 * lit;
  sheen += (0.95 + (aim - 0.5) * 1.5 - sheen) * (1 - Math.exp(-dt * 6));
  finger.press += ((finger.down ? 1 : 0) - finger.press) * (1 - Math.exp(-dt * 14));
  finger.ring *= Math.exp(-dt * 3);
  const to = shown.tones ?? plain;
  for (let i = 0; i < 15; i++) tones[i] += (to[i] - tones[i]) * (1 - Math.exp(-dt * 5));
  const at = turning ? shown.at : now(shown);
  if (on() && songAt(shown, at) !== frame.song) {
    frame.song = songAt(shown, at);
    tell();
  }
  document.body.classList.toggle('quiet', on() && !turning && t - touched > 3500);
  const ease = 1 - (1 - born) ** 3;
  surface.draw({
    ripples,
    tones,
    cuts: shown.cuts,
    total: shown.total,
    head: at / shown.total,
    lit,
    born: ease,
    sheen,
    beat: bass * lit,
    high: still ? 0 : 0.3,
    tide,
    finger: [finger.x, finger.z, finger.press, still ? 0 : finger.ring],
  });
  pace.frames++;
  pace.spent += performance.now() - start;
}
requestAnimationFrame(frame);
Object.assign(window, { pace, place, albums, audio, INNER });
