/* Motif — browser frame renderer (Canvas 2D).
   The same Renderer draws the live preview and the exported MP4 frames. */
'use strict';

const MOTIF_DEFAULTS = {
  audio: null, audio_name: '', backgrounds: [],
  video: { width: 1920, height: 1080, fps: 30, crf: 20, hw: 'no-preference', start: 0, end: 0, fade: 0.5, audio_bitrate: '192k' },
  bg: {
    gradient: true, color: '#101018', color2: '#3a1c71', angle: 135, fit: 'cover',
    blur: 0, brightness: 1.0, contrast: 1.0, saturation: 1.0,
    overlay_color: '#000000', overlay_opacity: 0.35, vignette: 0.3,
    kenburns: 0.08, pan: true, interval: 8, crossfade: 1.0,
  },
  text: {
    font: 'Arial Bold', size: 80, color: '#ffffff', highlight_color: '#ffd23f',
    opacity: 1.0, transform: 'none', letter_spacing: 0, word_spacing: 0, line_spacing: 1.15,
    align: 'center', x: 0.5, y: 0.5, max_width: 0.85,
    stroke_width: 3, stroke_color: '#000000',
    shadow: true, shadow_color: '#000000', shadow_opacity: 0.7, shadow_dx: 4, shadow_dy: 4, shadow_blur: 6,
    box: false, box_color: '#000000', box_opacity: 0.45, box_padding: 24, box_radius: 18,
    mix_mode: 'line', font_cycle: [], color_cycle: '', size_variance: 0,
  },
  layout: { mode: 'single', before: 1, after: 1, gap: 30, inactive_opacity: 0.4, inactive_scale: 0.8, inactive_color: '' },
  anim: {
    in: 'fade', out: 'fade', in_duration: 0.35, out_duration: 0.3, easing: 'out',
    reveal_duration: 1.0, karaoke: false, karaoke_style: 'wipe', hold: false, default_duration: 4.0, offset: 0,
  },
  title: {
    title: '', artist: '', duration: 4, font: '', size: 110, color: '#ffffff',
    letter_spacing: 0, word_spacing: 0, transform: 'inherit',
    artist_font: '', artist_size: 60, artist_color: '#ffffff', artist_letter_spacing: 0,
    artist_word_spacing: 0, artist_transform: 'inherit', artist_position: 'below', artist_gap: 20, x: 0.5, y: 0.5, opacity: 1, artist_opacity: 1, fade: 0.8,
  },
  progress: { enabled: false, color: '#ffd23f', track: '#ffffff', track_opacity: 0.25, height: 8, position: 'bottom' },
  disc: {
    enabled: false, style: 'vinyl', image: null, label_color: '#ffd23f', disc_color: '#111114', label_size: 0.36,
    label_text: true, size: 0.5, x: 0.5, y: 0.5, rpm: 33, reverse: false, pulse: 0, opacity: 1,
    shine: true, shadow: true, grooves: true, tonearm: true, arm_motion: true, turntable: 'black', layer: 'behind',
  },
  viz: {
    enabled: false, color: '#ffffff', opacity: 0.6, bars: 48, height: 0.18,
    style: 'bars', radius: 0.18, thickness: 3, fill_opacity: 0.35, ring: true,
    position: 'bottom', y: 0.75, x: 0.5, width: 1.0, margin: 0,
    mirror: false, gap: 0.3, sensitivity: 1.0, smoothing: 0.6,
  },
  watermark: { text: '', font: '', size: 28, color: '#ffffff', opacity: 0.6, position: 'bottom-right', margin: 30 },
  lines: [],
};

// ---------------------------------------------------------------- small helpers
const num = (v, d = 0) => { const n = Number(v); return Number.isFinite(n) ? n : d; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };

function deepMerge(d, o) {
  if (typeof d !== 'object' || d === null || Array.isArray(d)) return o ?? d;
  const out = { ...d };
  for (const [k, v] of Object.entries(o || {})) out[k] = (k in d) ? deepMerge(d[k], v) : v;
  return out;
}

function ease(x, kind = 'out') {
  x = clamp(x, 0, 1);
  if (kind === 'linear') return x;
  if (kind === 'in') return x ** 3;
  if (kind === 'inout') return x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2;
  if (kind === 'back') { const c1 = 1.70158; return 1 + (c1 + 1) * (x - 1) ** 3 + c1 * (x - 1) ** 2; }
  return 1 - (1 - x) ** 3;
}

// seeded RNG (mulberry32) so random font/colour mixes are stable per line
function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const _colorCtx = mkCanvas(1, 1).getContext('2d', { willReadFrequently: true });
const _colorCache = new Map();
function rgb(c, fallback = [255, 255, 255]) {
  const key = String(c);
  if (_colorCache.has(key)) return _colorCache.get(key);
  let out = fallback;
  if (c) {
    _colorCtx.clearRect(0, 0, 1, 1);
    _colorCtx.fillStyle = '#010203';
    _colorCtx.fillStyle = key;
    if (_colorCtx.fillStyle !== '#010203' || /^#?010203$/i.test(key)) {
      _colorCtx.fillRect(0, 0, 1, 1);
      const d = _colorCtx.getImageData(0, 0, 1, 1).data;
      out = [d[0], d[1], d[2]];
    }
  }
  _colorCache.set(key, out);
  return out;
}
const rgba = (c, a = 1) => { const [r, g, b] = rgb(c); return `rgba(${r},${g},${b},${clamp(num(a, 1), 0, 1)})`; };

const MARKUP = /<([^<>]*?)>([\s\S]*?)<\/>/g;
function parseMarkup(text) {
  const segs = []; let pos = 0, m;
  MARKUP.lastIndex = 0;
  while ((m = MARKUP.exec(text))) {
    if (m.index > pos) segs.push([text.slice(pos, m.index), {}]);
    const attrs = {};
    for (const part of m[1].split(';')) {
      const i = part.indexOf('=');
      if (i > 0) attrs[part.slice(0, i).trim().toLowerCase()[0]] = part.slice(i + 1).trim();
    }
    segs.push([m[2], attrs]);
    pos = m.index + m[0].length;
  }
  if (pos < text.length) segs.push([text.slice(pos), {}]);
  return segs;
}
const transformText = (s, mode) =>
  mode === 'upper' ? s.toUpperCase() : mode === 'lower' ? s.toLowerCase()
    : mode === 'title' ? s.toLowerCase().replace(/(^|[^\p{L}\p{N}'])(\p{L})/gu, (a, b, c) => b + c.toUpperCase()) : s;

// ---------------------------------------------------------------- fonts
const MotifFonts = {
  list: [],                 // [{name, url}] from server
  byName: new Map(),
  faces: new Map(),         // name -> Promise<family string>
  async init() {
    this.list = await (await fetch('/api/fonts')).json();
    this.byName = new Map(this.list.map(f => [f.name, f]));
    this.faces.clear();
    return this.list;
  },
  resolve(name) {
    if (name) {
      if (this.byName.has(name)) return name;
      const low = String(name).toLowerCase().trim();
      for (const f of this.list) if (f.name.toLowerCase() === low) return f.name;
      for (const f of this.list) if (f.name.toLowerCase().includes(low)) return f.name;
    }
    for (const n of ['Arial Bold', 'Arial', 'DejaVu Sans Bold', 'DejaVu Sans', 'Helvetica']) if (this.byName.has(n)) return n;
    return this.list[0]?.name || null;
  },
  // returns the CSS family to use for a font name (loads it on first use)
  load(name) {
    const n = this.resolve(name);
    if (!n) return Promise.resolve('sans-serif');
    if (!this.faces.has(n)) {
      const f = this.byName.get(n);
      const family = 'mf' + this.list.indexOf(f);
      const local = `local("${n.replace(/"/g, '')}")`;
      const src = f.url ? `url("${f.url}"), ${local}` : local;
      const p = new FontFace(family, src).load()
        .then(face => { document.fonts.add(face); return family; })
        .catch(() => 'sans-serif');
      this.faces.set(n, p);
    }
    return this.faces.get(n);
  },
};

// ---------------------------------------------------------------- shared asset caches
const MotifAssets = {
  bitmaps: new Map(),   // upload id -> Promise<ImageBitmap>
  audio: new Map(),     // upload id -> Promise<AudioBuffer>
  prepped: new Map(),   // key -> canvas
  image(id) {
    if (!this.bitmaps.has(id)) {
      this.bitmaps.set(id, fetch(`/media/${id}`).then(r => { if (!r.ok) throw new Error('missing'); return r.blob(); })
        .then(b => createImageBitmap(b)).catch(() => null));
    }
    return this.bitmaps.get(id);
  },
  audioBuffer(id) {
    if (!this.audio.has(id)) {
      this.audio.set(id, fetch(`/media/${id}`).then(r => r.arrayBuffer())
        .then(ab => new OfflineAudioContext(1, 1, 44100).decodeAudioData(ab)).catch(() => null));
    }
    return this.audio.get(id);
  },
};

// mono mix of an AudioBuffer, cached on the buffer
function monoOf(buf) {
  if (!buf) return null;
  if (!buf._mono) {
    const n = buf.length, ch = buf.numberOfChannels, out = new Float32Array(n);
    for (let c = 0; c < ch; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) out[i] += d[i] / ch; }
    buf._mono = out;
  }
  return buf._mono;
}

// in-place radix-2 FFT
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const a = i + k, b = a + len / 2;
        const tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr;
        re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
        const ncr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = ncr;
      }
    }
  }
}

