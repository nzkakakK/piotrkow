// sh tools/cienie.sh chmury.mjs
// Porównaj przepuszczalność mapy chmur WebGL z próbką światła na CPU.
import { T, U } from '../src/core.js';
import { createSky } from '../src/sky.js';
import { zasloniecie } from '../src/swiatlo.js';

function sprawdz(){
  const r=new T.WebGLRenderer(), gl=r.getContext();
  r.setSize(4,4);
  r.debug.onShaderError=(g,p,a,b)=>{throw Error(g.getProgramInfoLog(p)+g.getShaderInfoLog(a)+g.getShaderInfoLog(b));};
  const scena=new T.Scene(), kamera=new T.PerspectiveCamera();
  const niebo=createSky(scena,r,{post:2,shadowR:66,shadow:0,rain:1});
  const u=niebo.dome.material.uniforms;
  const odczyt=new T.Scene(), widok=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const uv={value:new T.Vector2()}, piksel=new Uint8Array(4);
  const m=new T.ShaderMaterial({
    uniforms:{mapa:u.uCh,punkt:uv},
    vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:'uniform sampler2D mapa;uniform vec2 punkt;void main(){gl_FragColor=vec4(vec3(1.-texture2D(mapa,punkt).a),1.);}'
  });
  odczyt.add(new T.Mesh(new T.PlaneGeometry(2,2),m));
  // Zachowaj prawdziwe położenie próbek i pochodne w mapie Ultra.
  // Wystarcza mały wycinek wokół tarczy.
  const draw=r.render.bind(r);
  r.render=(s,c)=>{
    if(r.getRenderTarget()){
      const x=Math.floor(uv.value.x*2048), y=Math.floor(uv.value.y*2048);
      r.setScissor(x-4,y-4,9,9); r.setScissorTest(true);
      try { draw(s,c); } finally {r.setScissorTest(false);}
    } else draw(s,c);
  };
  niebo.S.speed=0;
  let blad=0,min=1,max=0;
  for(const pr of [0,1]){
    U.uPr.value=pr;
    for(const godzina of [8,10,12,14,16,17.75]){
      niebo.S.hour=godzina;
      niebo.update(0,kamera,new T.Vector3());
      const d=u.sun.value, k=.5/(Math.abs(d.x)+d.y+Math.abs(d.z));
      uv.value.set(.5+(d.x+d.z)*k,.5+(d.x-d.z)*k);
      niebo.chmury();
      draw(odczyt,widok);
      gl.readPixels(1,1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,piksel);
      if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL');
      const cpu=zasloniecie(d,u.t.value,u.cl.value,u.ov.value,pr);
      const gpu=piksel[0]/255;
      blad=Math.max(blad,Math.abs(cpu-gpu));min=Math.min(min,gpu);max=Math.max(max,gpu);
    }
  }
  const wynik=JSON.stringify({blad,min,max});
  if(blad>.08 || max-min<.3) throw Error(wynik);
  return wynik;
}
try { document.body.textContent='OK '+sprawdz(); }
catch(e) { document.body.textContent=e.stack; }
