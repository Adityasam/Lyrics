// ---------------------------------------------------------------- option schema
const EASE = [['out', 'Ease out'], ['inout', 'Ease in-out'], ['in', 'Ease in'], ['linear', 'Linear'], ['back', 'Overshoot']];
const ANIM_IN = [['none', 'None'], ['fade', 'Fade'], ['slide_up', 'Slide up'], ['slide_down', 'Slide down'], ['slide_left', 'Slide left'],
  ['slide_right', 'Slide right'], ['zoom', 'Zoom'], ['pop', 'Pop'], ['reveal', 'Typewriter / reveal']];
const ANIM_OUT = ANIM_IN.slice(0, 7);
const CASES = [['inherit', 'Same as lyrics'], ['none', 'As typed'], ['upper', 'UPPERCASE'], ['lower', 'lowercase'], ['title', 'Title Case']];
const RES = [['1920x1080', '1080p 16:9'], ['1280x720', '720p 16:9'], ['3840x2160', '4K 16:9'], ['1080x1920', 'Vertical 9:16 (Reels/Shorts)'],
  ['1080x1080', 'Square 1:1'], ['1080x1350', 'Portrait 4:5'], ['2560x1080', 'Ultrawide 21:9']];

const SCHEMA = [
  ['Text', true, [
    ['text.font', 'Font', 'font'],
    ['text.size', 'Size (px)', 'range', [12, 300, 1]],
    ['text.color', 'Color', 'color'],
    ['text.opacity', 'Opacity', 'range', [0, 1, 0.01]],
    ['text.transform', 'Case', 'select', [['none', 'As typed'], ['upper', 'UPPERCASE'], ['lower', 'lowercase'], ['title', 'Title Case']]],
    ['text.letter_spacing', 'Letter spacing', 'range', [-5, 40, 0.5]],
    ['text.word_spacing', 'Word spacing', 'range', [-20, 200, 1]],
    ['text.line_spacing', 'Line spacing', 'range', [0.7, 2.5, 0.05]],
    ['text.align', 'Align', 'select', [['center', 'Center'], ['left', 'Left'], ['right', 'Right']]],
    ['text.x', 'Position X', 'range', [0, 1, 0.01]],
    ['text.y', 'Position Y', 'range', [0, 1, 0.01]],
    ['text.max_width', 'Wrap width', 'range', [0.2, 1, 0.01]],
  ]],
  ['Mix fonts / colors', false, [
    ['text.mix_mode', 'Apply mix per', 'select', [['line', 'Line (cycle)'], ['word', 'Word (cycle)'], ['random', 'Word (random)']]],
    ['text.font_cycle', 'Font mix (ctrl-click)', 'fonts'],
    ['text.color_cycle', 'Color mix', 'text', 'e.g. #ffffff, #ffd23f, #ff5fa2'],
    ['text.size_variance', 'Size variance', 'range', [0, 0.6, 0.01]],
    ['', 'Per line: use Font/Size/Color columns in lyrics table. Per word: inline markup <code>&lt;font=Impact;size=1.4;color=#f33&gt;word&lt;/&gt;</code> (size ≤ 8 = multiplier, else px). <code>&lt;br&gt;</code> = line break.', 'hint'],
  ]],
  ['Stroke · Shadow · Box', false, [
    ['text.stroke_width', 'Stroke width', 'range', [0, 20, 1]],
    ['text.stroke_color', 'Stroke color', 'color'],
    ['text.shadow', 'Shadow', 'check'],
    ['text.shadow_color', 'Shadow color', 'color'],
    ['text.shadow_opacity', 'Shadow opacity', 'range', [0, 1, 0.01]],
    ['text.shadow_dx', 'Shadow X', 'range', [-40, 40, 1]],
    ['text.shadow_dy', 'Shadow Y', 'range', [-40, 40, 1]],
    ['text.shadow_blur', 'Shadow blur / glow', 'range', [0, 40, 1]],
    ['text.box', 'Background box', 'check'],
    ['text.box_color', 'Box color', 'color'],
    ['text.box_opacity', 'Box opacity', 'range', [0, 1, 0.01]],
    ['text.box_padding', 'Box padding', 'range', [0, 120, 1]],
    ['text.box_radius', 'Box radius', 'range', [0, 100, 1]],
  ]],
  ['Layout & animation', true, [
    ['layout.mode', 'Layout', 'select', [['single', 'Single line'], ['next', 'Current + next'], ['scroll', 'Scrolling list']]],
    ['layout.before', 'Lines before', 'num', [0, 10, 1]],
    ['layout.after', 'Lines after', 'num', [0, 10, 1]],
    ['layout.gap', 'Line gap (px)', 'range', [0, 200, 1]],
    ['layout.inactive_opacity', 'Inactive opacity', 'range', [0, 1, 0.01]],
    ['layout.inactive_scale', 'Inactive scale', 'range', [0.3, 1.2, 0.01]],
    ['layout.inactive_color', 'Inactive color', 'ocolor'],
    ['anim.in', 'In animation', 'select', ANIM_IN],
    ['anim.out', 'Out animation', 'select', ANIM_OUT],
    ['anim.in_duration', 'In / scroll time', 'range', [0, 2, 0.05]],
    ['anim.out_duration', 'Out time', 'range', [0, 2, 0.05]],
    ['anim.easing', 'Easing', 'select', EASE],
    ['anim.reveal_duration', 'Reveal time (0=line)', 'num', [0, 30, 0.1]],
    ['anim.hold', 'Hold until next line', 'check'],
    ['anim.default_duration', 'Default line length', 'num', [0.5, 30, 0.1]],
    ['anim.offset', 'Global offset (s)', 'num', [-10, 10, 0.05]],
  ]],
  ['Karaoke highlight', false, [
    ['anim.karaoke', 'Enable', 'check'],
    ['text.highlight_color', 'Highlight color', 'color'],
    ['anim.karaoke_style', 'Style', 'select', [['wipe', 'Smooth wipe'], ['words', 'Word by word']]],
    ['', 'Highlight sweeps across each line from its start to its end time. Style also applies to the Typewriter in-animation.', 'hint'],
  ]],
  ['Background', false, [
    ['bg.fit', 'Image fit', 'select', [['cover', 'Cover (crop)'], ['contain', 'Contain (blur fill)'], ['stretch', 'Stretch']]],
    ['bg.blur', 'Blur', 'range', [0, 40, 0.5]],
    ['bg.brightness', 'Brightness', 'range', [0.1, 2, 0.01]],
    ['bg.contrast', 'Contrast', 'range', [0.1, 2, 0.01]],
    ['bg.saturation', 'Saturation', 'range', [0, 2, 0.01]],
    ['bg.overlay_color', 'Tint color', 'color'],
    ['bg.overlay_opacity', 'Tint amount', 'range', [0, 1, 0.01]],
    ['bg.vignette', 'Vignette', 'range', [0, 1, 0.01]],
    ['bg.kenburns', 'Ken Burns zoom', 'range', [0, 0.4, 0.01]],
    ['bg.pan', 'Ken Burns pan', 'check'],
    ['bg.interval', 'Slide every (s)', 'num', [1, 600, 0.5]],
    ['bg.crossfade', 'Crossfade (s)', 'num', [0, 10, 0.1]],
    ['', 'Without an image:', 'hint'],
    ['bg.gradient', 'Gradient', 'check'],
    ['bg.color', 'Color 1', 'color'],
    ['bg.color2', 'Color 2', 'color'],
    ['bg.angle', 'Gradient angle', 'range', [0, 360, 1]],
  ]],
  ['Title card', false, [
    ['title.title', 'Song title', 'text'],
    ['title.duration', 'Show for (s)', 'num', [0, 60, 0.5]],
    ['title.x', 'Position X', 'range', [0, 1, 0.01]],
    ['title.y', 'Position Y', 'range', [0, 1, 0.01]],
    ['title.fade', 'Fade in/out (s)', 'range', [0, 3, 0.05]],
    ['title.font', 'Font', 'font', true],
    ['title.size', 'Size', 'range', [20, 300, 1]],
    ['title.color', 'Color', 'color'],
    ['title.opacity', 'Opacity', 'range', [0, 1, 0.01]],
    ['title.letter_spacing', 'Letter spacing', 'range', [-5, 60, 0.5]],
    ['title.word_spacing', 'Word spacing', 'range', [-20, 200, 1]],
    ['title.transform', 'Case', 'select', CASES],
  ]],
  ['Title card · artist', false, [
    ['title.artist', 'Artist name', 'text'],
    ['title.artist_position', 'Place', 'select', [['below', 'Below title'], ['above', 'Above title']]],
    ['title.artist_gap', 'Gap to title (px)', 'range', [-50, 300, 1]],
    ['title.artist_font', 'Font', 'font', '(same as title)'],
    ['title.artist_size', 'Size', 'range', [12, 300, 1]],
    ['title.artist_color', 'Color', 'color'],
    ['title.artist_opacity', 'Opacity', 'range', [0, 1, 0.01]],
    ['title.artist_letter_spacing', 'Letter spacing', 'range', [-5, 60, 0.5]],
    ['title.artist_word_spacing', 'Word spacing', 'range', [-20, 200, 1]],
    ['title.artist_transform', 'Case', 'select', CASES],
    ['', 'Title shows from 0s for the set duration. Editing these fields previews the title card. Lyrics starting during it will overlap — move one with Position Y.', 'hint'],
  ]],
  ['Audio visualizer', false, [
    ['viz.enabled', 'Enable', 'check'],
    ['viz.color', 'Color', 'color'],
    ['viz.opacity', 'Opacity', 'range', [0, 1, 0.01]],
    ['viz.bars', 'Bars', 'range', [8, 160, 1]],
    ['viz.style', 'Style', 'select', [['bars', 'Bars'], ['wave', 'Wave (spectrum)'], ['line', 'Line (oscilloscope)'], ['circle', 'Circle']]],
    ['viz.height', 'Height / bar length', 'range', [0.03, 0.6, 0.01]],
    ['viz.radius', 'Circle radius', 'range', [0.03, 0.45, 0.01]],
    ['viz.ring', 'Circle ring outline', 'check'],
    ['viz.thickness', 'Line thickness', 'range', [1, 20, 1]],
    ['viz.fill_opacity', 'Wave fill', 'range', [0, 1, 0.01]],
    ['viz.width', 'Width', 'range', [0.05, 1, 0.01]],
    ['viz.position', 'Position', 'select', [['bottom', 'Bottom'], ['top', 'Top'], ['center', 'Center'], ['custom', 'Custom (use Y)']]],
    ['viz.margin', 'Edge margin (px)', 'range', [0, 400, 1]],
    ['viz.y', 'Position Y (custom)', 'range', [0, 1, 0.01]],
    ['viz.x', 'Position X', 'range', [0, 1, 0.01]],
    ['viz.mirror', 'Mirrored', 'check'],
    ['viz.gap', 'Bar gap', 'range', [0, 0.9, 0.01]],
    ['viz.sensitivity', 'Sensitivity', 'range', [0.3, 3, 0.05]],
    ['viz.smoothing', 'Smoothing', 'range', [0, 0.95, 0.01]],
  ]],
  ['Music disc', false, [
    ['disc.enabled', 'Show disc', 'check'],
    ['disc.style', 'Style', 'select', [['vinyl', 'Vinyl record'], ['cd', 'CD']]],
    ['disc.image', 'Cover / label', 'image'],
    ['disc.label_color', 'Label color', 'color'],
    ['disc.label_text', 'Title on label', 'check'],
    ['disc.disc_color', 'Vinyl color', 'color'],
    ['disc.label_size', 'Label size', 'range', [0.15, 0.95, 0.01]],
    ['disc.size', 'Size', 'range', [0.1, 1.2, 0.01]],
    ['disc.x', 'Position X', 'range', [0, 1, 0.01]],
    ['disc.y', 'Position Y', 'range', [0, 1, 0.01]],
    ['disc.rpm', 'Speed (RPM)', 'range', [0, 120, 1]],
    ['disc.reverse', 'Spin counter-clockwise', 'check'],
    ['disc.pulse', 'Beat pulse', 'range', [0, 0.3, 0.01]],
    ['disc.opacity', 'Opacity', 'range', [0, 1, 0.01]],
    ['disc.grooves', 'Grooves', 'check'],
    ['disc.shine', 'Light reflection', 'check'],
    ['disc.shadow', 'Drop shadow', 'check'],
    ['disc.turntable', 'Turntable base (vinyl)', 'select', [['none', 'None'], ['black', 'Black'], ['wood', 'Wood'], ['silver', 'Silver'], ['white', 'White']]],
    ['disc.tonearm', 'Tonearm (vinyl)', 'check'],
    ['disc.arm_motion', 'Arm follows song (drops in, moves inward, lifts off)', 'check'],
    ['disc.layer', 'Layer', 'select', [['behind', 'Behind lyrics'], ['front', 'In front of lyrics']]],
    ['', 'Cover image fills the label (vinyl) or the whole disc (CD). Move lyrics beside the disc with Text → Position X, or add a Circle visualizer at the same position for a ring around it.', 'hint'],
  ]],
  ['Progress bar & watermark', false, [
    ['progress.enabled', 'Progress bar', 'check'],
    ['progress.color', 'Bar color', 'color'],
    ['progress.track', 'Track color', 'color'],
    ['progress.track_opacity', 'Track opacity', 'range', [0, 1, 0.01]],
    ['progress.height', 'Bar height', 'range', [1, 40, 1]],
    ['progress.position', 'Bar position', 'select', [['bottom', 'Bottom'], ['top', 'Top']]],
    ['watermark.text', 'Watermark text', 'text'],
    ['watermark.font', 'Font', 'font', true],
    ['watermark.size', 'Size', 'range', [10, 120, 1]],
    ['watermark.color', 'Color', 'color'],
    ['watermark.opacity', 'Opacity', 'range', [0, 1, 0.01]],
    ['watermark.position', 'Corner', 'select', [['bottom-right', 'Bottom right'], ['bottom-left', 'Bottom left'], ['top-right', 'Top right'], ['top-left', 'Top left']]],
    ['watermark.margin', 'Margin', 'range', [0, 200, 1]],
  ]],
  ['Export', true, [
    ['', 'Resolution', 'res'],
    ['video.width', 'Width', 'num', [64, 7680, 2]],
    ['video.height', 'Height', 'num', [64, 4320, 2]],
    ['video.fps', 'FPS', 'select', [[24, '24'], [25, '25'], [30, '30'], [50, '50'], [60, '60']]],
    ['video.crf', 'Quality (CRF, lower=better)', 'range', [12, 35, 1]],
    ['video.hw', 'Encoder', 'select', [['no-preference', 'Auto'], ['prefer-hardware', 'GPU (fastest)'], ['prefer-software', 'CPU']]],
    ['video.audio_bitrate', 'Audio bitrate', 'select', ['128k', '192k', '256k', '320k'].map(x => [x, x])],
    ['video.start', 'Start at (s)', 'num', [0, 36000, 0.1]],
    ['video.end', 'End at (s, 0=end)', 'num', [0, 36000, 0.1]],
    ['video.fade', 'Fade in/out (s)', 'num', [0, 10, 0.1]],
  ]],
];

