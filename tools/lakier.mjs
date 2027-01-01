// sh tools/cienie.sh lakier.mjs
// Skok całego odbicia na niebieskim lakierze. Wąski detal powinien pozostać widoczny.
import { T,U,std,ramka } from '../src/core.js';
import { POWLOKA,LAKIER } from '../src/powloka.js';
function test(){
  const R=new T.WebGLRenderer(), gl=R.getContext(), scena=new T.Scene();
  R.setSize(65,65);
  R.debug.onShaderError=(g,p,a,b)=>{throw Error(g.getProgramInfoLog(p)+g.getShaderInfoLog(a)+g.getShaderInfoLog(b));};
  ramka(R,()=>({scena,kier:[]}));
  const kamera=new T.PerspectiveCamera(54,1,.1,100);
  const c=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1);
  c.needsUpdate=true;
  U.uLight.value=U.uFh.value=c;
  U.uB.value.set(-4,-4,8,8);
  U.uEnvK.value=1;
  U.uSunC.value.setRGB(0,0,0);
  U.uHaze.value.setRGB(.42,.52,.65);
  U.uHor.value.setRGB(.62,.67,.72);
  U.uTop.value.setRGB(.19,.28,.52);
  function mapa(typ){
    const a=new Uint8Array(64*64*4);
    for(let i=0;i<4096;i++){
      const v=typ===1 || (typ===2 && Math.abs(i%64-31.5)<3)?255:10;
      a.set([v,v,v,255],i*4);
    }
    const t=new T.CubeTexture(Array(6).fill(new T.DataTexture(a,64,64)));
    t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.needsUpdate=true;
    return t;
  }
  const ciemna=mapa(0),jasna=mapa(1),pas=mapa(2);
  const ekran=new T.Mesh(new T.PlaneGeometry(12,12));
  scena.add(ekran);
  const p=new Uint8Array(4),wyniki=[];
  function render(m,w=1){
    U.uEnv.value=m;U.uEnv2.value=ciemna;U.uEnvM.value=w;
    R.render(scena,kamera);
    gl.readPixels(32,32,1,1,gl.RGBA,gl.UNSIGNED_BYTE,p);
    if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL');
    return p[0];
  }
  for(const key of ['fleet','lagpaintF']){
    ekran.material=std({color:0x0013bf},{key,gloss:1,warstwa:key==='fleet'?POWLOKA:LAKIER,
      color:'float pG=1.,vK=1.,vPn=0.,lakS=.9; vec3 em=vec3(0.); vec4 vDm=vec4(0.,1.,0.,0.);'});
    for(const x of [0,5]){
      kamera.position.set(x,0,1.5);kamera.lookAt(0,0,0);U.uCam.value.copy(kamera.position);
      const a=render(ciemna),b=render(jasna),detal=render(pas)-a;
      const kroki=Array.from({length:13},(_,i)=>render(jasna,i/12));
      const skok=Math.max(...kroki.slice(1).map((v,i)=>Math.abs(v-kroki[i])));
      wyniki.push({key,x,a,b,zmiana:b-a,skok,detal});
    }
  }
  if(wyniki.some(q=>q.skok>4 || q.zmiana>24 || q.zmiana<2 || (!q.x && q.detal<12)))
    throw Error(JSON.stringify(wyniki));
  return JSON.stringify(wyniki);
}
try{document.body.textContent='OK '+test();}catch(e){document.body.textContent=e.stack;}
