import { T, mat4 } from '../core.js';

const ogranicz = x => Math.max(0, Math.min(1,x));
const gladko = x => (x=ogranicz(x), x*x*(3-2*x));
const podejdz = (x,cel,krok) => x + Math.sign(cel-x)*Math.min(krok,Math.abs(cel-x));

// Instrukcja SZD-50-3, rozdz. 4. Jedna osłona, dwa prawe zawiasy,
// blokada po lewej i linka zwijana za oparciem. Czasy i skok przybliżone.
export function mechanizmy(g,mesh,mat,burta,tab) {
  const grupa=(rodzic,n,x,y,z)=>{
    const q=new T.Group();
    q.name=n; q.position.set(x,y,z); rodzic.add(q);
    return q;
  };
  const os=grupa(g,'Zawiasy osłony',.42,.315,.35);
  const oslona=grupa(os,'Osłona kabiny',-.42,-.315,-.35);
  const box=(...a)=>new T.BoxGeometry(...a), kulka=r=>new T.SphereGeometry(r,14,10);
  const wal=(r,h)=>new T.CylinderGeometry(r,r,h,12);
  const stal='#87919a', gum='#20272d', czerw='#be271c';
  const okucia=[], uchwyty=[];
  for(const x of [.09,1.02]){
    const [y,z]=burta(x);
    okucia.push([box(.082,.045,.009),mat4(x,y-.019,z),stal],
      [wal(.011,.096),mat4(x,.315,.35,0,0,Math.PI/2),gum]);
    for(const dx of [-.028,.028]) okucia.push([kulka(.005),mat4(x+dx,y-.027,z+.005),gum]);
  }
  mesh(okucia,mat,g,false);
  for(const x of [.95,-.12]){
    const [y,z]=burta(x);
    const q=grupa(oslona,'Klamka',x+.046,y-.013,-z+.025);
    mesh([[wal(.013,.024),mat4(0,0,0,Math.PI/2),stal],
      [box(.094,.012,.013),mat4(-.045,0,.009),gum],
      [kulka(.015),mat4(-.094,0,.012),czerw]],mat,q,false);
    uchwyty.push(q);
  }
  const linka=mesh([[wal(.0018,1),mat4(0,.5,0),gum]],mat,g,false);
  const zaczep=new T.Vector3(), pion=new T.Vector3(0,1,0);
  linka.position.set(.56,.265,-.302);
  linka.name='Linka osłony';
  // Cięgło nawiewu nad tablicą pilota.
  const suwak=grupa(tab,'Nawiew',-.024,.155,-.116);
  mesh([[wal(.003,.060),mat4(.026,0,0,0,0,Math.PI/2),stal],
    [kulka(.011),null,gum]],mat,suwak,false);
  mesh([[box(.009,.015,.065),mat4(-.006,.155,-.116),gum],
    [box(.002,.006,.014),mat4(-.012,.155,-.094),'#54a5c2']],mat,tab,false);
  // Testujemy rzeczywiste siatki wyłącznie po kliknięciu w kabinie.
  const cele=[];
  function dodajCel(o,k,opis){
    o.traverse(q=>{ if(q.isMesh){q.userData.klawisz=k;q.name=opis;cele.push(q);} });
  }
  dodajCel(suwak,'I','Nawiew na szybę');
  dodajCel(uchwyty[0],'U','Zamek osłony');
  const promien=new T.Raycaster();
  let faza=0, otwarta=false, cel=0, went=0, czas=1, recznie=false, typ='';
  function ustaw(){
    const kat=gladko((faza-.16)/.84)*1.36;
    os.rotation.x=kat;
    for(const q of uchwyty) q.rotation.z=.82*gladko(faza/.16);
    linka.visible=kat>.004;
    if(linka.visible){
      zaczep.set(.14,0,-.677).applyQuaternion(os.quaternion).add(os.position).sub(linka.position);
      linka.scale.y=zaczep.length();
      linka.quaternion.setFromUnitVectors(pion,zaczep.normalize());
    }
    suwak.position.x=-.024-.042*went;
  }
  ustaw();
  return {
    oslona,dodajCel,
    wskaz(cam,x,y){
      promien.setFromCamera({x,y},cam);
      return promien.intersectObjects(cele,false)[0]?.object.userData.klawisz;
    },
    get otwarta(){return otwarta;},
    get zamknieta(){return faza===0 && !otwarta;},
    get nawiew(){return went;},
    przelacz(){otwarta=!otwarta;return otwarta;},
    zamknij(){otwarta=false;},
    powietrze(){cel=1-cel;return cel;},
    wyczep(rodzaj,reka){czas=0;typ=rodzaj;recznie=reka;},
    zapis(){return [faza,otwarta,cel,went,czas,recznie,typ];},
    odczyt(stan){
      if(!stan)return;
      [faza,otwarta,cel,went,czas,recznie,typ]=stan;
      ustaw();
    },
    reset(){czas=1; faza=went=cel=0; otwarta=false; ustaw();},
    krok(dt){
      czas=Math.min(1,czas+dt);
      const f=podejdz(faza,Number(otwarta),dt/1.35);
      const w=podejdz(went,cel,dt/.32);
      if(f!==faza||w!==went){faza=f;went=w;ustaw();}
    },
    get pociagniecie(){return recznie ? gladko(czas/.13)*(1-gladko((czas-.22)/.24)) : 0;},
    hak(k){return k===typ ? gladko(czas/.055)*(1-gladko((czas-.16)/.23)) : 0;}
  };
}

// Ziemia obraca tylko koła mające kontakt. Po oderwaniu pozostaje
// bezwładność, a hamulec działa wyłącznie na koło główne.
export function podwozie(kola){
  const promienie=[.20,.15,.09], nazwy=['główne','przednie','ogon'], limit=[.056,.038,.023];
  const pred=[0,0,0], baza=kola.map(k=>k.position.y);
  return {
    krok(d,dt){
      if(d.powtorka) return;
      for(let i=0;i<3;i++){
        const k=kola[i], pomiar=d.toczenie?.[nazwy[i]];
        const ugiecie=Math.min(limit[i],pomiar?.h||0);
        if(!dt){pred[i]=k.rotation.z=0;k.position.y=baza[i]+ugiecie;continue;}
        const ham=i===0 ? d.hamKolo||0 : 0;
        const v=ugiecie ? pomiar.v : 0;
        pred[i]+=(v-pred[i])*-Math.expm1(-dt*(ugiecie?32:1.35+ham*12));
        k.rotation.z-=dt*pred[i]/promienie[i];
        k.position.y+=(baza[i]+ugiecie-k.position.y)*-Math.expm1(-dt*28);
      }
    },
    zapis(){
      const w=[];
      for(const k of kola) w.push(k.rotation.z,k.position.y);
      return w;
    },
    odczyt(a,b=a,t=0){
      if(!a||!b)return;
      for(let i=0;i<3;i++){
        const j=i*2;
        kola[i].rotation.z=a[j]+(b[j]-a[j])*t;
        kola[i].position.y=a[j+1]+(b[j+1]-a[j+1])*t;
      }
    }
  };
}
