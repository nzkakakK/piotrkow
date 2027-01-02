// Silniki Imprezy STI i Mondeo MK5 z pętli nagranych co 400-450 obrotów. Źródło: symulator silników (tools/dzwieki/symulator).
// Osobne pętle pod gazem i przy zdjętym gazie, mieszane według obrotów i obciążenia z fizyki.
import { clamp, lerp, sstep } from '../core.js';
import { GOT, dzwiekGotowego } from '../gotowe.js';
import { prywatnySilnik, prywatnyBank } from '../prywatne.js';
/* g: nagrania pod gazem, z: bez gazu, [bank, udział]; gora: bank powyżej zakresu głównego; for: przesunięcie barwy (rezonans rury); bas: rezonans tłumika [Hz, dB]; jasno: granica filtra na zewnątrz [cicho, pełny gaz];
   kab: to samo w kabinie; tur: [gwizd Hz, poziom, próg obrotów, narastanie 1/s]; upust: [poziom, czas]; gl: [jałowy, pełny gaz]; nar: jak bardzo dźwięk otwiera się dopiero z doładowaniem */
const S = {
  ej25: { g: 'ej25_g', z: 'ej25_z', bas: [92, 3], sr: [420, 0], jasno: [5200, 13000], kab: [750, 2700], tur: [5200, .35, .34, 1.9], upust: [.07, .30], dol: 0, gl: [1.0, 1.95] },
  s208: { g: 's208_g', z: 's208_z', bas: [118, .5], sr: [760, 0], jasno: [6000, 14000], kab: [850, 3200], tur: [6100, .45, .38, 2.5], upust: [.09, .26], dol: 0, gl: [1.05, 2.0] },
  fa20: { g: 'fa20_g', z: 'fa20_z', bas: [104, .5], sr: [520, 0], jasno: [5000, 12000], kab: [700, 2500], tur: [5600, .35, .27, 2.6], upust: [.06, .24], dol: 0, gl: [1.05, 2.0] },
  eb240: { g: 'eb_b_g', z: 'eb_b_z', bas: [108, 0], sr: [620, 1], jasno: [4800, 12000], kab: [750, 2800], tur: [6400, .7, .22, 2.3], upust: [.07, .2], dol: 0, nar: .45, gl: [1.0, 2.1] },
  eb160: { g: 'eb_b_g', z: 'eb_b_z', bas: [132, -1], sr: [760, -1], jasno: [4200, 9500], kab: [650, 2200], tur: [6900, .5, .2, 2.8], upust: [.04, .17], dol: 0, nar: .35, gl: [.95, 1.85] },
  td150: { g: 'td_b_g', z: 'td_b_z', bas: [84, 0], sr: [1500, 0], jasno: [4200, 9000], kab: [800, 2400], tur: [7600, .8, .22, 2.0], upust: [.018, .16], dol: 0, nar: .5, gl: [1.15, 2.0] },
  td210: { g: 'td_b_g', z: 'td_b_z', bas: [76, 1], sr: [700, 1.5], jasno: [4400, 10000], kab: [850, 2700], tur: [6800, 1.1, .2, 2.5], upust: [.024, .18], dol: 0, nar: .45, gl: [1.15, 2.1] },
  /* gotowe modele: BMW S54 i P60, Toyota 2JZ */
  s54: { g: 's54_g', z: 's54_z', bas: [98, 0], sr: [700, 0], jasno: [5200, 13000], kab: [780, 3000], tur: null, upust: [0, .1], dol: 0, gl: [1.0, 2.0] },
  csl: { g: 's54_g', z: 's54_z', bas: [112, -1], sr: [520, 3], jasno: [6500, 15000], kab: [950, 3900], tur: null, upust: [0, .1], dol: 0, gl: [1.05, 2.15] },
  p60: { g: 'p60_g', z: 'p60_z', bas: [84, 1], sr: [460, 1], jasno: [5600, 14000], kab: [850, 3200], tur: null, upust: [0, .1], dol: 0, gl: [1.05, 2.1] },
  jz: { g: 'jz_g', z: 'jz_z', bas: [88, 1], sr: [620, 0], jasno: [4800, 12000], kab: [760, 2800], tur: [5600, .75, .26, 2.2], upust: [.1, .3], dol: 0, nar: .35, gl: [1.0, 2.0] },
  jzj: { g: 'jz_g', z: 'jz_z', bas: [96, 0], sr: [760, 0], jasno: [4500, 11000], kab: [720, 2600], tur: [6100, .6, .22, 2.8], upust: [.085, .26], dol: 0, nar: .28, gl: [1.0, 1.9] },
  jzna: { g: 'jzna_g', z: 'jzna_z', bas: [96, 0], sr: [640, 0], jasno: [4200, 10500], kab: [680, 2400], tur: null, upust: [0, .1], dol: 0, gl: [.9, 1.75] },
  s14: { g: 's14_g', z: 's14_z', bas: [104, 0], sr: [760, 1], jasno: [5400, 13500], kab: [820, 3100], tur: null, upust: [0, .1], dol: 0, gl: [1.0, 1.95] },
  s14e: { g: 's14_g', z: 's14_z', bas: [96, 1], sr: [560, 2.5], jasno: [6200, 14500], kab: [900, 3600], tur: null, upust: [0, .1], dol: 0, gl: [1.05, 2.1] },
  b16: { g: 'b16_g', z: 'b16_z', bas: [118, 0], sr: [820, 1], jasno: [4600, 11500], kab: [900, 3200], tur: null, upust: [0, .1], dol: 0, gl: [.9, 1.8] },
  b18: { g: 'b16_g', z: 'b16_z', bas: [104, 1], sr: [640, 1], jasno: [4700, 11800], kab: [900, 3200], tur: null, upust: [0, .1], dol: 0, gl: [.95, 1.85] },
  b16m: { g: 'b16_g', z: 'b16_z', bas: [126, -1], sr: [900, -2], jasno: [3200, 7500], kab: [560, 1900], tur: null, upust: [0, .1], dol: 0, gl: [.8, 1.55] },
  b6t: { g: 'b6_g', z: 'b6_z', bas: [92, 1], sr: [700, 1], jasno: [5000, 12500], kab: [820, 3000], tur: [5200, .8, .34, 1.4], upust: [.09, .34], dol: 0, nar: .4, gl: [1.0, 2.0] },
  b6w: { g: 'b6_g', z: 'b6_z', bas: [84, 2], sr: [560, 2], jasno: [5600, 13500], kab: [900, 3400], tur: [4900, .95, .34, 1.5], upust: [.11, .36], dol: 0, nar: .4, gl: [1.05, 2.1] },
  v10: { g: 'v10_g', z: 'v10_z', bas: [96, 0], sr: [900, 1], jasno: [6000, 15000], kab: [950, 3800], tur: null, upust: [0, .1], dol: 0, gl: [1.05, 2.15] },
  v10p: { g: 'v10_g', z: 'v10_z', bas: [88, 1], sr: [640, 2.5], jasno: [6600, 16000], kab: [1050, 4200], tur: null, upust: [0, .1], dol: 0, gl: [1.1, 2.25] },
  m52: { g: 'm52_g', z: 'm52_z', bas: [98, 0], sr: [700, -1], jasno: [3800, 9500], kab: [600, 2100], tur: null, upust: [0, .1], dol: 0, gl: [.85, 1.65] },
  v6: { g: 'jzna_g', z: 'jzna_z', bas: [88, 2], sr: [420, 2], jasno: [3600, 9000], kab: [560, 2000], tur: null, upust: [0, .1], dol: 0, gl: [.8, 1.65] },
  m157: { g: 'p60_g', z: 'p60_z', bas: [70, 4], sr: [360, 2], jasno: [5200, 13000], kab: [820, 3000], tur: [4700, .6, .22, 3], upust: [.08, .3], dol: 0, nar: .25, gl: [1.1, 2.2] },
  m133: { g: 'eb_b_g', z: 'eb_b_z', bas: [92, 2], sr: [480, 2.5], jasno: [5600, 13500], kab: [850, 3200], tur: [6000, .9, .22, 2.6], upust: [.13, .24], dol: 0, nar: .4, gl: [1.05, 2.2] },
  t20: { g: 'eb_b_g', z: 'eb_b_z', bas: [104, 1], sr: [620, 1], jasno: [4800, 12000], kab: [740, 2700], tur: [6300, .7, .22, 2.4], upust: [.075, .22], dol: 0, nar: .45, gl: [1.0, 2.05] },
  t18: { g: 'eb_b_g', z: 'eb_b_z', bas: [118, 0], sr: [700, 0], jasno: [4200, 9800], kab: [640, 2200], tur: [6600, .55, .2, 2.5], upust: [.05, .2], dol: 0, nar: .4, gl: [.9, 1.8] },
  /* Wankel: równe, gęste pulsy i dwie turbiny */
  r13: { g: 's14_g', z: 's14_z', bas: [132, 2], sr: [420, 4], jasno: [5800, 14500], kab: [900, 3500], tur: [5900, .95, .28, 2.1], upust: [.13, .3], dol: 0, nar: .35, gl: [1.05, 2.05] },
  r13j: { g: 's14_g', z: 's14_z', bas: [124, 3], sr: [380, 5], jasno: [6200, 15000], kab: [950, 3700], tur: [5700, 1, .26, 2.3], upust: [.15, .3], dol: 0, nar: .32, gl: [1.1, 2.15] },
  /* starszy pompowtryskiwacz i wolnossące diesle: twardszy klekot; cdi: nowsze common rail */
  tdi: { g: 'td_b_g', z: 'td_b_z', bas: [92, 0], sr: [1700, 3], jasno: [5600, 12000], kab: [900, 2800], tur: [7200, .85, .2, 2.1], upust: [.012, .16], dol: 0, nar: .45, gl: [1.25, 2.0] },
  cdi: { g: 'td_b_g', z: 'td_b_z', bas: [78, 1], sr: [900, 0], jasno: [4000, 9000], kab: [760, 2300], tur: [7000, .8, .2, 2.3], upust: [.018, .17], dol: 0, nar: .48, gl: [1.1, 1.95] },
  hev: { g: 'eb_b_g', z: 'eb_b_z', bas: [120, -1.5], sr: [800, -3], jasno: [3400, 7500], kab: [520, 1700], tur: null, upust: [0, .1], dol: 0, gl: [.8, 1.5] },
};
const PUB = new Set(Object.values(S).flatMap(q => [q.g, q.z, q.g2?.[0], q.gora?.[0]])), bankiK = K => [...new Set([K.g, K.z, K.g2?.[0], K.gora?.[0]].filter(Boolean))];
/* nastawy prywatne nadpisują publiczne tylko wtedy, gdy wszystkie ich nagrania są na miejscu */
const nastawyS = id => { const p = prywatnySilnik(id); if (!p || !S[id]) return S[id]; const K = { ...S[id], ...p }; return bankiK(K).every(n => prywatnyBank(n) || PUB.has(n)) ? K : S[id]; };
export const BANKI = id => S[id] && bankiK(nastawyS(id));
export function odmiana(typ, opis) { if (GOT[typ]) return dzwiekGotowego(typ, opis); if (typ === 'm3e46') return /V8/.test(opis) ? 'p60' : /CSL/.test(opis) ? 'csl' : 's54'; if (typ === 'supra80') return /Japonia/.test(opis) ? 'jzj' : /Biturbo/.test(opis) ? 'jz' : 'jzna'; if (typ === 'mondeo5') return /hybryda/.test(opis) ? 'hev' : /Biturbo/i.test(opis) ? 'td210' : /TDCi/.test(opis) ? 'td150' : /1\.5/.test(opis) ? 'eb160' : 'eb240'; if (typ === 'wrxsti') return /S208/.test(opis) ? 's208' : /2\.5/.test(opis) ? 'ej25' : 'fa20'; }
/* bank(n) -> { buf, l: [[obroty, początek, długość]] } albo null, dopóki plik się nie wczyta; wtedy wynik też jest null */
export function nagranie(c, out, szum, id, n, P, sp, bank) {
  const K = nastawyS(id); if (!K || BANKI(id).map(bank).some(b => !b)) return null; const zr = [], t0 = c.currentTime + .03, set = (p, v, t = .035) => p.setTargetAtTime(v, c.currentTime, t), zysk = (v = 0) => { const g = c.createGain(); g.gain.value = v; return g; }, filtr = (typ, f, q = .7, g = 0) => { const b = c.createBiquadFilter(); b.type = typ; b.frequency.value = f; b.Q.value = q; b.gain.value = g; return b; };
  const km = sp.km || +(/(\d+) KM/.exec(sp.d || '') || [])[1] || 150, diesel = id.startsWith('td');
  /* łańcuch: nagrania -> rezonans tłumika -> barwa -> filtr kabiny lub odległości -> wyjście */
  const wej = zysk(1), bas = filtr('peaking', K.bas[0], 1.1, K.bas[1]), sr = filtr('peaking', K.sr[0], .9, K.sr[1]), dolny = filtr('highpass', 34, .6), jas = filtr('lowpass', 2000, .55), gl = zysk(0); wej.connect(bas).connect(sr).connect(dolny).connect(jas).connect(gl).connect(out);
  const warstwa = (nazwa, od = 0, doo = 1e9) => { const B = bank(nazwa); return B.l.filter(q => q[0] >= od && q[0] < doo).map(([r, s0, d]) => { const s = c.createBufferSource(), k = zysk(0); s.buffer = B.buf; s.loop = true; s.loopStart = s0; s.loopEnd = s0 + d; s.connect(k).connect(wej); s.start(t0, s0); zr.push(s); return { r, s, k }; }); };
  const gr = K.gora?.[1], G = [...warstwa(K.g, 0, gr), ...(gr ? warstwa(K.gora[0], gr) : [])], Z = [...warstwa(K.z, 0, diesel ? gr : 1e9), ...(diesel && gr ? warstwa(K.gora[0], gr) : [])], G2 = K.g2 ? warstwa(K.g2[0]) : null;
  /* dwie sąsiednie pętle o wspólnej fazie zapłonów; poza zakresem nagrań zmienia się już tylko wysokość */
  const graj = (L, rpm, v, tc) => { const r = Math.max(rpm, 300); let i = 0; while (i < L.length - 2 && r > L[i + 1].r) i++; const f = sstep(.1, .9, clamp(Math.log(r / L[i].r) / Math.log(L[i + 1].r / L[i].r), 0, 1)); L.forEach((p, j) => { set(p.s.playbackRate, r / p.r, tc); set(p.k.gain, v * (j === i ? Math.cos(f * Math.PI / 2) ** .8 : j === i + 1 ? Math.sin(f * Math.PI / 2) ** .8 : 0), .03); }); };
  /* dół wydechu: podstawowa częstotliwość zapłonów, w bokserze także połówka */
  const o1 = c.createOscillator(), o2 = c.createOscillator(), g1 = zysk(0), g2 = zysk(0); o1.connect(g1).connect(dolny); o2.connect(g2).connect(dolny); for (const o of [o1, o2]) { o.start(t0); zr.push(o); }
  /* turbo: wąski szum i ledwo słyszalny ton; upust: krótki podmuch */
  const sz = c.createBufferSource(); sz.buffer = szum || (() => { const b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; })(); sz.loop = true; sz.start(t0); zr.push(sz); const tf = filtr('bandpass', 5000, 9), tg = zysk(0), to = c.createOscillator(), tog = zysk(0), uf = filtr('bandpass', 2400, .9), ug = zysk(0), df = filtr('bandpass', 700, .8), dg = zysk(0); sz.connect(tf).connect(tg).connect(gl); to.connect(tog).connect(gl); to.start(t0); zr.push(to); sz.connect(uf).connect(ug).connect(gl); sz.connect(df).connect(dg).connect(wej);
  let boost = 0, nar = 1, sg = 0, szm = false, ob = 0, koniec = false, bylo = 0;
  return { n, P, id, nagranie: true,
    set(rpm, gaz0, glos, kab, v, odz, tc, o, dt) {
      const w = clamp(rpm / sp.red, 0, 1.08), zm = o.shift > .02, dost = 1.36 * km / 1.36 * .7355 * clamp(w * 1.35, .18, 1); /* obciążenie: połowa z pedału, połowa z mocy, którą silnik naprawdę oddaje */ const moc = Number.isFinite(o.nkw) && o.gear ? clamp(o.nkw / dost, 0, 1) : gaz0, cel = zm ? 0 : sp.hyb ? gaz0 : clamp(gaz0 * .55 + moc * .45, 0, 1); ob += (cel - ob) * (1 - Math.exp(-dt * (cel > ob ? 14 : 18)));
      const k = sstep(.05, .6, ob), gz = Math.sin(k * Math.PI / 2), zz = Math.cos(k * Math.PI / 2), ham = !zm && o.gear && v > 2 ? (1 - k) * w : 0;
      graj(G, rpm, gz * (G2 ? 1 - K.g2[1] : 1), tc); if (G2) graj(G2, rpm, gz * K.g2[1], tc); graj(Z, rpm, zz * (.82 + .25 * ham), tc);
      const f0 = rpm / 30, niski = K.dol * (.25 + .75 * ob) * sstep(7200, 2200, rpm); set(o1.frequency, f0, tc); set(o2.frequency, f0 / 2, tc); set(g1.gain, niski * .12, .05); set(g2.gain, id === 'ej25' || id === 's208' ? niski * .055 : 0, .05);
      /* doładowanie rośnie z gazem i obrotami, wygasa po odpuszczeniu */
      if (K.tur) { const [tfz, tl, pr, na] = K.tur, cb = ob * sstep(pr * .55, pr * 1.5, w); boost += (cb - boost) * (1 - Math.exp(-dt * (cb > boost ? na : 5))); nar = K.nar ? 1 - K.nar * ob * (1 - clamp(boost / Math.max(ob, .05), 0, 1)) : 1; set(tf.frequency, tfz * (.42 + .72 * boost), .06); set(tg.gain, tl * .05 * boost ** 1.5 * (kab ? .8 : 1), .05); set(to.frequency, tfz * (.44 + .75 * boost), .06); set(tog.gain, tl * .0035 * boost ** 2, .06);
        if (glos && bylo > .42 && (sg - gaz0 > .3 || zm && !szm)) { const t = c.currentTime, s = K.upust[0] * bylo * (kab ? .6 : 1); ug.gain.cancelScheduledValues(t); ug.gain.setTargetAtTime(s, t, .008); ug.gain.setTargetAtTime(0, t + .05, K.upust[1] * .4); uf.frequency.setTargetAtTime(tfz * .62, t, .01); uf.frequency.setTargetAtTime(tfz * .26, t + .03, K.upust[1] * .6); } bylo = boost; }
      /* dolot pod pełnym obciążeniem */ set(df.frequency, 420 + 900 * w, .06); set(dg.gain, diesel ? .02 * ob * w : .05 * ob * ob * w, .05);
      const J = kab ? K.kab : K.jasno, otw = kab ? o.prezentacja?.otwarcie || 0 : 0; set(jas.frequency, lerp(J[0], J[1], clamp(.25 * w + .8 * ob, 0, 1)) * (.8 + .5 * w) * (1 + otw * 2.5) * nar, .06); set(bas.gain, K.bas[1] + (kab ? 3.5 : 0) + 1.5 * ob, .08);
      set(gl.gain, glos * lerp(K.gl[0], K.gl[1], ob) * (.5 + .34 * w + .36 * ob) * (kab ? 1.25 : 1) * (.35 + .65 * nar), .035); sg = gaz0; szm = zm; },
    stop() { if (koniec) return; koniec = true; set(gl.gain, 0, .04); for (const s of zr) s.stop(c.currentTime + .4); setTimeout(() => gl.disconnect(), 700); } };
}
