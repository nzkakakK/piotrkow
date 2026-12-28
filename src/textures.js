// Tekstury rysowane w pamięci: małe, pikselowe płytki nawierzchni i segmenty elewacji
import { T, canvas, arrayTex, rng } from './core.js';
const R = rng(11), pick = l => l[R() * l.length | 0];
const flat = (s, c) => { const o = canvas(s), x = o.getContext('2d', { willReadFrequently: true }); x.fillStyle = c; x.fillRect(0, 0, s, s); return [o, x]; };
/* rozsypuje kwadraciki kilku odcieni; g = bok kwadracika, f = udział zamalowanych */
const grain = (x, s, cols, f, g = 1) => { for (let j = 0; j < s; j += g) for (let i = 0; i < s; i += g) if (R() < f) { x.fillStyle = pick(cols); x.fillRect(i, j, g, g); } };

let GS = 64, HI = 1; // płytka 64 px = 4 m
const slabs = (n, cols, joint, bond) => { const [c, x] = flat(GS, joint), w = GS / n; for (let j = 0; j < n; j++) for (let i = -1; i < n; i++) { const X = i * w + (bond && j % 2 ? w / 2 : 0); x.fillStyle = pick(cols); const plyta = X => { const y = j * w, e = w - (HI > 1 ? 2.4 : 1); x.fillRect(X, y, e, e); if (HI === 1) return; const f = x.fillStyle; x.fillStyle = 'rgba(255,248,236,.10)'; x.fillRect(X, y, e, 1.6); x.fillRect(X, y, 1.6, e); x.fillStyle = 'rgba(48,46,44,.13)'; x.fillRect(X, y + e - 1.8, e, 1.8); x.fillRect(X + e - 1.8, y, 1.8, e); x.fillStyle = f; };
    plyta(X); if (X + w > GS) plyta(X - GS); }
  if (HI > 1) { for (let i = 0; i < GS * GS / 26; i++) { x.fillStyle = R() < .5 ? 'rgba(48,46,44,.07)' : 'rgba(255,246,226,.09)'; const q = 1 + R() * 3; x.fillRect(R() * GS, R() * GS, q, q); } for (let i = 0; i < 7; i++) { x.strokeStyle = 'rgba(48,46,44,.30)'; x.lineWidth = .9; x.beginPath(); let a = R() * GS, b = R() * GS, d = R() * 6.28; x.moveTo(a, b); for (let k = 0; k < 5; k++) { d += (R() - .5) * 1.3; a += Math.cos(d) * 6; b += Math.sin(d) * 6; x.lineTo(a, b); } x.stroke(); } }
  return c; };
const soil = (base, cols, f, big, bigCol, zdz) => { const [c, x] = flat(GS, base); if (big) grain(x, GS, bigCol || cols, big, 4 * HI); if (HI > 1) { grain(x, GS, cols, f * .55, 8); grain(x, GS, cols, f * .8, 4); grain(x, GS, cols, f, 2); grain(x, GS, cols, f * .8, 1); if (zdz) for (let i = 0; i < 5200; i++) { const X = R() * GS, Y = R() * GS, l = 4 + R() * 8, a = -1.57 + (R() - .5) * 1.5; x.strokeStyle = pick(zdz); x.globalAlpha = .5; x.lineWidth = 1 + R(); x.beginPath(); x.moveTo(X, Y); x.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l); x.stroke(); } x.globalAlpha = 1; return c; }
  grain(x, GS, cols, f, 2); grain(x, GS, cols, f * .7, 1); return c; };
export function groundTextures(an, hi) {
  HI = hi ? 4 : 1; GS = 64 * HI;
  const asphalt = soil('#6e6e6d', ['#676766', '#757473', '#6b6b6a', '#7a7977'], .3), side = soil('#8d8c89', ['#8a8484', '#9a9492', '#96908d'], .3);
  const kerb = soil('#b9b2a8', ['#aea79e', '#c4bdb2'], .22);
  const water = soil('#3d6f84', ['#427890', '#386678'], .12, .1);
  const t = arrayTex([asphalt, side,
    slabs(8, ['#a19b98', '#a8a29d', '#9a9492', '#aea7a1'], '#827c7b'), kerb,
    slabs(8, ['#b9a996', '#c1b19d', '#b1a18f', '#c7b8a4'], '#94867a', true), slabs(16, ['#94604f', '#9f6b59', '#875647'], '#80463d', true), slabs(4, ['#b3aca4', '#bab3aa', '#aca59d'], '#8f8881'),
    soil('#9c9183', ['#887e72', '#b0a596', '#92877a', '#beb3a4'], .5), water, soil('#c9b58c', ['#d3b782', '#e5cc9b'], .25, .1), soil('#a3654c', ['#b25f41', '#c56f4e'], .22, .1),
    soil('#94754f', ['#8a6c48', '#9f7f58', '#7f8246'], .28, .12), soil('#6a6b3a', ['#5f6234', '#7b6a3c', '#737742', '#86683a'], .3, .16), soil('#6c7a42', ['#64733a', '#768349', '#5f6e39', '#828b52'], .26, .14, ['#68773f', '#717f46'], ['#5c6d36', '#7a874b', '#888f56', '#546433'])], false, an); if (hi) { t.magFilter = T.LinearFilter; t.needsUpdate = true; } return t;
}