// ---------------------------------------------------------------- text measuring
const _mctx = mkCanvas(1, 1).getContext('2d');
const cssFont = (family, size) => `${size}px ${family === 'sans-serif' ? 'sans-serif' : `"${family}"`}`;
function measure(font, s, ls) {
  _mctx.font = font;
  if (!ls) return _mctx.measureText(s).width;
  let w = 0;
  for (const ch of s) w += _mctx.measureText(ch).width;
  return w + ls * ([...s].length - 1);
}
function metrics(font) {
  _mctx.font = font;
  const m = _mctx.measureText('Hgjy');
  return [m.fontBoundingBoxAscent ?? m.actualBoundingBoxAscent, m.fontBoundingBoxDescent ?? m.actualBoundingBoxDescent];
}

// ---------------------------------------------------------------- line graphics
class LineGfx {
  constructor(T, words, maxW) {
    this.T = T;
    this.sw = Math.round(num(T.stroke_width));
    this.sc = rgba(T.stroke_color, 1);
    this.img = {};
    const rows = [[]];
    for (const w of words) {
      if (w.br) { rows.push([]); continue; }
      const r = rows[rows.length - 1];
      if (r.length && !w.glue && LineGfx.place(r) + r[r.length - 1].sp + w.w > maxW) rows.push([w]);
      else r.push(w);
    }
    const [da, dd] = words.length ? [words[0].asc, words[0].desc] : [10, 3];
    const info = []; let y = 0;
    rows.forEach((r, i) => {
      const width = LineGfx.place(r);
      const asc = Math.max(da * (r.length ? 0 : 1), ...r.map(w => w.asc));
      const desc = Math.max(dd * (r.length ? 0 : 1), ...r.map(w => w.desc));
      const h = asc + desc;
      info.push({ words: r, w: width, top: y, base: y + asc, bottom: y + h });
      y += i < rows.length - 1 ? h * num(T.line_spacing, 1) : h;
    });
    this.text_w = Math.max(0, ...info.map(r => r.w));
    this.text_h = y;
    let pad = this.sw + 4;
    if (T.shadow) pad += Math.round(num(T.shadow_blur)) * 2 + Math.round(Math.max(Math.abs(num(T.shadow_dx)), Math.abs(num(T.shadow_dy))));
    if (T.box) pad = Math.max(pad, Math.round(num(T.box_padding)) + 2);
    this.pad = pad;
    this.W = Math.max(1, Math.ceil(this.text_w + 2 * pad));
    this.H = Math.max(1, Math.ceil(this.text_h + 2 * pad));
    for (const r of info) {
      const off = T.align === 'left' ? 0 : T.align === 'right' ? this.text_w - r.w : (this.text_w - r.w) / 2;
      r.x = pad + off; r.top += pad; r.base += pad; r.bottom += pad;
    }
    this.rows = info;
    this.bands = info.map((r, i) => [
      i === 0 ? 0 : Math.floor((info[i - 1].bottom + r.top) / 2),
      i === info.length - 1 ? this.H : Math.floor((r.bottom + info[i + 1].top) / 2),
    ]);
    const total = info.reduce((a, r) => a + r.words.reduce((b, w) => b + [...w.t].length, 0), 0) || 1;
    let acc = 0; this.wordpos = [];
    info.forEach((r, ri) => r.words.forEach(w => {
      const x0 = r.x + w.x, f0 = acc / total;
      acc += [...w.t].length;
      this.wordpos.push([ri, x0, x0 + w.w, f0, acc / total]);
    }));
    this.empty = !this.wordpos.length;
  }

  static place(row) {
    let x = 0;
    row.forEach((w, j) => { if (j && !w.glue) x += row[j - 1].sp; w.x = x; x += w.w; });
    return x;
  }

  drawText(ctx, fill, stroke, dx = 0, dy = 0) {
    ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; ctx.lineJoin = 'round'; ctx.miterLimit = 2;
    for (const r of this.rows) for (const w of r.words) {
      ctx.font = w.font;
      const f = fill ?? w.color, s = stroke ?? this.sc;
      const draw = (str, x) => {
        if (this.sw > 0) { ctx.lineWidth = this.sw * 2; ctx.strokeStyle = s; ctx.strokeText(str, x, r.base + dy); }
        ctx.fillStyle = f; ctx.fillText(str, x, r.base + dy);
      };
      let x = r.x + w.x + dx;
      if (!w.ls) draw(w.t, x);
      else for (const ch of w.t) { draw(ch, x); x += ctx.measureText(ch).width + w.ls; }
    }
  }

  under() {
    if (this.img.under) return this.img.under;
    const T = this.T, c = mkCanvas(this.W, this.H), ctx = c.getContext('2d');
    if (T.box) {
      const bp = num(T.box_padding), p = this.pad;
      ctx.fillStyle = rgba(T.box_color, T.box_opacity);
      ctx.beginPath();
      ctx.roundRect(p - bp, p - bp, this.text_w + 2 * bp, this.text_h + 2 * bp, num(T.box_radius));
      ctx.fill();
    }
    if (T.shadow && !this.empty) {
      const s = mkCanvas(this.W, this.H), sc = s.getContext('2d');
      const col = rgba(T.shadow_color, 1);
      this.drawText(sc, col, col, num(T.shadow_dx), num(T.shadow_dy));
      ctx.save();
      ctx.globalAlpha = clamp(num(T.shadow_opacity), 0, 1);
      if (num(T.shadow_blur) > 0) ctx.filter = `blur(${num(T.shadow_blur)}px)`;
      ctx.drawImage(s, 0, 0);
      ctx.restore();
    }
    return (this.img.under = c);
  }

  get(variant, color) {
    if (!this.img[variant]) {
      const c = mkCanvas(this.W, this.H), ctx = c.getContext('2d');
      ctx.drawImage(this.under(), 0, 0);
      if (!this.empty) this.drawText(ctx, variant === 'base' ? null : rgba(color, 1), null);
      this.img[variant] = c;
    }
    return this.img[variant];
  }

  scratch(i) {
    const k = 'scratch' + i;
    if (!this.img[k]) this.img[k] = mkCanvas(this.W, this.H);
    return this.img[k];
  }

  release() { this.img = {}; }

  // reveal `src` over `dst` (null = transparent) up to progress p, in reading order
  wipe(p, wordsMode, src, dst, out) {
    if (p >= 1 || this.empty) return src;
    const ctx = out.getContext('2d');
    ctx.clearRect(0, 0, this.W, this.H);
    if (dst) ctx.drawImage(dst, 0, 0);
    if (p <= 0) return out;
    let r = -1, x = 0;
    for (const [ri, x0, x1, f0, f1] of this.wordpos) {
      if (p < f0) break;
      r = ri;
      x = (wordsMode || p >= f1) ? x1 : x0 + (x1 - x0) * (p - f0) / Math.max(1e-6, f1 - f0);
    }
    for (let ri = 0; ri <= r; ri++) {
      const [y0, y1] = this.bands[ri];
      const xe = ri < r ? this.W : Math.min(this.W, Math.floor(x) + 1);
      if (xe > 0 && y1 > y0) { ctx.clearRect(0, y0, xe, y1 - y0); ctx.drawImage(src, 0, y0, xe, y1 - y0, 0, y0, xe, y1 - y0); }
    }
    return out;
  }

