// Egzamin praktyczny WORD: kategorie, zadania na placu, nadzór nad jazdą w mieście i arkusz. Czysta logika, bez grafiki
import { clamp, wrap } from './core.js';
import { SPECS } from './physics.js';
import { PASY, GORKA, MIEJSCA, SLUPKI, doL, kurs, naPasie, wPasie } from './wordPlan.js';
/* ---------- kategorie ---------- */
/* v: typ auta, przy: przyczepa [połowa długości, połowa szerokości, odległość osi od haka, haka od środka auta, masa], pas: gdzie jazda po łuku */
export const KATEGORIE = {
  B: { n: 'B', o: 'samochód osobowy do 3,5 t', v: 'elka', pas: ['a', 'b', 'c', 'd'], par: ['prost', 'skos', 'rown'], cena: 200, km: 3.2 },
  BE: { n: 'B+E', o: 'auto osobowe z przyczepą', v: 'hilux', przy: { t: 'lekka', hl: 2.15, hw: .95, os: 3.35, hak: 2.75, m: 900 }, pas: ['e'], par: ['duze'], cena: 245, km: 2.6 },
  C: { n: 'C', o: 'samochód ciężarowy powyżej 3,5 t', v: 'egzC', pas: ['e'], par: ['duze'], cena: 250, km: 3 },
  CE: { n: 'C+E', o: 'ciągnik siodłowy z naczepą', v: 'egzCE', przy: { t: 'naczepa', hl: 6.8, hw: 1.27, os: 7.9, hak: 1.95, m: 9000 }, pas: ['f'], par: ['zestaw'], cena: 280, km: 3 },
  D: { n: 'D', o: 'autobus', v: 'autobus', pas: ['e'], par: ['duze'], cena: 250, km: 3 },
  T: { n: 'T', o: 'ciągnik rolniczy z przyczepą', v: 'traktor', przy: { t: 'rolnicza', hl: 2.3, hw: 1.05, os: 3.6, hak: 1.55, m: 2200 }, pas: ['e'], par: ['duze'], cena: 200, km: 2 },
};
/* auta egzaminacyjne, których nie ma w menu: solówka i ciągnik siodłowy na fizyce ciężarówki */
export function specEgz(kat) { const K = KATEGORIE[kat]; let S = SPECS[K.v] || SPECS.ciezarowka; if (K.v === 'egzC') S = { ...S, n: 'Ciężarówka egzaminacyjna', d: 'kat. C', wlasny: 'C', bazowy: 'ciezarowka' }; if (K.v === 'egzCE') S = { ...S, n: 'Zestaw egzaminacyjny', d: 'kat. C+E', wlasny: 'CE', bazowy: 'ciezarowka', hl: 3.05, wb: 3.7, m: 7800, iz: 26000, pw: S.pw * 1.75, eye: [1.95, 2.3, -.6] }; if (K.przy) S = { ...S, m: S.m + K.przy.m, brake: (S.brake || 0) * (1 + K.przy.m / S.m) }; return S; }
/* ---------- przyczepa: oś nie ślizga się na boki, więc zestaw ścina zakręty, a przy cofaniu się łamie jak prawdziwy ---------- */
export function przyczepa(K, c) { const q = { ...K, x: 0, z: 0, yaw: c.yaw, kat: 0, zlam: 0 }, hak = () => [c.x - Math.cos(c.yaw) * K.hak, c.z + Math.sin(c.yaw) * K.hak];
  const ustaw = (a, h) => { q.yaw = a; q.ax = h[0] - Math.cos(a) * K.os; q.az = h[1] + Math.sin(a) * K.os; const s = K.t === 'naczepa' ? 5.3 : K.os; q.x = h[0] - Math.cos(a) * s; q.z = h[1] + Math.sin(a) * s; };
  q.zeruj = () => { ustaw(c.yaw, hak()); q.kat = 0; q.zlam = 0; };
  q.ruch = () => { const h = hak(), a = Math.atan2(-(h[1] - q.az), h[0] - q.ax), k = wrap(c.yaw - a), M = K.t === 'naczepa' ? 1.25 : 1; q.zlam = Math.abs(k) > M ? 1 : 0; q.kat = clamp(k, -M, M); if (q.zlam && c.u < -.05) c.u *= .6; ustaw(c.yaw - q.kat, h); };
  q.rogi = () => rogi(q.x, q.z, q.yaw, q.hl, q.hw); q.kola = () => [-1, 1].map(s => [q.ax + Math.sin(q.yaw) * s * (q.hw - .15), q.az + Math.cos(q.yaw) * s * (q.hw - .15)]); q.zeruj(); return q; }
