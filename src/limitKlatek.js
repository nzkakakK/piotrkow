// Znaczniki requestAnimationFrame są w ms. Termin wynika z poprzedniego
// terminu, dzięki czemu np. przy 75 Hz przeplatamy 3 i 2 odświeżenia.
export function limitKlatek() {
  let termin = 0, limit = 0;
  const rysuj = (t, fps) => {
    if (!fps) { limit = 0; return true; }
    const okres = 1000 / fps;
    // Po pauzie lub zbyt długiej klatce nie nadrabiaj serią krótkich klatek.
    if (limit !== fps || t - termin >= Math.max(16, okres * .48)) {
      limit = fps;
      termin = t + okres;
      return true;
    }
    if (t + 1.5 < termin) return false; // tolerancja zaokrąglenia czasu rAF
    termin += okres;
    return true;
  };
  // Termin w tej samej osi czasu co performance.now(). Zostaw zapas na
  // oddanie sterowania przeglądarce i tolerancję znacznika rAF.
  rysuj.okno = teraz => limit && termin - teraz >= 9 ? Math.min(3.5, (termin - teraz - 7) * .5) : 0;
  return rysuj;
}
