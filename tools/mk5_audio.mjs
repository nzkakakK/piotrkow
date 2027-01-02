// sh tools/cienie.sh mk5_audio.mjs
// Odsłuch bez tła, skrzyni i opon. Ten sam punkt pracy dla pięciu wersji.
import {napedAudio,odmiana} from '../src/prezentacja/napedAudio.js';
import {wersja} from '../src/physics.js';
async function sprawdz(){
  const sr=48000,widma=[];
  for(let i=0;i<5;i++){
    const sp=wersja('mondeo5',i),id=odmiana('mondeo5',sp.d);
    const c=new OfflineAudioContext(1,sr*2,sr);
    const sil=napedAudio(c,c.destination,null,id,sp.snd,null,sp);
    sil.set(2400,.68,.8,false,0,0,.03,{gear:3,shift:0},.8);
    c.suspend(1.25).then(()=>{sil.stop();return c.resume();});
    const a=(await c.startRendering()).getChannelData(0);
    if(!a.every((x,j)=>Math.abs(x)<(j>sr*1.6?.0001:1)))throw Error(id+' poziom lub wyciszenie');
    // Względne amplitudy pierwszych ośmiu harmonicznych przy 80 zapłonach/s.
    const widmo=Array.from({length:8},(_,k)=>{
      let re=0,im=0;
      for(let j=sr/2;j<sr;j++){
        const f=2*Math.PI*80*(k+1)*j/sr;
        re+=a[j]*Math.cos(f);im+=a[j]*Math.sin(f);
      }
      return Math.hypot(re,im);
    });
    const norma=Math.hypot(...widmo);
    if(!(norma>10))throw Error(id+' brak sygnału');
    const w=widmo.map(x=>x/norma);
    for(const [n,b] of widma){
      if(Math.hypot(...w.map((x,j)=>x-b[j]))<.15)throw Error(id+' zbyt podobny do '+n);
    }
    widma.push([id,w]);
  }
  return widma.map(([id])=>id).join(' ');
}
window.koniecTestu=sprawdz().then(s=>document.body.textContent='OK '+s).catch(e=>document.body.textContent=e.stack);
