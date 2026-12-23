/* global div, run, pop, guide, center, kinds, IO, GUION, VIDA, film:writable, S:writable, S0:writable */
/* Puts a lesson on film: illustrated plates with a moving camera, the motion graphics of
   scenes.js, words that land with the voice, transitions, and the list of sound cues.
   Nothing depends on the clock: seek(t) draws the frame at t and nothing else. */
const W = 1280, H = 720;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, k) => a + (b - a) * k;
const soft = (k) => k * k * (3 - 2 * k);
const out3 = (k) => 1 - (1 - k) ** 3;
const inOut = (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const plain = (w) => w.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');

// ── Plates ────────────────────────────────────────────────────────────────────────────────
const FRAG = `#version 300 es
precision highp float;
uniform sampler2D tex; uniform vec2 c, par, smear; uniform float z, zz, roll, time, dim, side, flash; uniform vec3 tint;
uniform vec4 subj, luz[3], agua[2], humo[2], mece[2]; in vec2 v; out vec4 o;
float box(vec4 r, vec2 p){ if(r.z<=r.x) return 0.; vec2 e=(r.zw-r.xy)*.16+.012;
  return smoothstep(r.x,r.x+e.x,p.x)*smoothstep(r.z,r.z-e.x,p.x)*smoothstep(r.y,r.y+e.y,p.y)*smoothstep(r.w,r.w-e.y,p.y); }
vec3 look(vec2 uv){ return texture(tex, clamp(uv, .002, .998)).rgb; }
void main(){
  vec2 q=v-.5; q.x*=16./9.; float s=sin(roll), k=cos(roll); q=mat2(k,s,-s,k)*q; q.x*=9./16.;
  vec2 uv=c+q/z;
  float near=.75*smoothstep(.35,1.,uv.y);
  if(subj.z>0.){ vec2 d=(uv-subj.xy)/subj.zw; near=max(near, .95*exp(-dot(d,d)*.9)); }
  uv+=par*near-(uv-c)*zz*near;
  for(int i=0;i<2;i++){
    float a=box(agua[i],uv); uv+=a*vec2(sin(uv.y*150.+time*2.4)*.0022, sin(uv.x*70.+uv.y*60.+time*1.9)*.0021);
    float h=box(humo[i],uv); uv+=h*vec2(sin(uv.y*24.-time*1.7)*.0075, cos(uv.x*17.+time*1.2)*.0055);
    float m=box(mece[i],uv); uv.x+=m*sin(time*1.6+uv.y*5.+uv.x*4.)*.0050*(1.-smoothstep(mece[i].y,mece[i].w,uv.y));
  }
  vec3 col;
  if(dot(smear,smear)>1e-7){ col=vec3(0.); for(int i=0;i<16;i++) col+=look(uv+smear*(float(i)/15.-.5)); col/=16.; } else col=look(uv);
  for(int i=0;i<3;i++) if(luz[i].z>0.){ vec2 d=(uv-luz[i].xy)*vec2(16./9.,1.); float r=luz[i].z, f=float(i)*2.1;
    float g=exp(-dot(d,d)/(r*r))*luz[i].w*(.75+.16*sin(time*5.3+f)+.09*sin(time*12.7+f*3.));
    col=1.-(1.-col)*(1.-vec3(1.,.70,.36)*g); }
  col=mix(vec3(dot(col,vec3(.3,.59,.11))),col,1.08); col=(col-.5)*1.05+.5;
  float sc=side<.5?1.: side<1.5?1.-smoothstep(.22,.80,v.x): side<2.5?smoothstep(.20,.78,v.x): side<3.5? exp(-dot((v-.5)*vec2(1.5,2.2),(v-.5)*vec2(1.5,2.2))*1.1)*.75+.25 : 1.-smoothstep(.12,.62,v.y);
  col=mix(col,tint*.8,dim*sc);
  vec2 e=v-.5; col*=1.-.42*smoothstep(.30,.80,length(e*vec2(1.05,1.15)));
  col=mix(col,vec3(1.,.96,.88),flash);
  o=vec4(col,1.);
}`;
const gl = Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('webgl2', { preserveDrawingBuffer: true, antialias: false });
const prog = (() => {
  const p = gl.createProgram();
  const add = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); };
  add(gl.VERTEX_SHADER, '#version 300 es\nin vec2 a; out vec2 v; void main(){ v=vec2(a.x*.5+.5,.5-a.y*.5); gl_Position=vec4(a,0.,1.); }');
  add(gl.FRAGMENT_SHADER, FRAG); gl.linkProgram(p); gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  return p;
})();
const U = new Proxy({}, { get: (m, k) => (m[k] ??= gl.getUniformLocation(prog, k)) });
const four = (rows = [], n) => new Float32Array(Array.from({ length: n }, (_, i) => rows[i] ?? [0, 0, 0, 0]).flat());

