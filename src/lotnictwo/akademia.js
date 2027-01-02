// Akademia: licencja SPL, teoria, dziennik lotów i przeloty. Bez grafiki, więc testuje się w Node (tools/akademia.mjs).
// Licencja jest wzorowana na europejskich przepisach o szybowcach (Part-SFCL), ale liczby są skrócone na potrzeby gry: naprawdę potrzeba 45 startów i 2 godzin samodzielnych.
import { LEKCJE } from './szkolenie.js';
export const LOTN = [1800, 3866], MIASTA = { roz: ['Rozprza', -1124, 12840], sul: ['Sulejów', 15480, 6742], wol: ['Wolbórz', 11700, -9287], bel: ['Bełchatów', -21237, 5400], kam: ['Kamieńsk', -11560, 23690], rad: ['Radomsko', -15149, 38930], prz: ['Przedbórz', 14725, 36450] };
/* do egzaminu trzeba przejść te ćwiczenia */
export const KURS = ['stery', 'trymer', 'zakrety', 'hamulce', 'przeciagniecie', 'korkociag', 'wyciagarka', 'krag', 'ladowanie', 'awaria', 'komin', 'solo'];
export const PROG = { dual: 5, solo: 3, teoria: 15, pytan: 20 };
export const CENY = { wyciag: 50, minuta: 1.5, inst: 1, km: 2.5, mechanik: 400, brzuch: 1800 };

/* ---------- profil ---------- */
export function profil(cfg) { const p = cfg.lotnik ||= {}; p.dz ||= []; p.s ||= { loty: 0, sek: 0, solo: 0, soloS: 0, dual: 0, lad: 0, km: 0, hm: 0, dl: 0, koszt: 0 }; p.prz ||= {}; p.sz ||= { sek: 0, tw: 0 }; return p; }
/* nalot i stan każdego szybowca osobno */ export function maszyna(cfg, id = 'puchacz') { const p = profil(cfg); return id === 'puchacz' ? p.sz : (p.mas ||= {})[id] ||= { sek: 0, tw: 0 }; }
export function wymagania(cfg) {
  const p = profil(cfg), W = cfg.szkol || {}, kurs = KURS.filter(k => W[k]).length, q = Math.max(0, ...Object.values(p.prz).filter(r => r.solo).map(() => 1)), l = [
    { id: 'teoria', n: 'Teoria', o: `Test ${PROG.pytan} pytań, zaliczenie od ${PROG.teoria}`, ile: p.teoria || 0, z: PROG.teoria, str: 'teoria' },
    { id: 'kurs', n: 'Ćwiczenia w locie', o: 'Od sterów po pierwszy samodzielny lot', ile: kurs, z: KURS.length, str: 'szkol' },
    { id: 'dual', n: 'Loty z instruktorem', o: 'Start wyciągarką i lądowanie na lotnisku', ile: p.s.dual, z: PROG.dual, str: 'loty' },
    { id: 'solo', n: 'Loty samodzielne', o: 'Sam w kabinie, od startu do lądowania', ile: p.s.solo, z: PROG.solo, str: 'loty' },
    { id: 'przelot', n: 'Samodzielny przelot', o: 'Dowolna trasa z punktem zwrotnym', ile: q, z: 1, str: 'przel' }]; for (const r of l) { r.ok = r.ile >= r.z; r.ile = Math.min(r.ile, r.z); }
  const got = l.every(r => r.ok); l.push({ id: 'egz', n: 'Egzamin praktyczny', o: got ? 'Możesz podejść: start, krąg i lądowanie' : 'Otworzy się po zaliczeniu reszty', ile: p.spl ? 1 : 0, z: 1, ok: !!p.spl, str: 'szkol', zamk: !got && !p.spl }); return { l, got, spl: p.spl || null, nast: l.find(r => !r.ok) || null, ile: l.filter(r => r.ok).length };
}
/* wynik lotu sprawdzającego: licencja tylko po spełnieniu reszty */
export function egzamin(cfg, gw, dzien) { const p = profil(cfg), w = wymagania(cfg); if (p.spl || !w.got || gw < 2) return false; p.spl = { d: dzien, nr: 1000 + (p.s.loty * 37 + Math.round(p.s.sek)) % 9000 }; return true; }

