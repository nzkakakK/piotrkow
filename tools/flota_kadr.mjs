// sh tools/cienie.sh flota_kadr.mjs
import {T,U,ramka,CIENIE} from '../src/core.js';
import {createFleet} from '../src/vehicles.js';
import {D,setRelief,relH} from '../src/teren.js';
function test(){
  const R=new T.WebGLRenderer(), gl=R.getContext(), scena=new T.Scene();
  R.setSize(128,128);
  R.debug.onShaderError=(g,p,a,b)=>{throw Error(g.getProgramInfoLog(p)+g.getShaderInfoLog(a)+g.getShaderInfoLog(b));};
  ramka(R,()=>({scena,kier:[]}));
  setRelief({buf:new ArrayBuffer(8),at:0,head:{nx:2,nz:2,x:0,z:0,g:40}});
  const t=new T.DataTexture(new Uint8Array(4),1,1);
  t.needsUpdate=true;
  U.uLight.value=U.uFh.value=t;
  U.uB.value.set(-50,-50,100,100);
  const g={P:new Float32Array([-1,1,0,1,1,0,0,2,0]),N:new Float32Array([0,0,1,0,0,1,0,0,1]),C:new Float32Array(12),A:new Float32Array(3),U:new Float32Array(6),I:new Uint16Array([0,1,2])};
  const typ={hl:2,hw:1,wheels:[1,-1,.33,.8],lods:[g,g]};
  const f=createFleet({head:{types:{hatch5:typ},wheel:[0,1,2,3]}},scena,{dist:1.4,shadowR:66,post:2});
  const cam=new T.PerspectiveCamera(54,1,.1,100);
  function kadr(n,x=0,brake=0){
    cam.position.y=n; D.h.fill(n); U.uCam.value.copy(cam.position);
    f.begin(cam);
    for(const z of [-23,23])f.add('hatch5',x,0,z,0,new T.Color(0x0000ff),{parked:true,brake},cam.position);
    f.end();
    const ile=k=>scena.children.reduce((s,o)=>s+(o.visible && o.material?.userData.klucz===k && o.layers.mask?o.count:0),0);
    const wynik={auta:ile('fleet'),kola:ile('fleetKolo'),cienie:CIENIE.reduce((s,o)=>s+o.count,0)};
    if(wynik.auta!==1 || wynik.kola!==4 || wynik.cienie!==10)throw Error(JSON.stringify({n,h:relH(0,-23),wynik,ob:scena.children.filter(o=>o.count).map(o=>[o.material?.userData?.klucz,o.count,o.visible,o.layers.mask])}));
    return wynik;
  }
  const plasko=kadr(0);
  R.render(scena,cam);
  if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL');
  const auto=scena.children.find(o=>o.visible && o.material?.userData.klucz==='fleet' && o.layers.mask && o.count);
  const mac=auto.instanceMatrix, a=auto.geometry.attributes;
  const wersje=()=>[mac.version,a.iCol.version,a.iLt.version];
  const [m,c,l]=wersje();
  function sprawdz(x,b,oczekiwane){
    kadr(0,x,b);
    R.render(scena,cam);
    if(String(wersje())!==String(oczekiwane))throw Error('Zmiany buforów '+wersje()+' zamiast '+oczekiwane);
  }
  sprawdz(0,0,[m,c,l]); // postój
  sprawdz(0,1,[m,c,l+1]); // tylko światła stopu
  sprawdz(1,1,[m+1,c+1,l+1]); // położenie i numer zaparkowanego auta
  sprawdz(0,0,[m+2,c+2,l+2]);
  if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL po ruchu');
  const wzgorze=kadr(30);
  f.begin(cam);
  for (let x=-4;x<=4;x+=2) f.add('hatch5',x,0,-23,0,new T.Color(0x0000ff),{parked:true},cam.position);
  f.end();
  R.render(scena,cam);
  if(auto.count!==5 || gl.getError()!==gl.NO_ERROR)throw Error('Grupa pięciu aut');
  for(const k of ['aS','aH']){
    const b=a[k];
    if(!b.isInstancedBufferAttribute || b.count!==1 || b.meshPerAttribute<auto.count)throw Error(k);
  }
  const grupa=auto.count;
  U.uNight.value=1;
  cam.position.set(10,10,0);
  cam.lookAt(10,0,-10);
  for(const [L,P] of [[0,1],[1,0],[1,1],[0,0]]){
    f.begin(cam);
    f.pool(0,-10,0,0,{lamp:(przod,strona)=>strona?P:L});
    f.end();
    R.render(scena,cam);
    const plama=scena.children.find(o=>o.geometry?.attributes.aCzynne);
    const stan=plama.geometry.attributes.aCzynne;
    if(plama.count!==(L||P)||gl.getError()!==gl.NO_ERROR||
       (plama.count && (stan.getX(0)!==L||stan.getY(0)!==P)))throw Error('Światła floty '+[L,P]);
  }
  return JSON.stringify({plasko,wzgorze,grupa});
}
try{document.body.textContent='OK '+test();}catch(e){document.body.textContent=e.stack;}
