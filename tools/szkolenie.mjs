// Czy lekcje da się zaliczyć: automat wykonuje ćwiczenia klawiszami, tak jak gracz. sh tools/stery.sh szkolenie.mjs
import { PUCHACZ as D } from '../src/lotnictwo/puchacz.js'; import { przygotuj, nowyStan, krok, KROK, katy, wywaz } from '../src/lotnictwo/platowiec.js'; import { Pilot } from '../src/lotnictwo/pilot.js'; import { klapka, naStart, trymNa } from '../src/lotnictwo/trymer.js'; import { clamp, doSwiata } from '../src/lotnictwo/wek.js'; import { Szkolenie, LEKCJE, INSTRUKCJA } from '../src/lotnictwo/szkolenie.js';
const geo = przygotuj(D); let bl = 0; const ok = (n, w, o) => { console.log(`${w ? 'ok  ' : 'BŁĄD'} ${n}: ${o}`); if (!w) bl++; };
ok('lekcje i instrukcja', LEKCJE.length === 11 && new Set(LEKCJE.map(l => l.id)).size === 11 && INSTRUKCJA().flatMap(x => x[1]).length > 30, `${LEKCJE.length} lekcji`);
/* pilot automat: trzyma prędkość V i przechył R klawiszami; f(t, c, szk) zwraca { V, R } albo gotowe klawisze */
function lec(id, f, T = 240, env = { powietrze: () => ({ w: [0, 0, 0], ro: 1.2 }), ziemia: () => 0 }) {
  const l = LEKCJE.find(q => q.id === id), S = nowyStan(geo, { v: l.start.v / 3.6, y: l.start.h, zal: l.zal, pitch: -.04 }), P = new Pilot(), w = {}, z = new Szkolenie(); P.proc = wywaz(D, l.zal).proc; P.zeruj(25, klapka(l.tr ?? naStart(l.zal))); P.kl = 1; z.zacznij(id); let n = 0, kr = null, c = null, i0 = 0; const per = .05;
  for (let t = 0, k = {}; t < T; t += KROK) {
    if ((n -= KROK) <= 0) { n = per; const q = katy(S.q), o = doSwiata(S.q, S.w); c = { ias: (w.ias || l.start.v / 3.6) * 3.6, wys: S.p[1], roll: q.roll * 57.3, pitch: q.pitch * 57.3, kula: clamp(-(w.nz || 0) * 9, -1, 1), obr: -o[1] * 57.3, sep: w.sep || 0, pr: clamp((1.2 - (w.ias || 25) / 17.9) / .2, 0, 1), sila: Math.abs(S.st.ster) * ((w.ias || 25) * 3.6 / 92) ** 2, rece: !!(k.ArrowUp || k.ArrowDown), ham: S.st.ham, ziemia: false, lina: false, v: 25, vy: S.v[1], te: w.wiatr?.[1] || 0, pas: { s: 0, b: 0 } };
      kr = z.krok(per, c); if (kr === 'porazka') return [z, t, z.porazka]; if (kr === 'koniec') return [z, t, '']; const a = f(t, c, z, S); if (a.V === undefined) k = a; else { k = { ...(a.k || {}) }; const e = clamp((c.ias - a.V) * .012, -.25, .25) - .05 - q.pitch - S.w[2] * .9; if (!a.wolne) { if (e > .05) k.ArrowDown = 1; else if (e < -.05) k.ArrowUp = 1; } const r = (a.R || 0) / 57.3 - q.roll - S.w[0] * .5; if (r > .07) k.ArrowRight = 1; else if (r < -.07) k.ArrowLeft = 1; } }
    const s = P.krok(KROK, k, null, S, w), st = { ...s }; if (!s.noga) st.kier = clamp((w.be || 0) * 2.2 + s.lotki * .34, -1, 1); krok(geo, S, st, env, KROK, w); }
  return [z, T, `utknął w kroku ${z.i + 1}: ${z.txt}`]; }
const pokaz = (n, [z, t, p]) => ok(n, !p && z.wynik, p || `${t.toFixed(0)} s, ${z.wynik.gw} gwiazdki, ${z.wynik.op || 'bez uwag'}`);
pokaz('stery', lec('stery', (t, c, z) => [{ V: 122 }, { V: 90 }, { V: 92, R: -30 }, { V: 92, R: 30 }, { V: 90 }, { V: 90, k: { KeyD: 1 } }, { V: 90 }][z.i]));
pokaz('trymer', lec('trymer', (t, c, z) => [{ V: 76 }, { V: 80, k: c.sila > .08 ? { KeyQ: t % 2 < .2 } : {} }, { V: 85, wolne: 1 }, { V: 112, k: { KeyQ: t % 4 < .2 } }][z.i]));
pokaz('zakręty', lec('zakrety', (t, c, z) => [{ V: 88, R: -32 }, { V: 88 }, { V: 88, R: 32 }, { V: 88 }][z.i]));
pokaz('hamulce', lec('hamulce', (t, c, z) => [{ V: 97, k: { KeyS: 1 } }, { V: 97, k: c.ham > .6 ? { KeyW: 1 } : {} }, { V: 97, k: { KeyW: 1 } }][z.i]));
pokaz('przeciągnięcie', lec('przeciagniecie', (t, c, z) => [{ V: 85 }, { ArrowDown: c.pitch < 14 }, { V: 92 }, { V: 85 }, c.pr > .45 || z.m.k.d ? { V: 95 } : { ArrowDown: c.pitch < 10 }][z.i]));
pokaz('korkociąg', lec('korkociag', (t, c, z, S) => [c.ias > 62 && !z.sp ? { ArrowDown: c.pitch < 12 } : (z.sp = 1, { ArrowDown: 1, ShiftLeft: 1, KeyD: 1 }), { KeyA: 1, ShiftLeft: 1, ArrowUp: (z.t2 = (z.t2 || 0) + .05) > 1 }, { V: 110 }][z.i]));
/* nieudana lekcja ma powód */ { const [, , p] = lec('hamulce', () => ({ KeyS: 1, ArrowUp: 1 })); ok('za nisko kończy ćwiczenie', /nisko/.test(p), p); }
console.log(bl ? `szkolenie: BŁĘDY ${bl}` : 'szkolenie: bez błędów'); process.exit(bl ? 1 : 0);
