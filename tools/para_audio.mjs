import {createSilniki} from '../src/silniki.js';
import {brzmienie} from '../src/prezentacja/brzmienie.js';
import {SPECS} from '../src/physics.js';
import {rng} from '../src/core.js';

window.probaAudio=async k=>{
  const sr=44100,c=new OfflineAudioContext(1,sr*6,sr),bus=c.createGain();
  bus.gain.value=.7;bus.connect(c.destination);
  const sil=createSilniki(c,bus),sp=SPECS[k],sti=k==='wrxsti',bank=sti?'turbo':'diesel';
  await sil.gotowe;
  for(let i=0;i<200&&!sil.bank(bank);i++)await new Promise(r=>setTimeout(r,50));
  if(!sil.bank(bank))throw Error('Brak nagrania '+bank);
  const szum=c.createBuffer(1,sr,sr),p=szum.getChannelData(0),los=rng(14);
  for(let i=0;i<p.length;i++)p[i]=los()*2-1;
  const pak=brzmienie(c,bus,szum),bledy=[];
  if(pak.liczba!==6)throw Error('Budżet głosów');
  for(let i=0;i<180;i++){
    const t=i/30;
    c.suspend(t+.001).then(()=>{
      try{
        const gear=t<2.8?2:3,v=Math.min(32,6+t*5),kab=t>4.5;
        const gaz=t<.55?.09:t<2.73?.94:t<3?0:t<4.2?.86:.02;
        const rpm=sp.idle+(sp.red-sp.idle)*(t<.55?.07:t<2.8?.07+(t-.55)*.34:t<4.2?.49+(t-2.8)*.21:.78-(t-4.2)*.28);
        const o={typ:k,sp,rpm,t,gear,speed:v,thr:gaz,engine:true,gotowa:true,shift:t>2.76&&t<2.96?.13:0,
          tryb:1,kab,skid:0,wet:0,bruk:0,loose:0,horn:0,farHorn:0,wstecz:0,roz:0,ev:false,ice:0,ekw:0,yaw:0};
        sil.update(o,1/30);
        pak.update({k,sti,kab,otwarcie:0,v,gaz,bieg:gear,ham:t>5?.44:0,zmiana:i===84,L:{l:t>5&&t<5.4?1:0,r:0}},o);
      }catch(e){bledy.push(String(e));}finally{c.resume();}
    });
  }
  const b=await c.startRendering(),a=b.getChannelData(0);
  let peak=0,rms=0;
  for(const x of a){peak=Math.max(peak,Math.abs(x));rms+=x*x;}
  rms=Math.sqrt(rms/a.length);
  if(bledy.length||!(rms>.002&&peak<1))throw Error(k+' '+bledy[0]+' '+peak+' '+rms);
  console.log(k,'peak',peak,'RMS',rms);
  const pcm=Int16Array.from(a,x=>Math.round(x*32767)),u=new Uint8Array(pcm.buffer);
  let ret='';
  for(let i=0;i<u.length;i+=8192)ret+=String.fromCharCode(...u.subarray(i,i+8192));
  return btoa(ret);
};