// ---------------------------------------------------------------- state & helpers
const $ = s => document.querySelector(s);
const el = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'html') e.innerHTML = v; else if (k.startsWith('on')) e[k] = v;
    else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids);
  return e;
};
const getK = (o, k) => k.split('.').reduce((a, p) => a?.[p], o);
const setK = (o, k, v) => { const ps = k.split('.'); let a = o; ps.slice(0, -1).forEach(p => a = (a[p] ??= {})); a[ps.at(-1)] = v; };
const fmt = s => (s == null || s === '' || isNaN(s)) ? '' : `${Math.floor(s / 60)}:${(s % 60).toFixed(2).padStart(5, '0')}`;
const parseT = v => {
  v = String(v).trim(); if (!v) return null;
  const p = v.split(':').map(Number); if (p.some(isNaN)) return null;
  return p.reduce((a, b) => a * 60 + b, 0);
};
const merge = (d, o) => {
  if (typeof d !== 'object' || d === null || Array.isArray(d)) return o ?? d;
  const out = { ...d };
  for (const [k, v] of Object.entries(o || {})) out[k] = (k in d) ? merge(d[k], v) : v;
  return out;
};

let DEFAULTS, state, fonts = [];
const bindings = [];
const player = $('#player');
const save = () => { try { localStorage.setItem('motif', JSON.stringify(state)); } catch { } };

