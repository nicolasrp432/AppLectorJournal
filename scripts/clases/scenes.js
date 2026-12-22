/* One pure timeline per lesson. Every animation uses an absolute delay, so seek(ms) can
   draw any frame on its own and a render never depends on the machine's speed. */
const NS = 'http://www.w3.org/2000/svg';
const OUT = 'cubic-bezier(.16,1,.3,1)', IO = 'cubic-bezier(.65,0,.35,1)';
let film, S;
const div = (css = '', html = '', cls = 'abs', to = S.el) => {
  const e = document.createElement('div');
  e.className = cls; e.style.cssText = css; e.innerHTML = html; to.append(e); return e;
};
const run = (e, frames, at, d, easing = OUT) =>
  e.animate(frames, { duration: Math.max(1, d * 1000), delay: at * 1000, fill: 'both', easing });
// A repeated move is one animation with iterations. Stacked copies would hide each other.
const loop = (e, frames, at, d, easing = 'ease') =>
  e.animate(frames, { duration: d * 1000, delay: at * 1000, fill: 'backwards', easing, iterations: Math.ceil((S.len + 1) / d) });
const up = (e, at = 0, y = 26, d = 0.75) =>
  run(e, [{ opacity: 0, transform: `translateY(${y}px)` }, { opacity: 1, transform: 'none' }], S.at + at, d);
const pop = (e, at = 0, d = 0.6) =>
  run(e, [{ opacity: 0, transform: 'scale(.82)' }, { opacity: 1, transform: 'none' }], S.at + at, d);
const fade = (e, at, from, to, d = 0.5) => run(e, [{ opacity: from }, { opacity: to }], S.at + at, d, 'ease');
const mark = (s) => s.replace(/\*(.+?)\*/g, '<span class="mark">$1</span>');
const text = (s, x, y, size, { w, align = 'left', weight = 700, color, lh = 1.12, delay = 0, cls = '' } = {}) => {
  const e = div(`left:${x}px;top:${y}px;font-size:${size}px;font-weight:${weight};line-height:${lh};text-align:${align};${w ? `width:${w}px;white-space:normal;` : ''}${color ? `color:${color};` : ''}`, mark(s), 't ' + cls);
  if (delay !== null) up(e, delay);
  return e;
};
const center = (s, y, size, o = {}) => text(s, 90, y, size, { w: 1100, align: 'center', ...o });
// Heading and note share one column, so a short heading never leaves a hole under it.
const stack = (rows, x, w, delay = 0.15) => {
  const c = div(`left:${x}px;top:0;height:640px;width:${w}px;display:flex;flex-direction:column;justify-content:center;gap:26px`);
  rows.filter(Boolean).forEach(([s, size, soft], i) =>
    up(div(`font-size:${size}px;letter-spacing:-.03em;line-height:${soft ? 1.4 : 1.05};font-weight:${soft ? 400 : 700};${soft ? 'color:#ffffffc4;letter-spacing:0' : ''}`, mark(s), '', c), delay + i * 0.25));
};
const svg = (inner, css = 'inset:0', box = '0 0 1280 720') =>
  div(css, `<svg width="100%" height="100%" viewBox="${box}" fill="none" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`);
const draw = (e, at, d = 1.2, ease = IO) => {
  const len = e.getTotalLength();
  e.style.strokeDasharray = len + 1;
  run(e, [{ strokeDashoffset: len + 1 }, { strokeDashoffset: 0 }], S.at + at, d, ease);
};
const q = (e, s) => [...e.querySelectorAll(s)];
const counter = (e, from, to, at, d) => { const s = S0(at); film.ticks.push((t) => {
  const p = Math.min(1, Math.max(0, (t - s) / d)); e.textContent = Math.round(from + (to - from) * (1 - (1 - p) ** 3));
}); };
let S0;

const CAST = {
  focus: ['#A3C632', '#F6FFAE', '#649938', 'M18 94V42a32 32 0 0 1 64 0v52Q82 104 50 104T18 94', 52],
  calm: ['#72ADD6', '#DCF8FF', '#4986C5', 'M4 95V58a46 46 0 0 1 92 0v37Q96 102 89 102H73Q66 102 66 95V78a16 16 0 0 0-32 0v17Q34 102 27 102H11Q4 102 4 95Z', 41],
  joy: ['#F5C64C', '#FFFAC2', '#EF9534', 'M5 57a45 45 0 1 0 90 0a45 45 0 1 0 -90 0', 54],
  swift: ['#F08D48', '#FFF0A6', '#E55F33', 'M37 20Q50 -1 63 20L93 82Q99 102 81 102H19Q1 102 7 82Z', 61],
  memo: ['#E99B92', '#FFE6CE', '#E46778', 'M24 55C22 14 76 9 77 54C105 56 106 100 80 101H22C-5 100 -5 59 24 55', 65],
  loci: ['#B798D3', '#F6EAFF', '#9465D0', 'M69 8Q62 24 77 44C102 79 80 104 49 104C11 104 1 66 27 42Q37 31 69 8', 65],
};
function guide(name, x, y, size, delay = 0, look = 1) {
  const [c, lit, base, path, eye] = CAST[name], id = 'g' + Math.random().toString(36).slice(2);
  const e = div(`left:${x}px;top:${y}px;width:${size}px;height:${size * 1.12}px;transform-origin:50% 92%`,
    `<svg width="100%" height="100%" viewBox="0 0 100 112"><defs><radialGradient id="${id}" cx=".32" cy=".2" r=".9"><stop stop-color="${lit}"/><stop offset=".55" stop-color="${c}"/><stop offset="1" stop-color="${base}"/></radialGradient></defs><ellipse cx="50" cy="104" rx="38" ry="5" fill="#0004"/><g class="b"><path d="${path}" fill="url(#${id})"/><g class="lid"><rect x="29" y="${eye - 9}" width="42" height="18" rx="9" fill="#FFFEF6"/><g class="p"><circle cx="41" cy="${eye}" r="5.4" fill="#102623"/><circle cx="59" cy="${eye}" r="5.4" fill="#102623"/></g></g></g></svg>`);
  run(e, [{ opacity: 0, transform: 'translateY(70px) scale(.9)' }, { opacity: 1, transform: 'none' }], S.at + delay, 0.9);
  const [b] = q(e, '.b'), [lid] = q(e, '.lid'), [p] = q(e, '.p');
  b.style.transformOrigin = '50px 104px'; lid.style.transformOrigin = `50px ${eye}px`;
  loop(b, [{ transform: 'none' }, { transform: 'scale(.985,1.025)', offset: 0.5 }, { transform: 'none' }], S.at, 2.6, 'ease-in-out');
  film.ticks.push(((s) => (t) => {
    const k = t - s;
    const blink = [1.5, 3.9, 6.8].some((v) => k > v && k < v + 0.13);
    lid.style.transform = `scaleY(${blink ? 0.1 : 1})`;
    p.style.transform = `translateX(${look * 4 * Math.min(1, Math.max(0, (k - 0.7) * 5))}px)`;
  })(S.at + delay));
  return e;
}

