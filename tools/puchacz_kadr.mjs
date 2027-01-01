import {T,U,ramka} from '../src/core.js';
import {modelPuchacz} from '../src/lotnictwo/modelPuchacz.js';
const R=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true}), scena=new T.Scene(), cam=new T.PerspectiveCamera(39,2,.02,100);
R.setSize(1440,720);
const sun=new T.DirectionalLight(0xfff6e5,2.1), h=new T.HemisphereLight(0xe0f3ff,0xa9a495,1.7);
sun.position.set(3,6,2);
U.uSun.value.copy(sun.position).normalize(); U.uHor.value.set(0xdce9f6); U.uTop.value.set(0x457baa); U.uHaze.value.set(0x9caab5); U.uB.value.set(-500,-500,1000,1000);
scena.background=new T.Color(0x91aec2);
ramka(R,()=>({scena,kier:[sun],polsf:h}));
const m=modelPuchacz();
scena.add(h,sun,m);
m.userData.tablica({V:94,ias:26,kula:0,kurs:110,n:1,nMax:2,vt:0,wario:1,warioN:1,wysM:731});
window.kadr=(i,lotki=0,ham=0)=>{
 const [a,b]=[[[-11,7,9],[-1,0,0]],[[1.17,.43,0],[2,0,0]],[[4,2.1,3],[.75,.2,0]],[[-13,4,0],[-1,0,0]]][i];
 cam.position.set(...a);cam.lookAt(...b);U.uCam.value.copy(cam.position);
 m.userData.oczy(i===1);
 m.userData.stery({lotki,ham,kier:lotki,ster:lotki,trym:0});
 m.userData.ugnij([.15,.18]);
 R.render(scena,cam);
 if(R.getContext().getError())throw Error('WebGL');
 return R.domElement.toDataURL();
};

// Sprawdzenie mechanizacji w obu kierunkach oraz w położeniach pośrednich.
const steruj=(v,ham)=>m.userData.stery({lotki:v,kier:v,ster:v,trym:0,ham});
const kat=n=>m.getObjectByName(n).quaternion.angleTo(new T.Quaternion());
const prawa=m.getObjectByName('Lotka prawa'), lewa=m.getObjectByName('Lotka lewa');
const hamulce=m.children.filter(o=>o.name.startsWith('Hamulec'));
if(hamulce.length!==4)throw Error('Liczba hamulców');
for(const znak of [1,-1]){
  let poprzedni=0;
  for(let i=1;i<=20;i++){
    steruj(znak*i/20,i/20);
    const a=kat('Lotka prawa');
    if(a<=poprzedni || prawa.quaternion.z*lewa.quaternion.z>=0) throw Error('Ruch lotek');
    poprzedni=a;
    for(const h of hamulce){
      const {pos,baza,wys}=h.userData;
      if(!h.visible || Math.abs(pos.getY(0)-baza[0]-wys[0]*i/20)>1e-5)throw Error('Płyta hamulca');
    }
  }
  if(Math.abs(poprzedni*180/Math.PI-(znak>0?30:15))>.001)throw Error('Wychylenie lotki');
  if(!kat('Ster kierunku')||!kat('Ster wysokości'))throw Error('Usterzenie');
}
steruj(0,0);
if(hamulce.some(h=>h.visible)||kat('Ster kierunku')||kat('Ster wysokości'))throw Error('Powrót do neutrum');
console.log('OK – lotki, stery i cztery płyty');
