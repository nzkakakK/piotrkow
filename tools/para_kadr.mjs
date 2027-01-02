// Uruchamia tools/para_test.cjs na oryginalnych siatkach i materiałach gry.
import {T,U,ramka} from '../src/core.js';
import {createFleet} from '../src/vehicles.js';
import {createFunkcje} from '../src/funkcje.js';
import {wczytajAuto} from '../src/auta.js';
import {setRelief} from '../src/teren.js';
import {Damage} from '../src/szkody.js';
import {SPECS} from '../src/physics.js';
import {prezentacja} from '../src/prezentacja/model.js';
const R=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true}), scena=new T.Scene(), cam=new T.PerspectiveCamera(42,2,.03,100);
R.setSize(1280,640);
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;
R.debug.onShaderError=(gl,p,a,b)=>{throw Error(gl.getProgramInfoLog(p)+gl.getShaderInfoLog(a)+gl.getShaderInfoLog(b));};
const sun=new T.DirectionalLight(0xfff6e5,2.1), h=new T.HemisphereLight(0xe0f3ff,0xa9a495,1.7);
sun.castShadow=true;sun.position.set(3,6,2);
U.uSun.value.copy(sun.position).normalize(); U.uHor.value.set(0xdce9f6); U.uTop.value.set(0x457baa); U.uHaze.value.set(0x9caab5); U.uB.value.set(-500,-500,1000,1000);
scena.background=new T.Color(0x91aec2);
ramka(R,()=>({scena,kier:[sun],polsf:h}));
scena.add(h,sun);
setRelief({buf:new ArrayBuffer(8),at:0,head:{nx:2,nz:2,x:0,z:0,g:40}});
const t=new T.DataTexture(new Uint8Array(4),1,1);t.needsUpdate=true;
U.uLight.value=U.uFh.value=t;
const pod=new T.Mesh(new T.PlaneGeometry(90,90),new T.MeshLambertMaterial({color:0x858990}));
pod.rotation.x=-Math.PI/2;pod.position.y=-.01;scena.add(pod);
const model=prezentacja(scena);
window.test=async k=>{
 const sp=SPECS[k], data=await wczytajAuto(k);
 if(!data.pbr||!data.lods[0].C.includes(-2))throw Error("Brak atlasu UV "+k);
 const f=createFleet({head:{types:{},wheel:[0,1,2,3]}},scena,{dist:1.4,shadowR:66,post:2},{[k]:data});
 const fn=createFunkcje(scena,f,{toast:()=>{}});
 const c={sp,y:0,x:0,z:0,heave:0,roll:0,pitch:0,yaw:0,steer:0,speed:30,rpm:3350,thr:.7,gear:4,dmg:new Damage(sp.hl,sp.hw,sp)};
 const col=new T.Color(k==='wrxsti'?0x164ab0:0x586776);
 console.log(k,sp.eye,sp.red);
 const L={head:.9,brake:.6,r:1};
 for(const i of (window.kadry||[13,14,15,16,1,3,0,2,4,7,8,9,10,11,12,5,6])){
   const kab=i===1||i===3||i===6||i===12, noc=i===3||i>=8&&i<12;
   sun.intensity=noc?.09:2.1;h.intensity=noc?.24:1.7;
   U.uNight.value=U.uLamp.value=+noc;
   scena.background.set(noc?0x192030:0x91aec2);
   cam.fov=kab?66:34;cam.updateProjectionMatrix();
   if(kab){cam.position.set(...sp.eye);cam.lookAt(sp.eye[0]+1,sp.eye[1]-.196,sp.eye[2]);}
   else{cam.position.set(i===2?-4:4,2.04,-4.4);cam.lookAt(0,.71,0);}
   // Te same kadry do porównania optyki, nadkoli, osprzętu i spasowania paneli.
   if(i===13){cam.position.set(4.33,.82,-.89);cam.lookAt(2.24,.555,0);}
   if(i===14){cam.position.set(2.04,.539,-1.92);cam.lookAt(sp.hl*.60,.367,-.805);}
   if(i===15){cam.position.set(-4.99,1.10,-2.14);cam.lookAt(-1.67,.66,0);}
   if(i===16){cam.position.set(.66,1.03,-5.27);cam.lookAt(.02,.753,0);}
   if(i===7){
     const a=k==='wrxsti'?1:-1;
     cam.position.set(-2.057,1.05,1.48*a);cam.lookAt(-1.59,.841,.84*a);
   }
   if(i===12){cam.position.set(sp.eye[0]-.082,sp.eye[1]+.045,0);cam.lookAt(.65,.847,0);}
   if(i>=8&&i<12){
     cam.position.set(3.43,1.05,-1.47);cam.lookAt(2.15,.732,-.53);
     if(i===8)c.fn=null;
     else fn.uzyj(k,c,'optyka');
     L.r=0;
   }
   U.uCam.value.copy(cam.position);
   if(i===7){c.fn=null;c.speed=0;fn.uzyj(k,c,'wlew');}
   if(i===4)for(const id of ['drzwiL','szyby','maska','bagaznik','lustra','wycieraczki'])fn.uzyj(k,c,id);
   if(i===5){
     for(let j=0;j<100&&!f.nowe.length;j++)await new Promise(r=>setTimeout(r,20));
     if(!f.nowe.length)throw Error('Nie przygotowano siatki gięcia');
     f.nowe[0].ok=true;c.fn=null;c.dmg.a[0]=.4;c.dmg.n=1;c.dmg.rysuj(0);c.dmg.rysuj(150);}
   for(let j=0;j<(i===5?18:90);j++){
     fn.update(k,c,1/60);
     model.update(k,c,kab?2:0,L,0,1/60,col,cam.position);
   }
   f.begin(cam);fn.begin();
   if(!kab){
     f.add(k,0,0,0,0,col,{...L,pp:i===8?1:0,al:0,gracz:true,nr:.37,optyka:c.fn?.optyka,dm:c.dmg,opuszczenie:c.fn?.v.szyby,lustra:model.stan.lustra},cam.position);
     fn.draw(k,c,c,col,0,false);
   }
   f.end();R.render(scena,cam);
   if(R.getContext().getError())throw Error('WebGL');
   if(i===6&&model.stan.szklo<.4)throw Error('Brak uszkodzenia szyby');
   if(i===0&&R.info.render.calls>22)throw Error('Budżet karoserii');
   console.log(i,R.info.render.calls,R.info.render.triangles);
   await window.zapis(k+i,R.domElement.toDataURL());
 }
};
