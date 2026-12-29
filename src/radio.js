// Radio w aucie: cztery zmyślone stacje z utworami CC0, które grają dalej, gdy słuchasz innej, oraz własny adres strumienia podany przez gracza
import { clamp } from './core.js';
import SPIS from './radio.json';
export const STACJE = [...SPIS.map(s => ({ n: s.n, f: s.f, o: s.o, u: s.u, d: s.u.reduce((a, q) => a + q.d, 0) }))];
const KAT = 'assets/radio/';
export function createRadio(cfg, zmiana) {
  cfg.radio ??= 0; cfg.radioV ??= .6; let c = null, e = null, g, f, obcy = null, gra = -2, ut = null, blad = 0, sz = null, szum = 0, moze = false, prob = 0;
  const wlasna = () => !!cfg.radioU, ile = () => STACJE.length + (wlasna() ? 1 : 0), teraz = s => { let t = (Date.now() / 1000 + s.d * .37) % s.d; for (const u of s.u) { if (t < u.d) return [u, t]; t -= u.d; } return [s.u[0], 0]; };
  function stop() { e?.pause(); if (obcy) { obcy.pause(); obcy.removeAttribute('src'); obcy.load(); obcy = null; } gra = -2; ut = null; }
  function start() { const i = cfg.radio; stop(); gra = i; blad = 0; prob = 2; if (i < STACJE.length) { const [u, t] = teraz(STACJE[i]); ut = u; e.src = KAT + u.p; e.currentTime = t; e.play().catch(x => { if (x.name !== 'AbortError') blad = 1; }); } else { obcy = new Audio(cfg.radioU); obcy.preload = 'none'; obcy.volume = 0; const o = obcy; o.onerror = () => { if (o === obcy) { blad = 2; zmiana('Ta stacja nie odpowiada'); } }; o.play().catch(x => { if (o === obcy && x.name !== 'AbortError' && !blad) { blad = 2; zmiana('Ta stacja nie odpowiada'); } }); } }
  const opis = () => cfg.radio < 0 ? 'Radio wyłączone' : cfg.radio >= STACJE.length ? 'Własna stacja' : `${STACJE[cfg.radio].n} ${STACJE[cfg.radio].f}`;
  const api = { STACJE, opis, get gra() { return gra; }, get el() { return e; }, get utwor() { return ut; }, get blad() { return blad; }, wlasna,
    init(ctx, m) { if (c || !ctx) return; c = ctx; e = new Audio(); e.preload = 'auto'; g = c.createGain(); g.gain.value = 0; f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 15000; sz = c.createGain(); sz.gain.value = 0; c.createMediaElementSource(e).connect(f).connect(g).connect(m); const b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = c.createBufferSource(), q = c.createBiquadFilter(); s.buffer = b; s.loop = true; q.type = 'bandpass'; q.frequency.value = 1900; q.Q.value = .5; s.connect(q).connect(sz).connect(m); s.start(); e.onended = () => { if (gra >= 0 && gra < STACJE.length) start(); }; e.onerror = () => { blad = 1; }; },
    /* krok: następna, poprzednia; za ostatnią stacją jest „wyłączone” */
    zmien(k) { const n = ile() + 1; cfg.radio = (cfg.radio + 1 + k + n) % n - 1; if (gra !== cfg.radio) szum = .35; zmiana(opis()); }, ustaw(i) { cfg.radio = i; szum = i < 0 ? 0 : .35; zmiana(opis()); }, wlacz() { api.ustaw(cfg.radio < 0 ? cfg.radioO ?? 0 : (cfg.radioO = cfg.radio, -1)); },
    adres(u) { u = (u || '').trim(); if (u && !/^https:\/\/[^\s]+$/i.test(u)) return false; cfg.radioU = u; if (!u && cfg.radio >= STACJE.length) cfg.radio = 0; if (gra >= STACJE.length) stop(); zmiana(''); return true; },
    /* o: { auto: siedzi w aucie, kab: kamera w kabinie, cisza: pauza lub wyciszenie, mowa } */
    update(o, dt) { if (!c) return; const on = o.auto && !o.cisza && cfg.radio >= 0; if (on && gra !== cfg.radio) start(); szum = Math.max(0, szum - dt); const v = on ? cfg.radioV * (o.kab ? 1 : .62) : 0, t = c.currentTime; g.gain.setTargetAtTime(szum > .1 ? v * .2 : v * .95, t, .12); f.frequency.setTargetAtTime(o.kab ? 15000 : 7500, t, .2); sz.gain.setTargetAtTime(on && szum > 0 ? cfg.radioV * .05 : 0, t, .03); if (obcy) obcy.volume = clamp(v * .7, 0, 1); if (!on && gra > -2 && (moze = (moze || 0) + dt) > .6) { stop(); moze = 0; } if (on) moze = 0;
      /* po uśpieniu karty lub błędzie wczytania jedna spokojna próba co kilka sekund */
      if (on && gra >= 0 && gra < STACJE.length && (prob -= dt) < 0) { prob = 6; if (e.paused || blad) start(); } } };
  return api;
}
