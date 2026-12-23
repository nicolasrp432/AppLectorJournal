/* global div, run, loop, up, pop, fade, text, center, svg, q, draw, D, sfx, guide, kinds, ICON, OBJ, IO, OUT, film, S, S0 */
/* The graphics of the route and exercise films. Same rules as scenes.js: absolute delays only,
   and D(i, seconds) is the moment the voice says the word i of the shot's list `s`. */
Object.assign(ICON, {
  sun: '<path d="M7.500 12a4.500 4.500 0 1 0 9 0 4.500 4.500 0 1 0-9 0M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M18.700 5.300l-1.400 1.400M6.700 17.300l-1.400 1.400"/>',
  rain: '<path d="M7 14a4 4 0 0 1-.5-8 5.500 5.500 0 0 1 10.500 1 3.500 3.500 0 0 1 .5 7ZM8 17l-1 3M12.500 17l-1 3M17 17l-1 3"/>',
  boat: '<path d="M3 15h18l-3 5H6ZM11 13V3L5 13ZM13 13V6l5 7Z"/>', door: '<path d="M6 21V4h12v17M3 21h18M15 12.500v.1"/>',
  fish: '<path d="M3 12c3-5 9-6 13-1l5-3.500v9L16 13c-4 5-10 4-13-1ZM7.500 11v.1"/>',
  key: '<path d="M3.500 8.500a4.500 4.500 0 1 0 9 0 4.500 4.500 0 1 0-9 0M11.200 11.700 20 20.500M16.500 17l2.200-2.200M13.800 14.300l1.700-1.700"/>',
  compass: '<path d="M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M15.500 8.500l-2 5-5 2 2-5Z"/>', left: '<path d="M20 12H4M11 5l-7 7 7 7"/>', right: '<path d="M4 12h16M13 5l7 7-7 7"/>',
  stop: '<path d="M8 3h8l5 5v8l-5 5H8l-5-5V8ZM9 9v6M15 9v6"/>', pin: '<path d="M12 21c-4-5-7-8-7-11.500a7 7 0 0 1 14 0C19 13 16 16 12 21ZM9.500 9.500a2.500 2.500 0 1 0 5 0 2.500 2.500 0 1 0-5 0"/>',
  tag: '<path d="M3 4h8.500L21 13.500 13.500 21 3 11.500ZM7.500 8.500v.1"/>', gate: '<path d="M4 21V9a8 8 0 0 1 16 0v12M4 21h16M12 1.500V21"/>', seal: '<path d="M12 2.500l2.500 2.200 3.300-.3.700 3.300 2.900 1.700-1.400 3 1.400 3-2.900 1.700-.7 3.300-3.300-.3L12 22.300l-2.500-2.200-3.300.3-.7-3.300-2.900-1.700 1.400-3-1.400-3 2.900-1.700.7-3.300 3.300.3ZM8.500 12.200l2.500 2.500 4.500-4.800"/>',
  feather: '<path d="M20 4C12 4 7 9 6 17M4 20l2-3c7 0 12-3 14-13M9 13h6"/>', person: '<path d="M8.500 7a3.500 3.500 0 1 0 7 0 3.500 3.500 0 1 0-7 0M5 21v-3a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v3Z"/>',
  play: '<path d="M7 4.500v15l12-7.500Z"/>', check: '<path d="m4.500 12.500 5 5 10-11"/>',
});
const icon = (name, size, color = 'var(--ac)', w = 1.8) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${ICON[name]}</svg>`;
const DARK = '#14251f', CREAM = '#FBF3E0', WARM = '#FFB27A', RED = '#FF9A80';
const ease01 = (k) => { const v = Math.min(1, Math.max(0, k)); return v * v * (3 - 2 * v); };
const tick = (f) => { const s = S.at, L = S.len; film.ticks.push((t) => f(t - s, L)); };
const chip = (s, x, y, w, size = 34, on = false, at = 0) => { const e = div(`left:${x}px;top:${y}px;width:${w}px;height:${size * 1.9}px;border-radius:${size}px;background:${on ? 'var(--ac)' : '#ffffff1c'};color:${on ? DARK : '#fff'};font-size:${size}px;font-weight:700;letter-spacing:-.02em;display:grid;place-items:center;white-space:nowrap`, s); pop(e, at); return e; };
const light = (e, at, from = '#ffffff1c', color = '#fff') => run(e, [{ background: from, color }, { background: 'var(--ac)', color: DARK }], S.at + at, 0.3);
const sway = (e, at, a = 1.5, d = 2.8) => loop(e, [{ rotate: `${-a}deg` }, { rotate: `${a}deg`, offset: 0.5 }, { rotate: `${-a}deg` }], S.at + at, d, 'ease-in-out');
const wait = (at) => { // a ring that empties while the viewer thinks
  const e = svg('<circle cx="1200" cy="96" r="38" stroke="#ffffff26" stroke-width="10"/><circle class="k" cx="1200" cy="96" r="38" stroke="var(--ac)" stroke-width="10" transform="rotate(-90 1200 96)"/>');
  fade(e, at - 0.2, 0, 1); draw(q(e, '.k')[0], at, Math.max(1, S.len - at - 1.1), 'linear');
};
const person = (x, y, h, fill, dash) => { const k = h / 100; return `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-17 19a17 17 0 1 0 34 0 17 17 0 1 0-34 0M-30 100V74q0-30 30-30t30 30v26Z" fill="${dash ? 'none' : fill}" ${dash ? `stroke="${fill}" stroke-width="5" stroke-dasharray="9 9"` : ''}/></g>`; };
const box = (sel) => { sel.style.transformBox = 'fill-box'; sel.style.transformOrigin = 'center'; return sel; };

