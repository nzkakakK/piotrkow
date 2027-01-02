import {T,U,std,ramka} from '../src/core.js';
import {reflektory} from '../src/prezentacja/reflektory.js';
import {Damage} from '../src/szkody.js';
function test(){
  const r=new T.WebGLRenderer({preserveDrawingBuffer:true}),gl=r.getContext();
  const scena=new T.Scene(),cam=new T.OrthographicCamera(-7,7,9,-9,.1,60);
  const W=280,H=360;
  r.setSize(W,H);
  r.debug.onShaderError=(g,p,v,f)=>{throw Error(g.getProgramInfoLog(p)+g.getShaderInfoLog(f));};
  const l=new T.SpotLight(0xfff9ef,82,75,.6,1,1.15);
  l.userData.auto=true;
  const t=new T.DataTexture(new Uint8Array(4),1,1);t.needsUpdate=true;
  U.uLight.value=U.uFh.value=t;
  U.uB.value.set(-80,-80,160,160);
  const pod=new T.Mesh(new T.PlaneGeometry(90,90),std({color:0x9ca5af}));
  pod.rotation.x=-Math.PI/2;
  scena.add(pod,l,l.target);
  ramka(r,()=>({scena,kier:[],refl:l}));
  const buf=new Uint8Array(W*H*4),d=new Damage(2.4,.9);
  function rysuj(k,kat,L,R,far=0,fog=false){
    d.a[0]=L?0:.19;d.a[1]=R?0:.19;
    const x=Math.cos(kat),z=-Math.sin(kat);
    cam.up.set(x,0,z);cam.position.set(9*x,18,9*z);cam.lookAt(9*x,0,9*z);
    U.uCam.value.copy(cam.position);
    l.position.set(0,.71,0);l.target.position.set(x,.71,z);
    l.intensity=82+109*far;
    reflektory(l,k,kat,d.lamp(true,false),d.lamp(true,true),far,fog,1);
    r.render(scena,cam);
    gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,buf);
    if(gl.getError())throw Error('WebGL');
    let suma=0,moment=0,dal=0;
    for(let i=0;i<W*H;i++){
      const v=buf[i*4];suma+=v;moment+=v*(i%W+.5-W/2);
      if(i>=W*H*.75)dal+=v;
    }
    return {suma,dal,x:moment/Math.max(1,suma)};
  }
  const wyniki=[];
  for(const k of ['mondeo5','wrxsti'])for(const a of [0,1.31]){
    const L=rysuj(k,a,1,0),R=rysuj(k,a,0,1),oba=rysuj(k,a,1,1),nic=rysuj(k,a,0,0),dl=rysuj(k,a,1,1,1),mg=rysuj(k,a,0,1,0,true);
    if(!(L.x< -6&&R.x>6&&oba.suma>R.suma&&oba.suma>L.suma&&nic.suma===0&&dl.dal>oba.dal&&mg.x>6))
      throw Error(JSON.stringify({L,R,oba,nic,dl,mg}));
    wyniki.push([k,a,L.x.toFixed(2),R.x.toFixed(2)]);
  }
  if(window.zapis)for(const [id,L,R,far] of [['lewa',1,0,0],['obie',1,1,0],['prawa',0,1,0],['drogowe',1,1,1]]){
    rysuj('mondeo5',0,L,R,far);window.zapis(id,r.domElement.toDataURL());
  }
  return wyniki;
}
try{document.body.textContent='OK '+JSON.stringify(test());}catch(e){document.body.textContent=String(e);}
