// Panel auta: światła, lampka w kabinie, ustawienia jazdy oraz stan auta z listą napraw i cenami
import { stylAuta } from './zegary.js';
import { ZAWIAS } from './funkcje.js';
import { nastawy, opisNapedu } from './naped.js';
const $ = q => document.querySelector(q), zl = n => n.toLocaleString('pl-PL') + ' zł';
/* nazwy trybów i to, co naprawdę robią */
export const nazwyTrybow = S => /^(elektryk|taxiE|model3|modelsp)$/.test(S.type) ? ['Chill', 'Standard', 'Sport'] : TRYBY;
const OPIS = ['łagodny gaz, wcześniejsza zmiana biegów, mniejsze spalanie, mocniejszy odzysk', 'ustawienie fabryczne', 'ostry gaz, wyższe obroty, szybszy układ kierowniczy, twardsze zawieszenie, luźniejsze ESP'];
export const SWIATLA = ['Auto', 'Wyłączone', 'Pozycyjne', 'Mijania'], TRYBY = ['Eko', 'Normalny', 'Sport'];
export function createPanel(g) { // g: { car, lt, toast, warsztat(): cel na mapie, daleko(): m do warsztatu }
  const el = $('#auto'), ui = { on: false }; let t = 0, klucz = '', btn = [];
  const e = (tag, cls, txt, kids = []) => { const o = document.createElement(tag); if (cls) o.className = cls; if (txt !== undefined) o.textContent = txt; o.append(...kids); return o; };
  const guzik = (txt, on, f, cls = '') => { const b = e('button', cls + (on ? ' on' : ''), txt); b.type = 'button'; b.setAttribute('aria-pressed', !!on); b.onclick = () => { f(); render(); }; btn.push(b); return b; };
  const wybor = (naz, l, i, f) => e('div', 'rz', undefined, [e('span', '', naz), e('div', 'seg', undefined, l.map((n, k) => guzik(n, k === i, () => f(k))))]);
  const pasek = (n, v, opis) => { const b = e('i'); b.style.width = Math.round(v * 100) + '%'; b.style.background = v > .85 ? '#5fd07a' : v > .5 ? '#ffc04a' : '#ff5b48'; return e('div', 'st', undefined, [e('span', '', n), e('div', 'ps', undefined, [b]), e('em', '', opis || Math.round(v * 100) + '%')]); };
  function render() {
    const c = g.car(), lt = g.lt; if (!c) return zamknij(); const f = document.activeElement, idx = btn.indexOf(f), S = c.sp, d = c.dmg, s = d.stan; btn = []; el.replaceChildren(); el.dataset.styl = stylAuta(S);
    el.append(e('header', '', undefined, [e('b', '', S.n), e('small', '', `${S.d} · ${S.elek ? 'jeden bieg' : S.aut ? 'automat' : 'skrzynia manualna'}`)]));
    el.append(e('h3', '', 'Światła'), wybor('Tryb', SWIATLA, lt.m, k => { lt.m = k; }), e('div', 'gr', undefined, [
      guzik('Drogowe', lt.far, () => { lt.far = lt.far ? 0 : 1; if (lt.far && lt.m !== 3) lt.m = 3; }), guzik('Przeciwmgielne przód', lt.pp, () => { lt.pp = lt.pp ? 0 : 1; }), guzik('Przeciwmgielne tył', lt.pt, () => { lt.pt = lt.pt ? 0 : 1; }), guzik('Awaryjne', lt.haz, () => { lt.haz = !lt.haz; lt.l = lt.r = 0; }, 'cz')]));
    { const y = g.syg?.(); if (y) el.append(e('h3', '', 'Sygnały uprzywilejowane'), wybor('Światła błyskowe', ['Wyłączone', 'Włączone'], y.sw, k => y.ustaw(k, k ? y.ton : 0)), wybor('Syrena', y.TONY, y.ton, k => y.ustaw(k || y.sw ? 1 : 0, k)), e('p', 'gra', 'Q: światła, potem syrena. H: zmiana tonu. Kierowcy ustępują z drogi.')); }
    el.append(wybor(S.elek ? 'Napęd' : 'Silnik', ['Zgaszony', 'Włączony'], c.zga ? 0 : 1, k => { if (k) c.odpal(); else c.zgas(); }));
    el.append(wybor('Lampka w kabinie', ['Wyłączona', 'Przy drzwiach', 'Włączona'], lt.kab, k => { lt.kab = k; }));
    { const F = g.funkcje(), st = c.fn || { c: {} }; if (F.length) el.append(e('h3', '', 'Funkcje auta'), e('div', 'gr', undefined, F.map(([id, n], i) => guzik(`${i + 1} ${n}${id === 'poziom' ? ': ' + ZAWIAS[st.c.poziom || 0].toLowerCase() : ''}`, id === 'pokaz' ? st.pokaz > 0 : st.c[id], () => g.funkcja(i))))); }
    { const r = g.radio; el.append(e('h3', '', 'Radio'), e('div', 'gr', undefined, [...r.STACJE.map((q, i) => guzik(`${q.n} ${q.f}`, g.cfg.radio === i, () => r.ustaw(i))), ...(r.wlasna() ? [guzik('Własna stacja', g.cfg.radio === r.STACJE.length, () => r.ustaw(r.STACJE.length))] : []), guzik('Wyłączone', g.cfg.radio < 0, () => r.ustaw(-1))])); const u = r.utwor; if (u && g.cfg.radio >= 0) el.append(e('p', 'gra', `Teraz: ${u.t}, ${u.a}`)); }
    { const N = nastawy(S), q = opisNapedu(S); el.append(e('h3', '', 'Napęd')); if (N) el.append(wybor('Nastawa', N.map(x => x.n), c.nst || 0, k => { c.nst = k; g.toast('Napęd: ' + N[k].n); }), e('p', 'gra', N[c.nst || 0].o)); else el.append(e('p', 'gra', q.n)); }
    if (!S.bezEsp || S.tryby) { el.append(e('h3', '', 'Jazda')); if (S.tryby) { const N = nazwyTrybow(S), i = S.tryby.indexOf(c.tryb); el.append(wybor('Tryb jazdy', S.tryby.map(k => N[k]), i, k => { c.tryb = S.tryby[k]; g.toast('Tryb ' + N[c.tryb]); }), e('p', 'gra', `${N[c.tryb] ?? 'Normalny'}: ${OPIS[c.tryb]}`)); } if (!S.bezEsp) el.append(wybor('ESP i kontrola trakcji', ['Włączone', 'Wyłączone'], c.bezEsp ? 1 : 0, k => { c.bezEsp = !!k; })); if (!S.bezAbs) el.append(wybor('ABS', ['Włączony', 'Wyjęty bezpiecznik'], c.bezAbs ? 1 : 0, k => { c.bezAbs = !!k; })); }
    el.append(e('h3', '', 'Stan auta'), pasek(S.elek ? 'Napęd' : 'Silnik', s.silnik, d.zal ? 'zalany' : undefined), pasek('Zawieszenie', s.zawieszenie), pasek('Opony', s.opony, d.flat.some(Boolean) ? `przebite: ${d.flat.filter(Boolean).length}` : undefined), pasek('Nadwozie', s.nadwozie));
    { const p = g.gos.pal, k = p.ile(S); el.append(pasek(S.elek ? 'Bateria' : 'Paliwo', k, `${Math.round(p.stan(S))} ${p.j(S)}`)); }
    const L = d.lista(); if (L.length) { el.append(e('ul', '', undefined, [...L.map(q => e('li', '', undefined, [e('span', '', q.n), e('b', '', zl(q.p))])), e('li', 'sum', undefined, [e('span', '', 'Razem w warsztacie'), e('b', '', zl(L.reduce((a, q) => a + q.p, 0)))])])); el.append(guzik('Prowadź do warsztatu', false, () => { g.warsztat(); zamknij(); }, 'duzy')); } else el.append(e('p', '', 'Nic nie wymaga naprawy.'));
    el.append(guzik('Portfel (I)', false, () => { zamknij(); g.portfel(); }, 'duzy')); const x = guzik('Zamknij (K)', false, zamknij, 'zam'); x.onclick = zamknij; el.append(x); if (idx >= 0) btn[Math.min(idx, btn.length - 1)]?.focus({ preventScroll: true }); klucz = znak(c);
  }
  const znak = c => [c.sp.type, g.syg?.()?.sw, g.syg?.()?.ton, JSON.stringify(c.fn?.c || 0), c.fn?.pokaz > 0, c.zga, g.lt.m, g.lt.far, g.lt.pp, g.lt.pt, g.lt.haz, g.lt.kab, c.tryb, c.nst, c.bezEsp, c.bezAbs, ...Object.values(c.dmg.stan).map(v => Math.round(v * 50)), c.dmg.zal, c.dmg.flat.join(''), g.cfg.radio, g.radio.utwor?.p].join();
  function otworz() { if (!g.car()) return; ui.on = true; el.hidden = false; document.body.classList.add('auto'); render(); } function zamknij() { if (!ui.on) return; ui.on = false; el.hidden = true; el.contains(document.activeElement) && document.activeElement.blur(); document.body.classList.remove('auto'); }
  return { ui, zamknij, przelacz: () => ui.on ? zamknij() : otworz(), update(dt) { if (!ui.on || (t -= dt) > 0) return; t = .25; const c = g.car(); if (!c) zamknij(); else if (znak(c) !== klucz) render(); } };
}
