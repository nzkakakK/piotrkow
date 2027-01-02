// sh tools/cienie.sh cien_jazda.mjs
// Ten sam fragment jezdni. Środek mapy cienia jedzie przez dawną granicę 24 m.
import { T, U, std, ramka } from '../src/core.js';
import { createSky } from '../src/sky.js';

function sprawdz() {
  const r=new T.WebGLRenderer(), gl=r.getContext();
  r.setSize(128,128);
  r.shadowMap.enabled=true;
  r.shadowMap.type=T.PCFShadowMap;
  r.debug.onShaderError=(g,p,a,b)=>{throw Error(g.getProgramInfoLog(p)+g.getShaderInfoLog(a)+g.getShaderInfoLog(b));};
  const scena=new T.Scene(), kamera=new T.PerspectiveCamera(54,1,.2,6000);
  const niebo=createSky(scena,r,{post:0,rain:1,shadow:512,shadowR:20});
  niebo.sun.shadow.radius=1/40;
  niebo.S.speed=0;
  ramka(r,()=>niebo.swiatla);
  const t=new T.DataTexture(new Uint8Array(4),1,1);
  t.needsUpdate=true;
  U.uLight.value=t;
  U.uPr.value=1;
  const grunt=new T.Mesh(new T.PlaneGeometry(70,70),std({color:0xaaaaaa}));
  grunt.rotation.x=-Math.PI/2;
  grunt.position.x=24;
  grunt.receiveShadow=true;
  const bryla=new T.Mesh(new T.BoxGeometry(2,2,2),std({color:0x888888}));
  bryla.position.set(24,1.7,0);
  bryla.castShadow=true;
  scena.add(grunt,bryla);
  kamera.position.set(24,12,1);
  kamera.lookAt(24,0,0);
  U.uCam.value.copy(kamera.position);
  const cel=new T.Vector3(), piksele=new Uint8Array(128*128*4);
  function rysuj(x,h=15) {
    niebo.S.hour=h;
    niebo.update(0,kamera,cel.set(x,0,0));
    r.render(scena,kamera);
    gl.readPixels(0,0,128,128,gl.RGBA,gl.UNSIGNED_BYTE,piksele);
    if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL');
    return piksele.filter((_,i)=>i%4===0);
  }
  const baza=rysuj(23.99);
  let max=0, zmiany=0;
  for(const x of [24.01,24.3,25.9,27.1,22.9,23.99]){
    const p=rysuj(x);
    for(let i=0;i<p.length;i++){
      const delta=Math.abs(baza[i]-p[i]);
      max=Math.max(max,delta);
      if(delta>2) zmiany++;
    }
  }
  bryla.castShadow=false;
  const bez=rysuj(23.99);
  let cien=0;
  for(let i=0;i<bez.length;i++) cien=Math.max(cien,bez[i]-baza[i]);
  const swiatlo=[12,17.75,20,0].map(h=>rysuj(24,h)[32*128+32]);
  const wynik=JSON.stringify({max,zmiany,cien,swiatlo});
  if(cien<20 || zmiany>4 || max>6 || swiatlo[0]<=swiatlo[3]) throw Error(wynik);
  return wynik;
}
try { document.body.textContent='OK '+sprawdz(); }
catch(e) { document.body.textContent=e.stack; }
