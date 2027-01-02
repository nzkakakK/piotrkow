// Tylko odsłuch silnika prowadzonego auta. Okres przebiegu to 720° wału.
// Przesunięcia impulsów wydechu modelują drogę przez kolektor, nie zapłon.
// [rezonans tłumików, dolot, blok, ostrość impulsu, opóźnienie gałęzi,
//  poziom mechaniki, poziom wydechu, turbo, narastanie, upust, czas upustu]
const strojenie={
  td150:[127,490,1630,.215,.008,.38,.49,1680,4.6,.035,.18],
  td210:[111,615,1960,.176,.013,.32,.61,1380,6.8,.048,.22],
  eb160:[162,760,1160,.202,.005,.14,.56,2110,5.5,.085,.20],
  eb240:[132,635,955,.147,.012,.16,.71,1720,4.3,.12,.27],
  hev:[153,510,1190,.264,.003,.11,.46,0,0,0,.1],
  ej25:[96,415,795,.136,.092,.19,.82,1310,3.8,.19,.32],
  s208:[137,805,1040,.104,.012,.21,.76,1950,5.2,.22,.25],
  fa20:[120,570,910,.166,.019,.16,.66,1550,6.1,.14,.24]
};
export function odmiana(typ,opis){
  if(typ==='mondeo5')return /hybryda/.test(opis)?'hev':/Biturbo/i.test(opis)?'td210':
    /TDCi/.test(opis)?'td150':/1\.5/.test(opis)?'eb160':'eb240';
  if(typ==='wrxsti')return /S208/.test(opis)?'s208':/2\.5/.test(opis)?'ej25':'fa20';
}
const sat=x=>Math.min(1,Math.max(0,x));
function fala(c,ost,delta,akcent){
  const re=new Float32Array(81),im=new Float32Array(81);
  // Cztery impulsy o różnych amplitudach, zamknięte w jednym okresie.
  // PeriodicWave wybiera tablicę harmonicznych odpowiednią dla częstotliwości.
  for(let i=1;i<re.length;i++)for(let j=0;j<4;j++){
    const faza=2*Math.PI*i*(j*.25+(j===1||j===2?delta:0));
    const a=akcent[j]*Math.exp(-ost*i*.52)*Math.min(1,i*.58);
    re[i]+=a*Math.cos(faza);im[i]-=a*Math.sin(faza);
  }
  return c.createPeriodicWave(re,im);
}
export function napedAudio(c,out,szum,id,n,P,sp){
  const [bas,wlot,blok,ost,delta,mechanika,wydech,turbo,wzrost,syk,czas]=strojenie[id];
  const diesel=id.startsWith('td'),sport=n==='b4',bit=id==='td210';
  const kw=.7355*(sp.km || Number(sp.d?.match(/(\d+) KM/)?.[1]) || 0);
  const zrodla=[], t0=c.currentTime+.004;
  function filtr(typ,f,q=1,g=0){
    const b=c.createBiquadFilter();b.type=typ;b.frequency.value=f;b.Q.value=q;b.gain.value=g;return b;
  }
  function gain(v=0){const g=c.createGain();g.gain.value=v;return g;}
  const gl=gain(),kabina=filtr('lowpass',8200,.52),korpus=filtr('peaking',bas,1.8,3);
  korpus.connect(kabina).connect(gl).connect(out);
  function ton(w){
    const o=c.createOscillator();if(w)o.setPeriodicWave(w);
    o.start(t0);zrodla.push(o);return o;
  }
  const rura=ton(fala(c,ost,delta,[1,.86,.97,.92]));
  const ssanie=ton(fala(c,ost*.68,.003,[.82,1,.95,.9]));
  const tlumik=filtr('lowpass',400,.65),dolot=filtr('bandpass',wlot,1.2);
  const a=gain(),b=gain(),d=gain(),e=gain(),h=gain();
  rura.connect(tlumik).connect(a).connect(korpus);
  ssanie.connect(dolot).connect(b).connect(korpus);
  // Ten sam szum zasila osobne pasma wtrysku, przepływu i zaworu.
  const sz=c.createBufferSource();sz.buffer=szum;sz.loop=true;sz.start(t0);zrodla.push(sz);
  const puls=ton(fala(c,diesel?.055:.18,0,[1,.92,.89,.97])),mod=gain(diesel?1.7:1.1);
  const bramka=gain(.28),metal=filtr('bandpass',blok,diesel?1.9:1.05);
  puls.connect(mod).connect(bramka.gain);sz.connect(bramka).connect(metal).connect(d).connect(kabina);
  const przeplyw=filtr('bandpass',wlot,.75),upust=filtr('bandpass',turbo||1000,1.7);
  sz.connect(przeplyw).connect(e).connect(kabina);sz.connect(upust).connect(h).connect(kabina);
  const gwizd=ton(),turbina=gain();
  gwizd.connect(turbina).connect(kabina);
  let cisnienie=0,staryGaz=0,staraZmiana=false,koniec=false;
  const set=(p,x,t=.035)=>p.setTargetAtTime(x,c.currentTime,t);
  return {n,P,id,
    set(rpm,ob,glos,kab,v,odz,tc,o,dt){
      const w=sat(rpm/sp.red),zmiana=o.shift>.02;
      const nierownosc=(diesel?.009:.004)*(1-sat(w*2.9));
      const f=rpm/120*(1+nierownosc*(Math.sin(c.currentTime*17.9)+.53*Math.sin(c.currentTime*29.21)));
      const obc=Number.isFinite(o.nkw)&&kw>0?sat(o.nkw/(kw*Math.max(.2,w))):ob;
      const gaz=zmiana?0:sat(sp.hyb?ob:ob*.52+obc*.48);
      const ham=!zmiana&&o.gear&&v>2?(1-sat(ob*10))*w:0;
      const okno=kab?1-(o.prezentacja?.otwarcie||0):0;
      set(rura.frequency,f,tc);set(ssanie.frequency,f,tc);set(puls.frequency,f,tc);
      set(tlumik.frequency,bas*2.35+w*(sport?1020:560)+gaz*920);
      set(a.gain,wydech*(.46+.47*gaz+.18*ham));
      set(dolot.frequency,wlot*(.67+w*.74));set(b.gain,.08+.64*gaz+.14*ham);
      set(metal.frequency,blok*(.91+.26*w));
      set(d.gain,mechanika*(.69+.38*gaz-.34*w));
      // Wersja dwustopniowa ma drugi rezonans w górze zakresu.
      const drugi=bit?sat((w-.44)*4):0;
      set(przeplyw.frequency,wlot*(.66+w)+cisnienie*(1050+drugi*850));
      set(e.gain,.024+.17*gaz*w+(.085+drugi*.052)*cisnienie+.065*ham);
      set(kabina.frequency,8500-okno*(sport?6090:6890),.065);
      set(korpus.gain,2+1.5*gaz+okno*1.35);
      set(gl.gain,glos*(sport?1.04:.99)*(.74+.22*w+.17*gaz),.028);
      const cel=turbo&&glos?gaz*sat((w-.16)*3.1):0;
      if(glos&&cisnienie>.3 && (staryGaz-gaz>.29||zmiana&&!staraZmiana)){
        const t=c.currentTime;
        h.gain.cancelScheduledValues(t);set(h.gain,syk*cisnienie,.006);
        h.gain.setTargetAtTime(0,t+.021,czas*.36);
        set(upust.frequency,turbo*1.36,.008);
        upust.frequency.setTargetAtTime(turbo*.52,t+.025,czas*.52);
      }
      cisnienie+=(cel-cisnienie)*(1-Math.exp(-dt*(cel>cisnienie?wzrost:8)));
      staryGaz=gaz;staraZmiana=zmiana;
      // Doładowanie ma wpływ jedynie na miks. Stan napędu pochodzi z gry.
      set(gwizd.frequency,turbo*(.64+cisnienie*1.16-drugi*.21),.054);
      set(turbina.gain,cisnienie**1.6*(sport?.015:.008),.045);
    },
    stop(){if(koniec)return;koniec=true;set(gl.gain,0,.026);
      for(const src of zrodla)src.stop(c.currentTime+.2);
      rura.onended=()=>gl.disconnect();}
  };
}
