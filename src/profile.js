// Charakter każdego silnika: układ zapłonów, rezonans wydechu, klekot, świst turbo, przełożenia elektryka i strzały z wydechu. Wynika z opisu silnika, rodziny i auta, więc dwa różne silniki nie brzmią tak samo
import { SPECS } from './physics.js';
import GL from './glosnosc.json'; // zmierzone poprawki głośności: spokojna jazda i pełny gaz
const los = (t, i) => { let h = 2166136261 ^ i * 16777619; for (const z of t) h = Math.imul(h ^ z.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
/* diesle: [wzór w opisie, klekot, jego barwa Hz, rezonans wydechu Hz, chrapliwość, świst turbo, wysokość nagrania] */
const DIES = [[/1\.9 TDI/, 1.15, 1720, 158, .42, 1.1, 1.05], [/1\.9 TD\b/, 1.3, 1480, 150, .55, .5, .98], [/1\.9 dCi/, .85, 2150, 146, .34, 1.25, 1.02], [/3\.0 TDI/, .35, 1250, 92, .22, .7, 1], [/2\.0 TDI/, .62, 1540, 134, .28, .9, 1.0], [/1\.5 dCi/, .78, 2450, 182, .25, 1.0, 1.07], [/2\.0 dCi/, .48, 1360, 124, .24, 1.15, .97], [/2\.3 dCi/, .74, 1130, 98, .40, 1.3, .92], [/2\.3 HPI/, .95, 1010, 104, .5, .8, .9], [/3\.0 HPT/, .85, 900, 78, .55, 1.4, .86], [/2\.8 TD/, 1.4, 1180, 95, .7, .7, .88], [/D-4D/, 1.05, 1280, 108, .52, .8, .94], [/TDCi|HDi/, .55, 1980, 152, .22, .95, 1.03], [/CDI|2\.2 d/, .88, 1330, 118, .34, .75, .96], [/TD4|2\.0 D|2\.0d/, .52, 1620, 127, .26, .9, .99], [/R6 d/, .32, 1190, 96, .2, .8, 1], [/V6 d/, .36, 1080, 88, .22, .7, 1]];
/* elektryki: [auto, przełożenie, wysoki ton falownika, siła wycia, sztuczny dźwięk ruszania] */
const PRAD = { model3: [1.08, 9.3, 1.15, 0], modelsp: [1.22, 11.5, 1.5, 0], elektryk: [1.02, 8.7, 1.05, 0], taxiE: [1.02, 8.7, .9, 0], cybert: [.72, 6.6, 1.45, .3], ioniq5: [.92, 7.6, .85, .8], miejskiE: [1.25, 12.4, .8, .5], hatchE: [.98, 10.1, .75, .7], suvE: [.84, 8.1, .95, .6], kombiE: [.88, 9.0, .8, .4], kurierE: [1.12, 6.9, 1.25, .5], kona: [1.18, 10.8, .8, .6], p208: [1.3, 12.0, .75, .5] };
/* cylindry i nierówność zapłonów: harmoniczna cyklu (dwa obroty wału) -> siła */
const UKL = { 3: { 3: 1, 6: .55, 9: .30, 1.5: .1, 4: .10, 2: .16, 12: .16 }, 4: { 4: 1, 8: .5, 12: .24, 2: .12, 6: .10, 16: .12 }, b4: { 4: .9, 2: .72, 6: .48, 1: .34, 3: .30, 5: .26, 8: .36, 10: .2, 12: .16 }, 6: { 6: 1, 12: .42, 18: .2, 3: .10, 9: .08 }, v6: { 6: 1, 12: .4, 3: .34, 9: .22, 18: .16, 4: .08 }, 8: { 8: 1, 4: .52, 3: .24, 5: .28, 6: .22, 12: .3, 16: .34, 7: .16, 10: .12, 2: .14 }, v8t: { 8: 1, 16: .4, 4: .34, 12: .24, 6: .12, 24: .14 }, 2: { 2: 1, 4: .6, 6: .34, 8: .2, 1: .16, 3: .12 } };
const PAM = new Map();
export function profil(typ, opis, n) {
  const kl = typ + '|' + opis + '|' + n; if (PAM.has(kl)) return PAM.get(kl); const h = i => los(kl, i), w = (a, b, i) => a + (b - a) * h(i), poj = +(opis.match(/(\d\.\d)/) || [])[1] || { r3: 1.1, v6: 3, v6d: 3, v8: 5, r6: 3, ciezki: 7, traktor: 3, maluch: .65, klasyk: 1.5 }[n] || 1.6, km = +(opis.match(/(\d+) KM/) || [])[1] || 100, S = SPECS[typ] || {};
  let p; if (n === 'prad') { const e = PRAD[typ] || [w(.8, 1.3, 1), w(7, 12, 2), w(.7, 1.3, 3), h(4)]; p = { r: e[0] * w(.91, 1.09, 6), fal: e[1] * w(.86, 1.14, 7), sila: e[2] * (.8 + km / 900), szt: e[3], ns: w(170, 330, 5) }; }
  else { const d = ['diesel', 'v6d', 'ciezki', 'traktor'].includes(n), D = d && DIES.find(q => q[0].test(opis)), cyl = n === 'b4' ? 'b4' : n === 'v8' ? /Biturbo/.test(opis) ? 'v8t' : 8 : n === 'v6' ? 'v6' : n === 'v6d' || n === 'r6' || n === 'ciezki' ? 6 : n === 'r3' ? 3 : n === 'maluch' ? 2 : 4, moc = km / poj, sport = !d && (moc > 105 || ['v8', 'r6', 'b4', 'evo', 'turbo'].includes(n)) ? Math.min(1, .25 + moc / 190) : 0;
    p = { cyl, d, kle: D ? D[1] : d ? w(.6, 1, 1) : 0, klf: D ? D[2] : w(1100, 2200, 2), f1: D ? D[3] : Math.max(62, (n === 'maluch' ? 260 : 205) - poj * 21 + w(-16, 16, 3)), chr: D ? D[4] : n === 'b4' ? .5 : n === 'evo' ? .42 : n === 'v8' ? .4 : n === 'maluch' ? .6 : w(.10, .32, 4), sw: D ? D[5] : n === 'evo' ? 2.4 : n === 'b4' && /Turbo/.test(opis) ? 1.9 : /[Tt]urbo|TSI|TFSI|TCe|GDI|THP/.test(opis) ? w(.6, 1.2, 5) : 0, swf: w(2100, 3400, 6), mn: (D ? D[6] : 1) * w(.955, 1.045, 7), b1: [w(210, 420, 13), w(-8, 8, 14)], b2: [w(520, 1100, 15), w(-8, 8, 16)], b3: [w(1500, 3200, 17), w(-9, 7, 18)], f2: w(380, 760, 8) * (d ? .8 : 1) * (n === 'b4' ? .72 : 1), q2: w(1.1, 2.6, 9), dolot: d ? .1 : w(.18, .4, 10) + sport * .35, dolf: w(700, 1500, 11), bf: w(.86, 1.16, 12), wyd: (d ? .34 : .5) + sport * .45, sport };
    /* strzały: 0 brak; turbo rajdowe najmocniej, wolnossące V8 bulgocze przy hamowaniu silnikiem */
    p.strz = n === 'evo' ? 1 : n === 'b4' && /Turbo/.test(opis) ? .9 : n === 'turbo' ? Math.min(.85, .25 + moc / 260) : n === 'r6' ? .75 : n === 'v8' ? /Biturbo/.test(opis) ? .7 : .55 : n === 'v12' ? .5 : n === 'klasyk' || n === 'maluch' ? .3 : 0; if (/ RS|ST,|STI|FQ/.test(opis)) p.strz = Math.max(p.strz, .8); }
  // Zostaw częstotliwość zapłonów i dobór nagrania faktycznej wersji.
  if(typ==='wrxsti' && n==='b4'){
    const s208=opis.includes('S208');
    Object.assign(p,{f1:s208?132:107,f2:s208?416:335,q2:1.68,chr:.57,
      sw:1.68,swf:s208?2670:2290,wyd:1.02,dolot:.74,dolf:894,
      b1:[241,2.4],b2:[714,-2.5],b3:[2210,1.1],strz:.58});
  }else if(typ==='mondeo5' && n!=='prad'){
    Object.assign(p,{f1:p.d?146:162,f2:484,q2:1.2,chr:.19,kle:p.d?.46:0,
      sw:.67,swf:2130,wyd:p.d?.29:.43,dolot:p.d?.12:.29,
      b1:[306,1],b2:[940,-2.2],b3:[2600,-3],strz:0});
  }
  { const G = GL[typ + '#' + opis]; p.gl = G ? G[0] / 100 : 1; p.gg = G ? G[1] / 100 : 1; } if(typ==='wrxsti'){p.gl*=.81;p.gg*=.77;}
  p.klucz = kl; PAM.set(kl, p); return p;
}
export { UKL };
