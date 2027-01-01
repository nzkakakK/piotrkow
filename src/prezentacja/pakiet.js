import {T,build,colMat,mat4,clamp,sstep,canvas,tex,rng} from '../core.js';
const pi=Math.PI, guma='#181d23',inox='#a1aab2';
const box=(x,y,z,w,h,d,k,ry=0,rz=0)=>[new T.BoxGeometry(w,h,d),mat4(x,y,z,0,ry,rz),k];
const rura=(x,y,z,r,h,k)=>[new T.CylinderGeometry(r,r,h,18),mat4(x,y,z,0,0,pi/2),k];
const siatka=(g,l,m)=>{const a=new T.Mesh(build(l),m);g.add(a);return a;};
function pekniecia(){
  const a=canvas(1024,512),p=a.getContext('2d'),n=rng(317);
  for(const x of [198,812]){
    const y=x===198?328:213;
    for(let i=0;i<19;i++){
      const kat=(i+n())*2*pi/19, len=32+n()*184;
      p.beginPath();p.moveTo(x,y);
      for(let j=1;j<=9;j++){
        const d=j*len/9,b=kat+(n()-.5)*.11;
        const u=x+d*Math.cos(b),v=y+d*Math.sin(b);
        p.lineTo(u,v);
        if(n()<.25){p.lineTo(u+Math.cos(b+.84)*20,v+Math.sin(b+.84)*20);p.moveTo(u,v);}
      }
      p.lineWidth=.8+n()*1.8;p.strokeStyle='rgba(219,240,255,.86)';p.stroke();
    }
  }
  return tex(a,{clamp:true});
}
export function pakiet(g,st,scene){
  const mat=colMat({roughness:.36},{key:'pakiet',rest:{wet:.32,snow:.08},emis:'totalEmissiveRadiance+=vCol.rgb*.024;'});
  const osprzet=new T.Group();g.add(osprzet);
  const x=st?2.168:2.271,y=st?.236:.252,tyl=st?-2.17:-2.27;
  // Cztery wymienne listwy. Odpadnięcie używa animacji w układzie świata.
  const czesci=[];
  const ak=st?'#bc242e':inox;
  function czesc(l,x,y,z){
    const m=siatka(osprzet,l,mat);m.position.set(x,y,z);
    czesci.push({m,p:m.position.clone(),q:new T.Quaternion(),a:new T.Vector3(),b:new T.Vector3(),t:-1});
  }
  const przod=[],tylne=[];
  for(const a of [-1,1]){
    przod.push(box(0,0,a*.26,.27,.043,.53,guma),
      box(-.094,0,a*.664,.351,.045,.316,guma,-a*.36),
      box(.135,.006,a*.245,.008,.01,.49,ak),
      box(.078,.006,a*.63,.009,.01,.295,ak,-a*.36));
    if(st)przod.push(box(-.075,.037,a*.806,.196,.09,.019,guma,-a*.27));
    const prog=[box(0,0,0,1.77,.063,.133,guma),box(.01,.014,a*.068,1.67,.011,.006,ak)];
    if(st)prog.push(box(-.827,.061,a*.032,.095,.134,.07,guma,0,.24));
    czesc(prog,.034,st?.238:.235,a*(st?.817:.821));
    tylne.push(box(0,.01,a*.223,.25,.068,.455,guma),box(-.121,.038,a*.217,.012,.014,.428,ak));
    if(!st)for(const z of [.547]){
      tylne.push(rura(-.054,-.031,a*z,.055,.199,inox),rura(-.066,-.031,a*z,.045,.184,'#0c0d0e'));
    }
    if(st)for(const z of [.12,.34])tylne.push(box(.025,-.028,a*z,.267,.092,.012,'#232a33',0,.1));
  }
  czesc(przod,x,y,0);czesc(tylne,tyl,st?.306:.315,0);
  const szyba=new T.Group();
  szyba.position.set(st?1.035:1.235,st?1.045:1.035,0);
  szyba.rotation.z=st?-.486:-.429;g.add(szyba);
  const ramiona=[];
  for(const a of [-1,1]){
    const m=siatka(szyba,[box(0,0,.162,.015,.013,.324,guma),box(0,.012,.372,.016,.02,.51,'#101419'),
      box(0,.023,.37,.012,.005,.432,'#393c41')],mat);
    m.position.set(-.018,.006,a===-1?-.61:.002);ramiona.push(m);
  }
  let szklo;
  const prog=new T.Group();g.add(prog);
  const blacha=siatka(prog,[box(0,.178,0,1.71,.045,1.35,'#252526'),...[-.45,-.22,0,.22,.45].map(z=>box(0,.148,z,1.58,.018,.037,'#555052'))],mat);
  const dol=siatka(prog,[-.42,-.22,0,.21,.43].map((z,i)=>box(.13,.135,z,.62+i*.14,.009,.023,inox)),mat);
  const m0=new T.Quaternion(),m1=new T.Quaternion(),e=new T.Euler();
  let ostatnie;
  return function(s,c,tryb,blisko){
    const z=s.strefy, zmiana=ostatnie!==c.dmg;
    ostatnie=c.dmg;
    szyba.visible=tryb!==3&&blisko;
    for(const r of ramiona)r.rotation.y=-.065-1.42*s.wycieranie;
    if(s.szklo>0&&s.kab&&!szklo){
      szklo=new T.Mesh(new T.PlaneGeometry(1.34,.73),new T.MeshBasicMaterial({map:pekniecia(),transparent:true,depthWrite:false,side:T.DoubleSide}));
      szklo.userData.klucz="fleetPakiet";szklo.rotation.set(-pi/2,0,pi/2);szklo.position.set(-.38,-.015,0);szyba.add(szklo);
    }
    if(szklo){szklo.visible=s.szklo>0&&s.kab;szklo.material.opacity=s.szklo*.87;}
    osprzet.visible=blisko&&tryb<2;
    prog.visible=osprzet.visible&&(Math.abs(c.roll)>.32||c.lot>.1||s.rysa>0);
    dol.visible=s.rysa>0;dol.scale.x=.1+.9*s.rysa;
    blacha.rotation.z=s.rysa*.031;
    for(let i=0;i<4;i++){
      const r=czesci[i],m=r.m,side=i<2,zn=i%2?1:-1;
      const d=side?z[i+4]:Math.max(z[2*i-4],z[2*i-3]);
      if(zmiana||(!c.dmg?.any&&r.t>=0)){
        if(m.parent!==osprzet)osprzet.add(m);
        m.visible=true;m.scale.setScalar(1);r.t=-1;
      }
      if(r.t<0){
        m.position.copy(r.p);
        if(side)m.position.z-=zn*d*.72;
        else m.position.x+=zn*d*.84;
        m.position.y-=Math.min(.11,d*.38);
        m.rotation.set(side?zn*d:0,side?0:(z[2*i-4]-z[2*i-3])*.49,side?0:zn*d*.49);
        if(!c.dmg?.any||d<(side?.18:.31))continue;
        // Zachowaj dokładną pozę montażu, potem łuk do punktu opadnięcia.
        m.getWorldPosition(r.a);m.getWorldQuaternion(r.q);
        r.b.copy(r.a);r.b.y=(c.gy||0)+.057;
        const dx=clamp((c.u||0)*.24,-4,4)+(!side?zn*.82:0),dz=side?zn*1.36:.52;
        r.b.x+=dx*Math.cos(c.yaw)+dz*Math.sin(c.yaw);
        r.b.z+=dz*Math.cos(c.yaw)-dx*Math.sin(c.yaw);
        scene.add(m);r.t=0;
      }
      if(r.t>5){m.visible=false;continue;}
      r.t+=s.dt;
      const u=Math.min(1,r.t/.58);
      m.position.lerpVectors(r.a,r.b,1-(1-u)**2);
      m.position.y+=.46*Math.sin(u*pi)+.067*Math.sin(pi*clamp((r.t-.58)/.22,0,1));
      m1.setFromEuler(e.set(0,czyKat(r.q)+zn*.7,0,'YXZ'));
      m.quaternion.copy(r.q).slerp(m1,u).multiply(m0.setFromEuler(e.set(2*pi*u,0,0)));
      m.scale.setScalar(1-sstep(4,5,r.t));
    }
  };
  function czyKat(q){return e.setFromQuaternion(q,'YXZ').y;}
}
