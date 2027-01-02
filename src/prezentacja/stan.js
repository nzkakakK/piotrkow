// Jedna migawka na klatkę. Dane Car i Damage są tylko do odczytu.
import {DMG} from '../szkody.js';
import {clamp,damp,sstep} from '../core.js';
export const pilotaz = k => k === 'mondeo5' || k === 'wrxsti';
export function czytnik(){
  let auto, faza=0, bieg, kontakt, impuls=0, zamki=0;
  const s={strefy:new Float32Array(7), otwarcie:0, rysa:0};
  return (k,c,tryb,L,deszcz,dt)=>{
    if(!c || !pilotaz(k)){auto=null;return null;}
    const nowy=auto!==(c.dmg||c) || s.k!==k, d=c.dmg, f=c.fn?.v, silnik=!(c.zga||d?.zal);
    if(nowy){
      auto=c.dmg||c; s.k=k; s.sti=k==='wrxsti'; faza=impuls=0;
      s.strefy.fill(0); s.rysa=0; kontakt=0; bieg=c.gear;
    }
    s.dt=dt; s.kab=tryb===2; s.silnik=silnik; s.L=L;
    s.gaz=c.thr||0; s.ham=c.brk||0; s.rpm=c.rpm||0; s.red=c.sp.red||6500;
    s.v=c.speed||0; s.bieg=c.gear; s.zmiana=bieg!==c.gear;
    bieg=c.gear; impuls=s.zmiana?1:Math.max(0,impuls-dt*5);
    s.lewarek=Math.sin(Math.PI*impuls);
    const uchylone=(f?.drzwiL>0?1:0)|(f?.drzwiP>0?2:0)|(f?.maska>0?4:0)|(f?.bagaznik>0?8:0);
    s.domkniecie=!nowy&&!!(zamki&~uchylone);
    zamki=uchylone;
    s.otwarcie=Math.max(f?.drzwiL||0,f?.drzwiP||0,f?.szyby||0);
    s.lustra=sstep(0,1,f?.lustra||0);
    const reczne=!!c.fn?.c.wycieraczki;
    const ruch=silnik&&(reczne||deszcz>.025);
    const przed=faza;
    if(ruch||faza>0){
      faza+=dt*(.78+.65*clamp(deszcz||0,0,1));
      if(faza>=1) faza=ruch?faza%1:0;
    }
    s.ciach=(przed<.5&&faza>=.5)||(przed>=.5&&faza<.5);
    s.wycieranie=.5-.5*Math.cos(faza*Math.PI*2);
    const a=d?.a,b=d?.b,z=s.strefy;
    const tarcie=c.brzuch||0;
    s.stuk=tarcie>.15&&kontakt<=.15; kontakt=tarcie;
    if(!d||!DMG.mode){z.fill(0);s.rysa=0;}
    else {
      for(let i=0;i<4;i++) z[i]=damp(z[i],a[i],24,dt);
      z[4]=damp(z[4],Math.max(b[0],b[1]),24,dt);
      z[5]=damp(z[5],Math.max(b[2],b[3]),24,dt);
      z[6]=damp(z[6],d.dach||0,24,dt);
      s.rysa=Math.min(1,s.rysa+tarcie*Math.min(1,s.v/7)*dt*1.6);
    }
    s.szklo=clamp(Math.max(z[0],z[1],z[6]*2)*2.1-.16,0,1);
    return s;
  };
}