// ---------------------------------------------------------------- build option controls
function buildControls() {
  const root = $('#controls');
  for (const [title, open, fields] of SCHEMA) {
    const det = el('details', { open, 'data-open': open ? '1' : '0' }, el('summary', {}, title));
    det.addEventListener('toggle', () => { if (!$('#settingsSearch').value) det.dataset.open = det.open ? '1' : '0'; });
    for (const f of fields) det.append(buildField(f));
    root.append(det);
  }
}

// image picker row: thumbnail + choose + remove; stores the upload id at key k
function buildImageField(k, label) {
  const thumb = el('img', { class: 'mini-thumb', alt: '' });
  const file = el('input', { type: 'file', accept: 'image/*', hidden: true });
  const clear = el('button', { class: 'btn sm', title: 'Remove image' }, 'Remove');
  const pick = el('label', { class: 'btn sm' }, 'Choose…', file);
  const refresh = () => {
    const v = getK(state, k);
    thumb.hidden = clear.hidden = !v;
    if (v) thumb.src = `/media/${v}`;
  };
  file.onchange = async () => {
    const res = await upload('image', file.files); file.value = '';
    if (!res) return;
    setK(state, k, res.files[0].id); refresh(); changed();
  };
  clear.onclick = () => { setK(state, k, null); refresh(); changed(); };
  bindings.push({ k, type: 'image', refresh });
  return el('div', { class: 'row' }, el('span', {}, label), el('div', { class: 'imgpick' }, thumb, pick, clear));
}