  // exact per-pixel blend a*(1-m) + b*m
  blend(a, b, m, out) {
    const ctx = out.getContext('2d');
    ctx.save();
    ctx.clearRect(0, 0, this.W, this.H);
    ctx.globalAlpha = 1 - m; ctx.drawImage(a, 0, 0);
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = m; ctx.drawImage(b, 0, 0);
    ctx.restore();
    return out;
  }
}

// ---------------------------------------------------------------- background prep (cached)
function gradientCanvas(W, H, c1, c2, angle) {
  const key = `grad|${W}|${H}|${c1}|${c2}|${angle}`;
  if (MotifAssets.prepped.has(key)) return MotifAssets.prepped.get(key);
  const c = mkCanvas(W, H), ctx = c.getContext('2d');
  const a = angle * Math.PI / 180, dx = Math.cos(a), dy = Math.sin(a);
  // project the frame corners onto the direction; gradient runs from the min to the max projection
  const proj = [[0, 0], [W, 0], [0, H], [W, H]].map(([x, y]) => (x - W / 2) * dx + (y - H / 2) * dy);
  const lo = Math.min(...proj), hi = Math.max(...proj);
  const g = ctx.createLinearGradient(W / 2 + dx * lo, H / 2 + dy * lo, W / 2 + dx * hi, H / 2 + dy * hi);
  g.addColorStop(0, rgba(c1)); g.addColorStop(1, rgba(c2));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  MotifAssets.prepped.set(key, c);
  return c;
}

