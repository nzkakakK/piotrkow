// Test karty: po kolei wyłącza składniki obrazu i mierzy, ile czasu karty każdy z nich kosztuje. Wynik mówi, co opłaca się odchudzać.
import { T, CIENIE } from './core.js';
const GR = { ziemia: /^ground$/, domy: /^(bld|obj|conc|front|gex|stp|plac|twp|kme|mce|far|farg|fbld|wall|colwall|colobj|colconc|szybaW|metal|colmetal)$/, drzewa: /^(liscie|lisc2|tree|colliscie|collisc2|coltree)$/, rosliny: /^(grass|laka|probs|listki|trzcina|hedge|fence|col(laka|probs|listki|trzcina|hedge))$/, auta: /^(fleet|lag)/, ludzie: /^ped/ };
export function createTest({ R, scene, plyn, obraz, skala, el, koniec, TYP }) {
  let k = -1, n = 0, w = [], c = [], cofnij = null, wlacz = false; const grupa = re => { const l = []; scene.traverse(o => { const m = Array.isArray(o.material) ? o.material[0] : o.material; if (m && re.test(o.userData.klucz || m.userData.klucz || '')) l.push(o); }); return l; };
  const ukryj = g => () => { const l = grupa(GR[g]).map(o => [o, o.layers.mask]); for (const [o] of l) { o.layers.mask = 0; o.userData.wyl = 1; } return () => { for (const [o, m] of l) { o.layers.mask = m; o.userData.wyl = 0; } }; };
  const prosty = new T.MeshBasicMaterial({ color: 0x55584f });
  const K = [['wszystko', () => null], ['bez liczenia cieni', () => { R.shadowMap.autoUpdate = false; return () => { R.shadowMap.autoUpdate = true; }; }], ['podłoże proste', () => { const l = grupa(GR.ziemia).map(o => [o, o.material]); for (const [o] of l) o.material = prosty; return () => { for (const [o, m] of l) o.material = m; }; }],
    ['bez budynków', ukryj('domy')], ['bez drzew', ukryj('drzewa')], ['bez aut', ukryj('auta')], ['auta bez szyb i lamp', () => { const l = new Set(); scene.traverse(o => { for (const m of [o.material].flat()) if (m?.defines?.CZ === 1 && m.visible) l.add(m); }); for (const m of l) m.visible = false; return () => { for (const m of l) m.visible = true; }; }],
    ['auta gładkie, bez materiału', () => { const l = grupa(GR.auta).map(o => [o, o.material]); for (const [o, m] of l) o.material = Array.isArray(m) ? m.map(() => prosty) : prosty; return () => { for (const [o, m] of l) o.material = m; }; }], ['bez cieni aut', () => { for (const m of CIENIE) m.userData.wyl = 1; return () => { for (const m of CIENIE) m.userData.wyl = 0; }; }], ['bez aut występujących raz', () => { const l = grupa(GR.auta).filter(o => o.count === 1).map(o => [o, o.layers.mask]); for (const [o] of l) o.layers.mask = 0; return () => { for (const [o, m] of l) o.layers.mask = m; }; }], ['bez ludzi', ukryj('ludzie')], 
    ...(obraz ? [['bez efektów obrazu', () => { obraz.tylko = true; return () => { obraz.tylko = false; }; }], ['bez MSAA', () => { const s = obraz.A.samples; obraz.A.samples = 0; obraz.A.dispose(); return () => { obraz.A.samples = s; obraz.A.dispose(); }; }]] : []),
    ['klasyczne zamiast TAA', () => { obraz.taa = false; return () => { obraz.taa = true; }; }, () => obraz?.taa],
    ['bez odświeżania odbić', () => { R.userKub = true; return () => { R.userKub = false; }; }], ['obraz 60%', () => { skala(.6); return () => skala(1); }], ['wszystko (powtórka)', () => null]];
  const med = (l, q = .5) => { l = [...l].sort((a, b) => a - b); return l.length ? l[Math.min(l.length - 1, l.length * q | 0)] : 0; };
  const pisz = t => { el.hidden = false; el.textContent = t; };
  /* każdy wariant na przemian z całym obrazem, trzy rundy: skoki taktowania karty rozkładają się wtedy na obie strony */
  let V, kolej, baza, war, cpu;
  function warianty() {
    V = K.slice(1, -1).filter(([, , dostepny]) => !dostepny || dostepny());
    kolej = [...Array(7).fill([-2])];
    for (let r = 0; r < 3; r++) V.forEach((_, i) => kolej.push([-1, i], [i, i]));
  }
  function zapisz() { const [a, b] = kolej[k]; if (a === -2 || !w.length) return; if (a === -1) (baza[b] ||= []).push(med(w)); else (war[b] ||= []).push(med(w)); if (a === -1) cpu.push(med(c)); }
  function dalej() { if (k >= 0) { zapisz(); cofnij?.(); cofnij = null; } if (++k >= kolej.length) { wlacz = false; plyn.probka = null; raport(); koniec(); return; } const a = kolej[k][0]; cofnij = a >= 0 ? V[a][1]() : null; n = 0; w = []; c = []; pisz(`Test karty: ${Math.round(k / kolej.length * 100)}%\nNie ruszaj się, to potrwa ok. 40 sekund`); }
  function raport() { const r = R.domElement, A = baza.flat(), m = R.info.memory; pisz(`TEST KARTY 4  ${r.width} × ${r.height}, ${TYP()}\n${A.length ? `całość ${med(A).toFixed(1)} ms (od ${Math.min(...A).toFixed(1)} do ${Math.max(...A).toFixed(1)})\n` + V.map((q, i) => { const x = med(baza[i] || []), y = med(war[i] || []); return `${q[0].padEnd(28, ' ')} ${y.toFixed(1).padStart(5)} zamiast ${x.toFixed(1).padStart(5)}`; }).join('\n') : 'Ta przeglądarka nie podaje czasu karty.\nUruchom test w Chrome albo Edge.'}\nprocesor ${med(cpu).toFixed(1)} ms, w grze obraz ${Math.round(plyn.skala * 100)}%, tekstury ${m.textures}, siatki ${m.geometries}\nZrób zdjęcie i wyślij. F4 zamyka.`); }
  return { get trwa() { return wlacz; }, start() { if (wlacz) return; warianty(); k = -1; baza = []; war = []; cpu = []; wlacz = true; skala(1); plyn.probka = v => { if (n > 9) w.push(v); }; dalej(); }, zamknij() { if (!wlacz) el.hidden = true; }, klatka(praca) { if (!wlacz) return; n++; if (n > 9) c.push(praca); if (w.length >= 9 || n > 45) dalej(); } };
}
