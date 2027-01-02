// Ekran przed startem wyciągarką: co się będzie działo, co robić na każdym etapie i kiedy puścić linę. Liczby z tools/start.mjs i z kart danych Puchacza.
import { J } from './jednostki.js';
/* tor startu bez wiatru, dwie osoby: [droga, wysokość] w metrach */
const TOR = [[0, 0], [60, 0], [112, 1], [165, 4], [205, 12], [245, 26], [285, 47], [325, 76], [365, 108], [420, 148], [480, 185], [550, 224], [620, 257], [690, 283], [745, 298], [785, 304], [850, 303], [920, 300]];
const PKT = [[0, 0], [70, 0], [180, 7], [285, 47], [500, 196], [785, 304]];
function rysunek() {
  const X = x => 26 + x * .93, Y = h => 148 - h * .38, p = TOR.map(([x, h]) => [X(x), Y(h)]), W = [X(962), Y(0)]; let d = `M${p[0]}`; for (let i = 1; i < p.length - 2; i++) { const a = p[i], b = p[i + 1]; d += `Q${a} ${(a[0] + b[0]) / 2},${(a[1] + b[1]) / 2}`; }
  const po = d + `L${p.at(-1)}`, lina = (x, h, o) => `<path d="M${X(x)},${Y(h)}Q${(X(x) + W[0]) / 2 + 8},${(Y(h) + W[1]) / 2 + 14} ${W}" stroke="#dfe6ea" stroke-opacity="${o}" stroke-width="1.4" fill="none"/>`;
  const nos = [0, 0, 7, 30, 30, 4], szyb = PKT.map(([x, h], i) => i && i !== 1 ? `<g transform="translate(${X(x)},${Y(h)}) rotate(${-nos[i]})"><path d="M-20,-2L10,-5Q18,-3 10,1L-20,0Z" fill="#fff"/><path d="M-21,-9L-15,-9L-13,-1L-20,-1Z" fill="#e8481c"/><path d="M-4,-4L5,-4L4,-2L-3,-2Z" fill="#12181c"/></g>` : '').join('');
  const nr = PKT.map(([x, h], i) => { const dx = [0, 0, 0, -24, -24, 0][i], dy = [20, 20, -24, -14, -16, -22][i]; return `<circle cx="${X(x) + dx}" cy="${Y(h) + dy}" r="11" fill="var(--hot)"/><text x="${X(x) + dx}" y="${Y(h) + dy + 5}" text-anchor="middle" font-size="15" font-weight="700" fill="#160d04">${i + 1}</text>`; }).join('');
  return `<svg viewBox="0 0 950 182" role="img" aria-label="Tor startu z boku: rozbieg, płaskie wznoszenie, strome wznoszenie i odczepienie liny na ok. 300 metrach"><path d="M0,${Y(0) + 4}H950" stroke="#5c6a72" stroke-width="3"/>${lina(285, 47, .45)}${lina(500, 196, .45)}${lina(785, 304, .85)}<path d="${po}" stroke="var(--hot)" stroke-width="3" fill="none"/>${szyb}<path d="M${W[0] - 14},${W[1]}h26v-10h-9v-7h-17z" fill="#e6b422"/><text x="${W[0] - 60}" y="${W[1] + 24}" font-size="15" fill="#c4ced5">wyciągarka</text>${nr}</svg>`;
}
export function opisWyciagarki(E, { pad, wasd, odwr, asy = {} }) {
  const v = a => J.pred(a), h = a => J.wys(a), od = (a, b) => `${J.pred(a).replace(/[^0-9].*/, '')} do ${J.pred(b)}`, kl = d => wasd ? `klawisz ${d ? 'S' : 'W'}` : `strzałka w ${d ? 'dół' : 'górę'}`, D = pad ? 'lewa gałka do siebie' : kl(!odwr), O = pad ? 'lewa gałka od siebie' : kl(odwr), P = pad ? 'A' : 'E';
  const K = [['Podpięcie liny', 'Pomocnik zaczepia linę pod kadłubem, idzie do skrzydła i je podnosi.', 'Nic nie rób, drążek zostaje pośrodku.'],
    ['Rozbieg', `Lina się napina i szybowiec rusza. Po ok. 7 sekundach masz ${v(75)}.`, 'Trzymaj skrzydła równo, a kierunek nogami.'],
    ['Oderwanie', 'Szybowiec sam odrywa się od pasa i leci płasko, dalej się rozpędzając.', `Nie ściągaj. Poczekaj na ${v(90)}.`],
    ['Przejście na wznoszenie', 'Nos idzie w górę do ok. 40°. Ma to trwać co najmniej 5 sekund.', `Powoli i równo ściągaj: ${D}.`],
    ['Strome wznoszenie', `Wyciągarka trzyma stałą siłę, a Ty prędkość: ${od(90, 105)}.`, `Poniżej ${v(80)} oddaj drążek: ${O}. Nie przekraczaj ${v(110)}.`],
    ['Odczepienie', `Ok. ${h(300)}, pod wiatr wyżej. Wznoszenie słabnie, a lina ciągnie już prawie pionowo w dół.`, `To najlepszy moment: opuść nos do poziomu i naciśnij ${P}.`]];
  const r = E('div', {}); r.innerHTML = rysunek();
  return E('div', { className: 'sr' }, E('p', { textContent: asy.lina ? `Masz włączone prowadzenie startu: gra trzyma tor, a Ty poprawiasz. ${asy.odczep ? 'Linę też odczepi sama.' : `Linę odczepiasz sam: ${P}.`} Wyłączysz to w menu M, Pilotaż.` : pad ? 'Cały start prowadzisz sam: lewa gałka to drążek, LT i RT to nogi, A odczepia linę.' : `Cały start prowadzisz sam: drążek to ${wasd ? 'W S A D' : 'strzałki'}, nogi to ${wasd ? 'strzałki w bok' : 'A i D'}, linę odczepia E. Krótkie naciśnięcia to drobne poprawki.` }), r, E('ol', {}, ...K.map(([n, a, b], i) => E('li', {}, E('b', { textContent: `${i + 1}. ${n}` }), E('p', {}, a + ' ', E('strong', { textContent: b }))))),
    E('div', { className: 'aw' }, E('p', {}, E('b', { textContent: 'Lina pękła albo przestała ciągnąć' }), `Od razu nos w dół i ${v(90)}, potem ${P}. Poniżej ok. ${h(150)} ląduj na wprost, wyżej zrób krąg.`), E('p', {}, E('b', { textContent: 'Skrzydło dotyka pasa na rozbiegu' }), `Naciśnij ${P} i zatrzymaj się. Nie próbuj go podnosić na siłę.`), E('p', {}, E('b', { textContent: 'Nie odczepisz liny na czas' }), `Zacznie ściągać nos w dół i szarpać. Zaczep może ją wyrzucić, ale może się też zaciąć: wtedy ${P} dwa razy.`)));
}