/* ---------- dziennik: sam rozpoznaje start i lądowanie ---------- */
export class Dziennik {
  constructor() { this.zeruj(); }
  zeruj() { this.l = null; this.t0 = 0; }
  /* o: start 'wyciag' albo 'pow', zal załoga, godz, n nazwa ćwiczenia albo przelotu */
  zacznij(o) { this.l = { st: o.st, solo: !o.zal[1], g: o.godz, sek: 0, hm: 0, km: 0, dl: 0, vy: 0, lot: o.st === 'pow', n: o.n || '', typ: o.typ || 'puchacz' }; this.p = null; this.t0 = 0; }
  krok(dt, c) { /* c: x, z, wys, v, vy, ziemia, naLotnisku */ const l = this.l; if (!l || dt <= 0) return null; if (!l.lot) { if (!c.ziemia && c.wys > 3) l.lot = true; else { this.p = [c.x, c.z]; return null; } }
    if (!c.ziemia) { l.sek += dt; l.vy = c.wys < 1.5 ? Math.min(l.vy, c.vy) : 0; } l.hm = Math.max(l.hm, c.wys); if (this.p) { const d = Math.hypot(c.x - this.p[0], c.z - this.p[1]); if (d < 60) l.km += d / 1000; } this.p = [c.x, c.z]; l.dl = Math.max(l.dl, Math.hypot(c.x - LOTN[0], c.z - LOTN[1]) / 1000);
    this.t0 = c.ziemia && c.v < 1 ? this.t0 + dt : 0; if (this.t0 < 1) return null; const r = { ...l, pole: !c.naLotnisku, x: Math.round(c.x), z: Math.round(c.z) }; this.zeruj(); return r.sek > 4 ? r : null; }
  kraksa() { const l = this.l; this.zeruj(); return l?.lot && l.sek > 4 ? { ...l, rozb: true } : null; }
}
export function koszt(l) { const m = l.sek / 60; return Math.round((l.st === 'wyciag' ? CENY.wyciag : 0) + m * (CENY.minuta + (l.solo ? 0 : CENY.inst))); }
export function wpisz(cfg, l, dzien) { const p = profil(cfg), s = p.s, r = { d: dzien, g: l.g, st: l.st, solo: l.solo, sek: Math.round(l.sek), hm: Math.round(l.hm), km: +l.km.toFixed(1), vy: +l.vy.toFixed(1), pole: !!l.pole, rozb: !!l.rozb, n: l.n, k: koszt(l), typ: l.typ || 'puchacz' }, sz = maszyna(cfg, r.typ);
  p.dz.unshift(r); p.dz.length = Math.min(p.dz.length, 60); s.sek += r.sek; s.km += r.km; s.hm = Math.max(s.hm, r.hm); s.dl = Math.max(s.dl, r.sek); s.koszt += r.k; sz.sek += r.sek; if (l.vy < -2.2 || l.rozb) sz.tw++; if (!l.rozb) s.lad++;
  /* do licencji liczy się pełny lot: wyciągarka i lądowanie na lotnisku */ if (l.st === 'wyciag') { s.loty++; if (!l.pole && !l.rozb && l.sek > 60) { if (l.solo) { s.solo++; s.soloS += r.sek; } else s.dual++; } } return r; }

