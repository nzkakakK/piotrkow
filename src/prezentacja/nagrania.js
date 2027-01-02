// Silniki Imprezy STI i Mondeo MK5 z nagrań prawdziwych aut (tools/dzwieki/subaru_ford.py, Freesound CC0). Osobne pętle pod gazem i przy zdjętym gazie,
// mieszane według obrotów i obciążenia z fizyki; z generatora pochodzą tylko doładowanie, upust i cichy dół wydechu.
import { clamp, lerp, sstep } from '../core.js';
import { prywatnySilnik, prywatnyBank } from '../prywatne.js';
/* g: nagrania pod gazem, z: bez gazu, [bank, udział]; gora: bank powyżej zakresu głównego; for: przesunięcie barwy (rezonans rury); bas: rezonans tłumika [Hz, dB]; jasno: granica filtra na zewnątrz [cicho, pełny gaz];
   kab: to samo w kabinie; tur: [gwizd Hz, poziom, próg obrotów, narastanie 1/s]; upust: [poziom, czas]; gl: [jałowy, pełny gaz] */
const S = {
  ej25: { g: 'ej_g', z: 'ej_z', bas: [92, 4.5], sr: [420, 2], jasno: [1500, 6200], kab: [420, 1250], tur: [5200, .5, .34, 1.9], upust: [.10, .30], dol: .30, gl: [1.0, 1.95] },
  s208: { g: 'ej_g', z: 'ej_z', bas: [118, 3.2], sr: [760, 3], jasno: [1900, 8200], kab: [480, 1600], tur: [6100, .7, .38, 2.5], upust: [.12, .26], dol: .22, gl: [1.05, 2.0] },
  /* FA20 ma kolektor o równych długościach: mniej bulgotu, dlatego domieszka równej czwórki */ fa20: { g: 'ej_g', g2: ['ecob', .55], z: 'ej_z', bas: [104, 2.6], sr: [520, 1.5], jasno: [1500, 5600], kab: [400, 1150], tur: [5600, .5, .27, 2.6], upust: [.08, .24], dol: .18, gl: [1.05, 2.0] },
  eb240: { g: 'ecob', gora: ['turbo', 4300], z: 'benzyna', bas: [108, 3], sr: [620, -1.5], jasno: [1100, 5200], kab: [340, 1000], tur: [6400, .42, .25, 2.9], upust: [.055, .2], dol: .2, gl: [0.78, 1.95] },
  eb160: { g: 'ecob', gora: ['benzyna', 4300], z: 'benzyna', bas: [132, 2], sr: [700, -2.5], jasno: [950, 4300], kab: [310, 880], tur: [6900, .3, .22, 3.3], upust: [.035, .17], dol: .13, gl: [0.75, 1.75] },
  td150: { g: 'hdi', gora: ['diesel', 2400], z: 'hdi', bas: [84, 3], sr: [1500, -1.5], jasno: [2300, 4400], kab: [400, 900], tur: [7600, .55, .3, 2.5], upust: [.018, .16], dol: .18, gl: [1.0, 1.45] },
  td210: { g: 'hdi', gora: ['diesel', 2400], z: 'hdi', bas: [76, 4.2], sr: [1350, -1], jasno: [2400, 5000], kab: [420, 1000], tur: [6800, .75, .26, 3.1], upust: [.022, .18], dol: .24, gl: [1.0, 1.5] },
  hev: { g: 'benzyna', z: 'benzyna', bas: [120, 1.5], sr: [800, -3], jasno: [850, 3400], kab: [290, 760], tur: null, upust: [0, .1], dol: .1, gl: [0.68, 1.35] },
};
const PUB = new Set(Object.values(S).flatMap(q => [q.g, q.z, q.g2?.[0], q.gora?.[0]])), bankiK = K => [...new Set([K.g, K.z, K.g2?.[0], K.gora?.[0]].filter(Boolean))];
/* nastawy prywatne nadpisują publiczne tylko wtedy, gdy wszystkie ich nagrania są na miejscu */
const nastawyS = id => { const p = prywatnySilnik(id); if (!p || !S[id]) return S[id]; const K = { ...S[id], ...p }; return bankiK(K).every(n => prywatnyBank(n) || PUB.has(n)) ? K : S[id]; };
export const BANKI = id => S[id] && bankiK(nastawyS(id));
export function odmiana(typ, opis) { if (typ === 'mondeo5') return /hybryda/.test(opis) ? 'hev' : /Biturbo/i.test(opis) ? 'td210' : /TDCi/.test(opis) ? 'td150' : /1\.5/.test(opis) ? 'eb160' : 'eb240'; if (typ === 'wrxsti') return /S208/.test(opis) ? 's208' : /2\.5/.test(opis) ? 'ej25' : 'fa20'; }
/* bank(n) -> { buf, l: [[obroty, początek, długość]] } albo null, dopóki plik się nie wczyta; wtedy wynik też jest null */
export function nagranie(c, out, szum, id, n, P, sp, bank) {
  const K = nastawyS(id); if (!K || BANKI(id).map(bank).some(b => !b)) return null; const zr = [], t0 = c.currentTime + .03, set = (p, v, t = .035) => p.setTargetAtTime(v, c.currentTime, t), zysk = (v = 0) => { const g = c.createGain(); g.gain.value = v; return g; }, filtr = (typ, f, q = .7, g = 0) => { const b = c.createBiquadFilter(); b.type = typ; b.frequency.value = f; b.Q.value = q; b.gain.value = g; return b; };
  const km = sp.km || +(/(\d+) KM/.exec(sp.d || '') || [])[1] || 150, diesel = id.startsWith('td');
  /* łańcuch: nagrania -> rezonans tłumika -> barwa -> filtr kabiny lub odległości -> wyjście */
  const wej = zysk(1), bas = filtr('peaking', K.bas[0], 1.1, K.bas[1]), sr = filtr('peaking', K.sr[0], .9, K.sr[1]), dolny = filtr('highpass', 34, .6), jas = filtr('lowpass', 2000, .55), gl = zysk(0); wej.connect(bas).connect(sr).connect(dolny).connect(jas).connect(gl).connect(out);
  const warstwa = (nazwa, od = 0, doo = 1e9) => { const B = bank(nazwa); return B.l.filter(q => q[0] >= od && q[0] < doo).map(([r, s0, d]) => { const s = c.createBufferSource(), k = zysk(0); s.buffer = B.buf; s.loop = true; s.loopStart = s0; s.loopEnd = s0 + d; s.connect(k).connect(wej); s.start(t0, s0); zr.push(s); return { r, s, k }; }); };
  const gr = K.gora?.[1], G = [...warstwa(K.g, 0, gr), ...(gr ? warstwa(K.gora[0], gr) : [])], Z = [...warstwa(K.z, 0, diesel ? gr : 1e9), ...(diesel ? warstwa(K.gora[0], gr) : [])], G2 = K.g2 ? warstwa(K.g2[0]) : null;
  /* dwie sąsiednie pętle o wspólnej fazie zapłonów; poza zakresem nagrań zmienia się już tylko wysokość */
  const graj = (L, rpm, v, tc) => { const r = Math.max(rpm, 300); let i = 0; while (i < L.length - 2 && r > L[i + 1].r) i++; const f = sstep(.1, .9, clamp(Math.log(r / L[i].r) / Math.log(L[i + 1].r / L[i].r), 0, 1)); L.forEach((p, j) => { set(p.s.playbackRate, r / p.r, tc); set(p.k.gain, v * (j === i ? Math.cos(f * Math.PI / 2) ** .8 : j === i + 1 ? Math.sin(f * Math.PI / 2) ** .8 : 0), .03); }); };
  /* dół wydechu: podstawowa częstotliwość zapłonów, w bokserze także połówka */
  const o1 = c.createOscillator(), o2 = c.createOscillator(), g1 = zysk(0), g2 = zysk(0); o1.connect(g1).connect(dolny); o2.connect(g2).connect(dolny); for (const o of [o1, o2]) { o.start(t0); zr.push(o); }
  /* turbo: wąski szum i ledwo słyszalny ton; upust: krótki podmuch */
  const sz = c.createBufferSource(); sz.buffer = szum || (() => { const b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; })(); sz.loop = true; sz.start(t0); zr.push(sz); const tf = filtr('bandpass', 5000, 9), tg = zysk(0), to = c.createOscillator(), tog = zysk(0), uf = filtr('bandpass', 2400, .9), ug = zysk(0), df = filtr('bandpass', 700, .8), dg = zysk(0); sz.connect(tf).connect(tg).connect(gl); to.connect(tog).connect(gl); to.start(t0); zr.push(to); sz.connect(uf).connect(ug).connect(gl); sz.connect(df).connect(dg).connect(wej);
  let boost = 0, sg = 0, szm = false, ob = 0, koniec = false, bylo = 0;
  return { n, P, id, nagranie: true,
    set(rpm, gaz0, glos, kab, v, odz, tc, o, dt) {
      const w = clamp(rpm / sp.red, 0, 1.08), zm = o.shift > .02, dost = 1.36 * km / 1.36 * .7355 * clamp(w * 1.35, .18, 1); /* obciążenie: połowa z pedału, połowa z mocy, którą silnik naprawdę oddaje */ const moc = Number.isFinite(o.nkw) && o.gear ? clamp(o.nkw / dost, 0, 1) : gaz0, cel = zm ? 0 : sp.hyb ? gaz0 : clamp(gaz0 * .55 + moc * .45, 0, 1); ob += (cel - ob) * (1 - Math.exp(-dt * (cel > ob ? 14 : 18)));
      const k = sstep(.05, .6, ob), gz = Math.sin(k * Math.PI / 2), zz = Math.cos(k * Math.PI / 2), ham = !zm && o.gear && v > 2 ? (1 - k) * w : 0;
      graj(G, rpm, gz * (G2 ? 1 - K.g2[1] : 1), tc); if (G2) graj(G2, rpm, gz * K.g2[1], tc); graj(Z, rpm, zz * (.82 + .25 * ham), tc);
      const f0 = rpm / 30, niski = K.dol * (.25 + .75 * ob) * sstep(7200, 2200, rpm); set(o1.frequency, f0, tc); set(o2.frequency, f0 / 2, tc); set(g1.gain, niski * .12, .05); set(g2.gain, id === 'ej25' || id === 's208' ? niski * .055 : 0, .05);
      /* doładowanie rośnie z gazem i obrotami, wygasa po odpuszczeniu */
      if (K.tur) { const [tfz, tl, pr, na] = K.tur, cb = ob * sstep(pr * .55, pr * 1.5, w); boost += (cb - boost) * (1 - Math.exp(-dt * (cb > boost ? na : 5))); set(tf.frequency, tfz * (.42 + .72 * boost), .06); set(tg.gain, tl * .05 * boost ** 1.5 * (kab ? .8 : 1), .05); set(to.frequency, tfz * (.44 + .75 * boost), .06); set(tog.gain, tl * .0035 * boost ** 2, .06);
        if (glos && bylo > .42 && (sg - gaz0 > .3 || zm && !szm)) { const t = c.currentTime, s = K.upust[0] * bylo * (kab ? .6 : 1); ug.gain.cancelScheduledValues(t); ug.gain.setTargetAtTime(s, t, .008); ug.gain.setTargetAtTime(0, t + .05, K.upust[1] * .4); uf.frequency.setTargetAtTime(tfz * .62, t, .01); uf.frequency.setTargetAtTime(tfz * .26, t + .03, K.upust[1] * .6); } bylo = boost; }
      /* dolot pod pełnym obciążeniem */ set(df.frequency, 420 + 900 * w, .06); set(dg.gain, diesel ? .02 * ob * w : .05 * ob * ob * w, .05);
      const J = kab ? K.kab : K.jasno, otw = kab ? o.prezentacja?.otwarcie || 0 : 0; set(jas.frequency, lerp(J[0], J[1], clamp(.25 * w + .8 * ob, 0, 1)) * (.8 + .5 * w) * (1 + otw * 2.5), .06); set(bas.gain, K.bas[1] + (kab ? 3.5 : 0) + 1.5 * ob, .08);
      set(gl.gain, glos * lerp(K.gl[0], K.gl[1], ob) * (.5 + .34 * w + .36 * ob) * (kab ? 1.25 : 1), .035); sg = gaz0; szm = zm; },
    stop() { if (koniec) return; koniec = true; set(gl.gain, 0, .04); for (const s of zr) s.stop(c.currentTime + .4); setTimeout(() => gl.disconnect(), 700); } };
}
