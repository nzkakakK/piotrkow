import {T,build,mat4,colMat,canvas,tex,clamp,rng,U} from '../core.js';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const pi=Math.PI, stal='#aeb8bf', guma='#181a20', skora='#292c33';
const kolor=(s)=>s.sti?'#ff4640':'#59d6ff';
const kat=u=>-2.27+4.54*u;
function ekran(g,x,y,z,w,h,obraz){
  const mapa=tex(obraz,{clamp:true,an:4});
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:mapa,toneMapped:false}));
  m.position.set(x,y,z); m.rotation.y=-pi/2; g.add(m);
  return m;
}
function skale(s,maks){
  const a=canvas(1024,384), p=a.getContext('2d');
  p.fillStyle='#080d14';p.fillRect(0,0,a.width,a.height);
  p.textAlign='center'; p.textBaseline='middle';
  for(let i=0;i<2;i++){
    const x=i?820:204, y=195, n=i?14:maks;
    const ring=(r,k,w,u=0,v=1)=>{
      p.beginPath();p.strokeStyle=k;p.lineWidth=w;p.arc(x,y,r,kat(u)-pi/2,kat(v)-pi/2);p.stroke();
    };
    const gr=p.createRadialGradient(x,y,0,x,y,185);
    gr.addColorStop(0,'#090e15');gr.addColorStop(1,s.sti?'#36151a':'#122735');
    p.fillStyle=gr;p.beginPath();p.arc(x,y,184,0,2*pi);p.fill();
    ring(181,'#83909b',4);ring(169,kolor(s),4);
    if(!i)ring(161,'#fc392e',12,s.red/(1000*maks));
    for(let j=0;j<=n*5;j++){
      const t=kat(j/(5*n)), b=j%5===0, X=r=>x+r*Math.sin(t), Y=r=>y-r*Math.cos(t);
      p.strokeStyle=b?'#f9fcff':'#8c969d';p.lineWidth=b?4:2;
      p.beginPath(); p.moveTo(X(163),Y(163));p.lineTo(X(b?142:154),Y(b?142:154));p.stroke();
      if(b){
        p.fillStyle='#ecf8ff';p.font='bold '+(i?21:28)+'px sans-serif';
        p.fillText(String(j/5*(i?20:1)),X(116),Y(116));
      }
    }
    p.font='bold 19px sans-serif';p.fillStyle=kolor(s);p.fillText(i?'km/h':'×1000 rpm',x,y+69);
  }
  p.font='italic bold 32px sans-serif';p.fillStyle=kolor(s);p.fillText(s.sti?'BOXER':'TOURING',512,70);
  return a;
}
// Szum skóry i splot tkaniny w lokalnych współrzędnych. Mipy wygaszają mikrofakturę.
function tapicerka(){
  const a=canvas(128),p=a.getContext('2d'),n=rng(3050),d=p.createImageData(128,128);
  for(let i=0;i<d.data.length;i+=4){
    const j=i/4;d.data[i]=n()*255;d.data[i+1]=(j+(j>>7))%4*76;d.data[i+2]=n()*255;d.data[i+3]=255;
  }
  p.putImageData(d,0,0);
  return colMat({side:T.DoubleSide},{key:'pilotSkora',snow:0,wet:0,
    uniforms:{uSplot:{value:tex(a,{linear:true})}},
    vhead:'varying vec3 vSiedzenie;',vert:'vSiedzenie=position;',
    fhead:'varying vec3 vSiedzenie; uniform sampler2D uSplot;',
    color:`vec2 uvS=vec2(vSiedzenie.z+.38*vSiedzenie.x,vSiedzenie.y+.62*vSiedzenie.x);
      vec3 mikro=texture2D(uSplot,uvS*3.).rgb-.5;
      float metal=step(.24,vCol.r);
      diffuseColor.rgb*=1.+mix(mikro.r*.28+mikro.g*.14,mikro.b*.07,metal);
      diffuseColor.rgb*=mix(.67,1.,smoothstep(-.59,-.18,vSiedzenie.y));`,
    normal:'normal=normalize(normal+vec3(mikro.rb*.065,0.)*(1.-metal));',
    emis:'totalEmissiveRadiance+=vCol.rgb*(.045+.2*vCol.a);'});
}
export function kokpit(s,c){
  const g=new T.Group(), mat=tapicerka(), st=s.sti, ak=st?'#b32e37':'#568eb3';
  const w=c.sp.hw-.065,z=-c.sp.eye[2], max=Math.max(6,Math.ceil(s.red/1000)+1);
  let lista=[];
  function zamknij(parent=g){
    const m=new T.Mesh(build(lista),mat);parent.add(m);lista=[];return m;
  }
  const add=(geom,x,y,z,k,rx=0,ry=0,rz=0,e=0)=>lista.push([geom,mat4(x,y,z,rx,ry,rz),k,e]);
  const b=(x,y,z,dx,dy,dz,k,r=.006,rz=0)=>add(r?new RoundedBoxGeometry(dx,dy,dz,1,r):new T.BoxGeometry(dx,dy,dz),x,y,z,k,0,0,rz);
  const dysk=(x,y,z,r,h,k)=>add(new T.CylinderGeometry(r,r,h,24),x,y,z,k,0,0,pi/2);
  // Deska, osłona zegarów i tunel.
  b(.84,-.445,z,.49,.39,2*w,skora,.065);
  b(.926,-.253,z,.728,.05,2*w,'#232930',.018);
  b(.68,-.213,0,.26,.115,.456,guma,.046);
  b(.568,-.226,0,.032,.162,.425,'#10151c',.015);
  b(.62,-.124,0,.235,.033,.46,skora,.016,-.05);
  b(.27,-.67,z,.94,.27,.25,guma,.046);
  b(.632,-.453,z,.167,.39,.29,skora,.022,.16);
  b(.524,-.288,z,.045,.176,.281,st?'#111317':'#4c5860',.016);
  for(const a of [-1,1]){
    const Z=z+a*w;
    b(.69,.008,Z-a*.072,.079,.806,.103,skora,.026,-.66);
    b(.245,-.393,Z,1.56,.31,.116,skora,.027);
    b(.18,-.34,Z-a*.036,.49,.022,.021,st?ak:stal);
    b(.25,-.412,Z-a*.062,.2,.04,.04,guma);
    const v=z+a*(w-.11);
    b(.585,-.304,v,.059,.093,.162,stal,.021);
    b(.57,-.304,v,.043,.083,.15,guma,.014);
    for(let i=-2;i<=2;i++) b(.546,-.304+.013*i,v,.009,.006,.132,'#404650',0);
    const l=w-.39;
    b(.586,-.366,z+a*(.16+l/2),.019,.017,l,st?ak:stal);
    // Fotele i zagłówki, boczne wałki i kontrastowe szwy.
    const S=z+a*z;
    b(-.26,-.33,S,.13,.61,.41,skora,.057,-.17);
    b(-.315,.061,S,.116,.213,st?.255:.204,guma,.045);
    b(-.018,-.649,S,.53,.132,.44,'#30343c',.054);
    for(const t of [-1,1]){
      b(-.185,-.338,S+t*.185,st?.164:.116,.492,.078,guma,.036,-.17);
      b(st?-.101:-.125,-.33,S+t*.17,.006,.445,.005,st?ak:'#939799',0,-.17);
    }
    dysk(.445,-.452,z+a*.087,.032,.04,stal);
    dysk(.421,-.452,z+a*.087,.028,.02,guma);
    b(.409,-.434,z+a*.087,.006,.011,.003,'#ecf6ff',0);
    for(let i=0;i<3;i++) b(.479,-.392,z+a*(.025+i*.035),.025,.018,.03,'#343c43');
  }
  b(.2,.237,z,.96,.052,2*w,st?'#292d34':'#86827d',.02);
  b(.57,.192,z,.033,.081,.032,guma);b(.56,.136,z,.04,.078,.24,guma,.014);
  b(.537,.136,z,.009,.065,.222,'#61717c',.004);
  for(const a of [-1,1]) b(.41,-.347,a*.161,.022,.022,.142,guma);
  if(st){b(.69,-.169,z,.215,.11,.235,guma,.025);b(.581,-.179,z,.012,.075,.217,'#131622');}
  zamknij();
  const bague=new T.Group();g.add(bague);bague.position.set(.425,-.405,0);bague.rotation.z=-.29;
  const r=st?.171:.178;
  add(new T.TorusGeometry(r,.018,12,64),0,0,0,guma,0,pi/2);
  add(new T.TorusGeometry(r-.012,.0017,5,64),-.013,0,0,st?ak:'#949a9f',0,pi/2);
  if(st)b(-.001,r,0,.04,.04,.016,'#ef4e36');
  for(const a of [-1,1]){
    b(0,-.016,a*.105,.028,.048,.109,'#555f69',.011);
    b(-.015,-.012,a*.101,.02,.042,.062,guma);
    for(const j of [-1,0,1]) b(-.026,-.012,a*(.10+j*.016),.004,.012,.012,'#657078',.002);
  }
  b(.002,-.103,0,.027,.12,st?.044:.067,stal);
  b(-.013,-.118,0,.02,.075,.027,guma);
  b(-.012,-.014,0,.067,.109,.147,skora,.029);
  b(-.047,-.01,0,.006,.021,.051,ak);
  const volant=zamknij(bague);
  dysk(0,0,0,.025,.048,stal);
  b(0,-.045,0,.024,.087,.024,guma);
  const lev=zamknij();
  ekran(g,.548,-.226,0,.404,.151,skale(s,max));
  const igly=[];
  for(const a of [-1,1]){
    b(0,.026,0,.003,.065,.0029,st?'#ff4428':'#eafcff',0);
    dysk(0,0,0,.008,.006,'#65737a');
    const m=zamknij();m.position.set(.543,-.227,a*.1215);igly.push(m);
  }
  const ekranik=canvas(192,144), radio=canvas(384,192);
  const mini=ekran(g,.54,-.225,0,.081,.061,ekranik), duzy=ekran(g,.49,-.287,z,.253,.133,radio);
  // Szczelina odmrażania, podszybie i tłoczenia pokrywy.
  b(1.194,-.233,z,.254,.075,1.606,guma,.017);
  for(const a of [-1,1]){
    b(.941,-.222,z+.397*a,.052,.009,.54,guma);
    for(let i=0;i<3;i++)b(.922+i*.015,-.217,z+.397*a,.006,.003,.534,'#36383e',0);
  }
  zamknij();
  let pod;
  if(st)pod=ekran(g,.572,-.17,z,.192,.058,canvas(288,80));
  const lak=new T.MeshLambertMaterial();
  const zawias=new T.Group();g.add(zawias);zawias.position.set(1.246,-.218,z);
  const maska=new T.Mesh(new RoundedBoxGeometry(1.14,.065,1.6,2,.032),lak);
  maska.position.set(.56,-.054,0);maska.rotation.z=-.109;zawias.add(maska);
  if(st){
    b(.39,.01,0,.386,.084,.433,guma,.034,-.14);
    b(.19,.022,0,.022,.053,.364,'#121315');
    zamknij(zawias);
  }
  let t=1;
  return {g,update(s,c,col){
    lak.color.copy(col);const f=c.fn?.v.maska||0;zawias.rotation.z=f*f*(3-2*f)*1.02;
    volant.rotation.x=c.steer*7;
    igly[0].rotation.x=kat(clamp(s.rpm/(max*1000),0,1));
    igly[1].rotation.x=kat(clamp(s.v*3.6/280,0,1));
    lev.position.set(.23+s.lewarek*.034,-.456,z+(s.sti?.022*Math.floor((s.bieg-1)/2):0));
    lev.rotation.z=-s.lewarek*.29;
    t+=s.dt;
    if(t<.083&&!s.zmiana)return;
    t=0;
    const v=Math.round(s.v*3.6),gear=s.bieg<0?'R':s.bieg||'N';
    if(pod){
      const mapa=pod.material.map, p=mapa.image.getContext('2d');
      p.fillStyle='#0c1016';p.fillRect(0,0,288,80);
      p.font='bold 34px sans-serif';p.fillStyle='#ff6965';
      p.fillText('BIEG   '+gear+'    '+v,15,53);mapa.needsUpdate=true;
    }
    for(const m of [mini,duzy]){
      const map=m.material.map, a=map.image,p=a.getContext('2d'),w=a.width;
      const grad=p.createLinearGradient(0,0,0,a.height);
      grad.addColorStop(0,st?'#32141b':'#103450');grad.addColorStop(1,'#080d14');
      p.fillStyle=grad;p.fillRect(0,0,w,a.height);p.textAlign='center';
      function napis(txt,x,y,h,k='#eff9ff'){p.fillStyle=k;p.font='bold '+h+'px sans-serif';p.fillText(txt,x,y);}
      if(m===mini){
        napis(v,96,81,73);napis('km/h   •   '+gear,96,119,24,kolor(s));
        if(s.L.l)napis('◀',24,32,28,'#54ff97');
        if(s.L.r)napis('▶',168,32,28,'#54ff97');
        if(s.L.head>.1)napis('≡D',96,25,20,s.L.far?'#619aff':'#74ffb2');
      }else{
        napis(st?'AWD    /    SPORT':'KOMPUTER PODRÓŻY',w/2,37,22,kolor(s));
        napis(st?Math.round(s.rpm)+'  obr/min':v+'  km/h',w/2,98,45);
        for(let i=0;i<28;i++){
          p.fillStyle=i/28<(st?s.gaz:s.rpm/s.red)?kolor(s):'#37414a';
          p.fillRect(26+i*12,121,9,13);
        }
        napis(st?'OTWARCIE PRZEPUSTNICY':'OBROTY SILNIKA',w/2,169,17);
      }
      m.material.color.setScalar(.9-.42*U.uNight.value);map.needsUpdate=true;
    }
  }};
}
