// Zniszczenia aut: strefy wgnieceń, silnik, zawieszenie i opony; gięcie blach w shaderze; odpryski na jezdni
import { T, std, clamp } from './core.js';
import { relU } from './teren.js';
import { glebokosc, profil } from './zderzenie.js';
export const DMG = { mode: 2 }; // 0 wyłączone, 1 tylko wygląd, 2 wygląd i wpływ na jazdę
/* otoczenie: E — energia potrzebna do złamania [J] (auto 1450 kg: 20 km/h to 22 kJ, 50 km/h 140 kJ, 80 km/h 358 kJ), kg — masa bryły, r — promień wycinania, seg — długość przęsła
   odl — rodzaj odprysków, snd — dźwięk, zero — obiekt rozpada się bez dużej bryły. Czego tu nie ma (ściany, filary, grube drzewa), tego nie da się zniszczyć. */
/* Poniżej energii złamania (E) każda przeszkoda zachowuje się po swojemu: e odbicie, tar tarcie wzdłuż (bariera prowadzi auto, mur je zatrzymuje), dm ile z uderzenia bierze na siebie blacha auta,
   gie ugięcie na 1 m/s i gmax jego granica [m], mec o ile słabnie od uderzeń, okr od jakiej części energii sypią się okruchy; gest hamowanie przy przedzieraniu się [m/s²], prog od jakiej prędkości przestaje trzymać [m/s] */
export const BR = {
  bariera: { E: 5.2e5, kg: 160, e: .06, tar: .3, dm: .62, gie: .055, gmax: .75, mec: .3, okr: 2, iskry: 16, snd: 'metal' }, siatka: { E: 11e3, kg: 26, e: .3, tar: .8, dm: .4, gie: .11, gmax: .6, mec: .7, okr: 2, iskry: 2, snd: 'metal' }, deski: { E: 5.5e3, kg: 34, e: .08, dm: .5, mec: .8, okr: .35, odl: 'drewno', n: 18, sz: 1.5, snd: 'drewno' }, mur: { E: 14e4, kg: 700, seg: 2, zero: 1, e: .04, tar: 1.5, dm: 1.1, mec: .6, okr: .12, odl: 'cegla', n: 34, sz: 2.4, pyl: 2, snd: 'mur' }, znak: { E: 3e3, e: .05, dm: .35, gie: .16, gmax: 1.1, mec: .6, okr: 2, kg: 14, r: .95, iskry: 4, snd: 'metal' }, potykacz: { E: 300, e: .3, dm: .1, kg: 9, r: .6, snd: 'drewno' }, smietnik: { E: 1.5e3, e: .2, dm: .2, kg: 16, r: .5, snd: 'lekki' }, lawka: { E: 5e3, mec: .7, okr: .4, dm: .6, kg: 45, ri: .9, r: 1.1, odl: 'drewno', n: 8, snd: 'drewno' }, donica: { E: 16e3, tar: 1.4, mec: .6, okr: .3, e: .04, kg: 130, r: .7, odl: 'lisc', n: 10, pyl: 1, snd: 'mur' },
  kontener: { E: 6e3, e: .3, dm: .4, kg: 70, r: .72, snd: 'plastik' }, stojak: { E: 6e3, kg: 40, ri: 1.35, r: 1.3, iskry: 5, snd: 'metal' }, poczta: { E: 5e3, kg: 28, r: .5, iskry: 4, snd: 'metal' }, hydrant: { E: 12e3, kg: 45, r: .4, iskry: 6, snd: 'metal' }, skrzynka: { E: 26e3, kg: 90, r: .75, iskry: 14, snd: 'metal' }, slupOgl: { E: 55e3, kg: 420, r: .95, pyl: 1, odl: 'cegla', n: 10, snd: 'mur' },
  lampa4: { E: 18e3, dm: .8, gie: .1, gmax: 1.2, mec: .5, okr: 2, kg: 70, r: .4, iskry: 8, snd: 'metal' }, lampa6: { E: 38e3, gie: .07, gmax: 1, mec: .45, okr: 2, kg: 120, r: .5, iskry: 10, snd: 'metal' }, lampa9: { E: 95e3, gie: .045, gmax: .8, mec: .35, okr: 2, kg: 210, r: .5, iskry: 14, snd: 'metal' }, wiata: { E: 42e3, kg: 380, seg: 99, r: 2.4, ri: 2.4, odl: 'szklo', n: 26, iskry: 8, snd: 'szklo' },
  rogatka: { E: 2.6e3, kg: 26, iskry: 6, snd: 'drewno', odl: 'drewno', n: 7 }, rogatkaS: { E: 38e3, kg: 150, iskry: 18, snd: 'metal' }, szlaban: { E: 1.8e3, kg: 18, iskry: 4, snd: 'drewno', odl: 'drewno', n: 6 }, szlabanS: { E: 26e3, kg: 95, iskry: 14, snd: 'metal' },
  sygnal: { E: 24e3, kg: 85, r: .5, iskry: 16, snd: 'metal' }, sygnalD: { E: 85e3, kg: 230, r: .5, iskry: 18, snd: 'metal' },
  plot: { E: 9e3, e: .14, dm: .6, gie: .07, gmax: .45, mec: .6, okr: 2, kg: 42, iskry: 5, snd: 'metal' }, zywoplot: { E: 9e3, gest: 2300, dlu: 1.1, kg: 60, seg: 2.4, zero: 1, odl: 'lisc', n: 22, sz: 1.3, snd: 'lisc' }, murek: { E: 62e3, e: .05, tar: 1.4, mec: .65, okr: .14, kg: 500, seg: 2, zero: 1, odl: 'cegla', n: 26, sz: 2.2, pyl: 2, snd: 'mur' }, sztachety: { E: 6e3, mec: .8, okr: .35, dm: .5, kg: 40, odl: 'drewno', n: 14, sz: 1.5, snd: 'drewno' }, slupek: { E: 48e3, e: .05, tar: 1.3, mec: .5, okr: .2, kg: 260, odl: 'cegla', n: 14, sz: 1.8, pyl: 2, snd: 'mur' },
  krzak: { E: 1.5e3, gest: 750, dlu: 1.3, kg: 12, zero: 1, odl: 'lisc', n: 16, snd: 'lisc' }, drzewko: { E: 34e3, e: .16, dm: .8, mec: .6, okr: .15, kg: 240, tree: 1, odl: 'lisc', n: 20, snd: 'drewno' }, drzewo: { E: 62e4, e: .05, tar: 1.2, dm: 1.15, mec: .25, okr: .06, kg: 900, tree: 1, odl: 'lisc', n: 26, sz: 1.4, snd: 'drewno' } };
