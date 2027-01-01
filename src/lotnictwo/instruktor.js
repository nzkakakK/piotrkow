// Instruktor z tylnego miejsca, a w lotach samodzielnych kierownik lotów przez radio: patrzy na te same odczyty co ćwiczenia i odzywa się, gdy jest po co. Bez grafiki; napis i głos są w createGlos.
const B = { /* klucz: [ważność, co ile sekund, po ilu sekundach trwania] */ przec: [9, 7, .25], wolnoL: [9, 7, .3], wolno: [8, 9, .8], szybko: [8, 9, .5], szybkoL: [7, 9, .5], wyrown: [8, 20, .1], stromo: [5, 16, 1.5], kula: [3, 22, 3], daleko: [6, 45, 2], hamow: [4, 30, 4], nisko: [6, 40, 1], prost: [4, 20, 1.2], podw: [9, 6, .3], schow: [2, 70, 14], woda: [5, 40, 2] };
export class Instruktor {
  constructor() { this.zeruj(); }
  zeruj() { this.t = 0; this.os = -9; this.b = {}; this.tr = {}; this.vy = 0; this.lot = 0; }
  /* c: odczyty jak w szkoleniu oraz odl [m od lotniska], krazy, usterka ias. Zwraca zdanie albo null */
  krok(dt, c) {
    this.t += dt; const u = []; if (!c.ziemia) { this.lot += dt; this.vy = c.wys < 1.5 ? Math.min(this.vy, c.vy) : 0; }
    if (c.ziemia) { if (this.lot > 20 && c.v < 1) { const v = this.vy; this.lot = 0; this.vy = 0; return v > -.8 ? 'Ładne, miękkie przyziemienie.' : v > -1.7 ? 'Dobre lądowanie.' : 'Twardo. Następnym razem zacznij wyrównywać wcześniej.'; } }
    else if (c.lina) { if (c.wys > 30 && c.ias < 78) u.push(['wolnoL', 'Za wolno! Oddaj drążek.']); if (c.ias > 114) u.push(['szybkoL', 'Za szybko. Oddaj trochę drążek.']); if (Math.abs(c.roll) > 14) u.push(['prost', c.roll > 0 ? 'Skrzydła równo, lotka w lewo.' : 'Skrzydła równo, lotka w prawo.']); }
    else { /* typ z chowanym kołem i wodą */ if (c.podw !== undefined) { if (c.podw < .5 && (c.ham > .1 && c.wys < 450 || c.wys < 110 && c.vy < .3)) u.push(['podw', 'Koło! Wypuść podwozie.']); if (c.podw > .9 && c.wys > 260 && c.ham < .05 && !c.krag) u.push(['schow', 'Możesz schować koło, polecisz dalej.']); if (c.woda > 15 && !c.zrzut && c.wys < 260) u.push(['woda', 'Zrzuć wodę przed lądowaniem.']); } if (c.sep > .28) u.push(['przec', 'Przeciągnięcie! Oddaj drążek.']); else if (c.wys > 3 && c.ias < 66) u.push(['wolno', 'Za wolno. Nos niżej.']); if (c.ias > 175) u.push(['szybko', 'Za szybko. Łagodnie ściągnij.']);
      if (Math.abs(c.roll) > 52 && c.sep < .28) u.push(['stromo', 'Za stromy zakręt. Zmniejsz przechył.']); if (Math.abs(c.kula) > .55 && c.wys > 20 && c.ias > 60) u.push(['kula', c.kula > 0 ? 'Kulka po prawej. Dodaj prawej nogi.' : 'Kulka po lewej. Dodaj lewej nogi.']);
      if (c.wys < 7 && c.vy < -1.7 && c.ias > 70) u.push(['wyrown', 'Wyrównuj!']); if (c.ham > .3 && c.wys > 250 && c.ias < 120) u.push(['hamow', 'Masz wysunięte hamulce.']); if (c.odl !== undefined) { const zap = c.wys - c.odl / 24; if (c.odl > 2500 && zap < 120) u.push(['daleko', zap < 0 && c.wys < 320 ? 'Nie dolecimy. Wybierz pole do lądowania.' : 'Wracamy w stronę lotniska, kończy się zapas wysokości.']); else if (c.odl < 2500 && c.wys < 190 && c.krazy) u.push(['nisko', 'Za nisko na krążenie. Wchodzimy w krąg do lądowania.']); } }
    for (const k in this.tr) if (!u.some(q => q[0] === k)) this.tr[k] = 0; let n = null; for (const [k, t] of u) { const [w, co, po] = B[k]; this.tr[k] = (this.tr[k] || 0) + dt; if (this.tr[k] < po || this.t - (this.b[k] ?? -99) < co) continue; if (!n || w > n[2]) n = [k, t, w]; }
    if (!n || this.t - this.os < (n[2] > 7 ? 1.5 : 4.5)) return null; this.b[n[0]] = this.os = this.t; return n[1];
  }
}
/* tekst ćwiczenia bez nazw klawiszy w nawiasach i skrótów, których głos nie przeczyta dobrze */
export const doMowy = t => t.replace(/\s*\([^)]*\)/g, '').replace(/ok\./g, 'około').replace(/km\/h/g, 'kilometrów na godzinę').replace(/m\/s/g, 'metrów na sekundę').replace(/(\d) m\b/g, '$1 metrów').replace(/°/g, ' stopni').replace(/\s+/g, ' ');
export function createGlos(cfg) {
  const el = document.createElement('div'); el.id = 'instr'; el.hidden = true; el.setAttribute('role', 'status'); const k = document.createElement('b'), s = document.createElement('span'); el.append(k, s); let t = 0, gl = null;
  const mow = x => { if (cfg.szglos === 0 || !('speechSynthesis' in window)) return; try { const S = window.speechSynthesis, l = S.getVoices(); gl ||= l.find(v => /^pl/i.test(v.lang)); if (!gl) return; const u = new SpeechSynthesisUtterance(doMowy(x)); u.voice = gl; u.lang = 'pl-PL'; u.rate = 1.08; S.cancel(); S.speak(u); } catch { /* bez głosu zostaje napis */ } };
  return { el, powiedz(kto, x, sek) { if (!el.isConnected) document.querySelector('#hud').append(el); k.textContent = kto; s.textContent = x; el.hidden = false; t = sek || 2.5 + x.length * .05; mow(x); }, mow, krok(dt) { if (t > 0 && (t -= dt) <= 0) el.hidden = true; }, cisza() { t = 0; el.hidden = true; try { window.speechSynthesis?.cancel(); } catch { /* brak głosu */ } } };
}
