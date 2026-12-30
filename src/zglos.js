// Współrzędne na ekranie i zaznaczanie miejsc do poprawy, zawsze jednym kliknięciem: F1 i F2 piesi, F6 fałszywy koniec drogi, F7 brakujący parking, F8 auta stojące bez sensu, F9 coś innego
const TYP = { F1: ['PIESZY NIE TU', 'pieszy nie tu'], F2: ['PIESZY WARIUJE', 'pieszy wariuje'], F6: ['KONIEC DROGI', 'fałszywy koniec drogi'], F7: ['PARKING', 'brak parkingu'], F8: ['AUTA', 'auta bez sensu'], F9: ['ŹLE', 'inny błąd'] };
const STARE = { P: 'F7', A: 'F8', X: 'F9' };
export function createZglos({ cfg, save, toast, gdzie, auta, piesi, droga }) {
  const $ = q => document.querySelector(q), el = $('#wsp'), L = cfg.znaki ||= []; let t = 0; const ws = document.createElement('b'), op = document.createElement('small'), op2 = document.createElement('small'); el.append(ws, op, op2);
  const r = v => Math.round(v * 10) / 10, lp = a => a.map(q => q.join(',')).join(' ');
  /* wpisy sprzed dodania pieszych i dróg mają inny układ; nic z zebranej listy nie przepada */
  const wiersz = q => { const k = STARE[q[0]]; if (k) return q[0] === 'A' ? `AUTA ${q[1]},${q[2]}  [${lp(q[3])}]  ${q[4]}` : q.length > 5 ? `PARKING ${q[1]},${q[2]} > ${q[3]},${q[4]}  ${q[5]}` : `${TYP[k][0]} ${q[1]},${q[2]} K${q[3]}  ${q[4]}`; return `${TYP[q[0]]?.[0] || 'ŹLE'} ${q[1]},${q[2]} K${q[3]}  ${q[4]}${q[5] ? '  ' + q[5] : ''}`; };
  const lista = () => { const e = $('#mzgl'); if (!e) return; e.textContent = ''; const p = document.createElement('p'); p.className = 'opis'; p.textContent = L.length ? `Zaznaczonych miejsc: ${L.length}` : 'Jeszcze nic nie zaznaczono.'; e.append(p); for (const q of L.slice(-12).reverse()) { const d = document.createElement('div'); d.textContent = wiersz(q).slice(0, 110); e.append(d); } };
  /* ostatnie 6 s drogi każdego pieszego w pobliżu: gdy ktoś zacznie wariować, klika się już po fakcie */
  const HIS = new WeakMap(); const pamietaj = g => { for (const p of piesi(g.x, g.z, 45)) { let h = HIS.get(p); if (!h) HIS.set(p, h = []); h.push([r(p.x), r(p.z)]); if (h.length > 30) h.shift(); } };
  const opisP = (p, slad) => `[${r(p.x)},${r(p.z)} odc${p.e?.i ?? '?'}${['stand', 'panic', 'down', 'prz'].filter(k => p[k] > 0).map(k => ' ' + k).join('')}${['bus', 'mate', 'cel', 'sit', 'road', 'naj', 'rower', 'dog'].filter(k => p[k]).map(k => ' ' + k).join('')} v${r(p.sp || 0)} odst${r(p.lag || 0)}${slad ? ' ślad ' + lp((HIS.get(p) || []).filter((_, i) => i % 3 === 0)) : ''}]`;
  document.addEventListener('keydown', e => { const T = TYP[e.code]; if (!T || e.repeat || e.ctrlKey || e.altKey || e.metaKey) return; const g = gdzie(); if (!g) return; e.preventDefault(); let co = '', tekst = `Zaznaczono: ${T[1]}`;
    if (e.code === 'F8') { const a = auta(g.x, g.z); co = `[${lp(a.map(q => [r(q.x), r(q.z)]))}]`; tekst = a.length ? `Zaznaczono auta obok: ${a.length}` : 'Zaznaczono miejsce, ale nie widzę tu zaparkowanych aut'; }
    else if (e.code === 'F1' || e.code === 'F2') { /* najpierw ci, na których patrzy kamera */ const kx = Math.sin(g.k * Math.PI / 180), kz = -Math.cos(g.k * Math.PI / 180), a = piesi(g.x, g.z, 40).map(p => { const X = p.x - g.x, Z = p.z - g.z, d = Math.hypot(X, Z) || .1; return [d * (1.6 - (X * kx + Z * kz) / d), p]; }).sort((x, y) => x[0] - y[0]).slice(0, 3).map(q => q[1]); co = a.map(p => opisP(p, e.code === 'F2')).join(' '); if (!a.length) tekst = 'Zaznaczono miejsce, ale nie widzę tu żadnego pieszego'; }
    else if (e.code === 'F6') co = droga(g.x, g.z);
    L.push([e.code, r(g.x), r(g.z), g.k, g.ul, co]); toast(`${tekst} (${L.length})`); save(); });
  $('#mzglk').onclick = async () => { try { await navigator.clipboard.writeText(L.map(wiersz).join('\n') || 'brak'); toast('Skopiowano, wklej mi to w wiadomości'); } catch { toast('Przeglądarka nie pozwala kopiować, zrób zdjęcie listy'); } };
  $('#mzglu').onclick = () => { L.pop(); save(); lista(); }; $('#mzglc').onclick = () => { L.length = 0; save(); lista(); };
  op.textContent = ['F1', 'F2', 'F6'].map(k => `${k} ${TYP[k][1]}`).join('   ');
  return { lista, update(dt, widac) { if ((t -= dt) > 0) return; t = .2; const g = widac && gdzie(); el.hidden = !g; if (!g) return; pamietaj(g); op2.textContent = ['F7', 'F8', 'F9'].map(k => `${k} ${TYP[k][1]}`).join('   ') + (L.length ? `   (${L.length})` : ''); ws.textContent = `${Math.round(g.x)}, ${Math.round(g.z)}  K${g.k}`; } };
}
