// Rysowanie przyrządów szybowcowych na płótnie. Te same tarcze trafiają na tablicę w kabinie i do podglądu na ekranie.
const P2 = Math.PI * 2, st = Math.PI / 180;
function tarcza(x, r) { const g = x.createRadialGradient(-r * .2, -r * .25, r * .1, 0, 0, r); g.addColorStop(0, '#1d2022'); g.addColorStop(1, '#0c0e0f'); x.fillStyle = '#2b2e30'; x.beginPath(); x.arc(0, 0, r, 0, P2); x.fill(); x.fillStyle = g; x.beginPath(); x.arc(0, 0, r * .93, 0, P2); x.fill(); }
function kreski(x, r, n, a0, a1, d, w, k = '#f1f1ea') { x.strokeStyle = k; x.lineWidth = r * w; x.beginPath(); for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, c = Math.cos(a), s = Math.sin(a); x.moveTo(c * r * (.88 - d), s * r * (.88 - d)); x.lineTo(c * r * .88, s * r * .88); } x.stroke(); }
function igla(x, r, a, dl = .78, k = '#ffffff', w = .05) { x.save(); x.rotate(a); x.fillStyle = '#00000080'; x.beginPath(); x.moveTo(-r * .16, r * .04); x.lineTo(r * dl, r * .045); x.lineTo(-r * .16, r * .08); x.fill(); x.fillStyle = k; x.beginPath(); x.moveTo(-r * .16, -r * w * .7); x.lineTo(r * dl * .9, -r * w * .45); x.lineTo(r * dl, 0); x.lineTo(r * dl * .9, r * w * .45); x.lineTo(-r * .16, r * w * .7); x.fill(); x.restore(); x.fillStyle = '#3a3e40'; x.beginPath(); x.arc(0, 0, r * .1, 0, P2); x.fill(); }
const txt = (x, t, u, v, s, k = '#f1f1ea', al = 'center') => { x.fillStyle = k; x.font = `600 ${s}px Saira,sans-serif`; x.textAlign = al; x.textBaseline = 'middle'; x.fillText(t, u, v); }, luk = (x, r, a, b, k, w = .06) => { x.strokeStyle = k; x.lineWidth = r * w; x.beginPath(); x.arc(0, 0, r * .85, a, b); x.stroke(); };
/* prędkość od 0 do 240 km/h, tarcza zagęszczona u góry skali */
const aV = v => -90 * st + (v < 50 ? v / 50 * 24 : 24 + (v - 50) / 190 * 312) * st;
/* odczyt cyfrowy na tarczy w pasku na dole ekranu: ma być czytelny bez powiększania */ const cyfry = (x, r, s) => { x.fillStyle = '#050606ee'; x.beginPath(); x.roundRect(-r * .46, r * .16, r * .92, r * .46, r * .08); x.fill(); txt(x, s, 0, r * .405, r * .42, '#fff'); };
export const TARCZE = {
  predkosc(x, r, d) { tarcza(x, r); const V = d.V; luk(x, r, aV(68), aV(V.ra), '#2f9e4f'); luk(x, r, aV(V.ra), aV(V.ne), '#e6b422'); for (let v = 50; v <= 240; v += 10) { const a = aV(v), g = v % 50 === 0 || v % 20 === 0; kreski(x, r, 0, a, a, g ? .13 : .07, g ? .02 : .012); } for (let v = 60; v <= 240; v += d.duze ? 40 : 20) txt(x, v, Math.cos(aV(v)) * r * .62, Math.sin(aV(v)) * r * .62, r * (d.duze ? .19 : .155)); kreski(x, r, 0, aV(V.ne), aV(V.ne), .2, .035, '#e23b2e'); { const a = aV(95), c = Math.cos(a), s = Math.sin(a); x.fillStyle = '#e6b422'; x.beginPath(); x.moveTo(c * r * .8, s * r * .8); x.lineTo(Math.cos(a - .07) * r * .92, Math.sin(a - .07) * r * .92); x.lineTo(Math.cos(a + .07) * r * .92, Math.sin(a + .07) * r * .92); x.fill(); } if (d.vt) { /* zielony znacznik: prędkość z trymera */ const a = aV(d.vt), p = (b, q) => [Math.cos(b) * r * q, Math.sin(b) * r * q]; x.fillStyle = '#5fd07a'; x.beginPath(); x.moveTo(...p(a, .82)); x.lineTo(...p(a - .10, 1)); x.lineTo(...p(a + .10, 1)); x.fill(); } if (!d.duze) txt(x, 'km/h', 0, r * .32, r * .13, '#b9bcb6'); igla(x, r, aV(Math.min(240, Math.max(0, d.ias * 3.6)))); if (d.duze) cyfry(x, r, Math.round(d.ias * 3.6)); },
  wysokosc(x, r, d) { tarcza(x, r); const h = d.wysM; kreski(x, r, 50, -90 * st, 270 * st, .05, .012); kreski(x, r, 10, -90 * st, 270 * st, .13, .02); for (let i = 0; i < 10; i++) { const a = (i * 36 - 90) * st; txt(x, i, Math.cos(a) * r * .63, Math.sin(a) * r * .63, r * .2); } igla(x, r, (h / 10000 * 360 - 90) * st, .42, '#cfd2cc', .07); igla(x, r, (h / 1000 * 360 - 90) * st); if (d.duze) return cyfry(x, r, Math.round(h)); x.fillStyle = '#050606e0'; x.fillRect(-r * .36, r * .22, r * .72, r * .25); txt(x, `${Math.round(h)} m`, 0, r * .35, r * .2); },
  wario(x, r, d) { tarcza(x, r); const a = v => Math.PI + Math.sign(v) * Math.min(5, Math.abs(v)) / 5 * 150 * st; for (let v = -5; v <= 5; v += .5) kreski(x, r, 0, a(v), a(v), v % 1 ? .06 : .13, v % 1 ? .012 : .02); for (let v = -5; v <= 5; v++) if (v % 2 || !v || Math.abs(v) === 4 || Math.abs(v) === 2) txt(x, Math.abs(v), Math.cos(a(v)) * r * .62, Math.sin(a(v)) * r * .62, r * (d.duze ? .22 : .17)); if (!d.duze) txt(x, 'm/s', r * .3, 0, r * .13, '#b9bcb6'); if (!d.duze) txt(x, 'TE', r * .3, -r * .2, r * .12, '#7fb8e6'); igla(x, r, a(d.warioN), .55, '#8d9290', .035); igla(x, r, a(d.wario)); if (d.duze) cyfry(x, r, `${d.wario < -.05 ? '−' : d.wario > .05 ? '+' : ''}${Math.abs(d.wario).toFixed(1).replace('.', ',')}`); },
  kula(x, r, d) { tarcza(x, r); x.fillStyle = '#d9dccf'; x.beginPath(); x.ellipse(0, r * .1, r * .72, r * .17, 0, 0, P2); x.fill(); x.fillStyle = '#16181a'; x.fillRect(-r * .16, -r * .08, r * .03, r * .36); x.fillRect(r * .13, -r * .08, r * .03, r * .36); const k = Math.max(-1, Math.min(1, d.kula)); x.beginPath(); x.arc(k * r * .55, r * .1 - Math.abs(k) * r * .02, r * .12, 0, P2); x.fill(); txt(x, 'ŚLIZG', 0, r * .5, r * .13, '#b9bcb6'); },
  busola(x, r, d) { tarcza(x, r); x.save(); x.beginPath(); x.rect(-r * .75, -r * .3, r * 1.5, r * .6); x.clip(); x.fillStyle = '#e9e8dc'; x.fillRect(-r, -r * .3, r * 2, r * .6); for (let k = -60; k <= 60; k += 10) { const q = Math.round((d.kurs + k) / 10) * 10, u = (q - d.kurs) / 45 * r * .75, w = ((q % 360) + 360) % 360; x.fillStyle = '#17191a'; x.fillRect(u - 1, -r * .28, 2, r * (w % 30 ? .12 : .2)); if (w % 30 === 0) txt(x, w === 0 ? 'N' : w === 90 ? 'E' : w === 180 ? 'S' : w === 270 ? 'W' : w / 10, u, r * .08, r * .26, '#17191a'); } x.fillStyle = '#e23b2e'; x.fillRect(-1.5, -r * .3, 3, r * .6); x.restore(); txt(x, 'KURS', 0, r * .55, r * .13, '#b9bcb6'); },
  g(x, r, d) { tarcza(x, r); const a = n => Math.PI + (n - 1) / 6 * 270 * st; luk(x, r, a(-2.65), a(5.3), '#2f9e4f', .04); kreski(x, r, 0, a(5.3), a(5.3), .18, .03, '#e23b2e'); kreski(x, r, 0, a(-2.65), a(-2.65), .18, .03, '#e23b2e'); for (let n = -2; n <= 6; n++) { kreski(x, r, 0, a(n), a(n), .12, .018); txt(x, n, Math.cos(a(n)) * r * .6, Math.sin(a(n)) * r * .6, r * .17); } txt(x, 'g', r * .28, r * .3, r * .16, '#b9bcb6'); igla(x, r, a(Math.max(-3, Math.min(6.4, d.nMax))), .6, '#d8a13a', .02); igla(x, r, a(Math.max(-3, Math.min(6.4, d.n)))); },
};
export function rysuj(x, k, u, v, r, d) { x.save(); x.translate(u, v); TARCZE[k](x, r, d); x.restore(); }
/* Stała, proszkowana powłoka bez losowania nowego szumu w każdej klatce. */
let podklad;
function blacha() {
  const c=document.createElement('canvas');
  c.width=1024; c.height=700;
  const x=c.getContext('2d'), a=x.createImageData(1024,700);
  let seed=3050;
  for(let i=0;i<a.data.length;i+=4){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const y=i/(4*1024*700), v=33+10*Math.sin(y*3.9)+(seed>>>28)*.55;
    a.data[i]=v-4; a.data[i+1]=v; a.data[i+2]=v+3; a.data[i+3]=255;
  }
  x.putImageData(a,0,0);
  for(const [u,v,r] of [[190,190,168],[546,190,168],[850,205,150],[170,520,125],[440,530,125],[700,540,118]]){
    const g=x.createRadialGradient(u,v+6,r-6,u,v+6,r+22);
    g.addColorStop(0,'#000c'); g.addColorStop(1,'#0000');
    x.fillStyle=g; x.fillRect(u-r-24,v-r-24,2*r+48,2*r+56);
  }
  return c;
}

export function tablica(x, d) {
  x.drawImage(podklad ||= blacha(),0,0); x.fillStyle = '#1b1d1f'; for (const [u, v] of [[24, 24], [1000, 24], [24, 676], [1000, 676]]) { x.beginPath(); x.arc(u, v, 9, 0, P2); x.fill(); }
  rysuj(x, 'predkosc', 190, 190, 168, d); rysuj(x, 'wario', 546, 190, 168, d); rysuj(x, 'wysokosc', 850, 205, 150, d); rysuj(x, 'kula', 170, 520, 125, d); rysuj(x, 'busola', 440, 530, 125, d); rysuj(x, 'g', 700, 540, 118, d);
  x.fillStyle = '#e9e8dc'; x.fillRect(840, 400, 160, 220); x.textAlign = 'left'; ['VNE 215', 'VRA 160', 'VA  150', 'VW  110', 'DOSK. 85', 'MIN  75'].forEach((t, i) => txt(x, t, 852, 424 + i * 34, 25, '#17191a', 'left')); txt(x, 'SP-3050', 512, 684, 24, '#d8dad4');
}