function buildField([k, label, type, opt]) {
  if (type === 'hint') return el('div', { class: 'hint', html: label });
  if (type === 'image') return buildImageField(k, label);
  const row = el('label', { class: 'row' }, el('span', {}, label));
  let inp, out = el('output');
  switch (type) {
    case 'range':
      inp = el('input', { type: 'range', min: opt[0], max: opt[1], step: opt[2], title: 'Double-click to reset to default' });
      inp.ondblclick = () => { setK(state, k, structuredClone(getK(DEFAULTS, k))); refreshInputs(); changed(); };
      break;
    case 'num': inp = el('input', { type: 'number', min: opt[0], max: opt[1], step: opt[2] }); out = null; break;
    case 'color': inp = el('input', { type: 'color' }); out = null; break;
    case 'text': inp = el('input', { type: 'text', placeholder: opt || '' }); out = null; break;
    case 'check': inp = el('input', { type: 'checkbox' }); out = null; break;
    case 'select': inp = el('select'); opt.forEach(([v, t]) => inp.append(el('option', { value: v }, t))); out = null; break;
    case 'font': inp = el('select', { class: 'fontsel', 'data-blank': opt ? (typeof opt === 'string' ? opt : '(same as lyrics)') : '' }); out = null; break;
    case 'fonts': inp = el('select', { multiple: true, class: 'fontsel' }); out = null; break;
    case 'ocolor': {
      const cb = el('input', { type: 'checkbox' }), col = el('input', { type: 'color' });
      inp = el('div', { class: 'ocolor' }, cb, col); inp.cb = cb; inp.col = col; out = null; break;
    }
    case 'res': {
      inp = el('select', {}, el('option', { value: '' }, 'Custom'));
      RES.forEach(([v, t]) => inp.append(el('option', { value: v }, `${t} (${v})`)));
      inp.onchange = () => {
        if (!inp.value) return;
        const [w, h] = inp.value.split('x').map(Number);
        state.video.width = w; state.video.height = h; refreshInputs(); changed();
      };
      row.append(inp); bindings.push({ k: '', type, inp }); return row;
    }
  }
  row.append(inp); if (out) row.append(out);
  const b = { k, type, inp, out };
  bindings.push(b);
  const handler = () => {
    setK(state, k, readInput(b)); if (out) out.value = inp.value;
    // title card only exists at the very start: preview its middle so edits are visible
    changed();
    if (k.startsWith('title.')) { pvAt = Math.max(0, Math.min(Number(state.title.duration) || 0, 60) / 2); pvDirty = true; }
  };
  if (type === 'ocolor') { inp.cb.onchange = handler; inp.col.oninput = () => { inp.cb.checked = true; handler(); }; }
  else inp.addEventListener(type === 'range' || type === 'color' || type === 'text' ? 'input' : 'change', handler);
  return row;
}

function readInput({ type, inp }) {
  switch (type) {
    case 'range': case 'num': return inp.value === '' ? 0 : Number(inp.value);
    case 'check': return inp.checked;
    case 'fonts': return [...inp.selectedOptions].map(o => o.value);
    case 'ocolor': return inp.cb.checked ? inp.col.value : '';
    case 'select': return /^\d+$/.test(inp.value) ? Number(inp.value) : inp.value;
    default: return inp.value;
  }
}