/* siła powolnego pchania [N], przy której rzecz się przewraca, wyrywa albo ustępuje. Czego tu nie ma, tego autem się nie przepchnie */
for (const [k, n] of Object.entries({ potykacz: 80, rogatka: 350, szlaban: 300, smietnik: 260, krzeslo: 80, kontener: 700, znak: 1700, lawka: 1100, stojak: 1500, poczta: 1700, donica: 1900, deski: 1900, sztachety: 2000, siatka: 2300, plot: 3100, slupek: 9500, lampa4: 6500, hydrant: 8500, sygnal: 7500, skrzynka: 7000, drzewko: 9000 })) if (BR[k]) BR[k].pch = n;
const CORNER = .92, SIDE = .5;

export class Damage {
  /* a: [przód lewy, przód prawy, tył lewy, tył prawy], b: [lewy bok przód, lewy tył, prawy przód, prawy tył], wgniecenia w metrach */
  constructor(hl, hw, S) { this.hl = hl; this.hw = hw; this.S = S; this.wa = [0, 0, 0, 0]; this.wb = [0, 0, 0, 0]; this.reset(); }
  reset() {
    this.wa.fill(0); this.wb.fill(0); this.wb0 = this.wd = 0; this.wt = undefined;
    this.widokBend = [0,0,0,0]; this.widokFlat = [0,0,0,0];
    this.a = [0, 0, 0, 0]; this.b = [0, 0, 0, 0]; this.eng = 1; this.bend = [0, 0, 0, 0]; this.flat = [0, 0, 0, 0]; this.n = 0; this.zal = 0; /* dach, wciśnięcie kabiny [m], wystrzelone poduszki, wyciek z chłodnicy 0..1 */ this.dach = this.kab = this.pod = this.ciek = 0; }
  /* blacha gnie się w ok. 0,1 s, a nie przeskakuje: obraz dogania stan. Dach jedzie do shadera w części całkowitej pierwszej liczby boków */
  rysuj(t = performance.now()) {
    const dt = clamp((t - (this.wt ?? t)) / 1000, 0, .1);
    this.wt = t;
    const k = 1 - Math.exp(-dt * 26), guma = 1 - Math.exp(-dt * 13);
    this.wb[0] = this.wb0;
    for (let i = 0; i < 4; i++) {
      this.wa[i] += (this.a[i] - this.wa[i]) * k;
      this.wb[i] += (this.b[i] - this.wb[i]) * k;
      this.widokBend[i] += (this.bend[i] - this.widokBend[i]) * k;
      this.widokFlat[i] += (this.flat[i] - this.widokFlat[i]) * guma;
    }
    this.wb0 = Math.min(.95, this.wb[0]);
    this.wd += (this.dach - this.wd) * k;
    this.wb[0] = this.wb0 + Math.round(this.wd * 40);
    return this;
  }
  /* zgnieciony dach: h w metrach */
  dachuj(h, bok = 0) { if (!DMG.mode || h <= 0) return; this.n++; this.dach = Math.min(.5, this.dach + h); this.kab = Math.max(this.kab, this.dach * .8); if (bok) { const i = bok < 0 ? 0 : 2; this.b[i] = Math.min(SIDE, this.b[i] + h * .4); this.b[i + 1] = Math.min(SIDE, this.b[i + 1] + h * .4); } }
  /* o ile auto jest krótsze z przodu i z tyłu */
  get skrot() { const a = this.a; return [Math.min(a[0], a[1]) * .5 + Math.max(a[0], a[1]) * .35, Math.min(a[2], a[3]) * .5 + Math.max(a[2], a[3]) * .35]; }
  /* punkt i normalna w układzie auta (x do przodu, y w prawo, normalna do wnętrza auta), dv: zmiana prędkości auta [m/s] */
  hit(x, y, nx, ny, dv) {
    if (!DMG.mode || dv < 1.9) return 0; const { a, b, hl, hw } = this; let k = (dv - 1.9) * .023 + Math.max(0, dv - 9) ** 1.25 * .0085 /* powyżej ok. 35 km/h zniszczenia rosną coraz szybciej, jak energia */; const F = Math.max(0, -nx), R = Math.max(0, nx), L = Math.max(0, ny), P = Math.max(0, -ny), tx = x / hl, wr = clamp(.5 + y / hw * .55, .08, .92), wx = clamp(.5 + tx * .75, 0, 1); this.n++;
    /* codzienne stłuczki zostają łagodne, a od ok. 30 km/h zmiany prędkości coraz więcej do powiedzenia ma prawdziwa strefa zgniotu tego auta */ if (this.S && dv > 7) { const s = Math.min(1, (dv - 7) / 8), g = s * s * (3 - 2 * s), [c, w] = glebokosc(this.S, dv, 1 - .45 * Math.abs(y / hw), F + R > .7 ? F > R ? 'f' : 't' : 'b'); k += (Math.max(k, F + R > .7 ? c / .75 : c * 1.25) - k) * g; this.kab = Math.min(1, Math.hypot(this.kab, w * g)); const p = profil(this.S); if (p.pod && this.on && (F > .6 && dv > 8 || L + P > .7 && dv > 7.5)) this.pod = 1; if (F > .5 && dv > 9) this.ciek = Math.min(1, this.ciek + (dv - 8) * .07 * F); }
    const A = (i, v) => { a[i] = Math.min(CORNER, a[i] + v); }, B = (i, v) => { b[i] = Math.min(SIDE, b[i] + v); };
    A(0, k * F * (1 - wr) * 1.5); A(1, k * F * wr * 1.5); A(2, k * R * (1 - wr) * 1.5); A(3, k * R * wr * 1.5); B(0, k * L * wx); B(1, k * L * (1 - wx)); B(2, k * P * wx); B(3, k * P * (1 - wx));
    if (Math.abs(tx) > .75) { const i = tx > 0 ? 0 : 2; A(i, k * L * .5); A(i + 1, k * P * .5); }
    if (dv > 5.5) this.eng = Math.max(0, this.eng - (dv - 5.5) * (F * (tx > .3 ? .03 : .012) + (L + P) * (tx > .3 ? .012 : .004) + R * .004));
    if (dv > 6) { let bi = 0, bd = 1e9; for (let i = 0; i < 4; i++) { const d = Math.hypot((i < 2 ? hl * .57 : -hl * .57) - x, (i % 2 ? hw : -hw) - y); if (d < bd) { bd = d; bi = i; } } /* zawieszenie cierpi tylko od mocnych uderzeń blisko koła */ const s = (dv - 6) * .035 * clamp(1.45 - bd, 0, 1); this.bend[bi] = Math.min(1, this.bend[bi] + s); if (dv > 11 && bd < .95 && Math.random() < (dv - 10) * .05) this.flat[bi] = 1; /* opona pęka tylko przy ciężkim uderzeniu prosto w koło */ }
    return dv;
  }
  /* koło uderzone o próg albo przy twardym lądowaniu; max: dalej ten rodzaj uderzenia już nie psuje, pek: szansa na przebicie */
  kolo(i, s, max = 1, pek = 0) { if (!DMG.mode || this.bend[i] >= max && !pek) return; this.n++; this.bend[i] = Math.max(this.bend[i], Math.min(max, this.bend[i] + s)); if (pek && Math.random() < pek) this.flat[i] = 1; }
  /* to samo dla punktu i normalnej w układzie świata */
  hitAt(o, px, pz, nx, nz, dv) { const c = Math.cos(o.yaw), s = Math.sin(o.yaw), X = px - o.x, Z = pz - o.z; return this.hit(clamp(c * X - s * Z, -this.hl, this.hl), clamp(s * X + c * Z, -this.hw, this.hw), c * nx - s * nz, s * nx + c * nz, dv); }
  /* ocieranie: tylko lakier */
  scrape(x, ny) { if (!DMG.mode) return; const i = (ny > 0 ? 0 : 2) + (x > 0 ? 0 : 1); if (this.b[i] < .075) this.b[i] += .0009; }
  lamp(front, right) { return this.a[(front ? 0 : 2) + (right ? 1 : 0)] < .15 ? 1 : 0; }
  get any() { return this.n > 0 || this.zal > 0 || this.b.some(v => v > .004) || this.dach > .004; }
  get body() { return (this.a.reduce((s, v) => s + v / CORNER, 0) + this.b.reduce((s, v) => s + v / SIDE, 0)) / 8; }
  /* zakres napraw: [klucz, opis, cena, co zeruje]; z tego korzysta panel auta i warsztat */
  lista() {
    const { a, b, flat, bend } = this, L = [], add = (k, n, p, f) => { if (p > 0) L.push({ k, n, p: Math.max(10, Math.round(p / 10) * 10), f }); }, z = (t, ...i) => () => { for (const q of i) t[q] = 0; }, max = (t, ...i) => Math.max(...i.map(q => t[q]));
    if (this.zal) add('zal', 'Osuszenie silnika i elektryki', 420, () => { this.zal = 0; }); if (this.eng < .985) add('silnik', this.eng < .4 ? 'Remont silnika' : 'Naprawa silnika i chłodnicy', (1 - this.eng) * 500, () => { this.eng = 1; });
    if (this.ciek > .02) add('chlod', 'Chłodnica i płyn', 60 + this.ciek * 90, () => { this.ciek = 0; }); if (this.pod) add('pod', 'Poduszki i napinacze pasów', 260, () => { this.pod = 0; }); if (this.kab > .02) add('kab', 'Prostowanie kabiny', 80 + this.kab * 500, () => { this.kab = 0; }); if (this.dach > .01) add('dach', this.dach > .12 ? 'Nowy dach i szyby' : 'Dach: prostowanie i lakier', 60 + this.dach * 600, () => { this.dach = 0; }); const op = flat.filter(Boolean).length; if (op) add('opony', op > 1 ? `Nowe opony, sztuk ${op}` : 'Nowa opona', op * 80, z(flat, 0, 1, 2, 3)); const zw = bend.reduce((s, v) => s + v, 0); if (zw > .02) add('zaw', 'Zawieszenie i zbieżność', zw * 90, z(bend, 0, 1, 2, 3));
    const cz = (k, n, t, i, j, m) => { const v = max(t, i, j); if (v > .004) add(k, n(v / m), (t[i] + t[j]) / m * 112, z(t, i, j)); }; cz('przod', v => v > .25 ? 'Przód: zderzak, maska, reflektory' : 'Przód: prostowanie i lakier', a, 0, 1, CORNER); cz('tyl', v => v > .25 ? 'Tył: zderzak, klapa, lampy' : 'Tył: prostowanie i lakier', a, 2, 3, CORNER); cz('lewy', v => v > .25 ? 'Lewy bok: drzwi i błotniki' : 'Lewy bok: polerowanie rys', b, 0, 1, SIDE); cz('prawy', v => v > .25 ? 'Prawy bok: drzwi i błotniki' : 'Prawy bok: polerowanie rys', b, 2, 3, SIDE); return L;
  }
  napraw(k) { for (const q of this.lista()) if (!k || q.k === k) q.f(); if (!this.lista().length) this.reset(); }
  get cost() { return this.lista().reduce((s, q) => s + q.p, 0); }
  get stan() { return { silnik: this.zal ? 0 : this.eng, zawieszenie: 1 - Math.max(...this.bend), opony: 1 - this.flat.reduce((s, v) => s + (v ? 1 : 0), 0) / 4, nadwozie: 1 - Math.min(1, this.body * 1.6 + this.dach + this.kab) }; }
  /* wpływ na jazdę */
  get on() { return DMG.mode === 2; }
  get power() { return this.zal ? 0 : !this.on ? 1 : this.eng <= 0 ? 0 : .4 + .6 * Math.min(1, this.eng * 1.25); }
  get pull() { const { bend: b, flat: f } = this; return this.on ? clamp(Math.sign(b[1] - b[0]) * Math.max(0, Math.abs(b[1] - b[0]) - .22) * .04 + (f[1] - f[0]) * .03 + (f[3] - f[2]) * .008, -.06, .06) : 0; }
}

