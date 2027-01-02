// Własna synteza R4. Dwa zapłony na obrót, bez opóźnień gałęzi boksera.
// Czasy w ms przy 2000 obr./min. Kolejność amplitud odpowiada 1–3–4–2.
const wersje={
  td150:{cyl:[1,.94,1.04,.97],czas:1.55,jitter:.22,pilot:.30,stuk:1740,wtrysk:.54,
    fala:[.35,.72,1,.59,.51,.28,.34,.18],tlumik:212,dolot:470,oddech:.065,wir:1920,tau:.28},
  td210:{cyl:[.98,1.02,1,.96],czas:2.1,jitter:.15,pilot:.18,stuk:1160,wtrysk:.33,
    fala:[.86,1,.42,.31,.14,.12,.17],tlumik:137,dolot:365,oddech:.14,wir:1450,tau:.16},
  eb160:{cyl:[1,.99,1.02,.98],czas:3.3,jitter:.10,stuk:2540,wtrysk:.095,
    fala:[.52,1,.43,.12,.17,.10],tlumik:264,dolot:750,oddech:.105,wir:2420,tau:.19},
  eb240:{cyl:[1,1.02,.98,.99],czas:2.7,jitter:.13,stuk:2130,wtrysk:.073,
    fala:[1,.35,.64,.34,.12,.17,.11],tlumik:158,dolot:440,oddech:.18,wir:1680,tau:.33},
  hev:{cyl:[1,1,.99,1],czas:4.7,jitter:.06,stuk:1320,wtrysk:.038,
    fala:[1,.22,.11,.08],tlumik:195,dolot:590,oddech:.038,wir:0,tau:.1}
};
const sat=x=>Math.min(1,Math.max(0,x));
const pamiec=new WeakMap();
function przebiegi(c,p){
  let bank=pamiec.get(c);
  if(!bank)pamiec.set(c,bank=new Map());
  if(bank.has(p))return bank.get(p);
  // 96 suwów pracy z rozrzutem dawki. Całkowita długość okresu jest stała.
  const sr=24000,N=360,len=96*N;
  const buf=()=>c.createBuffer(1,len,sr);
  const rura=buf(),blok=buf(),szum=buf();
  const a=rura.getChannelData(0),b=blok.getChannelData(0),s=szum.getChannelData(0);
  let seed=p.stuk;
  const los=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648-1);
  const wzor=new Float32Array(N);
  for(let i=0;i<N;i++){
    for(let k=0;k<p.fala.length;k++)
      wzor[i]+=p.fala[k]*Math.sin(2*Math.PI*i*(k+1)/N+.48*k*k);
  }
  // Krótkie paczki ciśnienia pobudzają stałe rezonanse bloku.
  // W dieslu przed dawką główną odzywa się wtrysk pilotujący.
  for(let j=0;j<96;j++){
    const sila=p.cyl[j%4]*(1+los()*(p.pilot?.13:.075));
    const przes=Math.round(p.jitter*24*los());
    const pilot=32+Math.round(5*los());
    for(let i=0;i<N;i++){
      s[j*N+i]=los();
      const n=(j*N+i+przes+len)%len;
      const t=i/(24*p.czas);
      const impuls=t*Math.exp(1-t);
      const igla=impuls*(.65*los()+.35*Math.cos(2*Math.PI*i/23));
      b[n]+=sila*igla;
      if(p.pilot)b[(n+len-pilot)%len]+=p.pilot*sila*igla;
      // Wygaszenie na granicy zdarzenia chroni przed trzaskiem fazy.
      a[n]+=wzor[i]*sila*Math.min(1,i/14,(N-i)/14);

    }
  }
  let energia=0;
  for(const x of a)energia+=x*x;
  const skala=.15/Math.sqrt(energia/len);
  for(let i=0;i<len;i++)a[i]*=skala;
  const wynik={rura,blok,szum};
  bank.set(p,wynik);
  return wynik;
}