function refreshInputs() {
  for (const b of bindings) {
    const { k, type, inp, out } = b;
    if (type === 'image') { b.refresh(); continue; }
    if (type === 'res') { inp.value = RES.some(r => r[0] === `${state.video.width}x${state.video.height}`) ? `${state.video.width}x${state.video.height}` : ''; continue; }
    const v = getK(state, k);
    if (type === 'check') inp.checked = !!v;
    else if (type === 'fonts') [...inp.options].forEach(o => o.selected = (v || []).includes(o.value));
    else if (type === 'ocolor') { inp.cb.checked = !!v; if (v) inp.col.value = v; }
    else inp.value = v ?? '';
    if (out) out.value = inp.value;
    if (type === 'range') fillRange(inp);
  }
  updateExportSummary();
}

function fillFontSelects() {
  document.querySelectorAll('select.fontsel').forEach(s => {
    s.innerHTML = '';
    if (s.dataset.blank) s.append(el('option', { value: '' }, s.dataset.blank));
    fonts.forEach(f => s.append(el('option', { value: f }, f)));
  });
  $('#fontCount').textContent = `${fonts.length} installed · upload .ttf / .otf`;
  refreshInputs();
  renderTable();
}

// ---------------------------------------------------------------- preview
// The preview is drawn in the browser by Renderer (static/renderer.js) on a <canvas>.
// A new Renderer is built (async: fonts / images / audio) whenever settings change;
// while it builds, the previous one keeps drawing.
let R = null, buildId = 0, buildTimer = null, pvDirty = true, pvAt = null;
const curTime = () => player.src ? player.currentTime : Number($('#scrub').value);
const pvCanvas = $('#pv'), pvCtx = pvCanvas.getContext('2d', { alpha: false });

function rebuild() {
  clearTimeout(buildTimer);
  buildTimer = setTimeout(async () => {
    const id = ++buildId;
    try {
      const r = await Renderer.create(structuredClone(state));
      if (id !== buildId) return;
      R = r;
      if (pvCanvas.width !== R.W || pvCanvas.height !== R.H) { pvCanvas.width = R.W; pvCanvas.height = R.H; }
      $('#pvErr').textContent = '';
      pvDirty = true;
    } catch (e) { console.error(e); $('#pvErr').textContent = e.message; }
  }, 40);
}
function drawPreview() {
  if (!R) return;
  try { R.frame(pvCtx, pvAt ?? curTime()); } catch (e) { console.error(e); $('#pvErr').textContent = e.message; }
  pvDirty = false;
}
const schedulePreview = () => { pvAt = null; pvDirty = true; };
function changed() { save(); rebuild(); updateExportSummary(); }

function timeline() {
  const dur = player.src && isFinite(player.duration) ? player.duration
    : Math.max(10, ...state.lines.map(l => (l.end ?? l.start ?? 0) + 3));
  $('#scrub').max = dur;
  $('#tdur').textContent = fmt(dur).replace(/\.\d+$/, '');
  updateExportSummary();
}

// slider fill (WebKit has no native "progress" part)
function fillRange(r) {
  const p = (Number(r.value) - Number(r.min)) / ((Number(r.max) - Number(r.min)) || 1) * 100;
  r.style.setProperty('--p', `${Math.max(0, Math.min(100, p))}%`);
}
document.addEventListener('input', e => { if (e.target.type === 'range') fillRange(e.target); });

function updateExportSummary() {
  if (!state) return;
  const V = state.video, n = state.lines.filter(l => l.start != null).length;
  const dur = Number($('#scrub').max) || 0;
  const len = (Number(V.end) || dur) - (Number(V.start) || 0);
  $('#exportSummary').textContent =
    `${V.width}×${V.height} · ${V.fps} fps · CRF ${V.crf} · ${fmt(Math.max(0, len)).replace(/\.\d+$/, '')} · ${n}/${state.lines.length} lines synced`;
}

// ---------------------------------------------------------------- media
async function upload(kind, files) {
  const fd = new FormData(); fd.append('kind', kind);
  [...files].forEach(f => fd.append('file', f));
  const r = await fetch('/api/upload', { method: 'POST', body: fd });
  if (!r.ok) { alert(await r.text()); return null; }
  return r.json();
}

function renderMedia() {
  $('#audioName').textContent = state.audio ? (state.audio_name || state.audio) : 'Choose a song';
  $('#dropAudio').classList.toggle('loaded', !!state.audio);
  if (state.audio && !player.src.endsWith(state.audio)) player.src = `/media/${state.audio}`;
  if (!state.audio) player.removeAttribute('src');
  const list = $('#bgList'); list.innerHTML = '';
  state.backgrounds.forEach((id, i) => list.append(el('div', { class: 'thumb' },
    el('img', { src: `/media/${id}` }),
    el('button', { title: 'Remove', onclick: () => { state.backgrounds.splice(i, 1); renderMedia(); changed(); } }, '×'))));
}

$('#fileAudio').onchange = async e => {
  const res = await upload('audio', e.target.files); e.target.value = '';
  if (!res) return;
  state.audio = res.files[0].id; state.audio_name = res.files[0].name;
  if (!state.title.title) state.title.title = res.files[0].name.replace(/\.[^.]+$/, '');
  renderMedia(); refreshInputs(); changed();
};
$('#fileBg').onchange = async e => {
  const res = await upload('image', e.target.files); e.target.value = '';
  if (!res) return;
  state.backgrounds.push(...res.files.map(f => f.id)); renderMedia(); changed();
};
$('#fileFont').onchange = async e => {
  const res = await upload('font', e.target.files); e.target.value = '';
  if (!res) return;
  fonts = (await MotifFonts.init()).map(f => f.name); fillFontSelects(); rebuild();
  alert(`Uploaded: ${res.files.map(f => f.name).join(', ')}`);
};