/* ---------- przeloty ---------- */
export const PRZELOTY = [['roz', 'Pierwszy przelot', ['roz']], ['sul', 'Nad Pilicę i z powrotem', ['sul']], ['bel', 'Nad Bełchatów', ['bel']], ['tro', 'Trójkąt Sulejów, Wolbórz', ['sul', 'wol']], ['tr2', 'Trójkąt Bełchatów, Kamieńsk', ['bel', 'kam']], ['set', 'Setka: Radomsko, Przedbórz', ['rad', 'prz']]].map(([id, n, t]) => { const P = t.map(k => MIASTA[k]); let q = LOTN, d = 0; for (const [, x, z] of [...P, ['', ...LOTN]]) { d += Math.hypot(x - q[0], z - q[1]); q = [x, z]; } return { id, n, P, km: d / 1000 }; });
export class Przelot {
  constructor(id) { this.p = PRZELOTY.find(q => q.id === id); this.i = -1; this.t = 0; this.stan = 'start'; }
  get cel() { if (this.stan === 'koniec') return null; const q = this.i >= 0 && this.i < this.p.P.length ? this.p.P[this.i] : this.i < 0 ? this.p.P[0] : ['Lotnisko', ...LOTN]; return { n: q[0], x: q[1], z: q[2] }; }
  /* c: x, z, wys, lina, ziemia, v, naLotnisku. Zwraca 'start', 'punkt', 'meta', 'pole', 'ladowanie' albo null */
  krok(dt, c) { if (this.stan === 'koniec') return null; if (this.i < 0) { if (c.ziemia || c.lina || c.wys < 80) return null; this.i = 0; this.t = 0; this.stan = 'lot'; return 'start'; }
    if (this.stan === 'lot') this.t += dt; const q = this.cel, d = Math.hypot(q.x - c.x, q.z - c.z); this.d = d; if (c.ziemia && c.v < 1) { const r = this.stan === 'dolot' && c.naLotnisku ? 'ladowanie' : 'pole'; if (r === 'pole' && c.naLotnisku && !this.i) { this.i = -1; this.stan = 'start'; return 'wrocil'; } this.stan = 'koniec'; return r; }
    if (this.stan === 'lot' && this.i < this.p.P.length) { if (d < 1000) { this.i++; return 'punkt'; } } else if (this.stan === 'lot' && d < 1500) { this.stan = 'dolot'; this.V = this.p.km / (this.t / 3600); return 'meta'; } return null; }
  /* ile trasy za nami [km] */ get zrobione() { let q = LOTN, d = 0; const P = [...this.p.P, ['', ...LOTN]]; for (let i = 0; i < P.length && i <= Math.max(0, this.i); i++) { const l = Math.hypot(P[i][1] - q[0], P[i][2] - q[1]); d += i < this.i ? l : Math.max(0, l - (this.d ?? l)); q = [P[i][1], P[i][2]]; } return d / 1000; }
}

