import {T,build,mat4} from '../core.js';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
const pi=Math.PI;
function powierzchnia(n,m,punkt){
 const pos=[],ix=[];
 for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
   pos.push(...punkt(i/n,j/m));
   const a=i*(m+1)+j;
   if(i<n&&j<m)ix.push(a,a+1,a+m+1,a+1,a+m+2,a+m+1);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();return g;
}
export function deska(g,mat,st,z,w){
 const czarny='#16191f',szary=st?'#292d35':'#353941',alu=st?'#939aa4':'#c3cad0',szew=st?'#a52b36':'#797772';
 let lista=[];
 const dodaj=(o,k,x=0,y=0,z=0,rx=0,ry=0,rz=0,e=0)=>lista.push([o,mat4(x,y,z,rx,ry,rz),k,e]);
 const b=(x,y,z,dx,dy,dz,k,r=0,rx=0,ry=0,rz=0,e=0)=>dodaj(r?new RoundedBoxGeometry(dx,dy,dz,1,r):new T.BoxGeometry(dx,dy,dz),k,x,y,z,rx,ry,rz,e);
 const ring=(x,y,z,r,h,k)=>dodaj(new T.TorusGeometry(r,h,7,48),k,x,y,z,0,pi/2);
 const guzik=(x,y,z,r,h,k)=>dodaj(new T.CylinderGeometry(r,r,h,28),k,x,y,z,0,0,pi/2);
 function scal(parent=g){const o=new T.Mesh(build(lista),mat);parent.add(o);lista=[];return o;}
 // Zamknięte przestrzenie pod kolumną kierownicy i pod schowkiem.
 b(.761,-.588,z,.169,.555,1.654,czarny,.043);
 b(.51,-.789,z,.968,.091,1.66,czarny);
 b(.661,-.474,0,.155,.325,.355,'#1f2228',.052);
 b(.678,-.404,z+.484,.047,.178,.539,'#35383e',.02);
 b(.647,-.364,z+.432,.022,.021,.13,'#15171a',.009);
 b(.634,-.362,z+.432,.007,.006,.102,alu);
 b(.576,-.433,z,.106,.183,.284,'#191a1d',.015);
 b(.599,-.258,z,.046,.266,.32,'#25272c',.015);
 for(const a of [-1,1]){
   b(.413,-.663,a*.09,.035,.152,.093,'#24262b',.009,0,0,-.25);
   for(let j=0;j<6;j++)b(.395+j*.005,-.717+j*.022,a*.09,.012,.007,.077,alu,0,0,0,-.25);
 }
 // Przekrój deski z zaokrąglonym przejściem do pionu i podcięciem schowka.
 const profil=new T.CatmullRomCurve3([[1.32,-.206],[1.025,-.171],[.819,-.159],[.744,-.174],[.699,-.211],[.682,-.278],[.686,-.313],[.721,-.357],[.748,-.52]].map(([x,y])=>new T.Vector3(x,y,0)));
 const krzywa=(u,v)=>{
   const q=profil.getPoint(v),Z=z+(2*u-1)*w;
   return [q.x+.134*Math.exp(-((Z/.277)**6))-.097*(2*u-1)**2-.03*Math.exp(-((Z-z)**2)/.047),q.y-.025*(2*u-1)**2,Z];
 };
 dodaj(powierzchnia(52,26,krzywa),szary);
 for(const [v,h,k] of [[.59,.05,czarny],[.615,.014,alu],[.65,.012,'#656972']]){
   dodaj(powierzchnia(56,2,(u,t)=>{const a=krzywa(u,v+t*h);a[0]-=.004+t*.003;return a;}),k);
 }
 // Podszybie, słupki i uszczelki.
 for(const a of [-1,1]){
   const Z=z+w*a;
   b(.659,.021,Z-.017*a,.098,.854,.103,czarny,.043,0,0,-.685);
   b(.638,.018,Z-.031*a,.077,.85,.081,st?'#282930':'#464548',.031,0,0,-.685);
   b(.667,.006,Z-.075*a,.045,.821,.018,'#0d1016',.007,0,0,-.685);
   b(.861,-.25,Z-.099*a,.477,.173,.221,szary,.063);
   b(.46,.22,z+.307*a,.31,.038,.503,czarny,.017,0,0,-.07);
   b(.46,.2,z+.307*a,.296,.022,.472,szary,.01,0,0,-.07);
   const v=z+a*(w-.139);
   b(.583,-.234,v,.123,.123,.175,'#0c0e12',.047);
   b(.525,-.23,v,.029,.099,.156,alu,.014);
   b(.506,-.23,v,.018,.082,.133,'#090d10',.009);
   for(let i=-3;i<=3;i++) b(.492,-.23+.01*i,v,.012,.003,.125,'#49515a',0,0,0,-.31);
   b(.484,-.231,v,.018,.009,.038,alu,.003);
 }
 // Osłona tarcz, wargowy rant i dno wnęki.
 const daszek=(u,t)=>{
   const a=(u-.5)*pi,d=.223*Math.sin(a);
   return [.603+t*.238+.04*Math.sin(a)**2,-.239+.157*Math.pow(Math.max(0,Math.cos(a)),.52)-.043*t-.006*Math.cos(4*a),d];
 };
 dodaj(powierzchnia(48,6,daszek),czarny);
 dodaj(powierzchnia(48,5,(u,v)=>{const q=daszek(u,0);q[0]-=.009*Math.sin(v*pi);q[1]-=.014*v;return q;}),'#444a52');
 b(.716,-.203,0,.057,.168,.417,'#0a0c11',.026);
 for(const a of [-1,1]){
   const v=a*.1215;
   ring(.669,-.204,v,.074,.0046,alu);ring(.663,-.204,v,.067,.0027,st?szew:'#4397ac');
   b(.722,-.305,v,.144,.068,.254,czarny,.02);
   b(.546,-.351,a*.153,.029,.026,.153,czarny,.01,a*.18);
   b(.535,-.338,a*.22,.035,.034,.064,'#25272a',.012);
   for(let j=0;j<4;j++)b(.516,-.336,a*(.201+j*.009),.003,.009,.002,alu);
 }
 // Podwójne przeszycie wzdłuż krzywizny deski.
 for(const a of [-1,1]){
   const lewy=a<0;
   for(let j=0;j<64;j++){
     const od=lewy?.031:.613,doU=lewy?.113:.962;
     const u=od+j*(doU-od)/64;
     const [x,y,v]=krzywa(u,.462);
     for(const dy of [0,.004])b(x-.002,y+dy,v,.0019,.0015,(doU-od)*w*.024,szew);
   }
 }
 // Konsola i poziome nawiewy, osobny wyświetlacz w STI.
 for(const a of [-1,1]){
   const len=a<0?.075:.502;
   b(.618,-.266,z+a*(.187+len*.5),.01,.003,len,st?'#9c2233':'#5794c7',.001,0,0,0,.43);
 }
 b(.663,-.341,z,.16,.341,.334,czarny,.041,0,0,.19);
 b(.588,-.294,z,.048,.193,.318,alu,.02);
 b(.58,-.294,z,.05,.187,.31,'#151921',.018);
 for(const a of [-1,1]){
   const v=z+a*.078;
   {
     b(.63,-.178,v,.157,.081,.133,czarny,.018);
     for(let j=-2;j<=2;j++) b(.548,-.173+j*.011,v,.018,.004,.119,'#566069',0,0,0,-.24);
     b(.542,-.171,v,.013,.012,.034,alu,.003);
   }
   if(!st){
     // Łuk satynowej ramki przechodzi w boczne szyny tunelu.
     dodaj(powierzchnia(36,8,(u,t)=>{
       const k=u*1.72-.19,yy=-.145-.391*u;
       const szer=.154-.048*u**2+.009*Math.sin(k*3);
       return [.545-.055*u**2+.006*Math.sin(t*pi),yy,z+a*(szer+.016*t)];
     }),alu);
     b(.549,-.138,v,.026,.014,.165,alu,.007);
     b(.563,-.294,z+a*.134,.019,.157,.021,'#41474c',.008);
   }else{
     b(.547,-.29,z+a*.147,.021,.186,.018,'#50555b',.008);
   }
   guzik(.536,-.36,z+a*.129,.018,.022,czarny);
   ring(.525,-.36,z+a*.129,.016,.002,alu);
   for(let j=0;j<12;j++){
     const kat=(j-5.5)*.367;
     b(.503,-.421+.033*Math.cos(kat),z+a*.09+.033*Math.sin(kat),.004,.003,.0015,j<6?'#79c6f4':'#f36445',0,kat,0,0,.62);
   }
   guzik(.54,-.421,z+a*.09,.039,.034,'#0c1015');
   ring(.516,-.421,z+a*.09,.035,.0018,alu);
   guzik(.533,-.421,z+a*.09,.03,.046,czarny);
   ring(.51,-.421,z+a*.09,.028,.003,alu);
   for(let i=0;i<20;i++)b(.507,-.421+.025*Math.cos(i*pi/10),z+a*.09+.025*Math.sin(i*pi/10),.004,.003,.001,'#515961',0,i*pi/10);
   b(.504,-.398,z+a*.09,.002,.006,.003,'#e1ebff',0,0,0,0,.52);
   for(let i=0;i<4;i++)b(.539,-.365,z+a*(.016+i*.027),.014,.018,.024,'#34393e',.003);
 }
 b(.56,-.44,z,.084,.162,.254,'#1d2025',.022);
 guzik(.504,-.413,z,st?.033:.024,.032,'#121518');
 ring(.485,-.413,z,st?.03:.022,.003,alu);
 for(const a of [-1,1]){
   for(let j=0;j<3;j++){
     b(.515,-.451,z+a*(.023+j*.031),.02,.016,.027,'#393c41',.003);
     b(.504,-.451,z+a*(.023+j*.031),.002,.003,.009,j===1?szew:alu);
   }
 }
 b(.545,-.179,z,.021,.033,.031,czarny,.006);
 for(let i=0;i<3;i++){const t=2*pi*i/3;b(.533,-.179-.005*Math.cos(t),z-.005*Math.sin(t),.002,.002,.018,'#ff453b',0,t,0,0,.72);}
 if(!st){
   guzik(.561,-.229,z-.184,.022,.026,alu);
   guzik(.542,-.229,z-.184,.018,.018,'#242a2d');
   ring(.532,-.229,z-.184,.011,.001,'#98dada');
 }else b(.75,-.113,z,.266,.108,.252,'#171a20',.034);
 scal();
 // Kierownica z profilowanymi uchwytami kciuków i spłaszczonym dołem.
 const os=new T.Group();g.add(os);os.position.set(.526,-.405,0);os.rotation.z=-.19;
 const r=st?.171:.18;
 const chwyt=(u,v)=>{
   const a=2*pi*u,h=2*pi*v,sz=.017+.007*Math.exp(-((Math.abs(Math.cos(a))-.35)**2)/.024);
   const R=r+sz*Math.cos(h);
   return [sz*Math.sin(h),Math.max(st?-.156:-1,r*Math.cos(a))+sz*Math.cos(h)*Math.cos(a),R*Math.sin(a)];
 };
 dodaj(powierzchnia(112,16,chwyt),'#272932');
 // Nasady kciuków i chromowane wstawki przechodzące w ramiona.
 for(const a of [-1,1]){
   const q=new T.SphereGeometry(.021,20,12);
   q.scale(.89,1.96,.97);
   dodaj(q,'#262930',-.002,.046,a*(r-.014),-.43*a);
   b(.009,-.032,.114*a,.035,.018,.105,alu,.008,.28*a);
   for(const t of [.72,2.38]){
     const [x,y,v]=chwyt(t/(2*pi)*a,0);
     dodaj(new T.TorusGeometry(.0178,.0014,6,24),'#12151a',x,y-.017*Math.cos(t),v-.017*Math.sin(t)*a,t*a);
   }
 }
 for(let i=0;i<124;i++){
   const t=i/124*2*pi,[x,y,z]=chwyt(i/124,.61);
   b(x-.001,y,z,.002,.0018,.0058,szew,0,t);
 }
 for(const a of [-1,1]){
   b(.006,-.013,.111*a,.034,.058,.103,alu,.016,.16*a);
   b(-.007,-.009,.109*a,.035,.053,.092,czarny,.015,.16*a);
   for(let j=-1;j<=1;j++){
     const v=a*(.105+j*.018);
     b(-.026,-.008,v,.009,.021,.015,'#393c41',.004);
     b(-.031,-.007,v,.002,.002,.008,alu,0,0,0,0,.6);
     if(j===1)b(-.031,-.007,v,.002,.008,.002,alu,0,0,0,0,.6);
   }
   b(.012,-.11,a*.025,.025,.112,.021,alu,.009,.24*a);
 }
 if(!st){
   b(-.017,-.015,0,.062,.123,.155,'#33373e',.029);
   for(const a of [-1,1]){
     b(-.031,-.108,a*.048,.013,.119,.012,alu,.005,a*.33);
     b(-.024,-.056,a*.103,.019,.037,.045,czarny,.008);
     for(const j of [-1,1]) b(-.035,-.054,a*.103+j*.009,.005,.009,.012,'#8e9498',.002);
   }
   b(-.031,-.161,0,.012,.01,.063,alu,.004);
   for(const a of [-1,1])b(-.055,.011,a*.006,.002,.003,.015,'#c6d9e8',.001,a*.52);
   const ow=new T.SphereGeometry(.025,24,12);ow.scale(.16,.44,1);
   dodaj(ow,alu,-.049,.011);dodaj(ow.clone().scale(1,.8,.9),'#183557',-.051,.011);
 }else{
 guzik(-.002,-.018,0,.079,.057,'#1c1e22');
 ring(-.032,-.018,0,.073,.0025,'#434951');
 guzik(-.034,-.018,0,.069,.021,'#27292e');
 ring(-.046,-.012,0,.024,.0021,alu);
 guzik(-.046,-.012,0,.021,.004,st?'#982334':'#21496e');
 for(const a of [-1,1])b(-.049,-.012,a*.007,.002,.018,.003,alu,0,a*.6);
 }
 if(st)b(-.001,r,0,.039,.037,.014,'#df422f',.006);
 return scal(os);
}
