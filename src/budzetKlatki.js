// Po długiej klatce zostaw rezerwę na następną. Przy przeciążeniu
// pozwól na krótki krok generatora, by nie zagłodzić doczytywania.
export function budzetKlatki() {
  let reszta = 10, rezerwa = 0, start = 0, limit = 0;
  return {
    zacznij(t, fps, raw) {
      start = t;
      limit = fps;
      const prog = fps ? 1000 / fps : 1000 / 60;
      if (raw*1000 > Math.max(34,prog+2)) rezerwa = 5;
    },
    ile(t) {
      const cel = limit ? 1000 / limit - 4 : 14.6;
      const zapas = cel - (t-start) - reszta;
      return Math.max(.35,Math.min(rezerwa ? .7 : 3.5,zapas));
    },
    po(ms) {
      if (ms > 0 && ms < 100) reszta += (ms-reszta)*(ms>reszta ? .35 : .08);
      if (rezerwa) rezerwa--;
    }
  };
}