export const rogi = (x, z, a, hl, hw) => { const c = Math.cos(a), s = Math.sin(a); return [[hl, -hw], [hl, hw], [-hl, hw], [-hl, -hw]].map(([p, q]) => [x + c * p + s * q, z - s * p + c * q]); };
const wPros = (m, u, v, t = 0) => { const [a, b] = m.k, d = (u - m.u) * a + (v - m.v) * b, e = -(u - m.u) * b + (v - m.v) * a; return Math.abs(d) < m.l / 2 + t && Math.abs(e) < m.w / 2 + t; };
export const losuj = (l, los) => l[los() * l.length | 0];

/* ---------- plac ---------- */
export const ZADANIA = { przygot: 'Przygotowanie do jazdy', luk: 'Jazda pasem do przodu i do tyłu', gorka: 'Ruszanie na wzniesieniu', park: 'Parkowanie', miasto: 'Jazda w ruchu drogowym' };
/* wiersze arkusza dla zadań na placu: odhaczane po kolei, błąd trafia w wiersz, na którym powstał */
export const KROKI = { przygot: ['Fotel, zagłówek, lusterka, pasy', 'Światła i sygnały', 'Stan techniczny pojazdu'], luk: ['Jazda pasem do przodu', 'Zatrzymanie w polu końcowym', 'Jazda pasem do tyłu', 'Zatrzymanie w polu początkowym'], gorka: ['Zatrzymanie na wzniesieniu', 'Ruszenie bez cofnięcia'], park: ['Wjazd na stanowisko', 'Ustawienie pojazdu'] };
/* światła, które egzaminator każe włączyć: [polecenie, warunek na stan lt, podpowiedź] */
export const SWIATLA = [['Proszę włączyć światła mijania', s => s.mij && !s.dro, 'klawisz L'], ['Proszę włączyć światła drogowe', s => s.dro, 'klawisz Q'], ['Proszę włączyć światła awaryjne', s => s.awar, 'klawisz V'], ['Proszę włączyć lewy kierunkowskaz', s => s.l && !s.awar, 'klawisz Z'], ['Proszę włączyć prawy kierunkowskaz', s => s.r && !s.awar, 'klawisz X'], ['Proszę użyć sygnału dźwiękowego', s => s.klak, 'klawisz H'], ['Proszę włączyć tylne światła przeciwmgłowe', s => s.pt, 'panel auta']];
/* g: { kom(tekst, ważne), los } */
export function createPlac(kat, c, prz, g) {
  const K = KATEGORIE[kat], los = g.los || Math.random, S = { zad: '', faza: '', cel: null, wyn: [], proba: 1, koniec: '', bledy: [], pas: null, m: null, sek: 0, odch: 0, kr: 0, krz: g.krz || {} }; let D = {}; const znak = (i, ok) => { ((S.krz[S.zad] ||= {})[i] ||= [])[S.proba - 1] = ok; }, zal = i => { if (S.kr === i && i < KROKI[S.zad].length) { znak(i, true); S.kr = i + 1; } };
  const pas = PASY[losuj(K.pas, los)], pid = Object.keys(PASY).find(k => PASY[k] === pas); S.pas = pid;
  const pN = prz ? 2 * prz.hl + (prz.os - prz.hl > 0 ? prz.os - prz.hl : 0) : 0, dl = c.sp.hl * 2 + (prz ? prz.t === 'naczepa' ? 9.6 : pN : 0); // długość całego zestawu
  /* początek: przód auta przy końcu stanowiska, za nim reszta zestawu */ const przod = Math.max(pas.k, dl + 1), s0 = przod - .6 - c.sp.hl; pas.kz = przod;
  const poza = (s, k) => { const [u, v, a, b] = wPasie(pas, s); return { u, v, a, b, k }; };
  S.start = () => { const q = poza(clamp(s0, 0, pas.L)), W = [q.u, q.v]; return { u: W[0], v: W[1], yaw: kurs(q.a, q.b) }; };
  const bokami = () => [...(prz ? prz.rogi() : []), ...rogi(c.x, c.z, c.yaw, c.sp.hl, c.sp.hw)].map(p => doL(...p)), kola = () => [...c.wh.map(w => c.wpos(w.x, w.y)), ...(prz ? prz.kola() : [])].map(p => doL(...p)), stoi = () => c.speed < .12;
  const ustaw = (z, t) => { S.zad = z; S.faza = 'start'; S.sek = 0; S.kr = 0; D = {}; if (t) g.kom(t); };
  /* zadanie skończone: dobrze albo błąd; druga nieudana próba kończy egzamin */
  function wynik(ok, op) { S.wyn.push({ z: S.zad, p: S.proba, ok, op }); if (ok) while (S.kr < KROKI[S.zad].length) zal(S.kr); else znak(Math.min(S.kr, KROKI[S.zad].length - 1), false); if (ok) { S.proba = 1; return dalej(); } if (S.proba >= 2 && !g.nauka) { S.koniec = 'neg'; S.powod = `${ZADANIA[S.zad]}: ${op}`; return; } S.proba++; S.blad = op; g.kom(`${op}. ${g.nauka ? 'Spróbuj jeszcze raz' : 'Proszę powtórzyć zadanie'}`, 1); S.faza = 'powrot'; D = {}; S.powrot = 1; }
  function przerwij(op) { S.wyn.push({ z: S.zad, p: S.proba, ok: false, op }); if (g.nauka) { S.wyn.pop(); return wynik(false, op); } znak(Math.min(S.kr, KROKI[S.zad].length - 1), false); S.koniec = 'neg'; S.powod = op; S.przerw = 1; }
  function dalej() { const l = kolej, i = l.indexOf(S.zad) + 1; if (i >= l.length) { S.koniec = 'poz'; return; } zacznij(l[i]); }
  const kolej = g.tylko || ['przygot', 'luk', 'gorka', ...(kat === 'B' ? [] : ['park'])];
  function zacznij(z) {
    if (z === 'przygot') { ustaw(z, 'Dzień dobry. Proszę przygotować się do jazdy.'); S.faza = 'fotel'; S.fot = 1; S.sw = SWIATLA[los() * SWIATLA.length | 0]; }
    if (z === 'luk') { ustaw(z, 'Jazda pasem ruchu. Proszę ruszyć do przodu, nie najeżdżając na linie, i zatrzymać się w polu na końcu pasa.'); S.faza = 'przod'; S.linia = pas; }
    if (z === 'gorka') { ustaw(z, 'Proszę podjechać do wzniesienia, zatrzymać się na podjeździe i zaciągnąć hamulec postojowy.'); S.faza = 'dojazd'; S.linia = null; S.cel = { u: GORKA.u, v: GORKA.v0 - 4.4, k: [0, -1], n: 'Wzniesienie' }; c.bezHold = false; }
    if (z === 'park') { const t = losuj(K.par, los), l = MIEJSCA.filter(m => m.t === t && !m.zaj); S.m = losuj(l, los); S.tylem = kat !== 'B' || t === 'rown' ? 1 : los() < .5 ? 1 : 0; if (t === 'skos') S.tylem = 0; ustaw(z, `Proszę zaparkować ${{ prost: 'prostopadle', skos: 'skośnie', rown: 'równolegle', duze: 'prostopadle', zestaw: 'prostopadle' }[t]}, ${S.tylem ? 'wjeżdżając tyłem' : 'przodem'}, na wskazanym stanowisku.`); S.faza = 'dojazd'; S.cel = { u: S.m.u, v: S.m.v, k: S.m.k, n: 'Stanowisko', m: S.m }; D.kor = 0; }
  }
  S.zacznij = zacznij; S.pasN = pas; S.dl = dl;
  /* ustawienie auta do powtórki zadania */
  S.wroc = () => { const z = S.zad; S.powrot = 0; if (z === 'luk' || z === 'przygot') { zacznij(z); return S.start(); } zacznij(z); if (z === 'gorka') return { u: GORKA.u, v: 2.5 + c.sp.hl, yaw: kurs(0, -1) }; const m = S.m, d = m.l / 2 + 5 + c.sp.hl + (prz ? dl - c.sp.hl * 2 + 6 : 0); return m.t === 'rown' ? { u: m.u + m.l + 1, v: m.v - 3, yaw: kurs(1, 0) } : S.tylem ? { u: m.u - m.k[0] * d, v: m.v - m.k[1] * d, yaw: kurs(-m.k[0], -m.k[1]) } : { u: m.u - m.k[0] * d, v: m.v - m.k[1] * d, yaw: kurs(...m.k) }; };
  S.przygotowany = (ok, co) => { if (S.faza !== 'fotel') return; if (!ok) return wynik(false, `Pominięta czynność: ${(co || '').toLowerCase()}`); zal(0); S.faza = 'swiatla'; S.sek = 0; D.t = 0; g.kom(`${S.sw[0]}.`); };
  /* stan: { mij, dro, awar, l, r, klak, pt } światła i klakson, hb hamulec ręczny */
  S.odpowiedz = ok => { if (S.faza === 'pytanie') { if (ok) wynik(true, ''); else wynik(false, 'Zła odpowiedź na pytanie o sprawdzenie pojazdu'); } };
  S.krok = (dt, stan) => {
    if (S.koniec || S.powrot || !S.zad) return; S.sek += dt; const B = bokami();
    /* potrącony słupek albo uderzenie: na egzaminie nie ma powtórki */
    for (let i = 0; i < SLUPKI.length; i++) { const [a, b] = SLUPKI[i], p = SLUPKI[i]; if (p.lezy) continue; for (const o of prz ? [c, prz] : [c]) { const [u, v] = doL(o.x, o.z); if (Math.abs(u - a) + Math.abs(v - b) > 14) continue; const hl = o.hl || c.sp.hl, hw = o.hw || c.sp.hw, k = kurs(1, 0), y = -(o.yaw - k), C = Math.cos(y), s = Math.sin(y), d = (a - u) * C + (b - v) * s, e = -(a - u) * s + (b - v) * C; if (Math.abs(d) < hl && Math.abs(e) < hw) { p.lezy = 1; p.kier = Math.atan2(b - v, a - u); if (S.zad === 'luk') return przerwij('Potrącenie pachołka'); g.kom('Potrącony pachołek', 1); } } }
    if (stan.uderz) return przerwij('Uderzenie w przeszkodę');
    if (S.zad === 'przygot') { if (S.faza === 'swiatla') { if (S.sw[1](stan)) { if ((D.t += dt) > .5) { zal(1); S.faza = 'pytanie'; S.pyt = 1; } } else { D.t = 0; if (S.sek > 40) wynik(false, 'Światła lub sygnał nie włączone w czasie'); } } return; }
    if (S.zad === 'luk') {
      let mx = 0, gd = ''; for (const [u, v] of kola()) { const q = naPasie(pas, u, v), d = Math.abs(q[1]) - pas.w / 2; if (d > mx) { mx = d; gd = 1; } } const [cu, cv] = doL(c.x, c.z), q = naPasie(pas, cu, cv), s = q[0], pr = s + c.sp.hl; S.odch = q[1]; S.post = clamp(s / pas.L, 0, 1);
      if (gd && mx > .06) return wynik(false, 'Najechanie na linię pasa');
      if (S.faza === 'przod') { if (pr > pas.L - 3) zal(0); if (pr > pas.L + .15) return wynik(false, 'Przejechanie linii końcowej'); if (c.u < -.4 && s > s0 + 2) { D.cof = (D.cof || 0) + dt; if (D.cof > .6) return wynik(false, 'Cofanie w czasie jazdy do przodu'); } else D.cof = 0; if (stoi() && pr > pas.L - 2.6) { if ((D.st = (D.st || 0) + dt) > .7) { zal(1); S.faza = 'tyl'; D = {}; g.kom('Dobrze. Teraz proszę wrócić tyłem na stanowisko początkowe.'); } } else D.st = 0; }
      else if (S.faza === 'tyl') { if (pr < pas.kz + 3) zal(2); const ty = Math.min(...B.map(b => naPasie(pas, ...b)[0])); if (ty < -.15) return wynik(false, 'Przejechanie linii początkowej'); if (c.u > .4) { D.wpr = (D.wpr || 0) + c.u * dt; if (D.wpr > (prz ? 14 : 5)) return wynik(false, 'Zbyt wiele poprawek przy cofaniu'); } if (stoi() && pr < pas.kz + .1) { if ((D.st = (D.st || 0) + dt) > .8) wynik(true, ''); } else D.st = 0; }
      return; }
    if (S.zad === 'gorka') {
      const [u, v] = doL(c.x, c.z), na = Math.abs(u - GORKA.u) < GORKA.w, przodem = Math.cos(c.yaw - kurs(0, -1)) > .9, prz_ = v - c.sp.hl, wPolu = na && przodem && Math.abs(c.slope || 0) > .04 && prz_ < GORKA.v0 - 1.5;
      if (S.faza === 'dojazd') { if (wPolu) c.bezHold = true; if (wPolu && stoi() && stan.hb) { if ((D.t = (D.t || 0) + dt) > .8) { zal(0); S.faza = 'rusz'; D = { v0: v, mx: v, u: 0 }; g.kom('Proszę ruszyć pod górę. Pojazd nie może się stoczyć o więcej niż 20 centymetrów.'); } } else { D.t = 0; if (wPolu && stoi() && (D.p = (D.p || 0) + dt) > 3) { D.p = -6; g.kom('Proszę zaciągnąć hamulec postojowy.'); } } if (na && v < GORKA.v2 && przodem) return wynik(false, 'Brak zatrzymania na podjeździe'); }
      else if (S.faza === 'rusz') { D.mx = Math.max(D.mx, v); if (D.mx - D.v0 > .2) { c.bezHold = false; return wynik(false, 'Pojazd stoczył się o więcej niż 20 cm'); } if (c.zga) { c.bezHold = false; return wynik(false, 'Zgasł silnik'); } if (v < D.v0 - 3.2) { c.bezHold = false; wynik(true, ''); } }
      return; }
    if (S.zad === 'park') {
      const m = S.m, w = B.every(p => wPros(m, p[0], p[1], .1)), kr = Math.cos(c.yaw - kurs(...m.k)), dobrze = m.t === 'rown' ? Math.abs(kr) > .985 : S.tylem ? kr < -.985 : kr > (m.t === 'skos' ? .97 : .985); S.wmiejscu = w; const kol = kola().some(p => MIEJSCA.some(o => o !== m && o.zaj && wPros(o, p[0], p[1], -.1)));
      if (kol) return wynik(false, 'Wjazd na zajęte stanowisko'); const zn = c.u > .3 ? 1 : c.u < -.3 ? -1 : 0; const [cu, cv] = doL(c.x, c.z); if (Math.hypot(cu - m.u, cv - m.v) < m.l * .5 + dl) { if (zn && D.zn && zn !== D.zn) { D.kor++; if (D.kor > (prz ? 8 : 5)) return wynik(false, 'Zbyt wiele poprawek'); } if (zn) D.zn = zn; }
      if (w) zal(0); if (w && stoi()) { if ((D.t = (D.t || 0) + dt) > 1.1) { if (dobrze) wynik(true, ''); else if (D.t > 2.6) { D.t = 0; g.kom(Math.abs(kr) > .97 ? `Polecenie brzmiało: ${S.tylem ? 'tyłem' : 'przodem'}.` : 'Pojazd stoi krzywo, proszę poprawić.'); } } } else D.t = 0; }
  };
  return S;
}