// ---------------------------------------------------------------- lyrics table
function syncTextarea() { $('#lyricsText').value = state.lines.map(l => l.text).join('\n'); }

function renderTable() {
  const tb = $('#tbl tbody'); tb.innerHTML = '';
  state.lines.forEach((ln, i) => {
    const fontSel = el('select', { onchange: e => { ln.font = e.target.value; changed(); } }, el('option', { value: '' }, '—'));
    fonts.forEach(f => fontSel.append(el('option', { value: f }, f)));
    fontSel.value = ln.font || '';
    const cb = el('input', { type: 'checkbox', title: 'Override color' });
    const col = el('input', { type: 'color', value: ln.color || '#ffffff' });
    cb.checked = !!ln.color;
    cb.onchange = () => { ln.color = cb.checked ? col.value : ''; changed(); };
    col.oninput = () => { cb.checked = true; ln.color = col.value; changed(); };
    const timeInput = key => {
      const inp = el('input', {
        class: 't', value: fmt(ln[key]), placeholder: key === 'end' ? 'auto' : '--',
        onchange: e => { ln[key] = parseT(e.target.value); e.target.value = fmt(ln[key]); tr.classList.toggle('unsynced', ln.start == null); changed(); timeline(); },
      });
      const stamp = el('button', {
        class: 'stamp', title: `Set ${key} = current time (right-click to clear)`,
        onclick: () => { ln[key] = +curTime().toFixed(2); updateRow(i); changed(); timeline(); },
        oncontextmenu: e => { e.preventDefault(); ln[key] = null; updateRow(i); changed(); },
      }, key === 'start' ? '⇤' : '⇥');
      return el('div', { class: 'tcell' }, inp, stamp);
    };
    const tr = el('tr', { class: ln.start == null ? 'unsynced' : '' },
      el('td', { class: 'n' }, i + 1),
      el('td', {}, timeInput('start')),
      el('td', {}, timeInput('end')),
      el('td', {}, el('input', { type: 'text', value: ln.text, oninput: e => { ln.text = e.target.value; syncTextarea(); changed(); } })),
      el('td', {}, fontSel),
      el('td', {}, el('input', { class: 'sz', type: 'number', min: 0, value: ln.size || '', placeholder: 'auto', onchange: e => { ln.size = Number(e.target.value) || null; changed(); } })),
      el('td', {}, el('div', { class: 'clr' }, cb, col)),
      el('td', {}, el('div', { class: 'acts' },
        el('button', { title: 'Seek here', onclick: () => seek(ln.start) }, '▶'),
        el('button', { title: 'Insert line below', onclick: () => { state.lines.splice(i + 1, 0, { text: '', start: null, end: null }); syncTextarea(); renderTable(); changed(); } }, '+'),
        el('button', { title: 'Delete line', onclick: () => { state.lines.splice(i, 1); syncTextarea(); renderTable(); changed(); } }, '×'))),
    );
    tb.append(tr);
  });
  highlightRows();
}

function seek(t) {
  if (t == null) return;
  if (player.src) player.currentTime = t; else { $('#scrub').value = t; }
  updateTimeLabel(); schedulePreview();
}

let lastHL = '';
function highlightRows() {
  const t = curTime();
  let playing = -1;
  state.lines.forEach((l, i) => { if (l.start != null && l.start + (state.anim.offset || 0) <= t) playing = i; });
  const key = `${playing}|${tap.on ? tap.i : -1}`;
  if (key === lastHL) return; lastHL = key;
  const rows = $('#tbl tbody').children;
  [...rows].forEach((r, i) => { r.classList.toggle('playing', i === playing); r.classList.toggle('target', tap.on && i === tap.i); });
  const focus = tap.on ? rows[tap.i] : rows[playing];
  if (focus && !player.paused) focus.scrollIntoView({ block: 'center', behavior: 'smooth' });
}

$('#btnApply').onclick = () => {
  const texts = $('#lyricsText').value.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  state.lines = texts.map((text, i) => ({ start: null, end: null, ...(state.lines[i] || {}), text }));
  renderTable(); changed(); timeline();
};

$('#fileLrc').onchange = async e => {
  const txt = await e.target.files[0].text(); e.target.value = '';
  const out = [];
  for (const raw of txt.split(/\r?\n/)) {
    const stamps = [...raw.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)];
    if (!stamps.length) {
      const m = raw.match(/^\[(ti|ar):(.*)\]$/i);
      if (m) state.title[m[1].toLowerCase() === 'ti' ? 'title' : 'artist'] = m[2].trim();
      continue;
    }
    const text = raw.replace(/\[[^\]]*\]/g, '').replace(/<\d+:\d+(\.\d+)?>/g, '').trim();
    for (const s of stamps) out.push({ text, start: +s[1] * 60 + +s[2], end: null });
  }
  out.sort((a, b) => a.start - b.start);
  // empty LRC lines mark the end of the previous line
  const lines = [];
  for (const l of out) {
    if (!l.text) { if (lines.length) lines.at(-1).end = l.start; } else lines.push(l);
  }
  state.lines = lines; syncTextarea(); renderTable(); refreshInputs(); changed(); timeline();
};

