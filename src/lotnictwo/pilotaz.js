// Ustawienia pilotażu: pakiety wspomagań i osobne przełączniki. Ten sam widok jest w menu gry (zakładka Pilotaż) i w menu lotniczym (M). Domyślnie pełna symulacja, bez żadnej pomocy.
export const PAKIETY = {
  symulacja: { n: 'Pełna symulacja', o: 'Każdy ster ruszasz sam. Nic nie prostuje skrzydeł, nie prowadzi startu i nie ratuje z kłopotów.', u: { tryb: 'pelne', noga: false, lina: false, odczep: false, auto: false, rat: false, awar: true } },
  wsparcie: { n: 'Lekkie wsparcie', o: 'Drążek tłumi kołysanie, nogi pracują z lotkami, a Spacja ratuje z przeciągnięcia. Starty nadal prowadzisz sam.', u: { tryb: 'wspomagane', noga: true, lina: false, odczep: false, auto: false, rat: true, awar: true } },
  proste: { n: 'Uproszczone', o: 'Zadajesz przechył i prędkość. Start na linie prowadzi się i odczepia sam.', u: { tryb: 'proste', noga: true, lina: true, odczep: true, auto: true, rat: true, awar: false } },
};
export const STERY = { pelne: ['Pełne', 'klawisz lub gałka rusza sterem wprost'], wspomagane: ['Wspomagane', 'puszczony drążek utrzymuje lot i powoli poziomuje skrzydła'], proste: ['Proste', 'zadajesz przechył i prędkość, resztę robi gra'] };
const PRZEL = [['noga', 'Nogi pracują z lotkami', 'W zakręcie ster kierunku wychyla się sam. Bez tego pilnujesz kulki i nitki klawiszami A i D.'], ['lina', 'Prowadzenie startu na linie', 'Gra trzyma tor za wyciągarką i za samolotem, a Ty tylko poprawiasz.'], ['odczep', 'Samoczynne odczepienie liny', 'Lina odpada na szczycie startu za wyciągarką i po osiągnięciu wysokości na holu.'], ['auto', 'Automatyczny trymer', 'Gdy chwilę trzymasz stałą prędkość, trymer sam się do niej ustawia.'], ['rat', 'Ratunek pod Spacją', 'Przytrzymana Spacja, na padzie A, przerywa przeciągnięcie i korkociąg.']];
export const ustalPilotaz = cfg => ({ ...PAKIETY.symulacja.u, ...(cfg.szas || {}) });
export const pakiet = u => Object.keys(PAKIETY).find(k => Object.entries(PAKIETY[k].u).every(([q, v]) => u[q] === v)) || null;
const E = (t, p = {}, ...d) => { const e = document.createElement(t); for (const k in p) k in e ? e[k] = p[k] : e.setAttribute(k, p[k]); e.append(...d); return e; };
/* o: { cfg, zmiana() zapisuje i stosuje } */
export function widokPilotazu(o) {
  const el = E('div', { className: 'pilotaz' }), { cfg } = o, rys = () => {
    const f = document.activeElement, nr = el.contains(f) ? [...el.querySelectorAll('button')].indexOf(f) : -1, u = ustalPilotaz(cfg), pk = pakiet(u), zap = z => { cfg.szas = { ...u, ...z }; o.zmiana(); rys(); }, nag = t => E('h3', { textContent: t });
    const wybor = (t, d, on, f) => E('button', { type: 'button', className: 'wyb', role: 'radio', ariaChecked: String(!!on), onclick: f }, E('b', { textContent: t }), E('span', { textContent: d })), grupa = (n, ...d) => E('div', { className: 'gru', role: 'radiogroup', ariaLabel: n }, ...d), prz = (t, d, on, f) => E('button', { type: 'button', className: 'prz2', role: 'switch', ariaChecked: String(!!on), onclick: f }, E('i', {}), E('span', {}, E('b', { textContent: t }), d));
    const czu = cfg.szczul ?? 1;
    el.replaceChildren(nag('Pakiet'), grupa('Pakiet wspomagań', ...Object.entries(PAKIETY).map(([k, q]) => wybor(q.n, q.o, pk === k, () => zap(q.u)))), E('p', { className: 'stan', textContent: pk ? '' : 'Masz własny zestaw ustawień. Wybierz pakiet, żeby do niego wrócić.' }),
      nag('Sterowanie w locie'), grupa('Sterowanie w locie', ...Object.entries(STERY).map(([k, [n, d]]) => wybor(n, d, u.tryb === k, () => zap({ tryb: k })))),
      nag('Wspomagania'), E('div', { className: 'lis' }, ...PRZEL.map(([k, n, d]) => prz(n, d, u[k], () => zap({ [k]: !u[k] })))),
      nag('Realizm'), E('div', { className: 'lis' }, prz('Zaczep liny może się zaciąć', 'Zdarza się tylko przy spóźnionym odczepieniu za wyciągarką.', u.awar, () => zap({ awar: !u.awar })), prz('Objaśnienie przed startem wyciągarką', 'Ekran z opisem etapów startu.', cfg.szprz !== 0, () => { cfg.szprz = cfg.szprz === 0 ? 1 : 0; o.zmiana(); rys(); })),
      nag('Drążek'), grupa('Czułość drążka', ...[[.7, 'Spokojny'], [1, 'Zwykły'], [1.25, 'Czuły']].map(([v, n]) => wybor(n, v < 1 ? 'mniejsze wychylenia, łatwiej o precyzję' : v > 1 ? 'większe wychylenia, szybsza reakcja' : 'dla klawiatury i pada', Math.abs(czu - v) < .01, () => { cfg.szczul = v; o.zmiana(); rys(); }))),
      E('div', { className: 'lis' }, prz('Drążek na W S A D', 'Strzałki przejmują wtedy nogi i hamulce.', cfg.szwasd, () => { cfg.szwasd = !cfg.szwasd; o.zmiana(); rys(); }), prz('Odwrócona góra i dół', 'Strzałka w górę podnosi nos.', cfg.szodwr, () => { cfg.szodwr = !cfg.szodwr; o.zmiana(); rys(); })));
    if (nr >= 0) el.querySelectorAll('button')[nr]?.focus({ preventScroll: true }); }; rys(); el.odswiez = rys; return el;
}
