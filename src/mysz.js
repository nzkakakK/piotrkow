// Mysz: przechwycony kursor obraca kamerą; Esc oddaje kursor i otwiera menu, sklep i mapa oddają go same
export function createMysz(cv, g) { // g: { gra(): czy trwa jazda, okno(): czy otwarty sklep, ruch(dx, dy), kolko(d), pauza(), start() }
  const doc = document, on = () => doc.pointerLockElement === cv; let sam = false, tyl = false, ciag = null, chce = 0;
  const lap = async () => { if (on() || !cv.requestPointerLock || !g.gra() || g.okno()) return; try { await cv.requestPointerLock({ unadjustedMovement: true }); } catch (e) { if (e?.name === 'NotSupportedError') try { await cv.requestPointerLock(); } catch { } } };
  const pusc = () => { if (on()) { sam = true; doc.exitPointerLock(); } };
  doc.addEventListener('pointerlockchange', () => { if (on()) { sam = false; return; } tyl = false; if (!sam && g.gra()) { g.pauza(); chce = performance.now(); } sam = false; });
  cv.addEventListener('mousedown', e => { g.start(); if (!g.gra()) return; if (e.button === 0 && !on() && !g.okno() && g.kabina?.(e)) return; if (e.button === 1) { e.preventDefault(); tyl = true; } if (!on()) { ciag = [e.clientX, e.clientY]; lap(); } });
  addEventListener('mouseup', e => { ciag = null; if (e.button === 1) tyl = false; }); addEventListener('blur', () => { ciag = null; tyl = false; });
  /* pojedyncze skoki kursora zgłaszane błędnie przez system pomijamy */
  addEventListener('mousemove', e => { if (!g.gra() || g.okno()) return; if (on()) { if (Math.abs(e.movementX) < 500 && Math.abs(e.movementY) < 500) g.ruch(e.movementX, e.movementY); } else if (ciag) { g.ruch(e.clientX - ciag[0], e.clientY - ciag[1]); ciag = [e.clientX, e.clientY]; } });
  cv.addEventListener('wheel', e => { e.preventDefault(); if (g.gra()) g.kolko(e.deltaMode ? e.deltaY * 33 : e.deltaY); }, { passive: false }); cv.addEventListener('contextmenu', e => e.preventDefault());
  return { lap, pusc, get tyl() { return tyl; }, get on() { return on(); }, swiezo: () => performance.now() - chce < 250 };
}