/* ---------- gięcie blach: przesunięcie wierzchołka i natężenie uszkodzenia ---------- */
export const DENT = `
  float dSide(vec3 p,vec4 b){ float k=smoothstep(-.9,.9,p.x); return p.z<0.?mix(b.y,b.x,k):mix(b.w,b.z,k); }
  vec4 dent(vec3 p,vec4 a,vec4 b,vec2 h){ float ro=floor(b.x+.001)*.025; b.x=max(0.,b.x-ro*40.); float big=step(3.5,h.x);
    float lr=smoothstep(-.7,.7,p.z/h.y), f=mix(a.x,a.y,lr), r=mix(a.z,a.w,lr), s=dSide(p,b)*(1.-.55*big);
    float wf=smoothstep(h.x-1.5,h.x,p.x), wr=smoothstep(h.x-1.3,h.x,-p.x), nz=abs(p.z)/h.y;
    float ws=smoothstep(.4,.95,nz)*(1.-.7*smoothstep(.8,1.35,p.y))*(1.-.5*smoothstep(h.x-.9,h.x,abs(p.x)));
    vec3 u=p*mix(1.,.33,big); float j=sin(u.x*9.+u.z*6.)*sin(u.y*12.+u.z*8.), j2=sin(u.x*7.-u.y*9.)*cos(u.z*11.+u.x*4.);
    // Wokół osi koło podpiera błotnik. Największe wgniecenie boku
    // zostaje pomiędzy osiami. Fałda maski opada ku obu jej końcom.
    float os=1.-smoothstep(.06,.24,abs(abs(p.x)/max(.1,h.x)-.59));
    float luk=os*(1.-smoothstep(.42,.84,p.y))*(1.-big);
    ws*=1.-.72*luk;
    vec3 o=vec3((r*wr-f*wf)*(.96+j*.13),0.,0.);
    float up=smoothstep(.55,.86,p.y)*(1.-smoothstep(1.13,1.48,p.y));
    float falda=4.*wf*(1.-wf);
    float szczyt=min(.27,f*.43)*falda*(.94+.14*j2);
    o.y=up*(szczyt+r*.23*wr*(1.-wr)*4.*(.86+j2*.22))
        +f*wf*(j2*.045-.12*wf)+r*wr*(j2*.054-.09*wr);
    o.z=-sign(p.z)*s*ws*(.94+j*.21)+(f*wf+r*wr)*(j2*.072+sign(p.z)*nz*.075);
    // Fartuch zderzaka odgina się po stronie trafienia. Podłużnice
    // pozostają pod maską, a brzeg klapy podnosi się nad tylnym pasem.
    float fartuch=(1.-smoothstep(.38,.66,p.y))*(1.-big);
    float rog=smoothstep(.22,.85,nz);
    float dol=fartuch*(wf*smoothstep(.08,.47,f)+wr*smoothstep(.08,.47,r));
    o.y-=dol*(.035+.082*rog);
    o.z+=sign(p.z)*dol*rog*.068;
    o.y+=.105*wr*up*smoothstep(.09,.42,r)*(1.-big);
    // W drzwiach blacha ustępuje pod listwą, sztywniejszy próg i słupek
    // ograniczają wgniatanie. Cały model korzysta z tej samej funkcji cienia.
    float pas=smoothstep(.16,.42,p.y)*(1.-smoothstep(.78,1.08,p.y));
    float slupek=1.-smoothstep(.04,.19,abs(p.x+.12*h.x));
    o.z+=sign(p.z)*s*ws*(1.-big)*(.34*(1.-pas)+.19*slupek);
    o.y+=s*ws*j*.10;
    float yd=smoothstep(mix(.92,1.9,big),mix(1.38,2.7,big),p.y); o.y-=ro*yd*(1.+j*.3-.35*nz); o.z+=ro*yd*(j2*.18-sign(p.z)*nz*.12);
    return vec4(o,clamp(max(max(f*wf,r*wr),max(s*ws*1.7,ro*yd*1.5))*2.6,0.,1.4)); }
  /* szyby pękają od uderzeń w swoją stronę */
  float dGlass(vec3 p,vec4 a,vec4 b,vec2 h){ float ro=floor(b.x+.001)*.025; b.x=max(0.,b.x-ro*40.); float lr=smoothstep(-.8,.8,p.z/h.y); return max(max(mix(a.x,a.y,lr)*smoothstep(-.1,.5,p.x),mix(a.z,a.w,lr)*smoothstep(-.6,-1.3,p.x)),dSide(p,b)*1.7*smoothstep(.45,.62,abs(p.z)/h.y))*2.+ro*4.; }
  float dLamp(vec3 p,vec4 a){ return smoothstep(.105,.15,p.x>0.?(p.z<0.?a.x:a.y):(p.z<0.?a.z:a.w)); }`;
