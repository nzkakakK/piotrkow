// Treści prywatne właściciela z repozytorium piotrkow-prywatne (zasady: ZASADY.md). Bez klucza gra działa na treściach publicznych.
// Klucz GitHuba zostaje w tej przeglądarce, osobno od zapisu gry, i wychodzi wyłącznie do api.github.com.
const KL = 'piotrkow-klucz', POD = 'piotrkow-prywatne', URL0 = 'https://api.github.com/repos/nzkakakk/piotrkow-prywatne/';
const czytaj = () => { try { return localStorage.getItem(KL) || ''; } catch { return ''; } };
let stan = { s: 'brak', o: 'Brak klucza. Gra używa treści publicznych.' }; const M = { banki: {}, silniki: {}, pliki: {} }, sluch = new Set(), ust = (s, o) => { stan = { s, o }; for (const f of sluch) f(stan); return stan; };
export const stanPrywatnych = () => stan, naZmiane = f => { sluch.add(f); };
/* dowolny plik z repozytorium: czy jest i jego adres w pamięci przeglądarki (blob) */
export const maPlik = s => !!M.pliki[s]; const ADR = {}; let trwa = Promise.resolve();
export const adresPliku = async s => { const e = M.pliki[s]; if (!e) throw Error('brak prywatnego pliku ' + s); return ADR[e.sha] ||= URL.createObjectURL(await (await plik(czytaj(), e)).blob()); };
/* Kafle mapy ze zdjęć właściciela: mapa/c/<i>_<j>.bin zastępuje publiczny data/c. Adres istnieje tylko na czas wczytania, żeby kolejne kafle nie zostawały w pamięci. Zwraca null, gdy trzeba wziąć publiczny: bez klucza, bez sieci albo przy błędzie. Na listę plików czeka najwyżej 6 s */
const KAFEL = /^mapa\/c\/-?\d+_-?\d+\.bin$/, czekaj = ms => new Promise(f => setTimeout(f, ms));
export async function zPrywatnegoKafla(i, j, f) { if (!czytaj()) return null; if (stan.s === 'czeka' || stan.s === 'brak') await Promise.race([trwa, czekaj(6000)]); const e = M.pliki[`mapa/c/${i}_${j}.bin`]; if (!e) return null; let u; try { u = URL.createObjectURL(await (await plik(czytaj(), e)).blob()); return await f(u); } catch (b) { console.warn('prywatny kafel', i, j, b?.message || b); return null; } finally { if (u) URL.revokeObjectURL(u); } }
/* Zmiany we wspólnej sieci ulic: bezPasow (zdjęte przejścia), wiadukty { usun: [[x, z, promień]], dodaj: [korytarz jak w GW.cor] }. Narzędzia podają je wprost przez globalThis.ZMIANY_TEST */
export const nalozWiadukty = (l, z, w = () => true) => { const q = z?.wiadukty; if (!q) return l; const sr = c => c.p[c.p.length >> 1]; return l.filter(c => !(q.usun || []).some(u => c.p.some(p => Math.hypot(p[0] - u[0], p[1] - u[1]) < u[2]))).concat((q.dodaj || []).filter(c => w(...sr(c)))); };
export async function prywatneZmiany() { if (globalThis.ZMIANY_TEST) return globalThis.ZMIANY_TEST; if (!czytaj()) return null; await Promise.race([trwa, czekaj(6000)]); const e = M.pliki['mapa/zmiany.json']; if (!e) return null; try { return await (await plik(czytaj(), e)).json(); } catch { return null; } }
/* kafle pobierają się z wyprzedzeniem, po jednym i z przerwami, do pamięci przeglądarki: w czasie jazdy czytają się już z dysku */
async function naZapas(ja, k, t) { for (const e of Object.values(t)) if (KAFEL.test(e.path)) { await czekaj(400); if (ja !== nr) return; try { await plik(k, e); } catch { return; } } }
/* czeka na pierwsze połączenie i mówi, czy plik jest */ export const dostepnyPlik = async s => { await trwa; return maPlik(s); };
/* bank nagrań { b: bajty wav lub mp3, l: [[obroty, początek, długość]] } i nastawy silnika; null, gdy nie ma prywatnych */
export const prywatnyBank = n => M.banki[n] || null, prywatnySilnik = id => M.silniki[id] || null;
const blad = r => r === 401 ? 'GitHub nie przyjął klucza. Może wygasł albo został skasowany.' : r === 403 || r === 429 ? 'GitHub odmówił dostępu. Sprawdź uprawnienie Contents: Read-only albo spróbuj później.' : r === 404 ? 'Klucz nie ma dostępu do repozytorium piotrkow-prywatne.' : 'Nie udało się połączyć z GitHubem.';
const pytaj = (k, s, surowe) => fetch(URL0 + s, { cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout?.(surowe ? 90000 : 15000), referrerPolicy: 'no-referrer', headers: { Authorization: 'Bearer ' + k, Accept: surowe ? 'application/vnd.github.raw+json' : 'application/vnd.github+json' } });
/* pliki według skrótu z gita: zmieniony plik pobiera się raz, reszta zostaje w pamięci przeglądarki */
async function plik(k, e) { const c = await caches.open(POD).catch(() => null), a = '/prywatne/' + e.sha, m = await c?.match(a); if (m) return m; const r = await pytaj(k, 'git/blobs/' + e.sha, 1); if (!r.ok) throw r.status; await c?.put(a, r.clone()).catch(() => {}); return r; }
let nr = 0;
export const wczytajPrywatne = () => trwa = wczytaj();
async function wczytaj() {
  const k = czytaj(), ja = ++nr; if (!k) { M.banki = {}; M.silniki = {}; M.pliki = {}; return ust('brak', 'Brak klucza. Gra używa treści publicznych.'); } ust('czeka', 'Łączę z repozytorium…');
  try {
    const r = await pytaj(k, 'git/trees/main?recursive=1'); if (ja !== nr) return stan; if (r.status === 409) { M.pliki = {}; return ust('ok', 'Połączono. Repozytorium jest jeszcze puste.'); } if (!r.ok) throw r.status; const t = {}; for (const e of (await r.json()).tree) if (e.type === 'blob') t[e.path] = e;
    const spis = t['dzwieki/spis.json'] ? await (await plik(k, t['dzwieki/spis.json'])).json() : {}, B = {}, S = {};
    await Promise.all(Object.entries(spis.banki || {}).map(async ([n, q]) => { const e = t['dzwieki/' + q.plik]; if (e && Array.isArray(q.petle) && q.petle.length) B[n] = { b: await (await plik(k, e)).arrayBuffer(), l: q.petle }; }));
    for (const id in spis.silniki || {}) S[id] = spis.silniki[id]; if (ja !== nr) return stan; M.banki = B; M.silniki = S; M.pliki = t;
    const c = await caches.open(POD).catch(() => null), zyje = new Set(Object.values(t).map(e => '/prywatne/' + e.sha)); for (const q of await c?.keys() || []) if (!zyje.has(new URL(q.url).pathname)) c.delete(q);
    const n = Object.keys(B).length, a = Object.keys(t).filter(x => /^auta\/.*\.gz$/.test(x)).length, m = Object.keys(t).filter(x => KAFEL.test(x)).length; naZapas(ja, k, t); return ust('ok', `Połączono. Prywatne auta: ${a}, nagrania silników: ${n}, pola mapy ze zdjęć: ${m}.`);
  } catch (e) { return ja !== nr ? stan : ust('blad', blad(e) + ' Gra używa treści publicznych.'); }
}
/* przyjmuje tylko klucz ograniczony do wybranych repozytoriów; klasyczny ma dostęp do całego konta */
export async function ustawKlucz(v) { v = v.trim(); if (v && !/^github_pat_\w{20,}$/.test(v)) return ust('blad', /^gh[a-z]_/.test(v) ? 'To klucz do całego konta. Utwórz klucz typu „fine-grained”, zaczyna się od github_pat_.' : 'To nie wygląda na klucz. Powinien zaczynać się od github_pat_.'); try { v ? localStorage.setItem(KL, v) : localStorage.removeItem(KL); } catch { return ust('blad', 'Przeglądarka nie pozwala zapisać klucza.'); } if (!v) await caches.delete(POD).catch(() => {}); return wczytajPrywatne(); }