const LINE = 'Cada mañana, el faro despertaba al pueblo con su luz';
const kinds = {
  title(name) {
    const [a, b] = film.title;
    stack([[a, 88], b && [b, 32, 1]], 100, 740, 0.1);
    guide(name, 880, 190, 290, 0.2, -1);
  },
  big(s, size = 74, name) {
    text(s, name ? 100 : 90, 0, size, { w: name ? 740 : 1100, align: name ? 'left' : 'center', lh: 1.1, delay: 0.1 }).style.cssText += ';top:300px;translate:0 -50%';
    if (name) guide(name, 900, 230, 240, 0.25, -1);
  },
  voice(mode = 'open') {
    const bars = 34, w = 22;
    for (let i = 0; i < bars; i++) {
      const h = 40 + 190 * Math.abs(Math.sin(i * 0.55) * Math.cos(i * 0.21 + 0.5));
      const e = div(`left:${180 + i * 27.5}px;top:${310 - h / 2}px;width:${w - 8}px;height:${h}px;border-radius:9px;background:${i % 5 ? '#ffffff38' : 'var(--ac)'};transform-origin:center`);
      const soft = mode === 'mute' ? 0.05 : mode === 'soft' ? 0.35 : 1;
      film.ticks.push(((s, L) => (t) => {
        const k = t - s, on = Math.min(1, Math.max(0, k * 1.6 - i * 0.03));
        const m = mode === 'open' ? 1 : 1 + (soft - 1) * Math.min(1, Math.max(0, (k - L * 0.35) * 1.4));
        e.style.transform = `scaleY(${Math.max(0.05, on * m * (0.72 + 0.28 * Math.sin(k * 5 + i * 0.9)))})`;
      })(S.at, S.len));
    }
    if (mode === 'mute') {
      const c = svg('<circle cx="640" cy="310" r="128" stroke="var(--ac)" stroke-width="14"/><path d="M552 398 728 222" stroke="var(--ac)" stroke-width="14"/>');
      q(c, 'circle,path').forEach((p, i) => draw(p, S.len * 0.35 + i * 0.3, 0.7));
    }
  },
  scroll() {
    const p = svg('<path d="M340 130h600v350H340z" fill="#F4E3C4"/><rect x="310" y="104" width="660" height="44" rx="22" fill="#B97746"/><rect x="310" y="462" width="660" height="44" rx="22" fill="#B97746"/>');
    pop(p);
    for (let i = 0; i < 6; i++) {
      const l = div(`left:400px;top:${184 + i * 44}px;width:${[480, 470, 480, 440, 476, 300][i]}px;height:14px;border-radius:8px;background:#8B5E3C;transform-origin:left`);
      run(l, [{ transform: 'scaleX(0)' }, { transform: 'none' }], S.at + 0.6 + i * 0.32, 0.5);
    }
    const w = svg([0, 1, 2].map((i) => `<path d="M${1010 + i * 46} ${250 - i * 34}q${34 + i * 16} ${58 + i * 34} 0 ${116 + i * 68}" stroke="var(--ac)" stroke-width="12"/><path d="M${270 - i * 46} ${250 - i * 34}q${-34 - i * 16} ${58 + i * 34} 0 ${116 + i * 68}" stroke="var(--ac)" stroke-width="12"/>`).join(''));
    q(w, 'path').forEach((e, i) => loop(e, [{ opacity: 0 }, { opacity: 1, offset: 0.35 }, { opacity: 0 }], S.at + 0.8 + (i >> 1) * 0.22, 1.8));
  },
  strip(words, mode) {
    const all = words.split(' '), chars = all.join('').length;
    const size = Math.min(92, 1060 / (chars * 0.7)) * (mode === 'split' ? 1 : 1), row = div('left:0;right:0;top:262px;display:flex;justify-content:center;white-space:nowrap');
    let n = 0;
    all.forEach((w, i) => {
      const b = div(`position:relative;font-weight:700;font-size:${size}px;letter-spacing:.02em;display:flex`, '', '', row);
      [...w].forEach((ch) => {
        const c = div('position:relative', ch, '', b);
        if (mode === 'split') return;
        up(c, 0.15 + n++ * 0.045, 14, 0.4);
      });
      if (mode === 'split') {
        const mid = (all.length - 1) / 2;
        run(b, [{ transform: 'none', color: '#FBF8EE' }, { transform: `translateX(${(i - mid) * 15}px)`, color: i % 2 ? '#FBF8EE' : 'var(--ac)' }], S.at + 0.35 + i * 0.22, 0.8);
      }
    });
    if (mode === 'split') row.style.scale = '.92';
    if (mode === 'ask') kinds.ring(640, 440, 34, 1.6);
  },
  ring(x, y, r, delay = 0.4) {
    const e = svg(`<circle cx="${x}" cy="${y}" r="${r}" stroke="#ffffff26" stroke-width="9"/><circle class="k" cx="${x}" cy="${y}" r="${r}" stroke="var(--ac)" stroke-width="9" transform="rotate(-90 ${x} ${y})"/>`);
    fade(e, delay - 0.3, 0, 1); draw(q(e, '.k')[0], delay, Math.max(1.4, S.len - delay - 0.4), 'linear');
  },
  gap() {
    text('VII–VIII', 100, 120, 118, { delay: 0.1 });
    text('Copistas irlandeses', 104, 262, 30, { weight: 400, color: '#ffffffb8', delay: 0.3 });
    const line = div('left:100px;top:392px;display:flex;font-size:66px;font-weight:700;color:#3C2417;background:#F4E3C4;border-radius:22px;padding:18px 40px');
    pop(line, 0.4);
    ['in', 'principio', 'erat', 'verbum'].forEach((w, i) => {
      if (i) { const g = div('position:relative;height:80px;border-radius:8px;background:var(--ac)', '', '', line); run(g, [{ width: '0px' }, { width: '40px' }], S.at + 1.1 + i * 0.45, 0.7); }
      div('position:relative', w, '', line);
    });
  },
  timeline(items, active = items.length - 1) {
    const x = (i) => 190 + (900 * i) / (items.length - 1);
    const b = svg(`<path d="M190 300H1090" stroke="#ffffff30" stroke-width="8"/><path class="k" d="M190 300H${x(active)}" stroke="var(--ac)" stroke-width="8"/>`);
    draw(q(b, '.k')[0], 0.2, 1.5);
    items.forEach(([y, l], i) => {
      const on = i <= active, d = 0.3 + (on ? i * 0.5 : 0.1);
      pop(div(`left:${x(i) - 25}px;top:275px;width:50px;height:50px;border-radius:50%;background:${on ? 'var(--ac)' : 'var(--bg)'};box-shadow:0 0 0 8px ${i === active ? '#ffffff30' : 'var(--bg)'},inset 0 0 0 6px ${on ? 'var(--ac)' : '#ffffff40'}`), d);
      text(y, x(i) - 180, 176, 54, { w: 360, align: 'center', delay: d, color: i === active ? 'var(--ac)' : on ? '#fff' : '#ffffff70' });
      text(l, x(i) - 160, 362, 28, { w: 320, align: 'center', weight: 500, lh: 1.25, delay: d + 0.1, color: on ? '#fff' : '#ffffff70' });
    });
  },
  // Fixations: [character position, …]. A smaller number after a larger one is a look back.
  eyes(line, stops, note, y = 300) {
    const size = Math.min(48, 1120 / (line.length * 0.56));
    const e = text(line, 80, y, size, { delay: 0, weight: 500 });
    e.style.width = '1120px'; e.style.textAlign = 'center';
    const pen = document.createElement('canvas').getContext('2d'); pen.font = `500 ${size}px Lexend`; pen.letterSpacing = `${-0.025 * size}px`;
    const w = pen.measureText(line).width, x0 = 640 - w / 2;
    const xs = stops.map((s) => x0 + pen.measureText(line.slice(0, s)).width), cy = y + size * 0.6;
    const spot = div(`left:-64px;top:${cy - 48}px;width:128px;height:96px;border-radius:48px;background:var(--ac);opacity:.3`);
    const step = Math.min(0.62, (S.len - 1.4) / stops.length), t0 = 0.8;
    const arcs = svg(xs.map((x, i) => i ? `<path d="M${xs[i - 1]} ${cy - 70}Q${(x + xs[i - 1]) / 2} ${cy - 70 - Math.min(110, 50 + Math.abs(x - xs[i - 1]) * 0.35)} ${x} ${cy - 70}" stroke="${x < xs[i - 1] ? '#FFB27A' : 'var(--ac)'}" stroke-width="6"/>` : '').join('') + xs.map((x) => `<circle cx="${x}" cy="${cy - 70}" r="9" fill="#fff"/>`).join(''));
    q(arcs, 'path').forEach((p, i) => draw(p, t0 + (i + 1) * step - 0.14, 0.2));
    q(arcs, 'circle').forEach((p, i) => { p.style.transformBox = 'fill-box'; p.style.transformOrigin = 'center'; run(p, [{ transform: 'scale(0)' }, { transform: 'none' }], S.at + t0 + i * step, 0.25); });
    film.ticks.push(((s) => (t) => {
      const k = (t - s - t0) / step, i = Math.max(0, Math.min(xs.length - 1, Math.floor(k)));
      const f = Math.min(1, Math.max(0, (k - i) / 0.22)), from = xs[Math.max(0, i - 1)];
      spot.style.transform = `translateX(${from + (xs[i] - from) * (1 - (1 - f) ** 3)}px)`;
    })(S.at));
    if (note) center(note, y + 150, 40, { delay: 0.6, weight: 700, color: 'var(--ac)' });
  },
  blur(line, at) {
    const row = div('left:0;right:0;top:248px;display:flex;justify-content:center;font-weight:700;white-space:pre');
    const size = Math.min(76, 1150 / (line.length * 0.57));
    [...line].forEach((ch, i) => {
      const c = div(`position:relative;font-size:${size}px`, ch, '', row), d = Math.max(0, Math.abs(i - at) - 3);
      run(c, [{ filter: 'blur(0px)', opacity: 1 }, { filter: `blur(${Math.min(9, d * 1.25)}px)`, opacity: Math.max(0.28, 1 - d * 0.07) }], S.at + 0.9, 1);
    });
    up(row);
    const e = svg('<rect x="500" y="215" width="280" height="150" rx="75" stroke="var(--ac)" stroke-width="8"/>');
    draw(q(e, 'rect')[0], 0.9, 1);
    center('Zona nítida', 410, 34, { delay: 1.3, color: 'var(--ac)' });
  },
  page(mode, x = 400, dim = false) {
    const p = div(`left:${x}px;top:64px;width:480px;height:510px;overflow:hidden`, '', 'page');
    pop(p);
    const L = [[0, 280, 26]];
    for (let g = 0; g < 3; g++) for (let i = 0; i < 4; i++) L.push([64 + g * 142 + i * 28, i === 3 ? 230 : 392, 13, g, i]);
    const rows = L.map(([y, w, h, g, i]) => ({ g, i, y: y + 46, w, e: div(`left:44px;top:${y + 46}px;width:${w}px;height:${h}px;border-radius:8px;background:${g === undefined ? '#1E4A3D' : '#CFD3C2'}`, '', 'abs', p) }));
    const hi = (r, at, w = r.w) => run(div(`left:38px;top:${r.y - 6}px;width:${w + 12}px;height:26px;border-radius:9px;background:var(--mk);mix-blend-mode:multiply;transform-origin:left`, '', 'abs', p), [{ transform: 'scaleX(0)' }, { transform: 'none' }], S.at + at, 0.5);
    const lens = (stops, step = 0.55, size = 92) => {
      const e = div(`left:${-size / 2}px;top:${-size / 2}px;width:${size}px;height:${size}px;border-radius:50%;box-shadow:0 0 0 9px #123E34,0 12px 26px #0004;background:#ffffff38`, '', 'abs', p);
      run(e, stops.map(([X, Y]) => ({ transform: `translate(${X}px,${Y}px)`, easing: IO })), S.at + 0.7, step * stops.length, 'linear');
    };
    if (mode === 'search') { lens([[110, 60], [340, 140], [150, 250], [320, 330], [190, 384]], 0.75); hi(rows[10], 4.3); }
    if (mode === 'skim') [0, 1, 5, 9].forEach((k, i) => hi(rows[k], 0.8 + i * 0.75));
    if (mode === 'pick') { [0, 1, 5, 9].forEach((k) => hi(rows[k], 0.1)); [5, 6, 7, 8].forEach((k, i) => hi(rows[k], 1.8 + i * 0.4)); }
    if (mode === 'study') { rows.slice(1, 9).forEach((r, i) => hi(r, 0.8 + i * 0.5)); div(`left:${x + 520}px;top:150px;width:230px;height:150px;border-radius:26px;background:var(--ac)`); text('Con mis<br>palabras', x + 550, 182, 34, { color: '#14251f', delay: 1.5 }); }
    if (mode === 'lens') lens([[90, 130], [230, 130], [380, 130], [90, 158], [240, 158], [380, 158], [110, 186], [260, 186], [380, 186]], 0.5, 84);
    if (mode === 'back') { rows.slice(1, 8).forEach((r, i) => hi(r, 0.5 + i * 0.28)); lens([[60, 110], [380, 140], [120, 260], [380, 290], [380, 290], [60, 260]], 0.8, 70); }
    if (mode === 'pause') [4, 8, 12].forEach((k, i) => { const r = rows[k]; pop(div(`left:${r.w + 62}px;top:${r.y - 17}px;width:48px;height:48px;border-radius:50%;background:#123E34;color:#D7FF3F;font-size:24px;font-weight:700;display:grid;place-items:center`, '?', 'abs', p), 1 + i * 0.9); });
    if (mode === 'reread') for (let k = 0; k < 2; k++) rows.slice(1).forEach((r, i) => hi(r, 0.4 + k * 2.4 + i * 0.16));
    return p;
  },
  pageNote(mode, a, b) {
    kinds.page(mode, 700);
    stack([[a, 70], b && [b, 32, 1]], 100, 540);
  },
  balance(tilts, labels = ['Velocidad', 'Comprensión']) {
    const e = svg('<path d="M640 500V230M530 508h220" stroke="#ffffff50" stroke-width="16"/><g class="r"><path d="M330 230H950" stroke="var(--ac)" stroke-width="16"/><circle cx="640" cy="230" r="20" fill="#fff"/></g>');
    const [r] = q(e, '.r'); r.style.transformOrigin = '640px 230px';
    const pans = [330, 950].map((x, i) => {
      const p = div(`left:${x - 150}px;top:230px;width:300px;height:190px`, `<svg width="300" height="190" viewBox="0 0 300 190"><path d="M150 0 60 118M150 0l90 118" stroke="#ffffff70" stroke-width="6"/><path d="M36 118h228q-14 62-114 62T36 118Z" fill="${i ? '#FBF7EA' : 'var(--ac)'}"/></svg>`);
      const l = text(labels[i], x - 150, 436, 34, { w: 300, align: 'center', delay: 0.3 + i * 0.15 });
      return [p, l];
    });
    const n = tilts.length;
    film.ticks.push(((s, L) => (t) => {
      const k = Math.max(0, (t - s - 0.7) / ((L - 1.2) / n)), i = Math.min(n - 1, Math.floor(k)), f = Math.min(1, (k - i) * 2.2);
      const from = i ? tilts[i - 1] : 0, ease = 1 - (1 - Math.min(1, Math.max(0, f))) ** 3;
      const a = from + (tilts[i] - from) * ease + Math.sin(t * 1.7) * 0.5;
      r.style.transform = `rotate(${a}deg)`;
      const dy = Math.sin((a * Math.PI) / 180) * 310;
      pans.forEach((set, j) => set.forEach((p) => (p.style.translate = `0 ${j ? dy : -dy}px`)));
    })(S.at, S.len));
  },
  bars(items, note) {
    const max = Math.max(...items.map((i) => i[1])), h = 92, top = 300 - (items.length * (h + 26)) / 2;
    items.forEach(([l, v, hi, shown], i) => {
      const y = top + i * (h + 26);
      text(l, 90, y + 28, 32, { w: 330, align: 'right', weight: 500, delay: i * 0.18 });
      const b = div(`left:460px;top:${y}px;width:${(v / max) * 560}px;height:${h}px;border-radius:24px;background:${hi ? 'var(--ac)' : '#ffffff36'};transform-origin:left`);
      run(b, [{ transform: 'scaleX(0)' }, { transform: 'none' }], S.at + 0.35 + i * 0.2, 1.1);
      if (shown !== '') { const c = text('0', 484 + (v / max) * 560, y + 16, 54, { delay: 0.5 + i * 0.2 }); counter(c, 0, v, 0.35 + i * 0.2, 1.1); }
    });
    if (note) center(note, 520, 26, { weight: 400, color: '#ffffffa8', delay: 0.9 });
  },
  cards(items, active = -1) {
    const n = items.length, w = Math.min(350, 1100 / n - 24), x0 = 640 - (n * (w + 28) - 28) / 2;
    items.forEach(([icon, title, sub], i) => {
      const on = active === i || active === -1;
      const c = div(`left:${x0 + i * (w + 28)}px;top:150px;width:${w}px;height:330px;${active === i ? 'background:var(--ac);color:#14251f;' : ''}${on ? '' : 'opacity:.4;'}`, `<svg width="84" height="84" viewBox="0 0 24 24" fill="none" stroke="${active === i ? '#14251f' : 'var(--ac)'}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICON[icon]}</svg><div style="font-size:38px;font-weight:700;letter-spacing:-.03em;margin-top:34px;line-height:1.1">${title}</div>${sub ? `<div style="font-size:24px;opacity:.78;margin-top:12px;line-height:1.3">${sub}</div>` : ''}`, 'card');
      run(c, [{ opacity: 0, transform: 'translateY(40px)' }, { opacity: on ? 1 : 0.4, transform: 'none' }], S.at + 0.15 + i * (active === -1 ? 0.45 : 0.08), 0.75);
    });
  },
  counterUp(to, unit, struck) {
    const c = center('0', 170, 210, { delay: 0 }); counter(c, 80, to, 0.2, S.len * 0.55);
    center(unit, 420, 38, { weight: 500, color: '#ffffffb8', delay: 0.2 });
    if (struck) { const e = svg('<path d="M360 330 920 250" stroke="#FF8A70" stroke-width="18"/>'); draw(q(e, 'path')[0], S.len * 0.42, 0.45); }
  },
  split(parts, note) {
    let x = 110; const W = 1060;
    parts.forEach(([l, v, hi], i) => {
      const w = (W * v) / 100 - 10;
      const b = div(`left:${x}px;top:220px;width:${w}px;height:150px;border-radius:30px;background:${hi ? 'var(--ac)' : '#ffffff30'};transform-origin:left`);
      run(b, [{ transform: 'scaleX(0)' }, { transform: 'none' }], S.at + 0.2 + i * 0.5, 0.9);
      text(l, i ? x + 260 : x, 396, 32, { w: 420, weight: 500, delay: 0.5 + i * 0.5, lh: 1.25 });
      x += (W * v) / 100;
    });
    if (note) text(note, 110, 128, 46, { delay: 0.1 });
  },
  shift(a, b, from, to) {
    const box = div('left:110px;top:220px;width:1060px;height:160px;border-radius:32px;overflow:hidden;background:var(--ac)');
    pop(box); const l = div(`left:0;top:0;bottom:0;width:100%;background:#ffffff;opacity:.82;transform-origin:left`, '', 'abs', box);
    run(l, [{ transform: `scaleX(${from})` }, { transform: `scaleX(${to})` }], S.at + 1.1, S.len * 0.5, IO);
    text(a, 116, 402, 34, { delay: 0.3 }); text(b, 770, 402, 34, { w: 400, align: 'right', delay: 0.5, color: 'var(--ac)' });
  },
  decode(word) {
    const n = word.length, w = 132, x0 = 640 - (n * w) / 2;
    [...word].forEach((ch, i) => {
      const c = div(`left:${x0 + i * w}px;top:220px;width:${w - 14}px;height:150px;border-radius:26px;background:#ffffff1c;display:grid;place-items:center;font-size:88px;font-weight:700`, ch);
      pop(c, 0.15 + i * 0.22);
      run(c, [{ background: '#ffffff1c', color: '#fff' }, { background: 'var(--ac)', color: '#14251f' }], S.at + 1.9 + i * 0.07, 0.35);
    });
  },
  room(rain) {
    const e = svg(`<rect x="330" y="90" width="620" height="430" rx="34" fill="#FBF7EA"/><rect x="430" y="150" width="300" height="250" rx="18" fill="${rain ? '#9FB6C4' : '#BFE3EE'}"/><path d="M560 230a34 34 0 0 1 64-12 28 28 0 0 1 14 54h-84a24 24 0 0 1 6-42Z" fill="${rain ? '#E8EEF1' : '#fff'}"/><path d="M580 150v250M430 276h300" stroke="#B0895F" stroke-width="12"/><rect x="430" y="150" width="300" height="250" rx="18" stroke="#B0895F" stroke-width="16"/><path d="M840 262V446q0 22-20 22t-20-20" stroke="#123E34" stroke-width="11"/><path d="M758 306a82 82 0 0 1 164 0q-14-16-27 0-14-16-27 0-14-16-28 0-14-16-27 0-14-16-28 0-13-16-27 0Z" fill="#E77D5B"/><path d="M840 224v-14" stroke="#E77D5B" stroke-width="9"/>${rain ? Array.from({ length: 22 }, (_, i) => `<path class="d" d="M${450 + ((i * 53) % 270)} ${290 + ((i * 37) % 70)}l-7 26" stroke="#3F7690" stroke-width="6"/>`).join('') : ''}`);
    pop(e);
    q(e, '.d').forEach((d, i) => loop(d, [{ transform: 'translateY(-20px)', opacity: 0 }, { opacity: 1, offset: 0.4 }, { transform: 'translateY(36px)', opacity: 0 }], S.at + 0.3 + (i % 9) * 0.1, 0.9, 'linear'));
  },
  sentence(parts, y = 220, size = 58) {
    const e = div(`left:110px;top:${y}px;width:1060px;font-size:${size}px;font-weight:700;letter-spacing:-.025em;line-height:1.35;text-align:center`);
    parts.forEach(([s, hi, d], i) => {
      const sp = document.createElement('span'); sp.textContent = s; sp.style.cssText = 'border-radius:14px;padding:2px 6px'; e.append(sp, ' ');
      run(sp, [{ opacity: 0 }, { opacity: 1 }], S.at + (d ?? 0.15 + i * 0.7), 0.5, 'ease');
      if (hi) run(sp, [{ background: 'transparent', color: '#FBF8EE' }, { background: 'var(--ac)', color: '#14251f' }], S.at + (d ?? 0) + 1.2 + i * 0.5, 0.4, 'ease');
    });
  },
  bell() {
    const f = (x) => 440 - 270 * Math.exp(-(((x - 640) / 190) ** 2));
    let d = 'M150 440'; for (let x = 160; x <= 1130; x += 10) d += `L${x} ${f(x).toFixed(1)}`;
    const e = svg(`<path d="${d}V440Z" fill="var(--ac)" opacity=".18"/><path class="k" d="${d}" stroke="var(--ac)" stroke-width="10"/><path class="m" d="M640 440V150" stroke="#fff" stroke-width="6" stroke-dasharray="2 18"/>`);
    draw(q(e, '.k')[0], 0.1, 1.7); fade(q(e, '.m')[0], 1.2, 0, 1);
    text('Media', 540, 92, 38, { w: 200, align: 'center', delay: 1.3 });
    text('Más pausado', 190, 470, 30, { weight: 500, color: '#ffffffc0', delay: 0.8 }); text('Más ágil', 900, 470, 30, { w: 200, align: 'right', weight: 500, color: '#ffffffc0', delay: 0.8 });
  },
  flips() {
    div('left:380px;top:120px;width:520px;height:390px', '', 'page');
    for (let i = 0; i < 9; i++) {
      const p = div(`left:640px;top:120px;width:260px;height:390px;border-radius:0 26px 26px 0;background:${i % 2 ? '#F0EAD6' : '#FBF7EA'};transform-origin:left;backface-visibility:visible;box-shadow:inset 8px 0 16px #0001`, Array.from({ length: 8 }, (_, k) => `<div style="position:absolute;left:34px;top:${50 + k * 38}px;width:${k === 7 ? 110 : 190}px;height:11px;border-radius:6px;background:#CFD3C2"></div>`).join(''));
      run(p, [{ transform: 'perspective(1600px) rotateY(0)' }, { transform: 'perspective(1600px) rotateY(-180deg)' }], S.at + 0.5 + i * 0.32, 0.6, IO); p.style.zIndex = 9 - i;
    }
    const m = div('left:560px;top:230px;width:160px;height:160px;border-radius:50%;background:var(--ac);color:#14251f;display:grid;place-items:center;font-size:96px;font-weight:700;z-index:30', '?'); pop(m, 3.6);
  },
  formula() {
    const set = [['300', 'palabras'], ['÷'], ['1,5', 'minutos'], ['='], ['200', 'por minuto', 1]]; let x = 120;
    set.forEach(([a, b, hi], i) => {
      const w = b ? 260 : 100;
      text(a, x, 220, b ? 124 : 80, { w, align: 'center', delay: 0.2 + i * 0.5, color: hi ? 'var(--ac)' : b ? undefined : '#ffffff90' }).style.top = b ? '205px' : '238px';
      if (b) text(b, x, 372, 30, { w, align: 'center', weight: 500, color: '#ffffffb8', delay: 0.35 + i * 0.5 }); x += w + 20;
    });
  },
  checks(marks, note) {
    marks.forEach((ok, i) => {
      const y = 120 + i * 118;
      pop(div(`left:330px;top:${y}px;width:620px;height:94px;border-radius:26px;background:#ffffff14`), i * 0.2);
      up(div(`left:366px;top:${y + 38}px;width:${[330, 390, 290][i]}px;height:18px;border-radius:9px;background:#ffffff55`), i * 0.2 + 0.1);
      const e = div(`left:850px;top:${y + 16}px;width:62px;height:62px;border-radius:50%;background:${ok ? 'var(--ac)' : '#FF9A80'}`, `<svg viewBox="0 0 24 24" fill="none" stroke="#14251f" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${ok ? '<path d="m7 12.500 3.500 3.500 6.500-7.500"/>' : '<path d="m8 8 8 8M16 8l-8 8"/>'}</svg>`); pop(e, 0.9 + i * 0.5);
    });
    if (note) center(note, 492, 44, { delay: 2.4, color: 'var(--ac)' });
  },
  meters(rows) {
    rows.forEach(([l, a, b, end], i) => {
      const y = 150 + i * 190;
      text(l, 200, y, 38, { delay: i * 0.25 }); text(end, 880, y, 38, { w: 200, align: 'right', delay: i * 0.25 + 0.3, color: 'var(--ac)' });
      div(`left:200px;top:${y + 66}px;width:880px;height:44px;border-radius:22px;background:#ffffff1f`);
      const f = div(`left:200px;top:${y + 66}px;width:880px;height:44px;border-radius:22px;background:${b < 45 ? '#FF9A80' : 'var(--ac)'};transform-origin:left`);
      f.style.transform = 'none'; run(f, [{ clipPath: `inset(0 ${100 - a}% 0 0 round 22px)` }, { clipPath: `inset(0 ${100 - b}% 0 0 round 22px)` }], S.at + 0.5 + i * 0.35, 1.5, OUT);
    });
  },
  trend() {
    const ys = [410, 440, 372, 398, 330, 362, 292, 322, 246, 262, 206];
    const e = svg(`<path d="M190 490H1090" stroke="#ffffff30" stroke-width="6"/>${ys.map((y, i) => `<circle class="p" cx="${220 + i * 84}" cy="${y}" r="15" fill="#ffffff8c"/>`).join('')}<path class="k" d="M210 440C480 390 780 300 1080 210" stroke="var(--ac)" stroke-width="13"/>`);
    q(e, '.p').forEach((p, i) => fade(p, 0.15 + i * 0.16, 0, 1)); draw(q(e, '.k')[0], 2.1, 1.5);
    text('Semanas', 960, 508, 26, { weight: 500, color: '#ffffffa8', delay: 0.3 });
  },
  typing(a, b) {
    pop(div('left:170px;top:190px;width:940px;height:210px', '', 'page'));
    text(a, 222, 232, 34, { color: '#5A6B62', weight: 500, delay: 0.2 });
    const e = text('', 222, 292, 48, { color: '#14251f', delay: 0.2 });
    film.ticks.push(((s) => (t) => { e.textContent = b.slice(0, Math.max(0, Math.floor((t - s - 1.2) * 17))) + (Math.floor(t * 2) % 2 ? '|' : ' '); })(S.at));
  },
  dial(stops, labels) {
    const e = svg(`<path d="M340 450A300 300 0 0 1 940 450" stroke="#ffffff28" stroke-width="44"/><path class="k" d="M340 450A300 300 0 0 1 940 450" stroke="var(--ac)" stroke-width="44" opacity=".9"/><g class="n"><path d="M640 450V232" stroke="#fff" stroke-width="18"/></g><circle cx="640" cy="450" r="34" fill="#fff"/>`);
    draw(q(e, '.k')[0], 0.1, 1.3); const [n] = q(e, '.n'); n.style.transformOrigin = '640px 450px';
    run(n, stops.map((a) => ({ transform: `rotate(${a}deg)`, easing: IO })), S.at + 0.3, S.len - 0.8, 'linear');
    labels.forEach((l, i) => text(l, [120, 950][i], 432, 34, { w: 210, align: i ? 'left' : 'right', delay: 0.4 + i * 0.2 }));
  },
  two(rows, note) {
    rows.forEach(([a, b, hi], i) => {
      const y = 130 + i * 190, c = div(`left:190px;top:${y}px;width:900px;height:160px;`, `<div style="font-size:50px;font-weight:700;letter-spacing:-.02em">${a.replace(/\*(.)\*/g, '<span style="color:var(--ac);font-size:80px;line-height:0">$1</span>')}</div><div style="font-size:26px;opacity:.75;margin-top:8px">${b}</div>`, 'card');
      up(c, 0.15 + i * S.len * 0.38);
    });
  },
  chips(words, active) {
    words.forEach((w, i) => { const c = div(`left:640px;top:${118 + i * 128}px;translate:-50% 0;height:104px;padding:0 54px;border-radius:52px;font-size:52px;font-weight:700;display:grid;place-items:center;white-space:nowrap;background:${active === i ? 'var(--ac)' : '#ffffff17'};color:${active === i ? '#14251f' : '#fff'}`, w); pop(c, 0.3 + i * 0.6); });
  },
  curve(reviews) {
    let d = 'M190 150', k = '';
    if (!reviews) d += 'C280 340 420 430 1090 470'; else [[190, 420, 340], [420, 700, 290], [700, 1090, 215]].forEach(([a, b, y], i) => { d += `${i ? `L${a} 150` : ''}Q${a + (b - a) * 0.3} ${y - 20} ${b} ${y}`; k += `<circle class="p" cx="${b}" cy="${y}" r="0" fill="#fff"/>`; });
    const e = svg(`<path d="M190 130V500H1100" stroke="#ffffff38" stroke-width="7"/><path class="k" d="${d}" stroke="var(--ac)" stroke-width="13"/>${k}`);
    draw(q(e, '.k')[0], 0.4, S.len * 0.55, 'linear');
    text('Lo que recuerdas', 214, 84, 28, { weight: 500, color: '#ffffffb8', delay: 0.2 }); text('Días', 1030, 516, 28, { weight: 500, color: '#ffffffb8', delay: 0.2 });
    text('Esquema', 960, 84, 24, { w: 130, align: 'right', weight: 400, color: '#ffffff80', delay: 0.4 });
  },
  book(q1) {
    const e = svg('<path d="M640 180C560 130 440 126 330 146V476C440 456 560 460 640 510C720 460 840 456 950 476V146C840 126 720 130 640 180Z" fill="#FBF7EA"/><path d="M640 180V510" stroke="#CFC7AE" stroke-width="7"/>');
    run(e, [{ opacity: 1, transform: 'scaleX(1)' }, { opacity: 0, transform: 'scaleX(.42)' }], S.at + 0.9, 0.7, IO);
    const c = div('left:480px;top:130px;width:320px;height:400px;border-radius:14px 34px 34px 14px;background:var(--ac);box-shadow:inset 26px 0 0 #0002,0 40px 70px #0005;display:grid;place-items:center;font-size:190px;font-weight:700;color:#14251f', q1); pop(c, 1.5);
  },
  calendar(on, labels = {}, days = 14) {
    for (let i = 0; i < days; i++) {
      const x = 196 + (i % 7) * 130, y = 150 + Math.floor(i / 7) * 150, hit = on.includes(i);
      const c = div(`left:${x}px;top:${y}px;width:110px;height:120px;border-radius:26px;background:#ffffff14;display:grid;place-items:center;font-size:40px;font-weight:700;color:#ffffff80`, i + 1); up(c, i * 0.03, 14, 0.4);
      if (hit) { const n = on.indexOf(i); run(c, [{ background: '#ffffff14', color: '#ffffff80' }, { background: 'var(--ac)', color: '#14251f' }], S.at + 0.8 + n * 0.55, 0.4); if (labels[i]) text(labels[i], x - 40, y + 122, 22, { w: 190, align: 'center', weight: 500, color: 'var(--ac)', delay: 1 + n * 0.55 }); }
    }
  },
  notes(lines) {
    pop(div('left:300px;top:90px;width:680px;height:430px', '', 'page'));
    lines.forEach((l, i) => { const y = 150 + i * 120; pop(div(`left:350px;top:${y}px;width:62px;height:62px;border-radius:50%;background:var(--mk);color:#14251f;font-weight:700;font-size:32px;display:grid;place-items:center`, i + 1), 0.3 + i * 0.5); const b = div(`left:442px;top:${y + 22}px;width:${l}px;height:18px;border-radius:9px;background:#A9B3A2;transform-origin:left`); run(b, [{ transform: 'scaleX(0)' }, { transform: 'none' }], S.at + 0.8 + i * 0.7, 0.9, IO); });
  },
  rooms({ path, names, objects, walk, zoom }) {
    const R = [['Entrada', 150, 330], ['Cocina', 410, 190], ['Sofá', 670, 330], ['Ventana', 930, 190]];
    const w = svg('<path class="k" d="M250 410C330 410 400 270 510 270S690 410 770 410 940 270 1030 270" stroke="#ffffff50" stroke-width="10"/>');
    if (path) draw(q(w, '.k')[0], 0.3, 1.8);
    R.forEach(([n, x, y], i) => {
      const lit = names || walk; const c = div(`left:${x}px;top:${y - 90}px;width:200px;height:180px;border-radius:32px;background:${lit ? '#ffffff14' : 'var(--sf)'};box-shadow:inset 0 0 0 2px #ffffff22;display:grid;place-items:center`, `<svg width="104" height="104" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${objects?.[i] ? OBJ[objects[i]] : ROOM[i]}</svg>`);
      pop(c, path ? 0.4 + i * 0.35 : 0.05);
      if (lit || objects?.[i]) run(c, [{ background: '#3b2130' }, { background: 'var(--ac)' }, ...(walk ? [{ background: '#3b2130' }] : [])], S.at + 0.8 + i * (S.len - 1.8) / 4, walk ? 1.6 : 0.5, 'ease');
      text(n, x, y + 104, 28, { w: 200, align: 'center', weight: 500, delay: 0.2 + i * 0.1 });
    });
    if (walk) { const d = div('left:-20px;top:-20px;width:40px;height:40px;border-radius:50%;background:#fff;box-shadow:0 0 0 12px #ffffff30'); d.style.offsetPath = 'path("M250 410C330 410 400 270 510 270S690 410 770 410 940 270 1030 270")'; d.style.left = d.style.top = 0; run(d, [{ offsetDistance: '0%' }, { offsetDistance: '100%' }], S.at + 0.6, S.len - 1.2, IO); }
  },
  hill() {
    const D = 'M60 480C260 480 330 470 480 380S760 200 900 200 1120 230 1220 230';
    svg(`<path d="${D}V640H60Z" fill="#ffffff14"/><path d="${D}" stroke="var(--ac)" stroke-width="12"/>`);
    const b = div('left:0;top:0;width:150px;height:110px', '<svg width="150" height="110" viewBox="0 0 150 110" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><circle cx="34" cy="76" r="27"/><circle cx="116" cy="76" r="27"/><path d="M34 76 58 36h42l16 40M58 36l17 40h-41M75 76l25-40-5-14h14M52 30h15"/></svg>');
    b.style.offsetPath = `path("${D}")`; b.style.offsetAnchor = '50% 98%';
    run(b, [{ offsetDistance: '4%' }, { offsetDistance: '32%', offset: 0.28 }, { offsetDistance: '64%', offset: 0.8 }, { offsetDistance: '84%' }], S.at + 0.1, S.len, 'linear');
  },
  gears(active, note) {
    [['1', 'Despacio'], ['2', 'Cómodo'], ['3', 'Explorar']].forEach(([n, l], i) => {
      const on = i === active, r = on ? 116 : 78, x = 300 + i * 340, y = 280;
      const teeth = Array.from({ length: 12 }, (_, k) => `<rect x="91" y="2" width="18" height="24" rx="6" transform="rotate(${k * 30} 100 100)"/>`).join('');
      const g = div(`left:${x - r}px;top:${y - r}px;width:${r * 2}px;height:${r * 2}px`, `<svg viewBox="0 0 200 200" width="100%" height="100%" fill="${on ? 'var(--ac)' : '#ffffff30'}">${teeth}<circle cx="100" cy="100" r="82"/></svg>`);
      run(g, [{ transform: 'rotate(0)' }, { transform: `rotate(${[50, 130, 260][i]}deg)` }], S.at, S.len, 'linear');
      text(n, x - 60, y - (on ? 62 : 42), on ? 110 : 72, { w: 120, align: 'center', delay: 0.1, color: on ? '#14251f' : '#fff' });
      text(l, x - 140, 430, on ? 40 : 30, { w: 280, align: 'center', weight: on ? 700 : 400, delay: 0.15, color: on ? 'var(--ac)' : '#ffffffa0' });
    });
  },
  shiftGear() {
    [['No', 'Baja una marcha', 'M12 5v14M6 13l6 6 6-6'], ['Sí', 'Sube una marcha', 'M12 19V5M6 11l6-6 6 6']].forEach(([a, b, d], i) => {
      const c = div(`left:${150 + i * 510}px;top:140px;width:470px;height:350px;${i ? 'background:var(--ac);color:#14251f' : ''}`, `<svg width="96" height="96" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg><div style="font-size:76px;font-weight:700;margin-top:18px">${a}</div><div style="font-size:32px;margin-top:4px">${b}</div>`, 'card'); up(c, 0.2 + i * S.len * 0.4);
    });
  },
  pace() {
    const p = div('left:240px;top:80px;width:800px;height:470px', '', 'page'); pop(p);
    const lines = 7, dot = div('left:0;top:0;width:180px;height:40px;border-radius:14px;background:var(--mk);mix-blend-mode:multiply', '', 'abs', p);
    for (let i = 0; i < lines; i++) div(`left:60px;top:${54 + i * 56}px;width:${i === 6 ? 420 : 680}px;height:16px;border-radius:8px;background:${i > 1 && i < 5 ? '#8E9A8B' : '#CFD3C2'}`, '', 'abs', p);
    const speed = [0.5, 0.5, 1.15, 1.15, 1.15, 0.5, 0.4], T = speed.reduce((a, b) => a + b);
    film.ticks.push(((s, L) => (t) => { let k = Math.min(0.999, Math.max(0, (t - s - 0.6) / (L - 1))) * T, i = 0; while (k > speed[i]) k -= speed[i++]; dot.style.transform = `translate(${50 + (k / speed[i]) * (i === 6 ? 240 : 500)}px,${42 + i * 56}px)`; })(S.at, S.len));
  },
  weeks(active, title, sub) {
    for (let i = 0; i < 4; i++) {
      const on = i === active, done = i < active, y = 112 + i * 108;
      const c = div(`left:110px;top:${y}px;width:190px;height:88px;border-radius:28px;background:${on ? 'var(--ac)' : done ? '#ffffff38' : '#ffffff12'};color:${on ? '#14251f' : '#fff'};display:grid;place-items:center;font-size:32px;font-weight:700`, 'Semana ' + (i + 1));
      if (on) pop(c, 0.05); else c.style.opacity = done ? 1 : 0.55;
    }
    if (title) { stack([[title, 76], [sub, 34, 1]], 390, 780); }
    else { text('10 minutos<br>al día', 390, 190, 92, { delay: 0.2 }); }
  },
};
const ICON = {
  book: '<path d="M12 7C10 5.500 7 5.200 4 5.500V18c3-.3 6 0 8 1.500 2-1.500 5-1.800 8-1.500V5.500c-3-.3-6 0-8 1.500ZM12 7v12.500"/>', words: '<path d="M4 18 8.500 6 13 18M5.500 14h6M20 18v-7M20 14.500a3 3 0 1 0-6 0 3 3 0 1 0 6 0"/>',
  path: '<path d="M6 19h9a3.500 3.500 0 0 0 0-7H9a3.500 3.500 0 0 1 0-7h9M16 3l2.500 2L16 7"/>', find: '<path d="M4.500 10.500a6 6 0 1 0 12 0 6 6 0 1 0-12 0M15 15l5 5"/>', look: '<path d="M3 12s3.500-6 9-6 9 6 9 6-3.500 6-9 6-9-6-9-6ZM9.500 12a2.500 2.500 0 1 0 5 0 2.500 2.500 0 1 0-5 0"/>',
  pen: '<path d="m5 19 1-4L16.500 4.500l3 3L9 18ZM14 7l3 3"/>', clock: '<path d="M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0M12 7.500V12l3 2"/>', quiet: '<path d="M6 10a6 6 0 0 1 9.500-4.900M18 10c0 5 2 6 2 6H9M10 19a2.200 2.200 0 0 0 4 0M4 4l16 16"/>', same: '<path d="M5 4h9v12H5ZM9 19h10V8"/>',
  idea: '<path d="M9 17h6M10 20h4M8.500 14a6 6 0 1 1 7 0c-.6.6-.8 1.500-.8 3H9.300c0-1.500-.2-2.400-.8-3Z"/>', cloud: '<path d="M7 18a4 4 0 0 1-.5-8 5.500 5.500 0 0 1 10.500 1 3.500 3.500 0 0 1 .5 7Z"/>', ask: '<path d="M8.500 9a3.500 3.500 0 1 1 5 3.200c-1 .5-1.500 1-1.500 2.300M12 18.500v.1"/>', list: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.1M4 12h.1M4 18h.1"/>', tree: '<path d="M9 4h6v4H9ZM3 16h6v4H3ZM15 16h6v4h-6ZM12 8v4M6 16v-4h12v4"/>',
};
const ROOM = ['<path d="M6 21V4h12v17M3 21h18M15 12.500v.1"/>', '<path d="M4 11h16v9H4ZM8 11V7a3 3 0 0 1 6 0M4 15h16"/>', '<path d="M5 12V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v4M3 12a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v6H3ZM6 18v2M18 18v2"/>', '<path d="M5 4h14v15H5ZM12 4v15M5 11h14M3 20h18"/>'];
const OBJ = { clock: '<path d="M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M12 6v6l4 2.500"/>', boat: '<path d="M3 15h18l-3 5H6ZM11 13V3L5 13ZM13 13V6l5 7Z"/>', tiger: '<path d="m12 3 2.500 6 6.500.5-5 4.200 1.600 6.300L12 16.500 6.400 20 8 13.700 3 9.500 9.500 9Z"/>', bird: '<path d="M4 14c3-1 5-4 8-4 4 0 6-3 9-5-1 8-4 13-10 13H6M4 14l4 4"/>' };

