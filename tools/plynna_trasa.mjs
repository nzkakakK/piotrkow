import { T } from '../src/core.js';
import { naTrasie, kafleTrasy, mocLamp, rozgrzejGeometrie, rozgrzejKafle } from '../src/plynnaTrasa.js';
import { trasaDworca } from '../src/probaDworca.js';
function test(){
  function ok(a,m){if(!a)throw Error(m);}
  const pola=new Set(), t=trasaDworca(), p={};
  for(let i=0;i<9;i++)for(let j=-3;j<8;j++)if(kafleTrasy(i,j)){
    const k=(i%4)*4+j%4;
    ok(!pola.has(k),'Nakładające się kafle');
    pola.add(k);
  }
  for(let m=0;m<t.dl;m+=.25){
    t.kadr(p,m);
    ok(naTrasie(p.x,p.z) && kafleTrasy(Math.floor(p.x/400),Math.floor(p.z/400)),'Trasa '+m);
  }
  ok(!naTrasie(2350,1000),'Wyjazd poza trasę');
  ok(mocLamp(0,1,1,1,1,1)===0 && mocLamp(2,1,0,0,1,1)===82 && mocLamp(2,1,1,0,1,1)===191,'Moc');
  ok(mocLamp(2,1,0,0,0,1)===41 && mocLamp(2,1,1,0,0,0)===0,'Uszkodzenia');
  const r=new T.WebGLRenderer(), gl=r.getContext(), mini=new T.WebGLRenderTarget(1,1);
  const scene=new T.Scene(), kamera=new T.PerspectiveCamera(), zas=new T.Scene();
  zas.overrideMaterial=new T.MeshBasicMaterial();
  const g=new T.SphereGeometry(1,64,32), o=new T.Mesh(g,new T.MeshBasicMaterial());
  o.position.z=-5;scene.add(o);o.visible=false;
  let bajty=0;const bufor=gl.bufferData.bind(gl);
  gl.bufferData=(typ,tab,...reszta)=>{bajty+=tab.byteLength||0;return bufor(typ,tab,...reszta);};
  rozgrzejGeometrie(r,zas,mini,kamera,o);
  const grzanie=r.info.render.triangles, wyslano=bajty;
  ok(grzanie===1 && !o.visible && o.parent===scene && g.drawRange.count===Infinity && !r.getRenderTarget(),'Stan po wysłaniu');
  o.visible=true;r.render(scene,kamera);
  ok(bajty===wyslano && bajty>0 && r.info.render.triangles===g.index.count/3 && !gl.getError(),'Niepełny bufor');
  const pelna=r.info.render.triangles;
  const grupa=new T.Group(), wspolna=new T.BoxGeometry(), m=new T.MeshBasicMaterial();
  const rodzic=new T.Mesh(wspolna,m), dziecko=new T.Mesh(wspolna,m);
  const a=new T.InstancedMesh(wspolna,m,3), b=new T.InstancedMesh(wspolna,m,5);
  rodzic.visible=false;
  rodzic.add(dziecko,a);grupa.add(rodzic,b);
  const kafle=[{g:grupa}];
  let przebiegi=0;
  const rysuj=r.render.bind(r);
  r.render=(...args)=>{przebiegi++;rysuj(...args);};
  rozgrzejKafle(r,zas,mini,kamera,kafle);
  ok(przebiegi===1 && r.info.render.triangles===9,'Przesłanie całego kafla');
  ok(!rodzic.visible && rodzic.children[1]===a && dziecko.parent===rodzic && !zas.children.length && !r.getRenderTarget(),'Powrót do sceny');
  const po=bajty;
  rodzic.visible=true;grupa.position.z=-5;scene.add(grupa);
  a.frustumCulled=b.frustumCulled=false;
  r.render(scene,kamera);
  ok(bajty===po && wspolna.drawRange.count===Infinity && !gl.getError(),'Dodatkowe wysyłanie');
  r.render=()=>{throw Error('test');};
  try {rozgrzejKafle(r,zas,mini,kamera,kafle);}catch(e){ok(e.message==='test','Błąd testu');}
  ok(rodzic.children.length===2 && !zas.children.length && !r.getRenderTarget() && wspolna.drawRange.count===Infinity,'Sprzątanie po błędzie');
  return JSON.stringify({kafle:pola.size,grzanie,pelna,bajty,przebiegi});
}
try{document.body.textContent='OK '+test();}catch(e){document.body.textContent=e.stack;}