// Where the camera starts and ends: [centre x, centre y, zoom]. x and y are the point of interest.
const MOVES = {
  in: (x, y) => [[mix(0.5, x, 0.25), mix(0.5, y, 0.25), 1.1], [mix(0.5, x, 0.75), mix(0.5, y, 0.75), 1.36]],
  out: (x, y) => [[mix(0.5, x, 0.85), mix(0.5, y, 0.85), 1.5], [mix(0.5, x, 0.15), mix(0.5, y, 0.15), 1.1]],
  close: (x, y) => [[x, y, 1.8], [x, y, 2.05]],
  tight: (x, y) => [[x, y, 2.5], [x, y, 2.85]],
  left: (x, y) => [[0.62, y, 1.36], [0.38, y, 1.36]],
  right: (x, y) => [[0.38, y, 1.36], [0.62, y, 1.36]],
  up: (x) => [[x, 0.66, 1.46], [x, 0.36, 1.4]],
  down: (x) => [[x, 0.34, 1.4], [x, 0.66, 1.5]],
  still: (x, y) => [[mix(0.5, x, 0.4), mix(0.5, y, 0.4), 1.16], [mix(0.5, x, 0.5), mix(0.5, y, 0.5), 1.22]],
};
function plate(shot) {
  const { img, meta, move = 'in', x = 0.5, y = 0.5 } = shot;
  const cv = Object.assign(document.createElement('canvas'), { width: W, height: H }); cv.className = 'abs'; cv.style.inset = 0; shot.el.append(cv);
  const ctx = cv.getContext('2d');
  const [a, b] = MOVES[move](x, y), turn = (hash(shot.t0) - 0.5) * 0.028;
  shot.draw = (t, trans) => {
    const len = shot.t1 - shot.t0, k = clamp((t - shot.t0) / len, 0, 1.15);
    const p = mix(k, soft(Math.min(1, k)), 0.45) + 0.05 * out3(clamp((t - shot.t0) * 1.6));
    const kick = 1 + 0.06 * Math.exp(-Math.max(0, t - shot.t0) * 7) * (shot.cut ? 1 : 0);
    const z = mix(a[2], b[2], p) * kick, half = 0.5 / z + 0.012;
    const cx = clamp(mix(a[0], b[0], p), half, 1 - half), cy = clamp(mix(a[1], b[1], p), half, 1 - half);
    gl.bindTexture(gl.TEXTURE_2D, img.tex);
    gl.uniform2f(U.c, cx, cy); gl.uniform1f(U.z, z);
    gl.uniform2f(U.par, (cx - mix(a[0], b[0], 0.5)) * 0.3, (cy - mix(a[1], b[1], 0.5)) * 0.2);
    gl.uniform1f(U.zz, clamp((z / a[2] - 1) * 0.3, -0.12, 0.12));
    gl.uniform1f(U.roll, turn * (p - 0.5)); gl.uniform1f(U.time, t);
    gl.uniform1f(U.dim, (shot.dim ?? 0) * clamp((t - shot.t0) * 2.4 + 0.3)); gl.uniform1f(U.side, shot.side ?? 0);
    gl.uniform3fv(U.tint, film.tint); gl.uniform1f(U.flash, trans.flash ?? 0);
    gl.uniform2f(U.smear, (trans.smear ?? 0) / z, 0);
    gl.uniform4fv(U.subj, meta.s ?? [0, 0, 0, 0]);
    gl.uniform4fv(U['luz[0]'], four(meta.luz, 3));
    gl.uniform4fv(U['agua[0]'], four(meta.agua, 2)); gl.uniform4fv(U['humo[0]'], four(meta.humo, 2)); gl.uniform4fv(U['mece[0]'], four(meta.mece, 2));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    ctx.globalCompositeOperation = 'source-over'; ctx.drawImage(gl.canvas, 0, 0);
    for (const f of `${meta.fx ?? 'motas'} ${shot.fx ?? ''} ${shot.rain ? 'lluvia' : ''}`.trim().split(/\s+/)) FX[f]?.(ctx, t, (u, v) => [((u - cx) * z + 0.5) * W, ((v - cy) * z + 0.5) * H, z], meta);
  };
}
const glow = (() => { const c = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }), g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(0.35, '#ffffff8c'); r.addColorStop(1, '#fff0'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return c; })();
const spot = (g, x, y, r, a) => { g.globalAlpha = a; g.drawImage(glow, x - r, y - r, r * 2, r * 2); };
const FX = {
  motas(g, t) {
    g.globalCompositeOperation = 'screen';
    for (let i = 0; i < 26; i++) { const s = 0.4 + hash(i) * 1.6; spot(g, ((hash(i + 40) * 1500 + t * 16 * s + Math.sin(t * 0.7 + i) * 24) % 1400) - 60, 760 - ((hash(i + 90) * 900 + t * 20 * s) % 860), 3 + s * 4.4, 0.2 + 0.4 * hash(i + 7) * (0.6 + 0.4 * Math.sin(t * 2 + i))); }
    g.globalAlpha = 1;
  },
  chispas(g, t, at, m) {
    const [lx, ly, z] = at(m.luz[0][0], m.luz[0][1]); g.globalCompositeOperation = 'screen';
    for (let i = 0; i < 22; i++) { const k = (hash(i) + t * (0.16 + hash(i + 3) * 0.2)) % 1; spot(g, lx + (hash(i + 11) - 0.5) * 150 * z * (0.3 + k) + Math.sin(t * 2 + i) * 12, ly - k * 230 * z, 5 * z * (1 - k) + 1.5, (1 - k) * 0.85); }
    g.globalAlpha = 1;
  },
  nieve(g, t) {
    g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 110; i++) { const s = 0.5 + hash(i) * 1.5; spot(g, ((hash(i + 5) * 1400 + Math.sin(t * 0.9 + i) * 34 - t * 26 * s) % 1400 + 1400) % 1400 - 50, (hash(i + 70) * 820 + t * 74 * s) % 820 - 40, 3 + s * 4, 0.85); }
    g.globalAlpha = 1;
  },
  niebla(g, t) {
    g.globalCompositeOperation = 'screen';
    for (let i = 0; i < 6; i++) { const w = 700 + hash(i) * 500, x = ((hash(i + 2) * 2200 + t * (14 + i * 7)) % 2600) - 900; g.globalAlpha = 0.17; g.drawImage(glow, x, 250 + hash(i + 9) * 330, w, 210); }
    g.globalAlpha = 1;
  },
  estrellas(g, t) { g.globalCompositeOperation = 'screen'; for (let i = 0; i < 34; i++) spot(g, hash(i) * 1280, hash(i + 60) * 300, 2.5 + hash(i + 4) * 4, 0.35 + 0.5 * Math.sin(t * (1.5 + hash(i + 8) * 2) + i) ** 2); g.globalAlpha = 1; },
  paginas(g, t) {
    g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 9; i++) {
      const s = 0.6 + hash(i) * 1.3, x = ((hash(i + 20) * 1700 + t * 190 * s) % 1700) - 200, y = 90 + hash(i + 31) * 480 + Math.sin(t * 1.7 + i * 2) * 56, w = 58 * s, f = Math.cos(t * 3 + i * 1.7);
      g.save(); g.translate(x, y); g.rotate(Math.sin(t * 1.3 + i) * 0.7); g.transform(1, 0, 0.25 * f, 0.35 + 0.65 * Math.abs(f), 0, 0);
      g.fillStyle = f > 0 ? '#F7EBD2' : '#D9C6A2'; g.beginPath(); g.moveTo(-w / 2, -w * 0.36); g.quadraticCurveTo(0, -w * 0.5, w / 2, -w * 0.3); g.lineTo(w / 2, w * 0.4); g.quadraticCurveTo(0, w * 0.22, -w / 2, w * 0.36); g.fill(); g.restore();
    }
  },
  aves(g, t) {
    g.globalCompositeOperation = 'source-over'; g.strokeStyle = '#17302a'; g.lineCap = 'round'; g.lineJoin = 'round';
    for (let i = 0; i < 5; i++) { const s = 0.7 + hash(i) * 0.7, x = ((hash(i + 3) * 1500 + t * 74 * s) % 1500) - 100, y = 80 + hash(i + 14) * 130 + Math.sin(t + i) * 14, f = Math.sin(t * 8 * s + i * 2) * 9 * s; g.lineWidth = 3.4 * s; g.beginPath(); g.moveTo(x - 17 * s, y - f); g.quadraticCurveTo(x - 7 * s, y - f * 0.4 - 5, x, y); g.quadraticCurveTo(x + 7 * s, y - f * 0.4 - 5, x + 17 * s, y - f); g.stroke(); }
  },
  rayos(g, t, at, m) {
    const [sx, sy] = at(...(m.sol ?? [0.8, 0])); g.globalCompositeOperation = 'screen';
    for (let i = 0; i < 7; i++) { const a = i * 0.9 + t * 0.055 + hash(i), l = 1500, w = 0.07 + hash(i + 5) * 0.07, r = g.createRadialGradient(sx, sy, 20, sx, sy, 900); r.addColorStop(0, '#ffdca0'); r.addColorStop(1, '#ffdca000'); g.globalAlpha = 0.13 + 0.05 * Math.sin(t * 0.9 + i * 2); g.fillStyle = r; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + Math.cos(a - w) * l, sy + Math.sin(a - w) * l); g.lineTo(sx + Math.cos(a + w) * l, sy + Math.sin(a + w) * l); g.fill(); }
    g.globalAlpha = 1;
  },
  confeti(g, t) {
    g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 46; i++) { const s = 0.6 + hash(i) * 0.9, x = hash(i + 5) * 1320 - 20 + Math.sin(t * 1.6 + i) * 30, y = (hash(i + 70) * 820 + t * 150 * s) % 820 - 40; g.save(); g.translate(x, y); g.rotate(t * 2.4 * s + i); g.scale(1, Math.cos(t * 5 * s + i)); g.fillStyle = ['#F08D48', '#FBF3E0', '#8FDCFF', '#F5C64C'][i % 4]; g.fillRect(-6 * s, -10 * s, 12 * s, 20 * s); g.restore(); }
  },
  lluvia(g, t) {
    g.globalCompositeOperation = 'screen'; g.strokeStyle = '#cfe6ef'; g.lineCap = 'round';
    for (let i = 0; i < 90; i++) { const s = 0.7 + hash(i) * 0.9, y = ((hash(i + 6) * 900 + t * 1250 * s) % 900) - 90, x = hash(i + 12) * 1400 - y * 0.16; g.globalAlpha = 0.22 + hash(i + 2) * 0.3; g.lineWidth = 1.4 + s; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 8 * s, y + 50 * s); g.stroke(); }
    g.globalAlpha = 1;
  },
  veloz(g, t) {
    g.globalCompositeOperation = 'screen'; g.strokeStyle = '#fff6e0'; g.lineCap = 'round';
    for (let i = 0; i < 16; i++) { const s = 0.7 + hash(i), x = 1500 - ((hash(i + 6) * 1900 + t * 1500 * s) % 1900), y = 60 + hash(i + 12) * 560; g.globalAlpha = 0.2 + hash(i + 2) * 0.22; g.lineWidth = 2 + hash(i + 1) * 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 150 * s, y); g.stroke(); }
    g.globalAlpha = 1;
  },
};

