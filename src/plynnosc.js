// Pilnowanie płynności: mierzy osobno czas karty graficznej i procesora, a potem reguluje to, co faktycznie hamuje.
// Rozdzielczość obrazu jest stała (100%). Procesor za wolny: chwilowo rzednie ruch na ulicach.
const KLATKA = 1000 / 60, MIN = 1; /* obraz zawsze w pełnej rozdzielczości; suwak w ustawieniach dalej działa */
export function createPlynnosc(gl, ustaw, tlum) {
  const ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'), wolne = [], leci = []; let gpu = 0, nr = 0, trwa = null, ft = KLATKA, cpu = 0, t = 0, n = 0, skala = 1, tl = 1, proba = null, blok = 0, zla = 0, dobra = 0, sprawdz = null, darmo = 0, udzial = .5; /* jaka część czasu karty zależy od liczby pikseli; uczy się tego z każdej zmiany rozdzielczości */
  const S = { probka: null, pomiar: null,
    get skala() { return skala; }, get gpu() { return gpu; }, get cpu() { return cpu; }, get tlum() { return tl; },
    /* pomiar karty co piątą klatkę; wynik przychodzi kilka klatek później, bez zatrzymywania gry */
    start() {
      S.pomiar = null;
      if (!ext || trwa || nr++ % 5 && !S.probka || leci.length > 5) return;
      const q = wolne.pop() || gl.createQuery();
      if (!q) return;
      trwa = S.pomiar = { q, ms: 0 };
      gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
    },
    stop() {
      if (trwa) { gl.endQuery(ext.TIME_ELAPSED_EXT); leci.push(trwa); trwa = null; }
      while (leci.length && gl.getQueryParameter(leci[0].q, gl.QUERY_RESULT_AVAILABLE)) {
        const pomiar = leci.shift(), v = gl.getQueryParameter(pomiar.q, gl.QUERY_RESULT) / 1e6;
        wolne.push(pomiar.q);
        if (gl.getParameter(ext.GPU_DISJOINT_EXT)) {
          for (const p of leci) gl.deleteQuery(p.q);
          leci.length = 0;
          break;
        }
        if (v > 0 && v < 400) {
          pomiar.ms = v;
          S.probka?.(v);
          gpu = gpu ? gpu + (v - gpu) * .15 : v;
        }
      }
    },
    /* raw: odstęp między klatkami [s], praca: czas liczenia klatki przez procesor [ms] */
    klatka(raw, praca) {
      if (raw > .4) return; ft += (Math.min(raw * 1000, 120) - ft) * .05; cpu += (praca - cpu) * .05; t += raw; n++; if (blok > 0) blok -= raw; if (t < .8 || n < 20) return; t = n = 0;
      const wolno = ft > KLATKA * 1.18, daj = s => { s = Math.round(Math.min(1, Math.max(MIN, s)) * 20) / 20; if (s === skala) return false; skala = s; ustaw(s); return true; };
      if (gpu) { /* znamy czas karty */
        /* krok w dół, który nic nie dał, jest cofany: hamuje procesor albo liczba obiektów, więc nie ma po co rozmywać obrazu */
        if (darmo > 0) darmo -= .8; if (sprawdz && blok <= 0) { const q = sprawdz; sprawdz = null; const mniej = 1 - (q.po / q.z) ** 2; if (mniej > 0) udzial += (Math.min(1, Math.max(0, (1 - gpu / q.gpu) / mniej)) - udzial) * .7; if (gpu > q.gpu * (1 - mniej * .4) || ft > q.ft * .96) { daj(q.z); darmo = 90; blok = 2; return; } }
        if (gpu > KLATKA * .93 && wolno && darmo <= 0) { const z = skala, g0 = gpu, f0 = ft; if (daj(Math.max(MIN, Math.min(skala - .05, skala * Math.max(.8, Math.sqrt(KLATKA * .8 / gpu)))))) { sprawdz = { gpu: g0, ft: f0, z, po: skala }; blok = 2.4; return; } }
        else if (skala < 1 && blok <= 0 && (udzial < .35 && skala < .85 || gpu * (1 + udzial * (((skala + .05) / skala) ** 2 - 1)) < KLATKA * .88)) { daj(skala + .05); blok = 3; return; }
      } else if (proba) { /* bez pomiaru karty: krok i sprawdzenie, czy pomógł */
        const p = proba; proba = null; if (p.dol ? ft > p.ft * .96 : wolno) { daj(p.z); blok = p.dol ? 25 : 40; if (p.dol) zla = 3; } return;
      } else if (wolno && blok <= 0) { const z = skala; if (daj(skala - .25)) { /* duży krok, bo przy synchronizacji z ekranem mały nic nie pokazuje */ proba = { dol: true, ft, z }; return; } }
      else if (!wolno && skala < 1 && blok <= 0) { proba = { dol: false, ft, z: skala }; daj(skala + .05); blok = 6; return; }
      /* procesor nie wyrabia */
      /* tylko trochę i nie na stałe: gdy jest zapas, ruch wraca (dawniej kilka przycięć zostawiało pół ruchu do końca jazdy) */
      if (wolno && cpu > KLATKA * .7) { dobra = 0; if (++zla > 5 && tl > .85) { tl = Math.max(.85, tl - .05); tlum(tl); zla = 0; } } else { zla = Math.max(0, zla - 1); if (tl < 1 && ++dobra > 12) { dobra = 0; tl = Math.min(1, tl + .05); tlum(tl); } }
    },
  };
  return S;
}