/* ---------- teoria: [dział, krótki wykład, pytania [treść, odpowiedzi, numer dobrej, dlaczego]] ---------- */
export const TEORIA = [
  ['Zasady lotu', ['Skrzydło daje siłę nośną, bo powietrze opływa je pod kątem. Ten kąt to kąt natarcia. Gdy jest za duży, strugi się odrywają i szybowiec się przeciąga, niezależnie od położenia nosa.', 'Szybowiec nie ma silnika, więc prędkość bierze z wysokości. Doskonałość 30 znaczy, że z 1 km wysokości w spokojnym powietrzu przeleci 30 km.', 'W zakręcie skrzydła muszą unieść więcej, więc prędkość przeciągnięcia rośnie. Przy przechyle 60° o ok. 41%.'], [
    ['Od czego wprost zależy przeciągnięcie?', ['Od kąta natarcia', 'Od wysokości lotu', 'Od kierunku wiatru'], 0, 'Skrzydło przeciąga się zawsze po przekroczeniu krytycznego kąta natarcia.'],
    ['Co dzieje się z prędkością przeciągnięcia w ciasnym zakręcie?', ['Maleje', 'Nie zmienia się', 'Rośnie'], 2, 'Przeciążenie rośnie, więc skrzydło musi unieść więcej.'],
    ['Doskonałość 30 oznacza, że z wysokości 500 m szybowiec przeleci w spokojnym powietrzu ok.', ['5 km', '15 km', '30 km'], 1, '500 m razy 30 to 15 km.'],
    ['Lecisz pod silny wiatr i chcesz dolecieć jak najdalej. Lecisz', ['wolniej niż zwykle', 'szybciej niż zwykle', 'z wysuniętymi hamulcami'], 1, 'Przy wietrze w nos warto lecieć szybciej, bo krócej Cię cofa.'],
    ['Kulka uciekła w prawo. Którą nogę naciskasz?', ['Prawą', 'Lewą', 'Żadną, wystarczy drążek'], 0, 'Nogą idzie się za kulką.'],
    ['Jak wyprowadzić szybowiec z korkociągu?', ['Drążek na siebie i lotki przeciwnie', 'Pełna noga przeciwna, potem drążek do przodu', 'Wysunąć hamulce i czekać'], 1, 'Najpierw zatrzymujesz obrót nogą, potem zmniejszasz kąt natarcia.']]],
  ['Pogoda', ['Słońce grzeje ziemię, a ona powietrze. Ciepłe powietrze odrywa się i tworzy komin. Najmocniej nad suchymi, jasnymi polami i zabudową, najsłabiej nad wodą i mokrą łąką.', 'Nad kominem często stoi kłębiasta chmura z płaską podstawą. Im bardziej zwarta i ciemna podstawa, tym zwykle lepsze noszenie.', 'Burza jest dla szybowca śmiertelnie groźna: gwałtowne prądy, grad i nagła zmiana wiatru przy ziemi. Ląduje się, zanim nadejdzie.'], [
    ['Nad czym najprędzej znajdziesz komin w słoneczne południe?', ['Nad jeziorem', 'Nad suchym polem', 'Nad mokrą łąką'], 1, 'Suchy grunt nagrzewa się najszybciej.'],
    ['Kłębiasta chmura z płaską, ciemną podstawą zwykle oznacza', ['noszenie pod chmurą', 'mgłę przy ziemi', 'koniec noszeń'], 0, 'Tam kończy się komin, który ją zbudował.'],
    ['Z zachodu zbliża się chmura burzowa. Co robisz?', ['Lecę pod nią, bo tam mocno nosi', 'Ląduję, zanim nadejdzie', 'Czekam na nią nad lotniskiem'], 1, 'Prądy w burzy są silniejsze niż możliwości szybowca.'],
    ['Przy ziemi wiatr jest zwykle', ['słabszy niż na 300 m', 'silniejszy niż na 300 m', 'taki sam'], 0, 'Hamuje go szorstki teren. Dlatego na podejściu trzeba mieć zapas prędkości.'],
    ['Kiedy kominy są zwykle najmocniejsze?', ['O świcie', 'Wczesnym popołudniem', 'Po zachodzie słońca'], 1, 'Ziemia potrzebuje kilku godzin słońca.'],
    ['Podstawa chmur kłębiastych jest wysoko, gdy powietrze przy ziemi jest', ['suche', 'bardzo wilgotne', 'mgliste'], 0, 'Suche powietrze musi wznieść się wyżej, zanim para się skropli.']]],
  ['Przepisy', ['W locie odpowiada się za to, by widzieć innych i ich unikać. Gdy dwa szybowce lecą naprzeciw siebie, oba skręcają w prawo.', 'W kominie wszyscy krążą w tę samą stronę: wybiera ją ten, kto był pierwszy.', 'Statek powietrzny z silnikiem ustępuje szybowcowi, szybowiec balonowi, a wszyscy temu, kto właśnie ląduje.'], [
    ['Lecicie z innym szybowcem prosto na siebie. Co robicie?', ['Obaj skręcacie w lewo', 'Obaj skręcacie w prawo', 'Niższy nurkuje'], 1, 'Mijanie się prawą stroną obowiązuje wszystkich.'],
    ['Dołączasz do szybowca, który krąży w kominie w lewo. Krążysz', ['w lewo', 'w prawo', 'jak wygodniej'], 0, 'Kierunek wybiera pierwszy.'],
    ['Samolot z silnikiem i szybowiec zbliżają się torami, które się przetną. Kto ustępuje?', ['Szybowiec', 'Samolot', 'Ten, kto leci wyżej'], 1, 'Maszyna z silnikiem ma więcej możliwości.'],
    ['Kto ma pierwszeństwo na podejściu do lądowania?', ['Lądujący na końcowej prostej', 'Ten, kto właśnie startuje', 'Ten, kto leci wyżej'], 0, 'Lądującemu ustępują inni w powietrzu i na ziemi.'],
    ['Kto odpowiada za bezpieczeństwo lotu w kabinie?', ['Mechanik', 'Operator wyciągarki', 'Pilot dowódca'], 2, 'Pilot dowódca podejmuje ostateczną decyzję.'],
    ['Uczeń bez licencji może polecieć sam, gdy', ['zna teorię', 'instruktor go do tego dopuści i nadzoruje lot', 'ma własny szybowiec'], 1, 'Samodzielny lot szkolny odbywa się pod nadzorem instruktora.']]],
  ['Szybowiec i przyrządy', ['Przed pierwszym lotem dnia obchodzi się szybowiec dookoła: skrzydła, lotki, hamulce, usterzenie, koła, zaczep liny i dajniki ciśnień.', 'Prędkościomierz mierzy ciśnienie z dajnika. Zapomniany pokrowiec na dajniku oznacza wskazówkę stojącą na zerze.', 'Wysokościomierz to czuły barometr. Przed startem nastawiasz go tak, żeby pokazywał zero na lotnisku albo wysokość nad morzem.'], [
    ['Po oderwaniu prędkościomierz pokazuje zero. Najbardziej prawdopodobna przyczyna to', ['zapomniany pokrowiec na dajniku', 'słaby akumulator', 'za duża masa'], 0, 'Prędkościomierz nie potrzebuje prądu, tylko drożnych dajników.'],
    ['Do czego służy wariometr?', ['Mierzy kurs', 'Pokazuje, jak szybko się wznosisz lub opadasz', 'Mierzy przechył'], 1, 'Dzięki niemu znajdujesz środek komina.'],
    ['Największej dopuszczalnej prędkości nie wolno przekroczyć, bo', ['pęknie osłona kabiny', 'skrzydła mogą wpaść w drgania i się zniszczyć', 'zepsuje się wariometr'], 1, 'Drgania narastają w ułamku sekundy.'],
    ['Lekki pilot solo w Puchaczu musi', ['lecieć bez trymera', 'dołożyć ciężarki', 'lecieć z tylnego miejsca'], 1, 'Bez nich środek masy jest za daleko z tyłu i trudniej wyjść z korkociągu.'],
    ['Hamulce aerodynamiczne', ['zwiększają siłę nośną', 'zwiększają opór i stromość zniżania', 'hamują tylko na ziemi'], 1, 'Pozwalają zejść stromo bez rozpędzania się.'],
    ['Po twardym lądowaniu', ['startujesz dalej, jeśli nic nie słychać', 'zgłaszasz szybowiec do przeglądu', 'zmieniasz tylko oponę'], 1, 'Uszkodzenia bywają niewidoczne z zewnątrz.']]],
  ['Procedury', ['Gdy lina pęknie, najpierw oddaj drążek i odzyskaj prędkość. Nisko lądujesz na wprost, a wyżej robisz skrócony krąg.', 'Krąg to trzy odcinki: z wiatrem, poprzeczny i końcowa prosta. Ląduje się pod wiatr.', 'Na polu wybieraj pole duże, płaskie, bez linii energetycznych, najlepiej ściernisko. Decyzję podejmij na 300 m, nie na 100 m.'], [
    ['Lina pękła na 60 m. Pierwsza czynność to', ['zakręt na lotnisko', 'oddanie drążka i odzyskanie prędkości', 'wysunięcie hamulców'], 1, 'Nos jest wysoko, więc prędkość znika w kilka sekund.'],
    ['Po odzyskaniu prędkości na 60 m', ['lądujesz na wprost', 'zawracasz ciasnym zakrętem', 'szukasz komina'], 0, 'Na zakręt jest za nisko, a przed Tobą jest jeszcze pas.'],
    ['Które pole jest najlepsze do lądowania?', ['Wysoka kukurydza', 'Długie ściernisko pod wiatr', 'Łąka ze słupami energetycznymi'], 1, 'Jest równe, twarde i wolne od przeszkód.'],
    ['Lądowanie z wiatrem w plecy', ['skraca dobieg', 'wydłuża dobieg', 'nic nie zmienia'], 1, 'Prędkość względem ziemi jest większa.'],
    ['Na linie za wyciągarką prędkość spada poniżej 80 km/h. Co robisz?', ['Ściągam mocniej', 'Oddaję drążek, a gdy nie rośnie, odczepiam linę', 'Wysuwam hamulce'], 1, 'Stromo i wolno to najprostsza droga do przeciągnięcia przy ziemi.'],
    ['Kiedy wybierasz pole do lądowania w terenie?', ['Najpóźniej na ok. 300 m', 'Na 100 m', 'Tuż nad ziemią'], 0, 'Potrzebujesz czasu na obejrzenie pola i normalny krąg.']]],
  ['Człowiek i nawigacja', ['Na 2000 m i wyżej oddycha się trudniej, a zmęczenie i odwodnienie spowalniają reakcje. Nie lata się chorym, niewyspanym ani po alkoholu.', 'Podczas przelotu porównujesz mapę z terenem: rzeki, tory, duże drogi i miasta widać z daleka.', 'Dolot zaczynasz dopiero, gdy wysokości wystarczy z zapasem na krąg. Brakuje jej? Szukasz komina albo pola.'], [
    ['Najlepszy punkt orientacyjny z 1000 m to', ['pojedyncze drzewo', 'rzeka lub linia kolejowa', 'pasące się krowy'], 1, 'Duże, liniowe obiekty łatwo znaleźć także na mapie.'],
    ['Do lotniska masz 12 km i 500 m wysokości w spokojnym powietrzu, doskonałość 30. Dolecisz', ['z zapasem ok. 100 m', 'z zapasem 400 m', 'nie dolecisz'], 0, '12 km przez 30 to 400 m. Zostaje 100 m, czyli za mało na spokojny krąg.'],
    ['Lecisz na północ, a wiatr wieje z zachodu. Bez poprawki znosi Cię', ['na wschód', 'na zachód', 'na południe'], 0, 'Wiatr z zachodu pcha w stronę wschodu.'],
    ['Od rana czujesz się źle, a masz zaplanowany lot. Co robisz?', ['Lecę krócej', 'Nie lecę', 'Lecę, ale z kawą'], 1, 'Pilot sam ocenia, czy jest zdolny do lotu.'],
    ['W długim przelocie latem regularnie', ['pijesz wodę', 'wstrzymujesz oddech', 'zamykasz oczy'], 0, 'Odwodnienie pogarsza uwagę, zanim poczujesz pragnienie.'],
    ['W ciągłym krążeniu w chmurze bez przyrządów pilot', ['traci orientację w kilkanaście sekund', 'niczego nie ryzykuje', 'lepiej czuje przechył'], 0, 'Błędnik oszukuje, gdy nie widać horyzontu.']]],
];
export function losujTest(los = Math.random, ile = PROG.pytan) { const w = TEORIA.flatMap(([d, , q]) => q.map(p => ({ d, p }))); for (let i = w.length - 1; i > 0; i--) { const j = los() * (i + 1) | 0; [w[i], w[j]] = [w[j], w[i]]; } return w.slice(0, ile).map(({ d, p }) => { const k = p[1].map((_, i) => i); for (let i = k.length - 1; i > 0; i--) { const j = los() * (i + 1) | 0; [k[i], k[j]] = [k[j], k[i]]; } return { d, t: p[0], o: k.map(i => p[1][i]), ok: k.indexOf(p[2]), cz: p[3] }; }); }
export const KURSY = () => LEKCJE.filter(l => !l.poz);