$('#btnLrc').onclick = () => {
  const ts = s => { const m = Math.floor(s / 60); return `[${String(m).padStart(2, '0')}:${(s % 60).toFixed(2).padStart(5, '0')}]`; };
  const L = state.lines.filter(l => l.start != null);
  let out = '';
  if (state.title.title) out += `[ti:${state.title.title}]\n`;
  if (state.title.artist) out += `[ar:${state.title.artist}]\n`;
  L.forEach((l, i) => {
    out += `${ts(l.start)}${l.text}\n`;
    if (l.end != null && (!L[i + 1] || L[i + 1].start - l.end > 0.05)) out += `${ts(l.end)}\n`;
  });
  download(new Blob([out], { type: 'text/plain' }), (state.title.title || 'lyrics') + '.lrc');
};

$('#btnAuto').onclick = () => {
  const L = state.lines, n = L.length;
  if (!n) return;
  const dur = player.src && isFinite(player.duration) ? player.duration : n * 4;
  if (!L.some(l => l.start != null)) { L.forEach((l, i) => l.start = +(i * dur / n).toFixed(2)); }
  else {
    for (let i = 0; i < n; i++) {
      if (L[i].start != null) continue;
      let a = i - 1; while (a >= 0 && L[a].start == null) a--;
      let b = i + 1; while (b < n && L[b].start == null) b++;
      const ta = a >= 0 ? L[a].start : 0, tb = b < n ? L[b].start : dur;
      for (let j = a + 1; j < b; j++) L[j].start = +(ta + (tb - ta) * (j - a) / (b - a)).toFixed(2);
    }
  }
  renderTable(); changed(); timeline();
};

document.querySelectorAll('[data-shift]').forEach(b => b.onclick = () => {
  const d = Number(b.dataset.shift);
  state.lines.forEach(l => { if (l.start != null) l.start = Math.max(0, +(l.start + d).toFixed(2)); if (l.end != null) l.end = Math.max(0, +(l.end + d).toFixed(2)); });
  renderTable(); changed();
});
$('#btnClear').onclick = () => {
  if (!confirm('Clear all start/end times?')) return;
  state.lines.forEach(l => { l.start = null; l.end = null; }); renderTable(); changed();
};

// ---------------------------------------------------------------- tap sync
const tap = { on: false, i: 0, hist: [] };
$('#btnTap').onclick = () => tap.on ? stopTap() : startTap();
function startTap() {
  if (!player.src) return alert('Upload audio first.');
  if (!state.lines.length) return alert('Add lyrics first (paste text, then "Apply text").');
  const firstUnsynced = state.lines.findIndex(l => l.start == null);
  tap.i = firstUnsynced >= 0 ? firstUnsynced : 0;
  if (firstUnsynced > 0) player.currentTime = Math.max(0, state.lines[firstUnsynced - 1].start - 1);
  else if (firstUnsynced === 0) player.currentTime = 0;
  tap.on = true; tap.hist = [];
  $('#btnTap').textContent = 'Stop sync'; $('#tapHelp').hidden = false;
  document.activeElement?.blur();
  player.play(); lastHL = ''; highlightRows();
}
function stopTap() {
  tap.on = false; $('#btnTap').textContent = 'Tap sync'; $('#tapHelp').hidden = true;
  player.pause(); renderTable(); changed();
}
document.addEventListener('keydown', e => {
  const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) && document.activeElement.type !== 'range';
  if (!tap.on) {
    if (e.code === 'Space' && !typing && player.src) { e.preventDefault(); player.paused ? player.play() : player.pause(); }
    return;
  }
  const t = +player.currentTime.toFixed(2), L = state.lines;
  if (e.code === 'Space') {
    e.preventDefault();
    if (tap.i >= L.length) return stopTap();
    tap.hist.push({ i: tap.i, start: L[tap.i].start, end: L[tap.i].end, prevEnd: L[tap.i - 1]?.end });
    L[tap.i].start = t; L[tap.i].end = null;
    tap.i++; lastHL = ''; highlightRows(); updateRow(tap.i - 1); save();
    if (tap.i >= L.length) setTimeout(stopTap, 50);
  } else if (e.code === 'KeyE') {
    e.preventDefault();
    const k = tap.i - 1; if (k < 0) return;
    tap.hist.push({ i: tap.i, endOnly: k, end: L[k].end });
    L[k].end = t; updateRow(k); save();
  } else if (e.code === 'KeyZ' || e.code === 'Backspace') {
    e.preventDefault();
    const h = tap.hist.pop(); if (!h) return;
    if (h.endOnly != null) { L[h.endOnly].end = h.end; updateRow(h.endOnly); return; }
    L[h.i].start = h.start; L[h.i].end = h.end;
    tap.i = h.i; player.currentTime = Math.max(0, t - 3);
    updateRow(h.i); lastHL = ''; highlightRows(); save();
  } else if (e.code === 'Escape') stopTap();
});
function updateRow(i) {
  const tr = $('#tbl tbody').children[i]; if (!tr) return;
  const [s, en] = tr.querySelectorAll('input.t');
  s.value = fmt(state.lines[i].start); en.value = fmt(state.lines[i].end);
  tr.classList.toggle('unsynced', state.lines[i].start == null);
}

