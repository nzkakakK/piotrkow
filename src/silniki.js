import { prywatnyBank, naZmiane } from './prywatne.js';
import { nagranie, odmiana } from './prezentacja/nagrania.js';
// Silniki z nagrań: pętle dla kolejnych obrotów mieszane na bieżąco, turbo, strzały z wydechu, elektryk, przejeżdżające auta i opony
import { clamp, damp, lerp, sstep } from './core.js';
import { SPECS, WER, losWersja, wersja } from './physics.js';
import { profil, UKL } from './profile.js';
/* rodzina nagrań dla typu auta */
const ROD = { elektryk: 'prad', miejskiE: 'prad', hatchE: 'prad', suvE: 'prad', kombiE: 'prad', kurierE: 'prad', taxiE: 'prad', strazm: 'diesel', pomoc: 'diesel', poczta: 'diesel', laguna: 'diesel', kompakt: 'diesel', sedan: 'diesel', limuzyna: 'diesel', suv: 'diesel', dostawczy: 'diesel', kombi: 'diesel', kombi2: 'diesel', kombi3: 'diesel', van: 'diesel', pikap: 'diesel', karetka: 'diesel', kurier: 'diesel', burtowy: 'diesel', minibus: 'diesel', autobus: 'ciezki', ciezarowka: 'ciezki', smieciarka: 'ciezki', traktor: 'traktor', maluch: 'maluch', klasyk: 'klasyk', hatch3: 'klasyk', mini: 'klasyk', coupe: 'turbo' };
export const rodzina = (t, snd) => snd || ROD[t] || 'benzyna';
/* silniki o innej liczbie cylindrów z tych samych nagrań: V6 pali półtora raza częściej niż rzędowa czwórka, trzycylindrowy rzadziej. [nagranie, mnożnik obrotów, barwa filtra, dół] */
const WAR = { v6: ['benzyna', 1.5, .72, 5], v6d: ['diesel', 1.5, .8, 5], r3: ['benzyna', .75, .9, 2], v8: ['benzyna', 2, .62, 6], v12: ['benzyna', 3, .5, 9], r6: ['turbo', 1.5, .78, 5], b4: ['turbo', 1, .74, 6], evo: ['turbo', 1, 1.12, 1] };
const POZ = { b4: 1.1, evo: 1.1, v8: 1.2, v12: .85, r6: 1.1, v6: .95, v6d: 1, r3: .85, diesel: 1, benzyna: .85, klasyk: 1.05, turbo: 1.15, ciezki: 1.3, traktor: 1.3, maluch: 1.1, prad: .5 };
const PASY = [14, 30, 50, 72, 100, 140, 220]; // km/h, przy których auto w ruchu zmienia bieg
export function createSilniki(c, wyj) {
  let spis = null; const banki = {}, S = {}, set = (p, v, t = .05) => p.setTargetAtTime(v, c.currentTime, t);
  const wczytaj = async n => { const pr = prywatnyBank(n); if (pr) return { buf: await c.decodeAudioData(pr.b.slice(0)), l: pr.l }; spis ||= fetch('assets/dzwieki/spis.json').then(r => r.json()); const [q, b] = await Promise.all([spis, fetch(`assets/dzwieki/${n}.wav`).then(r => r.arrayBuffer()).then(b => c.decodeAudioData(b))]); return { buf: b, l: q[n] }; };
  const bank = n => { const b = banki[n]; if (b) return b.d; const q = banki[n] = { d: null }; q.p = wczytaj(n).then(d => { q.d = d; }).catch(() => { setTimeout(() => { delete banki[n]; }, 15000); }); return null; };
  /* po połączeniu z prywatnym repozytorium (albo po usunięciu klucza) silnik gracza buduje się od nowa */ naZmiane(q => { if (q.s === 'czeka') return; for (const n in banki) delete banki[n]; odNowa = true; }); let odNowa = false;
  const wez = g => c.createGain ? Object.assign(c.createGain(), {}) : g, filtr = (t, f, q = .7) => { const b = c.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; return b; }, zysk = v => { const g = wez(); g.gain.value = v; return g; };
  const petla = (buf, t0, d) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; s.loopStart = t0; s.loopEnd = t0 + d; return s; };
  const szum = (() => { const n = c.sampleRate * 2, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return b; })();

  /* wydech liczony na bieżąco: przebieg jednego cyklu silnika złożony z zapłonów danego układu cylindrów, potem nasycenie i dwa rezonanse rury */
  const FALE = {}, fala = u => FALE[u] ||= (() => { const re = new Float32Array(40), im = new Float32Array(40); for (const k in UKL[u]) if (+k % 1 === 0) { re[k] = UKL[u][k] * Math.cos(k * 1.7); im[k] = UKL[u][k] * Math.sin(k * 1.7); } return c.createPeriodicWave(re, im); })();
  const NAS = {}, nasyc = v => { const k = Math.round(v * 10); return NAS[k] ||= (() => { const a = new Float32Array(257), g = 1 + k * .55; for (let i = 0; i < 257; i++) { const x = i / 128 - 1; a[i] = Math.tanh(x * g + .12 * k / 10) / Math.tanh(g); } return a; })(); };
  /* silnik spalinowy: wszystkie pętle grają w tej samej fazie zapłonów, słychać najwyżej dwie sąsiednie */
  function Spalinowy(n, out, P0) {
    const [plik, mn0, bf0, dg_] = WAR[n] || [n, 1, 1, 0], mn = mn0 * P0.mn, bf = bf0 * P0.bf, B = bank(plik); if (!B) return null; const lp = filtr('lowpass', 900), dol = filtr('peaking', P0.f1, .9), g = zysk(0), t = c.currentTime + .02; dol.gain.value = 0; const cb = [P0.b1, P0.b2, P0.b3].map(([f, v]) => { const b = filtr('peaking', f, 1.3); b.gain.value = v; return b; }); lp.connect(dol).connect(g).connect(cb[0]).connect(cb[1]).connect(cb[2]).connect(out);
    const o = c.createOscillator(), ws = c.createWaveShaper(), wl = filtr('lowpass', 700, .5), r1 = filtr('peaking', P0.f1, 1.5), r2 = filtr('peaking', P0.f2, P0.q2), wg = zysk(0); o.setPeriodicWave(fala(P0.cyl)); ws.curve = nasyc(P0.chr); r1.gain.value = 9; r2.gain.value = 6; o.connect(ws).connect(wl).connect(r1).connect(r2).connect(wg).connect(g); o.start(t);
    /* klekot wtrysku i szum dolotu: szum bramkowany w rytmie zapłonów */
    const zap = { b4: 4, v6: 6, v8t: 8 }[P0.cyl] || P0.cyl, sz = petla(szum, 0, 2), sf = filtr('bandpass', P0.d ? P0.klf : P0.dolf, P0.d ? 2.4 : 1.1), sg = zysk(0), br = c.createOscillator(), bg = zysk(0); br.type = 'sawtooth'; br.connect(bg).connect(sg.gain); sz.connect(sf).connect(sg).connect(g); sz.start(t, Math.random()); br.start(t);
    const P = B.l.map(([r, t0, d]) => { const s = petla(B.buf, t0, d), k = zysk(0); s.connect(k).connect(lp); s.start(t, t0); return { r, s, k }; }); let koniec = false;
    return { n, set(rpm, ob, glos, kab, v_, o_, tc = .03) { const r = clamp(rpm * mn, P[0].r * .55, P.at(-1).r * 1.45); let i = 0; while (i < P.length - 2 && r > P[i + 1].r) i++; const f = P.length < 2 ? 0 : clamp(Math.log(r / P[i].r) / Math.log(P[i + 1].r / P[i].r), 0, 1), f2 = sstep(.12, .88, f);
      P.forEach((p, j) => { set(p.s.playbackRate, r / p.r, tc); set(p.k.gain, j === i ? Math.cos(f2 * Math.PI / 2) ** .8 : j === i + 1 ? Math.sin(f2 * Math.PI / 2) ** .8 : 0, .04); });
      const w = r / P.at(-1).r, f0 = rpm * P0.mn / 120; set(o.frequency, f0, tc); set(br.frequency, f0 * zap, tc); set(wl.frequency, ((kab ? 240 : 420) + w * (kab ? 420 : 900) + ob * (kab ? 380 : 1900)) * P0.bf, .05); set(wg.gain, P0.wyd * (.16 + .30 * ob + .10 * w) * (kab ? 1.15 : 1), .04); { const k = P0.d ? P0.kle * (1 - .6 * Math.min(1, w)) * (.13 + .06 * ob) * (kab ? .35 : 1) : P0.dolot * ob * (.03 + .16 * w) * (kab ? 1.2 : .8); set(sg.gain, k * .5, .05); set(bg.gain, k * .5, .05); if (!P0.d) set(sf.frequency, P0.dolf * (.75 + .7 * w), .06); }
      set(lp.frequency, ((kab ? 420 : 1100) + w * (kab ? 900 : 2600) + ob * (kab ? 1100 : 5200)) * bf, .07); set(dol.gain, (kab ? 5 : 1) + ob * 3 + dg_, .1); set(g.gain, glos * lerp(P0.gl, P0.gg, sstep(.1, .8, ob)) * (POZ[n] || 1) * (.42 + .22 * w + ob * .5), .05); },
      stop() { if (koniec) return; koniec = true; set(g.gain, 0, .08); for (const p of [...P.map(q => q.s), o, sz, br]) p.stop(c.currentTime + .6); setTimeout(() => cb[2].disconnect(), 900); } };
  }
  /* elektryk: prawie cichy. Podstawą jest miękki szum przekładni i falownika przefiltrowany wokół obrotów wirnika, sam ton jest ledwo słyszalny
     i lekko drży; pod obciążeniem i przy odzyskiwaniu rośnie. Poniżej 30 km/h słychać spokojny szum ostrzegawczy na zewnątrz auta */
  function Elektryk(out, P0) {
    const g = zysk(0), cisza = filtr('lowpass', 2600), t = c.currentTime + .02; cisza.connect(g).connect(out);
    const pas = (q, za) => { const s = petla(szum, 0, 2), f = filtr('bandpass', 300, q), k = zysk(0); s.connect(f).connect(k).connect(cisza); s.start(t, za); return { s, f, k }; }, Z = [[2, 3, 0], [6, 9, .4], [9, 14, .9]].map(([k, q, za]) => ({ r: k, m: k === 2 ? 1.5 : 1, ...pas(q, za) })), A = [5, 7].map((q, i) => pas(q, .3 + i * .5));
    const ton = [6 * P0.r, P0.fal].map(k => { const o = c.createOscillator(), q = zysk(0); o.type = 'sine'; o.connect(q).connect(cisza); o.start(); return { r: k, o, q }; }), dr = c.createOscillator(), dg = zysk(7); dr.frequency.value = 5.3; dr.connect(dg); for (const x of ton) dg.connect(x.o.detune); dr.start(); let sila = 0;
    return { n: 'prad', set(rpm, ob, glos, kab, v = 0, odz = 0) { const h = Math.max(rpm, 1) / 60, cel = .12 + ob * .75 + odz * .45; sila += (cel - sila) * .08; const m = sila * sstep(150, 1500, rpm);
        for (const z of Z) { const f = clamp(h * z.r * P0.r, 60, 2400); set(z.f.frequency, f, .05); set(z.k.gain, m * z.m * sstep(50, 160, f) * (1 - .6 * sstep(900, 2200, f)), .08); }
        for (const x of ton) { const f = clamp(h * x.r, 40, 2100); set(x.o.frequency, f, .05); set(x.q.gain, .05 * P0.sila * m * sstep(90, 300, f) * (1 - .85 * sstep(700, 1900, f)), .1); }
        const a = sstep(9.5, 5.5, v) * sstep(.1, 1, v) * (kab ? .2 : 1) * (.5 + P0.szt); A.forEach((x, i) => { set(x.f.frequency, P0.ns * [1, 2.05][i] * (1 + v * .05), .1); set(x.k.gain, a * (i ? .5 : .8), .2); });
        set(cisza.frequency, kab ? 1100 : 2600, .1); set(g.gain, glos * .62 * lerp(P0.gl, P0.gg, ob), .06); },
      stop() { set(g.gain, 0, .08); const k = c.currentTime + .6; for (const x of [...Z, ...A]) x.s.stop(k); for (const x of ton) x.o.stop(k); dr.stop(k); setTimeout(() => g.disconnect(), 900); } };
  }
  const nowy = (n, out, P0) => { const e = n === 'prad' ? Elektryk(out, P0) : Spalinowy(n, out, P0); if (e) e.P = P0; return e; };

  /* efekty jednorazowe i ciągłe z jednego pliku */
  let ef = null; const ciag = {}; const czekaj = wczytaj('efekty').then(d => { ef = d; for (const n of ['droga', 'szuter', 'pisk', 'klakson', 'klakson2']) { const [t0, dl] = d.l[n], s = petla(d.buf, t0, dl), lp = filtr('lowpass', 9000), g = zysk(0); s.connect(lp).connect(g).connect(wyj); s.start(0, t0); ciag[n] = { s, lp, g }; } }).catch(() => { });
  const raz = (n, v = 1, rate = 1, out = wyj, za = 0) => { if (!ef) return false; const [t0, d] = ef.l[n], s = c.createBufferSource(), g = zysk(v); s.buffer = ef.buf; s.playbackRate.value = rate; s.connect(g).connect(out); s.start(c.currentTime + za, t0, d); return true; };
  const syk = (f, v, d, typ = 'highpass', za = 0) => { const s = c.createBufferSource(), b = filtr(typ, f), g = zysk(0), t = c.currentTime + za; s.buffer = szum; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(b).connect(g).connect(wyj); s.start(t, Math.random()); s.stop(t + d); };
  /* bruk: dudnienie w rytmie kostek; mokra jezdnia: syk wody spod kół; wsteczny: wycie prostych zębów */
  const podl = (() => { const s = petla(szum, 0, 2), f = filtr('bandpass', 130, .8), g = zysk(0), r = zysk(0), l = c.createOscillator(), w = petla(szum, 0, 2), wf = filtr('bandpass', 2600, .45), wg = zysk(0), o = c.createOscillator(), of = filtr('lowpass', 1400), og = zysk(0); l.type = 'triangle'; l.frequency.value = 20; l.connect(r).connect(g.gain); s.connect(f).connect(g).connect(wyj); w.connect(wf).connect(wg).connect(wyj); o.type = 'sawtooth'; o.connect(of).connect(og).connect(wyj); for (const q of [s, w, l, o]) q.start(); return { f, g, r, l, wf, wg, o, og }; })();
  const turbo = (() => { const o = c.createOscillator(), g = zysk(0); o.connect(g).connect(wyj); o.start(); return { o, g, p: 0 }; })();

  /* auta w ruchu: cztery najbliższe, każde z własnym silnikiem, kołami i efektem Dopplera */
  const M = Array.from({ length: 4 }, () => { const g = zysk(0), pan = c.createStereoPanner(), lp = filtr('lowpass', 8000), s = petla(szum, 0, 2), kf = filtr('bandpass', 650, .6), kg = zysk(0); s.connect(kf).connect(kg).connect(lp); lp.connect(g).connect(pan).connect(wyj); s.start(0, Math.random()); return { g, pan, lp, kf, kg, c: null, e: null, d: 0, r: 900, a: 0, v: 0 }; }); let wyb = 0;
  const L=[],odl2=new Float64Array(4);
  function ruch(o, dt) {
    const cx=o.cam.x,cz=o.cam.z;
    if((wyb-=dt)<0){
      wyb=.3;
      L.length=0;
      // Tylko cztery miejsca w mikserze. Bez sortowania i alokacji par dla całej ulicy.
      for(const k of o.cars){
        if(k.sunk)continue;
        const d=(k.x-cx)**2+(k.z-cz)**2;
        if(d>=4900||L.length===4&&d>=odl2[3])continue;
        let i=Math.min(L.length,3);
        while(i>0&&d<odl2[i-1]){L[i]=L[i-1];odl2[i]=odl2[i-1];i--;}
        L[i]=k;odl2[i]=d;
      }
      for (const m of M) if (m.c && !L.includes(m.c)) { m.c = null; m.e?.stop(); m.e = null; set(m.g.gain, 0, .1); } for (const k of L) if (!M.some(m => m.c === k)) { const m = M.find(m => !m.c); if (m) { m.c = k; m.d = Math.hypot(k.x - cx, k.z - cz); m.v = k.v; m.a = 0; m.t = 0; } } }
    for (const m of M) { const k = m.c; if (!k) continue; k.wi ??= losWersja(k.t, Math.random()); const n = (k.wi ? wersja(k.t, k.wi) : SPECS[k.t])?.hyb && Math.abs(k.v) < 13 ? 'prad' : rodzina(k.t === 'ombi' ? 'kombi' : k.t, WER[k.t]?.[k.wi - 1]?.[4] || (k.t==='mondeo5'||k.t==='wrxsti'?SPECS[k.t]?.snd:undefined)); m.e ||= nowy(n, m.lp, profil(k.t, k.wi ? WER[k.t]?.[k.wi - 1]?.[0] || '' : SPECS[k.t]?.d || '', n)); const dx = k.x - cx, dz = k.z - cz, d = Math.hypot(dx, dz), vr = clamp((d - m.d) / Math.max(dt, .005), -45, 45); m.vr = damp(m.vr || 0, vr, 8, dt); m.d = d; const v = Math.abs(k.v), a = (v - m.v) / Math.max(dt, .005); m.v = v; m.a = damp(m.a, a, 5, dt);
      const kmh = v * 3.6, big = n === 'ciezki' || n === 'traktor', red = big ? 1750 : n === 'diesel' || n === 'v6d' ? 2700 : 3600, idle = big ? 620 : 850; let i = 0; while (i < PASY.length - 1 && kmh > PASY[i]) i++; const lo = i ? PASY[i - 1] : 0, w = (kmh - lo) / (PASY[i] - lo), cel = n === 'prad' ? kmh * 72 : kmh < 3 ? idle : lerp(i ? red * .55 : idle, red, w); m.r = damp(m.r, cel, 7, dt); const dop = 340 / (340 + m.vr);
      m.e?.set(m.r * dop * (.965 + ((k.nr ||= Math.random()) * 7.3 % 1) * .07), k.off ? 0 : clamp(.18 + m.a * .35, .05, 1), k.zal ? 0 : 1, false, v); const p = (dx * Math.cos(o.yaw) - dz * Math.sin(o.yaw)) / Math.max(d, 3); set(m.pan.pan, clamp(p, -1, 1) * .8, .06); set(m.g.gain, (o.kab ? .42 : .95) / (1 + (d / 7) ** 1.7) * sstep(70, 50, d), .06); set(m.lp.frequency, (o.kab ? 900 : 9000) / (1 + d / 45), .1); set(m.kf.frequency, (650 + v * 28 + o.wet * 1500) * dop, .08); set(m.kg.gain, clamp(v / 16, 0, 1.3) * (big ? .5 : .3) * (1 + o.wet * .9), .08); }
  }

  let me = null, hev = null, klucz = '', gra = false, kreci = false, pt = 0, pobud = 0, cof = 0, stal = 0, wstecz = null, prR = null, prG = 0, wyp = 0, odt = 0, ods = false, odp = 0, bsh = 0, szg = 0, puscil = true;
  /* strzał z wydechu: głuche tąpnięcie, trzask i pogłos; zapamiętuje chwilę błysku płomienia */
  const TR = [.35, 1, 1.35], bly = []; function bum(sila, za = 0, kab = false) { const v = clamp(sila, .05, 1) * (kab ? .45 : 1), t = c.currentTime + za, q = c.createOscillator(), g = zysk(0); q.frequency.setValueAtTime(150 + Math.random() * 60, t); q.frequency.exponentialRampToValueAtTime(48, t + .07); g.gain.setValueAtTime(.55 * v, t); g.gain.exponentialRampToValueAtTime(.001, t + .11); q.connect(g).connect(wyj); q.start(t); q.stop(t + .13); syk(480 + Math.random() * 420, .62 * v, .055, 'lowpass', za); syk(1700 + Math.random() * 900, .26 * v, .028, 'bandpass', za); syk(900, .07 * v, .20, 'bandpass', za + .03); bly.push([t, clamp(sila, 0, 1)]); if (bly.length > 12) bly.shift(); }
  const blysk = () => { let m = 0; const t = c.currentTime; for (const [a, s] of bly) if (t >= a && t < a + .075) m = Math.max(m, s * (1 - (t - a) / .075 * .6)); return m; };
  return { blysk, bum, profil, nowy, raz, ciag, gotowe: czekaj, bank, stan: () => ({ me: me?.n || null, barwa:me?.id, ef: !!ef, ruch: M.filter(m => m.e).map(m => m.e.n) }),
    update(o, dt) {
      const sp = o.sp, n = sp ? rodzina(o.typ, sp.snd) : '', op = sp?.d || '', k = n && o.typ + n + op; if (k !== klucz) { klucz = k; me?.stop(); me = null; gra = false; pobud = 0; prR = null; odp = 0; szg=prG=wyp=bsh=pt=0;puscil=true;odt=0;ods=false; }
      if (odNowa) { odNowa = false; me?.stop(); me = null; }
      if (sp && !me) {
        const id=odmiana(o.typ,op),P=profil(o.typ,op,n);
        me=id?nagranie(c,wyj,szum,id,n,P,sp,bank):nowy(n,wyj,P);
      }
      const on = !!sp && o.engine; gra = on; if (sp && o.roz > 0 && !kreci) { kreci = true; if (n !== 'prad') raz(n === 'diesel' || n === 'v6d' || n === 'ciezki' || n === 'traktor' ? 'rozruch' : 'rozruch_b', o.kab ? .5 : .7, n === 'ciezki' ? .72 : n === 'maluch' ? 1.15 : 1); if (o.roz > 1.2) setTimeout(() => raz('rozruch', .6, .93), 850); } else if (!(o.roz > 0)) kreci = false;
      const thr = o.shift > .02 ? Math.min(o.thr, .06) : o.thr, odz = n === 'prad' ? clamp(-(o.ekw || 0) / 70, 0, 1) * 1.3 * sstep(1, 5, o.speed) : 0, tc = clamp(dt * .55, .012, .05);
      /* słuch łapie opóźnienie szybciej niż wzrok: obroty i gaz są podawane z niewielkim wyprzedzeniem, a wygładzanie zależy od długości klatki, więc przy spadku płynności dźwięk nie schodkuje */
      const dr = clamp((o.rpm - (prR ?? o.rpm)) / Math.max(dt, .004), -9000, 9000), dg = clamp((o.thr - prG) / Math.max(dt, .004), -8, 8); prR = o.rpm; prG = o.thr; wyp = damp(wyp, dr, 18, dt); const rm = Math.max(o.rpm + wyp * .024, 60) * (1 + Math.sin(o.t * 2.1) * .004 + Math.sin(o.t * 5.3) * .003), thr2 = clamp(thr + dg * .035, 0, 1), PP = me?.P;
      const odc = on && sp && !sp.elek && !sp.big && o.rpm > sp.red * .985 && o.thr > .75; if (odc) { odt += dt; if (odt > .07) { odt = 0; ods = !ods; if (ods && PP?.strz > .4 && Math.random() < PP.strz * .7) bum(.55 * PP.strz, 0, o.kab); } } else { ods = false; odt = 0; }
      /* hybryda: na prądzie słychać tylko napęd elektryczny i szum ostrzegawczy, a przy pracującym silniku cichy świst w tle */ if (sp?.hyb) { hev ||= nowy('prad', wyj, profil('elektryk', '', 'prad')); hev.set(o.speed * 3.6 * 78, clamp(Math.max(0, o.ekw) / sp.hyb.kw, 0, 1) * .85, o.gotowa ? (o.kab ? .5 : .7) * (o.ev ? 1 : .45) * (o.odl ?? 1) : 0, o.kab, o.speed, clamp(-o.ekw / sp.hyb.kw, 0, 1) * 1.3 * sstep(1, 5, o.speed)); } else if (hev) { hev.stop(); hev = null; }
      me?.set(rm, ods ? 0 : sp.hyb ? .12 + .88 * clamp(o.ice / sp.hyb.ice, 0, 1) : thr2, on ? (o.kab ? .62 : .8) * /* w hybrydzie silnik wchodzi i cichnie razem z obrotami */ (sp.hyb ? .8 * sstep(450, sp.idle * 1.1, o.rpm) : 1) * (ods ? .45 : 1) * (o.odl ?? 1) : 0, o.kab, o.speed, odz, tc, o, dt);
      /* turbo: gwizd rośnie z doładowaniem, po ujęciu gazu syczy; w usportowionych strzela z wydechu */
      if (me?.id) {
        set(turbo.g.gain,0);
        if(on && PP.strz && o.shift>.02 && bsh<=.02 && o.gear>1 && o.rpm>sp.red*.65 && pt>.6)
          bum(me.id==='s208'?.26:.17,.028,o.kab);
        bsh=o.shift;pt=damp(pt,o.thr,7,dt);
      } else if (sp) { const doł = !!sp.turbo, w = clamp(o.rpm / sp.red, 0, 1); pobud = damp(pobud, doł && on ? thr * sstep(.2, .55, w) : 0, thr > .3 ? 2.2 : 7, dt); const sw = PP?.sw || 0, gl = PP?.strz > .3 && doł; set(turbo.o.frequency, (PP?.swf || 2600) + pobud * (PP?.swf || 2600) * 1.9, .05); set(turbo.g.gain, pobud * .0055 * sw * (o.kab ? .7 : 1), .05); szg = Math.max(o.thr, damp(szg, 0, 1.4, dt)); if (o.thr > .5) puscil = false; /* chwila odpuszczenia gazu po mocnym przyspieszaniu */ if (!puscil && szg > .55 && o.thr < .22 && on) { puscil = true; pobud = Math.max(pobud, szg * sstep(.2, .55, w) * (doł ? .9 : 0)); if (doł && pobud > .45) { syk((PP?.swf || 2600) * .95, (gl ? .11 : .045) * (.6 + sw * .5) * pobud, gl ? .42 : .22, 'bandpass'); if (n === 'evo' || n === 'b4') for (let i = 0; i < 4; i++) syk(1500 - i * 130, .10 * pobud, .045, 'bandpass', .05 + i * .055); } if (PP?.strz && w > .5) { const s = PP.strz * TR[o.tryb ?? 1]; odp = .5 + 1.4 * s; if (Math.random() < .25 + s * .7) for (let i = 0; i < 1 + Math.random() * 3.4 * s; i++) bum((.5 + Math.random() * .5) * s, .06 + i * .085 + Math.random() * .05, o.kab); } }
        /* hamowanie silnikiem: rzadkie trzaski, w V8 gęsty cichy bulgot; zmiana biegu na pełnym gazie: jeden mocny strzał */
        if (PP?.strz && on) { const s = PP.strz * TR[o.tryb ?? 1]; odp = Math.max(0, odp - dt); if (odp > 0 && o.thr < .1 && w > .3 && w < .9 && Math.random() < dt * (n === 'v8' ? 11 : 6.5) * s) bum((n === 'v8' ? .22 : .34) * (.6 + Math.random() * .7), 0, o.kab); if (o.shift > .02 && !(bsh > .02) && o.gear > 1 && szg > .7 && w > .45 && Math.random() < s) bum(.85 * s, .03, o.kab); } bsh = o.shift; pt = damp(pt, o.thr, o.thr < pt ? 9 : 5, dt); } else set(turbo.g.gain, 0);
      /* powietrze z hamulców i brzęczyk cofania dużych pojazdów */
      if (sp?.big && !sp.light) { if (o.speed > 2) stal = 1; else if (stal && o.speed < .15) { stal = 0; raz('para', .5, .95 + Math.random() * .1); } } else stal = 0; const cofa = on && sp?.big && o.gear < 0 && o.speed > .2; cof = cofa ? cof + dt : 0; if (cofa && !wstecz) { const q = c.createOscillator(), g = zysk(0); q.type = 'square'; q.frequency.value = 1180; const f = filtr('lowpass', 2600); q.connect(f).connect(g).connect(wyj); q.start(); wstecz = { q, g }; } if (wstecz) set(wstecz.g.gain, cofa && cof % 1 < .5 ? .035 : 0, .008);
      { const v = o.speed, b = sp && o.bruk ? clamp(v / 14, 0, 1) * (o.kab ? .26 : .17) : 0; set(podl.g.gain, b, .1); set(podl.r.gain, b * .7, .1); set(podl.l.frequency, clamp(v / .22, 6, 75), .1); set(podl.f.frequency, 90 + v * 7, .1); set(podl.wg.gain, sp ? clamp(v / 24, 0, 1.2) * (o.wet || 0) * (o.kab ? .035 : .075) : 0, .15); set(podl.wf.frequency, 1500 + v * 45, .1); const wst = sp && on && o.wstecz && !sp.elek ? clamp(v / 5, 0, 1) : 0; set(podl.og.gain, wst * (o.kab ? .022 : .014), .08); set(podl.o.frequency, 90 + v * 62, .05); }
      if (ef) { const v = o.speed, C = ciag, kab = o.kab ? 1 : .55, l = o.loose; set(C.droga.g.gain, sp ? clamp(v / 34, 0, 1.15) ** 1.3 * .55 * kab * (1 - l * .6) : 0); set(C.droga.s.playbackRate, .75 + clamp(v / 55, 0, .6)); set(C.droga.lp.frequency, 700 + v * 60); set(C.szuter.g.gain, sp ? clamp(v / 9, 0, 1) * l * .55 + o.skid * l * .35 : 0); set(C.szuter.s.playbackRate, .8 + clamp(v / 40, 0, .5)); set(C.pisk.g.gain, sp ? clamp(o.skid * 1.15 - .08, 0, 1) * (1 - l) * (1 - .8 * o.wet) * (o.kab ? .45 : .7) : 0, .04); set(C.pisk.s.playbackRate, clamp((sp?.big ? .72 : .86) + v * .006 + o.skid * .06, .6, 1.25)); const h = o.horn ? .5 : 0, duzy = !!sp?.big; set(C.klakson.g.gain, duzy ? 0 : Math.max(h, (o.farHorn || 0) * 2.2), .012); set(C.klakson.s.playbackRate, sp ? n === 'maluch' ? 1.22 : 1 : 1.06); set(C.klakson2.g.gain, duzy ? h * 1.2 : 0, .012); set(C.klakson2.s.playbackRate, .62); }
      if (o.cars) ruch(o, Math.min(dt, .1)); } };
}
