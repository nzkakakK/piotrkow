// Dźwięk śmigłowca: uderzenia łopat wirnika, buczenie śmigła ogonowego i silnik. Bufor na jeden okrągły odcinek czasu, więc pętla nie ma szwu
import { clamp } from './core.js';
const N = 48000, OB = 13.5; // częstotliwość, z jaką łopaty mijają kabinę przy pełnych obrotach
export function falaWirnika(ostry) { // próbki 2 s przy 48 kHz; ostry: samo klaskanie łopat w zakręcie i przy schodzeniu
  const L = N * 2, d = new Float32Array(L), n = OB * 2; let s = 7919; const los = () => { s = s * 16807 % 2147483647; return s / 1073741823.5 - 1; };
  for (let k = 0; k < n; k++) { const t0 = Math.round(k / n * L), A = k % 2 ? .93 : 1, D = Math.round(N * .068); let b = 0, c = 0; for (let i = 0; i < D; i++) { const t = i / N, o = Math.min(1, t / .004), z = los(); if (ostry) { b += (z - b) * .32; c += (b - c) * .05; d[(t0 + i) % L] += A * o * Math.exp(-t * 95) * (Math.sin(6.2832 * (190 - 700 * t) * t) * .75 + (b - c) * .9); } else { b += (z - b) * .10; d[(t0 + i) % L] += A * o * Math.exp(-t * 34) * (Math.sin(6.2832 * (46 - 120 * t) * t) * .85 + b * .75); } } }
  if (!ostry) for (let i = 0; i < L; i++) { const t = i / N; /* ogon 86 Hz z harmonicznymi, silnik sześciocylindrowy 135 Hz; całkowita liczba okresów w pętli */ d[i] += .070 * Math.sin(6.2832 * 86 * t) + .045 * Math.sin(6.2832 * 172 * t + 1) + .022 * Math.sin(6.2832 * 344 * t + 2) + .055 * Math.sin(6.2832 * 135 * t) + .040 * Math.sin(6.2832 * 270 * t + .6) + .018 * Math.sin(6.2832 * 405 * t + 1.9) + .012 * Math.sin(6.2832 * 67.5 * t); }
  let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); for (let i = 0; i < L; i++) d[i] *= .8 / m; return d;
}
export function createWirnik(c, wyj) {
  let W = null; const set = (p, v, t = .08) => p.setTargetAtTime(v, c.currentTime, t);
  const start = () => { const mk = o => { const f = falaWirnika(o), b = c.createBuffer(1, f.length, N); b.copyToChannel(f, 0); const s = c.createBufferSource(), g = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = o ? 2400 : 1500; s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(lp).connect(g).connect(wyj); s.start(); return { s, g, lp }; }; W = { a: mk(0), b: mk(1) }; };
  /* obr 0..1, obc obciążenie 0..1, klask 0..1, kab: wewnątrz */
  return { update(obr, obc, klask, kab) { if (obr > .02 && !W) start(); if (!W) return; const r = clamp(obr, .05, 1.1); set(W.a.s.playbackRate, r); set(W.b.s.playbackRate, r); set(W.a.g.gain, obr > .02 ? (.10 + .42 * r * r * (.6 + .4 * obc)) * (kab ? .8 : 1) : 0, .12); set(W.b.g.gain, obr > .5 ? (.05 + .30 * klask) * (kab ? .35 : 1) : 0, .15); set(W.a.lp.frequency, kab ? 620 : 1700); } };
}
