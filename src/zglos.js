// Współrzędne na ekranie i zaznaczanie miejsc do poprawy: F7 początek i koniec brakującego parkingu, F8 miejsce, w którym coś jest źle
export function createZglos({ cfg, save, toast, gdzie }) {
  const $ = q => document.querySelector(q), el = $('#wsp'), L = cfg.znaki ||= []; let t = 0, pocz = null; const ws = document.createElement('b'), op = document.createElement('small'); el.append(ws, op);
  const r = v => Math.round(v * 10) / 10, wiersz = q => q[0] === 'P' ? `PARKING ${q[1]},${q[2]} > ${q[3]},${q[4]}  ${q[5]}` : `ŹLE ${q[1]},${q[2]} K${q[3]}  ${q[4]}`;
  const lista = () => { const e = $('#mzgl'); if (!e) return; e.textContent = ''; const p = document.createElement('p'); p.className = 'opis'; p.textContent = L.length ? `Zaznaczonych miejsc: ${L.length}` : 'Jeszcze nic nie zaznaczono.'; e.append(p); for (const q of L.slice(-12).reverse()) { const d = document.createElement('div'); d.textContent = wiersz(q); e.append(d); } };
  document.addEventListener('keydown', e => { if (e.code !== 'F7' && e.code !== 'F8' || e.repeat) return; e.preventDefault(); const g = gdzie(); if (!g) return;
    if (e.code === 'F8') { L.push(['X', r(g.x), r(g.z), g.k, g.ul]); toast(`Zaznaczono: tu coś jest źle (${L.length})`); }
    else if (!pocz) { pocz = g; toast('Początek parkingu. Podjedź na jego koniec i jeszcze raz F7'); return; }
    else { L.push(['P', r(pocz.x), r(pocz.z), r(g.x), r(g.z), g.ul]); toast(`Zaznaczono parking, ${Math.round(Math.hypot(g.x - pocz.x, g.z - pocz.z))} m (${L.length})`); pocz = null; } save(); });
  $('#mzglk').onclick = async () => { try { await navigator.clipboard.writeText(L.map(wiersz).join('\n') || 'brak'); toast('Skopiowano, wklej mi to w wiadomości'); } catch { toast('Przeglądarka nie pozwala kopiować, zrób zdjęcie listy'); } };
  $('#mzglu').onclick = () => { L.pop(); save(); lista(); }; $('#mzglc').onclick = () => { L.length = 0; save(); lista(); };
  return { lista, update(dt, widac) { if ((t -= dt) > 0) return; t = .2; const g = widac && gdzie(); el.hidden = !g; if (g) { op.textContent = pocz ? 'F7 koniec parkingu   F8 źle' : `F7 brak parkingu   F8 źle${L.length ? `   zaznaczone: ${L.length}` : ''}`; ws.textContent = `${Math.round(g.x)}, ${Math.round(g.z)}  K${g.k}`; } } };
}
