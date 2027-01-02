// sh tools/cienie.sh lakier.mjs
// Ten sam kąt podczas jazdy oraz zmiana kąta przy mijaniu zaparkowanego auta.
import { T,U,std,ramka } from '../src/core.js';
import { panorama } from '../src/prezentacja/lakier.js';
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
  U.uSunC.value.setRGB(0,0,0);
  U.uHaze.value.setRGB(.42,.52,.65);
  U.uHor.value.setRGB(.62,.67,.72);
  U.uTop.value.setRGB(.19,.28,.52);
  const ekran=new T.Mesh(new T.PlaneGeometry(12,12));
  scena.add(ekran);
  const p=new Uint8Array(4),wyniki=[];
  function render(x,z){
    kamera.position.set(x,0,z);kamera.lookAt(ekran.position);U.uCam.value.copy(kamera.position);
    R.render(scena,kamera);
    gl.readPixels(32,32,1,1,gl.RGBA,gl.UNSIGNED_BYTE,p);
    if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL');
    return p[0];
  }
  for(const [key,profil] of [['fleet',0],['lagpaintF',0],['fleet',1],['fleet',2]]){
    ekran.material=std({color:0x0013bf},{key,gloss:1,warstwa:key==='fleet'?POWLOKA:LAKIER,
      uniforms:{uNieboAuta:{value:panorama()},uProfil:{value:profil}},
      fhead:'uniform sampler2D uNieboAuta; uniform float uProfil;',
      color:'vec3 vIC=vec3(.02,.08,.56);vec4 relief=vec4(.5,.5,1.,.24),detalLak=vec4(.5);float metalLak=.42,vTx=-1.;float pG=1.,vK=1.,vPn=0.,lakS=.9; vec3 em=vec3(0.); vec4 vDm=vec4(0.,1.,0.,0.);'});
    for(const mokro of [0,1]){
      U.uWet.value=mokro;
      const jazda=[],mijanie=[];
      for(let i=0;i<=40;i++){
        const d=2080+i*1.25;
        U.uTime.value=i/30;
        U.uAuto.value.set(d,0,20,0);
        ekran.position.x=d;
        jazda.push(render(d+5,1.5));
        ekran.position.x=2080;
        mijanie.push(render(2074+i*.3,2));
      }
      const zakres=a=>Math.max(...a)-Math.min(...a);
      const skok=Math.max(...mijanie.slice(1).map((v,i)=>Math.abs(v-mijanie[i])));
      wyniki.push({key,profil,mokro,jazda:zakres(jazda),mijanie:zakres(mijanie),skok});
    }
  }
  if(wyniki.some(q=>q.jazda>1 || q.skok>6 || q.mijanie<8))throw Error(JSON.stringify(wyniki));
  return JSON.stringify(wyniki);
}
try{document.body.textContent='OK '+test();}catch(e){document.body.textContent=e.stack;}