// ── Graphics: scenes.js over the same plate, out of focus ─────────────────────────────────
function graphic(shot, base) {
  // Blurred once here: a CSS blur would be computed again in every frame.
  const small = Object.assign(document.createElement('canvas'), { width: 365, height: 210 }), soft = small.getContext('2d');
  soft.filter = 'blur(7px) saturate(1.25)'; soft.drawImage(shot.img.bmp, -12, -8, 389, 226);
  small.style.cssText = 'position:absolute;left:-90px;top:-60px;width:1460px;height:840px'; shot.el.append(small);
  const veil = div(`inset:0;background:radial-gradient(90% 100% at 18% 0,${film.deep}b8,#0000),radial-gradient(110% 110% at 50% 40%,${film.bg}8c,${film.bg}e6)`, '', 'abs', shot.el);
  const bits = Object.assign(document.createElement('canvas'), { width: W, height: H }); bits.className = 'abs'; bits.style.inset = 0; shot.el.append(bits);
  const g = bits.getContext('2d'), box = div('', '', 'scene', shot.el);
  S = { el: box, at: shot.t0, len: shot.t1 - shot.t0, sync: shot.sync };
  S0 = (d) => shot.t0 + d;
  kinds[shot.g[0]](...shot.g.slice(1));
  shot.draw = (t) => {
    const k = (t - shot.t0) / (shot.t1 - shot.t0), e = 1 - out3(clamp((t - shot.t0) / 0.9));
    small.style.transform = `scale(${1 + 0.12 * k}) translateX(${-30 * k}px)`; veil.style.opacity = 1;
    g.clearRect(0, 0, W, H); FX.motas(g, t);
    box.style.transform = `perspective(1500px) translateZ(${26 * k - 60 * e}px) rotateX(${7 * e}deg) rotateY(${mix(-1.6, 1.6, clamp(k)) - 6 * e * base}deg)`;
  };
  return box;
}

