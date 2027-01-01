import {T,rng} from '../core.js';
// Jeden kafel RGBA w wolnym kanale malowania obu cywilnych modeli.
// RG mikroprofil, B pył, A przerwy w warstwie barwnej. Lokalne UV w metrach.
let mapa;
export function mikroLakier(){
  if(mapa)return mapa;
  const n=128,p=new Uint8Array(n*n*4),rand=rng(507);
  for(let i=0;i<p.length;i+=4){
    p[i]=rand()*255;p[i+1]=rand()*255;
    p[i+2]=rand()**3*255;p[i+3]=rand()*255;
  }
  mapa=new T.DataTexture(p,n,n);
  mapa.generateMipmaps=true;mapa.minFilter=T.LinearMipmapLinearFilter;mapa.magFilter=T.LinearFilter;
  mapa.wrapS=mapa.wrapT=T.RepeatWrapping;mapa.anisotropy=4;mapa.needsUpdate=true;
  return mapa;
}
export const PIGMENT=`
 vec4 detalLak=vec4(.5,.5,0.,0.);
 #if CZ==0
 if(uProfil>0. && vPn<.5){
   vec3 p=vDm.xyz;
   vec2 uv=vec2(p.x+p.z*.72,p.y+p.z*.57-p.x*.23);
   detalLak=texture2D(uLiv,uv*1.72);
   float proszek=(1.-smoothstep(.19,.62,p.y))*detalLak.b;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.21,.17,.13),proszek*.21);
   diffuseColor.rgb*=1.+(detalLak.r-.5)*.045;
   pG*=1.-proszek*.24;
   #if DM==1
    float rysa=smoothstep(.13,.74,vDm.w);
    float pas=texture2D(uLiv,uv*vec2(.09,1.73)).a;
    float odkrycie=smoothstep(.56,.85,pas)*rysa;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.45,.44,.42),odkrycie);
    pG*=1.-.53*rysa;
   #endif
 }
 #endif
`;
export const PROFIL=`
 #if CZ==0
 if(uProfil>0.&&vPn<.5){
   vec3 q=vec3(detalLak.xy-.5,0.);
   normal=normalize(normal+q*.004);
 }
 #endif
`;
