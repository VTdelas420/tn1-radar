// Still pictures of ideas for the player, made with the real cases and covers: ?ideia=agua | borda | fio
const real = HTMLCanvasElement.prototype.getContext;
HTMLCanvasElement.prototype.getContext = function (kind, o) {
  return real.call(this, kind, kind.startsWith('webgl') ? { ...o, preserveDrawingBuffer: true } : o);
};
const { createCaseScene } = await import('../../src/lib/caseScene');
const { TN1_DISCS } = await import('../../src/data/tn1Discs');
const { loadCoverLights } = await import('../../src/utils/coverLight');
const idea = new URLSearchParams(location.search).get('ideia') ?? 'agua';
const W = 390, H = 844, S = 2;
const LOGO = '<svg class="logo" viewBox="0 0 1898 314" fill="#fff" fill-rule="evenodd"><path d="M0 0H731L1191 211V0H1719V275H1898V314H1172L708 98V314H180V39H0ZM369 39V275H549V39ZM1350 39V275H1530V39Z"/></svg>';
const soft = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

async function phone(id, song, played, controls) {
  const disc = TN1_DISCS.find((d) => d.id === id);
  const tones = await loadCoverLights(disc.coverArt);
  const tone = (x) => { const s = Math.min(3.999, Math.max(0, (x / W) * 4)), i = Math.floor(s), t = s - i; return [0, 1, 2].map((c) => 255 * (tones[i * 3 + c] * (1 - t) + tones[i * 3 + 3 + c] * t)); };
  const el = document.createElement('div');
  el.className = 'phone';
  document.body.append(el);
  const high = idea === 'borda' ? 500 : 360;
  const top = idea === 'borda' ? 130 : 78;
  const stage = document.createElement('div');
  stage.className = 'src';
  const host = document.createElement('div');
  host.style.cssText = `position:absolute;left:0;top:${top}px;width:${W}px;height:${high}px`;
  stage.append(host); el.append(stage);
  await new Promise((done) => createCaseScene(host, [{ cover: disc.coverArt, back: disc.artwork?.backCover, tint: disc.accentColor }], { start: 0, intro: false, bass: () => 0.25, onFront() {}, onAway() {}, onReady: done }));
  await new Promise((r) => setTimeout(r, 2500));
  const art = Object.assign(document.createElement('canvas'), { className: 'art', width: W * S, height: H * S });
  const pen = art.getContext('2d');
  pen.scale(S, S);
  pen.fillStyle = '#000'; pen.fillRect(0, 0, W, H);
  pen.drawImage(host.querySelector('canvas'), 0, top, W, high);
  // Where the case really is
  const probe = pen.getImageData(0, 0, W * S, H * S).data;
  const bright = (x, y) => { const i = (y * W * S + x) * 4; return probe[i] + probe[i + 1] + probe[i + 2]; };
  const wide = Math.min((high * 0.76 * 1.42) / 1.25, W * 0.8), tall = (wide * 1.25) / 1.42;
  const edge = (from, step, at) => { for (let k = 0, v = from; k < 60; k++, v += step) if (at(v) > 90) return v / S; return from / S; };
  const mx = W, my = Math.round((top + high / 2) * S);
  const box = {
    l: edge(Math.round(((W - wide) / 2 - 12) * S), 1, (v) => bright(v, my)), r: edge(Math.round(((W + wide) / 2 + 12) * S), -1, (v) => bright(v, my)),
    t: edge(Math.round((top + (high - tall) / 2 - 12) * S), 1, (v) => bright(mx, v)), b: edge(Math.round((top + (high + tall) / 2 + 14) * S), -1, (v) => bright(mx, v)),
  };
  const front = idea === 'borda' ? played : W * played;
  let nameTop = 700;

  if (idea === 'agua') {
    const y0 = Math.round(box.b + 3);
    const out = pen.createImageData(W * S, (H - y0) * S);
    const at = (x, y, c) => { x = Math.round(x * S); y = Math.round(y * S); if (x < 0 || x >= W * S || y < 0) return 0; return probe[(y * W * S + x) * 4 + c]; };
    for (let j = 0; j < out.height; j++) for (let i = 0; i < out.width; i++) {
      const x = i / S, d = j / S, t = d / (H - y0), z = 1 / (t + 0.13), X = (x - 195) * z * 0.02;
      const far = Math.hypot((x - 195) * 0.75, d * 2.3);
      const ring = Math.sin(far * 0.125 - 1) * Math.exp(-far / 330) * soft(4, 60, far);
      const wave = 0.42 * Math.sin(X * 1.1 + z * 5.1) + 0.3 * Math.sin(X * -2.3 + z * 8.3 + 2) + 0.2 * Math.sin(X * 4.1 + z * 13 + 4) + ring * 0.85;
      const dy = wave * (0.5 + 9 * t), dx = Math.sin(X * 0.9 + z * 9 + 1) * (0.25 + 3.2 * t) + ring * 1.2;
      const blur = 0.4 + 7 * t;
      const heard = 0.22 + 0.78 * soft(front + 60, front - 60, x);
      const fade = 1.05 * Math.pow(Math.max(0, 1 - d / 236), 1.15) * heard;
      const glint = Math.max(0, ring * 0.9 + wave * 0.35 - 0.42) * Math.exp(-t * 3) * 30 * heard * soft(260, 90, Math.abs(x - 195));
      const c0 = tone(x), n = (j * out.width + i) * 4;
      for (let c = 0; c < 3; c++) {
        let sum = 0;
        for (let k = -7; k <= 7; k++) sum += at(x + dx + (k % 3) * blur * 0.3, y0 - 5 - Math.abs(d * 1.12 + dy + k * blur * 0.32), c);
        out.data[n + c] = (sum / 15) * fade + (glint * c0[c]) / 255 + Math.random() * 1.2;
      }
      out.data[n + 3] = 255;
    }
    pen.putImageData(out, 0, y0 * S);
    // The edge of the water: lit up to where the song is
    for (let x = 0; x < W; x += 0.5) {
      const c = tone(x), lit = soft(front + 3, front - 3, x), sides = soft(0, 70, Math.min(x, W - x));
      const white = Math.exp(-(((x - front) / 26) ** 2));
      pen.fillStyle = `rgba(${c.map((v) => Math.round(v + (255 - v) * white)).join()},${sides * (0.13 + 0.8 * lit * (0.55 + 0.45 * white))})`;
      pen.fillRect(x, y0 - 0.5, 0.5, 1);
    }
    pen.globalCompositeOperation = 'lighter';
    const g = pen.createRadialGradient(front, y0, 0, front, y0, 46);
    const c = tone(front).map(Math.round).join();
    g.addColorStop(0, `rgba(${c},.34)`); g.addColorStop(0.25, `rgba(${c},.12)`); g.addColorStop(1, `rgba(${c},0)`);
    pen.save(); pen.translate(0, y0); pen.scale(1, 0.32); pen.translate(0, -y0); pen.fillStyle = g; pen.fillRect(front - 50, y0 - 50, 100, 100); pen.restore();
    nameTop = 676;
  }
  if (idea === 'borda') {
    const { l, r, t, b } = box, w = r - l, h = b - t, length = 2 * (w + h);
    const point = (s) => { s = ((s % 1) + 1) % 1 * length; return s < w ? [l + s, t] : s < w + h ? [r, t + s - w] : s < 2 * w + h ? [r - (s - w - h), b] : [l, b - (s - 2 * w - h)]; };
    pen.globalCompositeOperation = 'lighter';
    const paint = (q, inset, width) => {
      const c = [[l + inset, t + inset], [r - inset, t + inset], [r - inset, b - inset], [l + inset, b - inset]];
      const ends = [w / length, (w + h) / length, (2 * w + h) / length, 1];
      for (let k = 0, from = 0; k < 4 && from < played; from = ends[k++]) {
        const to = Math.min(played, ends[k]), part = (to - from) / (ends[k] - from), A = c[k], B = c[(k + 1) % 4];
        const E = [A[0] + (B[0] - A[0]) * part, A[1] + (B[1] - A[1]) * part];
        const g = q.createLinearGradient(...A, ...E);
        for (let n = 0; n <= 16; n++) {
          const f = n / 16, at = from + (to - from) * f, white = Math.exp(-(((played - at) / 0.05) ** 2));
          const col = tone(A[0] + (E[0] - A[0]) * f).map((v) => Math.round(v + (255 - v) * white * 0.85));
          g.addColorStop(f, `rgba(${col.join()},${0.12 + 0.88 * (at / played) ** 1.6})`);
        }
        q.strokeStyle = g; q.lineWidth = width; q.lineCap = 'butt';
        q.beginPath(); q.moveTo(...A); q.lineTo(...E); q.stroke();
      }
    };
    const layer = (inset, width, alpha, blur) => {
      const own = Object.assign(document.createElement('canvas'), { width: W * S, height: H * S }), q = own.getContext('2d');
      q.scale(S, S); paint(q, inset, width);
      pen.save(); pen.setTransform(1, 0, 0, 1, 0, 0); pen.globalAlpha = alpha; pen.filter = blur ? `blur(${blur * S}px)` : 'none'; pen.drawImage(own, 0, 0); pen.restore();
    };
    layer(4, 40, 0.12, 24); layer(5, 7, 0.5, 2.2); layer(6, 1, 0.9, 0); layer(1.5, 0.8, 0.5, 0);
    nameTop = Math.round(b + 54);
  }
  if (idea === 'fio') {
    const y0 = 540, y = (x) => { const u = (x - front) / 78; return y0 - 30 * Math.exp(-u * u) * Math.cos(u * 2.5 + 0.25) - 9 * Math.exp(-(((x - front + 130) / 60) ** 2)) * Math.sin((x - front) * 0.07); };
    const own = Object.assign(document.createElement('canvas'), { width: W * S, height: H * S }), q = own.getContext('2d');
    q.scale(S, S); q.lineCap = 'round';
    for (let x = 0; x < W; x += 0.5) {
      const white = Math.exp(-(((x - front) / 60) ** 2)), c = tone(x).map((v) => Math.round(v + (255 - v) * white));
      const lit = soft(front + 30, front - 4, x);
      q.strokeStyle = `rgba(${c.join()},${0.16 + 0.84 * lit * (0.5 + 0.5 * soft(0, front, x))})`; q.lineWidth = 1.5;
      q.beginPath(); q.moveTo(x, y(x)); q.lineTo(x + 0.7, y(x + 0.7)); q.stroke();
    }
    pen.save(); pen.setTransform(1, 0, 0, 1, 0, 0); pen.globalCompositeOperation = 'lighter';
    pen.globalAlpha = 0.55; pen.filter = `blur(${9 * S}px)`; pen.drawImage(own, 0, 0); pen.globalAlpha = 1; pen.filter = 'none'; pen.drawImage(own, 0, 0); pen.restore();
    nameTop = 620;
  }
  stage.remove();
  el.append(art);
  el.insertAdjacentHTML('beforeend', LOGO + `<div class="name" style="top:${nameTop}px"><b>${song}</b><span>${disc.title} · ${disc.artistName}</span></div>` + (controls ? '<div class="bar"><span>Faixas</span><svg width="22" height="22" viewBox="0 0 24 24" fill="#fff" style="margin:auto"><rect x="5" y="4" width="5" height="16" rx="1.4"/><rect x="14" y="4" width="5" height="16" rx="1.4"/></svg><span style="color:#b9c0d2">Informações</span></div>' : ''));
}
await phone('tn1-piramide', 'Equilíbrio', idea === 'borda' ? 0.6 : 0.62, false);
await phone('tn1-1999mxtp', 'Nós', idea === 'borda' ? 0.38 : 0.4, true);
document.title = 'pronto';
