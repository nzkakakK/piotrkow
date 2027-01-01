// Pad: wibracje i obsługa menu, sklepów oraz mapy bez myszy; samą jazdę czyta readInput w main.js
const $ = q => document.querySelector(q), first = () => { for (const g of navigator.getGamepads?.() || []) if (g?.connected) return g; };
export const pad = { on: false, t: -1e9, znaki: null };
/* mocny i słaby silnik 0..1, czas w ms; gdy pad tego nie umie, nic się nie dzieje */
export function drgaj(mocno, lekko, ms) { if (!pad.on) return; const a = first()?.vibrationActuator; a?.playEffect?.('dual-rumble', { startDelay: 0, duration: ms, strongMagnitude: Math.min(1, mocno), weakMagnitude: Math.min(1, lekko) })?.catch?.(() => {}); }
const seen = e => e.offsetParent !== null && !e.disabled && e.getClientRects().length;
const okno = () => $('#lotmenu') && !$('#lotmenu').hidden ? $('#lotmenu') : $('#tlot') && !$('#tlot').hidden ? $('#tlot') : !$('#auto').hidden ? $('#auto') : !$('#shop').hidden ? $('#shop') : !$('#mapa').hidden ? $('#mapa') : !document.body.classList.contains('play') && !$('#menu').hidden ? $('#menu') : null;
let prev = {}, rep = 0, dir = '';
const lista = o => [...o.querySelectorAll('button,input,select,summary')].filter(seen);
/* najbliższy element w kierunku ruchu: liczy się odległość, a bardziej odchylenie w bok */
function idz(o, d) {
  const l = lista(o), a = l.includes(document.activeElement) ? document.activeElement : null; if (!a) { (o.querySelector('#go') || l[0])?.focus(); return; }
  if (a.tagName === 'SELECT' && (d === 'l' || d === 'r')) { const n = a.selectedIndex + (d === 'r' ? 1 : -1); if (n >= 0 && n < a.options.length) { a.selectedIndex = n; a.dispatchEvent(new Event('change', { bubbles: true })); return; } }
  if (a.type === 'range' && (d === 'l' || d === 'r')) { { const k = +a.step || 1, n = o.id === 'tlot' ? Math.max(1, Math.round((a.max - a.min) / k / 40)) * k : .5; a.value = +a.value + (d === 'r' ? n : -n); } a.dispatchEvent(new Event('input', { bubbles: true })); return; }
  const r = a.getBoundingClientRect(), x = (r.left + r.right) / 2, y = (r.top + r.bottom) / 2; let b, bd = 1e9; for (const e of l) { if (e === a) continue; const q = e.getBoundingClientRect(), dx = (q.left + q.right) / 2 - x, dy = (q.top + q.bottom) / 2 - y, f = d === 'l' ? -dx : d === 'r' ? dx : d === 'u' ? -dy : dy, s = Math.abs(d === 'l' || d === 'r' ? dy : dx); if (f < 4) continue; const c = f + s * 2.2; if (c < bd) { bd = c; b = e; } }
  if (b) { b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
}
/* zwraca true, gdy pad obsługuje teraz okno, a nie grę */
export function padMenu(dt, back) {
  const g = first(); if (!g) { pad.on = false; return false; } const b = i => (g.buttons[i]?.value || 0) > .5; if (g.buttons.some(q => q.pressed) || g.axes.some(v => Math.abs(v) > .4)) { pad.on = true; pad.t = performance.now(); } document.body.classList.toggle('zpadem', pad.on);
  const o = okno(), n = { a: b(0), b: b(1), s: b(9) }, e = k => n[k] && !prev[k]; if (!o) { prev = n; dir = ''; return false; }
  const jaz = o.id === 'auto' || o.id === 'tlot', X = g.axes[0] || 0, Y = g.axes[1] || 0, d = b(12) || !jaz && Y < -.55 ? 'u' : b(13) || !jaz && Y > .55 ? 'd' : b(14) || !jaz && X < -.55 ? 'l' : b(15) || !jaz && X > .55 ? 'r' : ''; if (d !== dir) { dir = d; rep = .38; if (d) idz(o, d); } else if (d && (rep -= dt) < 0) { rep = .11; idz(o, d); }
  if (e('a')) { const a = document.activeElement; if (o.contains(a)) a.click(); else idz(o, 'd'); } if (e('b')) back(o.id); if (e('s') && o.id === 'menu') $('#go').click(); prev = n; return jaz ? 'jazda' : true;
}
addEventListener('keydown', () => { pad.on = false; document.body.classList.remove('zpadem'); }); addEventListener('pointerdown', () => { pad.on = false; document.body.classList.remove('zpadem'); });
