import {T,build,mat4} from '../core.js';
const pi=Math.PI;
const czern='#11161b',chrom='#bbc5cf',stal='#697580',szklo='#233648';

// Dodatki w układzie nadwozia. Przyłączone do bufora karoserii dziedziczą
// sterowanie materiałem, wycinanie paneli, instancjonowanie i odkształcenia.
export function detale(g,sti){
  const lista=[];
  const walec=(x,y,z,r,h,kol,kat=0,skala=1)=>{
    lista.push([new T.CylinderGeometry(r,r,h,32),mat4(x,y,z,0,kat,-pi/2,1,1,skala),kol,4]);
  };
  const pas=(punkty,r,k,cykl=false,n=28)=>{
    const tor=new T.CatmullRomCurve3(punkty.map(p=>new T.Vector3(...p)),cykl);
    lista.push([new T.TubeGeometry(tor,n,r,6,cykl),null,k,4]);
  };
  const owal=(x,y,z,r,skala,k,kat=0)=>{
    lista.push([new T.TorusGeometry(r,.004,6,36),mat4(x,y,z,0,pi/2+kat,0,skala,1,1),k,4]);
  };
  // Własny znak obu rodzin, bez kopiowania fabrycznych logotypów.
  const znak=(x,y,s)=>{
    walec(x,y,0,.035,.015,czern,0,2.25);
    walec(x+s*.009,y,0,.032,.006,'#143258',0,2.18);
    owal(x+s*.012,y,0,.033,2.17,chrom);
    const X=x+s*.016;
    if(sti){
      for(const z of [-.045,-.012,.025]){
        pas([[X,y+.009,z],[X,y-.009,z+.012],[X,y+.009,z+.024]],.0027,chrom,false,6);
      }
    }else{
      pas([[X,y-.005,-.05],[X,y+.011,-.022],[X,y-.009,0],[X,y+.008,.026],[X,y-.004,.048]],.0033,chrom,false,14);
    }
  };
  const profil=sti?[[0,.746],[.31,.745],[.376,.718],[.409,.69],[.352,.584],[.298,.559],[0,.559]]:
    [[0,.77],[.327,.759],[.402,.736],[.503,.658],[.441,.585],[.383,.571],[0,.569]];
  const front=(z,y)=>sti?2.283-.448*z*z-.27*(y-.56):2.447-.248*z*z-.17*(y-.56);
  const ramka=[...profil,...profil.slice(1,-1).reverse().map(([z,y])=>[-z,y])].map(([z,y])=>[front(z,y),y,z]);
  pas(ramka,sti?.009:.011,sti?'#586573':chrom,true,78);
  if(!sti){
    for(let i=0;i<5;i++){
      const y=.595+i*.035,w=[.43,.47,.487,.455,.403][i];
      const punkty=[];
      for(let j=-5;j<=5;j++){
        const z=w*j/5;
        punkty.push([front(z,y)-.006,y+.008*z*z,z]);
      }
      pas(punkty,.0057,chrom,false,24);
    }
  }else{
    // Wzmocnienie i rozdzielone poziome żaluzje pod wlotem intercoolera.
    for(const y of [.603,.637,.672,.706]){
      const w=y<.62?.34:.38;
      pas([-w,-.18,0,.18,w].map(z=>[front(z,y)-.013,y,z]),.0045,'#323943',false,14);
    }
    for(let i=0;i<3;i++){
      const z=-.27+i*.019;
      pas([[2.243,.608,z],[2.248,.638,z-.013]],.0058,'#ca2034',false,3);
    }
  }
  znak(sti?2.273:2.437,sti?.655:.674,1);
  znak(sti?-2.135:-2.388,sti?.949:.965,-1);
  for(const a of [-1,1]){
    const x=sti?2.097:2.257,y=sti?.382:.39,z=a*(sti?.674:.622);
    const kat=-a*(sti?.31:.44);
    const opt=(d,r,h,k)=>walec(x+d*Math.cos(kat),y,z-d*Math.sin(kat),r,h,k,kat);
    opt(-.024,.059,.069,czern);
    opt(.011,.047,.009,stal);
    opt(.016,.039,.006,szklo);
    owal(x+.018,y,z-.018*Math.sin(kat),.042,1,chrom,kat);
    opt(.02,.021,.005,'#a4bacc');
    opt(.023,.011,.003,'#f4f4e3');
    if(sti){
      for(const h of [.481,.515]){
        pas([[2.168,h,.606*a],[2.119,h,.681*a],[2.077,h,.749*a]],.005,stal,false,10);
      }
    }else{
      pas([[2.348,.345,.501*a],[2.277,.341,.622*a],[2.186,.348,.74*a],[2.176,.383,.761*a]],.0055,chrom,false,18);
    }
    // Wyprofilowana wykładzina nadkola, za oponą i pod błotnikiem.
    for(const os of (sti?[1.364,-1.291]:[1.478,-1.338])){
      const r=sti?.395:.392,h=sti?.366:.336;
      const wykladzina=new T.CylinderGeometry(r,r,sti?.338:.37,36,1,true,-.19,pi+.38);
      wykladzina.rotateX(-pi/2);
      // Oś cylindra po obrocie pokrywa się z osią piasty, normalne do środka.
      const idx=wykladzina.index.array;
      for(let j=0;j<idx.length;j+=3){const q=idx[j];idx[j]=idx[j+1];idx[j+1]=q;}
      const n=wykladzina.attributes.normal.array;
      for(let j=0;j<n.length;j++)n[j]*=-1;
      wykladzina.rotateZ(pi/2);
      lista.push([wykladzina,mat4(os,h,a*.681),'#111318',3]);
      lista.push([new T.CircleGeometry(r,36,-.17,pi+.34),mat4(os,h,a*.556,0,a<0?pi:0,0),'#0c0d0e',3]);
    }
    // Zawinięta krawędź końcówki i czerniona tuleja wewnątrz.
    for(const z0 of sti?[.475,.588]:[.602]){
      const X=sti?-2.273:-2.338, Y=sti?.365:.352, R=sti?.05:.049;
      const ks=sti?1:1.55;
      walec(X+.096,Y,z0*a,R+.009,.132,czern,0,ks);
      walec(X+.023,Y,z0*a,R,.045,stal,0,ks);
      walec(X-.002,Y,z0*a,R-.006,.008,'#030406',0,ks);
      owal(X-.006,Y,z0*a,R-.003,ks,chrom);
    }
  }
  const geo=build(lista),attr=geo.attributes,pos=attr.position.array,norm=attr.normal.array,col=attr.aCol.array;
  const n=attr.position.count,baza=g.A.length;
  const dolacz=(a,b)=>{const c=new Float32Array(a.length+b.length);c.set(a);c.set(b,a.length);return c;};
  const I=new Uint32Array(g.I.length+geo.index.count);
  I.set(g.I);
  for(let i=0;i<geo.index.count;i++)I[i+g.I.length]=geo.index.array[i]+baza;
  const A=new Float32Array(n);
  for(let i=0;i<n;i++){
    A[i]=col[i*4]<.028?3:4;
    col[i*4+3]=0;
  }
  return {P:dolacz(g.P,pos),N:dolacz(g.N,norm),U:dolacz(g.U,new Float32Array(n*2)),C:dolacz(g.C,col),A:dolacz(g.A,A),I};
}

