// sh tools/cienie.sh proba_dworca.mjs
import { T, REJ, U, patch, ramka } from '../src/core.js';
import { materialWitryn } from '../src/witryny.js';
import { probaDworca, trasaDworca } from '../src/probaDworca.js';
import { materialBudynkow } from '../src/materialBudynkow.js';

function test(){
  function ok(w,opis){if(!w)throw Error(opis);}
  const tr=trasaDworca(), s={};
  let x=1581,z=750;
  for(let m=0;m<tr.dl;m+=.25){
    tr.kadr(s,m);
    ok(Math.hypot(s.x-x,s.z-z)<.28 && Number.isFinite(s.yaw),'Skok kamery '+m);
    x=s.x;z=s.z;
  }
  ok(tr.dl>675 && tr.dl<725,'Długość '+tr.dl);
  const P={car:true},sky={S:{hour:10}},wybor={value:2};
  const lab=probaDworca({P,sky,wybor,duch(){P.spirit=P.spirit?null:{};},sync(){},aktywny:()=>true,reset(){}});
  function key(code){document.body.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true}));}
  const przejazd=fps=>{
    key('F6');key('Space');
    for(let i=0;i<fps*25;i++)lab.krok(1/fps);
    return P.spirit.x;
  };
  ok(Math.abs(przejazd(38)-przejazd(60))<.001,'Różna droga');
  key('ArrowRight');lab.krok(.02);
  key('F6');key('Space');
  for(const dt of [.1,.016,.026,.117])lab.pomiar(dt,true);
  key('Space');lab.pomiar(.5,true);
  ok(document.querySelector('#probaDworca').textContent.includes('25 ms · 2   /   maks. 117 ms'),'Czasy klatek');
  const stop=P.spirit.x;
  key('F9');key('F10');lab.krok(.02);
  ok(stop===P.spirit.x && wybor.value===1 && sky.S.hour===21,'A/B lub pauza');
  key('Space');for(let i=0;i<3200;i++)lab.krok(1/60);
  ok(P.spirit.x===2136,'Koniec trasy');
  key('KeyG');ok(!lab.krok(.02),'Auto');
  key('F6');ok(P.spirit.x===1581,'Restart');
  const r=new T.WebGLRenderer(), gl=r.getContext();
  r.setSize(32,32);
  r.debug.onShaderError=(g,p,v,f)=>{throw Error(g.getProgramInfoLog(p)+g.getShaderInfoLog(f));};
  const scena=new T.Scene(), kamera=new T.PerspectiveCamera(54,1,.1,100);
  kamera.position.z=10;
  U.uCam.value.copy(kamera.position);
  U.uHor.value.setRGB(.7,.8,.9);
  REJ.witryny=(shader,k)=>materialWitryn(shader,k,wybor);
  ramka(r,()=>({scena,kier:[]}));
  const ft=new T.DataArrayTexture(new Uint8Array(28*4),1,1,28);ft.needsUpdate=true;
  const pal=Array.from({length:36},()=>new T.Color(1,1,1));
  const g=new T.PlaneGeometry(10,10);
  g.setAttribute('aInf',new T.Float32BufferAttribute(Array(4).fill([3,1,20,1]).flat(),4));
  g.setAttribute('aUv',new T.Float32BufferAttribute([0,200,200,200,0,0,200,0],2));
  const mesh=new T.Mesh(g,patch(new T.MeshLambertMaterial(),materialBudynkow(ft,pal,pal.slice(0,11),true)));
  scena.add(mesh);r.render(scena,kamera);
  mesh.material=patch(new T.MeshLambertMaterial(),{key:'colstg'});
  const pix=new Uint8Array(4);
  function kolor(b){wybor.value=b;r.render(scena,kamera);gl.readPixels(16,16,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pix);return pix[0];}
  const a=kolor(0),b=kolor(1),c=kolor(2);ok(c!==a && c!==b,"Brak wnętrza");
  ok(a!==b && a===kolor(0) && !gl.getError(),'Szkło '+a+' '+b);
  return JSON.stringify({metry:tr.dl,a,b,c});
}
try{document.body.textContent='OK '+test();}catch(e){document.body.textContent=e.stack;}