// ── Words ─────────────────────────────────────────────────────────────────────────────────
function words(shot, { s, x = 90, y = 200, w = 1100, size = 96, align = 'left', style = 'slam', at }) {
  let on = false, p = 0, last = shot.t0 + 0.08;
  const list = s.split(/\s+/).map((raw) => {
    if (raw[0] === '*') on = true; const hi = on; if (raw.replace(/[.,:;?!…]+$/, '').endsWith('*')) on = false;
    const txt = raw.replace(/\*/g, ''), key = plain(txt), i = shot.voice.findIndex((v, j) => j >= p && plain(v[0]) === key);
    let when = last + 0.11;
    if (at === undefined && key && i >= 0) { p = i + 1; when = Math.max(shot.t0 + 0.08, shot.voice[i][1] - 0.05); }
    if (at !== undefined) when = last + (last === shot.t0 + 0.08 ? at : 0.09);
    when = Math.max(when, last + 0.03); last = when;
    return { txt, hi, when };
  });
  if (style === 'tape') {
    const e = div(`left:${x}px;top:${y}px;width:${w}px;display:flex;${align === 'right' ? 'justify-content:flex-end' : align === 'center' ? 'justify-content:center' : ''};z-index:4`, '', 'abs', shot.el);
    const strip = div(`position:relative;background:#FBF3E0;color:#17241f;font-size:${size}px;font-weight:700;letter-spacing:-.03em;line-height:1.16;padding:${size * 0.16}px ${size * 0.42}px ${size * 0.22}px;border-radius:5px;transform-origin:left;rotate:${(hash(x + y + shot.t0) - 0.5) * 2.6}deg;box-shadow:0 18px 40px #0006;max-width:100%`, '', '', e);
    const t0 = list[0].when;
    run(strip, [{ clipPath: 'inset(-10% 100% -10% -2%)' }, { clipPath: 'inset(-60% -10% -60% -10%)' }], t0 - 0.12, 0.42, IO);
    list.forEach((k, i) => { const sp = document.createElement('span'); sp.style.cssText = `display:inline-block;margin-right:.24em${k.hi ? ';color:var(--ink)' : ''}`; sp.textContent = k.txt; strip.append(sp); run(sp, [{ opacity: 0, transform: 'translateY(.35em)' }, { opacity: 1, transform: 'none' }], Math.max(k.when, t0 + 0.04 * i), 0.3); });
    film.sfx.push({ t: t0 - 0.12, name: 'papel', gain: 0.7 });
    return;
  }
  const e = div(`left:${x}px;top:${y}px;width:${w}px;font-size:${size}px;font-weight:700;letter-spacing:-.045em;line-height:1.0;text-align:${align};z-index:4;text-shadow:0 6px 30px #0009,0 2px 6px #0006`, '', 'abs', shot.el);
  let first = true;
  list.forEach((k) => {
    const sp = document.createElement('span'); sp.textContent = k.txt;
    sp.style.cssText = `display:inline-block;transform-origin:50% 60%;${k.hi ? 'color:var(--ac)' : ''}`; e.append(sp, ' ');
    if (k.hi) {
      run(sp, [{ opacity: 0, transform: 'scale(1.75) rotate(-3deg)', filter: 'blur(12px)' }, { opacity: 1, transform: 'scale(.97) rotate(.4deg)', filter: 'blur(0)', offset: 0.7 }, { opacity: 1, transform: 'none', filter: 'blur(0)' }], k.when, 0.42, 'cubic-bezier(.2,.9,.3,1)');
      film.hits.push(k.when + 0.12); film.sfx.push({ t: k.when + 0.04, name: 'golpe', gain: first ? 0.9 : 0.55 }); first = false;
    } else { run(sp, [{ opacity: 0, transform: 'translateY(.55em) rotate(4deg)' }, { opacity: 1, transform: 'none' }], k.when, 0.4); }
  });
}