export function rzedowyMK5(c,out,id,n,P,sp){
  const p=wersje[id],bit=id==='td210',hev=id==='hev',diesel=!!p.pilot;
  const {rura,blok,szum}=przebiegi(c,p);
  const start=c.currentTime+.004,zrodla=[];
  function zrodlo(buf){
    const s=c.createBufferSource();s.buffer=buf;s.loop=true;s.start(start);zrodla.push(s);return s;
  }
  function filtr(typ,hz,q){
    const f=c.createBiquadFilter();f.type=typ;f.frequency.value=hz;f.Q.value=q;return f;
  }
  function poziom(doCzego){
    const g=c.createGain();g.gain.value=0;g.connect(doCzego);return g;
  }
  const master=poziom(out),kabina=filtr('lowpass',8000,.58);
  kabina.connect(master);
  const wydech=zrodlo(rura),wtrysk=zrodlo(blok),powietrze=zrodlo(szum);
  const metal=filtr('bandpass',p.stuk,1.25),glowica=poziom(kabina);
  wtrysk.connect(metal).connect(glowica);
  const puszka=filtr('peaking',p.tlumik,1.05),wylot=filtr('lowpass',420,.56),spaliny=poziom(kabina);
  wydech.connect(puszka).connect(wylot).connect(spaliny);
  const dolot=filtr('bandpass',p.dolot,1.45),ssanie=poziom(kabina);
  // Szmer zaworów i ton sprężania wzbudzają wspólny rezonator dolotu.
  const zasysanie=poziom(dolot);
  powietrze.connect(zasysanie);wydech.connect(dolot).connect(ssanie);
  const wir=filtr('bandpass',p.wir||1000,7),swist=poziom(kabina);
  powietrze.connect(wir).connect(swist);
  const drugi=bit?filtr('bandpass',2800,4):null,drugiGlos=bit?poziom(kabina):null;
  if(bit)powietrze.connect(drugi).connect(drugiGlos);
  const kw=.7355*(sp.km||Number(sp.d?.match(/(\d+) KM/)?.[1])||0);
  const set=(param,v,t=.035)=>param.setTargetAtTime(v,c.currentTime,t);
  let boost=0,koniec=false;
  return {id,n,P,
    set(rpm,ob,glos,kab,v,odz,tc,o,dt){
      const w=sat(rpm/sp.red),okno=kab?1-(o.prezentacja?.otwarcie||0):0;
      const moc=kw&&Number.isFinite(o.nkw)?sat(o.nkw/(kw*Math.max(.2,w))):ob;
      const gaz=o.shift>.02?0:sat(hev?ob:.55*ob+.45*moc);
      const ciag=!!o.gear&&v>2&&ob<.04;
      // Delikatna, wspólna dla bloku i wydechu nierówność regulatora jałowego.
      const t=c.currentTime,drzenie=(1-sat((rpm-sp.idle)/560))*(diesel?.009:.004);
      const r=Math.max(.02,rpm/2000)*(1+drzenie*(Math.sin(14.7*t)+.55*Math.sin(23.1*t)));
      set(wydech.playbackRate,r,tc);set(wtrysk.playbackRate,r,tc);
      set(puszka.gain,(bit||id==='eb240'?3:1.2)+gaz*1.6);
      set(wylot.frequency,(hev?220:diesel?360:290)+(210+420*gaz)*w);
      set(spaliny.gain,(hev?.51:bit?.94:.78)*(.52+.28*w+.34*gaz));
      set(glowica.gain,p.wtrysk*(.94+.49*gaz-.34*w)*(ciag?.24:1)*(1-.66*okno));
      set(dolot.frequency,p.dolot*(.84+.37*w));
      set(zasysanie.gain,p.oddech*(.36+gaz+.68*w));
      set(ssanie.gain,(hev?.25:diesel?.42:.72)*(.14+.96*gaz+.27*w));
      const cel=p.wir&&glos?gaz*sat((w-.13)*(bit?5:3.4)):0;
      boost+=(cel-boost)*(1-Math.exp(-dt/(cel>boost?p.tau:.23)));
      const duza=bit?sat((w-.42)*3.4):0;
      set(wir.frequency,Math.max(100,p.wir*(.66+.78*boost+w*.35)));
      set(swist.gain,boost*(1-.63*duza)*(diesel?.125:.082));
      if(bit){
        set(drugi.frequency,2100+1150*duza);
        set(drugiGlos.gain,.145*duza*boost);
      }
      set(kabina.frequency,8400-7000*okno,.06);
      set(master.gain,glos*(hev?.88:1)*(1-.16*okno),.026);
    },
    stop(){
      if(koniec)return;
      koniec=true;set(master.gain,0,.022);
      for(const src of zrodla)src.stop(c.currentTime+.17);
      wydech.onended=()=>master.disconnect();
    }
  };
}
