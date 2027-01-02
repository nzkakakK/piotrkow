import { nagranie, odmiana } from './nagrania.js';

const opis={
  td150:'Równy rytm wtrysku i niski szum turbiny',
  td210:'Głębszy wydech i dwustopniowe doładowanie',
  eb160:'Lekki dolot i krótki upust',
  eb240:'Pełniejszy bas i mocny dolot pod obciążeniem',
  hev:'Spokojny silnik spalinowy hybrydy',
  ej25:'Pulsujący bas kolektora o nierównej długości',
  s208:'Ostry dolot i szybka reakcja turbiny',
  s54:'Wysokoobrotowa rzędowa szóstka z sześcioma przepustnicami',
  csl:'Ostrzejszy dolot i otwarty wydech',
  p60:'Widlasta ósemka z wyścigowej wersji',
  jz:'Rzędowa szóstka i narastający świst dwóch turbin',
  jzj:'Szybsza reakcja turbin i łagodniejsza góra',
  jzna:'Gładka wolnossąca szóstka',
  s14:'Wysokoobrotowa czwórka z czterema przepustnicami',s14e:'Większa pojemność i ostrzejszy dolot',b16:'Lekka, chętnie kręcąca się czwórka',b18:'Pełniejszy dół tej samej rodziny',b16m:'Zwyczajny, wyciszony silnik 16V',
  b6t:'Chłodzony powietrzem bokser z jedną dużą turbiną',b6w:'Mocniejszy bokser i głośniejszy wydech',v10:'Wysoko wkręcająca się widlasta dziesiątka',v10p:'Mocniejsza dziesiątka z otwartym wydechem',m52:'Gładka rzędowa szóstka',v6:'Spokojna widlasta szóstka',m157:'Basowa ósemka z dwiema turbinami',
  m133:'Twarda turbodoładowana czwórka i głośny upust',t20:'Dwulitrowe turbo z wyraźnym świstem',t18:'Miękkie, wczesne doładowanie',r13:'Wankel: gęste pulsy i dwie turbiny',r13j:'Mocniejszy Wankel z Japonii',tdi:'Twardy klekot starszego diesla',cdi:'Nowszy diesel common rail',
  fa20:'Równy rytm wydechu i krótszy upust'
};
let stop;
export function zakonczOdsluch(){stop?.();}
export function przyciskSilnika(bud,typ,sp,dzwiek){
  zakonczOdsluch();
  const id=odmiana(typ,sp.d);
  if(!id)return;
  const btn=document.createElement('button'),tekst=document.createElement('small');
  btn.type='button';btn.className='odsluch';
  const reset=()=>{
    btn.textContent='▶  Posłuchaj silnika';
    tekst.textContent=opis[id];
  };
  reset();bud.append(btn,tekst);
  btn.onclick=()=>{
    if(stop){stop();return;}
    const audio=dzwiek();
    if(!audio?.on){tekst.textContent='Włącz dźwięk gry, żeby posłuchać silnika.';return;}
    audio.init();audio.pause(true);
    const c=audio.c;
    if(!c){tekst.textContent='Brak obsługi Web Audio.';return;}
    // Osobne wyjście do ogranicznika, żeby w pauzie nie włączać miasta.
    const bank=audio.bank,sil=bank&&nagranie(c,audio.odsluch,audio.szum,id,sp.snd,null,sp,bank);
    if(!sil){tekst.textContent='Wczytuję nagranie…';setTimeout(()=>btn.isConnected&&!stop&&btn.onclick(),350);return;}
    let klatka,start=c.currentTime,last=start;
    stop=()=>{
      cancelAnimationFrame(klatka);sil.stop();reset();stop=null;
    };
    function krok(){
      const t=c.currentTime-start,dt=Math.min(.1,c.currentTime-last);
      last=c.currentTime;
      if(t>5.6||document.hidden||!btn.isConnected||!btn.getClientRects().length||!audio.on){stop();return;}
      const u=Math.min(1,Math.max(0,(t-1)/2.45));
      const rpm=sp.idle+(.85*sp.red-sp.idle)*u*Math.exp(-Math.max(0,t-3.45)*1.62);
      const gaz=t<1?.028:t<3.45?.78:0;
      sil.set(rpm,gaz,.49,false,0,0,.03,{gear:0,shift:0},dt);

      tekst.textContent=(t<1?'Bieg jałowy':gaz?'Gaz':'Odpuszczenie')+' · '+Math.round(rpm)+' obr./min';
      klatka=requestAnimationFrame(krok);
    }
    btn.textContent='■  Zatrzymaj odsłuch';
    krok();
  };
}