// ── Transitions ───────────────────────────────────────────────────────────────────────────
// Each one styles the new shot (b) over the old one (a) while k goes from 0 to 1.
const jag = Array.from({ length: 19 }, (_, i) => hash(i + 0.5) * 3.4);
const TR = {
  corte: { d: 0 },
  latigo: { d: 0.46, sound: 'latigazo', run(a, b, k) { const e = inOut(k); a.move = `translateX(${-100 * e}%)`; b.move = `translateX(${100 - 100 * e}%)`; a.smear = b.smear = 0.34 * Math.sin(Math.PI * k); } },
  // The new shot pushes the old one up and out, and settles after a small bounce.
  empuje: { d: 0.6, sound: 'aire', run(a, b, k) { const e = k < 0.7 ? 1.03 * inOut(k / 0.7) : 1.03 - 0.03 * soft((k - 0.7) / 0.3); a.move = `translateY(${-100 * e}%)`; b.move = `translateY(${100 - 100 * e}%)`; } },
  zoom: { d: 0.55, sound: 'aire', run(a, b, k) { const e = inOut(k); a.move = `scale(${1 + e * 1.5})`; a.top = true; a.fade = 1 - clamp((k - 0.25) * 2); b.move = `scale(${0.84 + 0.16 * out3(k)})`; a.flash = 0.25 * Math.sin(Math.PI * k); } },
  iris: { d: 0.7, sound: 'aire', run(a, b, k, s) { const r = inOut(k) * 1500; b.clip = `circle(${r}px at ${(s.x ?? 0.5) * 100}% ${(s.y ?? 0.5) * 100}%)`; ring.style.cssText = `position:absolute;z-index:60;border-radius:50%;left:${(s.x ?? 0.5) * W - r - 26}px;top:${(s.y ?? 0.5) * H - r - 26}px;width:${2 * r + 52}px;height:${2 * r + 52}px;border:26px solid var(--ac);opacity:${k < 0.98 ? 1 : 0}`; } },
  pagina: { d: 0.85, sound: 'pagina', run(a, b, k) { const e = inOut(k); a.top = true; a.origin = '0 50%'; a.move = `perspective(1700px) rotateY(${-112 * e}deg)`; a.shade = e * 0.75; b.shade = 0.55 * (1 - e); a.fade = k > 0.93 ? 0 : 1; } },
  papel: { d: 0.7, sound: 'papel', run(a, b, k) { const x = mix(-8, 106, inOut(k)); const pts = jag.map((j, i) => `${x + j}% ${(i / 18) * 100}%`); b.clip = `polygon(0 0,${pts.join(',')},0 100%)`; edge.style.cssText = `position:absolute;inset:0;z-index:59;background:#FBF3E0;clip-path:polygon(${pts.join(',')},${jag.map((j, i) => `${x + 2.2 + jag[(i * 7) % 19] * 0.9}% ${100 - (i / 18) * 100}%`).join(',')})`; } },
  tinta: { d: 0.8, sound: 'aire2', run(a, b, k) {
    const x = (i) => mix(-40, 128, inOut(clamp(k * 1.35 - i * 0.075)));
    b.clip = `polygon(-60% 0,${x(3) - 2}% 0,${x(3) - 22}% 100%,-60% 100%)`;
    bars.forEach((e, i) => { const l = x(3 - 0) - 2, r = x([2, 1, 0][i]); e.style.cssText = `position:absolute;inset:0;z-index:${58 - i};background:${['var(--ac)', '#FBF3E0', 'var(--deep)'][i]};clip-path:polygon(${l}% 0,${r + 7}% 0,${r - 13}% 100%,${l - 20}% 100%)`; });
  } },
  // The old shot closes to a square, like one cell of a table, and the new one opens from it.
  forma: { d: 0.75, sound: 'aire', run(a, b, k, s) {
    const e = inOut(k), x = (s.x ?? 0.5) * 100, y = (s.y ?? 0.5) * 100, i = [y - 9, 100 - x - 5, 100 - y - 9, x - 5].map((v) => Math.max(0, mix(v, -14, e)));
    b.clip = `inset(${i.map((v) => v.toFixed(2) + '%').join(' ')} round ${mix(26, 60, e)}px)`; a.move = `scale(${1 - 0.08 * e})`; a.shade = 0.5 * e;
    ring.style.cssText = `position:absolute;z-index:60;top:${i[0]}%;right:${i[1]}%;bottom:${i[2]}%;left:${i[3]}%;margin:-14px;border:14px solid var(--ac);border-radius:${mix(34, 70, e)}px;opacity:${clamp((1 - k) * 5)}`;
  } },
  // An eyelid: shuts over the old shot and opens on the new one.
  parpadeo: { d: 0.62, sound: 'aire2', run(a, b, k) {
    const lid = (v) => `ellipse(${mix(62, 90, v)}% ${Math.max(0, mix(0, 76, v))}% at 50% 50%)`;
    a.clip = lid(1 - inOut(clamp(k / 0.46))); b.clip = k < 0.5 ? 'circle(0)' : lid(inOut(clamp((k - 0.5) / 0.5)));
  } },
  persiana: { d: 0.75, sound: 'papel', run(a, b, k) {
    const n = 8, h = 100 / n, open = Array.from({ length: n }, (_, i) => h * inOut(clamp(k * 1.6 - i * 0.075)));
    const slats = (from, to) => `polygon(${open.map((o, i) => { const y = i * h, p = from(o), r = to(o); return `0% ${y + p}%,100% ${y + p}%,100% ${y + r}%,0% ${y + r}%,0% ${y + p}%`; }).join(',')},0% 0%)`;
    b.clip = slats(() => 0, (o) => o + 0.05);
    edge.style.cssText = `position:absolute;inset:0;z-index:59;background:var(--ac);clip-path:${slats((o) => o, (o) => Math.min(h, o + (o > 0 && o < h ? 1.6 : 0)))}`;
  } },
};
let ring, edge, bars;
const brand = (m, s) => `<svg width="${s}" height="${s}" viewBox="0 0 100 100"><rect width="100" height="100" rx="23" fill="${m.base}"/><g transform="translate(-1 3)">${m.leaves.map(([f, d]) => `<path d="${d}" fill="${f}"/>`).join('')}</g></svg>`;

