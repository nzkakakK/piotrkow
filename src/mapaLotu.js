// Ostra mapa z góry: kafle 800 m (0,78 m na piksel) doczytywane wokół lecącego i wtapiane w ogólną mapę miasta. Obie powstają z tych samych danych w tools/lotnicza.py, więc barwy są identyczne i zmienia się tylko ostrość.
import { T, tex, damp } from './core.js';
export function createMapaLotu(ren, Q, X0, Z0) {
  const P = [], D = 800, R = Q.cellR >= 260 ? 2500 : Q.cellR >= 200 ? 1900 : 1300, pusta = new T.DataTexture(new Uint8Array([109, 122, 66, 255]), 1, 1); pusta.colorSpace = T.SRGBColorSpace; pusta.needsUpdate = true; let w = 0, lot = false, wygaszanie = false;
  const gotowe = [], kier = new T.Vector3();
  return { R, P,
    /* pole terenu i, j dostaje własną kopię materiału; program jest wspólny */
    pole(i, j, mat) { const m = mat.clone(), u = { uPoleLotu: { value: new T.Vector2(X0+i*D,Z0+j*D) }, tOs: { value: pusta }, uOs: { value: 0 } }; m.onBeforeCompile = s => { mat.onBeforeCompile(s); Object.assign(s.uniforms, u); }; m.customProgramCacheKey = mat.customProgramCacheKey; m.userData = { ...mat.userData }; P.push({ i, j, u, x: X0 + (i + .5) * D, z: Z0 + (j + .5) * D, st: 0, blad: 0 }); return m; },
    krok(dt, cam) {
      const {x,y,z} = cam.position;
      lot = y > (lot ? 48 : 65);
      if(!lot&&!w&&!wygaszanie)return;
      wygaszanie=false;
      cam.getWorldDirection(kier);
      let naj = null, nd = Infinity;
      const teraz = performance.now();
      for (const p of P) {
        const dx = p.x-x, dz = p.z-z;
        const d = Math.max(0, Math.max(Math.abs(dx),Math.abs(dz))-D/2);
        // Priorytet najbliższego pola, potem zdjęcia przed kamerą.
        p.potrzebne = lot && d < R+400;
        if (p.st === 2) {
          wygaszanie=true;
          const cel = p.potrzebne ? Math.min(1,Math.max(0,(R+350-d)/570)) : 0;
          p.u.uOs.value = damp(p.u.uOs.value,cel,3,dt);
          if (!p.potrzebne && p.u.uOs.value < .01) {
            const t = p.u.tOs.value;
            p.u.uOs.value=0;
            p.u.tOs.value=pusta;
            t.dispose();
            t.image.close?.();
            p.st=0;
          }
        } else if (!p.st && lot && d<R && teraz>p.blad) {
          const koszt = d===0 ? -1 : Math.hypot(dx,dz)-.48*(kier.x*dx+kier.z*dz);
          if (koszt<nd) { naj=p; nd=koszt; }
        }
      }
      // Nawet po zakończeniu dwóch pobrań naraz tylko jedna tekstura na klatkę.
      if (gotowe.length) {
        const {p,b}=gotowe.shift();
        w--;
        if (!p.potrzebne) { b.close(); p.st=0; }
        else {
          const t=tex(b,{clamp:true,noFlip:true,an:Q.an});
          try { ren.initTexture(t); p.u.tOs.value=t; p.st=2; }
          catch { t.dispose(); b.close(); p.st=0; p.blad=teraz+20000; }
        }
      }
      if (naj && w<2) {
        const p=naj;
        w++; p.st=1;
        fetch(`data/l/${p.i}_${p.j}.webp`).then(r=>r.ok?r.blob():Promise.reject())
          .then(b=>createImageBitmap(b)).then(b=>gotowe.push({p,b}))
          .catch(()=>{ w--; p.st=0; p.blad=performance.now()+20000; });
      }
    }
  };
}
