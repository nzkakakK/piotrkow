import {T,rng,sstep} from '../core.js';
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
 vec4 relief=vec4(.5,.5,1.,.28);
 float metalLak=0.;
 #if CZ==0
 if(vTx<-.5){
   vec4 albedo=texture2D(uBarwa,vU);
   relief=texture2D(uRelief,vU);
   // Odsuń wpływ skrajnych mipów, zanim sąsiednie wyspy zaczną się mieszać.
   float krycie=1.-smoothstep(.0012,.006,length(fwidth(vU)));
   metalLak=mix(vPn<.5?.4:(vPn==4.?.9:.02),albedo.a,krycie);
   relief=mix(vec4(.5,.5,1.,.28),relief,krycie);
   if(vPn<.5){
     diffuseColor.rgb*=mix(vec3(1.),max(albedo.rgb,vec3(.69)),krycie);
   }else{
     diffuseColor.rgb=mix(vPC,albedo.rgb,krycie);
     if(vPn==4.) pG=.86;
   }
   float otoczenie=mix(.22,1.,relief.b);
   diffuseColor.rgb*=otoczenie;
   pG*=otoczenie;
 }
 if(uProfil>0. && vPn==4. && vFl.z>=4. && vFl.z<8.){
   vec3 srodek=uProfil>1.5?vec3(2.117,.382,.68):vec3(2.276,.39,.631);
   vec3 od=vec3(vDm.xy,abs(vDm.z))-srodek;
   float odleglosc=length(od);
   vec3 kolorPP=mod(floor(vFl.z),4.)==3.?vec3(1.,.51,.055):vec3(1.,.85,.61);
   em+=kolorPP*(1.-vFl.y)*(1.-smoothstep(.014,.042,odleglosc))*1.4;
 }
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
 if(vTx<-.5){
   vec3 e1=dFdx(vW),e2=dFdy(vW);
   vec2 st1=dFdx(vU),st2=dFdy(vU);
   vec3 t=e1*st2.y-e2*st1.y;
   vec3 b=e2*st1.x-e1*st2.x;
   float s=sign(st1.x*st2.y-st1.y*st2.x)*inversesqrt(max(max(dot(t,t),dot(b,b)),1e-18));
   vec2 d=(relief.rg-.5)*(vPn<.5?.24:.65);
   normal=normalize(normal+mat3(viewMatrix)*(t*d.x+b*d.y)*s);
 }
 if(uProfil>0.&&vPn<.5){
   vec3 q=vec3(detalLak.xy-.5,0.);
   normal=normalize(normal+q*.0015);
 }
 #endif
`;

// Cylindryczny profil otoczenia w przestrzeni świata. Kanały rozdzielają
// niebo, przeszkody i światło okien. Bez przesuwania próbki co kilka klatek.
let profil;
export function panorama(){
  if(profil)return profil;
  const w=512,h=128,data=new Uint8Array(w*h*4),rand=rng(317);
  let szer=0,dach=0,okna=0,fasada=0,drzewo=0;
  for(let i=0;i<w;i++){
    if(!szer--){
      szer=9+Math.floor(rand()*26);dach=.026+rand()**1.7*.26;
      okna=2+Math.floor(rand()*3);fasada=.15+rand()*.41;drzewo=rand()>.67;
    }
    const a=2*Math.PI*i/w;
    for(let j=0;j<h;j++){
      const y=j/128*1.35-.35;
      const chmura=.5+.24*Math.cos(a*4+y*8)+.22*Math.sin(a*7-y*11)+.09*Math.sin(a*17+y*21);
      const liść=drzewo?.026*Math.cos(53*a)+.019*Math.sin(101*a):0;
      const maska=sstep(dach+liść-.015,dach+liść+.015,y);
      const okno=szer%okna!==0&&j%6<3;
      const ix=(j*w+i)*4;
      data[ix]=255*maska;
      data[ix+1]=255*(drzewo?.105+rand()*.055:fasada*(okno?.46:1));
      data[ix+2]=Math.max(0,Math.min(255,chmura*255));
      data[ix+3]=255;
    }
  }
  profil=new T.DataTexture(data,w,h);
  profil.wrapS=T.RepeatWrapping;profil.magFilter=T.LinearFilter;
  profil.minFilter=T.LinearMipmapLinearFilter;profil.generateMipmaps=true;
  profil.needsUpdate=true;
  return profil;
}