Object.assign(kinds, {
  // Wagons that couple one by one: each brings a longer group of words.
  wagons(parts) {
    const size = 33, w = parts.map((p) => p.length * size * 0.56 + 54), gap = 26, sum = w.reduce((a, b) => a + b + gap, -gap), k = Math.min(1, 1150 / sum); let x = 640 - (sum * k) / 2;
    div('left:0;top:424px;width:1280px;height:8px;background:#ffffff38'); const ties = div('left:-120px;top:440px;width:1600px;height:14px;background:repeating-linear-gradient(90deg,#ffffff30 0 34px,#0000 34px 78px)');
    run(ties, [{ transform: 'none' }, { transform: 'translateX(-78px)' }], S.at, 0.5, 'linear'); loop(ties, [{ transform: 'none' }, { transform: 'translateX(-78px)' }], S.at, 0.55, 'linear');
    parts.forEach((p, i) => {
      const W = w[i] * k, at = D(i, 0.3 + i * 0.6);
      const e = div(`left:${x}px;top:250px;width:${W}px;height:182px`, `${i ? `<div style="position:absolute;left:${-gap * k - 4}px;top:112px;width:${gap * k + 8}px;height:12px;background:#FBF3E0"></div>` : ''}<div style="position:absolute;inset:0 0 38px;border-radius:22px 22px 10px 10px;background:${i % 2 ? CREAM : 'var(--ac)'};color:${DARK};display:grid;place-items:center;font-size:${size * k}px;font-weight:700;letter-spacing:-.03em;white-space:nowrap;box-shadow:inset 0 -14px 0 #0002">${p}</div>${[0.22, 0.78].map((f) => `<div style="position:absolute;left:${W * f - 23}px;bottom:0;width:46px;height:46px;border-radius:50%;background:#14251f;border:9px solid ${WARM}"></div>`).join('')}`);
      run(e, [{ opacity: 1, transform: 'translateX(1300px)' }, { transform: 'translateX(-10px)', offset: 0.82, easing: 'ease-out' }, { opacity: 1, transform: 'none' }], S.at + at - 0.25, 0.6, 'cubic-bezier(.2,.8,.4,1)'); sfx('paso', at + 0.22, 1);
      up(div(`left:${x}px;top:150px;width:${W}px;text-align:center;font-size:74px;font-weight:700;color:var(--ac)`, p.split(' ').length), at + 0.1); x += W + gap * k;
    });
  },
  // One comma, two scenes. The first line stops where the comma is.
  comma() {
    [['No, espera.', 'Quédate un momento.', 1], ['No espera.', 'Se va sin ti.', 0]].forEach(([a, b, stop], i) => {
      const y = 104 + i * 238, at = D(i, 0.3 + i * 1.6);
      const c = div(`left:110px;top:${y}px;width:1060px;height:210px;${i ? '' : 'background:#ffffff1e'}`, '', 'card'); up(c, at - 0.1);
      const l = div(`left:44px;top:24px;font-size:76px;font-weight:700;letter-spacing:-.04em;white-space:pre`, i ? a : 'No<span style="color:var(--ac)">,</span> espera.', 'abs', c); up(l, at);
      up(div('left:48px;top:134px;font-size:32px;color:#ffffffc0', b, 'abs', c), at + 0.35);
      for (let k = 0; k < 22; k++) {
        const quiet = stop && k > 5 && k < 12, h = quiet ? 8 : 26 + 90 * Math.abs(Math.sin(k * 1.3 + i) * Math.cos(k * 0.4));
        const e = div(`left:${600 + k * 18}px;top:${105 - h / 2}px;width:10px;height:${h}px;border-radius:5px;background:${quiet ? WARM : 'var(--ac)'};transform-origin:center`, '', 'abs', c);
        run(e, [{ transform: 'scaleY(0)' }, { transform: 'none' }], S.at + at + 0.15 + k * 0.045, 0.25);
      }
      sfx('tick', at + 0.2, 0.9);
    });
  },
  // Two sentences and what follows from them without being written.
  clues(a, b, idea) {
    const at = [D(0, 0.3), D(1, 1.2), D(2, 2.2)];
    [[a, 130], [b, 330]].forEach(([s, y], i) => { const e = div(`left:90px;top:${y}px;width:560px;height:150px;border-radius:12px;padding:30px 34px;font-size:35px;font-weight:700;line-height:1.24;letter-spacing:-.02em;color:#17241f;rotate:${i ? 0.8 : -1}deg`, s.replace(/\*(.+?)\*/g, '<span style="background:linear-gradient(var(--mk),var(--mk)) 0 88%/100% .34em no-repeat">$1</span>'), 'page'); up(e, at[i]); sfx('lapiz', at[i] + 0.2, 0.7); });
    const l = svg('<path d="M664 206C760 206 760 292 836 300" stroke="var(--ac)" stroke-width="11"/><path d="M664 404C760 404 760 318 836 310" stroke="var(--ac)" stroke-width="11"/>'); q(l, 'path').forEach((p) => draw(p, at[2] - 0.4, 0.5));
    pop(div(`left:850px;top:190px;width:330px;height:230px;border-radius:44px;background:var(--ac);color:${DARK};display:grid;place-items:center;align-content:center;gap:12px;font-size:56px;font-weight:700;letter-spacing:-.04em`, icon('idea', 84, DARK) + idea), at[2]); sfx('brillo', at[2], 0.8);
  },
  // A different voice in each ear. `swap` turns the ignored one into another language.
  ears(a, b, swap) {
    const lane = (s, side) => {
      const e = div(`left:${side ? 772 : -20}px;top:${side ? 290 : 214}px;width:528px;height:92px;overflow:hidden;background:${side ? '#E0793D' : CREAM};border-radius:${side ? '46px 0 0 46px' : '0 46px 46px 0'};${side ? 'box-shadow:0 14px 34px #0005' : 'box-shadow:0 14px 34px #0005'}`); up(e, 0.1);
      const row = div(`${side ? 'left:0' : 'right:0'};top:20px;font-size:40px;font-weight:700;letter-spacing:-.02em;white-space:pre;color:#17241f`, s, 'abs', e);
      tick((k, L) => { row.style.transform = `translateX(${side ? 560 - k * 170 : -560 + k * 170}px)`; if (side && swap) e.style.filter = `grayscale(${ease01((k - 0.3) * 2)}) brightness(${1 - 0.25 * ease01((k - 0.3) * 2)})`; });
      return row;
    };
    lane(a, 0); const r = lane(b, 1);
    if (swap) { const d = D(0, S.len * 0.5); tick((k) => { r.textContent = k > d ? swap : b; r.style.color = k > d && k < d + 0.4 ? '#fff' : '#17241f'; }); center('¿Otro *idioma*? Ni cuenta', 470, 66, { delay: d + 0.5 }); sfx('duda', d + 0.5, 0.7); }
    const h = svg(`<path d="M640 150c-84 0-128 58-128 132 0 52 14 84 44 108 14 12 18 30 18 52h132c0-22 4-40 18-52 30-24 44-56 44-108 0-74-44-132-128-132Z" fill="var(--deep)" stroke="${CREAM}" stroke-width="9"/><path d="M506 262a134 134 0 0 1 268 0" stroke="${CREAM}" stroke-width="17"/><rect x="478" y="226" width="50" height="104" rx="25" fill="${CREAM}"/><rect x="752" y="226" width="50" height="104" rx="25" fill="#E0793D"/>`); pop(h, 0.05);
    [0, 1, 2].forEach((i) => { const p = box(q(svg(`<circle cx="640" cy="282" r="${26 + i * 20}" stroke="var(--ac)" stroke-width="8"/>`), 'circle')[0]); loop(p, [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, offset: 0.4 }, { opacity: 0, transform: 'scale(1.15)' }], S.at + 0.4 + i * 0.2, 1.4); });
    if (!swap) { text('Repite esta', 70, 336, 34, { weight: 500, color: CREAM, delay: 0.5 }); text('Deja pasar esta', 940, 412, 34, { weight: 500, color: WARM, delay: 0.7 }); }
  },
  // The same signal under changing rules: [{ rule, icon, word, options, ok }].
  rule(...states) {
    states.forEach((x, i) => {
      const from = i ? D(i - 1, (S.len * i) / states.length) : 0, to = i < states.length - 1 ? D(i, (S.len * (i + 1)) / states.length) : 99, hit = x.hit === undefined ? from + 1 : x.hit < 0 ? 98 : D(x.hit, from + 1);
      const g = div('inset:0'); tick((k) => { g.style.visibility = k >= from - 0.001 && k < to ? 'visible' : 'hidden'; });
      const plate = div(`left:390px;top:78px;width:500px;height:82px;border-radius:14px;background:var(--ac);color:${DARK};font-size:38px;font-weight:700;letter-spacing:-.02em;display:grid;place-items:center`, `<span>Sigue <b style="border-bottom:6px solid ${DARK}">${x.rule}</b></span>`, 'abs', g);
      run(plate, [{ transform: `perspective(700px) rotateX(${i ? 180 : 90}deg)` }, { transform: 'none' }], S.at + from, 0.45); if (i) sfx('latigazo', from, 0.8);
      const card = div(`left:440px;top:186px;width:400px;height:230px;border-radius:40px;background:${CREAM};display:grid;place-items:center`, `<div style="grid-area:1/1;opacity:.95">${icon(x.icon, 226, '#F2A679', 2.2)}</div><div style="grid-area:1/1;font-size:74px;font-weight:700;letter-spacing:.01em;color:#17302a;text-shadow:0 0 14px ${CREAM},0 0 14px ${CREAM},0 0 6px ${CREAM}">${x.word}</div>`, 'abs', g); if (!i) pop(card, 0.05);
      const n = x.options.length, w = 270;
      x.options.forEach((o, j) => {
        const e = div(`left:${640 - (n * (w + 24) - 24) / 2 + j * (w + 24)}px;top:446px;width:${w}px;height:84px;border-radius:42px;font-size:36px;font-weight:700;display:grid;place-items:center;background:#ffffff1c`, o, 'abs', g); if (!i) pop(e, 0.2 + j * 0.1);
        if (j === x.ok && hit < 90) { light(e, hit); run(e, [{ scale: 1 }, { scale: 1.13, offset: 0.5 }, { scale: 1.05 }], S.at + hit, 0.4); }
      });
      if (hit < 90) sfx('bien', hit, 0.8);
    });
  },
  // A chess board. `random` drops the pieces anywhere; the columns say how many were put back.
  chess(random, cols) {
    const c = 58, X = 110, Y = 92, P = { p: 'M0-16a9 9 0 1 0 .1 0ZM-7 2h14l6 18h-26Z', r: 'M-13-20h7v6h4v-6h4v6h4v-6h7v14h-26ZM-9-4H9l5 24h-28Z', k: 'M-3-26h6v6h6v6H3v6h-6v-6h-6v-6h6ZM-11-6h22l4 26h-30Z', b: 'M0-24c9 8 10 16 5 22h-10c-5-6-4-14 5-22ZM-8 2H8l5 18h-26Z' };
    const set = [['r', 0, 0, 1], ['k', 6, 0, 1], ['r', 5, 0, 1], ['p', 5, 1, 1], ['p', 6, 1, 1], ['p', 7, 2, 1], ['b', 3, 2, 1], ['p', 0, 1, 1], ['p', 1, 1, 1], ['p', 3, 3, 1], ['k', 6, 7, 0], ['r', 5, 7, 0], ['r', 0, 7, 0], ['p', 5, 6, 0], ['p', 6, 6, 0], ['p', 7, 5, 0], ['b', 2, 5, 0], ['p', 0, 6, 0], ['p', 1, 5, 0], ['p', 4, 4, 0], ['b', 4, 5, 0]];
    const spots = [51, 7, 28, 41, 62, 13, 33, 20, 55, 2, 46, 25, 9, 58, 37, 16, 30, 4, 49, 60, 22];
    const bd = div(`left:${X - 16}px;top:${Y - 16}px;width:${8 * c + 32}px;height:${8 * c + 32}px;border-radius:18px;background:#5B2E1C;box-shadow:0 40px 80px #0006`); pop(bd, 0);
    pop(div(`left:${X}px;top:${Y}px;width:${8 * c}px;height:${8 * c}px;background:conic-gradient(#C97B4A 25%,#F4E3C4 0 50%,#C97B4A 0 75%,#F4E3C4 0) 0 0/${2 * c}px ${2 * c}px`), 0);
    const step = Math.min(0.13, (S.len - 1.6) / set.length);
    set.forEach(([k, x, y, dark], i) => {
      const e = div(`left:${X}px;top:${Y}px;width:${c}px;height:${c}px`, `<svg viewBox="-29 -31 58 58" width="${c}" height="${c}"><path d="${P[k]}" fill="${dark ? '#2A1712' : '#FFF9EC'}" stroke="${dark ? '#F4E3C4' : '#5B2E1C'}" stroke-width="2.600" stroke-linejoin="round"/></svg>`), at = (a, b) => `translate(${a * c}px,${b * c}px)`;
      if (random) { const s = spots[i]; run(e, [{ transform: at(x, y) }, { transform: `${at((x + (s % 8)) / 2, -1)} rotate(${i % 2 ? 200 : -200}deg)`, offset: 0.45 }, { transform: at(s % 8, s >> 3) }], S.at + D(0, 0.3) + i * 0.018, 0.75, IO); }
      else { run(e, [{ opacity: 0, transform: `${at(x, y)} translateY(-60px)` }, { opacity: 1, transform: at(x, y) }], S.at + 0.3 + i * step, 0.3); if (i % 2) sfx('tick', 0.3 + i * step + 0.2, 0.6); }
    });
    if (random) sfx('latigazo', D(0, 0.3), 0.9);
    cols.forEach(([label, v, shown], i) => {
      const x = 700 + i * 260, at = D(i + (random ? 1 : 0), 1 + i * 0.8), base = 470, e = div(`left:${x}px;top:${base - v * 13}px;width:190px;height:${v * 13}px;border-radius:24px 24px 0 0;background:${i ? '#ffffff55' : 'var(--ac)'};transform-origin:bottom`);
      run(e, [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1.04)', offset: 0.7 }, { transform: 'none' }], S.at + at, 0.6); sfx('pop', at, 0.9); text(shown, x - 50, base - v * 13 - 72, 50, { w: 290, align: 'center', delay: at + 0.15 }); text(label, x - 50, base + 18, 28, { w: 290, align: 'center', weight: 500, color: '#ffffffc8', delay: 0.4 });
    });
    div('left:680px;top:470px;width:490px;height:6px;border-radius:3px;background:#ffffff40');
  },
  // Things that hold on to one another.
  chain(items, big = 0) {
    const n = items.length, w = Math.min(big ? 250 : 236, 1080 / n - 34), step = w + 50, x0 = 640 - (n * step - 50) / 2;
    items.forEach(([ic, label], i) => {
      const at = D(i, 0.3 + i * 0.6);
      if (i) { const l = svg(`<path d="M${x0 + i * step - 62} 300h74" stroke="${WARM}" stroke-width="15"/>`); draw(q(l, 'path')[0], at + 0.12, 0.25); l.style.zIndex = 2; fade(l, at + 0.12, 0, 1, 0.02); sfx('tick', at + 0.2, 0.9); }
      const e = div(`left:${x0 + i * step}px;top:${300 - w / 2}px;width:${w}px;height:${w}px;border-radius:${w * 0.2}px;background:${i % 2 ? CREAM : 'var(--ac)'};display:grid;place-items:center`, icon(ic, w * 0.56, DARK, 1.7));
      run(e, [{ opacity: 0, transform: 'translateX(180px) rotate(8deg)' }, { opacity: 1, transform: 'none' }], S.at + at, 0.5); sfx('pop', at, 0.8);
      if (big) { const b = div(`left:${x0 + i * step + w / 2 - 28}px;top:${300 - w / 2 - 76}px;width:56px;height:56px;border-radius:50%;background:#ffffff24;font-size:30px;font-weight:700;display:grid;place-items:center`, i + 1); pop(b, at + 0.1); }
      text(label, x0 + i * step - 30, 300 + w / 2 + 22, 38, { w: w + 60, align: 'center', delay: at + 0.12 });
    });
  },
  // Groups of people: [count, label, state] with state on, off or gone (only an outline).
  people(groups, note, size = 84) {
    const n = groups.length, W = 1100 / n;
    groups.forEach(([count, label, state = 'on', shown = count], g) => {
      const at = D(g, 0.3 + g * 0.7), cols = Math.min(n > 1 ? 5 : 12, count), rows = Math.ceil(count / cols), h = Math.min(size, 300 / rows - 8), dx = h * 0.78, cx = 90 + W * (g + 0.5);
      const e = svg(Array.from({ length: count }, (_, i) => person(cx + ((i % cols) - (Math.min(cols, count) - 1) / 2) * dx, 416 - (rows - Math.floor(i / cols)) * (h + 8), h, state === 'on' ? 'var(--ac)' : state === 'gone' ? WARM : '#ffffff70', state === 'gone')).join(''));
      q(e, 'g').forEach((p, i) => { p.style.opacity = 0; run(p, [{ opacity: 0 }, { opacity: 1 }], S.at + at + i * (0.5 / count), 0.25); }); sfx('pop', at, 0.8); sfx('tick', at + 0.25, 0.6);
      if (shown !== '') text(String(shown), cx - W / 2, 424, 66, { w: W, align: 'center', delay: at + 0.2, color: state === 'gone' ? WARM : state === 'on' ? 'var(--ac)' : '#fff' }); text(label, cx - W / 2, shown === '' ? 436 : 506, shown === '' ? 44 : 32, { w: W, align: 'center', weight: shown === '' ? 700 : 500, delay: at + 0.25 });
    });
    if (note) center(note, 566, 28, { weight: 400, color: '#ffffffb0', delay: 0.8 });
  },
  // Leave the page to judge it: new windows open to the sides.
  lateral(names) {
    const win = (x, y, w, h, title, on) => { const e = div(`left:${x}px;top:${y}px;width:${w}px;height:${h}px;border-radius:22px;overflow:hidden;background:#FBF7EA;color:#17241f;box-shadow:0 30px 70px #0007`, `<div style="height:56px;background:${on ? 'var(--ac)' : '#E9DDC2'};display:flex;align-items:center;gap:9px;padding:0 20px;font-size:25px;font-weight:700">${[RED, '#F5C64C', '#8FB996'].map((c) => `<i style="width:14px;height:14px;border-radius:50%;background:${c}"></i>`).join('')}<span style="margin-left:10px">${title}</span></div>${Array.from({ length: Math.floor((h - 90) / 34) }, (_, i) => `<div style="margin:${i ? 18 : 30}px 24px 0;width:${[78, 86, 70, 84, 60, 80, 74, 50][i % 8]}%;height:16px;border-radius:8px;background:#CFD3C2"></div>`).join('')}`); return e; };
    names.forEach(([t, x, y], i) => { const at = D(i, 0.7 + i * 0.6), e = win(x, y, 330, 290, t, 1); run(e, [{ opacity: 0, transform: `translateX(${x < 500 ? 330 : -330}px) scale(.8)` }, { opacity: 1, transform: 'none' }], S.at + at, 0.55); sfx('papel', at, 0.8); });
    const m = win(450, 120, 380, 400, 'La página'); m.style.zIndex = 2; pop(m, 0); run(m, [{ filter: 'brightness(1)', scale: 1 }, { filter: 'brightness(.62)', scale: 0.9 }], S.at + D(0, 0.7), 0.6);
  },
  // A verdict stamped on each sentence.
  stamps(rows) {
    rows.forEach(([s, verdict, color], i) => {
      const y = 108 + i * 158, at = D(i, 0.6 + i * 0.9); up(div(`left:120px;top:${y}px;width:1040px;height:132px;border-radius:14px;color:#17241f;font-size:36px;font-weight:500;letter-spacing:-.02em;padding:0 330px 0 40px;display:flex;align-items:center;line-height:1.2`, s, 'page'), 0.05 + i * 0.12);
      const e = div(`left:850px;top:${y + 26}px;width:280px;height:80px;border-radius:14px;border:7px solid ${color};color:${color};font-size:32px;font-weight:700;letter-spacing:.01em;text-transform:uppercase;display:grid;place-items:center;white-space:nowrap`, verdict); e.style.rotate = `${[-5, 4, -3][i]}deg`;
      run(e, [{ opacity: 0, transform: 'scale(2.4)' }, { opacity: 1, transform: 'scale(.94)', offset: 0.7 }, { opacity: 1, transform: 'none' }], S.at + at, 0.32, 'cubic-bezier(.4,0,.7,1)'); sfx('golpe', at + 0.2, 0.9); film.hits.push(S.at + at + 0.22);
    });
  },
  // Feature search. `pop`: one feature is enough. `conj`: two are needed. `scan` checks one by one.
  search(mode, label) {
    const nx = 9, ny = 5, X = (i) => 208 + (i % nx) * 108, Y = (i) => 118 + Math.floor(i / nx) * 100, target = 32, blue = '#7FC4E8', orange = '#F08D48', order = [3, 20, 14, 38, 25, target];
    const look = S.sync ? D(0, 0.4) : 0.4, found = mode === 'conj' ? S.len - 1 : mode === 'pop' ? 0.75 : look + (order.length - 1) * Math.min(0.42, (S.len - look - 0.7) / order.length);
    for (let i = 0; i < nx * ny; i++) {
      const t = i === target, square = mode !== 'pop' && !t && (i * 7 + (i >> 2)) % 9 > 4, e = div(`left:${X(i) - 29}px;top:${Y(i) - 29}px;width:58px;height:58px;border-radius:${square ? 10 : 29}px;background:${t || square ? orange : blue}`); pop(e, 0.05 + (i % nx) * 0.012, 0.3);
      if (t) { run(e, [{ scale: 1 }, { scale: 1.45, offset: 0.4 }, { scale: 1.2 }], S.at + found, 0.45); } else if (mode !== 'scan') run(e, [{ filter: 'none', opacity: 1 }, { filter: 'brightness(.6)', opacity: 0.6 }], S.at + found, 0.35);
    }
    const r = div('left:-60px;top:-60px;width:120px;height:120px;border-radius:50%;box-shadow:inset 0 0 0 11px #fff'), go = (i) => `translate(${X(i)}px,${Y(i)}px)`;
    if (mode === 'scan') { const st = (found - look) / (order.length - 1); run(r, order.flatMap((o, i) => [{ transform: go(o), opacity: 1, offset: i / (order.length - 0.4) }, { transform: go(o), opacity: 1, offset: i === order.length - 1 ? 1 : (i + 0.55) / (order.length - 0.4) }]), S.at + look, st * (order.length - 0.4), 'ease-in-out'); order.forEach((_, i) => sfx(i === order.length - 1 ? 'bien' : 'tick', look + i * st, 0.8)); }
    else { run(r, [{ opacity: 0, transform: `${go(target)} scale(2)` }, { opacity: 1, transform: go(target) }], S.at + found, 0.35); sfx('bien', found, 0.9); }
    if (mode === 'conj' && S.len > 6) wait(Math.max(1, S.len - 4));
    if (label) center(label, 602, 40, { delay: 0.3 });
  },
  // A model and four rings that look alike. Shape, then the way it opens, then the dot.
  match() {
    const ringOf = (gap, dot, size, color) => `<svg width="${size}" height="${size}" viewBox="0 0 40 40" fill="none"><path d="M26 6.250A15 15 0 1 1 14 6.250" stroke="${color}" stroke-width="4.400" stroke-linecap="round" transform="rotate(${gap * 45} 20 20)"/><circle cx="20" cy="13" r="3.300" fill="${color}" transform="rotate(${dot * 45} 20 20)"/></svg>`;
    const all = [[3, 5], [1, 1], [1, 5], [5, 1]], ok = 2, X = (i) => 236 + i * 212, a = D(0, 0.2), b = D(1, S.len * 0.7), st = (b - a - 0.5) / 3;
    text('Modelo', 330, 112, 40, { weight: 500, color: '#ffffffc8', delay: a }); const m = div(`left:540px;top:78px;width:200px;height:200px;border-radius:44px;background:var(--ac);display:grid;place-items:center`, ringOf(1, 5, 150, DARK)); pop(m, a);
    all.forEach(([g, d], i) => { const e = div(`left:${X(i)}px;top:338px;width:180px;height:180px;border-radius:40px;background:#ffffff1a;display:grid;place-items:center`, ringOf(g, d, 128, '#fff')); pop(e, a + 0.15 + i * 0.08); if (i === ok) { run(e, [{ scale: 1, background: '#ffffff1a' }, { scale: 1.16, offset: 0.5 }, { scale: 1.08, background: 'var(--deep)' }], S.at + b, 0.45); } else run(e, [{ opacity: 1 }, { opacity: 0.35 }], S.at + b, 0.4); });
    const f = div('left:-10px;top:328px;width:200px;height:200px;border-radius:50px;box-shadow:inset 0 0 0 10px var(--ac)'), stops = [0, 1, 3, 2]; run(f, stops.flatMap((s, i) => [{ opacity: 1, transform: `translateX(${X(s)}px)`, offset: i / 3.4 }, { opacity: 1, transform: `translateX(${X(s)}px)`, offset: Math.min(1, (i + 0.5) / 3.4) }]), S.at + a + 0.6, st * 3.2, 'ease-in-out'); stops.forEach((_, i) => sfx(i < 3 ? 'tick' : 'bien', a + 0.6 + i * st, 0.8));
  },
  // The three things to check in a shape, one after another, on the shape itself.
  anatomy(rows) {
    pop(div('left:150px;top:100px;width:440px;height:440px;border-radius:90px;background:#ffffff14'), 0);
    const e = svg(`<g transform="translate(370 320) scale(9)" stroke-linecap="round"><path class="f" d="M4.240-13.500A14.500 14.500 0 1 1-4.240-13.500" stroke="#ffffff70" stroke-width="4.200" transform="rotate(45)"/><path class="s" d="M4.240-13.500A14.500 14.500 0 1 1-4.240-13.500" stroke="var(--ac)" stroke-width="4.200" transform="rotate(45)"/><path class="g" d="M0-11V-23M-4-19 0-23 4-19" stroke="${WARM}" stroke-width="2.600" stroke-linejoin="round" transform="rotate(45)"/><circle class="d" cx="-5" cy="5" r="3.200" fill="#ffffff70"/></g>`); pop(e, 0.05);
    const at = rows.map((_, i) => D(i, 0.3 + i * 1.4)); draw(q(e, '.s')[0], at[0], 0.7); fade(q(e, '.g')[0], at[1], 0, 1, 0.25); run(q(e, '.d')[0], [{ fill: '#ffffff70' }, { fill: '#fff' }], S.at + at[2], 0.2); run(box(q(e, '.d')[0]), [{ scale: 1 }, { scale: 1.7, offset: 0.4 }, { scale: 1.25 }], S.at + at[2], 0.5);
    rows.forEach((s, i) => { const r = div(`left:690px;top:${112 + i * 150}px;width:480px;height:116px;border-radius:58px;background:#ffffff1c;font-size:46px;font-weight:700;letter-spacing:-.03em;display:flex;align-items:center;gap:26px;padding:0 34px`, `<span style="opacity:.6">${i + 1}</span>${s}`); up(r, 0.05 + i * 0.08); light(r, at[i]); sfx('pop', at[i], 0.9); });
  },
  // The same small jobs twice. Changing job leaves a hole every time.
  cost() {
    const go = (y, label, kindsOf, gap, at, color) => { text(label, 110, y - 86, 40, { delay: at - 0.2 }); let x = 110; kindsOf.forEach((k, i) => { const e = div(`left:${x}px;top:${y - 26}px;width:92px;height:92px;border-radius:${k ? 46 : 22}px;background:${k ? CREAM : 'var(--ac)'}`); pop(e, at + (x - 110) / 760, 0.3); sfx('tick', at + (x - 110) / 760, 0.7); if (gap && i < 7) { const g = div(`left:${x + 98}px;top:${y + 8}px;width:${gap - 12}px;height:24px;border-radius:12px;background:${WARM};transform-origin:left`); run(g, [{ transform: 'scaleX(0)' }, { transform: 'none' }], S.at + at + (x - 60) / 760, 0.2, 'linear'); } x += 92 + 14 + gap; }); pop(div(`left:${x + 6}px;top:${y - 40}px;width:10px;height:120px;border-radius:5px;background:${color}`), at + (x - 110) / 760); };
    go(230, 'Repetir', [0, 0, 0, 0, 0, 0, 0, 0], 0, 0.2, 'var(--ac)'); go(440, 'Alternar', [0, 1, 0, 1, 0, 1, 0, 1], 30, D(0, 0.6), WARM);
    text('Esquema', 1040, 560, 24, { w: 130, align: 'right', weight: 400, color: '#ffffff80', delay: 0.4 });
  },
  // Keep your eyes on the dot. `flash` shows a circle at the edge for a moment.
  fix(mode) {
    const at = (c, r) => [640 + (c - 1) * 330, 300 + (r - 1) * 190], panel = div('left:200px;top:62px;width:880px;height:500px;border-radius:60px;background:#0004;box-shadow:inset 0 0 0 3px #ffffff24'); pop(panel, 0);
    const [cx, cy] = at(1, 1), [x, y] = at(2, 0), d = D(0, 1.3);
    if (mode === 'flash') {
      const o = div(`left:${cx - 20}px;top:${cy - 20}px;width:40px;height:40px;border-radius:50%;background:var(--ac)`); pop(o, 0); loop(o, [{ boxShadow: '0 0 0 0 #ffffff50' }, { boxShadow: '0 0 0 44px #ffffff00' }], S.at + 0.2, 1.4);
      const e = div(`left:${x - 52}px;top:${y - 52}px;width:104px;height:104px;border-radius:50%;background:${WARM}`); run(e, [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'none', offset: 0.18 }, { opacity: 1, transform: 'none', offset: 0.8 }, { opacity: 0, transform: 'scale(.9)' }], S.at + d, 0.75); sfx('brillo', d, 0.7); return;
    }
    const shape = svg(`<path d="M${cx} ${cy - 62}l70 118h-140Z" fill="var(--ac)"/>`); pop(shape, d); sfx('pop', d, 0.9);
    const d2 = D(1, 2.4), [px, py] = at(0, 2); for (let i = 0; i < 9; i++) if (i !== 4) { const [a, b] = at(i % 3, Math.floor(i / 3)); pop(div(`left:${a - 9}px;top:${b - 9}px;width:18px;height:18px;border-radius:50%;background:#ffffff38`), 0.1); }
    pop(div(`left:${px - 52}px;top:${py - 52}px;width:104px;height:104px;border-radius:50%;background:${WARM}`), d2); sfx('pop', d2, 0.9);
    const r = box(q(svg(`<circle cx="${px}" cy="${py}" r="72" stroke="#fff" stroke-width="9"/>`), 'circle')[0]); run(r, [{ opacity: 0, transform: 'scale(1.8)' }, { opacity: 1, transform: 'none' }], S.at + d2 + 0.35, 0.4);
    text('1 · Centro', 100, 584, 34, { w: 540, align: 'center', delay: d, color: 'var(--ac)' }); text('2 · Borde', 640, 584, 34, { w: 540, align: 'center', delay: d2, color: WARM });
  },
  // An arrow tells the truth, then it lies. The bar is the time to answer.
  cue() {
    [[0, 'Aviso bueno', 1, 250], [1, 'Aviso falso', -1, 470]].forEach(([i, label, side, w]) => {
      const y = 190 + i * 230, at = D(i, 0.2 + i * 2); text(label, 100, y - 78, 38, { delay: at - 0.3 });
      [-1, 1].forEach((k) => pop(div(`left:${360 + k * 170 - 62}px;top:${y - 20}px;width:124px;height:124px;border-radius:28px;box-shadow:inset 0 0 0 6px #ffffff50`), at - 0.3));
      const a = div(`left:318px;top:${y}px;width:84px;height:84px`, icon('right', 84, 'var(--ac)', 3)); pop(a, at - 0.1); sfx('tick', at - 0.1, 0.8);
      pop(div(`left:${360 + side * 170 - 38}px;top:${y + 4}px;width:76px;height:76px;border-radius:50%;background:${i ? RED : WARM}`), at + 0.4, 0.2); sfx('pop', at + 0.4, 0.9);
      div(`left:690px;top:${y + 22}px;width:480px;height:40px;border-radius:20px;background:#ffffff1a`); const b = div(`left:690px;top:${y + 22}px;width:${w}px;height:40px;border-radius:20px;background:${i ? RED : 'var(--ac)'}`); run(b, [{ clipPath: 'inset(0 100% 0 0 round 20px)' }, { clipPath: 'inset(0 0 0 0 round 20px)' }], S.at + at + 0.45, w / 420, 'linear');
      text(i ? 'Tardaban más' : 'Respondían antes', 690, y + 76, 30, { weight: 500, color: '#ffffffc8', delay: at + 0.4 + w / 420 });
    });
  },
  // Lines over time: { lines: [[label, [heights 0-1], color]], x: [labels], mark: [where, label] }.
  lines({ lines, x = [], mark: m, note, y = '' }) {
    const X = (k) => 190 + 850 * k, Y = (v) => 480 - 330 * v; const base = svg(`<path d="M190 120V480H1080" stroke="#ffffff40" stroke-width="7"/>${m ? `<path class="m" d="M${X(m[0])} 480V130" stroke="${WARM}" stroke-width="7" stroke-dasharray="3 20"/>` : ''}`);
    if (y) text(y, 214, 92, 28, { weight: 500, color: '#ffffffb8', delay: 0.1 }); if (m) { fade(q(base, '.m')[0], D(0, 0.4), 0, 1); text(m[1], X(m[0]) - 150, 496, 38, { w: 300, align: 'center', color: WARM, delay: D(0, 0.4) }); sfx('tick', D(0, 0.4), 0.9); }
    x.forEach((l, i) => text(l, X(i / Math.max(1, x.length - 1)) - (i ? 210 : 40), 500, 34, { w: 300, align: i ? 'right' : 'left', weight: 500, delay: D(i, 0.4 + i) }));
    lines.forEach(([label, v, color = 'var(--ac)'], i) => {
      const p = v.map((h, k) => [X(k / (v.length - 1)), Y(h)]), d = p.slice(1).reduce((s, [a, b], k) => { const [c, e] = p[k], h = (a - c) / 2; return `${s}C${c + h} ${e} ${a - h} ${b} ${a} ${b}`; }, `M${p[0]}`), e = svg(`<path d="${d}" stroke="${color}" stroke-width="14"/><circle cx="${p.at(-1)[0]}" cy="${p.at(-1)[1]}" r="17" fill="${color}"/>`);
      draw(q(e, 'path')[0], 0.35 + i * 0.15, S.len * 0.6, 'ease-in-out'); fade(q(e, 'circle')[0], 0.35 + S.len * 0.6, 0, 1, 0.2); const above = p.at(-1)[1] < 300; text(label, 700, p.at(-1)[1] + (above ? -66 : 26), 38, { w: 380, align: 'right', color, delay: S.len * 0.5 + i * 0.12 });
    });
    sfx('subida', 0.3, 0.6); if (note) text(note, 190, 560, 24, { weight: 400, color: '#ffffff90', delay: 0.5 });
  },
  // Harbour flags. `find` rings the two that match; `rows` sweeps line by line.
  flags(mode) {
    const nx = 6, ny = 4, C = ['#E0793D', '#3E8FB0', CREAM, '#C9503C'], sh = ['M0 0h92v60H0Z', 'M0 0h92l-22 30 22 30H0Z', 'M0 0 92 30 0 60Z'], sy = ['<circle cx="38" cy="30" r="13"/>', '<path d="M26 18h24v24H26Z"/>', '<path d="M38 14l15 28H23Z"/>'], codes = ['A7', 'A1', '7A', 'K7'], M = [1, 0, 1, 0];
    const flag = ([s, m, c, k], w) => `<svg width="${w}" height="${w * 1.12}" viewBox="-8 -4 108 100"><path d="M-3-2V92" stroke="#D9C6A2" stroke-width="7" stroke-linecap="round"/><path d="${sh[s]}" fill="${C[c]}"/><g fill="${c === 2 ? '#17302a' : '#fff'}">${sy[m]}</g><text x="12" y="88" font-family="Lexend" font-weight="700" font-size="23" fill="#fff">${codes[k]}</text></svg>`;
    const model = div('left:86px;top:170px;width:230px;height:290px;border-radius:44px;background:#ffffff1f;box-shadow:inset 0 0 0 6px var(--ac);display:grid;place-items:center', flag(M, 170)); pop(model, 0); text('Modelo', 86, 476, 34, { w: 230, align: 'center', weight: 500, delay: 0.1 });
    const hits = [9, 19], cell = (i) => [392 + (i % nx) * 136, 72 + Math.floor(i / nx) * 128], row = (S.len - 1.2) / ny;
    for (let i = 0; i < nx * ny; i++) {
      const hit = hits.includes(i), v = hit ? M : [[1, 1, 1, 0], [0, 0, 1, 0], [1, 0, 1, 1], [2, 0, 1, 3], [1, 2, 0, 0], [0, 1, 3, 2], [1, 0, 1, 2]][(i * 5 + 1) % 7], [x, y] = cell(i), e = div(`left:${x}px;top:${y}px;width:124px;height:118px;border-radius:22px;display:grid;place-items:center`, flag(v, 96)); pop(e, 0.05 + i * 0.012, 0.3); sway(e.firstChild, i * 0.07, 2.4, 2);
      const at = mode === 'rows' ? 0.6 + Math.floor(i / nx) * row + (i % nx) * (row / nx) : D(hits.indexOf(i), 1 + hits.indexOf(i) * 0.5);
      if (hit) { run(e, [{ boxShadow: 'inset 0 0 0 0 #fff0', scale: 1 }, { boxShadow: 'inset 0 0 0 8px var(--ac)', scale: 1.1 }], S.at + at, 0.3); sfx('bien', at, 0.8); } else if (mode === 'rows') run(e, [{ opacity: 1 }, { opacity: 0.22 }], S.at + at, 0.2);
    }
    if (mode === 'rows') { const b = div('left:384px;top:64px;width:26px;height:134px;border-radius:13px;background:var(--ac);box-shadow:0 0 50px 10px var(--ac)'); tick((k) => { const p = Math.max(0, (k - 0.6) / row), r = Math.min(ny - 1, Math.floor(p)); b.style.transform = `translate(${Math.min(1, p - r) * 810}px,${r * 128}px)`; }); for (let r = 0; r < ny; r++) sfx('tick', 0.6 + r * row, 0.9); }
  },
  // The breathing circle of the app. `ring` opens the dot so it can be touched.
  breath(mode) {
    const o = div('left:460px;top:130px;width:360px;height:360px;border-radius:50%;background:radial-gradient(circle,var(--ac),var(--deep));opacity:.55'), o2 = div('left:460px;top:130px;width:360px;height:360px;border-radius:50%;box-shadow:inset 0 0 0 6px var(--ac)'), from = mode === 'ring' ? 0 : D(0, 1.4);
    tick((k, L) => { const n = Math.max(1, Math.round((L - from) / 7.5)), p = Math.max(0, k - from) / ((L - from) / n), v = 0.62 + 0.42 * (0.5 - 0.5 * Math.cos(p * 2 * Math.PI)); o.style.transform = `scale(${v})`; o2.style.transform = `scale(${v * 1.12})`; });
    const c = div('left:618px;top:288px;width:44px;height:44px;border-radius:50%;background:#fff'); pop(c, 0.1); if (mode !== 'ring') { if (S.len > 8) { sfx('aire2', from, 0.3); } return; }
    const a = D(0, 0.8), b = D(1, 1.8), r = div(`left:590px;top:260px;width:100px;height:100px;border-radius:50%;box-shadow:inset 0 0 0 15px ${WARM}`); run(r, [{ opacity: 0, transform: 'scale(.3)' }, { opacity: 1, transform: 'none' }], S.at + a, 0.35); sfx('brillo', a, 0.7);
    const f = div('left:646px;top:318px;width:90px;height:90px', '<svg viewBox="0 0 24 24" width="90" height="90"><path d="M8 11V4.500a2 2 0 0 1 4 0V10l5.500 1.300a2.500 2.500 0 0 1 2 2.800L18.700 20H10l-4.500-6a1.700 1.700 0 0 1 2.500-2Z" fill="#fff" stroke="#14251f" stroke-width="1.200" stroke-linejoin="round"/></svg>'); run(f, [{ opacity: 0, transform: 'translate(120px,120px)' }, { opacity: 1, transform: 'none', offset: 0.7 }, { opacity: 1, transform: 'scale(.86)', offset: 0.85 }, { opacity: 1, transform: 'none' }], S.at + b - 0.45, 0.6);
    run(r, [{ scale: 1, opacity: 1 }, { scale: 2.6, opacity: 0 }], S.at + b + 0.1, 0.6); run(f, [{ translate: '0 0', opacity: 1 }, { translate: '110px 110px', opacity: 0 }], S.at + b + 0.7, 0.5); sfx('bien', b + 0.1, 0.8);
  },
  // Groups lit in turn, with the pace control. Pressing minus makes the light slower.
  pacer(parts) {
    const row = div('left:0;right:0;top:170px;display:flex;justify-content:center;gap:30px;font-size:56px;font-weight:700;letter-spacing:-.03em;white-space:pre'); pop(row, 0);
    const es = parts.map((p) => div('position:relative;padding:18px 28px;border-radius:26px;background:#ffffff16', p, '', row)), press = D(0, S.len * 0.45);
    const bar = div('left:350px;top:390px;width:580px;height:120px;border-radius:60px;background:#ffffff1a'); pop(bar, 0.1); const [m] = ['−', '+'].map((s, i) => { const e = div(`left:${i ? 474 : 14}px;top:14px;width:92px;height:92px;border-radius:50%;background:${CREAM};color:${DARK};font-size:66px;font-weight:700;display:grid;place-items:center;line-height:1`, s, 'abs', bar); return e; });
    const n = div('left:110px;top:26px;width:360px;text-align:center;font-size:50px;font-weight:700', '', 'abs', bar); run(m, [{ scale: 1, background: CREAM }, { scale: 0.82, background: 'var(--ac)', offset: 0.4 }, { scale: 1, background: 'var(--ac)' }], S.at + press, 0.35); sfx('pop', press, 1);
    const fast = 0.42, slow = 0.85; tick((k) => { const i = k < press ? Math.floor(Math.max(0, k - 0.2) / fast) % parts.length : Math.floor((k - press) / slow) % parts.length; es.forEach((e, j) => { e.style.background = j === i && k > 0.2 ? 'var(--ac)' : '#ffffff16'; e.style.color = j === i && k > 0.2 ? DARK : '#fff'; }); n.textContent = k < press + 0.1 ? 'Ritmo 6' : 'Ritmo 3'; });
  },
  // A copper tray of objects. The cloth covers it, and one is missing when it goes away.
  tray(names, gone) {
    const P = names.map((_, i) => { const a = (i / names.length) * 2 * Math.PI - 1.57; return [640 + 158 * Math.cos(a), 318 + 158 * Math.sin(a)]; }), cover = D(0, 1.6), back = D(1, 2.6), show = S.len - 0.95;
    pop(div('left:360px;top:38px;width:560px;height:560px;border-radius:50%;background:radial-gradient(circle at 34% 26%,#F0AA74,#B8623A 62%,#8A4426);box-shadow:inset 0 0 0 20px #D98A56,inset 0 0 0 26px #7E3B20,0 40px 80px #0008'), 0);
    names.forEach((n, i) => { const [x, y] = P[i], e = div(`left:${x - 60}px;top:${y - 60}px;width:120px;height:120px;border-radius:34px;background:${CREAM};display:grid;place-items:center;box-shadow:0 14px 26px #0005`, icon(n, 80, '#33205e', 1.7)); pop(e, 0.1 + i * 0.1); sfx('tick', 0.1 + i * 0.1, 0.6);
      if (i === gone) { tick((k) => { e.style.visibility = k > back - 0.2 && k < show ? 'hidden' : 'visible'; }); const h = div(`left:${x - 60}px;top:${y - 60}px;width:120px;height:120px;border-radius:34px;border:6px dashed #fff;font-size:64px;font-weight:700;display:grid;place-items:center`, '?'); tick((k) => { h.style.visibility = k > back + 0.7 && k < show ? 'visible' : 'hidden'; }); run(e, [{ boxShadow: '0 0 0 0 var(--ac)', scale: 1 }, { boxShadow: '0 0 0 14px var(--ac)', scale: 1.15 }], S.at + show, 0.4); } });
    const cloth = div('left:320px;top:0;width:640px;height:640px;border-radius:60px;background:repeating-linear-gradient(115deg,#6B4FB0 0 46px,#5B3FA6 46px 92px);box-shadow:0 40px 80px #0008;z-index:4'); run(cloth, [{ transform: 'translate(-60px,-760px) rotate(-14deg)' }, { transform: 'none' }], S.at + cover - 0.15, 0.45); tick((k) => { if (k > back) cloth.style.translate = `${ease01((k - back) / 0.5) * 1100}px 0`; else cloth.style.translate = '0 0'; });
    sfx('papel', cover - 0.15, 0.9); sfx('papel', back, 0.9); sfx('bien', show, 0.9); wait(back + 0.9);
  },
  // Four words to keep. `hide` turns the cards over and asks for them.
  words4(items, hide) {
    const w = 250, x0 = 640 - (items.length * (w + 26) - 26) / 2; items.forEach(([ic, label], i) => {
      const at = hide ? 0.1 + i * 0.08 : D(i, 0.2 + i * 0.5), show = S.len - 1.35 + i * 0.22, x = x0 + i * (w + 26), side = (bg, inner) => div(`left:${x}px;top:150px;width:${w}px;height:320px;border-radius:40px;background:${bg};color:${DARK};display:grid;place-items:center;align-content:center;gap:22px;font-size:50px;font-weight:700;letter-spacing:-.03em;box-shadow:0 26px 50px #0005`, inner);
      const f = side(i % 2 ? CREAM : 'var(--ac)', icon(ic, 136, DARK, 1.6) + label); if (!hide) { run(f, [{ opacity: 0, transform: 'perspective(900px) rotateY(80deg)' }, { opacity: 1, transform: 'none' }], S.at + at, 0.45); sfx('pop', at, 0.9); return; }
      const b = side('var(--deep)', `<span style="font-size:130px;color:#fff">${i + 1}</span>`); pop(b, at); b.style.border = '6px solid #ffffff50'; tick((k) => { const a = (k - show) / 0.36, t = Math.min(1, Math.max(0, a)); b.style.visibility = t < 0.5 ? 'visible' : 'hidden'; f.style.visibility = t >= 0.5 ? 'visible' : 'hidden'; b.style.rotate = `y ${t * 180}deg`; f.style.rotate = `y ${(t - 1) * 180}deg`; }); sfx('pagina', show, 0.8);
    });
    if (hide) wait(D(0, 1.6));
  },
  // Columns with their own figures: [label, value 0-100, shown, highlighted].
  columns(items, note) {
    const n = items.length, W = 240, gap = 110, x0 = 640 - (n * (W + gap) - gap) / 2, base = 486; div(`left:${x0 - 60}px;top:${base}px;width:${n * (W + gap) - gap + 120}px;height:6px;border-radius:3px;background:#ffffff45`);
    items.forEach(([label, v, shown, hi], i) => { const at = D(i, 0.4 + i * 0.9), h = Math.max(14, v * 3.7), x = x0 + i * (W + gap), e = div(`left:${x}px;top:${base - h}px;width:${W}px;height:${h}px;border-radius:30px 30px 0 0;background:${hi ? 'var(--ac)' : '#ffffff55'};transform-origin:bottom`); run(e, [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1.03)', offset: 0.75 }, { transform: 'none' }], S.at + at - 0.1, 0.7); sfx(hi ? 'subida' : 'aire2', at - 0.2, 0.6); if (shown) text(shown, x - 60, base - h - (h > 280 ? -26 : 92), 74, { w: W + 120, align: 'center', delay: at + 0.15, color: h > 280 ? DARK : '#fff' }); text(label, x - 60, base + 18, 34, { w: W + 120, align: 'center', weight: 500, delay: 0.2 + i * 0.1 }); });
    if (note) center(note, 566, 26, { weight: 400, color: '#ffffffb0', delay: 0.8 });
  },
  // Sorted practice becomes mixed practice.
  mix() {
    const C = ['var(--ac)', CREAM, '#E0793D'], I = ['clock', 'look', 'idea'], to = [0, 4, 8, 5, 1, 6, 7, 3, 2], X = (i) => 118 + i * 118, at = D(0, S.len * 0.45);
    text('Por separado', 118, 128, 44, { delay: 0.1 }).style.zIndex = 1; for (let i = 0; i < 9; i++) { const k = Math.floor(i / 3), e = div(`left:${X(i)}px;top:210px;width:104px;height:104px;border-radius:26px;background:${C[k]};display:grid;place-items:center`, icon(I[k], 64, DARK)); pop(e, 0.1 + i * 0.05); run(e, [{ translate: '0 0' }, { translate: `${(X(to[i]) - X(i)) / 2}px ${60 + (i % 3) * 40}px`, offset: 0.5 }, { translate: `${X(to[i]) - X(i)}px 190px` }], S.at + at, 0.8, IO); }
    text('Mezcladas', 118, 528, 44, { delay: at + 0.4, color: 'var(--ac)' }); sfx('latigazo', at, 0.9);
  },
  // A line of walkers: the ones ahead run away and the rest pile up behind the slowest.
  bottleneck() {
    svg('<path d="M60 420C300 420 420 380 640 330S1000 210 1240 190" stroke="#ffffff30" stroke-width="16"/>'); const y = (x) => { const k = (x - 60) / 1180; return 422 - 232 * (k * k * (3 - 2 * k)); }, slow = 5;
    for (let i = 0; i < 11; i++) { const s = i === slow, e = div('left:-45px;top:-104px;width:90px;height:104px', `<svg width="90" height="104" viewBox="-45 0 90 104">${person(0, 0, s ? 100 : 84, s ? WARM : i > slow ? 'var(--ac)' : CREAM).replace('translate(0 0)', `translate(0 ${s ? 2 : 18})`)}${s ? `<rect x="-50" y="36" width="30" height="52" rx="11" fill="#C9503C"/>` : ''}</svg>`); tick((k) => { const lead = 430 + 78 * k * 0.55; let x = lead + (i - slow) * 62; if (i > slow) x += (i - slow) * 14 * k + 26 * k; if (i < slow) x = lead - (slow - i) * (62 - 17 * ease01(k / 2.4)); e.style.transform = `translate(${x}px,${y(Math.min(1230, x)) - Math.abs(Math.sin(k * (i > slow ? 9 : 5) + i)) * 8}px)`; e.style.opacity = ease01(k * 3) * ease01((1290 - x) / 60); }); }
    const a = D(0, 1); const l = div('left:0;top:0;width:300px;text-align:center;font-size:36px;font-weight:700;color:#FFB27A', 'Marca el paso'); pop(l, a); tick((k) => { const x = 430 + 78 * k * 0.55; l.style.translate = `${x - 150}px ${y(x) - 168}px`; }); for (let i = 0; i < S.len / 0.5; i++) sfx('paso', 0.2 + i * 0.5, 0.6);
  },
  // Stills of the film itself, out of order or placed by the hour: [plate, label, hour].
  photos(items, sorted) {
    const n = items.length, w = Math.min(330, 1130 / n - 22), h = w * 0.72, x0 = 640 - (n * (w + 22) - 22) / 2, slot = sorted ? items.map((_, i) => i) : null;
    if (sorted) { const l = svg(`<path d="M${x0} 456H${x0 + n * (w + 22) - 22}" stroke="var(--ac)" stroke-width="9"/>`); draw(q(l, 'path')[0], 0.2, 1.2); }
    items.forEach(([p, label, hour], i) => {
      const at = D(i, 0.2 + i * 0.5), x = x0 + i * (w + 22), y = sorted ? 150 : 170 + [20, -34, 26, -10][i], e = div(`left:${x}px;top:${y}px;width:${w}px;height:${h + 22}px;background:${CREAM};border-radius:10px;padding:11px;box-shadow:0 26px 50px #0007`); const c = Object.assign(document.createElement('canvas'), { width: Math.round(w * 2 - 44), height: Math.round(h * 2 - 22) }); c.style.cssText = 'width:100%;height:100%;display:block;border-radius:5px'; const b = film.images[p].bmp, r = c.width / c.height, sw = Math.min(b.width, b.height * r); c.getContext('2d').drawImage(b, (b.width - sw) / 2, 0, sw, sw / r, 0, 0, c.width, c.height); e.append(c);
      if (sorted) { const from = [[2, -60, 9], [0, 80, -12], [3, -30, 14], [1, 70, -8]][i % 4]; run(e, [{ transform: `translate(${(from[0] - i) * (w + 22)}px,${from[1]}px) rotate(${from[2]}deg)` }, { transform: 'none' }], S.at + at - 0.1, 0.5, IO); pop(div(`left:${x + w / 2 - 15}px;top:441px;width:30px;height:30px;border-radius:50%;background:${CREAM}`), at + 0.2); text(hour, x - 20, 480, 40, { w: w + 40, align: 'center', delay: at + 0.25, color: 'var(--ac)' }); text(label, x - 20, 534, 32, { w: w + 40, align: 'center', weight: 500, delay: at + 0.3 }); }
      else { e.style.rotate = `${[-7, 5, -4, 8][i]}deg`; pop(e, at); sway(e, at, 1.6, 3 + i * 0.4); e.style.rotate = ''; const b2 = div(`left:${x + w / 2 - 44}px;top:${y + h - 14}px;width:88px;height:88px;border-radius:50%;background:var(--ac);color:${DARK};font-size:52px;font-weight:700;display:grid;place-items:center;z-index:3`, '?'); pop(b2, at + 0.5); }
      sfx(sorted ? 'pop' : 'papel', at, 0.8);
    });
  },
  // What happened, in a straight line, and how it is told, in a tangled one.
  twolines(names) {
    const N = (x, y, n, c) => `<circle cx="${x}" cy="${y}" r="36" fill="${c}"/><text x="${x}" y="${y + 14}" text-anchor="middle" font-family="Lexend" font-weight="700" font-size="40" fill="${DARK}">${n}</text>`, a = svg(`<path d="M300 200H1130" stroke="var(--ac)" stroke-width="11"/>${[1, 2, 3, 4].map((n, i) => N(330 + i * 258, 200, n, 'var(--ac)')).join('')}`), b = svg(`<path d="M330 440C480 300 620 560 846 440S420 320 588 440 960 600 1104 440" stroke="${WARM}" stroke-width="11"/>${[[330, 3], [588, 1], [846, 4], [1104, 2]].map(([x, n]) => N(x, 440, n, WARM)).join('')}`);
    [[a, names ? 0 : D(0, 0.2)], [b, names ? 0 : D(1, 1.2)]].forEach(([e, at], i) => { if (names) return; draw(q(e, 'path')[0], at, 1); q(e, 'circle,text').forEach((p, j) => fade(p, at + 0.12 * (j % 4) + 0.1, 0, 1, 0.2)); sfx('lapiz', at, 0.8); text(i ? 'Cómo se *cuenta*' : 'Lo que *pasó*', 90, i ? 330 : 92, 44, { delay: at }); });
    if (names) names.forEach((s, i) => { const at = D(i, 0.3 + i), e = div(`left:90px;top:${i ? 312 : 74}px;font-size:66px;font-weight:700;letter-spacing:-.04em;color:${i ? WARM : 'var(--ac)'}`, s); run(e, [{ opacity: 0, transform: 'translateY(-70px) rotate(-5deg)' }, { opacity: 1, transform: 'none' }], S.at + at, 0.4); sfx('golpe', at + 0.1, 0.8); });
  },
  // Out of a hundred. Two grids, and the broken ones light up.
  ratio(rows) {
    rows.forEach(([label, broken, shown], g) => {
      const x0 = 150 + g * 560, at = D(g, 0.3 + g * 1.2), bad = [37, 62, 14, 81, 45, 28]; text(label, x0, 92, 42, { w: 420, align: 'center', delay: at - 0.2 });
      const e = svg(Array.from({ length: 100 }, (_, i) => { const x = x0 + (i % 10) * 42 + 3, y = 160 + Math.floor(i / 10) * 32, k = bad.indexOf(i), b = k >= 0 && k < broken; return `<g class="${b ? 'b' : ''}"><path d="M${x} ${y}h28l-4 23h-20Z" fill="${b ? RED : '#F4D9BF'}" ${b ? '' : 'opacity=".6"'}/>${b ? `<path d="M${x + 16} ${y}l-6 9 7 5-5 9" stroke="#4a1c10" stroke-width="3"/>` : ''}</g>`; }).join('')); pop(e, 0.1 + g * 0.15);
      q(e, '.b').forEach((p, i) => { box(p); run(p, [{ transform: 'scale(1)' }, { transform: 'scale(2.3)', offset: 0.5 }, { transform: 'scale(1.5)' }], S.at + at + i * 0.1, 0.4); sfx('tick', at + i * 0.1, 0.9); }); text(shown, x0 - 20, 494, 58, { w: 460, align: 'center', delay: at + 0.3, color: g ? RED : 'var(--ac)' });
    });
  },
  // Thirty with three broken fold into ten with one.
  fold() {
    const at = D(0, S.len * 0.45), cup = (b) => `<svg width="84" height="70" viewBox="0 0 42 35"><path d="M5 3h32l-5 28H10Z" fill="${b ? RED : '#F4D9BF'}"/>${b ? '<path d="M23 3l-7 10 8 6-5 11" stroke="#4a1c10" stroke-width="3" fill="none"/>' : ''}</svg>`;
    for (let r = 0; r < 3; r++) for (let i = 0; i < 10; i++) { const e = div(`left:${190 + i * 91}px;top:${128 + r * 98}px;width:84px;height:70px`, cup(i === 4)); pop(e, 0.05 + (r * 10 + i) * 0.015, 0.3); if (r !== 1) run(e, [{ translate: '0 0', opacity: 1 }, { translate: `0 ${(1 - r) * 98}px`, opacity: 1, offset: 0.9 }, { translate: `0 ${(1 - r) * 98}px`, opacity: 0 }], S.at + at, 0.55, IO); }
    sfx('pop', at + 0.4, 1); const a = text('3 de 30', 90, 452, 82, { w: 1100, align: 'center', delay: 0.4 }); run(a, [{ translate: '0 0' }, { translate: '-300px 0' }], S.at + at, 0.5, IO); text('=  *1 de 10*', 560, 452, 82, { delay: at + 0.35 });
  },
  // A door you need, and behind it another one nobody promised.
  gate() {
    const [a, b, c] = [D(0, 0.4), D(1, 1.4), D(2, 2.2)], door = (x, fill) => `<path d="M${x} 480V190a100 100 0 0 1 200 0v290Z" fill="#00000050" stroke="${CREAM}" stroke-width="12"/><path class="d" d="M${x + 10} 476V192a90 90 0 0 1 180 0v284Z" fill="${fill}"/>`, e = svg(`${door(250, 'var(--ac)')}${door(830, WARM)}<path class="w" d="M500 380H780" stroke="${CREAM}" stroke-width="11" stroke-dasharray="4 26"/>`); pop(e, 0); const [d1, d2] = q(e, '.d'); [d1, d2].forEach((d) => { d.style.transformBox = 'fill-box'; d.style.transformOrigin = '0 50%'; });
    run(d1, [{ transform: 'none' }, { transform: 'scaleX(.16)' }], S.at + b, 0.6, IO); sfx('aire2', b, 0.8); fade(q(e, '.w')[0], b + 0.3, 0, 1); run(d2, [{ transform: 'none' }, { transform: 'scaleX(.8)', offset: 0.3 }, { transform: 'none', offset: 0.55 }, { transform: 'scaleX(.9)', offset: 0.75 }, { transform: 'none' }], S.at + c, 1); sfx('duda', c, 0.9);
    text('Con reserva', 150, 506, 40, { w: 400, align: 'center', delay: a }); text('necesario', 150, 558, 30, { w: 400, align: 'center', weight: 500, color: 'var(--ac)', delay: a + 0.2 }); text('Mesa libre', 730, 506, 40, { w: 400, align: 'center', delay: c }); text('no garantizado', 730, 558, 30, { w: 400, align: 'center', weight: 500, color: WARM, delay: c + 0.2 }); pop(div(`left:886px;top:262px;width:88px;height:88px;border-radius:50%;background:${CREAM};color:${DARK};font-size:54px;font-weight:700;display:grid;place-items:center`, '?'), c + 0.2);
  },
  // Six pairs treated alike except for one thing.
  pairs(names) {
    const C = ['#D9A441', '#C9503C', '#A9B3A2', '#5F9DB5', '#F08D48', '#8A6A4F']; ['Mismo lugar', 'Misma comida'].forEach((s, i) => chip(s, 330 + i * 320, 76, 300, 32, false, D(i, 0.2 + i * 0.5)));
    names.forEach((n, i) => { const x = 170 + i * 188, at = D(2, 1.4) + i * 0.14, e = svg(person(x - 28, 200, 128, '#ffffff80') + person(x + 36, 200, 128, '#ffffffa8')); pop(e, 0.1 + i * 0.07); const g = div(`left:${x - 40}px;top:362px;width:88px;height:96px`, `<svg width="88" height="96" viewBox="0 0 44 48"><path d="M5 3h34l-4 42H9Z" fill="#ffffff30" stroke="${CREAM}" stroke-width="3"/><path d="M8 17h28l-3 25H11Z" fill="${C[i]}"/></svg>`); pop(g, at); sfx('tick', at, 0.9); text(n, x - 88, 474, 27, { w: 184, align: 'center', weight: 500, lh: 1.15, delay: at + 0.1 }); });
  },
  // It works... compared with what? The second pot goes and leaves its outline.
  versus() {
    const at = D(0, S.len * 0.5), pot = (x, dash) => `<g ${dash ? `stroke="${WARM}" stroke-width="7" stroke-dasharray="10 16" fill="none"` : ''}><path d="M${x - 78} 360h156l-22 140h-112Z" ${dash ? '' : 'fill="#D9774A"'}/><path d="M${x} 360C${x - 6} 280 ${x - 4} 230 ${x} 150M${x} 290c-60 0-92-26-100-70 56-4 92 20 100 70ZM${x} 240c56 0 84-26 92-66-52-2-84 20-92 66Z" ${dash ? '' : 'fill="var(--ac)" stroke="var(--ac)" stroke-width="10"'}/></g>`;
    const a = svg(pot(420)), b = svg(pot(860)), c = svg(pot(860, 1)); pop(a, 0); pop(b, 0.12); run(b, [{ translate: '0 0', opacity: 1 }, { translate: '0 60px', opacity: 0 }], S.at + at, 0.4); fade(c, at + 0.2, 0, 1, 0.3); sfx('duda', at + 0.2, 0.9); text('«Esto funciona»', 220, 82, 40, { w: 400, align: 'center', delay: 0.3 }); text('¿Comparado *con qué*?', 610, 82, 40, { w: 500, align: 'center', delay: at + 0.25 }); pop(div(`left:806px;top:300px;width:108px;height:108px;border-radius:50%;background:${WARM};color:${DARK};font-size:66px;font-weight:700;display:grid;place-items:center`, '?'), at + 0.3);
  },
  // Three suitcases, two clues. They fall one by one and the common part lights up.
  venn(mode) {
    const L = [500, 780], common = mode === 'both', a = D(0, common ? 0.3 : 0.3), b = D(1, 2), e = svg(`<circle class="a" cx="${L[0]}" cy="312" r="222" fill="var(--ac)" fill-opacity=".22" stroke="var(--ac)" stroke-width="9"/><circle class="b" cx="${L[1]}" cy="312" r="222" fill="${WARM}" fill-opacity=".22" stroke="${WARM}" stroke-width="9"/><path class="c" d="M640 140A222 222 0 0 1 640 484 222 222 0 0 1 640 140Z" fill="#fff"/>`), [A, B, C] = ['.a', '.b', '.c'].map((s) => q(e, s)[0]);
    if (common) { run(C, [{ opacity: 0 }, { opacity: 0.95 }], S.at + a, 0.4); sfx('bien', a, 1); loop(box(C), [{ transform: 'none' }, { transform: 'scale(1.05)', offset: 0.5 }, { transform: 'none' }], S.at + a + 0.4, 1.6); } else { C.style.opacity = 0; run(A, [{ transform: 'translateX(-900px)' }, { transform: 'none' }], S.at + a, 0.7); run(B, [{ transform: 'translateX(900px)' }, { transform: 'none' }], S.at + b, 0.7); sfx('aire', a, 0.7); sfx('aire', b, 0.7); }
    text('Por la mañana', 130, 66, 38, { delay: common ? 0 : a + 0.3, color: 'var(--ac)' }); text('De pie', 900, 66, 38, { w: 250, align: 'right', delay: common ? 0 : b + 0.3, color: WARM });
    [['16', 412, 312, a + 0.4], ['26', 640, 312, a + 0.5], ['36', 1090, 520, a + 0.6]].forEach(([n, x, y, at], i) => { const f = div(`left:${x - 62}px;top:${y - 56}px;width:124px;height:112px;border-radius:20px;background:${common && i === 1 ? 'var(--deep)' : '#1d1210'};border:6px solid ${CREAM};font-size:46px;font-weight:700;display:grid;place-items:center`, `<i style="position:absolute;top:-26px;left:32px;width:48px;height:22px;border:6px solid ${CREAM};border-bottom:0;border-radius:12px 12px 0 0"></i>${n}`); pop(f, common ? 0 : at); if (common && i !== 1) f.style.opacity = 0.4; });
  },
  // Follow one clue at a time and cross out.
  crossout(rows) {
    ['16', '26', '36'].forEach((n, i) => { const x = 270 + i * 260, e = div(`left:${x}px;top:240px;width:220px;height:196px;border-radius:32px;background:#1d1210;border:8px solid ${CREAM};font-size:84px;font-weight:700;display:grid;place-items:center`, `<i style="position:absolute;top:-46px;left:62px;width:80px;height:38px;border:8px solid ${CREAM};border-bottom:0;border-radius:18px 18px 0 0"></i>${n}`); pop(e, 0.1 + i * 0.1); const k = rows.findIndex((r) => r[1] === n); if (k >= 0) { const at = D(k, 1 + k * 1.2), c = svg(`<path d="M${x - 6} 446 ${x + 226} 232" stroke="${RED}" stroke-width="19"/>`); draw(q(c, 'path')[0], at, 0.25); fade(c, at, 0, 1, 0.02); run(e, [{ opacity: 1 }, { opacity: 0.4 }], S.at + at + 0.15, 0.3); sfx('lapiz', at, 1); center(rows[k][0], 498, 44, { delay: at }); if (k < rows.length - 1) { const l = S.el.lastElementChild; tick((t) => { l.style.visibility = t < D(k + 1, 1) - 0 && t < at + 1.6 ? 'visible' : 'hidden'; }); } } else { const at = Math.min(S.len - 0.7, D(rows.length - 1, 2.2) + 0.6); run(e, [{ background: '#1d1210', scale: 1 }, { background: 'var(--deep)', scale: 1.12 }], S.at + at, 0.4); sfx('bien', at, 0.9); } });
  },
  // The puzzling paragraph, now with its title.
  quoted(title, body) {
    const p = div('left:210px;top:96px;width:860px;height:430px;color:#17241f;padding:44px 56px', '', 'page'); pop(p, 0); const h = div(`position:relative;display:inline-block;background:var(--mk);color:${DARK};border-radius:12px;padding:8px 24px;font-size:52px;font-weight:700;letter-spacing:-.04em`, title, '', p), at = D(0, 0.8); run(h, [{ opacity: 0, transform: 'translateY(-90px) rotate(-4deg)' }, { opacity: 1, transform: 'none' }], S.at + at, 0.4); sfx('golpe', at + 0.1, 0.8);
    const b = div('position:relative;margin-top:26px;font-size:40px;line-height:1.42;font-weight:500;letter-spacing:-.02em', body, '', p); run(b, [{ filter: 'blur(9px)', opacity: 0.45 }, { filter: 'blur(0px)', opacity: 1 }], S.at + at + 0.15, 0.7);
  },
  // A radar. One echo shows for less than a second, and nobody warns the viewer.
  scope(question) {
    const e = svg(`<circle cx="640" cy="318" r="250" fill="#06231f" stroke="var(--ac)" stroke-width="9"/>${[84, 168].map((r) => `<circle cx="640" cy="318" r="${r}" stroke="#ffffff22" stroke-width="4"/>`).join('')}<path d="M390 318H890M640 68V568" stroke="#ffffff1c" stroke-width="4"/>`); pop(e, 0);
    const b = div('left:392px;top:70px;width:496px;height:496px;border-radius:50%;background:conic-gradient(#0000 0 78%,#7ff0b855 99.500%,#bfffdc)'), dot = div('left:752px;top:206px;width:30px;height:30px;border-radius:50%;background:#d8ffe9;box-shadow:0 0 34px 12px #7ff0b8'), at = D(0, S.len * 0.3);
    tick((k) => { b.style.transform = `rotate(${(k - at) * 150 + 48}deg)`; const v = k - at; dot.style.opacity = v < 0 || v > 0.8 ? 0 : 1 - v / 0.9; }); for (let i = 0; i < S.len / 2.4; i++) sfx('tick', 0.2 + i * 2.4, 0.5);
    center(question, 586, 56, { delay: D(1, S.len * 0.7) + 0.6 });
  },
  // A hand that moves one step at a time and, once, two.
  jump(label) {
    const at = D(0, S.len * 0.6), C = [640, 304], e = svg(`<circle cx="${C[0]}" cy="${C[1]}" r="236" fill="${CREAM}" stroke="#123b48" stroke-width="16"/>${Array.from({ length: 40 }, (_, i) => `<path d="M${C[0]} 84v${i % 5 ? 16 : 30}" stroke="#123b48" stroke-width="5" transform="rotate(${i * 9} ${C[0]} ${C[1]})"/>`).join('')}<path class="g" d="M${C[0]} ${C[1]}V84A220 220 0 0 1 ${C[0] + 220 * Math.sin(Math.PI / 10)} ${C[1] - 220 * Math.cos(Math.PI / 10)}Z" fill="#E0793D" opacity="0"/><g class="h"><path d="M${C[0]} ${C[1] + 44}V104" stroke="#14251f" stroke-width="13"/></g><circle cx="${C[0]}" cy="${C[1]}" r="17" fill="#14251f"/>`); pop(e, 0);
    const [h] = q(e, '.h'), [g] = q(e, '.g'); h.style.transformOrigin = g.style.transformOrigin = `${C[0]}px ${C[1]}px`; const step = 0.45, first = at % step, n0 = Math.round((at - first) / step);
    tick((k) => { const x = (k - first) / step, n = Math.floor(x), f = Math.min(1, (x - n) * 4), pos = n + f + (n > n0 ? 1 : n === n0 ? f : 0), base = -60; h.style.transform = `rotate(${base + pos * 9}deg)`; g.style.transform = `rotate(${base + n0 * 9}deg)`; g.style.opacity = k > at ? 0.85 : 0; });
    for (let i = 0; first + i * step < S.len - 0.2; i++) sfx(i === n0 ? 'golpe' : 'tick', first + i * step, i === n0 ? 0.8 : 0.8); center(label, 566, 60, { delay: at + 0.1 });
  },
  // A long sentence in stacked groups, each lit when it is read.
  beats(parts) {
    parts.forEach((s, i) => {
      const y = 118 + i * 150, at = D(i, 0.4 + i), e = div(`left:${200 + i * 70}px;top:${y}px;height:116px;padding:0 48px;border-radius:58px;font-size:62px;font-weight:700;letter-spacing:-.035em;display:grid;place-items:center;white-space:nowrap;background:#ffffff14;color:#ffffff70`, s); up(e, 0.05 + i * 0.08);
      light(e, at, '#ffffff14', '#ffffff70'); run(e, [{ scale: 1 }, { scale: 1.06, offset: 0.4 }, { scale: 1 }], S.at + at, 0.5); sfx('paso', at, 0.9);
      if (i) { const d = D(parts.length, S.len * 0.7) + i * 0.12; pop(div(`left:${150 + i * 70 - 10}px;top:${y - 32}px;width:32px;height:32px;border-radius:50%;background:${WARM}`), d); sfx('pop', d, 0.7); }
    });
  },
  // Two sides of one result, the same size.
  halves(items) {
    items.forEach(([ic, label, sub], i) => { const at = D(i, 0.3 + i), e = div(`left:${150 + i * 500}px;top:120px;width:480px;height:400px;border-radius:${i ? '14px 60px 60px 14px' : '60px 14px 14px 60px'};background:${i ? CREAM : 'var(--ac)'};color:${DARK};display:grid;place-items:center;align-content:center;gap:16px;font-size:62px;font-weight:700;letter-spacing:-.04em`, `${icon(ic, 130, DARK, 1.7)}<span>${label}</span><span style="font-size:30px;font-weight:500;letter-spacing:0">${sub}</span>`); run(e, [{ opacity: 0, transform: `translateX(${i ? 260 : -260}px)` }, { opacity: 1, transform: 'none' }], S.at + at, 0.5); sfx('pop', at + 0.15, 0.9); });
  },
});
