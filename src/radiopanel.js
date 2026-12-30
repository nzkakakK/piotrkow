// Radio na ekranie: pod pieniędzmi stacja i utwór, po rozwinięciu (O) lista stacji, głośność i wyłącznik
import { STACJE } from './radio.js';
export function createRadioPanel(g) { // g: { radio, cfg, auto(): siedzi w aucie, save, mapa(): przed otwarciem }
  const el = document.querySelector('#radio'), ui = { on: false }, r = g.radio; let t = 0, klucz = '';
  const e = (tag, cls, txt, ...kids) => { const o = document.createElement(tag); if (cls) o.className = cls; if (txt !== undefined) o.textContent = txt; o.append(...kids); return o; };
  const guzik = (cls, txt, op, f, ...kids) => { const b = e('button', cls, txt, ...kids); b.type = 'button'; if (op) b.setAttribute('aria-label', op); b.onclick = () => { f(); render(); }; return b; };
  const glos = d => { g.cfg.radioV = Math.round(Math.max(0, Math.min(1, g.cfg.radioV + d)) * 10) / 10; g.save(); };
  const gra = () => g.cfg.radio >= 0, wlasna = () => g.cfg.radio >= STACJE.length;
  const utwor = () => !gra() ? 'Radio wyłączone' : r.blad ? 'Ta stacja nie odpowiada' : wlasna() ? 'Stacja z internetu' : r.utwor && r.gra === g.cfg.radio ? `${r.utwor.t}, ${r.utwor.a}` : 'Strojenie';
  function render() {
    const i = g.cfg.radio, s = STACJE[i], n = !gra() ? 'Radio' : wlasna() ? 'Własna stacja' : s.n; klucz = znak();
    const f = ui.on && el.contains(document.activeElement) ? [...el.querySelectorAll('button')].indexOf(document.activeElement) : -1;
    const gora = e('div', 'rg', undefined, e('div', 'rn', undefined, e('b', '', n), ...(s ? [e('span', 'rf', s.f)] : [])), e('div', 'ru', utwor()));
    if (!ui.on) return el.replaceChildren(gora, e('div', 'rk', undefined, e('span', '', undefined, e('kbd', '', 'PgUp'), '▲'), e('span', '', undefined, e('kbd', '', 'PgDn'), '▼')), e('div', 'ro2', undefined, e('kbd', '', 'O'), 'lista stacji'));
    const L = [...STACJE.map(q => [q.n, `${q.f}, ${q.o}`]), ...(r.wlasna() ? [['Własna stacja', 'adres z ustawień']] : [])];
    el.replaceChildren(gora, e('div', 'rs', undefined, guzik('', '‹', 'Poprzednia stacja', () => r.zmien(-1)), guzik('rw', gra() ? 'Wyłącz' : 'Włącz', '', () => r.wlacz()), guzik('', '›', 'Następna stacja', () => r.zmien(1))),
      e('div', 'rl', undefined, ...L.map(([a, b], k) => { const x = guzik(k === i ? 'on' : '', undefined, '', () => r.ustaw(k), e('kbd', '', String(k + 1)), e('b', '', a), e('small', '', b)); x.setAttribute('aria-pressed', k === i); return x; })),
      e('div', 'rv', undefined, guzik('', '−', 'Ciszej', () => glos(-.1)), e('span', '', `Głośność ${Math.round(g.cfg.radioV * 100)}%`), guzik('', '+', 'Głośniej', () => glos(.1))), e('p', 'ro', 'PgUp i PgDn zmieniają stację, O zamyka'));
    if (f >= 0) el.querySelectorAll('button')[f]?.focus();
  }
  const znak = () => [ui.on, g.cfg.radio, g.cfg.radioV, g.cfg.radioU, r.utwor?.p, r.gra, r.blad].join();
  const otworz = () => { if (!g.auto() || ui.on) return; g.mapa?.(); ui.on = true; el.classList.add('on'); render(); }, zamknij = () => { if (!ui.on) return; if (el.contains(document.activeElement)) document.activeElement.blur(); ui.on = false; el.classList.remove('on'); render(); };
  return { ui, otworz, zamknij, przelacz: () => ui.on ? zamknij() : otworz(),
    /* klawisze działające tylko przy otwartym panelu; jazda działa dalej */
    /* plus i minus działają też przy zamkniętym panelu */ glosnosc(d) { glos(d); return Math.round(g.cfg.radioV * 100); },
    klawisz(c) { if (!ui.on) return false; if (c === 'Escape') zamknij(); else if (/^Digit[1-9]$/.test(c)) { const k = +c[5] - 1; if (k < STACJE.length + (r.wlasna() ? 1 : 0)) r.ustaw(k); } else if (c === 'Digit0') r.wlacz(); else if (c === 'Minus' || c === 'NumpadSubtract') glos(-.1); else if (c === 'Equal' || c === 'NumpadAdd') glos(.1); else return false; render(); return true; },
    update(dt) { if ((t -= dt) > 0) return; t = .25; const a = g.auto(); if (el.hidden === a) el.hidden = !a; if (!a) return zamknij(); if (znak() !== klucz) render(); } };
}
