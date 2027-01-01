// Pozycje w pliku są w 1/3 metra. Kolejność wpływa na dobór gatunku
// i na to, które drzewa mieszczą się w buforze instancji danego modelu.
export function indeksDrzew(p) {
  const bok = 256, pola = new Map(), n = p.length / 2;
  const klucz = (x,z) => x * 256 + z; // Int16 / (3*256) daje od -43 do 42
  for (let i = 0; i < n; i++) {
    const k = klucz(Math.floor(p[2*i]/(3*bok)), Math.floor(p[2*i+1]/(3*bok)));
    let l = pola.get(k);
    if (!l) pola.set(k,l=[]);
    l.push(i);
  }
  for (const [k,l] of pola) pola.set(k,Uint32Array.from(l));
  const maski = new Uint32Array(Math.ceil(n/32));
  // Jeden aktywny przegląd. Po przerwaniu generatora nowy nadpisuje całą maskę.
  return function* okolica(x,z,r) {
    maski.fill(0);
    const x1 = Math.floor((x+r)/bok), z1 = Math.floor((z+r)/bok);
    for (let a=Math.floor((x-r)/bok); a<=x1; a++) {
      for (let b=Math.floor((z-r)/bok); b<=z1; b++) {
        const l = pola.get(klucz(a,b));
        if (!l) continue;
        for (let j=0; j<l.length; j++) {
          const i=l[j];
          maski[i>>>5] |= 1 << (i&31);
        }
      }
    }
    for (let i=0; i<maski.length; i++) {
      for (let m=maski[i]; m; m &= m-1) yield 2*(32*i + 31-Math.clz32(m & -m));
    }
  };
}
