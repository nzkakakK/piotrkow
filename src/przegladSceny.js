// Przegląd materiałów jest pomocniczy. Obiekt wstawiony przed bieżącym
// indeksem może trafić do kolejnego obiegu. Renderer zawsze widzi całą scenę.
export function przegladSceny(odwiedz) {
  const stos = [], indeks = [];
  let czas = 0;
  return (scena, dt, limit = 512) => {
    czas -= dt;
    if (!stos.length) {
      if (czas > 0) return;
      czas = 2.5;
      stos.push(scena);
      indeks.push(0);
      odwiedz(scena);
      limit--;
    }
    while (stos.length && limit > 0) {
      const i = stos.length - 1, grupa = stos[i];
      if (indeks[i] >= grupa.children.length || (i && grupa.parent !== stos[i-1])) {
        stos.pop();
        indeks.pop();
        continue;
      }
      const o = grupa.children[indeks[i]++];
      odwiedz(o);
      limit--;
      if (o.children.length) {
        stos.push(o);
        indeks.push(0);
      }
    }
  };
}
