// Silniki z nagrań: pętle dla kolejnych obrotów mieszane na bieżąco, turbo, strzały z wydechu, elektryk, przejeżdżające auta i opony
import { clamp, damp, lerp, sstep } from './core.js';
import { WER, losWersja } from './physics.js';
/* rodzina nagrań dla typu auta */
const ROD = { elektryk: 'prad', miejskiE: 'prad', hatchE: 'prad', suvE: 'prad', kombiE: 'prad', kurierE: 'prad', taxiE: 'prad', strazm: 'diesel', pomoc: 'diesel', poczta: 'diesel', laguna: 'diesel', kompakt: 'diesel', sedan: 'diesel', limuzyna: 'diesel', suv: 'diesel', dostawczy: 'diesel', kombi: 'diesel', kombi2: 'diesel', kombi3: 'diesel', van: 'diesel', pikap: 'diesel', karetka: 'diesel', kurier: 'diesel', burtowy: 'diesel', minibus: 'diesel', autobus: 'ciezki', ciezarowka: 'ciezki', smieciarka: 'ciezki', traktor: 'traktor', maluch: 'maluch', klasyk: 'klasyk', hatch3: 'klasyk', mini: 'klasyk', coupe: 'turbo' };
export const rodzina = (t, snd) => snd || ROD[t] || 'benzyna';
/* silniki o innej liczbie cylindrów z tych samych nagrań: V6 pali półtora raza częściej niż rzędowa czwórka, trzycylindrowy rzadziej. [nagranie, mnożnik obrotów, barwa filtra, dół] */
const WAR = { v6: ['benzyna', 1.5, .72, 5], v6d: ['diesel', 1.5, .8, 5], r3: ['benzyna', .75, .9, 2], v8: ['benzyna', 2, .62, 6], v12: ['benzyna', 3, .5, 9], r6: ['turbo', 1.5, .78, 5] };
const POZ = { v8: 1.2, v12: .85, r6: 1.1, v6: .95, v6d: 1, r3: .85, diesel: 1, benzyna: .85, klasyk: 1.05, turbo: 1.15, ciezki: 1.3, traktor: 1.3, maluch: 1.1, prad: .5 };
const PASY = [14, 30, 50, 72, 100, 140, 220]; // km/h, przy których auto w ruchu zmienia bieg
export function createSilniki(c, wyj) {
  let spis = null; const banki = {}, S = {}, set = (p, v, t = .05) => p.setTargetAtTime(v, c.currentTime, t);
  const wczytaj = async n => { spis ||= fetch('assets/dzwieki/spis.json').then(r => r.json()); const [q, b] = await Promise.all([spis, fetch(`assets/dzwieki/${n}.wav`).then(r => r.arrayBuffer()).then(b => c.decodeAudioData(b))]); return { buf: b, l: q[n] }; };
  const bank = n => { const b = banki[n]; if (b) return b.d; const q = banki[n] = { d: null }; q.p = wczytaj(n).then(d => { q.d = d; }).catch(() => { setTimeout(() => { delete banki[n]; }, 15000); }); return null; };
  const wez = g => c.createGain ? Object.assign(c.createGain(), {}) : g, filtr = (t, f, q = .7) => { const b = c.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; return b; }, zysk = v => { const g = wez(); g.gain.value = v; return g; };
  const petla = (buf, t0, d) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; s.loopStart = t0; s.loopEnd = t0 + d; return s; };
  const szum = (() => { const n = c.sampleRate * 2, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return b; })();

  /* silnik spalinowy: wszystkie pętle grają w tej samej fazie zapłonów, słychać najwyżej dwie sąsiednie */
  function Spalinowy(n, out) {
    const [plik, mn, bf, dg_] = WAR[n] || [n, 1, 1, 0], B = bank(plik); if (!B) return null; const lp = filtr('lowpass', 900), dol = filtr('peaking', 130, .8), g = zysk(0), t = c.currentTime + .02; dol.gain.value = 0; lp.connect(dol).connect(g).connect(out);
    const P = B.l.map(([r, t0, d]) => { const s = petla(B.buf, t0, d), k = zysk(0); s.connect(k).connect(lp); s.start(t, t0); return { r, s, k }; }); let koniec = false;
    return { n, set(rpm, ob, glos, kab) { const r = clamp(rpm * mn, P[0].r * .55, P.at(-1).r * 1.45); let i = 0; while (i < P.length - 2 && r > P[i + 1].r) i++; const f = P.length < 2 ? 0 : clamp(Math.log(r / P[i].r) / Math.log(P[i + 1].r / P[i].r), 0, 1), f2 = sstep(.12, .88, f);
      P.forEach((p, j) => { set(p.s.playbackRate, r / p.r, .035); set(p.k.gain, j === i ? Math.cos(f2 * Math.PI / 2) ** .8 : j === i + 1 ? Math.sin(f2 * Math.PI / 2) ** .8 : 0, .04); });
      const w = r / P.at(-1).r; set(lp.frequency, ((kab ? 420 : 1100) + w * (kab ? 900 : 2600) + ob * (kab ? 1100 : 5200)) * bf, .07); set(dol.gain, (kab ? 5 : 1) + ob * 3 + dg_, .1); set(g.gain, glos * (POZ[n] || 1) * (.42 + .22 * w + ob * .5), .06); },
      stop() { if (koniec) return; koniec = true; set(g.gain, 0, .08); for (const p of P) p.s.stop(c.currentTime + .6); setTimeout(() => g.disconnect(), 900); } };
  }
  /* elektryk: prawie cichy. Podstawą jest miękki szum przekładni i falownika przefiltrowany wokół obrotów wirnika, sam ton jest ledwo słyszalny
     i lekko drży; pod obciążeniem i przy odzyskiwaniu rośnie. Poniżej 30 km/h słychać spokojny szum ostrzegawczy na zewnątrz auta */
  function Elektryk(out) {
    const g = zysk(0), cisza = filtr('lowpass', 2600), t = c.currentTime + .02; cisza.connect(g).connect(out);
    const pas = (q, za) => { const s = petla(szum, 0, 2), f = filtr('bandpass', 300, q), k = zysk(0); s.connect(f).connect(k).connect(cisza); s.start(t, za); return { s, f, k }; }, Z = [[2, 3, 0], [6, 9, .4], [9, 14, .9]].map(([k, q, za]) => ({ r: k, ...pas(q, za) })), A = [5, 7].map((q, i) => pas(q, .3 + i * .5));
    const ton = [6, 9].map(k => { const o = c.createOscillator(), q = zysk(0); o.type = 'sine'; o.connect(q).connect(cisza); o.start(); return { r: k, o, q }; }), dr = c.createOscillator(), dg = zysk(7); dr.frequency.value = 5.3; dr.connect(dg); for (const x of ton) dg.connect(x.o.detune); dr.start(); let sila = 0;
    return { n: 'prad', set(rpm, ob, glos, kab, v = 0, odz = 0) { const h = Math.max(rpm, 1) / 60, cel = .12 + ob * .75 + odz * .45; sila += (cel - sila) * .08; const m = sila * sstep(150, 1500, rpm);
        for (const z of Z) { const f = clamp(h * z.r, 60, 2400); set(z.f.frequency, f, .05); set(z.k.gain, m * (z.r === 2 ? 1.5 : 1) * sstep(50, 160, f) * (1 - .6 * sstep(900, 2200, f)), .08); }
        for (const x of ton) { const f = clamp(h * x.r, 40, 2100); set(x.o.frequency, f, .05); set(x.q.gain, .045 * m * sstep(90, 300, f) * (1 - .85 * sstep(700, 1900, f)), .1); }
        const a = sstep(9.5, 5.5, v) * sstep(.1, 1, v) * (kab ? .2 : 1); A.forEach((x, i) => { set(x.f.frequency, [210, 430][i] * (1 + v * .05), .1); set(x.k.gain, a * (i ? .5 : .8), .2); });
        set(cisza.frequency, kab ? 1100 : 2600, .1); set(g.gain, glos * .62, .06); },
      stop() { set(g.gain, 0, .08); const k = c.currentTime + .6; for (const x of [...Z, ...A]) x.s.stop(k); for (const x of ton) x.o.stop(k); dr.stop(k); setTimeout(() => g.disconnect(), 900); } };
  }
  const nowy = (n, out) => n === 'prad' ? Elektryk(out) : Spalinowy(n, out);

  /* efekty jednorazowe i ciągłe z jednego pliku */
  let ef = null; const ciag = {}; const czekaj = wczytaj('efekty').then(d => { ef = d; for (const n of ['droga', 'szuter', 'pisk', 'klakson', 'klakson2']) { const [t0, dl] = d.l[n], s = petla(d.buf, t0, dl), lp = filtr('lowpass', 9000), g = zysk(0); s.connect(lp).connect(g).connect(wyj); s.start(0, t0); ciag[n] = { s, lp, g }; } }).catch(() => { });
  const raz = (n, v = 1, rate = 1, out = wyj, za = 0) => { if (!ef) return false; const [t0, d] = ef.l[n], s = c.createBufferSource(), g = zysk(v); s.buffer = ef.buf; s.playbackRate.value = rate; s.connect(g).connect(out); s.start(c.currentTime + za, t0, d); return true; };
  const syk = (f, v, d, typ = 'highpass', za = 0) => { const s = c.createBufferSource(), b = filtr(typ, f), g = zysk(0), t = c.currentTime + za; s.buffer = szum; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(b).connect(g).connect(wyj); s.start(t, Math.random()); s.stop(t + d); };
  /* bruk: dudnienie w rytmie kostek; mokra jezdnia: syk wody spod kół; wsteczny: wycie prostych zębów */
  const podl = (() => { const s = petla(szum, 0, 2), f = filtr('bandpass', 130, .8), g = zysk(0), r = zysk(0), l = c.createOscillator(), w = petla(szum, 0, 2), wf = filtr('bandpass', 2600, .45), wg = zysk(0), o = c.createOscillator(), of = filtr('lowpass', 1400), og = zysk(0); l.type = 'triangle'; l.frequency.value = 20; l.connect(r).connect(g.gain); s.connect(f).connect(g).connect(wyj); w.connect(wf).connect(wg).connect(wyj); o.type = 'sawtooth'; o.connect(of).connect(og).connect(wyj); for (const q of [s, w, l, o]) q.start(); return { f, g, r, l, wf, wg, o, og }; })();
  const turbo = (() => { const o = c.createOscillator(), g = zysk(0); o.connect(g).connect(wyj); o.start(); return { o, g, p: 0 }; })();

  /* auta w ruchu: cztery najbliższe, każde z własnym silnikiem, kołami i efektem Dopplera */
  const M = Array.from({ length: 4 }, () => { const g = zysk(0), pan = c.createStereoPanner(), lp = filtr('lowpass', 8000), s = petla(szum, 0, 2), kf = filtr('bandpass', 650, .6), kg = zysk(0); s.connect(kf).connect(kg).connect(lp); lp.connect(g).connect(pan).connect(wyj); s.start(0, Math.random()); return { g, pan, lp, kf, kg, c: null, e: null, d: 0, r: 900, a: 0, v: 0 }; }); let wyb = 0;
  function ruch(o, dt) {
    const cx = o.cam.x, cz = o.cam.z; if ((wyb -= dt) < 0) { wyb = .3; const L = o.cars.filter(k => !k.sunk).map(k => [Math.hypot(k.x - cx, k.z - cz), k]).filter(q => q[0] < 70).sort((a, b) => a[0] - b[0]).slice(0, 4).map(q => q[1]); for (const m of M) if (m.c && !L.includes(m.c)) { m.c = null; m.e?.stop(); m.e = null; set(m.g.gain, 0, .1); } for (const k of L) if (!M.some(m => m.c === k)) { const m = M.find(m => !m.c); if (m) { m.c = k; m.d = Math.hypot(k.x - cx, k.z - cz); m.v = k.v; m.a = 0; m.t = 0; } } }
    for (const m of M) { const k = m.c; if (!k) continue; k.wi ??= losWersja(k.t, Math.random()); const n = rodzina(k.t === 'ombi' ? 'kombi' : k.t, WER[k.t]?.[k.wi - 1]?.[4]); m.e ||= nowy(n, m.lp); const dx = k.x - cx, dz = k.z - cz, d = Math.hypot(dx, dz), vr = clamp((d - m.d) / Math.max(dt, .005), -45, 45); m.vr = damp(m.vr || 0, vr, 8, dt); m.d = d; const v = Math.abs(k.v), a = (v - m.v) / Math.max(dt, .005); m.v = v; m.a = damp(m.a, a, 5, dt);
      const kmh = v * 3.6, big = n === 'ciezki' || n === 'traktor', red = big ? 1750 : n === 'diesel' || n === 'v6d' ? 2700 : 3600, idle = big ? 620 : 850; let i = 0; while (i < PASY.length - 1 && kmh > PASY[i]) i++; const lo = i ? PASY[i - 1] : 0, w = (kmh - lo) / (PASY[i] - lo), cel = n === 'prad' ? kmh * 72 : kmh < 3 ? idle : lerp(i ? red * .55 : idle, red, w); m.r = damp(m.r, cel, 7, dt); const dop = 340 / (340 + m.vr);
      m.e?.set(m.r * dop * (.965 + ((k.nr ||= Math.random()) * 7.3 % 1) * .07), k.off ? 0 : clamp(.18 + m.a * .35, .05, 1), k.zal ? 0 : 1, false, v); const p = (dx * Math.cos(o.yaw) - dz * Math.sin(o.yaw)) / Math.max(d, 3); set(m.pan.pan, clamp(p, -1, 1) * .8, .06); set(m.g.gain, (o.kab ? .42 : .95) / (1 + (d / 7) ** 1.7) * sstep(70, 50, d), .06); set(m.lp.frequency, (o.kab ? 900 : 9000) / (1 + d / 45), .1); set(m.kf.frequency, (650 + v * 28 + o.wet * 1500) * dop, .08); set(m.kg.gain, clamp(v / 16, 0, 1.3) * (big ? .5 : .3) * (1 + o.wet * .9), .08); }
  }

  let me = null, klucz = '', gra = false, kreci = false, pt = 0, pobud = 0, cof = 0, stal = 0, wstecz = null;
  return { raz, ciag, gotowe: czekaj, bank, stan: () => ({ me: me?.n || null, ef: !!ef, ruch: M.filter(m => m.e).map(m => m.e.n) }),
    update(o, dt) {
      const sp = o.sp, n = sp ? rodzina(o.typ, sp.snd) : '', k = n && o.typ + n; if (k !== klucz) { klucz = k; me?.stop(); me = null; gra = false; pobud = 0; }
      if (sp && !me) me = nowy(n, wyj);
      const on = !!sp && o.engine; gra = on; if (sp && o.roz > 0 && !kreci) { kreci = true; if (n !== 'prad') raz(n === 'diesel' || n === 'v6d' || n === 'ciezki' || n === 'traktor' ? 'rozruch' : 'rozruch_b', o.kab ? .5 : .7, n === 'ciezki' ? .72 : n === 'maluch' ? 1.15 : 1); if (o.roz > 1.2) setTimeout(() => raz('rozruch', .6, .93), 850); } else if (!(o.roz > 0)) kreci = false;
      const thr = o.shift > .02 ? Math.min(o.thr, .06) : o.thr, odz = n === 'prad' && o.thr < .05 ? sstep(4, 14, o.speed) : 0, rm = Math.max(o.rpm, 60) * (1 + Math.sin(o.t * 2.1) * .004 + Math.sin(o.t * 5.3) * .003);
      if (me) me.set(rm, clamp(thr, 0, 1), on ? (o.kab ? .62 : .8) : 0, o.kab, o.speed, odz);
      /* turbo: gwizd rośnie z doładowaniem, po ujęciu gazu syczy; w usportowionych strzela z wydechu */
      if (sp) { const doł = !!sp.turbo, w = clamp(o.rpm / sp.red, 0, 1); pobud = damp(pobud, doł && on ? thr * sstep(.2, .55, w) : 0, thr > .3 ? 2.2 : 7, dt); set(turbo.o.frequency, 2600 + pobud * 5200, .06); set(turbo.g.gain, pobud * (n === 'turbo' ? .012 : .005) * (o.kab ? .7 : 1), .06); if (pt > .6 && o.thr < .15 && on) { if (doł && pobud > .45) syk(2600, (n === 'turbo' ? .2 : .07) * pobud, n === 'turbo' ? .38 : .22, 'bandpass'); if ((n === 'turbo' || n === 'klasyk' || n === 'maluch') && w > .55) for (let i = 0; i < 2 + Math.random() * 4; i++) { const z = .08 + i * .09 + Math.random() * .06; syk(420 + Math.random() * 500, .5 * (o.kab ? .4 : 1), .06, 'lowpass', z); syk(1900, .16, .03, 'bandpass', z); } } pt = damp(pt, o.thr, o.thr < pt ? 9 : 5, dt); } else set(turbo.g.gain, 0);
      /* powietrze z hamulców i brzęczyk cofania dużych pojazdów */
      if (sp?.big && !sp.light) { if (o.speed > 2) stal = 1; else if (stal && o.speed < .15) { stal = 0; raz('para', .5, .95 + Math.random() * .1); } } else stal = 0; const cofa = on && sp?.big && o.gear < 0 && o.speed > .2; cof = cofa ? cof + dt : 0; if (cofa && !wstecz) { const q = c.createOscillator(), g = zysk(0); q.type = 'square'; q.frequency.value = 1180; const f = filtr('lowpass', 2600); q.connect(f).connect(g).connect(wyj); q.start(); wstecz = { q, g }; } if (wstecz) set(wstecz.g.gain, cofa && cof % 1 < .5 ? .035 : 0, .008);
      { const v = o.speed, b = sp && o.bruk ? clamp(v / 14, 0, 1) * (o.kab ? .26 : .17) : 0; set(podl.g.gain, b, .1); set(podl.r.gain, b * .7, .1); set(podl.l.frequency, clamp(v / .22, 6, 75), .1); set(podl.f.frequency, 90 + v * 7, .1); set(podl.wg.gain, sp ? clamp(v / 24, 0, 1.2) * (o.wet || 0) * (o.kab ? .035 : .075) : 0, .15); set(podl.wf.frequency, 1500 + v * 45, .1); const wst = sp && on && o.wstecz && !sp.elek ? clamp(v / 5, 0, 1) : 0; set(podl.og.gain, wst * (o.kab ? .022 : .014), .08); set(podl.o.frequency, 90 + v * 62, .05); }
      if (ef) { const v = o.speed, C = ciag, kab = o.kab ? 1 : .55, l = o.loose; set(C.droga.g.gain, sp ? clamp(v / 34, 0, 1.15) ** 1.3 * .55 * kab * (1 - l * .6) : 0); set(C.droga.s.playbackRate, .75 + clamp(v / 55, 0, .6)); set(C.droga.lp.frequency, 700 + v * 60); set(C.szuter.g.gain, sp ? clamp(v / 9, 0, 1) * l * .55 + o.skid * l * .35 : 0); set(C.szuter.s.playbackRate, .8 + clamp(v / 40, 0, .5)); set(C.pisk.g.gain, sp ? clamp(o.skid * 1.15 - .08, 0, 1) * (1 - l) * (1 - .8 * o.wet) * (o.kab ? .45 : .7) : 0, .04); set(C.pisk.s.playbackRate, clamp((sp?.big ? .72 : .86) + v * .006 + o.skid * .06, .6, 1.25)); const h = o.horn ? .5 : 0, duzy = !!sp?.big; set(C.klakson.g.gain, duzy ? 0 : Math.max(h, (o.farHorn || 0) * 2.2), .012); set(C.klakson.s.playbackRate, sp ? n === 'maluch' ? 1.22 : 1 : 1.06); set(C.klakson2.g.gain, duzy ? h * 1.2 : 0, .012); set(C.klakson2.s.playbackRate, .62); }
      if (o.cars) ruch(o, Math.min(dt, .1)); } };
}
