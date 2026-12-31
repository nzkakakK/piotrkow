// Opony i nawierzchnie: ile koło ma przyczepności w tej chwili i jak ją traci. Nic tu nie działa skokowo: nawierzchnia, grubość wody, prędkość, bieżnik, mieszanka, temperatura i nacisk mnożą się płynnie
import { clamp, lerp, sstep } from './core.js';
/* sposób prowadzenia wybierany w ustawieniach: 0 wspomagany, 1 wyważony, 2 symulacja. mu: mnożnik przyczepności, kontra: ile kontry dokłada za gracza, stab: dodatkowe uspokajanie nadwozia, zapas: ile ponad granicę opon wolno skręcić */
export const JAZDA = { m: 1 }, TRYBY = [{ mu: 1.3, kontra: .85, stab: 1, zapas: 1 }, { mu: 1.12, kontra: .5, stab: .22, zapas: 1.2 }, { mu: 1, kontra: .12, stab: 0, zapas: 2.4 }];
/* nawierzchnie: mu szczyt przyczepności na sucho, sl ile z niej zostaje przy pełnym poślizgu, wo strata na wodzie, dr głębokość faktury odprowadzającej wodę [mm], lu sypkość 0..1. gr i le tylko w ośrodku: opór wbijania się koła w głęboki grunt (część nacisku) i lepkość rosnąca z prędkością */
const N = (mu, sl, wo, dr, lu = 0, gr = 0, le = 0) => ({ mu, sl, wo, dr, lu, gr, le });
export const NAW = [N(1, .78, .22, .9), N(.98, .77, .24, .6), N(.97, .77, .25, .7), N(.97, .77, .25, .7), N(.96, .76, .28, .5), N(.96, .76, .28, .5), N(.97, .77, .25, .6), N(.76, .95, .08, 3, 1), N(.45, .85, .2, .1), N(.7, .92, .4, 1, 1), N(.9, .78, .3, .8), N(.7, .95, .12, 3, 1), N(.68, .95, .15, 3, 1), N(.72, .9, .38, 1, 1), N(.5, .9, .3, 1, 1), N(.93, .78, .27, .7),
  /* ośrodek doskonalenia: 16 mata poślizgowa z żywicy, 17 płyta bazaltowa (jak lód), 18 wygładzony asfalt, 19 asfalt torowy, 20 szuter */
  N(.62, .82, .56, .05), N(.42, .86, .68, .02), N(.86, .76, .42, .15), N(1.05, .8, .18, 1.2), N(.66, 1, .06, 4, 1),
  /* 21 głęboki żwir w pułapce, 22 głębokie błoto, 23 stal rampy */ N(.55, 1, .04, 5, 1, .27, .002), N(.46, .95, .1, 1, 1, .085, .011), N(.8, .8, .4, .3)];
/* rodzaje opon: su sucho, mo mokro, sn śnieg, t najlepsza temperatura [°C], tr głębokość bieżnika 0..1, sz sztywność */
export const OPONY = { cal: { n: 'Całoroczne', su: 1, mo: 1, sn: 1, t: 55, tr: 1, sz: 1 }, lato: { n: 'Letnie', su: 1.05, mo: 1.03, sn: .55, t: 68, tr: 1, sz: 1.08 }, zima: { n: 'Zimowe', su: .93, mo: .96, sn: 1.25, t: 38, tr: 1.12, sz: .88 }, sport: { n: 'Sportowe', su: 1.13, mo: .95, sn: .4, t: 82, tr: .72, sz: 1.22 }, stare: { n: 'Zużyte', su: .97, mo: .78, sn: .45, t: 55, tr: .32, sz: 1.05 } };
/* kształt krzywej opony: rośnie do szczytu przy s = 1 i łagodnie opada do części sl. Zwraca [siła, nachylenie] */
const KSZ = new Map(), ksz = sl => { const k = Math.round(sl * 50); let q = KSZ.get(k); if (!q) { const C = 2 - 2 / Math.PI * Math.asin(Math.min(.98, k / 50)); KSZ.set(k, q = [C, Math.tan(Math.PI / 2 / C)]); } return q; };
const WYN = [0, 0]; export function krzywa(s, sl) { const [C, B] = ksz(sl), a = C * Math.atan(B * s); WYN[0] = Math.sin(a); WYN[1] = Math.max(0, Math.cos(a) * C * B / (1 + B * B * s * s)); return WYN; }
/* przyczepność koła w: nawierzchnia id, film wody mm, prędkość v, śnieg 0..1, opona o. Zapisuje w.mu, w.sl, w.kp i w.ap (poślizg wzdłużny i boczny, przy którym trzyma najmocniej) */
export function przyczepnosc(w, id, mm, v, snieg, o, x, z, tlo) {
  const q = NAW[id] || NAW[0], m = 1 - Math.exp(-mm / .2), nad = Math.max(0, mm - q.dr * .35);
  /* klin wodny: im więcej wody ponad fakturą i im płytszy bieżnik, tym wcześniej koło wypływa */
  const vk = 25 * Math.sqrt(o.tr) * (1 + 1.1 * Math.exp(-nad / 1.4)), kl = sstep(vk * .72, vk * 1.3, v) * sstep(.1, 1.2, nad); w.klin = kl;
  let mu = q.mu * lerp(o.su, o.mo, m) * (1 - q.wo * m) * (1 - .0042 * v * m) * (1 - .86 * kl), sl = lerp(q.sl, Math.min(q.sl, .7), m * (1 - q.lu)), lu = q.lu;
  if (snieg > 0 && id < 16) { const s = snieg * (1 - .25 * m); mu = lerp(mu, Math.min(mu, .36 * o.sn), s); sl = lerp(sl, .88, s); lu = Math.max(lu, s * .55); }
  /* temperatura gumy: zimna i przegrzana trzymają słabiej; na sypkim i na wodzie znaczy to mało */
  const d = (w.T - o.t) / (w.T > o.t ? 62 : 75), te = 1 - .13 * Math.min(1.6, d * d) * (1 - m * .6) * (1 - lu);
  /* drobne różnice wzdłuż drogi: łaty, kurz, wyjeżdżone koleiny */
  const nier = 1 + .022 * Math.sin(x * .91 + z * .37) * Math.sin(z * 1.13 - x * .21) + .014 * Math.sin(x * 4.3 - z * 3.1);
  w.mu = Math.max(.03, mu * te * nier * tlo); w.sl = sl; w.lu = lu; w.mm = mm; w.gr = q.gr; w.le = q.le;
  /* mało przyczepności to także mały poślizg, przy którym opona już puszcza; na sypkim odwrotnie, koło musi się wkopać */
  const g = .38 + .62 * Math.min(1.1, w.mu); w.kp = lerp(.1 * g, .22, lu) / o.sz; w.ap = lerp(.14 * g, .25, lu) / o.sz;
}
/* ciepło: tarcie w poślizgu grzeje gumę, pęd powietrza i woda chłodzą */
export function grzej(w, moc, v, tlo, h) { w.T = clamp(w.T + (moc * .5 / 5200 - (w.T - tlo) * (.012 + .0007 * v + .02 * Math.min(1, w.mm || 0))) * h, -10, 160); }
/* tarcze: hamowanie je grzeje, od ok. 420°C klocki słabną */
export function tarcza(w, moc, v, C, h) { w.Tb = clamp(w.Tb + (moc / C - (w.Tb - 20) * (.006 + .0009 * v)) * h, 20, 900); return 1 - .42 * sstep(420, 780, w.Tb); }
