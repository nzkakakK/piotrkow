import {oznaczenia} from './oznaczenia.js';
import {deska} from './deska.js';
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
  p.fillStyle='#070a0d';p.fillRect(0,0,a.width,a.height);
  p.textAlign='center'; p.textBaseline='middle';
  for(let i=0;i<2;i++){
    const x=i?820:204, y=195, n=i?14:maks;
    const ring=(r,k,w,u=0,v=1)=>{
      p.beginPath();p.strokeStyle=k;p.lineWidth=w;p.arc(x,y,r,kat(u)-pi/2,kat(v)-pi/2);p.stroke();
    };
    const gr=p.createRadialGradient(x,y,0,x,y,185);
    gr.addColorStop(0,'#090e15');gr.addColorStop(1,s.sti?'#36151a':'#122735');
    p.fillStyle=gr;p.beginPath();p.arc(x,y,184,0,2*pi);p.fill();
    for(let r=36;r<170;r+=4)ring(r,'#b5c5ce15',1);
    ring(181,'#83909b',4);ring(175,'#253340',6);ring(169,kolor(s),4);
    ring(137,'#b4cde348',1.8);
    ring(32,'#7c909c',2);
    const szklo=p.createLinearGradient(0,0,0,250);
    szklo.addColorStop(0,'#a4bdd230');szklo.addColorStop(1,'#33557700');
    p.fillStyle=szklo;p.beginPath();p.arc(x,y,165,pi,2*pi);p.fill();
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
  p.font='italic bold 32px sans-serif';p.fillStyle=kolor(s);p.fillText(s.sti?'STI':'MK  5',512,70);
  return a;
}
// Szum skóry i splot tkaniny w lokalnych współrzędnych. Mipy wygaszają mikrofakturę.
function tapicerka(){
  const a=canvas(256),p=a.getContext('2d'),n=rng(3050),d=p.createImageData(256,256);
  for(let i=0;i<d.data.length;i+=4){
    const j=i/4,x=j%256,y=j>>8;
    const splot=(x+y)%8,otwor=Math.hypot((x+(y%16<8?4:0))%8-4,y%8-4);
    d.data[i]=n()*255;
    d.data[i+1]=splot<4?85+28*splot:193-27*(splot-4);
    d.data[i+2]=otwor<1.6?18:otwor<2.1?226:144;
    d.data[i+3]=255;
  }
  p.putImageData(d,0,0);
  return colMat({side:T.DoubleSide},{key:'pilotSkora',snow:0,wet:0,
    vhead:'varying vec3 vSiedzenie;',vert:'vSiedzenie=position;',
    fhead:'varying vec3 vSiedzenie; uniform sampler2D uSplot;',
    color:`vec2 uvS=vec2(vSiedzenie.z+.38*vSiedzenie.x,vSiedzenie.y+.62*vSiedzenie.x);
      vec3 mikro=texture2D(uSplot,uvS*3.).rgb-.5;
      float metal=smoothstep(.15,.32,min(vCol.r,vCol.b));
      float obr=1.-smoothstep(.035,.056,abs(vSiedzenie.x));
      float skora=obr*smoothstep(.112,.147,length(vSiedzenie.yz));
      vec3 nK=normalize(vWN)*(gl_FrontFacing?1.:-1.);
      vec3 kier=normalize(uCam-vW);
      float brzeg=pow(1.-clamp(dot(nK,kier),0.,1.),3.);
      float gora=.5+.5*nK.y;
      float niebo=smoothstep(.21,.91,reflect(-kier,nK).y);
      float wg=1.-.52*smoothstep(.24,.56,-vSiedzenie.y);
      float szczotka=texture2D(uSplot,uvS*vec2(.34,3.)).r-.5;
      diffuseColor.rgb*=1.+mix(mikro.r*.32+mikro.g*.14+skora*mikro.b*.76,szczotka*.18,metal);
      diffuseColor.rgb*=wg*(.78+.28*gora)*mix(1.,.53,metal);
      diffuseColor.rgb+=vec3(.09,.11,.14)*(brzeg*.61+niebo*(.07+.12*skora))*wg;
      diffuseColor.rgb+=vec3(.48,.52,.57)*(.1+.84*niebo+.17*brzeg)*metal*wg;`,
    rest:{uniforms:{uSplot:{value:tex(a,{linear:true})}},snow:0,wet:0,
      normal:'normal=normalize(normal+vec3(mikro.rg*.051,0.)*(1.-metal));'},
    emis:'totalEmissiveRadiance+=vCol.rgb*(.034+(.18+.41*uNight)*vCol.a);'});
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
  b(.17,-.689,z,1.12,.242,.245,guma,.044);
  b(.207,-.569,z,.584,.038,.216,stal,.018);
  b(.207,-.556,z,.572,.018,.202,skora,.008);
  b(.02,-.498,z,.248,.103,.207,guma,.038);
  for(const a of [-1,1]){
    add(new T.TorusGeometry(.045,.004,6,36),.13,-.54,z+a*.047,stal,pi/2);
    add(new T.CylinderGeometry(.043,.043,.01,24),.13,-.543,z+a*.047,'#101114');
  }
  b(.319,-.537,z,.148,.019,.139,stal);
  b(.319,-.526,z,.133,.017,.127,guma);
  // Fałdy skórzanego mieszka zbiegają się pod gałką.
  const mieszek=new T.CylinderGeometry(.015,.064,.086,56,9, true);
  const poz=mieszek.attributes.position;
  for(let i=0;i<poz.count;i++){
    const t=poz.getY(i)/.086+.5;
    const kat=Math.atan2(poz.getX(i),poz.getZ(i));
    const r=1+Math.sin(kat*7+t*.61)*.088+Math.sin(17*t+kat*2)*.048;
    poz.setX(i,poz.getX(i)*r*1.08);poz.setZ(i,poz.getZ(i)*r);
  }
  mieszek.computeVertexNormals();
  add(mieszek,.319,-.498,z,skora);

  for(const a of [-1,1]){
    const Z=z+a*w;
    b(.245,-.524,Z,1.56,.632,.116,skora,.04);
    b(.237,-.242,Z-a*.055,.805,.023,.013,stal);
    b(.34,-.293,Z-a*.058,.154,.059,.03,guma,.012);
    b(.354,-.283,Z-a*.074,.116,.017,.016,stal,.008);
    b(.129,-.433,Z-a*.079,.379,.078,.099,skora,.033);
    for(let i=0;i<4;i++)b(.16+i*.031,-.39,Z-a*.088,.026,.011,.036,guma,.004);

    b(.18,-.34,Z-a*.036,.49,.022,.021,st?ak:stal);
    // Przeszycie i listwa ambientowa w zagłębieniu pod srebrnym rantem.
    add(new T.BoxGeometry(.78,.003,.006),.237,-.257,Z-a*.06,st?'#ab1727':'#4a91d1',0,0,0,.49);
    for(let i=0;i<36;i++)b(.038+i*.014,-.361,Z-a*.06,.008,.0018,.003,st?ak:'#999897',0);
    b(.25,-.412,Z-a*.062,.2,.04,.04,guma);
    // Fotele i zagłówki, boczne wałki i kontrastowe szwy.
    const S=z+a*z;
    b(-.26,-.33,S,.13,.61,.41,skora,.057,-.17);
    b(-.315,.061,S,.116,.213,st?.255:.204,guma,.045);
    b(-.018,-.649,S,.53,.132,.44,'#30343c',.054);
    for(let i=-2;i<=2;i++){
      b(.006+i*.077,-.58,S,.076,.023,.287,'#363940',.009);
      b(-.185,-.37+i*.078,S,.056,.076,.299,'#34383f',.019,-.17);
    }
    for(const a of [-1,1]){
      b(-.006,-.595,S+.185*a,.492,.109,.081,st?'#792431':'#22282f',.033);
      b(-.168,-.321,S+.203*a,.117,.459,.048,st?'#8f2936':guma,.023,-.17);
    }

    for(const t of [-1,1]){
      b(-.185,-.338,S+t*.185,st?.164:.116,.492,.078,guma,.036,-.17);
      b(st?-.101:-.125,-.33,S+t*.17,.006,.445,.005,st?ak:'#939799',0,-.17);
    }
  }
  b(.2,.237,z,.96,.052,2*w,st?'#292d34':'#86827d',.02);
  b(.57,.192,z,.033,.081,.032,guma);b(.56,.136,z,.04,.078,.24,guma,.014);
  const lustro=canvas(512,144),ctx=lustro.getContext('2d');
  const mg=ctx.createLinearGradient(0,0,0,144);
  for(const [t,h] of [[0,'#506278'],[.46,'#b8c5c6'],[.53,'#68716f'],[1,'#363e42']])mg.addColorStop(t,h);
  ctx.fillStyle=mg;ctx.fillRect(0,0,512,144);
  ctx.fillStyle='#10151a';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(512,0);ctx.lineTo(512,144);ctx.lineTo(0,144);ctx.closePath();
  ctx.moveTo(69,14);ctx.lineTo(435,14);ctx.lineTo(510,130);ctx.lineTo(4,130);ctx.closePath();ctx.fill('evenodd');
  for(const u of [65,381]){ctx.beginPath();ctx.roundRect(u,85,78,83,15);ctx.fill();}
  ctx.fillStyle='#10161c39';for(let i=0;i<7;i++)ctx.fillRect(0,24+14*i,512,1);
  const wsteczne=ekran(g,.538,.136,z,.223,.065,lustro);

  zamknij();
  // Obudowy widziane przez boczne okna. Wkład lustrzany łapie niebo
  // i linię horyzontu z materiału, bez powtarzania rysowania całego miasta.
  const lustra=[];
  for(const a of [-1,1]){
    const zaw=new T.Group();g.add(zaw);
    zaw.position.set(.535,-.101,z+a*(w+.025));
    b(.025,-.03,a*.04,.092,.047,.175,guma,.022);
    b(0,0,a*.136,.114,.139,.256,skora,.049);
    b(-.045,0,a*.136,.037,.128,.239,guma,.017);
    b(-.06,.002,a*.136,.016,.115,.218,'#616d76',.007);
    b(-.065,-.028,a*.133,.01,.049,.21,'#30363a',.005);
    zamknij(zaw);lustra.push([zaw,a]);
  }
  const volant=deska(g,mat,st,z,w);
  const nadruki=oznaczenia(g,z,st);
  if(st){
    add(new T.SphereGeometry(.029,18,12),0,0,0,guma);
    add(new T.CylinderGeometry(.018,.021,.01,18),0,.021,0,ak);
  }else{
    b(0,0,0,.064,.073,.052,skora,.023);
    b(0,.026,0,.062,.029,.054,stal,.011);
  }
  b(0,-.045,0,.024,.087,.024,guma);
  const lev=zamknij();
  ekran(g,.683,-.203,0,.404,.151,skale(s,max));
  const igly=[];
  for(const a of [-1,1]){
    b(0,.026,0,.003,.07,.0024,st?'#ff4428':'#eafcff',0);
    dysk(0,0,0,.008,.006,'#65737a');
    const m=zamknij();m.position.set(.676,-.204,a*.1215);igly.push(m);
  }
  const ekranik=canvas(192,144), radio=canvas(384,192);
  const mini=ekran(g,.677,-.205,0,.081,.061,ekranik), duzy=ekran(g,.551,-.279,z,.224,.119,radio);
  // Szczelina odmrażania, podszybie i tłoczenia pokrywy.
  b(1.194,-.233,z,.254,.075,1.606,guma,.017);
  for(const a of [-1,1]){
    b(.941,-.222,z+.397*a,.052,.009,.54,guma);
    for(let i=0;i<3;i++)b(.922+i*.015,-.217,z+.397*a,.006,.003,.534,'#36383e',0);
  }
  zamknij();
  let pod;
  if(st)pod=ekran(g,.615,-.097,z,.192,.05,canvas(288,80));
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
    for(const [zaw,a] of lustra)zaw.rotation.y=-a*(.36+1.05*s.lustra);
    nadruki.color.setScalar(.78-.31*U.uNight.value);
    wsteczne.material.color.setScalar(.68-.58*U.uNight.value);lak.color.copy(col);const f=c.fn?.v.maska||0;zawias.rotation.z=f*f*(3-2*f)*1.02;
    volant.rotation.x=c.steer*7;
    igly[0].rotation.x=kat(clamp(s.rpm/(max*1000),0,1));
    igly[1].rotation.x=kat(clamp(s.v*3.6/280,0,1));
    lev.position.set(.319+s.lewarek*.028,-.423,z+(s.sti?.022*Math.floor((s.bieg-1)/2):0));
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
        p.fillStyle='#10171c';p.fillRect(0,0,w,192);
        p.fillStyle=st?'#bd2842':'#368bd0';p.fillRect(0,31,w,2);
        napis(st?'SI-DRIVE':'TRASA',53,22,15);
        napis(st?'AWD':'MK 5',338,22,15);
        napis('●',190,21,13,kolor(s));
        if(st){
          for(let i=0;i<18;i++){
            const h=14+i*2.7;
            p.fillStyle=i/18<s.gaz?i>14?'#f67645':'#e13842':'#333844';
            p.fillRect(27+i*10,120-h,7,h);
          }
          napis(Math.round(s.rpm),288,97,42);napis('obr/min',290,123,18,'#abb7ca');
          napis('GAZ',41,143,12);napis(Math.round(100*s.gaz)+' %',170,143,14);
        }else{
          for(let i=0;i<4;i++){
            const x=58+i*89;
            const gr=p.createRadialGradient(x,70,3,x,90,39);
            gr.addColorStop(0,['#f2df68','#57c8f2','#cae772','#ff8876'][i]);
            gr.addColorStop(1,['#825021','#173f69','#3c6542','#8d2231'][i]);
            p.fillStyle=gr;p.beginPath();p.arc(x,88,34,0,2*pi);p.fill();
            napis(['♫','✆','➤','☼'][i],x,99,31);
            napis(['Audio','Telefon','Trasa','Klimat'][i],x,146,15);
          }
        }
        p.fillStyle='#26323d';p.fillRect(0,158,w,34);
        napis(v+' km/h',60,181,18);napis('Bieg  '+gear,192,181,18,kolor(s));napis(Math.round(s.rpm)+' rpm',316,181,17);
      }
      m.material.color.setScalar(.9-.42*U.uNight.value);map.needsUpdate=true;
    }
  }};
}