/* rysy, goła blacha i sadza na lakierze; siatka pęknięć na szybie */
export const DENTF = `
  vec3 dPaint(vec3 c,vec3 p,float w){ if(w<.02) return c; w=min(w,1.); vec2 q=vec2(p.x+p.z*.7,p.y); vec3 base=c; float m=vn(q*vec2(2.2,3.)+p.z*3.);
    float l=vn(vec2(q.x*3.2+q.y*2.,q.y*95.+q.x*6.)+p.z), chip=vn(q*vec2(17.,23.)+p.z*9.);
    c=mix(c,c*.72+vec3(.035),smoothstep(.1,.8,w)*.8); // zmatowienie i brud
    c=mix(c,mix(base,vec3(.55,.54,.53),.5),step(.9-.17*w,l)*step(.38,m+w*.25)); // zadrapania
    c=mix(c,mix(base,vec3(.4,.39,.38),.75),step(1.32-.36*w,chip*.8+m*.5)*step(.3,w)); // odpryski do blachy
    return mix(c,vec3(.05,.045,.045),step(1.3-.5*w,chip*.4+m*.8)*.7); }
  float dCrack(vec2 q){ vec2 i=floor(q),f=fract(q); float a=9.,b=9.; for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ vec2 g=vec2(x,y), o=fract(sin(vec2(dot(i+g,vec2(127.1,311.7)),dot(i+g,vec2(269.5,183.3))))*43758.5); float d=length(g+o-f); if(d<a){ b=a; a=d; } else if(d<b) b=d; } return 1.-smoothstep(.02,.09,b-a); }`;
