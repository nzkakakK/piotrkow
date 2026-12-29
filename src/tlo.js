// Dźwięki miasta: tła z nagrań (CC0) mieszane według miejsca, pory, pogody i liczby ludzi wokół, do tego dzwony kościołów i psy
import { clamp } from './core.js';
const P = 'assets/tlo/', M = 16000; /* zapas po obu stronach pętli, w próbkach 32 kHz */
const ZASIEG = 170; /* m, dalej dzwonu nie słychać */
export function createTlo() {
  let c = null, wy, lp, dl = null, gl = 1; const L = {}, R = {}, stan = {}; let psy = 12, godz = -1, dz = [], cisza = 0;
  const wez = n => fetch(P + n + '.mp3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => c.decodeAudioData(b));
  /* nagranie wczytuje się dopiero, gdy pierwszy raz ma być słychać */
  const petla = n => { const q = L[n] = { g: c.createGain(), v: 0, ok: 0 }; q.g.gain.value = 0; q.g.connect(lp); wez(n).then(b => { const s = c.createBufferSource(), z = M / 32000, d = dl[n]; s.buffer = b; s.loop = true; s.loopStart = z; s.loopEnd = z + d; s.connect(q.g); s.start(0, z + Math.random() * d); q.ok = 1; }).catch(() => { q.ok = -1; }); return q; };
  const raz = async (n, v, pan, f = 6000, ile = 1) => { try { const b = R[n] ||= await wez(n), s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(), q = c.createBiquadFilter(); s.buffer = b; s.playbackRate.value = ile; g.gain.value = v; p.pan.value = clamp(pan, -.85, .85); q.frequency.value = f; s.connect(q).connect(g).connect(p).connect(lp); s.start(); } catch { /* bez tego dźwięku też się obejdzie */ } };
  return { stan, L, raz, glosnosc(v) { gl = v; if (wy) wy.gain.setTargetAtTime(v, c.currentTime, .1); },
    init(ctx, m) { if (c || !ctx) return; c = ctx; wy = c.createGain(); wy.gain.value = gl; lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 16000; lp.connect(wy).connect(m); fetch(P + 'spis.json').then(r => r.json()).then(j => { dl = j; }).catch(() => 0); },
    /* o: { h godzina, rain, snow, wind, m miejsce {h,d,z,t zieleń}, auta, ludzie obok, plac zabaw (0..1), wn: null|'dworzec'|'galeria'|'inne', kab w aucie, okno, v prędkość, x, z, yaw, kosc [[n,x,z]], y wysokość nad ziemią } */
    update(o, dt) {
      if (!c || !dl) return; const dzien = clamp((o.h - 4.2) / 1.2, 0, 1) * clamp((20.8 - o.h) / 1.3, 0, 1), swit = Math.exp(-((o.h - 5.4) ** 2) / 1.6), noc = 1 - dzien, sucho = 1 - clamp(o.rain * 1.6, 0, 1), cieplo = 1 - clamp(o.snow * 1.4, 0, 1), m = o.m, zew = o.wn ? .1 : 1, wys = clamp(1 - o.y / 220, 0, 1), ped = clamp(1 - o.v / 26, .15, 1);
      const cel = { ptaki: (dzien * (.5 + swit * .7) * (1 - m.h * .55) * (.45 + m.t * .55)) * sucho * (.35 + cieplo * .65), las: clamp(m.t * 1.5 - m.z * 1.6, 0, 1) * dzien * sucho * cieplo, swierszcze: clamp(noc * 1.2 - .2, 0, 1) * sucho * cieplo * clamp(1.15 - m.h - m.d * .4, .08, 1), osiedle: dzien * (.25 + m.z * .5) * clamp(.3 + o.auta * .6, 0, 1), noc: noc * (.3 + m.z * .55), tlum: clamp((o.ludzie - 5) / 16, 0, 1) * (.4 + m.h * .6), dzieci: o.plac * dzien * sucho * cieplo * clamp((o.h - 9) / 2, 0, 1), liscie: m.t * clamp(o.wind / 2.2, 0, 1) * cieplo * .8, dworzec: 0, galeria: 0 };
      for (const k in cel) cel[k] *= zew * wys * ped; if (o.wn === 'dworzec') cel.dworzec = .9 * clamp(.35 + dzien, 0, 1); if (o.wn === 'galeria') cel.galeria = .9 * (o.h > 8 && o.h < 21.5 ? 1 : .12);
      const t = c.currentTime; for (const k in cel) { const v = cel[k] < .02 ? 0 : cel[k], q = L[k] || (v && !L[k] ? petla(k) : null); stan[k] = v; if (q && Math.abs(q.v - v) > .008) { q.v = v; q.g.gain.setTargetAtTime(v, t, .9); } } lp.frequency.setTargetAtTime(o.kab ? 620 : 16000, t, .12); lp.Q.value = .3;
      /* dzwony: tylko na Anioł Pański (12:00 i 18:00), z jednego, najbliższego kościoła i tylko w jego okolicy. Godzina w grze trwa minutę, więc dodatkowo najwyżej raz na dziesięć minut */
      cisza -= dt; const g = Math.floor(o.h); if (g !== godz) { if (godz >= 0 && (g === 12 || g === 18) && !o.wn && cisza <= 0) { const n = o.kosc.map(k => [Math.hypot(k[1] - o.x, k[2] - o.z), k]).filter(q => q[0] < ZASIEG).sort((a, b) => a[0] - b[0])[0]; if (n) { dz.push([.3, n[1]]); cisza = 600; } } godz = g; }
      const pan = (x, z) => Math.sin(Math.atan2(-(z - o.z), x - o.x) - o.yaw) * -.8; for (let i = dz.length; i--;) if ((dz[i][0] -= dt) < 0) { const k = dz.splice(i, 1)[0][1], d = Math.hypot(k[1] - o.x, k[2] - o.z), b = clamp(1 - d / ZASIEG, 0, 1) ** 1.6; stan.dzwon = k[0]; if (b > .03) raz('dzwony', .3 * b, pan(k[1], k[2]), 1200 + 5000 * b); }
      if ((psy -= dt) < 0) { psy = (noc > .5 ? 16 : 34) + Math.random() * 40; const s = clamp(m.z * 1.2 - m.h - m.d * .5, 0, 1); if (!o.wn && Math.random() < s) { stan.pies = (stan.pies || 0) + 1; raz('pies' + (1 + Math.random() * 3 | 0), (.1 + Math.random() * .22) * ped, Math.random() * 1.6 - .8, 1400 + Math.random() * 2600, .9 + Math.random() * .25); } }
    } };
}
