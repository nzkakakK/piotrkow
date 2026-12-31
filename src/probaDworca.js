import { T } from './core.js';

// POW w kierunku południowym, prawy pas Słowackiego do placu Kościuszki.
// Współrzędne w metrach, na podstawie osi dróg z miasto.json.
export function trasaDworca() {
  const droga = new T.CatmullRomCurve3([
    [1581,750],[1579.8,784],[1578.83,815.44],[1583.01,842.12],
    [1590,884.05],[1590.6,899],[1592,903.5],[1597,906.6],[1607,907.5],
    [1633,909.4],[1692,914.2],[1749.9,919.4],[1794.6,924.7],[1823,927],
    [1914,933.7],[1968,938.65],[2027,947.59],[2119,957.82],[2136,959]
  ].map(([x,z])=>new T.Vector3(x,0,z)));
  droga.arcLengthDivisions=(droga.points.length-1)*128;
  const dl=droga.getLength(), p=new T.Vector3(), cel=new T.Vector3();
  return { dl, kadr(s, m) {
    droga.getPointAt(m/dl,p);
    droga.getPointAt(Math.min(1,(m+6)/dl),cel);
    if(m>=dl) droga.getPointAt((dl-2)/dl,p);
    const kat=Math.atan2(cel.x-p.x,cel.z-p.z);
    const obrot=T.MathUtils.smoothstep(m,10,57);
    s.x=m>=dl ? cel.x:p.x;
    s.z=m>=dl ? cel.z:p.z;
    s.y=2.15+.95*(1-obrot);
    s.pitch=.085*(1-obrot)-.035;
    // Pierwsze ujęcie w stronę okien dworca, potem kierunek jazdy.
    s.yaw=kat-1.42*(1-obrot);
  }};
}

// Wariant B izoluje niestabilność proceduralnych wnętrz i odbić.
// W zwykłej grze ten kod GLSL nie trafia do materiałów.
export function probaSzkla(shader, klucz, wybor) {
  if(klucz!=='bld' && klucz!=='colstg') return;
  shader.uniforms.uSzkloB=wybor;
  const maska=klucz==='bld'?'clamp(gG,0.,1.)':'1.';
  shader.fragmentShader='uniform bool uSzkloB;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    if(uSzkloB && abs(vWN.y)<.5){
      vec3 nLab=normalize(vWN), vLab=normalize(vW-uCam);
      float brzeg=pow(1.-clamp(abs(dot(vLab,nLab)),0.,1.),4.);
      float wys=reflect(vLab,nLab).y;
      vec3 niebo=mix(uHor,uTop,smoothstep(.04,.75,wys));
      vec3 panorama=mix(.17*uHaze,niebo,smoothstep(-.12,.32,wys));
      vec3 szyba=panorama*(.31+.52*brzeg)*vec3(.78,.93,1.)+
        mix(vec3(.016,.024,.031),vec3(.25,.135,.052),uNight);
      outgoingLight=mix(outgoingLight,szyba,${maska});
    }
    #include <opaque_fragment>`);
}

export function probaDworca({P,sky,wybor,duch,sync,aktywny,reset}) {
  const trasa=trasaDworca(), predkosci=[15,50,100];
  let m=0, bieg=1, stop=true, auto=false, czas=0;
  let dlugie=0, maks=0, poprzednia=false;
  function wyzeruj(){dlugie=maks=0;poprzednia=false;}
  const panel=document.createElement('aside');
  panel.id='probaDworca';
  panel.innerHTML='<small>PRÓBA GRAFIKI　/　01</small><strong></strong><div></div><progress></progress><div></div><p></p>';
  document.body.append(panel);
  const [etykieta,tytul,stan,pasek,pomiar,opis]=panel.children;
  pasek.max=trasa.dl;
  function pokaz(){
    czas=0;
    etykieta.textContent='DWORZEC   /   SŁOWACKIEGO   →   RYNEK';
    tytul.textContent=wybor.value?'B   •   Szkło bez wnętrz':'A   •   Obecne szyby';
    stan.textContent=auto ? (m>=trasa.dl?'Plac Kościuszki':m<149?'POW':'Słowackiego')+' · '+Math.round(m)+' m · '+(stop?'pauza · ':'')+predkosci[bieg]+' km/h':'Jazda własna';
    pasek.hidden=!auto;
    pasek.value=m;
    pomiar.textContent='Powyżej 25 ms · '+dlugie+'   /   maks. '+Math.round(maks)+' ms';
    opis.textContent=(auto?'Spacja  start / pauza\n← →  ±10 m     ↑ ↓  prędkość\nG  przejmij auto\n':'')+'F6  od początku     F9  A/B\nF8  wygładzanie     F10  dzień / noc';
  }
  function ustaw(){
    trasa.kadr(P.spirit,m);
    sync();
  }
  function start(){
    if(!P.spirit && P.car) duch();
    if(!P.spirit)return;
    auto=true; stop=true; m=0; wyzeruj();
    ustaw(); reset(); pokaz();
  }
  addEventListener('keydown', e=>{
    if(!aktywny() || e.ctrlKey || e.altKey || e.metaKey || e.target.closest?.('input,select,textarea'))return;
    const k=e.code;
    if(!['F6','F9','F10'].includes(k) && !(auto && ['Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyG'].includes(k)))return;
    e.preventDefault(); e.stopImmediatePropagation();
    if(e.repeat && !['ArrowLeft','ArrowRight'].includes(k))return;
    if(k==='F6')return start();
    if(k==='F9'){wybor.value=!wybor.value;reset();}
    if(k==='F10'){sky.S.hour=sky.S.hour>=18?10:21;reset();}
    if(k==='KeyG'){
      // Wyjazd równolegle do ulicy również przy bocznym widoku na dworzec.
      if(m<57)P.spirit.yaw+=1.42*(1-T.MathUtils.smoothstep(m,10,57));
      duch();auto=!!P.spirit;wyzeruj();
    }
    if(k==='Space'){if(m>=trasa.dl){m=0;wyzeruj();}stop=!stop;}
    if(k==='ArrowUp') bieg=Math.min(2,bieg+1);
    if(k==='ArrowDown') bieg=Math.max(0,bieg-1);
    if(k==='ArrowLeft'||k==='ArrowRight'){
      m=T.MathUtils.clamp(m+(k==='ArrowLeft'?-10:10),0,trasa.dl);stop=true;reset();
    }
    pokaz();
  },true);
  start();
  return {pomiar(raw,gra){
    const licz=gra && (!auto || !stop);
    if(licz && poprzednia && raw>0){
      const ms=raw*1000;
      if(ms>25)dlugie++;
      maks=Math.max(maks,ms);
    }
    poprzednia=licz;
  },krok(dt){
    if(auto && !P.spirit){auto=false;pokaz();}
    if(!auto){czas+=dt;if(czas>.5)pokaz();return false;}
    if(!stop){
      m=Math.min(trasa.dl,m+dt*predkosci[bieg]/3.6);
      if(m>=trasa.dl)stop=true;
    }
    ustaw();
    czas+=dt;
    if(czas>.15)pokaz();
    return true;
  }};
}
