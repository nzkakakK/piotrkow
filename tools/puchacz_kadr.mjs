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
 const [a,b]=[[[-11,7,9],[-1,0,0]],[[1.17,.43,0],[2,0,0]],[[4,2.1,3],[.75,.2,0]],[[-13,4,0],[-1,0,0]],[[1.98,.02,1.55],[1.98,.02,0]],[[3.1,-.07,0],[2.32,-.07,0]],[[3.1,1.8,-3.3],[.62,.35,0]],[[.05,.92,-2.8],[.66,.25,0]]][i];
 const mech=m.userData.mech;
 mech.reset();
 if(i===6||i===7) {mech.przelacz();mech.krok(i===6?1.5:.85);}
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

// Żaden element nie powinien wystawać przed otwór w dziobie.
m.updateMatrixWorld(true);
const nos = new T.Box3().setFromObject(m,true).max.x;
if (Math.abs(nos-2.32)>.001) throw Error('Obrys nosa: '+nos);
const v=new T.Vector3();
for(const kier of [-1,0,1]){
  m.userData.stery({lotki:0,kier,ster:0,trym:0,ham:0});
  m.updateMatrixWorld(true);
  const pedaly=m.children.filter(o=>o.name==='Pedał' && o.position.x>1.8);
  if(pedaly.length!==2) throw Error('Pedały przednie');
  for(const pedal of pedaly){
    const q=pedal.children[0], a=q.geometry.attributes.position;
    for(let i=0;i<a.count;i++){
      v.fromBufferAttribute(a,i).applyMatrix4(q.matrixWorld);
      const u=Math.min(1,(2.32-v.x)/.4);
      if((v.z/.24)**2+((v.y+.07-.04*u)/.27)**2>=u*(1.15-.15*u))throw Error('Pedał poza poszyciem');
    }
  }
}
console.log('OK – dziób i przednie pedały');
const mech=m.userData.mech;
for(const hz of [30,60,144]){
  mech.reset();
  mech.przelacz();
  mech.powietrze();
  const os=m.getObjectByName('Zawiasy osłony');
  mech.krok(.1);
  if(os.rotation.x!==0||m.getObjectByName('Klamka').rotation.z<=0)throw Error('Kolejność zamka');
  for(let i=0;i<2*hz;i++)mech.krok(1/hz);
  if(os.rotation.x!==1.36||mech.nawiew!==1||!m.getObjectByName('Linka osłony').visible) throw Error('Pełne otwarcie');
  const stan=mech.zapis();
  mech.zamknij();
  for(let i=0;i<2*hz;i++)mech.krok(1/hz);
  if(!mech.zamknieta||os.rotation.x)throw Error('Zamknięcie');
  mech.odczyt(stan);
  if(os.rotation.x!==1.36) throw Error('Powtórka');
}
mech.reset();
mech.wyczep('hol',true); mech.krok(.14);
if(mech.pociagniecie!==1||!mech.hak('hol')||mech.hak('wyciag')) throw Error('Wyczep przedni');
mech.wyczep('wyciag',false); mech.krok(.14);
if(mech.pociagniecie||mech.hak('hol')||!mech.hak('wyciag')) throw Error('Wyczep samoczynny');
mech.krok(.5);
if(mech.hak('wyciag'))throw Error('Powrót zaczepu');
console.log('OK – osłona, klamki, linka, nawiew, odczyt i zaczepy');
mech.reset();
m.updateMatrixWorld(true);
for(const [n,k] of [['Nawiew na szybę','I'],['Zamek osłony','U'],['Odczep linę','E'],['Trymuj obecną prędkość','Q']]){
  const o=m.getObjectByName(n);
  const cel=new T.Box3().setFromObject(o,true).getCenter(new T.Vector3());
  cam.position.copy(cel).add(new T.Vector3(-.2,.03,.02));
  cam.lookAt(cel); cam.updateMatrixWorld();
  if(mech.wskaz(cam,0,0)!==k)throw Error('Kliknięcie: '+n);
}
console.log('OK – wybór 4 elementów kabiny');
const kola=m.userData.toczenie;
kola.krok({},0);
const w0=kola.zapis();
for(let i=0;i<30;i++)kola.krok({toczenie:{'główne':{h:.025,v:18}}},1/30);
const w1=kola.zapis();
if(w1[0]>=-75||w1[1]<=w0[1]||w1[2]||w1[4])throw Error('Kontakt kół');
kola.krok({},.05);
if(kola.zapis()[0]>=w1[0])throw Error('Brak bezwładności koła');
kola.odczyt(w0,w1,.5);
if(kola.zapis()[0]!==w1[0]*.5)throw Error('Odczyt kół');
kola.odczyt(w0);
console.log('OK – kontakt, ugięcie, bezwładność, powtórka');
