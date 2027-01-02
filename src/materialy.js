// Materiały ze zdjęć (Poly Haven, CC0): kolor, pochylenie i szorstkość w dwóch tablicach tekstur
import { T, U } from './core.js';
export const MAT = { asfalt: 0, plyty: 1, kostka: 2, bruk: 3, trawa: 4, laka: 5, piasek: 6, sciolka: 7, tynk: 8, beton: 9, cegla: 10, dachowka: 11, lupek: 12, kora: 13, blacha: 14, pekniecia: 15, plaza: 16, muszle: 17, snieg: 18, udeptany: 19, przeswity: 20 };
/* każda warstwa to osobny plik i idzie prosto na kartę graficzną, bez kopii całej tablicy w pamięci komputera; bok: 1024 albo 2048 */
export async function createMaterialy(R, bok, an, krok) {
  const gl = R.getContext(), N = Object.keys(MAT).length, lv = Math.log2(bok) + 1, tab = ['d', 'n'].map(k => { const t = new T.DataArrayTexture(null, bok, bok, N); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = k === 'd' ? T.SRGBColorSpace : T.NoColorSpace; t.generateMipmaps = false; const g = gl.createTexture(), P = R.properties.get(t); P.__webglInit = true; P.__webglTexture = g; P.__version = 0; t.version = 0; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, g); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, lv, k === 'd' ? gl.SRGB8_ALPHA8 : gl.RGBA8, bok, bok, N); for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, a, b); const e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameterf(gl.TEXTURE_2D_ARRAY, e.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(an, R.capabilities.getMaxAnisotropy())); return { k, t, g }; });
  R.resetState(); const l = []; for (let i = 0; i < N; i++) for (const q of tab) l.push([i, q]); let zr = 0;
  const jedna = async () => { while (l.length) { const [i, q] = l.shift(), im = await pobierzWarstwe(bok, i + q.k); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, q.g); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, bok, bok, 1, gl.RGBA, gl.UNSIGNED_BYTE, im); im.close(); krok?.(++zr / (N * 2)); } };
  await Promise.all([jedna(), jedna(), jedna()]); for (const q of tab) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, q.g); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); } R.resetState(); U.uMd.value = tab[0].t; U.uMn.value = tab[1].t;
}

// Zachowaj indeks warstwy i format tablicy także po awarii jednego pliku.
export async function pobierzWarstwe(bok, id) {
  for (const roz of [bok, 1024, 512].filter((v,i) => !i || v < bok)) {
    const url = `assets/mat/${roz}/${id}.webp`;
    try {
      const r = await fetch(url);
      if (!r.ok) throw Error(String(r.status));
      const opcje = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
      if (roz !== bok) Object.assign(opcje, { resizeWidth: bok, resizeHeight: bok, resizeQuality: 'high' });
      const im = await createImageBitmap(await r.blob(), opcje);
      if (im.width === bok && im.height === bok) return im;
      im.close();
      throw Error('Błędny rozmiar');
    } catch (e) {
      if (roz === 512) throw Error(url + ' ' + e.message);
      console.warn('Próba wczytania mniejszej warstwy po błędzie', url, e);
    }
  }
}