/* ---------- elewacje: jedna płytka = segment × piętro; alfa: 255 tynk (barwiony), 128 detal, 0 szyba (świeci nocą) ---------- */
export function facadeTextures(S, an) {
  const out = [], k = S / 512;
  const mk = fn => {
    const [c, x] = flat(S, '#fff'), [m, mx] = flat(S, '#fff'); x.scale(k, k); mx.scale(k, k);
    const a = { x,
      rect(X, Y, W, H, c, al = 128) { x.fillStyle = c; x.fillRect(X, Y, W, H); mx.fillStyle = `rgb(${al},0,0)`; mx.fillRect(X, Y, W, H); },
      glass(X, Y, W, H, cur = 0, fr = '#f3ead9') { // rama, szyba w dwóch płaskich tonach, zasłona
        this.rect(X, Y, W, H, fr); X += 14; Y += 14; W -= 28; H -= 28; this.rect(X, Y, W, H, '#35525f', 0); x.fillStyle = '#4f7683'; x.beginPath(); x.moveTo(X, Y + H * .62); x.lineTo(X, Y); x.lineTo(X + W, Y); x.lineTo(X + W, Y + H * .12); x.fill(); if (S > 64) { const g = x.createLinearGradient(X, Y, X + W * .4, Y + H); g.addColorStop(0, 'rgba(190,222,224,.55)'); g.addColorStop(.45, 'rgba(120,165,176,.12)'); g.addColorStop(1, 'rgba(10,24,34,.38)'); x.fillStyle = g; x.fillRect(X, Y, W, H); }
        if (cur === 1) { x.fillStyle = '#d8d2c0'; x.fillRect(X, Y, W, H * .8); x.fillStyle = '#c3bba8'; for (let q = 0; q < W; q += 32) x.fillRect(X + q, Y, 12, H * .8); if (S > 64) { x.fillStyle = 'rgba(255,255,255,.3)'; for (let q = 16; q < W; q += 32) x.fillRect(X + q, Y, 5, H * .8); } } if (cur === 2) { x.fillStyle = '#c98f58'; x.fillRect(X, Y, W * .28, H); x.fillRect(X + W * .74, Y, W * .26, H); } if (cur === 3) { x.fillStyle = '#d9cfb4'; x.fillRect(X, Y, W, H * .46); if (S > 64) { x.fillStyle = 'rgba(90,70,60,.22)'; for (let q = 0; q < H * .46; q += 13) x.fillRect(X, Y + q, W, 3); } }
        if (S > 64) { /* cień ramy na szybie, refleks na krawędzi */ x.fillStyle = 'rgba(20,16,34,.36)'; x.fillRect(X, Y, W, 9); x.fillRect(X, Y, 7, H); x.fillStyle = 'rgba(255,250,235,.55)'; x.fillRect(X - 14, Y + H + 11, W + 28, 3); x.fillRect(X - 14, Y - 14, 3, H + 28);  /* uszczelka, fazka ramy, klamka */ x.strokeStyle = 'rgba(25,24,26,.75)'; x.lineWidth = 2.5; x.strokeRect(X - 1, Y - 1, W + 2, H + 2); x.strokeStyle = 'rgba(60,56,54,.35)'; x.lineWidth = 2; x.strokeRect(X - 13, Y - 13, W + 26, H + 26); x.strokeRect(X - 6, Y - 6, W + 12, H + 12); x.fillStyle = '#9a9a9a'; x.fillRect(X - 10, Y + H * .5, 5, 22); }
      },
      hole(X, Y, W, H, sill = true) { x.fillStyle = 'rgba(48,46,44,.45)'; x.fillRect(X - 10, Y - 12, W + 20, H + 14); if (sill) { this.rect(X - 18, Y + H, W + 36, 20, '#e4dac6'); x.fillStyle = 'rgba(48,46,44,.25)'; x.fillRect(X - 14, Y + H + 20, W + 28, 14); } },
    }; if (S > 64) for (let i = 0; i < 1500; i++) { x.fillStyle = R() < .5 ? 'rgba(80,58,78,.055)' : 'rgba(255,255,255,.4)'; const q = 2 + R() * 9; x.fillRect(R() * 512, R() * 512, q * (1 + R()), q * .6); } fn(a, x); const d = x.getImageData(0, 0, S, S), q = mx.getImageData(0, 0, S, S).data; for (let i = 0; i < q.length; i += 4) d.data[i + 3] = q[i]; out.push(d.data);
  };
  const seam = x => { x.fillStyle = 'rgba(48,46,44,.16)'; x.fillRect(0, 0, 512, 8); }, dk = '#4b4652';
  mk((a, x) => { seam(x); a.hole(110, 120, 292, 232); a.glass(110, 120, 150, 232, 1); a.glass(252, 120, 150, 232, 2); });
  mk((a, x) => { seam(x); a.hole(110, 120, 292, 232); a.glass(110, 120, 150, 232, 0); a.glass(252, 120, 150, 232, 3); });
  mk((a, x) => { seam(x); a.hole(166, 130, 180, 222); a.glass(166, 130, 180, 222, 1); });
  mk((a, x) => { x.fillStyle = 'rgba(80,60,80,.4)'; x.fillRect(0, 330, 512, 182); a.glass(130, 376, 120, 76); a.hole(110, 60, 292, 215); a.glass(110, 60, 150, 215, 3); a.glass(252, 60, 150, 215, 1); });
  mk(a => { a.hole(112, 128, 288, 236); a.glass(112, 128, 148, 236, 1); a.glass(252, 128, 148, 236); });
  mk(a => { a.hole(122, 128, 268, 236); a.glass(122, 128, 138, 236, 2, '#8a5a3c'); a.glass(252, 128, 138, 236, 1, '#8a5a3c'); });
  mk(a => { a.x.fillStyle = 'rgba(48,46,44,.4)'; a.x.fillRect(154, 92, 204, 420); a.rect(166, 104, 180, 408, '#7a4d35'); a.rect(188, 306, 136, 180, '#8f5d41'); a.rect(188, 126, 60, 150, '#8f5d41'); a.glass(256, 118, 82, 166, 0, '#7a4d35'); });
  mk(a => { a.hole(180, 150, 152, 170); a.glass(180, 150, 152, 170, 1); });
  mk(a => { a.hole(112, 60, 288, 330, false); a.glass(112, 60, 148, 330, 0, dk); a.glass(252, 60, 148, 330, 1, dk); });
  mk(a => { a.hole(84, 60, 210, 330, false); a.glass(84, 60, 210, 330, 2, dk); a.rect(294, 60, 112, 330, '#a2704a'); });
  mk((a, x) => { x.fillStyle = 'rgba(48,46,44,.13)'; for (let i = 0; i < 512; i += 64) x.fillRect(i, 0, 24, 512); });
  mk(a => { a.rect(0, 0, 512, 96, '#6d6874'); for (const X of [0, 170, 340]) a.glass(X, 96, 172, 416, 0, dk); });
  mk(a => { a.hole(22, 130, 468, 220); a.glass(22, 130, 160, 220, 3); a.glass(176, 130, 160, 220); a.glass(330, 130, 160, 220, 1); });
  mk((a, x) => { x.fillStyle = 'rgba(48,46,44,.4)'; x.fillRect(32, 84, 448, 428); a.rect(44, 96, 424, 416, '#8b9089'); x.fillStyle = '#767b76'; for (let i = 0; i < 7; i++) x.fillRect(44, 150 + i * 56, 424, 10); });
  mk((a, x) => { x.fillStyle = 'rgba(48,46,44,.4)'; x.fillRect(178, 110, 156, 300); a.rect(192, 120, 128, 280, '#35525f', 0); for (let i = 0; i < 26; i++) { x.fillStyle = pick(['#d9853b', '#b94a3e', '#5a86a0', '#e6c05a', '#6d9a58']); x.fillRect(196 + (i % 3) * 42, 126 + Math.floor(i / 3) * 31, 34, 24); } });
  mk((a, x) => { x.fillStyle = 'rgba(48,46,44,.2)'; for (let i = 0; i < 2; i++) x.fillRect(i * 256, 0, 8, 512); for (let i = 0; i < 4; i++) x.fillRect(0, i * 128, 512, 8); x.fillStyle = 'rgba(48,46,44,.07)'; x.fillRect(256, 128, 256, 128); x.fillRect(0, 384, 256, 128); });
  mk(a => { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) a.glass(i * 256, j * 256, 256, 256, 0, '#77727e'); });
  mk((a, x) => { for (let j = 0; j < 4; j++) for (let i = -1; i < 4; i++) { const X = i * 128 + (j % 2) * 64; x.fillStyle = `rgba(48,36,32,${.02 + R() * .16})`; x.fillRect(X, j * 128, 128, 128); x.fillStyle = 'rgba(48,36,32,.38)'; x.fillRect(X, j * 128 + 104, 128, 24); x.fillRect(X, j * 128, 12, 128); } });
  mk((a, x) => { x.fillStyle = '#77727a'; x.fillRect(0, 0, 512, 512); grain(x, 512, ['#716c74', '#7f7a81', '#85807f'], .3, 32); x.fillStyle = '#66616a'; x.fillRect(0, 0, 12, 512); x.fillRect(256, 0, 12, 512); });
  mk((a, x) => { for (let i = 0; i < 8; i++) { x.fillStyle = 'rgba(48,46,44,.28)'; x.fillRect(i * 64, 0, 14, 512); } });
  mk((a, x) => { grain(x, 512, ['#f6f1ea', '#fffdf6'], .3, 32); });
  mk((a, x) => { x.fillStyle = '#c9b8a4'; x.fillRect(0, 0, 512, 512); for (let j = 0; j < 8; j++) for (let i = -1; i < 5; i++) { x.fillStyle = pick(['#b5674c', '#a95c43', '#bd7156']); x.fillRect(i * 128 + (j % 2 ? 64 : 0), j * 64, 118, 54); } });
  const kam = (a, ped) => { const x = a.x; x.fillStyle = 'rgba(48,46,44,.16)'; x.fillRect(0, 0, 512, 10); x.fillStyle = '#fff'; x.fillRect(0, 486, 512, 18); a.hole(160, 116, 192, 290); a.rect(130, 96, 252, 322, '#f4ead4'); if (ped) { x.fillStyle = '#f4ead4'; x.beginPath(); x.moveTo(112, 84); x.lineTo(256, 24); x.lineTo(400, 84); x.fill(); } a.rect(118, 80, 276, 24, '#fff6e2'); a.rect(130, 406, 252, 22, '#dccfb6'); a.glass(160, 116, 100, 292, 2); a.glass(252, 116, 100, 292, 1); };
  mk(a => kam(a, true)); mk(a => kam(a, false));
  mk((a, x) => { seam(x); a.hole(150, 0, 212, 170, false); a.glass(150, 0, 212, 170, 0); a.hole(150, 330, 212, 182, false); a.glass(150, 330, 212, 182, 0); }); // 24: klatka schodowa, okna w pół piętra
  mk(a => { a.hole(150, 96, 212, 416, false); a.glass(150, 96, 106, 416, 1); a.glass(250, 96, 112, 416, 0); a.rect(96, 400, 320, 14, '#6b6670'); for (let i = 0; i < 9; i++) a.rect(100 + i * 38, 400, 8, 100, '#6b6670'); }); // 25: drzwi balkonowe z balustradą
  mk(a => { a.hole(96, 150, 320, 190); a.glass(96, 150, 110, 190, 1); a.glass(200, 150, 112, 190, 0); a.glass(306, 150, 110, 190, 1); }); // 26: szerokie okno trójdzielne
  mk((a, x) => { a.hole(166, 140, 180, 210); a.glass(166, 140, 180, 210, 3); for (const X of [92, 352]) { a.rect(X, 136, 68, 218, '#7b5236'); x.fillStyle = '#5f3d28'; for (let i = 0; i < 9; i++) x.fillRect(X + 8, 146 + i * 23, 52, 8); } }); // 27: okiennice
  const t = arrayTex([canvas(S)], false, an), d = new Uint8Array(S * S * 4 * out.length); out.forEach((o, i) => d.set(o, i * S * S * 4)); t.image = { data: d, width: S, height: S, depth: out.length }; if (S > 64) t.magFilter = T.LinearFilter; t.needsUpdate = true; return t;
}
