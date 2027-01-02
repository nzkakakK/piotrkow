// Jedynie LOD0. Zachowujemy numery trójkątów, stare UV szyb, świateł i tablic.
// Wskaźnik -2 w niewykorzystywanym kanale C.a oznacza komplet dwóch atlasów.
import {gz,T} from '../core.js';
export async function atlasy(k,g){
  const plik='assets/auta/'+k;
  const [buf,a,b]=await Promise.all([gz(plik+'.uv.gz'),mapa('-barwa',true),mapa('-relief',false)]);
  const [n0,ni,n,suma]=new Uint32Array(buf,0,4);
  if(n0!==g.A.length||ni!==g.I.length||n>ni||buf.byteLength!==16+n*8+ni*4||
     suma!==(g.I.reduce((x,y)=>x+y,0)>>>0))throw Error('Niezgodna siatka '+k);
  const src=new Uint32Array(buf,16,n), uv=new Uint16Array(buf,16+n*4,n*2);
  const I=new Uint32Array(buf,16+n*8,ni);
  for(let i=0;i<ni;i++)if(src[I[i]]!==g.I[i])throw Error('Niezgodny indeks UV '+k);
  const A=new Float32Array(n),P=new Float32Array(n*3),N=new Float32Array(n*3);
  const C=new Float32Array(n*4),U=new Float32Array(n*2);
  for(let i=0;i<n;i++){
    const j=src[i],t=A[i]=g.A[j], atlas=t===0||t===3||t===4;
    for(let d=0;d<3;d++){
      P[i*3+d]=g.P[j*3+d];N[i*3+d]=g.N[j*3+d];C[i*4+d]=g.C[j*4+d];
    }
    C[i*4+3]=atlas?-2:g.C[j*4+3];
    for(let d=0;d<2;d++)U[i*2+d]=atlas?uv[i*2+d]/65535:g.U[j*2+d];
  }
  Object.assign(g,{A,P,N,C,U,I});
  return [a,b];

  async function mapa(nazwa,srgb){
    const r=await fetch(plik+nazwa+'.webp');
    if(!r.ok)throw Error('Brak mapy '+nazwa);
    const im=await createImageBitmap(await r.blob(),{premultiplyAlpha:'none',colorSpaceConversion:'none'});
    if(im.width!==2048||im.height!==2048)throw Error('Rozmiar atlasu '+k);
    const t=new T.Texture(im); t.flipY=false;t.anisotropy=8;
    if(srgb)t.colorSpace=T.SRGBColorSpace;
    t.needsUpdate=true;
    t.addEventListener('dispose',()=>im.close());
    return t;
  }
}
