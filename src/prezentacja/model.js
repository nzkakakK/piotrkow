import {wlew} from './osprzet.js';
import {pakiet} from './pakiet.js';
import {T} from '../core.js';
import {czytnik} from './stan.js';
import {kokpit} from './kokpit.js';
export function prezentacja(scene){
 const odczyt=czytnik(), modele=new Map();
 let aktywny;
 const tag=q=>{if(q.isMesh)q.userData.klucz='fleetPakiet';};
 const postoj={sp:{},speed:0,gear:0,zga:true};
 return {stan:null,update(k,c,tryb,L,deszcz,dt,col,cam,park){
   if(park){
     c=postoj;tryb=0;
     c.x=park.x;c.z=park.z;c.heave=park.wys??park.y;c.gy=park.y;
     c.yaw=park.yaw;c.roll=park.roll||0;c.pitch=park.pitch||0;
     c.fn=park.fn;c.dmg=park.dm;
   }
   const s=odczyt(k,c,tryb,L,deszcz,dt);
   this.stan=park?null:s;
   if(aktywny){
     aktywny.g.visible=false;
     if(!s||aktywny!==modele.get(k))aktywny.odlamki.visible=false;
   }
   if(!s)return;
   if(!modele.has(k)){
     const g=new T.Group();const odlamki=new T.Group();scene.add(g,odlamki);modele.set(k,{g,odlamki,pakiet:pakiet(g,s.sti,odlamki)});g.traverse(tag);
   }
   const a=aktywny=modele.get(k),g=a.g;
   g.visible=true;g.position.set(c.x,c.heave,c.z);g.rotation.set(c.roll,c.yaw,c.pitch,'YXZ');
   a.odlamki.visible=true;
   const f=c.fn?.v.wlew||0;
   if(f>0&&!a.wlew)a.wlew=wlew(g,s.sti);
   if(a.wlew)a.wlew(f,park?.col||col,tryb<2&&Math.hypot(cam.x-c.x,cam.z-c.z)<22,s.strefy[s.sti?5:4]);
   a.pakiet(s,c,tryb,(cam.x-c.x)**2+(cam.z-c.z)**2<32**2);
   if(s.kab&&!a.kab){
     a.kab=kokpit(s,c);a.kab.g.traverse(tag);a.kab.g.position.set(...c.sp.eye);g.add(a.kab.g);
   }
   if(a.kab)a.kab.g.visible=s.kab;
   if(s.kab)a.kab.update(s,c,col);
 }};
}
