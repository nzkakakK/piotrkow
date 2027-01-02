export async function gz(url) { const r = await fetch(url); if (!r.ok) throw new Error('Nie udało się pobrać ' + url); const b = await r.arrayBuffer(), u = new Uint8Array(b, 0, 2); return u[0] === 0x1f && u[1] === 0x8b ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b; }

export function shore(ids, TS, CELL) { if (ids.indexOf(8) < 0) return new Uint8Array(TS * TS); const n = TS, k = 255 / 9 * CELL / TS, q = k * 1.414, o = new Uint8Array(n * n); const m = (i, d) => d < o[i] ? d : o[i]; for (let j = 0, i = 0; j < n; j++) for (let x = 0; x < n; x++, i++) { if (ids[i] !== 8) continue; o[i] = 255; if (x) o[i] = m(i, o[i - 1] + k); if (j) { o[i] = m(i, o[i - n] + k); if (x) o[i] = m(i, o[i - n - 1] + q); if (x < n - 1) o[i] = m(i, o[i - n + 1] + q); } } for (let j = n - 1, i = n * n - 1; j >= 0; j--) for (let x = n - 1; x >= 0; x--, i--) { if (!o[i]) continue; if (x < n - 1) o[i] = m(i, o[i + 1] + k); if (j < n - 1) { o[i] = m(i, o[i + n] + k); if (x < n - 1) o[i] = m(i, o[i + n + 1] + q); if (x) o[i] = m(i, o[i + n - 1] + q); } } return o; };

function geometria(bin,q){
      const p = new Int16Array(bin.buf, bin.at + q.p, q.n * 4), a = new Float32Array(q.n * 3), n = new Float32Array(q.n * 3), la = new Uint8Array(bin.buf, bin.at + q.a, q.n * 4), ix = new (q.w ? Uint32Array : Uint16Array)(bin.buf, bin.at + q.i, q.c); for (let i = 0; i < q.n; i++) { a[i * 3] = p[i * 4] / 100; a[i * 3 + 1] = p[i * 4 + 1] / 100; a[i * 3 + 2] = p[i * 4 + 2] / 100; n[i * 3 + 1] = 1; }
      for (let i = 0; i < ix.length; i += 3) if (!la[ix[i] * 4 + 1]) { const A = ix[i] * 3, B = ix[i + 1] * 3, c = ix[i + 2] * 3, ux = a[B] - a[A], uy = a[B + 1] - a[A + 1], uz = a[B + 2] - a[A + 2], vx = a[c] - a[A], vy = a[c + 1] - a[A + 1], vz = a[c + 2] - a[A + 2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; for (const w of [A, B, c]) { n[w] = nx; n[w + 1] = ny; n[w + 2] = nz; } }
  return {a,n,la,ix};
}

async function rozpakuj(blob) {
  const stream = blob.stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function obraz(blob, n) {
  const tlo = typeof document === 'undefined';
  const c = tlo ? new OffscreenCanvas(n,n) : document.createElement('canvas');
  c.width = c.height = n;
  const ctx = c.getContext('2d',{willReadFrequently:true});
  const im = tlo ? await createImageBitmap(blob) : new Image();
  try {
    if (!tlo) { im.src = URL.createObjectURL(blob); await im.decode(); }
    ctx.drawImage(im,0,0);
    return new Uint8Array(ctx.getImageData(0,0,n,n).data.buffer);
  } finally {
    if (tlo) im.close();
    else URL.revokeObjectURL(im.src);
    c.width = c.height = 1;
  }
}

// Rozpakowanie pozycji i normalnych przenosimy do wątku kafli.
function budynki({buf,at,head:{b}}){
  if(!b?.n)return null;
  const p=new Int16Array(buf,at+b.p,b.n*4),q=new Int8Array(buf,at+b.q,b.n*4);
  const a=new Float32Array(b.n*3),n=new Float32Array(b.n*3);
  for(let i=0;i<b.n;i++)for(let j=0;j<3;j++){
    a[3*i+j]=p[4*i+j]/50;n[3*i+j]=q[4*i+j]/127;
  }
  return {a,n};
}
export async function daneKafla(url, n, bok) {
  const buf = await gz(url);
  const rozmiar = new DataView(buf).getUint32(0,true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,rozmiar)));
  const bin = {buf,at:4+rozmiar,head};
  const czesc = ([offset,len],type='') => new Blob([new Uint8Array(buf,bin.at+offset,len)],{type});
  const [ids,light,q] = await Promise.all([
    rozpakuj(czesc(head.surf)), obraz(czesc(head.light,'image/webp'),n),
    head.lak ? rozpakuj(czesc(head.lak)) : null
  ]);
  const lak = q ? new Uint8Array(q.length) : null;
  if (q) for (let i=0,m=q.length/2; i<m; i++) {
    lak[i*2]=q[i];
    lak[i*2+1]=q[m+i];
  }
  return {bin,ids,light,lak,bud:budynki(bin),brzeg:shore(ids,n,bok),grunt:head.g.map(g=>geometria(bin,g))};
}
