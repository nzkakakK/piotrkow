// Dodatkowe pasma dla auta gracza. Nagrania i sterowanie turbiną zostają w silniki.js.
import {clamp,sstep} from '../core.js';
export function brzmienie(c,master,buf){
  const bus=c.createBiquadFilter(), out=c.createGain(), glosy=[];
  bus.type='lowpass';bus.Q.value=.4;out.gain.value=0;bus.connect(out).connect(master);
  function glos(typ,Q){
    const src=Q?c.createBufferSource():c.createOscillator(), gain=c.createGain();
    let f;
    if(Q){
      src.buffer=buf;src.loop=true;
      const filtr=c.createBiquadFilter();filtr.type=typ;filtr.Q.value=Q;
      src.connect(filtr).connect(gain);f=filtr.frequency;
    }else{
      src.type=typ;
      src.connect(gain);f=src.frequency;
    }
    gain.gain.value=0;gain.connect(bus);src.start();glosy.push(src);
    return (hz,v,czas=.045,dl=0)=>{
      const t=c.currentTime;
      f.setTargetAtTime(hz,t,.023);
      if(dl)gain.gain.cancelScheduledValues(t);
      gain.gain.setTargetAtTime(v,t,czas);
      if(dl)gain.gain.setTargetAtTime(0,t+.012,dl);
    };
  }
  const przekladnia=glos('sine'), hamulec=glos('bandpass',20), szum=glos('bandpass',1.2),
    ruch=glos('bandpass',1.6),stuk=glos('lowpass',1.6),klik=glos('bandpass',3);
  let blink=0,klucz='',aktywne=false;
  return {get liczba(){return glosy.length;},get aktywne(){return aktywne;},
    stop(){for(const src of glosy)src.stop(c.currentTime+.15);},
    update(s,o){
      if(!s){
        if(aktywne)out.gain.setTargetAtTime(0,c.currentTime,.022);
        aktywne=false;klucz='';return;
      }
      const kab=s.kab?1-s.otwarcie:0, v=clamp(s.v/35,0,1.35);
      const nowy=s.k!==klucz;klucz=s.k;aktywne=true;
      out.gain.setTargetAtTime(1-kab*(s.sti?.24:.42),c.currentTime,.048);
      bus.frequency.setTargetAtTime(9000-kab*(s.sti?6200:7200),c.currentTime,.065);
      przekladnia(180+v*760,Math.min(v,1)*(s.sti?.012:.004)*(.22+s.gaz)*(s.bieg?1:0));
      hamulec(1640+Math.min(s.v,12)*52,s.ham*sstep(.2,2,s.v)*(1-sstep(7,22,s.v))*.034);
      szum(o.loose?650:o.bruk?145:325,v*(.016+.021*o.wet+.042*s.otwarcie+.038*(o.loose||o.bruk)));
      if(s.ciach)ruch(740,.058,.005,.054);
      if(s.domkniecie)stuk(s.sti?168:121,s.kab?.24:.32,.004,.046);
      else if(s.stuk||s.zmiana)stuk(s.stuk?124:235,s.stuk?.31:s.sti?.14:.062,.003,.035);
      const b=s.L.l||s.L.r;
      if(!nowy&&b!==blink)klik((s.sti?1450:1070)*(b?1:.69),s.kab?.108:.038,.002,.013);
      blink=b;
    }};
}