// Przekrój dokładki prowadzony wzdłuż zderzaka, w lokalnej ramie odłamka.
export function spojler(sti){
  const droga=new T.CatmullRomCurve3((sti?
    [[-.312,.026,-.805],[-.103,.012,-.735],[.062,.01,-.53],[.105,0,-.331],[.11,0,0]]:
    [[-.277,.024,-.803],[-.06,.02,-.702],[.08,.012,-.488],[.095,0,-.33],[.107,0,0]]
  ).map(v=>new T.Vector3(...v)));
  const p=Array.from({length:24},(_,i)=>droga.getPoint(i/24));
  const curve=new T.CatmullRomCurve3([...p,droga.getPoint(1),...p.slice().reverse().map(v=>new T.Vector3(v.x,v.y,-v.z))]);
  const list=[];
  for(const [dy,r,k] of [[0,.031,'#171c23'],[.004,.0038,sti?'#a50f28':'#87939d']]){
    const g=new T.TubeGeometry(curve,48,r,8);
    if(!dy)g.scale(1,.48,1);
    list.push([g,mat4(dy?.03:0,dy,0),k]);
  }
  return list;
}

// W pliku Fusion część bieżnika została wyeksportowana razem z karoserią.
// W STI został drugi zacisk i niskopoligonowe końcówki. Ukrywanie koła przy
// skręcie ich nie usunie. Porównujemy trójkąty z obrysem starego sprzętu.
export function oczysc(g,sti,osie,koncowki){
  const {P,A,I}=g, w=new Uint8Array(A.length);
  for(let i=0;i<A.length;i++){
    const x=P[3*i],y=P[3*i+1],z=Math.abs(P[3*i+2]);
    if(A[i]===3&&z>.558){
      const dx=x-osie[x>0?0:1],dy=y-osie[2];
      if(dx*dx+dy*dy<(sti?.285**2:.373**2))w[i]=x>0?1:2;
    }
    if(sti&&koncowki&&A[i]===4&&x< -2.02&&z>.396&&y<.428)w[i]=3;
  }
  let pos=0;
  for(let j=0;j<I.length;j+=3){
    const a=I[j],b=I[j+1],c=I[j+2];
    if(w[a]&&w[a]===w[b]&&w[a]===w[c])continue;
    // Wąsy ze starego bieżnika MK5 miały trzeci wierzchołek aż na podszybiu.
    if(!sti&&A[a]===3&&(w[a]||w[b]||w[c])){
      const lo=Math.min(P[3*a+1],P[3*b+1],P[3*c+1]);
      const hi=Math.max(P[3*a+1],P[3*b+1],P[3*c+1]);
      if(lo<.16&&hi>.95)continue;
    }
    I[pos++]=a;I[pos++]=b;I[pos++]=c;
  }
  g.I=I.subarray(0,pos);
}