const films = {
  'cuando-leer-sonaba': [['title', 'memo'], ['scroll'], ['strip', 'ARMA VIRUMQUE CANO TROIAE'], ['strip', 'EL TREN CRUZABA EL PUENTE AL AMANECER', 'ask'], ['strip', 'EL TREN CRUZABA EL PUENTE AL AMANECER', 'split'], ['gap'], ['timeline', [['S. VII', 'Irlanda separa las palabras'], ['S. X', 'Llega al continente'], ['Después', 'Se extiende la lectura en silencio']]], ['pageNote', 'back', 'A solas con el texto', 'Parar. Volver. Pensar.'], ['big', 'Leer es una técnica. *Se entrena.*', 78, 'memo']],
  'la-promesa': [['title', 'swift'], ['eyes', LINE, [3, 9, 17, 24, 33, 41, 49]], ['counterUp', 1000, 'palabras por minuto'], ['timeline', [['S. XIX', 'Los ojos avanzan a saltos'], ['1959', 'Cursos de lectura dinámica'], ['2016', 'La gran revisión']], 1], ['timeline', [['S. XIX', 'Los ojos avanzan a saltos'], ['1959', 'Cursos de lectura dinámica'], ['2016', 'La gran revisión']], 2], ['balance', [13]], ['cards', [['book', 'Lectura'], ['words', 'Vocabulario'], ['path', 'Método']]], ['counterUp', 1000, 'palabras por minuto', true]],
  'ojo-a-saltos': [['title', 'focus'], ['eyes', LINE, [3, 9, 17, 24, 33, 41, 49]], ['eyes', LINE, [3, 9, 17, 24, 33, 41, 49], '≈ 0,25 segundos'], ['blur', 'el faro despertaba al pueblo', 14], ['pageNote', 'lens', 'De parada en parada'], ['eyes', LINE, [3, 9, 17, 24, 14, 24, 33, 41, 49]], ['split', [['Mover los ojos, 10 %', 10], ['Reconocer y entender', 90, 1]], 'Tiempo de lectura'], ['cards', [['words', 'Reconocer palabras'], ['idea', 'Entender ideas']]]],
  'de-la-palabra-a-la-idea': [['title', 'memo'], ['decode', 'paraguas'], ['room', false], ['sentence', [['Marta miró el cielo,', 1], ['cerró la ventana', 1], ['y buscó el paraguas.', 1]]], ['room', true], ['shift', 'Esfuerzo en reconocer', 'Libre', 0.8, 0.35], ['shift', 'Reconocer', 'Entender', 0.35, 0.18], ['big', '¿Qué ha cambiado *en la escena*?', 78, 'memo']],
  'que-es-leer-rapido': [['title', 'swift'], ['counterUp', 238, 'palabras por minuto, de media, en inglés'], ['bars', [['Ficción', 260], ['No ficción', 238, 1], ['En voz alta', 183]], 'Palabras por minuto en inglés. Brysbaert, 2019'], ['bell'], ['balance', [0]], ['balance', [7, -8], ['Velocidad', 'Comprensión']], ['flips'], ['big', 'Tan rápido como puedas, *sin perder lo que buscas*.', 72, 'swift']],
  'punto-de-partida': [['title', 'swift'], ['cards', [['clock', 'Ritmo', 'Palabras por minuto'], ['idea', 'Comprensión', 'Aciertos sin mirar']], 0], ['formula'], ['checks', [1, 1, 0], '2 de 3'], ['meters', [['Velocidad', 0, 88, 'Alta'], ['Comprensión', 0, 30, 'Baja']]], ['cards', [['same', 'Textos parecidos'], ['clock', 'La misma hora'], ['quiet', 'Sin interrupciones']]], ['trend'], ['big', 'Busca *un punto de partida*, no un récord.', 72, 'swift']],
  'para-que-lees': [['title', 'joy'], ['cards', [['find', 'Buscar'], ['look', 'Explorar'], ['pen', 'Estudiar']]], ['pageNote', 'search', 'Buscar', 'Un dato y su frase completa.'], ['pageNote', 'skim', 'Explorar', 'Título, apartados y primeras frases.'], ['page', 'study', 280], ['pageNote', 'pick', 'Decide qué merece', 'Después, léelo entero.'], ['typing', 'Al terminar quiero saber…', 'por qué cambió la ruta del tren'], ['dial', [-62, 40, -10, 58], ['Detente', 'Acelera']]],
  'voz-interior': [['title', 'calm'], ['voice'], ['voice', 'mute'], ['balance', [-11], ['Sin voz interior', 'Comprensión']], ['sentence', [['Entonces, muy despacio,', 0], ['abrió', 1], ['la puerta.', 0]], 240, 68], ['two', [['Vamos a comer*,* niños.', 'Los niños están invitados.'], ['Vamos a comer niños.', 'Mejor no volver a esa casa.']]], ['voice', 'soft'], ['big', 'Si se resiste, *léela en voz alta*.', 78, 'calm']],
  'vuelve-atras': [['title', 'focus'], ['eyes', LINE, [3, 9, 17, 24, 14, 24, 33, 41, 49]], ['cards', [['cloud', 'Te has distraído'], ['ask', 'Algo no encaja']]], ['pageNote', 'back', 'Vuelve al último punto claro'], ['chips', ['aunque', 'salvo', 'sin embargo'], 0], ['sentence', [['El museo abre todos los días,', 0], ['aunque', 1], ['en enero cierra los lunes.', 0]], 220, 62], ['eyes', 'abre todos los días, aunque en enero cierra los lunes', [4, 13, 24, 34, 47, 23, 34, 47]], ['pageNote', 'pause', '¿Podrías contarlo?', 'Un segundo al final de cada párrafo.']],
  'repasa-antes': [['title', 'memo'], ['curve', false], ['pageNote', 'reread', 'Me suena', 'Reconocer no es recordar.'], ['bars', [['Releer', 42, 0, ''], ['Recordar', 56, 1, '']], 'Una semana después. Roediger y Karpicke, 2006'], ['book', '?'], ['calendar', [0, 1, 3, 7], { 0: 'Lees', 1: 'Mañana', 3: 'A los 3 días', 7: 'A la semana' }], ['curve', true], ['notes', [420, 360, 390]]],
  'palacio-memoria': [['title', 'loci'], ['rooms', { path: true }], ['rooms', { path: true }], ['rooms', { names: true }], ['rooms', { objects: ['clock', 'boat', 'tiger', 'bird'] }], ['two', [['Un reloj gigante', 'bloquea la entrada'], ['Un barco', 'navega en el fregadero']]], ['rooms', { walk: true, objects: ['clock', 'boat', 'tiger', 'bird'] }], ['cards', [['list', 'Listas', 'Muy útil'], ['tree', 'Esquemas', 'Muy útil'], ['book', 'Argumentos', 'Lee despacio']]]],
  'cambia-de-marcha': [['title', 'swift'], ['hill'], ['gears', 0], ['gears', 1], ['gears', 2], ['big', '¿Puedo contar *lo que acabo de leer*?', 78, 'swift'], ['shiftGear'], ['pace']],
  'plan-cuatro-semanas': [['title', 'focus'], ['weeks', 0, 'Mide y crea el hábito', 'La misma hora, el mismo sitio.'], ['weeks', 1, 'Bloques y atención', 'Sube de nivel solo si aciertas.'], ['weeks', 2, 'Recuerda sin mirar', 'Repasa al día siguiente y a los tres días.'], ['weeks', 3, 'Cambia de marcha', 'Textos distintos y niveles altos.'], ['meters', [['Ritmo', 48, 62, 'Sube'], ['Comprensión', 52, 80, 'Sube']]], ['calendar', [0, 1, 2, 3, 5, 6, 7, 8, 9]], ['big', 'Lo que más enseña a leer *es leer*.', 80, 'focus']],
};
const HUES = { origen: ['#2B1A15', '#FFBE8F', '#A3482B', '#7A2F3B'], ojos: ['#0D2733', '#8FDCFF', '#1C6B86', '#3B4A9A'], bases: ['#0D2B23', '#D7FF3F', '#1F6B52', '#6B8420'], mejor: ['#231A3D', '#D3BCFF', '#5B3FA6', '#8A3F7F'], maximo: ['#331320', '#FFA9B8', '#96324F', '#A3572B'] };