export const dentDepth = (head, args) => { const m = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); m.onBeforeCompile = s => { relU(s); Object.assign(s.uniforms, args.uniforms || {}); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + head + DENT).replace('#include <begin_vertex>', `#include <begin_vertex>\ntransformed+=dent(position,${args.v}).xyz;`); }; m.customProgramCacheKey = () => 'dentD' + args.v; return m; };

/* ---------- odpryski: szkło, plastik i kawałki lakieru ---------- */
export function createDebris(scene, height) {
  const N = 110, P = Array.from({ length: N }, () => ({ l: 0 })), m = new T.InstancedMesh(new T.TetrahedronGeometry(1), std({ side: T.DoubleSide, flatShading: true, roughness: .4 }, { key: 'debris', snow: .4 }), N), M = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), s = new T.Vector3(); let hd = 0, live = false; m.frustumCulled = false; m.visible = false; for (let i = 0; i < N; i++) { m.setColorAt(i, new T.Color(1, 1, 1)); m.setMatrixAt(i, M.makeScale(0, 0, 0)); } scene.add(m);
  const GLASS = new T.Color('#cfe2e6'), PLAST = new T.Color('#1d1b20'), LAMP = new T.Color('#d2461f');
  return { clear() { for (const p of P) p.l = 0; live = true; },
    spawn(x, y, z, vx, vz, col, n, pal, sz = 1) { for (let i = 0; i < n; i++) { const p = P[hd], k = Math.random(), a = Math.random() * 6.28, u = 1 + Math.random() * 3; Object.assign(p, { x, y: y + Math.random() * .4, z, vx: vx * (.3 + Math.random() * .6) + Math.cos(a) * u, vy: 1.2 + Math.random() * 3, vz: vz * (.3 + Math.random() * .6) + Math.sin(a) * u, r: a, w: (Math.random() - .5) * 18, l: 14 + Math.random() * 6, g: y - .5, still: 0, sx: k < .4 ? .035 : .05 + Math.random() * .1, sy: k < .4 ? .012 : .02 + Math.random() * .03, sz: k < .4 ? .03 : .04 + Math.random() * .07 }); if (pal) { p.sx *= sz; p.sy *= sz * 1.6; p.sz *= sz; } m.setColorAt(hd, pal ? pal[Math.random() * pal.length | 0] : k < .4 ? GLASS : k < .65 ? PLAST : k < .72 ? LAMP : col); hd = (hd + 1) % N; } m.instanceColor.needsUpdate = true; live = true; },
    update(dt) { if (!live) return; let any = false; for (let i = 0; i < N; i++) { const p = P[i]; if (p.l <= 0) { m.setMatrixAt(i, M.makeScale(0, 0, 0)); continue; } any = true; p.l -= dt; if (!p.still) { p.vy -= 11 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += p.w * dt; const g = height(p.x, p.z, p.y) + .02; if (p.y < g) { p.y = g; p.vy = -p.vy * .32; p.vx *= .6; p.vz *= .6; p.w *= .55; if (p.vy < .35 && Math.hypot(p.vx, p.vz) < .3) p.still = 1; } } const f = Math.min(1, p.l); m.setMatrixAt(i, M.compose(v.set(p.x, p.y, p.z), q.setFromEuler(e.set(p.still ? 0 : p.r, p.r * 1.7, p.still ? 0 : p.r * .6)), s.set(p.sx * f * .75, p.sy * f, p.sz * f * .75))); } m.instanceMatrix.needsUpdate = true; m.visible = any; live = any; } };
}
