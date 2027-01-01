// Ostra mapa z góry: kafle 800 m (0,78 m na piksel) doczytywane wokół lecącego i wtapiane w ogólną mapę miasta. Obie powstają z tych samych danych w tools/lotnicza.py, więc barwy są identyczne i zmienia się tylko ostrość.
import { T, tex, damp } from './core.js';
export function createMapaLotu(ren, Q, X0, Z0) {
  const P = [], D = 800, R = Q.cellR >= 260 ? 2500 : Q.cellR >= 200 ? 1900 : 1300, pusta = new T.DataTexture(new Uint8Array([109, 122, 66, 255]), 1, 1); pusta.colorSpace = T.SRGBColorSpace; pusta.needsUpdate = true; let w = 0;
  return { R, P,
    /* pole terenu i, j dostaje własną kopię materiału; program jest wspólny */
    pole(i, j, mat) { const m = mat.clone(), u = { tOs: { value: pusta }, uOs: { value: 0 } }; m.onBeforeCompile = s => { mat.onBeforeCompile(s); Object.assign(s.uniforms, u); }; m.customProgramCacheKey = mat.customProgramCacheKey; m.userData = { ...mat.userData }; P.push({ i, j, u, x: X0 + (i + .5) * D, z: Z0 + (j + .5) * D, st: 0, blad: 0 }); return m; },
    /* on: czy gracz leci na tyle wysoko, że to się opłaca */
    krok(dt, x, z, on) { let naj = null, nd = 1e9; for (const p of P) { const d = Math.max(0, Math.max(Math.abs(p.x - x), Math.abs(p.z - z)) - D / 2), chce = on && d < R; if (p.st === 2) { const c = chce || on && d < R + 500 ? 1 : 0; p.u.uOs.value = damp(p.u.uOs.value, c, 2.2, dt); if (!c && p.u.uOs.value < .01) { p.u.uOs.value = 0; p.u.tOs.value.image?.close?.(); p.u.tOs.value.dispose(); p.u.tOs.value = pusta; p.st = 0; } } else if (!p.st && chce && performance.now() > p.blad && d < nd) { naj = p; nd = d; } }
      /* najwyżej dwa naraz; obrazek rozpakowuje się poza główną pętlą */ if (naj && w < 2) { const p = naj; w++; p.st = 1; fetch(`data/l/${p.i}_${p.j}.webp`).then(r => r.ok ? r.blob() : Promise.reject()).then(b => createImageBitmap(b)).then(b => { const t = tex(b, { clamp: true, noFlip: true, an: Q.an }); ren.initTexture(t); p.u.tOs.value = t; p.st = 2; }).catch(() => { p.st = 0; p.blad = performance.now() + 2e4; }).finally(() => w--); } } };
}