window.start = ({ slug, title, module, cues, seconds }) => {
  const [bg, ac, b1, b2] = HUES[module], el = document.getElementById('film');
  el.style.cssText = `--bg:${bg};--ac:${ac};--mk:${module === 'bases' ? '#D7FF3F' : ac};--sf:#ffffff12`;
  film = { ticks: [], title };
  S = { el, at: 0, len: seconds };
  [[b1, -220, -260, 760, 90], [b2, 760, 280, 720, -120]].forEach(([c, x, y, s, k]) => run(div(`left:${x}px;top:${y}px;width:${s}px;height:${s}px;background:${c}`, '', 'blob'), [{ transform: 'none' }, { transform: `translate(${k}px,${k * 0.6}px) scale(1.12)` }], 0, seconds, 'ease-in-out'));
  if (films[slug].length !== cues.length) throw Error(slug + ': ' + films[slug].length + ' escenas, ' + cues.length + ' frases');
  cues.forEach((cue, i) => {
    const end = cues[i + 1]?.at ?? seconds + 1, box = div('', '', 'scene', el);
    S = { el: box, at: cue.at, len: Math.min(end, seconds) - cue.at };
    S0 = (d) => cue.at + d;
    const [kind, ...args] = films[slug][i];
    kinds[kind](...args);
    run(box, [{ opacity: i ? 0 : 1 }, { opacity: 1 }], cue.at, i ? 0.35 : 0.01, 'ease');
    if (cues[i + 1]) {
      const out = box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 280, delay: (end - 0.28) * 1000, fill: 'forwards', easing: 'ease' });
      out.pause();
    }
    film.ticks.push((t) => { box.style.visibility = t < cue.at - 0.02 || t > end + 0.02 ? 'hidden' : 'visible'; });
  });
  const all = document.getAnimations(); all.forEach((a) => a.pause());
  window.seek = (t) => { all.forEach((a) => (a.currentTime = t * 1000)); film.ticks.forEach((f) => f(t)); };
  window.seek(0);
  return document.fonts.ready.then(() => all.length);
};
