// Położenie nadwozia wynika z nacisków obliczonych przez model opon.
// Odejmujemy statyczny rozkład masy, żeby auto na postoju stało prosto.
export function przeniesienie(auto, masaG, miek) {
  const w = auto.wh, s = auto.sp;
  const przod = w[0].fz + w[1].fz, tyl = w[2].fz + w[3].fz;
  const bok = w[1].fz + w[3].fz - w[0].fz - w[2].fz;
  const skala = miek / masaG;
  const wzdluz = (tyl - przod - masaG * (1 - 2*s.cg)) * skala;
  auto.nurkowanie = Math.max(-.068, Math.min(.055, wzdluz * .118));
  auto.przechyl = Math.max(-.09, Math.min(.09, bok * skala * .079));
  auto.docisk = Math.min(.038, Math.max(0, s.doc * auto.u * auto.u * 4 * skala * .11));
}

// Krótkie kroki także przy spadku FPS. Tłumimy względem ruchu drogi,
// a przy odbiciu tłumik stawia większy opór niż przy dobiciu.
export function sprezyny(a, dt, tp, tr, th, k, c) {
  const kr = Math.min(dt, .05), n = Math.max(1, Math.ceil(kr * 120 - .01)), h = kr / n;
  const v = a.vdr || 0, obrot = a.dnd || 0;
  /* w powietrzu nic nie trzyma nadwozia: obraca się dalej z rozpędu */
  const wLocie = a.lot > .06;
  for (let i=0; i<n; i++) {
    // Odtwarzamy ruch podstawy od początku kroku do bieżącej chwili.
    const doKonca = (n-1-i)*h;
    if (wLocie) { a.vp *= 1 - .25*h; a.vr *= 1 - .25*h; } else {
    a.vp += ((tp - obrot*doKonca - a.pitch)*k - (a.vp-obrot)*c)*h;
    a.vr += ((tr-a.roll)*k - a.vr*c)*h; }
    a.vh += ((th - v*doKonca - a.heave)*205 - (a.vh-v)*(a.vh>v ? 22 : 19))*h;
    a.pitch += a.vp*h;
    a.roll += a.vr*h;
    a.heave += a.vh*h;
  }
}