// ---------------------------------------------------------------- player wiring
function updateTimeLabel() {
  const t = curTime(); $('#tlabel').textContent = fmt(t);
  if (document.activeElement !== $('#scrub')) { $('#scrub').value = t; fillRange($('#scrub')); }
}
// custom transport
const setPlayIcon = () => $('#btnPlay use').setAttribute('href', player.paused ? '#i-play' : '#i-pause');
$('#btnPlay').onclick = () => {
  if (!player.src) return alert('Upload audio first.');
  player.paused ? player.play() : player.pause();
};
player.addEventListener('play', setPlayIcon);
player.addEventListener('pause', setPlayIcon);
player.addEventListener('ended', setPlayIcon);
$('#volume').oninput = e => { player.volume = Number(e.target.value); };
fillRange($('#volume'));

// settings search: filter rows, open sections with matches
$('#settingsSearch').oninput = e => {
  const q = e.target.value.trim().toLowerCase();
  document.querySelectorAll('#controls details').forEach(d => {
    const title = d.querySelector('summary').textContent.toLowerCase();
    let any = false;
    d.querySelectorAll('.row, .hint').forEach(r => {
      const label = (r.classList.contains('hint') ? r : r.querySelector('span'))?.textContent.toLowerCase() || '';
      const hit = !q || title.includes(q) || label.includes(q);
      r.classList.toggle('dim', !hit); any ||= hit;
    });
    d.hidden = !any;
    if (q) d.open = any; else d.open = d.dataset.open === '1';
  });
};
player.addEventListener('play', schedulePreview);
player.addEventListener('seeked', schedulePreview);
player.addEventListener('loadedmetadata', timeline);
$('#scrub').oninput = e => { seek(Number(e.target.value)); };
(function tick() {
  if (state) {
    updateTimeLabel(); highlightRows();
    if (!player.paused) pvAt = null;
    if (pvDirty || !player.paused) drawPreview();
  }
  requestAnimationFrame(tick);
})();

// ---------------------------------------------------------------- project save / load
function download(blob, name) {
  const a = el('a', { href: URL.createObjectURL(blob), download: name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
$('#btnSave').onclick = () => download(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }), (state.title.title || 'motif-project') + '.json');
$('#fileProject').onchange = async e => {
  try { loadState(JSON.parse(await e.target.files[0].text())); } catch (err) { alert('Invalid project file: ' + err.message); }
  e.target.value = '';
};
$('#btnReset').onclick = () => { if (confirm('Reset all settings and lyrics?')) loadState({}); };
function loadState(s) {
  state = merge(structuredClone(DEFAULTS), s);
  refreshInputs(); renderMedia(); syncTextarea(); renderTable(); timeline(); changed();
}

// ---------------------------------------------------------------- export
// Export runs entirely in the browser (static/exporter.js): canvas frames → WebCodecs → MP4.
let exportUrl = null;
$('#btnExport').onclick = async () => {
  if (!state.lines.some(l => l.start != null) && !confirm('No lyrics are synced yet. Export anyway?')) return;
  if (!MotifExport.supported()) return alert('Export needs WebCodecs. Please open Motif in a recent Chrome or Edge.');
  let cancelled = false;
  player.pause();
  $('#dlLink').hidden = true; $('#btnExport').disabled = true; $('#btnCancel').hidden = false;
  $('#btnCancel').onclick = () => { cancelled = true; };
  $('#exportStatus').textContent = 'Starting…'; $('#exportBar').style.width = '0';
  const eta = s => fmt(s).replace(/\.\d+$/, '');
  try {
    const blob = await MotifExport.run(structuredClone(state), p => {
      $('#exportBar').style.width = (p.progress * 100).toFixed(1) + '%';
      $('#exportStatus').textContent = p.phase === 'Rendering'
        ? `Rendering ${(p.progress * 100).toFixed(1)}% · ${p.fps} fps · ETA ${eta(p.eta)}` : p.phase;
    }, () => cancelled);
    if (!blob) { $('#exportStatus').textContent = 'Cancelled.'; return; }
    if (exportUrl) URL.revokeObjectURL(exportUrl);
    exportUrl = URL.createObjectURL(blob);
    const a = $('#dlLink');
    a.href = exportUrl; a.download = (state.title.title || 'motif-video').replace(/[\\/:*?"<>|]+/g, '') + '.mp4'; a.hidden = false;
    $('#exportStatus').textContent = `Done · ${(blob.size / 1048576).toFixed(1)} MB`;
  } catch (e) {
    console.error(e);
    $('#exportStatus').textContent = `Error: ${e.message || e}`;
  } finally {
    $('#btnExport').disabled = false; $('#btnCancel').hidden = true;
  }
};

// ---------------------------------------------------------------- init
(async function init() {
  buildControls();
  DEFAULTS = structuredClone(MOTIF_DEFAULTS);
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem('motif') || localStorage.getItem('lyricstudio') || '{}'); } catch { }
  state = merge(structuredClone(DEFAULTS), saved);
  if (state.video.preset) delete state.video.preset;   // old server-side encoder option
  if (saved.disc && !('turntable' in saved.disc)) state.disc.tonearm = true;   // projects from before the arm was on by default
  refreshInputs(); renderMedia(); syncTextarea(); renderTable(); timeline();
  fonts = (await MotifFonts.init()).map(f => f.name);
  fillFontSelects();
  rebuild();
})();
