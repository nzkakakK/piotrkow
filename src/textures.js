// Tekstury rysowane w pamięci: nawierzchnie i segmenty elewacji (kolor + normalna/szorstkość/szyby)
import { T, canvas, arrayTex, rng, clamp } from './core.js';
const R = rng(11);
const speck = (x, s, n, a, dark = '0,0,0', light = '255,255,255') => { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${R() < .5 ? dark : light},${a * R()})`; const r = 1 + R() * 1.6; x.fillRect(R() * s, R() * s, r, r); } };
const blot = (x, s, n, a, c = '0,0,0', rr = .2) => { for (let i = 0; i < n; i++) { const r = s * rr * (.3 + R()), X = R() * s, Y = R() * s; for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) { const g = x.createRadialGradient(X + ox, Y + oy, 0, X + ox, Y + oy, r); g.addColorStop(0, `rgba(${c},${a * R()})`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(X + ox - r, Y + oy - r, 2 * r, 2 * r); } } };
/* z mapy wysokości: RG normalna, B szorstkość, A maska szkła */
function nrm(h, rough, glass, k = 2) {
  const s = h.width, a = h.getContext('2d').getImageData(0, 0, s, s).data, o = canvas(s), x = o.getContext('2d'), d = x.createImageData(s, s), H = (i, j) => a[(((j + s) % s) * s + (i + s) % s) * 4];
  const g = glass?.getContext('2d').getImageData(0, 0, s, s).data, r = rough.getContext ? rough.getContext('2d').getImageData(0, 0, s, s).data : null;
  for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { const q = (j * s + i) * 4; d.data[q] = clamp(128 + (H(i - 1, j) - H(i + 1, j)) * k, 0, 255); d.data[q + 1] = clamp(128 + (H(i, j + 1) - H(i, j - 1)) * k, 0, 255); d.data[q + 2] = r ? r[q] : rough; d.data[q + 3] = 255; }
  if (g) for (let q = 0; q < g.length; q += 4) d.data[q + 3] = 255 - g[q] * .996; // odwrócone: 255 = brak szkła, bo przezroczystość psuje RGB w płótnie
  o.raw = d.data; return o;
}
const rawTex = (cs, linear, an) => { const s = cs[0].width, t = arrayTex([canvas(s)], linear, an), d = new Uint8Array(s * s * 4 * cs.length); cs.forEach((c, i) => d.set(c.raw || c.getContext('2d').getImageData(0, 0, s, s).data, i * s * s * 4)); t.image = { data: d, width: s, height: s, depth: cs.length }; t.needsUpdate = true; return t; };
const tint = (img, s, f, col) => { const c = canvas(s), x = c.getContext('2d'); x.filter = f || 'none'; x.drawImage(img, 0, 0, s, s); x.filter = 'none'; if (col) { x.fillStyle = col; x.fillRect(0, 0, s, s); } return c; };
const flat = (s, c) => { const o = canvas(s), x = o.getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, s, s); return [o, x]; };

function pavers(s, nx, ny, cols, joint = '#6f6a62', bond = true) {
  const [c, x] = flat(s, joint), [h, y] = flat(s, '#404040'), w = s / nx, q = s / ny, g = Math.max(1, s / 256);
  for (let j = 0; j < ny; j++) for (let i = -1; i <= nx; i++) { const X = i * w + (bond && j % 2 ? w / 2 : 0); const k = ((i + nx) % nx + j * 31); const f = rng(k * 7919 + nx)(); x.fillStyle = cols[Math.floor(f * cols.length)]; x.fillRect(X + g / 2, j * q + g / 2, w - g, q - g); x.fillStyle = `rgba(0,0,0,${rng(k + 5)() * .14})`; x.fillRect(X + g / 2, j * q + g / 2, w - g, q - g); y.fillStyle = `rgb(${[0, 1, 2].map(() => 190 + rng(k + 9)() * 40).join()})`; y.fillRect(X + g, j * q + g, w - 2 * g, q - 2 * g); }
  blot(x, s, 14, .1); speck(x, s, s * 30, .16); return [c, h];
}
export function groundTextures(asphalt, grass, S, an) {
  const col = [], nor = [], add = (c, h, r, k) => { col.push(c); nor.push(nrm(h, r, null, k)); };
  const as = tint(asphalt, S, 'saturate(.35) brightness(.62) contrast(1.05)'); add(as, tint(asphalt, S, 'grayscale(1)'), 215, 1.6);
  const sv = tint(asphalt, S, 'saturate(.3) brightness(.86) contrast(.9)'); add(sv, tint(asphalt, S, 'grayscale(1)'), 220, 1.4);
  let p = pavers(S, 10, 20, ['#8f8d88', '#96938d', '#878580', '#9b9892'], '#5d5a55'); add(p[0], p[1], 205, .6);
  { const [c, x] = flat(S, '#a9a7a1'); blot(x, S, 20, .1); speck(x, S, S * 60, .2); const [h, y] = flat(S, '#999'); speck(y, S, S * 40, .2); y.fillStyle = '#333'; y.fillRect(0, 0, 2, S); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, 0, Math.max(1, S / 256), S); add(c, h, 210, .8); }
  p = pavers(S, 10, 20, ['#a39c92', '#aaa297', '#9a948b', '#a89a8d', '#b0a89d'], '#67625a'); add(p[0], p[1], 210, .6);
  p = pavers(S, 10, 20, ['#91564a', '#8a5045', '#985d50'], '#5a3a33'); add(p[0], p[1], 210, .6);
  p = pavers(S, 4, 4, ['#a5a39d', '#aba8a2', '#9d9b96'], '#6c6963', false); add(p[0], p[1], 215, .5);
  { const [c, x] = flat(S, '#8b8377'), [h, y] = flat(S, '#666'); for (let i = 0; i < S * 14; i++) { const a = R() * S, b = R() * S, r = (1 + R() * 3) * S / 512, l = 95 + R() * 90; x.fillStyle = `rgb(${l},${l * .95},${l * .86})`; x.beginPath(); x.ellipse(a, b, r, r * .75, R() * 3, 0, 7); x.fill(); y.fillStyle = `rgb(${l + 40},0,0)`; y.beginPath(); y.arc(a, b, r, 0, 7); y.fill(); } add(c, h, 235, 1); }
  { const [c] = flat(S, '#26343a'), [h, y] = flat(S, '#808080'); blot(y, S, 60, .4, '255,255,255', .1); add(c, h, 8, .6); }
  { const [c, x] = flat(S, '#c9b68c'); blot(x, S, 20, .08); speck(x, S, S * 80, .2); const [h, y] = flat(S, '#888'); blot(y, S, 40, .3, '255,255,255', .06); add(c, h, 240, 1); }
  { const [c, x] = flat(S, '#a4553d'); speck(x, S, S * 90, .22); const [h, y] = flat(S, '#888'); speck(y, S, S * 60, .3); add(c, h, 230, .7); }
  { const c = tint(grass, S, 'saturate(.55) brightness(.75)', 'rgba(112,86,58,.62)'); add(c, tint(grass, S, 'grayscale(1)'), 245, .8); }
  { const c = tint(grass, S, 'saturate(.7) brightness(.55)', 'rgba(70,58,34,.42)'); speck(c.getContext('2d'), S, S * 14, .4, '90,60,30', '140,110,60'); add(c, tint(grass, S, 'grayscale(1)'), 245, 1.2); }
  add(tint(grass, S, 'saturate(.82) brightness(.92)'), tint(grass, S, 'grayscale(1)'), 240, 1.1);
  return { map: arrayTex(col, false, an), nor: rawTex(nor, true, an) };
}

/* ---------- elewacje: płótno 1 segment × 1 piętro; alfa koloru = maska tynku (barwiona) ---------- */
export const F = { blokA: 0, blokB: 1, blokM: 2, piw: 3, domA: 4, domB: 5, domD: 6, domM: 7, modA: 8, modB: 9, hala: 10, witr: 11, biuro: 12, garaz: 13, kosc: 14, mallA: 15, mallB: 16, dach: 17, papa: 18, blacha: 19, tynk: 20, klinkier: 21, kamA: 22, kamB: 23 };
export function facadeTextures(S, an) {
  const col = [], nor = []; const k = S / 512;
  const mk = (fn, rough = 225, kn = 1.2, wall = true) => {
    const c = canvas(S), h = canvas(S), g = canvas(S), r = canvas(S), X = [c, h, g, r].map(q => { const x = q.getContext('2d'); x.scale(k, k); return x; }), [x, y, z, w] = X;
    x.fillStyle = '#fff'; x.fillRect(0, 0, 512, 512); y.fillStyle = '#b0b0b0'; y.fillRect(0, 0, 512, 512); z.fillStyle = '#000'; z.fillRect(0, 0, 512, 512); w.fillStyle = `rgb(${rough},${rough},${rough})`; w.fillRect(0, 0, 512, 512);
    const m = canvas(S), mx = m.getContext('2d'); mx.scale(k, k); mx.fillStyle = '#fff'; mx.fillRect(0, 0, 512, 512);
    if (wall) { speck(x, 512, 9000, .05); blot(x, 512, 6, .035, '60,55,45', .4); speck(y, 512, 14000, .16); }
    const api = {
      x, y, z, w,
      rect(X, Y, W, H, c, h = 176, ro = 140, tint = false) { x.fillStyle = c; x.fillRect(X, Y, W, H); y.fillStyle = `rgb(${h},${h},${h})`; y.fillRect(X, Y, W, H); w.fillStyle = `rgb(${ro},${ro},${ro})`; w.fillRect(X, Y, W, H); if (!tint) { mx.fillStyle = '#000'; mx.fillRect(X, Y, W, H); } },
      glass(X, Y, W, H, cur = 0, fr = '#e9e9e6') { // skrzydło okna: rama, szyba, firana
        this.rect(X, Y, W, H, fr, 120, 90); const i = 11; X += i; Y += i; W -= 2 * i; H -= 2 * i; const gr = x.createLinearGradient(0, Y, W * .3, Y + H); gr.addColorStop(0, '#39434b'); gr.addColorStop(.5, '#1d2429'); gr.addColorStop(1, '#0f1316'); x.fillStyle = gr; x.fillRect(X, Y, W, H);
        if (cur === 1) { for (let q = 0; q < W; q += 7) { x.fillStyle = `rgba(${205 + 30 * Math.sin(q * .5)},${203 + 30 * Math.sin(q * .5)},${196 + 30 * Math.sin(q * .5)},.62)`; x.fillRect(X + q, Y, 7, H * .97); } } if (cur === 2) { x.fillStyle = 'rgba(196,176,140,.8)'; x.fillRect(X, Y, W * .24, H); x.fillStyle = 'rgba(180,160,124,.8)'; x.fillRect(X + W * .8, Y, W * .2, H); } if (cur === 3) { x.fillStyle = '#c9c3b2'; x.fillRect(X, Y, W, H * .45); for (let q = 0; q < H * .45; q += 6) { x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(X, Y + q, W, 1.5); } }
        x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(X, Y, W, 7); y.fillStyle = '#6a6a6a'; y.fillRect(X, Y, W, H); z.fillStyle = '#fff'; z.fillRect(X, Y, W, H); w.fillStyle = 'rgb(14,14,14)'; w.fillRect(X, Y, W, H);
      },
      hole(X, Y, W, H, sill = true) { // cień ościeża i parapet
        x.fillStyle = 'rgba(40,38,34,.5)'; x.fillRect(X - 5, Y - 6, W + 10, H + 8); y.fillStyle = '#909090'; y.fillRect(X - 5, Y - 5, W + 10, H + 10); if (sill) { this.rect(X - 14, Y + H, W + 28, 13, '#8f9192', 230, 110); x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(X - 12, Y + H + 13, W + 24, 9); for (let q = 0; q < 5; q++) { x.fillStyle = `rgba(50,45,38,${.05 + R() * .05})`; x.fillRect(X - 10 + R() * (W + 10), Y + H + 14, 5 + R() * 6, 50 + R() * 60); } }
      }, end() { x.globalCompositeOperation = 'source-over'; const im = x.getImageData(0, 0, S, S), mm = mx.getImageData(0, 0, S, S).data; for (let i = 0; i < mm.length; i += 4) im.data[i + 3] = mm[i] > 127 ? 255 : 0; c.raw = im.data; col.push(c); nor.push(nrm(h, r, g, kn)); },
    }; fn(api, x, y); api.end();
  };
  const seam = a => { a.x.fillStyle = 'rgba(0,0,0,.1)'; a.x.fillRect(0, 0, 512, 3); };
  mk(a => { seam(a); a.hole(118, 120, 276, 232); a.glass(118, 120, 140, 232, 1); a.glass(254, 120, 140, 232, 2); });
  mk(a => { seam(a); a.hole(118, 120, 276, 232); a.glass(118, 120, 140, 232, 0); a.glass(254, 120, 140, 232, 3); });
  mk(a => { seam(a); a.hole(170, 130, 172, 222); a.glass(170, 130, 172, 222, 1); });
  mk(a => { a.x.fillStyle = 'rgba(70,66,60,.55)'; a.x.fillRect(0, 330, 512, 182); a.y.fillStyle = '#c4c4c4'; a.y.fillRect(0, 330, 512, 182); a.hole(130, 380, 110, 62, false); a.glass(130, 380, 110, 62); a.hole(118, 60, 276, 215); a.glass(118, 60, 140, 215, 3); a.glass(254, 60, 140, 215, 1); });
  mk(a => { a.hole(120, 128, 272, 236); a.rect(114, 98, 284, 34, '#d8d8d4', 215, 130); a.glass(120, 130, 138, 234, 1, '#dcdcd8'); a.glass(254, 130, 138, 234, 0, '#dcdcd8'); });
  mk(a => { a.hole(130, 128, 252, 236); a.glass(130, 128, 128, 236, 2, '#6d4a30'); a.glass(254, 128, 128, 236, 1, '#6d4a30'); });
  mk(a => { a.x.fillStyle = 'rgba(0,0,0,.28)'; a.x.fillRect(158, 96, 196, 416); a.rect(166, 104, 180, 408, '#4b3324', 130, 120); a.rect(184, 126, 64, 160, '#5b3f2d', 150, 120); a.rect(264, 126, 64, 160, '#5b3f2d', 150, 120); a.rect(184, 306, 144, 180, '#5b3f2d', 150, 120); a.glass(262, 122, 68, 168, 0, '#4b3324'); a.rect(178, 296, 12, 44, '#c8c8c8', 220, 50); });
  mk(a => { a.hole(186, 150, 140, 170); a.glass(186, 150, 140, 170, 1, '#e4e4e0'); });
  mk(a => { a.hole(120, 60, 272, 330, false); a.glass(120, 60, 138, 330, 0, '#2d3033'); a.glass(254, 60, 138, 330, 1, '#2d3033'); });
  mk(a => { a.hole(90, 60, 200, 330, false); a.glass(90, 60, 200, 330, 2, '#2d3033'); a.rect(290, 60, 110, 330, '#6b4d36', 190, 170); for (let i = 0; i < 11; i++) { a.x.fillStyle = 'rgba(0,0,0,.3)'; a.x.fillRect(290, 60 + i * 30, 110, 2); } });
  mk((a, x, y) => { for (let i = 0; i < 512; i += 32) { x.fillStyle = 'rgba(0,0,0,.09)'; x.fillRect(i, 0, 12, 512); y.fillStyle = '#7c7c7c'; y.fillRect(i, 0, 14, 512); } }, 130, 1.2, false);
  mk(a => { a.rect(0, 0, 512, 96, '#5e6266', 200, 120); a.glass(0, 96, 172, 416, 0, '#3a3d40'); a.glass(170, 96, 172, 416, 0, '#3a3d40'); a.glass(340, 96, 172, 416, 0, '#3a3d40'); });
  mk(a => { a.hole(30, 130, 452, 220); a.glass(30, 130, 152, 220, 3); a.glass(180, 130, 152, 220, 0); a.glass(330, 130, 152, 220, 1); });
  mk((a, x, y) => { a.x.fillStyle = 'rgba(0,0,0,.35)'; a.x.fillRect(36, 88, 440, 424); a.rect(44, 96, 424, 416, '#7a7d7c', 140, 130); for (let i = 0; i < 26; i++) { x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(44, 96 + i * 16, 424, 2); y.fillStyle = '#777'; y.fillRect(44, 96 + i * 16, 424, 3); } });
  mk((a, x, y) => { x.fillStyle = 'rgba(40,38,34,.4)'; for (const [d, c] of [[10, 0], [0, 1]]) { x.beginPath(); x.moveTo(190 - d, 400 + d); x.lineTo(190 - d, 160); x.arc(256, 160, 66 + d, Math.PI, 0); x.lineTo(322 + d, 400 + d); if (c) { x.fillStyle = '#26303c'; } x.fill(); } for (let i = 0; i < 40; i++) { x.fillStyle = `hsla(${R() * 360},45%,45%,.4)`; x.fillRect(194 + R() * 110, 130 + R() * 250, 14, 22); } a.z.fillStyle = '#fff'; a.z.fillRect(192, 110, 128, 288); y.fillStyle = '#707070'; y.fillRect(190, 110, 132, 290); });
  mk((a, x, y) => { for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) { x.fillStyle = `rgba(${j % 2 ? '255,255,255' : '0,0,0'},${R() * .05})`; x.fillRect(i * 256, j * 128, 256, 128); } x.fillStyle = 'rgba(0,0,0,.32)'; y.fillStyle = '#6a6a6a'; for (let i = 0; i < 2; i++) { x.fillRect(i * 256, 0, 3, 512); y.fillRect(i * 256, 0, 4, 512); } for (let i = 0; i < 4; i++) { x.fillRect(0, i * 128, 512, 3); y.fillRect(0, i * 128, 512, 4); } }, 95, 1.2, false);
  mk(a => { for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) a.glass(i * 128, j * 171, 130, 173, 0, '#54585c'); });
  mk((a, x, y) => { x.fillStyle = '#fff'; x.fillRect(0, 0, 512, 512); for (let j = 0; j < 5; j++) { const Y = j * 102.4; const g = x.createLinearGradient(0, Y, 0, Y + 102); g.addColorStop(0, 'rgba(0,0,0,.05)'); g.addColorStop(.86, 'rgba(0,0,0,.16)'); g.addColorStop(1, 'rgba(0,0,0,.72)'); x.fillStyle = g; x.fillRect(0, Y, 512, 103); for (let i = 0; i < 8; i++) { const X = i * 64, q = x.createLinearGradient(X, 0, X + 64, 0); q.addColorStop(0, 'rgba(0,0,0,.42)'); q.addColorStop(.25, 'rgba(255,255,255,.12)'); q.addColorStop(.7, 'rgba(0,0,0,.05)'); q.addColorStop(1, 'rgba(0,0,0,.42)'); x.fillStyle = q; x.fillRect(X, Y, 64, 103); const v = y.createLinearGradient(X, 0, X + 64, 0); v.addColorStop(0, '#444'); v.addColorStop(.45, '#eee'); v.addColorStop(1, '#444'); y.fillStyle = v; y.fillRect(X, Y, 64, 96); x.fillStyle = `rgba(${R() < .5 ? '0,0,0' : '255,220,190'},${R() * .12})`; x.fillRect(X, Y, 64, 103); } y.fillStyle = '#222'; y.fillRect(0, Y + 96, 512, 7); } blot(x, 512, 5, .1, '40,60,30', .3); }, 165, .7, false);
  mk((a, x, y) => { x.fillStyle = '#5b5c5c'; x.fillRect(0, 0, 512, 512); a.x.fillStyle = 'rgba(0,0,0,.3)'; for (const q of [0, 256]) { a.x.fillRect(q, 0, 4, 512); y.fillStyle = '#ddd'; y.fillRect(q, 0, 12, 512); } blot(x, 512, 20, .2); speck(x, 512, 30000, .2); }, 225);
  mk((a, x, y) => { for (let i = 0; i < 512; i += 42.67) { x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(i, 0, 4, 512); x.fillStyle = 'rgba(255,255,255,.2)'; x.fillRect(i + 5, 0, 4, 512); y.fillStyle = '#eee'; y.fillRect(i, 0, 8, 512); } }, 110, 1, false);
  mk(() => { }, 225);
  mk((a, x, y) => { x.fillStyle = '#c7bdb2'; x.fillRect(0, 0, 512, 512); y.fillStyle = '#555'; y.fillRect(0, 0, 512, 512); for (let j = 0; j < 32; j++) for (let i = -1; i < 10; i++) { const X = i * 51.2 + (j % 2 ? 25.6 : 0), l = rng(((i + 10) % 10) * 77 + j)(); x.fillStyle = `rgb(${150 + l * 34},${84 + l * 26},${64 + l * 20})`; x.fillRect(X + 2, j * 16 + 2, 47, 12); y.fillStyle = '#ddd'; y.fillRect(X + 2, j * 16 + 2, 47, 12); } }, 215, .6);
  const kam = (a, ped) => { const x = a.x, y = a.y; x.fillStyle = 'rgba(0,0,0,.13)'; x.fillRect(0, 0, 512, 5); y.fillStyle = '#d8d8d8'; y.fillRect(0, 488, 512, 24); x.fillStyle = 'rgba(255,255,255,.3)'; x.fillRect(0, 488, 512, 22); x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, 508, 512, 4); a.hole(166, 116, 180, 290); a.rect(142, 104, 24, 318, '#ece8dd', 220, 190); a.rect(346, 104, 24, 318, '#ece8dd', 220, 190); a.rect(130, 84, 252, 26, '#f1ede3', 240, 190); if (ped) { x.fillStyle = '#efeadf'; x.beginPath(); x.moveTo(124, 84); x.lineTo(256, 34); x.lineTo(388, 84); x.fill(); x.fillStyle = 'rgba(0,0,0,.2)'; x.beginPath(); x.moveTo(166, 76); x.lineTo(256, 44); x.lineTo(346, 76); x.fill(); y.fillStyle = '#eee'; y.beginPath(); y.moveTo(124, 84); y.lineTo(256, 34); y.lineTo(388, 84); y.fill(); } a.rect(134, 406, 244, 20, '#d9d4c8', 235, 190); a.rect(166, 116, 180, 290, '#e7e4da', 120, 100); a.glass(172, 122, 84, 94, 1, '#e7e4da'); a.glass(256, 122, 84, 94, 1, '#e7e4da'); a.glass(172, 218, 84, 184, 2, '#e7e4da'); a.glass(256, 218, 84, 184, 1, '#e7e4da'); };
  mk(a => kam(a, true)); mk(a => kam(a, false));
  return { map: rawTex(col, false, an), nor: rawTex(nor, true, an) };
}