// ── The film ──────────────────────────────────────────────────────────────────────────────
const HUES = { origen: ['#2B1A15', '#FFBE8F', '#A3482B'], ojos: ['#0D2733', '#8FDCFF', '#1C6B86'], bases: ['#0D2B23', '#D7FF3F', '#1F6B52'], mejor: ['#231A3D', '#D3BCFF', '#5B3FA6'], maximo: ['#331320', '#FFA9B8', '#96324F'] };
window.start = async ({ slug, title, module, cues, chapters, seconds, voice, level, plates, mark, section = 'Academia' }) => {
  const [bg, ac, deep] = HUES[module], root = document.getElementById('film');
  root.style.cssText = `--bg:${bg};--ac:${ac};--mk:${module === 'bases' ? '#D7FF3F' : ac};--sf:#ffffff12;--deep:${deep};--ink:${deep}`;
  film = { ticks: [], title, section, sfx: [], hits: [], amb: [], hush: [], bg, deep, tint: [1, 3, 5].map((i) => parseInt(bg.slice(i, i + 2), 16) / 255), level: (t) => level[Math.min(level.length - 1, Math.max(0, Math.round(t * 30)))] ?? 0 };
  const stage = div('inset:0', '', 'abs', root);
  ring = div('opacity:0', '', 'abs', stage); edge = div('opacity:0', '', 'abs', stage); bars = [0, 1, 2].map(() => div('opacity:0', '', 'abs', stage));
  const images = {};
  await Promise.all(Object.entries(plates).map(async ([k, url]) => {
    const bmp = await createImageBitmap(await (await fetch(url)).blob()), tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, bmp);
    for (const [n, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, n, v);
    images[k] = { bmp, tex };
  }));
  film.images = images;
  const guion = GUION[slug]; if (guion.length !== cues.length) throw Error(`${slug}: ${guion.length} escenas, ${cues.length} frases`);
  const find = (i, w) => {
    if (typeof w === 'number') return cues[i].at + w;
    const [k, n = 1] = w.split('#'), hit = voice[i].filter((v) => plain(v[0]) === plain(k))[n - 1];
    if (!hit) throw Error(`${slug} ${i}: no se oye «${w}»`); return hit[1] - 0.1;
  };
  const shots = guion.flatMap((cue, i) => cue.map((s, j) => ({ ...s, cue: i, voice: voice[i], t0: s.at === undefined ? cues[i].at : find(i, s.at), cut: j > 0 && !s.tr })));
  const CYCLE = ['papel', 'latigo', 'iris', 'tinta', 'zoom', 'pagina']; let turn = slug.length;
  shots.push({ end: true, t0: seconds - 2.5, tr: 'iris', x: 0.5, y: 0.5, cue: cues.length - 1, voice: [] });
  shots.forEach((s, n) => {
    s.t1 = shots[n + 1]?.t0 ?? seconds + 0.1; if (s.t1 - s.t0 < 0.7) throw Error(`${slug} plano ${n}: solo ${(s.t1 - s.t0).toFixed(2)} s`);
    s.tr = n === 0 ? 'corte' : s.tr ?? (s.cut ? 'corte' : CYCLE[turn++ % CYCLE.length]);
    const d = TR[s.tr].d; s.d = Math.min(d, s.t1 - s.t0 - 0.2); s.t0 -= n && d ? s.d * 0.4 : 0;
    if (n) shots[n - 1].t1 = s.t0;
    s.el = div('inset:0;overflow:hidden;visibility:hidden;contain:layout paint', '', 'abs', stage); s.shade = null;
    if (TR[s.tr].sound) film.sfx.push({ t: s.t0, name: TR[s.tr].sound, gain: 0.8 });
  });
  shots.forEach((s, n) => {
    if (s.end) {
      s.img = images[Object.keys(images).at(-1)];
      const [name] = guion.flat().flatMap((q) => (q.guide ? [q.guide] : [])); s.g = ['fin', name ?? 'focus', mark]; graphic(s, 1); return;
    }
    const key = s.p ?? s.bg ?? guion.slice(0, s.cue + 1).flat().filter((q) => q.p).at(-1)?.p; s.img = images[key];
    if (!s.img) throw Error(`${slug}: falta la lámina ${key}`);
    if (s.g) { if (s.s) s.sync = s.s.map((w) => Math.max(0.05, find(s.cue, w) - s.t0 - 0.02)); graphic(s, n % 2 ? 1 : -1); } else { s.meta = VIDA[`${slug}-${key}`] ?? {}; plate(s); const amb = s.rain ? 'lluvia' : s.meta.amb; if (amb) film.amb.push({ t0: s.t0, t1: s.t1, name: amb }); }
    if (s.reloj || s.g?.[2] === 'ask') film.amb.push({ t0: (voice[s.cue].at(-1)[2]) + 0.2, t1: s.t1 - 0.1, name: 'reloj' });
    if (s.guide) { S = { el: s.el, at: s.t0, len: s.t1 - s.t0 }; S0 = (d) => s.t0 + d; guide(s.guide, s.gx ?? 960, s.gy ?? 330, s.gs ?? 230, 0.35, (s.gx ?? 960) > 640 ? -1 : 1); }
    if (s.crono) { // a countdown in real time over the shot: 6:00 at the start of the film
      const c = div(`left:530px;top:34px;width:220px;height:84px;border-radius:20px;background:#14080cd9;box-shadow:inset 0 0 0 4px var(--ac);font-size:56px;font-weight:700;display:grid;place-items:center;font-variant-numeric:tabular-nums;z-index:6`, '', 'abs', s.el);
      film.ticks.push((t) => { const v = Math.ceil(s.crono - (s.para ? Math.min(t, s.t0 + 0.4) : t)); c.textContent = `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`; });
      if (!s.para) film.amb.push({ t0: s.t0, t1: s.t1, name: 'reloj' });
    }
    if (s.hush) film.hush.push([s.t0, s.t0 + s.hush]); // the music holds its breath
    (s.t ?? []).forEach((o) => words(s, o));
  });
  // Brand on the first seconds, then the name of each chapter.
  const logo = div('left:56px;top:46px;display:flex;align-items:center;gap:14px;font-size:25px;font-weight:700;letter-spacing:-.02em;z-index:80;text-shadow:0 2px 12px #0008', `${brand(mark, 46)}<span>Lector<span style="font-weight:400">App</span></span><span style="font-weight:400;opacity:.8">${section}</span>`, 'abs', root);
  run(logo, [{ opacity: 0, transform: 'translateY(-24px)' }, { opacity: 1, transform: 'none' }], 0.15, 0.6);
  const bye = logo.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, delay: Math.min(4200, (cues[1].at - 0.4) * 1000), fill: 'forwards' }); bye.pause();
  chapters.slice(1).forEach((c, i) => {
    const tag = div('left:56px;top:46px;display:flex;align-items:stretch;font-size:23px;font-weight:700;z-index:80;border-radius:5px;overflow:hidden;box-shadow:0 10px 26px #0005', `<span style="background:var(--ac);color:#14251f;padding:9px 14px">${i + 2}</span><span style="background:#FBF3E0;color:#17241f;padding:9px 18px">${c.label}</span>`, 'abs', root);
    run(tag, [{ clipPath: 'inset(0 100% 0 0)', opacity: 1 }, { clipPath: 'inset(0 0% 0 0)', opacity: 1, offset: 0.14, easing: 'linear' }, { clipPath: 'inset(0 0% 0 0)', opacity: 1, offset: 0.88, easing: IO }, { clipPath: 'inset(0 0 0 100%)', opacity: 1 }], c.at + 0.4, Math.min(3, (chapters[i + 2]?.at ?? seconds) - c.at - 0.8), 'linear');
  });
  const all = document.getAnimations(); all.forEach((a) => a.pause());
  window.seek = (t) => {
    all.forEach((a) => (a.currentTime = t * 1000)); film.ticks.forEach((f) => f(t));
    ring.style.cssText = edge.style.cssText = 'opacity:0;position:absolute'; bars.forEach((e) => (e.style.cssText = 'opacity:0;position:absolute'));
    shots.forEach((s, n) => {
      const next = shots[n + 1], live = t >= s.t0 - 0.001 && t < (next ? next.t0 + next.d + 0.001 : seconds + 1);
      s.el.style.visibility = live ? 'visible' : 'hidden'; if (!live) return;
      const a = {}, ka = next ? (t - next.t0) / (next.d || 1) : -1, kb = s.d ? (t - s.t0) / s.d : 1;
      if (next && t >= next.t0) { if (!next.d) { s.el.style.visibility = 'hidden'; return; } TR[next.tr].run(a, {}, clamp(ka), next); }
      if (kb < 1 && TR[s.tr].run) { const b = {}; TR[s.tr].run({}, b, clamp(kb), s); Object.assign(a, b, { move: b.move ?? a.move, fade: a.fade, shade: b.shade ?? a.shade }); }
      s.el.style.zIndex = a.top ? 50 : 10 + n * 0; s.el.style.transform = a.move ?? 'none'; s.el.style.transformOrigin = a.origin ?? '50% 50%'; s.el.style.clipPath = a.clip ?? 'none'; s.el.style.opacity = a.fade ?? 1;
      if (a.shade && !s.shade) s.shade = div('inset:0;background:#07100d;z-index:20', '', 'abs', s.el); if (s.shade) s.shade.style.opacity = a.shade ?? 0;
      s.draw(t, a);
    });
    let q = 0; film.hits.forEach((h) => { const k = t - h; if (k >= 0 && k < 0.4) q = Math.max(q, Math.exp(-k * 11)); });
    stage.style.transform = q > 0.02 ? `translate(${Math.sin(t * 95) * 7 * q}px,${Math.cos(t * 83) * 6 * q}px) scale(${1 + 0.014 * q})` : 'none';
  };
  window.seek(0); await document.fonts.ready;
  return { sfx: film.sfx.sort((a, b) => a.t - b.t), amb: film.amb, hush: film.hush, shots: shots.map((s) => [+s.t0.toFixed(2), +s.t1.toFixed(2), s.tr, s.cue]) };
};
kinds.fin = (name, mark) => {
  const m = div('left:565px;top:120px;width:150px;height:150px', brand(mark, 150)); pop(m, 0.15, 0.7);
  center('Ahora, *practica*', 306, 92, { delay: 0.35 }); center('LectorApp ' + film.section, 424, 32, { delay: 0.55, weight: 500, color: '#ffffffc4' });
  guide(name, 1030, 262, 176, 0.45, -1);
};
