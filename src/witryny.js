import { T } from './core.js';

// Własne, powtarzalne tekstury. Cztery niezależne warstwy nie przeciekają
// do siebie na niższych poziomach mipmap. Alfa oznacza pokrycie pierwszego planu.
let atlas;
export function wnetrza(){
  if(atlas)return atlas;
  const w=512,h=256, dane=new Uint8Array(w*h*4*4);
  const c=document.createElement('canvas'); c.width=w;c.height=h;
  const g=c.getContext('2d',{willReadFrequently:true});
  const prost=(x,y,a,b,k)=>{g.fillStyle=k;g.fillRect(x,y,a,b);};
  let seed=451;
  const los=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<4;i++){
    const sklep=i<2;
    g.clearRect(0,0,w,h);
    if(!(i%2)){
      const grad=g.createLinearGradient(0,0,0,h);
      grad.addColorStop(0,'#534c48');grad.addColorStop(.24,'#dfd0b1');grad.addColorStop(1,'#65564b');
      prost(0,0,w,h,grad);
      for(let x=0;x<w;x+=128){
        prost(x+15,19,98,4,'#fff6db');
        prost(x+6,25,116,7,'#ebd7aa');
        prost(x+4,45,120,164,'#473f38');
        if(sklep){
          for(let y=78;y<210;y+=32){
            for(let u=x+8;u<x+116;){
              const a=5+los()*9,b=11+los()*15;
              prost(u,y-b,a,b,['#b67655','#aea592','#c2ad79','#638477','#8a4441','#c4beb0'][Math.floor(los()*6)]);
              prost(u+1,y-b+4,a-2,3,'#e4d4b8');u+=a+2;
            }
            prost(x+3,y,122,4,'#bc9868');prost(x+3,y+4,122,3,'#302622');
          }
        }else{
          prost(x+9,48,110,156,'#988e7d');
          for(let j=0;j<12;j++)prost(x+10+j*9,48,5,156,'#c7bca9');
          prost(x+43,80,48,58,'#49463e');prost(x+47,84,40,50,'#79867a');
          prost(x+14,168,100,6,'#4a372c');
        }
      }
      prost(0,215,w,41,'#877461');
      for(let j=0;j<6000;j++)prost(los()*w,los()*h,2,1,'#301d1119');
    }else{
      for(let x=0;x<w;x+=256){
        prost(x+12,184,222,10,'#b39068');prost(x+17,194,212,62,'#594635');
        prost(x+26,198,193,4,'#3b3028');
        for(let j=0;j<14;j++){
          g.fillStyle=j%2?'#506343':'#304935';g.beginPath();
          g.ellipse(x+58+(los()-.5)*38,149-los()*34,5,19,los()*3,0,Math.PI*2);g.fill();
        }
        prost(x+42,151,35,33,'#b77650');prost(x+40,151,39,6,'#dbad7b');
        prost(x+143,0,2,60,'#332c27');prost(x+124,58,40,10,'#715237');prost(x+126,68,36,4,'#fff4cd');
        if(sklep)for(let k=0;k<5;k++)prost(x+116+k*18,164-k*4,16,20+k*4,k%2?'#a48157':'#dad1ac');
        else {prost(x+120,116,78,51,'#282d30');prost(x+155,167,8,17,'#34393a');}
      }
    }
    const a=g.getImageData(0,0,w,h).data;
    // Dane liniowe z premultiplikowaną alfą do poprawnej filtracji konturów.
    for(let j=0;j<a.length;j+=4)for(let k=0;k<3;k++)a[j+k]=Math.round(255*(a[j+k]/255)**2.2*(a[j+3]/255));
    dane.set(a,i*w*h*4);
  }
  atlas=new T.DataArrayTexture(dane,w,h,4);
  atlas.wrapS=atlas.wrapT=T.RepeatWrapping;
  atlas.magFilter=T.LinearFilter;atlas.minFilter=T.LinearMipmapLinearFilter;
  atlas.generateMipmaps=true;atlas.needsUpdate=true;
  return atlas;
}

export function materialWitryn(shader, klucz, wybor){
  if(klucz!=='bld' && klucz!=='colstg')return;
  const dom=klucz==='bld';
  shader.uniforms.uTrybSzyb=wybor;
  shader.uniforms.tWnetrza={value:wnetrza()};
  const maska=dom?'clamp(gG,0.,1.)':'1.';
  const typ=dom?'(vW.y<4.2 ? 0. : 2.)':'2.';
  shader.fragmentShader='uniform float uTrybSzyb; uniform highp sampler2DArray tWnetrza;\n'+shader.fragmentShader
    .replace('if(gG>.05){ /* za szybą','if(uTrybSzyb<.5 && gG>.05){ /* za szybą')
    .replace('if(abs(vWN.y)<.5) diffuseColor.rgb=pokoj','if(uTrybSzyb<.5 && abs(vWN.y)<.5) diffuseColor.rgb=pokoj')
    .replace('{ vec3 I=normalize(vW-uCam), wn=', 'if(uTrybSzyb<.5){ vec3 I=normalize(vW-uCam), wn=')
    .replace('#include <opaque_fragment>',`
    vec3 dxOkna=dFdx(vW),dyOkna=dFdy(vW);
    if(uTrybSzyb>.5 && ${maska}>.001 && abs(vWN.y)<.5){
      vec3 nLab=normalize(vWN), vLab=normalize(vW-uCam);
      float katOkna=clamp(abs(dot(vLab,nLab)),0.,1.);
      float brzeg=pow(1.-katOkna,4.);
      float wys=reflect(vLab,nLab).y;
      vec3 niebo=mix(uHor,uTop,smoothstep(.04,.75,wys));
      vec3 panorama=mix(.17*uHaze,niebo,smoothstep(-.12,.32,wys));
      vec3 szyba=panorama*(.31+.52*brzeg)*vec3(.78,.93,1.)+
        mix(vec3(.016,.024,.031),vec3(.25,.135,.052),uNight);
      if(uTrybSzyb>1.5){
        vec3 bok=vec3(nLab.z,0.,-nLab.x);
        vec2 skala=vec2(.15625,-.32258);
        vec2 p=vec2(dot(vW,bok),vW.y)*skala;
        vec2 kier=vec2(dot(vLab,bok),vLab.y)*skala*inversesqrt(.16+katOkna*katOkna);
        vec2 dx=vec2(dot(dxOkna,bok),dxOkna.y)*skala*1.35;
        vec2 dy=vec2(dot(dyOkna,bok),dyOkna.y)*skala*1.35;
        float warstwa=${typ};
        vec3 tyl=textureGrad(tWnetrza,vec3(p+kier*2.35,warstwa),dx,dy).rgb;
        vec4 przod=textureGrad(tWnetrza,vec3(p+kier*.56,warstwa+1.),dx,dy);
        vec3 pokojLab=tyl*.72*(1.-przod.a)+przod.rgb;
        float zmrok=${dom?'mix(.16,1.,smoothstep(.42,.65,gH))':'1.'};
        vec3 oswietlenie=mix(vec3(.32,.33,.34),vec3(1.05,.72,.44)*zmrok,uNight);
        vec3 wnetrze=pokojLab*oswietlenie;
        szyba=panorama*(.27+.54*brzeg)*vec3(.78,.93,1.)+wnetrze*(1.-.86*brzeg);
      }
      outgoingLight=mix(outgoingLight,szyba,${maska});
    }
    #include <opaque_fragment>`);
}
