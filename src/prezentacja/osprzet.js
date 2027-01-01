import {T,colMat,build,mat4,sstep} from '../core.js';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
export const lampy=['LED • neutralna biel','Halogen • ciepła biel','Ksenon • chłodna biel','Halogen • selektywny żółty'];
export const barwy=[0xfff9ef,0xffd69a,0xe2edff,0xffc343];
// Zarys zmierzony na błotniku w LOD0. Mk5 ma wlew po lewej, STI po prawej.
export function wlew(parent,sti){
  const znak=sti?1:-1, X=sti?-1.625:-1.55,Y=sti?.803:.867,Z=sti?.837:.845;
  const g=new T.Group(),zawias=new T.Group();
  parent.add(g);g.position.set(X,Y,Z*znak);
  g.rotation.set((sti?.244:.216)*znak,-znak*(sti?.214:.096),0,'YXZ');
  g.add(zawias);zawias.position.x=.076;
  const mat=new T.MeshLambertMaterial();
  const pokrywa=new T.Mesh(new RoundedBoxGeometry(.149,.132,.09,4,sti?.024:.036),mat);
  // Przy cienkiej pokrywie ograniczenie promienia przez grubość omijamy skalą osi Z.
  pokrywa.scale.z=.086;
  pokrywa.position.set(-.076,0,znak*.01);
  zawias.add(pokrywa);
  const detal=colMat({side:T.DoubleSide},{key:'Klapka',wet:0,snow:0});
  const l=[],b=(x,y,z,dx,dy,dz,k)=>l.push([new T.BoxGeometry(dx,dy,dz),mat4(x,y,z*znak),k]);
  const cyl=(r,dep,z,k)=>l.push([new T.CylinderGeometry(r,r,dep,40),mat4(0,0,z*znak,Math.PI/2),k]);
  const tlo=new RoundedBoxGeometry(.153,.136,.09,4,sti?.026:.038);
  l.push([tlo,mat4(0,0,.005*znak,0,0,0,1,1,.09),'#101314']);
  cyl(.051,.006,.009,'#353a3d');cyl(.044,.008,.013,sti?'#101217':'#797d82');
  cyl(.036,.008,.017,'#191a1c');
  if(sti)b(0,0,.023,.059,.012,.008,'#404143');
  else cyl(.022,.002,.022,'#090d11');
  b(.061,0,.013,.024,.044,.014,'#242526');
  const wnetrze=new T.Mesh(build(l),detal);g.add(wnetrze);
  const srodek=new T.Mesh(build([
    [new T.BoxGeometry(.035,.032,.009),mat4(-.014,0,.002*znak),'#25272a'],
    [new T.BoxGeometry(.065,.033,.002),mat4(-.087,0,.005*znak),'#cbc8b8'],
    ...[0,1,2].map(i=>[new T.BoxGeometry(.046,.002,.001),mat4(-.087,.008-i*.007,.003*znak),'#474d50'])
  ]),detal);
  zawias.add(srodek);g.traverse(q=>{if(q.isMesh)q.userData.klucz='fleetPakiet';});
  return (f,col,blisko,d)=>{
    g.visible=blisko&&f>0&&d<.18;
    if(!g.visible)return;
    mat.color.copy(col);zawias.rotation.y=znak*(1.71*sstep(.08,1,f)+.079*sstep(0,.15,f));
    zawias.position.z=znak*.009*sstep(0,.16,f);
    wnetrze.visible=f>.153;
  };
}
export const SZCZELINA=`
 if(uProfil>0. && vPn<.5 && (uProfil>1.5?vDm.z>.7:vDm.z<-.7)){
   bool sti=uProfil>1.5;
   vec2 xy=vDm.xy-(sti?vec2(-1.625,.803):vec2(-1.55,.867));
   float r=sti?.026:.038;
   vec2 q=abs(xy)-vec2(.076,.067)+r;
   float od=abs(length(max(q,0.))+min(max(q.x,q.y),0.)-r);
   float aa=clamp(fwidth(od),.0004,.018);
   float rowek=(1.-smoothstep(.001,.002+aa,od))*min(1.,.004/aa);
   diffuseColor.rgb*=1.-.91*rowek;pG*=1.-rowek;
 }
`;
