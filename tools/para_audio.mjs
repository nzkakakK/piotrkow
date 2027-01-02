import {createSilniki} from '../src/silniki.js';
import {brzmienie} from '../src/prezentacja/brzmienie.js';
import {Car,wersja} from '../src/physics.js';
import {rng} from '../src/core.js';

window.probaAudio=async (k,iwer=0)=>{
  const sr=44100,c=new OfflineAudioContext(1,sr*10,sr),bus=c.createGain();
  bus.gain.value=.7;bus.connect(c.destination);
  const sil=createSilniki(c,bus),sp=wersja(k,iwer),sti=k==='wrxsti';
  await sil.gotowe;
  const szum=c.createBuffer(1,sr,sr),p=szum.getChannelData(0),los=rng(14);
  for(let i=0;i<p.length;i++)p[i]=los()*2-1;
  const pak=brzmienie(c,bus,szum),bledy=[];
  if(pak.liczba!==6)throw Error('Budżet głosów');
  const auto=new Car(sp,{surface:()=>0,height:()=>0,grade:()=>0,query:(x,z,r,q)=>{q.length=0;return q;}});
  auto.place(0,0,0,0);
  let bieg=auto.gear,zmiany=0,szczyt=0;
  for(let i=0;i<300;i++){
    const t=i/30;
    c.suspend(t+.001).then(()=>{
      try{
        const gaz=t<1||t>7.5?0:1,ham=t<1?1:t>9?.42:0;
        for(let j=0;j<2;j++)auto.update(1/60,{thr:gaz,brk:ham,st:0,hb:0,analog:true},0,0);
        const {gear,rpm,thr,speed:v,nkw,shift,skid,hy}=auto,kab=t>=8;
        const zmiana=bieg!==gear;bieg=gear;
        if(zmiana)zmiany++;
        szczyt=Math.max(szczyt,rpm);
        const o={typ:k,sp,rpm,t,gear,speed:v,thr,engine:!(hy?.ev&&rpm<500),gotowa:true,shift,
          tryb:1,kab,skid,wet:0,bruk:0,loose:0,horn:0,farHorn:0,wstecz:0,roz:0,
          ev:!!hy?.ev,ice:hy?.ice||0,nkw,ekw:auto.ekw||0,yaw:0};
        sil.update(o,1/30);
        pak.update({k,sti,kab,otwarcie:0,v,gaz:thr,bieg,ham,zmiana,L:{l:0,r:0}},o);
      }catch(e){bledy.push(String(e));}finally{c.resume();}
    });
  }
  const b=await c.startRendering(),a=b.getChannelData(0);
  let peak=0,rms=0;
  for(const x of a){peak=Math.max(peak,Math.abs(x));rms+=x*x;}
  rms=Math.sqrt(rms/a.length);
  if(bledy.length||!(rms>.002&&peak<1))throw Error(k+' '+bledy[0]+' '+peak+' '+rms);
  if(!sil.stan().barwa || !(szczyt>sp.idle+500))throw Error('Brak profilu '+sp.d);
  console.log(k,sp.d,sil.stan().barwa,zmiany,Math.round(szczyt),'peak',peak,'RMS',rms);
  const pcm=Int16Array.from(a,x=>Math.round(x*32767)),u=new Uint8Array(pcm.buffer);
  let ret='';
  for(let i=0;i<u.length;i+=8192)ret+=String.fromCharCode(...u.subarray(i,i+8192));
  return btoa(ret);
};
