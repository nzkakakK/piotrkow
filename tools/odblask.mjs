// sh tools/cienie.sh odblask.mjs
// Materiały Laguny na płaskiej próbce. Jasna ściana powoli zastępuje ciemną.
import { T, U, std, ramka } from '../src/core.js';
import { LAKIER, SZYBA } from '../src/powloka.js';

function sprawdz() {
  const r=new T.WebGLRenderer(), gl=r.getContext(), scena=new T.Scene();
  const kamera=new T.PerspectiveCamera(54,1,.1,100);
  r.setSize(65,65);
  r.debug.onShaderError=(g,p,a,b)=>{throw Error(g.getProgramInfoLog(p)+g.getShaderInfoLog(a)+g.getShaderInfoLog(b));};
  ramka(r,()=>({scena,kier:[]}));
  const mapa=v=>{
    const t=new T.DataTexture(new Uint8Array([v,v,v,255]),1,1);
    t.needsUpdate=true;
    const k=new T.CubeTexture(Array(6).fill(t));
    k.generateMipmaps=false;
    k.minFilter=k.magFilter=T.NearestFilter;
    k.needsUpdate=true;
    return k;
  };
  U.uLight.value=mapa(0).images[0];
  U.uEnv.value=mapa(255); U.uEnv2.value=mapa(0); U.uEnvK.value=1;
  U.uSun.value.set(0,0,1); U.uSunC.value.setRGB(0,0,0);
  const a=new T.Mesh(new T.PlaneGeometry(10,10));
  scena.add(a);
  const b=new Uint8Array(4);
  function probka(w,x=0,z=3){
    U.uEnvM.value=w;
    kamera.position.set(x,0,z);
    kamera.lookAt(0,0,0);
    U.uCam.value.copy(kamera.position);
    r.render(scena,kamera);
    gl.readPixels(32,32,1,1,gl.RGBA,gl.UNSIGNED_BYTE,b);
    if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL');
    return b[0];
  }
  const wyniki={};
  for(const [klucz,warstwa] of [['lagpaintF',LAKIER],['lag0g',SZYBA]]){
    const szklo=warstwa===SZYBA;
    a.material=std({color:0,transparent:szklo,opacity:szklo?.42:1,flatShading:szklo},
      {key:klucz,gloss:1,warstwa,color:'vec4 vDm=vec4(0.,1.,0.,0.);'});
    U.uSunC.value.setRGB(0,0,0);
    const przejscie=Array.from({length:19},(_,i)=>probka(i/18));
    const skok=Math.max(...przejscie.slice(1).map((w,i)=>Math.abs(w-przejscie[i])));
    const prosto=przejscie.at(-1), bok=probka(1,5,1.5);
    U.uSunC.value.setRGB(.75,.75,.75);
    const blask=probka(1);
    const wynik={prosto,bok,blask,skok};
    if(prosto<=5 || bok<=prosto || blask<=prosto || skok>6 ||
      przejscie.some((v,i)=>i>0&&v<przejscie[i-1])) throw Error(JSON.stringify({klucz,wynik,przejscie}));
    wyniki[klucz]=wynik;
  }
  return JSON.stringify(wyniki);
}
try { document.body.textContent='OK '+sprawdz(); }
catch(e) { document.body.textContent=e.stack; }
