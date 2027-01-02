// Jedna próbka zachmurzenia nad miastem, bez odczytu pikseli z GPU.
// Ta sama tekstura, kierunek, wiatr i skale co w CHMURY w sky.js.
import { T, U, lerp, sstep, damp } from './core.js';

function szum(x, y) {
  const {data, width:n} = U.uNz.value.image;
  const u=x*n/32-.5, v=y*n/32-.5;
  const i=Math.floor(u), j=Math.floor(v), maska=n-1;
  const a=(i&maska)*4, b=((i+1)&maska)*4, p=(j&maska)*n*4, q=((j+1)&maska)*n*4;
  return lerp(lerp(data[p+a],data[p+b],u-i),lerp(data[q+a],data[q+b],u-i),v-j)/255;
}

export function zasloniecie(slonce,t,cl,ov,pr) {
  if(slonce.y<=0) return 0;
  let x=slonce.x/(slonce.y+.13)*1.15+t*.006, y=slonce.z/(slonce.y+.13)*1.15+t*.002;
  const dx=szum(x*1.7,y*1.7)-.5, dy=szum(x*1.7+11,y*1.7+11)-.5;
  x+=dx*.5; y+=dy*.5;
  const gestosc=.5*szum(x,y)+.27*szum(x*2.7+5,y*2.7+5)+.15*szum(x*7.1+9,y*7.1+9)+.08*szum(x*17+2,y*17+2);
  const prog=lerp(.60,.30,cl);
  const warstwa=.94*sstep(prog,prog+lerp(.20,.34,cl),gestosc)*sstep(0,.16,slonce.y);
  if(!pr || slonce.y<=.012) return warstwa;
  let al=0;
  for(let i=0;i<7;i++){
    const h=i/6, skala=(.62+h*.16)/(slonce.y+.045);
    const a=slonce.x*skala+t*.004+3, b=slonce.z*skala+t*.0015+3;
    const g=.62*szum(a*.9+7,b*.9+7)+.26*szum(a*3.1+2,b*3.1+2)+.12*szum(a*9+5,b*9+5);
    const th=.545-.12*cl+h*h*.17;
    al+=(1-al)*.62*sstep(th,th+.05,g);
  }
  return warstwa+(1-warstwa)*sstep(.012,.10,slonce.y)*al*pr*(1-.8*ov);
}

// Przy zmianie położenia zachowujemy siatkę poprzedniej klatki. Obrót
// światła następuje wokół ostatniego środka mapy, blisko obserwatora.
const prawo=new T.Vector3(), gora=new T.Vector3(), przesuniecie=new T.Vector3();
export function ustawCien(lampa, kierunek, punkt, krok, dystans) {
  prawo.set(kierunek.z,0,-kierunek.x).normalize();
  gora.crossVectors(kierunek,prawo);
  const cel=lampa.target.position;
  przesuniecie.subVectors(punkt,cel);
  cel.addScaledVector(prawo,Math.round(przesuniecie.dot(prawo)/krok)*krok)
     .addScaledVector(gora,Math.round(przesuniecie.dot(gora)/krok)*krok)
     .addScaledVector(kierunek,przesuniecie.dot(kierunek));
  lampa.position.copy(cel).addScaledVector(kierunek,dystans);
  lampa.target.updateMatrixWorld();
  lampa.updateMatrixWorld();
}

const ksiezyc=new T.Vector3(-.45,.5,.55).normalize();
const srebro=new T.Color(0x9db4e0);
const biel=new T.Color().setRGB(.82,.86,.92);
const snieg=new T.Color().setRGB(.72,.79,.87);

export function modelSwiatla(sun,hemi,u,S,Q) {
  const odblask=new T.Color(), poprzedni=new T.Vector3();
  let chmura=0;
  return function aktualizuj(dt,el,si,amb,sc,sh,ov,night,L) {
    const d=u.sun.value, pr=U.uPr.value;
    const pokrycie=zasloniecie(d,u.t.value,S.w.cl,ov,pr);
    // Zmiękczenie brzegu chmury. Po ręcznej zmianie godziny bez zalegania starego światła.
    chmura=dt<=0 || d.dot(poprzedni)<.995 ? pokrycie : damp(chmura,pokrycie,1.35,dt);
    poprzedni.copy(d);
    // Przy horyzoncie jedna próbka obejmuje coraz dłuższy odcinek warstwy.
    // Nie przenosimy drobnych luk w odległych chmurach na jasność całego miasta.
    const zaslona=chmura*(1-ov)*sstep(0,.30,d.y);
    // Gdy słońce schodzi pod horyzont, pozostaje łuna, potem wschodzi księżyc.
    // Jedna mapa kierunkowa. Zmiana kierunku tylko przy zerowej energii.
    const dzien=si*sstep(0,2.4,el)*(1-.94*ov)*(1-.41*zaslona);
    const noc=.75*sstep(-2,-9,el)*(1-.8*ov);
    const kierunek=U.uSun.value.copy(el>=0 ? d : ksiezyc);
    sun.intensity=dzien+noc;
    sun.color.copy(el>=0 ? sc : srebro);
    U.uSunC.value.copy(sun.color).multiplyScalar(sun.intensity);
    U.uGlow.value.copy(sc).multiplyScalar(.34*(1-ov)*Math.min(1,si)*sstep(0,1.2,el)*(1-.68*zaslona));

    // Światło rozproszone zachowuje barwę nieba. Część energii zatrzymanej
    // przez chmury wraca jako szerokie, neutralniejsze światło z góry.
    const odbicie=zaslona*sstep(1,15,el);
    const jasnosc=amb*(Q.post ? 1.36+night*1.5 : 1+night*.15)*(1-.30*pr*(1-night));
    hemi.intensity=jasnosc*(1+ov*.35*(1-night)+.16*odbicie)+S.flash*2;
    hemi.color.copy(sh).lerp(u.top.value,.18*(1-ov)*(1-night))
      .lerp(biel,(ov*.7+.21*odbicie)*(1-night));
    // Spód karoserii i dolne partie elewacji dostają odbicie od gruntu.
    // Sucha nawierzchnia ociepla półcień, mokra odbija mniej rozproszonego światła.
    const grunt=(1-night)*(1-ov);
    odblask.setRGB(.86*L,.79*L,.70*L);
    hemi.groundColor.copy(u.haze.value).lerp(odblask,.28*grunt)
      .lerp(sc,.075*grunt*sstep(0,10,el)*(1-sstep(10,32,el)))
      .multiplyScalar((Q.post ? .60 : .55)*(1-.23*S.wet))
      .lerp(snieg,.48*S.snow*(1-night)*sstep(-3,12,el));
    return kierunek;
  };
}
