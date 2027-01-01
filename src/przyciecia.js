// Zapis przycięć: gdy klatka trwa wyraźnie za długo, zapamiętuje gdzie, przy jakiej prędkości i co w tym czasie liczyła gra
const PROG = 42, ILE = 40, N = { kafel: 'wczytywanie miasta', ludzie: 'postacie', tekstury: 'wgrywanie tekstur', shadery: 'kompilacja materiałów', ruch: 'ruch i piesi', rysowanie: 'rysowanie', flota: 'wczytywanie modeli aut', geometria: 'wgrywanie siatek', jazda: 'jazda i zderzenia', swiat: 'miasto', kadr: 'auta i ludzie w kadrze', inne: 'dźwięk, panel i reszta' };
export const CZAS = { kafel: 0, ludzie: 0, tekstury: 0, shadery: 0, ruch: 0, rysowanie: 0, flota: 0, geometria: 0, jazda: 0, swiat: 0, kadr: 0, inne: 0 };
/* mierzy funkcję i dolicza czas do wybranego składnika */
export const mierz = (k, f) => { const t = performance.now(), r = f(); CZAS[k] += performance.now() - t; return r; };
/* co ważnego działo się tuż przed przycięciem: karta wykonuje polecenia z opóźnieniem, więc winny bywa wcześniejszą klatką */
const ZD = []; export const zdarz = n => { ZD.push([performance.now(), n]); if (ZD.length > 24) ZD.shift(); };
export function createPrzyciecia(gl, dane) {
  for (const [k, l] of [['tekstury', ['texImage2D', 'texSubImage2D', 'texImage3D', 'texSubImage3D', 'texStorage2D', 'texStorage3D', 'generateMipmap']], ['shadery', ['linkProgram', 'compileShader', 'getProgramParameter', 'getShaderInfoLog', 'getProgramInfoLog', 'getUniformLocation']], ['geometria', ['bufferData', 'bufferSubData']]]) for (const n of l) { const f = gl[n]; gl[n] = function (...a) { const t = performance.now(), r = f.apply(this, a); CZAS[k] += performance.now() - t; return r; }; }
  let co = ''; { const zr = new WeakMap(), ss = gl.shaderSource, as = gl.attachShader, lp = gl.linkProgram; gl.shaderSource = (s, t) => { zr.set(s, (t.match(/#define SHADER_NAME (.+)/) || t.match(/#define SHADER_TYPE (.+)/) || [])[1] || '?'); return ss.call(gl, s, t); }; gl.attachShader = (p, s) => { zr.set(p, zr.get(s)); return as.call(gl, p, s); }; gl.linkProgram = p => { if (co.length < 60) co += (co ? ', ' : '') + zr.get(p); return lp.call(gl, p); }; }
  const RK = [], RP = [], RG = [], ruch = [], kadr = [], kafle = [], przerwy = [], serie = [RK, RP, RG, ruch, kadr, kafle, przerwy]; let dlugie=0, wszystkie=0, poprzedniPomiar = null; const L = []; let ile = 0, co0 = '', cisza = 2, pam = 0, poprz = { ...CZAS }, praca0 = 0, minelo = 0;
  /* odstęp między klatkami obejmuje pracę z poprzedniej klatki, dlatego przyczyny bierze się z niej */
  return { lista: L, get ile() { return ile; }, get minelo() { return minelo; }, cisza(s) { cisza = Math.max(cisza, s); for (const k in CZAS) CZAS[k] = 0; poprzedniPomiar = null; }, czysc() { dlugie = wszystkie = L.length = ile = 0; minelo = 0; for (const l of serie) l.length = 0; },
    /* rozkład czasu klatek z ostatniej minuty jazdy: średnia ukrywała klatki, które psuły płynność */
    rozklad() {
      const w = (n, l) => {
        if (l.length <= 30) return '';
        const a = [...l].sort((x, y) => x - y);
        const f = q => a[Math.floor(a.length * q)].toFixed(1);
        return `${n}: zwykle ${f(.5)}, co 20. ${f(.95)}, co 100. ${f(.99)} ms`;
      };
      return [wszystkie ? `Powyżej 34 ms: ${dlugie} z ${wszystkie} klatek (${(100*dlugie/wszystkie).toFixed(1)}%)` : '', w('Klatka', RK), w('Przerwa poza pętlą gry', przerwy), w('Karta', RG.map(p => p.ms).filter(Boolean)), w('Procesor', RP),
        w('Ruch i piesi (CPU)', ruch), w('Przygotowanie kadru (CPU)', kadr), w('Doczytywanie miasta (CPU)', kafle)].filter(Boolean);
    },
    klatka(raw, praca, gpu, przerwa = 0) {
      if (cisza <= 0) { wszystkie++; if (raw > .034) dlugie++; }
      if (raw < .3) { RK.push(raw * 1000); przerwy.push(przerwa); RP.push(praca); if (gpu) RG.push(gpu); ruch.push(CZAS.ruch); kadr.push(CZAS.kadr); kafle.push(CZAS.kafel); for (const l of serie) if (l.length > 3600) l.splice(0, 600); }
      const m = performance.memory?.usedJSHeapSize || 0, ms = raw * 1000; minelo += Math.min(raw, 1);
      if (cisza > 0) cisza -= Math.min(raw, .1); else if (ms > PROG && ms < 3000) {
        const c = Object.entries(poprz).filter(([, v]) => v > 4).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => `${N[k]} ${Math.round(v)} ms${k === 'shadery' && co0 ? ` (${co0})` : ''}`); if (pam - m > 8e6) c.push(`spadek użycia pamięci JS (${Math.round((pam - m) / 1e6)} MB)`);
        if (przerwa > 25) c.unshift('oczekiwanie na przeglądarkę ' + Math.round(przerwa) + ' ms'); else if (praca0 < ms * .45) c.unshift('większość czasu poza zmierzoną pracą gry'); else if (!c.length) c.push('procesor, inne obliczenia');
        const t1 = performance.now() - ms - 160, z = [...new Set(ZD.filter(q => q[0] > t1).map(q => q[1]))].slice(-4); if (z.length) c.push('tuż przed: ' + z.join(', ')); /* Wynik GPU może dotrzeć po wpisaniu przycięcia na listę. */
        const pomiar = poprzedniPomiar, opis = c.join(', ');
        ile++; L.push({ ms: Math.round(ms), praca: Math.round(praca0), po: Math.round(minelo), get c() { return pomiar?.ms ? 'GPU poprzedniej klatki ' + pomiar.ms.toFixed(1) + ' ms, ' + opis : opis; }, ...dane() }); if (L.length > ILE) { let k = 0; for (let i = 1; i < L.length; i++) if (L[i].ms < L[k].ms) k = i; L.splice(k, 1); }
      }
      poprzedniPomiar = gpu; pam = m; praca0 = praca; co0 = co; co = ''; for (const k in CZAS) { poprz[k] = CZAS[k]; CZAS[k] = 0; }
    },
    tekst() { const t = s => `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; return [`Przycięcia: ${ile} w ${t(Math.round(minelo))} jazdy`, ...this.rozklad(), ...L.map(q => `${t(q.po)}  ${q.ms} ms (praca ${q.praca})  ${q.gdzie}, ${q.v} km/h: ${q.c}`)].join('\n'); },
  };
}