function vignetteCanvas(W, H, strength) {
  const key = `vig|${W}|${H}|${strength}`;
  if (MotifAssets.prepped.has(key)) return MotifAssets.prepped.get(key);
  const c = mkCanvas(W, H), ctx = c.getContext('2d');
  const img = ctx.createImageData(W, H), d = img.data;
  for (let y = 0; y < H; y++) {
    const ny = -1 + 2 * y / (H - 1);
    for (let x = 0; x < W; x++) {
      const nx = -1 + 2 * x / (W - 1);
      const r = Math.sqrt(nx * nx + ny * ny) / Math.SQRT2;
      d[(y * W + x) * 4 + 3] = clamp((r - 0.35) / 0.65, 0, 1) ** 1.6 * strength * 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  MotifAssets.prepped.set(key, c);
  return c;
}

function prepBg(id, bmp, W, H, B, zoom) {
  const key = ['bg', id, W, H, zoom, B.fit, B.blur, B.brightness, B.contrast, B.saturation, B.overlay_color, B.overlay_opacity].join('|');
  if (MotifAssets.prepped.has(key)) return MotifAssets.prepped.get(key);
  const tw = Math.round(W * (1 + zoom)), th = Math.round(H * (1 + zoom));
  const base = mkCanvas(tw, th), b = base.getContext('2d');
  const cover = (ctx) => {
    const s = Math.max(tw / bmp.width, th / bmp.height), w = bmp.width * s, h = bmp.height * s;
    ctx.drawImage(bmp, (tw - w) / 2, (th - h) / 2, w, h);
  };
  if (B.fit === 'stretch') b.drawImage(bmp, 0, 0, tw, th);
  else if (B.fit === 'contain') {
    const tmp = mkCanvas(tw, th); cover(tmp.getContext('2d'));
    b.filter = 'blur(30px)'; b.drawImage(tmp, -60, -60, tw + 120, th + 120); b.filter = 'none';
    const s = Math.min(tw / bmp.width, th / bmp.height), w = bmp.width * s, h = bmp.height * s;
    b.drawImage(bmp, (tw - w) / 2, (th - h) / 2, w, h);
  } else cover(b);
  const out = mkCanvas(tw, th), o = out.getContext('2d');
  const blur = num(B.blur);
  o.filter = `${blur > 0 ? `blur(${blur}px) ` : ''}brightness(${num(B.brightness, 1)}) contrast(${num(B.contrast, 1)}) saturate(${num(B.saturation, 1)})`;
  const os = blur * 2; // overscan so blurred edges don't fade to transparent
  o.drawImage(base, -os, -os, tw + 2 * os, th + 2 * os);
  o.filter = 'none';
  if (num(B.overlay_opacity) > 0) { o.fillStyle = rgba(B.overlay_color, B.overlay_opacity); o.fillRect(0, 0, tw, th); }
  MotifAssets.prepped.set(key, out);
  if (MotifAssets.prepped.size > 40) MotifAssets.prepped.delete(MotifAssets.prepped.keys().next().value);
  return out;
}

// ---------------------------------------------------------------- renderer
class Renderer {
  // async factory: loads fonts, images and audio the config needs, then renders synchronously
  static async create(cfg) {
    const R = new Renderer(cfg);
    await R.load();
    return R;
  }

  constructor(cfg) {
    const c = this.cfg = deepMerge(MOTIF_DEFAULTS, cfg);
    const V = c.video;
    this.W = Math.max(64, Math.floor(num(V.width, 1920) / 2) * 2);
    this.H = Math.max(64, Math.floor(num(V.height, 1080) / 2) * 2);
    this.fps = num(V.fps, 30);
    const A = c.anim, off = num(A.offset);
    const L = [];
    c.lines.forEach(ln => {
      const s = ln.start;
      if (s === null || s === undefined || s === '' || !String(ln.text ?? '').trim()) return;
      const e = ln.end;
      L.push({ ...ln, start: num(s) + off, end: (e === null || e === undefined || e === '') ? null : num(e) + off });
    });
    L.sort((a, b) => a.start - b.start);
    const dd = num(A.default_duration, 4);
    L.forEach((ln, k) => {
      const nxt = k + 1 < L.length ? L[k + 1].start : null;
      let end;
      if (A.hold && nxt !== null) end = nxt;
      else {
        end = ln.end && ln.end > ln.start ? ln.end : ln.start + dd;
        if (nxt !== null) end = Math.min(end, nxt);
      }
      ln.end_eff = Math.max(end, ln.start + 0.05);
    });
    this.lines = L;
    this.last_end = L.length ? L[L.length - 1].end_eff : 0;
    this.gfxCache = new Map();
    this.extra = new Map();
    this.vizPrev = null;
    this.family = new Map();  // font name -> css family
  }

  fontNames() {
    const c = this.cfg, T = c.text, set = new Set([T.font, ...(T.font_cycle || []), c.title.font, c.title.artist_font, c.watermark.font]);
    for (const ln of c.lines) {
      if (ln.font) set.add(ln.font);
      for (const [, a] of parseMarkup(String(ln.text ?? ''))) if (a.f) set.add(a.f);
    }
    for (const [, a] of parseMarkup(String(c.title.title ?? '') + String(c.title.artist ?? ''))) if (a.f) set.add(a.f);
    set.delete(''); set.delete(undefined); set.delete(null);
    if (!set.size) set.add(T.font);
    return [...set];
  }

  async load() {
    const c = this.cfg;
    const names = this.fontNames();
    const fams = await Promise.all(names.map(n => MotifFonts.load(n)));
    names.forEach((n, i) => this.family.set(n, fams[i]));
    this.defaultFamily = await MotifFonts.load(c.text.font);

    const B = c.bg;
    this.zoom = Math.max(0, num(B.kenburns));
    const bmps = await Promise.all((c.backgrounds || []).map(id => MotifAssets.image(id).then(b => [id, b])));
    this.bgImgs = bmps.filter(([, b]) => b).map(([id, b]) => prepBg(id, b, this.W, this.H, B, this.zoom));
    this.vig = num(B.vignette) > 0 ? vignetteCanvas(this.W, this.H, Math.round(num(B.vignette) * 1000) / 1000) : null;
    if (!this.bgImgs.length) {
      if (B.gradient) this.solid = gradientCanvas(this.W, this.H, B.color, B.color2, num(B.angle));
      else this.solidColor = rgba(B.color);
    }

    this.audio = c.audio ? await MotifAssets.audioBuffer(c.audio) : null;
    this.duration = this.audio ? this.audio.duration : 0;
    if (!this.duration) this.duration = this.last_end + 3;
    this.range_start = num(c.video.start);
    this.range_end = num(c.video.end) || this.duration;
    const needPcm = c.viz.enabled || (c.disc.enabled && num(c.disc.pulse) > 0);
    this.pcm = needPcm && this.audio ? monoOf(this.audio) : null;
    this.sr = this.audio ? this.audio.sampleRate : 44100;
    if (c.disc.enabled) await this.buildDisc();
  }

  // ------------------------------------------------ music disc (static art built once, rotated per frame)
  async buildDisc() {
    const S = this.cfg.disc, vinyl = S.style !== 'cd';
    const D = this.discD = Math.max(16, Math.round(num(S.size, 0.5) * Math.min(this.W, this.H)));
    const r = D / 2, lr = r * clamp(num(S.label_size, 0.36), 0.1, 0.95);
    const bmp = S.image ? await MotifAssets.image(S.image) : null;
    const coverInto = (ctx, cx, cy, rad) => {   // draw cover image cropped to a circle
      const s = Math.max(2 * rad / bmp.width, 2 * rad / bmp.height), w = bmp.width * s, h = bmp.height * s;
      ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.clip();
      ctx.drawImage(bmp, cx - w / 2, cy - h / 2, w, h); ctx.restore();
    };

    // --- disc art
    const c = mkCanvas(D, D), x = c.getContext('2d');
    x.save(); x.beginPath(); x.arc(r, r, r, 0, Math.PI * 2); x.clip();
    if (vinyl) {
      x.fillStyle = rgba(S.disc_color); x.fillRect(0, 0, D, D);
      if (S.grooves) {
        const step = Math.max(1.5, D / 420), rnd = rng(7);
        x.lineWidth = Math.max(0.6, step * 0.45);
        for (let rr = lr + step * 3; rr < r * 0.975; rr += step) {
          x.strokeStyle = `rgba(255,255,255,${0.025 + rnd() * 0.045})`;
          x.beginPath(); x.arc(r, r, rr, 0, Math.PI * 2); x.stroke();
        }
        x.lineWidth = Math.max(2, D / 160); x.strokeStyle = rgba(S.disc_color, 0.9);   // gaps between tracks
        for (const f of [0.58, 0.7, 0.83]) { const rr = lr + (r - lr) * f; x.beginPath(); x.arc(r, r, rr, 0, Math.PI * 2); x.stroke(); }
      }
      x.strokeStyle = 'rgba(255,255,255,0.14)'; x.lineWidth = Math.max(1, D / 400);
      x.beginPath(); x.arc(r, r, r - x.lineWidth, 0, Math.PI * 2); x.stroke();
      // label
      if (bmp) coverInto(x, r, r, lr);
      else {
        x.fillStyle = rgba(S.label_color); x.beginPath(); x.arc(r, r, lr, 0, Math.PI * 2); x.fill();
        if (S.label_text) {
          const [cr, cg, cb] = rgb(S.label_color), ink = (cr * 299 + cg * 587 + cb * 114) / 1000 > 140 ? '#111' : '#fff';
          const fam = this.familyOf(this.cfg.title.font || this.cfg.text.font), Ti = this.cfg.title;
          const put = (txt, size, y, weight) => {
            if (!String(txt || '').trim()) return;
            const ff = s => `${weight} ${s}px ${fam === 'sans-serif' ? 'sans-serif' : `"${fam}"`}`;
            let s = Math.round(size); x.font = ff(s);
            while (x.measureText(txt).width > lr * 1.5 && s > 6) x.font = ff(--s);
            x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, r, y);
          };
          put(Ti.title, lr * 0.24, r - lr * 0.42, 700);
          put(Ti.artist, lr * 0.16, r + lr * 0.45, 400);
        }
      }
      x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = Math.max(1, D / 300);
      x.beginPath(); x.arc(r, r, lr, 0, Math.PI * 2); x.stroke();
    } else {
      if (bmp) coverInto(x, r, r, r);
      else {
        const g = x.createRadialGradient(r, r, r * 0.2, r, r, r);
        g.addColorStop(0, '#eef0f3'); g.addColorStop(0.55, '#a8aeb8'); g.addColorStop(1, '#e3e6ea');
        x.fillStyle = g; x.fillRect(0, 0, D, D);
        const rb = x.createConicGradient(0, r, r);
        ['#ff6b6b', '#ffd23f', '#3ddc97', '#4cc9f0', '#9b5de5', '#ff6b6b'].forEach((col, i, a) => rb.addColorStop(i / (a.length - 1), col));
        x.globalAlpha = 0.28; x.fillStyle = rb; x.fillRect(0, 0, D, D); x.globalAlpha = 1;
      }
      x.strokeStyle = 'rgba(255,255,255,0.18)'; x.lineWidth = Math.max(1, D / 500);
      for (const f of [0.35, 0.6, 0.85, 0.985]) { x.beginPath(); x.arc(r, r, r * f, 0, Math.PI * 2); x.stroke(); }
      // clear plastic hub
      x.fillStyle = 'rgba(215,220,228,0.92)'; x.beginPath(); x.arc(r, r, r * 0.23, 0, Math.PI * 2); x.fill();
      x.strokeStyle = 'rgba(120,125,135,0.6)'; x.lineWidth = Math.max(1, D / 300);
      x.beginPath(); x.arc(r, r, r * 0.17, 0, Math.PI * 2); x.stroke();
    }
    x.restore();
    // spindle hole
    x.globalCompositeOperation = 'destination-out';
    x.beginPath(); x.arc(r, r, r * (vinyl ? 0.028 : 0.075), 0, Math.PI * 2); x.fill();
    x.globalCompositeOperation = 'source-over';
    this.discImg = c;

    // --- light reflection (does not rotate)
    const s = mkCanvas(D, D), sx = s.getContext('2d');
    const cg = sx.createConicGradient(-Math.PI / 4, r, r), peak = vinyl ? 0.16 : 0.35;
    [[0, 0], [0.06, peak], [0.13, 0], [0.5, 0], [0.56, peak], [0.63, 0], [1, 0]].forEach(([o, a]) => cg.addColorStop(o, `rgba(255,255,255,${a})`));
    sx.beginPath(); sx.arc(r, r, r, 0, Math.PI * 2); sx.arc(r, r, vinyl ? lr : r * 0.23, 0, Math.PI * 2, true); sx.clip('evenodd');
    sx.fillStyle = cg; sx.fillRect(0, 0, D, D);
    this.discShine = s;

    // --- soft drop shadow
    const pad = Math.round(D * 0.12), sh = mkCanvas(D + 2 * pad, D + 2 * pad), hx = sh.getContext('2d');
    hx.shadowColor = 'rgba(0,0,0,0.55)'; hx.shadowBlur = D * 0.05; hx.shadowOffsetX = 10000;
    hx.beginPath(); hx.arc(pad + r - 10000, pad + r, r, 0, Math.PI * 2); hx.fill();
    this.discShadow = sh; this.discShadowPad = pad;
    this.discPrev = null;
    this.deck = vinyl && S.turntable && S.turntable !== 'none' ? this.buildDeck(r, S.turntable) : null;
  }

  // Turntable plinth + platter, drawn unrotated under the record. Disc centre sits at (deckCx, deckCy).
  buildDeck(r, kind) {
    const PAL = {
      black:  { a: '#2a2b30', b: '#141518', edge: 'rgba(255,255,255,0.10)', grain: 0 },
      wood:   { a: '#8a5a32', b: '#5b3519', edge: 'rgba(255,230,200,0.18)', grain: 1 },
      silver: { a: '#d4d7dc', b: '#9097a1', edge: 'rgba(255,255,255,0.55)', grain: 0 },
      white:  { a: '#f3f3f1', b: '#d6d6d2', edge: 'rgba(255,255,255,0.8)', grain: 0 },
    }[kind] || { a: '#2a2b30', b: '#141518', edge: 'rgba(255,255,255,0.10)', grain: 0 };
    const pad = Math.round(r * 0.25);
    const left = r * 1.2, right = r * 2.0, top = r * 1.2, bot = r * 1.2;          // extents around disc centre
    const w = left + right, h = top + bot;
    const c = mkCanvas(Math.ceil(w + 2 * pad), Math.ceil(h + 2 * pad)), x = c.getContext('2d');
    const ox = pad, oy = pad, cx = ox + left, cy = oy + top, rr = r * 0.09;
    // body + soft shadow
    x.save(); x.shadowColor = 'rgba(0,0,0,0.55)'; x.shadowBlur = r * 0.12; x.shadowOffsetY = r * 0.05;
    const body = x.createLinearGradient(0, oy, 0, oy + h); body.addColorStop(0, PAL.a); body.addColorStop(1, PAL.b);
    x.fillStyle = body; x.beginPath(); x.roundRect(ox, oy, w, h, rr); x.fill(); x.restore();
    if (PAL.grain) {                                                                // wood grain
      x.save(); x.beginPath(); x.roundRect(ox, oy, w, h, rr); x.clip();
      const R = rng(7);
      for (let i = 0; i < 70; i++) {
        const y0 = oy + R() * h, amp = r * (0.01 + R() * 0.04), f = 1 + R() * 3;
        x.strokeStyle = `rgba(${R() < 0.5 ? '40,20,8' : '200,150,100'},${0.05 + R() * 0.1})`; x.lineWidth = r * (0.004 + R() * 0.01);
        x.beginPath();
        for (let k = 0; k <= 40; k++) { const xx = ox + w * k / 40, yy = y0 + Math.sin(k / 40 * Math.PI * f + i) * amp; k ? x.lineTo(xx, yy) : x.moveTo(xx, yy); }
        x.stroke();
      }
      x.restore();
    }
    // bevel highlight
    x.strokeStyle = PAL.edge; x.lineWidth = r * 0.012;
    x.beginPath(); x.roundRect(ox + r * 0.01, oy + r * 0.01, w - r * 0.02, h - r * 0.02, rr); x.stroke();
    // platter well + metal platter rim with strobe dots
    x.fillStyle = 'rgba(0,0,0,0.45)'; x.beginPath(); x.arc(cx, cy, r * 1.09, 0, Math.PI * 2); x.fill();
    const rim = x.createConicGradient(0, cx, cy);
    [[0, '#9ea3ab'], [0.12, '#eef0f3'], [0.25, '#8a9098'], [0.5, '#c9cdd3'], [0.62, '#f4f5f7'], [0.75, '#80868f'], [1, '#9ea3ab']].forEach(([o, col]) => rim.addColorStop(o, col));
    x.fillStyle = rim; x.beginPath(); x.arc(cx, cy, r * 1.06, 0, Math.PI * 2); x.fill();
    x.fillStyle = 'rgba(40,42,46,0.75)';
    for (let i = 0; i < 120; i++) { const a = i / 120 * Math.PI * 2; x.beginPath(); x.arc(cx + Math.cos(a) * r * 1.035, cy + Math.sin(a) * r * 1.035, r * 0.008, 0, Math.PI * 2); x.fill(); }
    x.fillStyle = '#0d0d0f'; x.beginPath(); x.arc(cx, cy, r * 1.01, 0, Math.PI * 2); x.fill();   // rubber mat
    // controls: start/stop button, 33/45 buttons, pitch slider, power LED
    const knob = (px, py, rad) => {
      const g = x.createRadialGradient(px - rad * 0.3, py - rad * 0.3, 0, px, py, rad);
      g.addColorStop(0, '#f2f3f5'); g.addColorStop(0.6, '#9aa0a8'); g.addColorStop(1, '#3b3e44');
      x.fillStyle = g; x.beginPath(); x.arc(px, py, rad, 0, Math.PI * 2); x.fill();
    };
    knob(ox + r * 0.2, oy + h - r * 0.2, r * 0.1);                                  // start/stop
    x.fillStyle = '#26282d';
    [0, 1].forEach(i => { x.beginPath(); x.roundRect(ox + r * 0.36 + i * r * 0.18, oy + h - r * 0.24, r * 0.14, r * 0.08, r * 0.015); x.fill(); });
    x.fillStyle = '#4cff7a'; x.shadowColor = '#4cff7a'; x.shadowBlur = r * 0.04;
    x.beginPath(); x.arc(ox + r * 0.43, oy + h - r * 0.28, r * 0.012, 0, Math.PI * 2); x.fill(); x.shadowBlur = 0;
    const sx = ox + w - r * 0.22, sy0 = oy + h * 0.45, sy1 = oy + h - r * 0.18;      // pitch fader
    x.fillStyle = 'rgba(0,0,0,0.5)'; x.beginPath(); x.roundRect(sx - r * 0.012, sy0, r * 0.024, sy1 - sy0, r * 0.012); x.fill();
    x.fillStyle = '#c9ccd1'; x.beginPath(); x.roundRect(sx - r * 0.06, (sy0 + sy1) / 2 - r * 0.025, r * 0.12, r * 0.05, r * 0.01); x.fill();
    return { img: c, dx: -left - pad, dy: -top - pad };
  }

  drawDisc(ctx, t) {
    const S = this.cfg.disc, D = this.discD, r = D / 2;
    const cx = num(S.x, 0.5) * this.W, cy = num(S.y, 0.5) * this.H;
    let sc = 1;
    if (num(S.pulse) > 0 && this.pcm) {
      const [v] = this.spectrum(t, 16);
      let b = (v[0] + v[1] + v[2]) / 3;
      if (this.discPrev && t - this.discPrev[0] > 0 && t - this.discPrev[0] < 0.2) b = Math.max(b, this.discPrev[1] * 0.82);
      this.discPrev = [t, b];
      sc = 1 + num(S.pulse) * b;
    }
    const ang = (t * num(S.rpm, 33) / 60) * Math.PI * 2 * (S.reverse ? -1 : 1);
    if (this.deck) {
      ctx.save(); ctx.globalAlpha = clamp(num(S.opacity, 1), 0, 1);
      ctx.drawImage(this.deck.img, cx + this.deck.dx, cy + this.deck.dy); ctx.restore();
    }
    ctx.save();
    ctx.globalAlpha = clamp(num(S.opacity, 1), 0, 1);
    ctx.translate(cx, cy); ctx.scale(sc, sc);
    if (S.shadow) { const p = this.discShadowPad; ctx.drawImage(this.discShadow, -r - p, -r - p + D * 0.025); }
    ctx.save(); ctx.rotate(ang); ctx.drawImage(this.discImg, -r, -r); ctx.restore();
    if (S.shine) ctx.drawImage(this.discShine, -r, -r);
    ctx.restore();
    if (S.tonearm && S.style !== 'cd') this.drawTonearm(ctx, t, cx, cy, r * sc, num(S.opacity, 1));
  }

  // Arm angle (rad, around the pivot) that puts the needle at radius rho of the record.
  armAngle(rho, d, L, base) {
    const c = clamp((d * d + L * L - rho * rho) / (2 * d * L), -1, 1);
    return base - Math.acos(c);
  }

  drawTonearm(ctx, t, cx, cy, r, alpha) {
    const S = this.cfg.disc;
    const px = cx + r * 1.02, py = cy - r * 0.82;           // pivot (top-right, off the disc)
    const d = Math.hypot(cx - px, cy - py), L = r * 1.2;    // pivot→centre, arm length
    const base = Math.atan2(cy - py, cx - px);
    const lr = r * num(S.label_size, 0.36);
    const outer = this.armAngle(r * 0.93, d, L, base), inner = this.armAngle(lr + r * 0.06, d, L, base);
    const rest = base - 1.1;                                // parked beside the record
    let ang = this.armAngle(r * 0.72, d, L, base), lift = 0;
    if (S.arm_motion) {
      const dur = Math.max(1, this.duration), sw = Math.min(1.6, dur / 6);
      const e = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
      const play = outer + (inner - outer) * clamp(t / dur, 0, 1);
      if (t < sw) { const k = e(t / sw); ang = rest + (play - rest) * k; lift = 1 - e((t / sw - 0.75) / 0.25); }
      else if (t > dur - sw) { const k = e((dur - t) / sw); ang = rest + (play - rest) * k; lift = 1 - e(((dur - t) / sw - 0.75) / 0.25); }
      else ang = play;
    }
    ctx.save();
    ctx.globalAlpha = clamp(alpha, 0, 1);
    const sh = 1 + lift * 0.8;                              // lifted arm casts a longer shadow
    ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = r * 0.04 * sh; ctx.shadowOffsetY = r * 0.02 * sh; ctx.shadowOffsetX = r * 0.01 * sh;
    ctx.translate(px, py);
    // pivot plinth
    ctx.fillStyle = '#1c1e22'; ctx.beginPath(); ctx.arc(0, 0, r * 0.17, 0, Math.PI * 2); ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = r * 0.008; ctx.stroke();
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.rotate(ang);
    const metal = ctx.createLinearGradient(0, -r * 0.03, 0, r * 0.03);
    metal.addColorStop(0, '#f4f5f7'); metal.addColorStop(0.5, '#b9bec6'); metal.addColorStop(1, '#7d838c');
    ctx.fillStyle = '#3a3d44'; ctx.beginPath(); ctx.roundRect(-r * 0.3, -r * 0.05, r * 0.15, r * 0.1, r * 0.025); ctx.fill(); // counterweight
    ctx.fillStyle = metal; ctx.beginPath(); ctx.roundRect(-r * 0.16, -r * 0.017, L * 0.84 + r * 0.16, r * 0.034, r * 0.017); ctx.fill(); // straight tube
    // bent end (classic S-arm dogleg) + headshell
    ctx.translate(L * 0.84, 0); ctx.rotate(-0.38);
    ctx.fillStyle = metal; ctx.beginPath(); ctx.roundRect(-r * 0.02, -r * 0.017, r * 0.14, r * 0.034, r * 0.017); ctx.fill();
    ctx.translate(r * 0.11, 0);
    ctx.fillStyle = '#26282d'; ctx.beginPath(); ctx.roundRect(0, -r * 0.05, r * 0.15, r * 0.1, r * 0.018); ctx.fill();
    ctx.fillStyle = '#c9a13b'; ctx.fillRect(r * 0.04, -r * 0.03, r * 0.06, r * 0.06);   // cartridge
    ctx.fillStyle = '#26282d'; ctx.beginPath(); ctx.roundRect(r * 0.1, r * 0.03, r * 0.06, r * 0.025, r * 0.008); ctx.fill(); // finger lift
    ctx.restore();
    // pivot cap (drawn upright, no rotation)
    ctx.save(); ctx.globalAlpha = clamp(alpha, 0, 1); ctx.translate(px, py);
    const bg = ctx.createRadialGradient(-r * 0.03, -r * 0.03, 0, 0, 0, r * 0.11);
    bg.addColorStop(0, '#e6e8ec'); bg.addColorStop(0.5, '#8c919a'); bg.addColorStop(1, '#2d3036');
    ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(0, 0, r * 0.11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e9ebee'; ctx.beginPath(); ctx.arc(0, 0, r * 0.04, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  familyOf(name) {
    if (this.family.has(name)) return this.family.get(name);
    const r = MotifFonts.resolve(name);
    for (const [n, f] of this.family) if (MotifFonts.resolve(n) === r) return f;
    return this.defaultFamily || 'sans-serif';
  }

  // ------------------------------------------------ background
  kb(img, p, i) {
    const tw = img.width, th = img.height;
    p = clamp(p, 0, 1);
    const k = 1 + this.zoom * (i % 2 === 0 ? p : 1 - p);
    const cw = tw / k, ch = th / k;
    let cx = tw / 2, cy = th / 2;
    if (this.cfg.bg.pan) {
      const d = (i % 2 === 0 ? 1 : -1) * (2 * p - 1) * 0.9;
      cx += (tw - cw) / 2 * d; cy += (th - ch) / 2 * d * 0.5;
    }
    return [cx - cw / 2, cy - ch / 2, cw, ch];
  }

  drawBg(ctx, t) {
    const W = this.W, H = this.H, imgs = this.bgImgs;
    ctx.save();
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    if (!imgs.length) {
      if (this.solid) ctx.drawImage(this.solid, 0, 0);
      else { ctx.fillStyle = this.solidColor; ctx.fillRect(0, 0, W, H); }
    } else {
      const n = imgs.length, B = this.cfg.bg;
      const interval = n > 1 ? Math.max(1, num(B.interval, 8)) : Math.max(1, this.duration);
      const i = Math.floor(Math.max(0, t) / interval), local = t - i * interval;
      const draw = (img, p, idx) => {
        if (this.zoom === 0) ctx.drawImage(img, 0, 0, W, H);
        else { const [sx, sy, sw, sh] = this.kb(img, p, idx); ctx.drawImage(img, sx, sy, sw, sh, 0, 0, W, H); }
      };
      draw(imgs[i % n], local / interval, i);
      const cf = Math.min(num(B.crossfade), interval / 2);
      if (n > 1 && cf > 0 && local > interval - cf) {
        ctx.globalAlpha = (local - (interval - cf)) / cf;
        draw(imgs[(i + 1) % n], 0, i + 1);
        ctx.globalAlpha = 1;
      }
    }
    if (this.vig) ctx.drawImage(this.vig, 0, 0);
    ctx.restore();
  }

  // ------------------------------------------------ text building
  buildWords(text, idx, font, size, color, { cycle = true, ls = null, ws = null, tf = null } = {}) {
    const T = this.cfg.text;
    const rnd = rng(idx * 7919 + 17);
    const fc = cycle ? (T.font_cycle || []).filter(Boolean) : [];
    const cc = cycle ? String(T.color_cycle || '').split(',').map(s => s.trim()).filter(Boolean) : [];
    const mix = T.mix_mode, perWord = mix === 'word' || mix === 'random';
    const sv = cycle ? num(T.size_variance) : 0;
    const pick = arr => arr[Math.floor(rnd() * arr.length)];
    if (!perWord) {
      if (fc.length && !font[1]) font = [fc[idx % fc.length], true];
      if (cc.length && !color[1]) color = [cc[idx % cc.length], true];
      if (sv) size *= 1 + (rnd() * 2 - 1) * sv;
    }
    ls = num(ls ?? T.letter_spacing);
    ws = num(ws ?? T.word_spacing);
    tf = (tf === null || tf === '' || tf === 'inherit') ? T.transform : tf;
    const words = []; let wc = 0, prevSpace = true;
    text = String(text).replace(/<br\s*\/?>/gi, '\n');
    for (let [seg, attrs] of parseMarkup(text)) {
      seg = transformText(seg, tf);
      const re = /\n|[^\s]+/g; let m;
      while ((m = re.exec(seg))) {
        const tok = m[0];
        if (tok === '\n') { words.push({ br: true }); prevSpace = true; continue; }
        const glue = words.length > 0 && !words[words.length - 1].br && m.index === 0 && !prevSpace;
        let fname = font[0], col = color[0], sz = size;
        if (perWord && fc.length && !font[1]) fname = mix === 'word' ? fc[wc % fc.length] : pick(fc);
        if (perWord && cc.length && !color[1]) col = mix === 'word' ? cc[wc % cc.length] : pick(cc);
        if (perWord && sv) sz *= 1 + (rnd() * 2 - 1) * sv;
        if (attrs.f) fname = attrs.f;
        if (attrs.c) col = attrs.c;
        if (attrs.s) { const v = Number(attrs.s); if (Number.isFinite(v)) sz = v <= 8 ? sz * v : v; }
        sz = Math.max(4, Math.round(sz));
        const f = cssFont(this.familyOf(fname), sz);
        const [asc, desc] = metrics(f);
        _mctx.font = f;
        words.push({ br: false, t: tok, font: f, color: rgba(col, 1), w: measure(f, tok, ls), asc, desc,
          sp: Math.max(0, _mctx.measureText(' ').width + ls + ws), glue, ls });
        wc++;
      }
      prevSpace = seg.length > 0 && /\s$/.test(seg);
    }
    return words;
  }

  gfx(k) {
    if (!this.gfxCache.has(k)) {
      const T = this.cfg.text, ln = this.lines[k];
      const size = num(ln.size) || num(T.size, 80);
      const words = this.buildWords(ln.text, k, [ln.font || T.font, !!ln.font], size, [ln.color || T.color, !!ln.color]);
      this.gfxCache.set(k, new LineGfx(T, words, num(T.max_width, 0.85) * this.W));
    }
    return this.gfxCache.get(k);
  }

  extraGfx(key, text, font, size, color, opts = {}) {
    if (!this.extra.has(key)) {
      const words = this.buildWords(text, 0, [font || this.cfg.text.font, true], size, [color, true], { cycle: false, ...opts });
      this.extra.set(key, new LineGfx(this.cfg.text, words, this.W * 0.9));
    }
    return this.extra.get(key);
  }

  // ------------------------------------------------ compositing
  paste(ctx, img, x, y, alpha = 1, scale = 1, anchor = 'center', pad = 0) {
    if (!img || alpha <= 0.004) return;
    const w = img.width * scale, h = img.height * scale;
    const x0 = anchor === 'left' ? x - pad * scale : anchor === 'right' ? x + pad * scale - w : x - w / 2;
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.drawImage(img, x0, y - h / 2, w, h);
    ctx.globalAlpha = 1;
  }

  animFx(kind, a, out) {
    const e = ease(a, this.cfg.anim.easing), S = this.H * 0.08, s = out ? -1 : 1;
    switch (kind) {
      case 'fade': return [e, 0, 0, 1];
      case 'slide_up': return [e, 0, (1 - e) * S * s, 1];
      case 'slide_down': return [e, 0, -(1 - e) * S * s, 1];
      case 'slide_left': return [e, (1 - e) * S * 1.5 * s, 0, 1];
      case 'slide_right': return [e, -(1 - e) * S * 1.5 * s, 0, 1];
      case 'zoom': return [e, 0, 0, out ? 1 + 0.3 * (1 - e) : 0.6 + 0.4 * e];
      case 'pop': return [Math.min(1, a * 2.5), 0, 0, out ? 0.7 + 0.3 * e : Math.max(0.05, ease(a, 'back'))];
      default: return [1, 0, 0, 1];
    }
  }

  lineImage(k, t, dimAmt = 0) {
    const A = this.cfg.anim, T = this.cfg.text;
    const g = this.gfx(k), ln = this.lines[k];
    let img = g.get('base');
    const ic = this.cfg.layout.inactive_color;
    if (ic && dimAmt > 0.01) img = g.blend(img, g.get('dim', ic), Math.min(1, dimAmt), g.scratch(0));
    const words = A.karaoke_style === 'words';
    if (A.karaoke) {
      const p = (t - ln.start) / Math.max(0.05, ln.end_eff - ln.start);
      img = g.wipe(p, words, g.get('hi', T.highlight_color), img, g.scratch(1));
    }
    if (A.in === 'reveal') {
      const rd = num(A.reveal_duration) || (ln.end_eff - ln.start);
      img = g.wipe((t - ln.start) / Math.max(0.05, rd), words, img, null, g.scratch(2));
    }
    return [g, img];
  }

  drawLines(ctx, t) {
    const L = this.lines;
    if (!L.length) return;
    const T = this.cfg.text, A = this.cfg.anim, Lay = this.cfg.layout;
    const X = num(T.x, 0.5) * this.W, Y = num(T.y, 0.5) * this.H, op = num(T.opacity, 1), anchor = T.align;
    const used = new Set();
    if (Lay.mode === 'single') {
      let k = null;
      L.forEach((ln, i) => { if (ln.start <= t && t < ln.end_eff) k = i; });
      if (k === null) return;
      const ln = L[k]; used.add(k);
      let [alpha, dx, dy, sc] = [1, 0, 0, 1];
      const dIn = num(A.in_duration), dOut = num(A.out_duration);
      if (dIn > 0 && t - ln.start < dIn) [alpha, dx, dy, sc] = this.animFx(A.in, (t - ln.start) / dIn, false);
      if (dOut > 0 && ln.end_eff - t < dOut) {
        const [a2, dx2, dy2, sc2] = this.animFx(A.out, (ln.end_eff - t) / dOut, true);
        alpha *= a2; dx += dx2; dy += dy2; sc *= sc2;
      }
      const [g, img] = this.lineImage(k, t);
      this.paste(ctx, img, X + dx, Y + dy, alpha * op, sc, anchor, g.pad);
    } else {
      const [before, after] = Lay.mode === 'next' ? [0, 1] : [num(Lay.before, 1), num(Lay.after, 1)];
      let cur = -1;
      L.forEach((ln, i) => { if (ln.start <= t) cur = i; });
      const d = num(A.in_duration) || 0.001;
      let f = cur;
      if (cur >= 0 && t - L[cur].start < d) f = cur - 1 + ease((t - L[cur].start) / d, A.easing);
      const gap = num(Lay.gap);
      const hs = L.map((_, i) => this.gfx(i).text_h);
      const cs = [0];
      for (let i = 1; i < L.length; i++) cs.push(cs[i - 1] + hs[i - 1] / 2 + gap + hs[i] / 2);
      const center = fv => {
        if (fv <= 0) return cs[0] + fv * (hs[0] + gap);
        const i0 = Math.min(Math.floor(fv), L.length - 1), i1 = Math.min(i0 + 1, L.length - 1);
        return cs[i0] + (cs[i1] - cs[i0]) * (fv - i0);
      };
      const cf = center(f);
      let gAlpha = 1;
      if (t > this.last_end) gAlpha = Math.max(0, 1 - (t - this.last_end) / Math.max(0.2, num(A.out_duration) * 2));
      const io = num(Lay.inactive_opacity, 0.4), isc = num(Lay.inactive_scale, 0.8);
      const lo = Math.max(0, Math.floor(f) - before - 1), hi = Math.min(L.length - 1, Math.ceil(f) + after + 1);
      for (let k = lo; k <= hi; k++) {
        const dist = k - f, ad = Math.abs(dist), lim = dist < 0 ? before : after, m = Math.min(ad, 1);
        let alpha = 1 + (io - 1) * m;
        if (ad > lim) alpha *= Math.max(0, 1 - (ad - lim));
        alpha *= gAlpha * op;
        if (alpha <= 0.004) continue;
        const sc = 1 + (isc - 1) * m;
        used.add(k);
        const [g, img] = this.lineImage(k, t, m);
        this.paste(ctx, img, X, Y + cs[k] - cf, alpha, sc, anchor, g.pad);
      }
    }
    if (this.gfxCache.size > 12) for (const [k, g] of this.gfxCache) if (!used.has(k) && g.img.base) g.release();
  }

  // ------------------------------------------------ visualizer
  spectrum(t, n) {
    const sr = this.sr, N = sr > 32000 ? 4096 : 2048;
    const pcm = this.pcm, i = Math.floor(t * sr), s0 = Math.max(0, i - N / 2);
    const re = new Float64Array(N), im = new Float64Array(N);
    for (let j = 0; j < N; j++) re[j] = (pcm[s0 + j] || 0) * (0.5 - 0.5 * Math.cos(2 * Math.PI * j / (N - 1)));
    const seg = pcm.subarray(s0, s0 + N);
    fft(re, im);
    const edges = Array.from({ length: n + 1 }, (_, j) => 40 * (11000 / 40) ** (j / n));
    const norm = 20 * Math.log10(N / 2048);
    const v = new Float64Array(n);
    for (let j = 0; j < n; j++) {
      const a = Math.ceil(edges[j] * N / sr), b = Math.max(Math.ceil(edges[j + 1] * N / sr), a + 1);
      let sum = 0;
      for (let q = a; q < b; q++) sum += Math.hypot(re[q] || 0, im[q] || 0);
      const db = 20 * Math.log10(sum / (b - a) + 1e-6) - norm + 2.5 * Math.log2(Math.sqrt(edges[j] * edges[j + 1]) / 100);
      v[j] = clamp((db - 5) / 45 * num(this.cfg.viz.sensitivity, 1), 0, 1);
    }
    return [v, seg];
  }

  drawViz(ctx, t) {
    const V = this.cfg.viz, n = Math.max(4, Math.round(num(V.bars, 48)));
    let [v, seg] = this.spectrum(t, n);
    const sm = num(V.smoothing);
    if (this.vizPrev && this.vizPrev[1].length === n && t - this.vizPrev[0] > 0 && t - this.vizPrev[0] < 0.2)
      v = v.map((x, j) => Math.max(x, this.vizPrev[1][j] * sm));
    this.vizPrev = [t, v];

    const style = V.style || 'bars', pos = V.position;
    const h = Math.max(2, Math.round(num(V.height, 0.18) * this.H));
    const col = rgba(V.color, V.opacity), fill = rgba(V.color, num(V.opacity) * num(V.fill_opacity));
    const thick = Math.max(1, Math.round(num(V.thickness, 3)));
    const mirror = V.mirror || pos === 'center';
    let w, lh, R = 0;
    if (style === 'circle') { R = num(V.radius, 0.18) * Math.min(this.W, this.H); w = lh = Math.round(2 * (R + h) + 4); }
    else { w = Math.max(n, Math.round(clamp(num(V.width, 1), 0.05, 1) * this.W)); lh = h; }

    const mg = Math.round(num(V.margin));
    const y = pos === 'top' ? mg : pos === 'center' ? Math.floor((this.H - lh) / 2)
      : pos === 'custom' ? Math.round(num(V.y, 0.75) * this.H - lh / 2) : this.H - lh - mg;
    let x = Math.round(num(V.x, 0.5) * this.W - w / 2);
    if (style !== 'circle') x = clamp(x, 0, this.W - w);

    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineJoin = 'round'; ctx.lineCap = 'butt';
    if (style === 'circle') {
      const c = w / 2, vv = V.mirror ? [...v, ...[...v].reverse()] : [...v], m = vv.length;
      ctx.lineWidth = Math.max(1, Math.floor(2 * Math.PI * R / m * (1 - num(V.gap, 0.3))));
      ctx.beginPath();
      vv.forEach((val, j) => {
        const a = -Math.PI / 2 + 2 * Math.PI * j / m, ln = Math.max(2, val * h), ca = Math.cos(a), sa = Math.sin(a);
        ctx.moveTo(c + ca * R, c + sa * R); ctx.lineTo(c + ca * (R + ln), c + sa * (R + ln));
      });
      ctx.stroke();
      if (V.ring) { ctx.lineWidth = thick; ctx.beginPath(); ctx.arc(c, c, R, 0, Math.PI * 2); ctx.stroke(); }
    } else if (style === 'bars') {
      const slot = w / n, bw = Math.max(1, slot * (1 - num(V.gap, 0.3)));
      ctx.beginPath();
      v.forEach((val, j) => {
        const x0 = j * slot + (slot - bw) / 2, bh = Math.max(2, val * h);
        const [y0, y1] = mirror ? [h / 2 - bh / 2, h / 2 + bh / 2] : pos === 'top' ? [0, bh] : [h - bh, h];
        ctx.roundRect(x0, y0, bw, y1 - y0, Math.min(bw / 2, 6));
      });
      ctx.fill();
    } else if (style === 'line') {
      const k = Math.max(16, Math.floor(w / 3)), gain = 3 * num(V.sensitivity, 1);
      ctx.lineWidth = thick; ctx.beginPath();
      for (let j = 0; j < k; j++) {
        const s = clamp((seg[Math.floor(j * (seg.length - 1) / (k - 1))] || 0) * gain, -1, 1);
        const px = j * w / (k - 1), py = h / 2 - s * (h / 2 - thick);
        j ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      }
      ctx.stroke();
    } else { // wave: smoothed spectrum curve, filled
      const k = Math.max(32, Math.floor(w / 6));
      const padded = [v[0], v[0], ...v, v[n - 1], v[n - 1]];
      const smv = v.map((_, j) => (padded[j] + padded[j + 1] + padded[j + 2] + padded[j + 3] + padded[j + 4]) / 5);
      const ys = Array.from({ length: k }, (_, j) => {
        const p = j * (n - 1) / (k - 1), i0 = Math.floor(p), i1 = Math.min(n - 1, i0 + 1);
        return smv[i0] + (smv[i1] - smv[i0]) * (p - i0);
      });
      const xs = ys.map((_, j) => j * w / (k - 1));
      const amp = ys.map(yv => yv * (mirror ? h / 2 : h - thick));
      const path = (pts, close) => {
        const p = new Path2D();
        if (close) p.moveTo(...close[0]);
        pts.forEach(([px, py], j) => (j || close) ? p.lineTo(px, py) : p.moveTo(px, py));
        if (close) { p.lineTo(...close[1]); p.closePath(); }
        return p;
      };
      ctx.lineWidth = thick;
      if (mirror) {
        const top = xs.map((px, j) => [px, h / 2 - amp[j]]), bot = xs.map((px, j) => [px, h / 2 + amp[j]]);
        const area = new Path2D();
        [...top, ...[...bot].reverse()].forEach(([px, py], j) => j ? area.lineTo(px, py) : area.moveTo(px, py));
        area.closePath();
        ctx.fillStyle = fill; ctx.fill(area);
        ctx.stroke(path(top)); ctx.stroke(path(bot));
      } else {
        const top = pos === 'top';
        const pts = xs.map((px, j) => [px, top ? amp[j] : h - amp[j]]);
        ctx.fillStyle = fill; ctx.fill(path(pts, top ? [[0, 0], [w, 0]] : [[0, h], [w, h]]));
        ctx.stroke(path(pts));
      }
    }
    ctx.restore();
  }

  drawProgress(ctx, t) {
    const P = this.cfg.progress, h = Math.max(1, Math.round(num(P.height, 8)));
    const y = P.position === 'top' ? 0 : this.H - h;
    ctx.fillStyle = rgba(P.track, P.track_opacity); ctx.fillRect(0, y, this.W, h);
    ctx.fillStyle = rgba(P.color); ctx.fillRect(0, y, this.W * clamp(t / Math.max(0.1, this.duration), 0, 1), h);
  }

  drawWatermark(ctx) {
    const Wm = this.cfg.watermark;
    const g = this.extraGfx('wm', Wm.text, Wm.font, num(Wm.size, 28), Wm.color), img = g.get('base');
    const m = num(Wm.margin), pos = Wm.position || 'bottom-right';
    const x = pos.endsWith('left') ? m - g.pad + img.width / 2 : this.W - m + g.pad - img.width / 2;
    const y = pos.startsWith('top') ? m - g.pad + img.height / 2 : this.H - m + g.pad - img.height / 2;
    this.paste(ctx, img, x, y, num(Wm.opacity, 0.6));
  }

  drawTitle(ctx, t) {
    const Ti = this.cfg.title, dur = num(Ti.duration);
    if (!(String(Ti.title).trim() || String(Ti.artist).trim()) || t >= dur || t < 0) return;
    const parts = [];
    if (String(Ti.title).trim())
      parts.push(this.extraGfx('title', Ti.title, Ti.font, num(Ti.size, 110), Ti.color,
        { ls: Ti.letter_spacing, ws: Ti.word_spacing, tf: Ti.transform }));
    if (parts[0]) parts[0].op = num(Ti.opacity, 1);
    if (String(Ti.artist).trim()) {
      const a = this.extraGfx('artist', Ti.artist, Ti.artist_font || Ti.font, num(Ti.artist_size, 60), Ti.artist_color,
        { ls: Ti.artist_letter_spacing, ws: Ti.artist_word_spacing, tf: Ti.artist_transform });
      a.op = num(Ti.artist_opacity, 1);
      Ti.artist_position === 'above' ? parts.unshift(a) : parts.push(a);
    }
    const fd = Math.min(num(Ti.fade, 0.8), dur / 2);
    const a = ease(fd > 0 ? Math.min(1, t / fd, (dur - t) / fd) : 1, 'inout');
    const gap = num(Ti.artist_gap, 20);
    const total = parts.reduce((s, g) => s + g.text_h, 0) + gap * (parts.length - 1);
    let y = num(Ti.y, 0.5) * this.H - total / 2;
    const x = num(Ti.x, 0.5) * this.W;
    for (const g of parts) { this.paste(ctx, g.get('base'), x, y + g.text_h / 2, a * clamp(g.op ?? 1, 0, 1)); y += g.text_h + gap; }
  }

  // ------------------------------------------------ one frame
  frame(ctx, t) {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    this.drawBg(ctx, t);
    if (this.pcm && this.cfg.viz.enabled) this.drawViz(ctx, t);
    if (this.cfg.progress.enabled) this.drawProgress(ctx, t);
    if (String(this.cfg.watermark.text).trim()) this.drawWatermark(ctx);
    const disc = this.cfg.disc.enabled && this.discImg;
    if (disc && this.cfg.disc.layer !== 'front') this.drawDisc(ctx, t);
    this.drawTitle(ctx, t);
    this.drawLines(ctx, t);
    if (disc && this.cfg.disc.layer === 'front') this.drawDisc(ctx, t);
    const fade = num(this.cfg.video.fade);
    if (fade > 0) {
      const a = Math.min((t - this.range_start) / fade, (this.range_end - t) / fade);
      if (a < 1) { ctx.globalAlpha = clamp(1 - a, 0, 1); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, this.W, this.H); }
    }
    ctx.restore();
  }
}
