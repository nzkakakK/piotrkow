// sh tools/cienie.sh ostrosc.mjs — pomiar pełnego potoku HDR na wzorcu w ruchu.
import { T,U } from '../src/core.js';
import { createObraz } from '../src/obraz.js';
function test(){
  const R=new T.WebGLRenderer(), gl=R.getContext(), n=96, scena=new T.Scene(), kamera=new T.PerspectiveCamera(60,1,.45,6000);
  R.setSize(n,n); R.info.autoReset=false;
  R.debug.onShaderError=(g,p,a,b)=>{throw Error(g.getProgramInfoLog(p)+g.getShaderInfoLog(a)+g.getShaderInfoLog(b));};
  const ob=createObraz(R,{post:2}), draw=R.render.bind(R), pasek=new Uint8Array(4*n), sk=n/(2*30*Math.tan(Math.PI/6));
  U.uSun.value.set(0,1,0);
  const plansza=new T.Mesh(new T.PlaneGeometry(200,100),new T.ShaderMaterial({
    vertexShader:'varying float x; void main(){ x=position.x; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:`varying float x; void main(){float p=x*${sk};
      float c=p< -10.? .46+.07*sin(p*1.57079633):.25;
      c+=4.*(1.-smoothstep(.24,.62,abs(p-12.)));
      gl_FragColor=vec4(vec3(c),1.);}`}));
  plansza.position.z=-30; scena.add(plansza);
  const wyniki=[];
  for(const taa of [false,true]){
    ob.taa=taa;
    let detal=0,skok=0,otoczka=0,ostatni=0,szczyt=0;
    for(let i=0;i<32;i++){
      const dx=(i%8)*.125;
      kamera.position.x=dx/sk;
      R.info.reset(); ob.render(draw,scena,kamera);
      gl.readPixels(0,48,n,1,gl.RGBA,gl.UNSIGNED_BYTE,pasek);
      if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL');
      if(i<8)continue;
      let a=0,b=0,h=0;
      for(let j=8;j<32;j++){a+=pasek[j*4]*Math.cos(j*Math.PI/2);b+=pasek[j*4]*Math.sin(j*Math.PI/2);}
      detal+=Math.hypot(a,b)/12;
      for(let j=63;j<68;j++)h+=pasek[j*4]/5;
      if(i>8)skok+=Math.abs(h-ostatni);
      ostatni=h;otoczka+=h;szczyt=Math.max(szczyt,pasek[60*4],pasek[59*4]);
    }
    if(detal/24<(taa?14:23)||szczyt<180||szczyt>=255||skok/23>5||R.info.render.calls>(taa?13:12))throw Error(JSON.stringify({taa,detal:detal/24,skok:skok/23,szczyt,rysowania:R.info.render.calls}));
    wyniki.push({taa,detal:detal/24,skok:skok/23,otoczka:otoczka/24,szczyt,rysowania:R.info.render.calls});
  }
  // Błysk na tej samej powierzchni, potem ciągła lampa o tej samej mocy.
  const pik={value:0}, promien={value:0};
  plansza.material=new T.ShaderMaterial({
    uniforms:{pik,promien},
    vertexShader:plansza.material.vertexShader,
    fragmentShader:`uniform float pik,promien;
      void main(){vec2 d=abs(gl_FragCoord.xy-vec2(48.5));
        gl_FragColor=vec4(vec3(.25+(max(d.x,d.y)<=promien?pik:0.)),1.);}`});
  function odczyt(moc,r=0){
    pik.value=moc; promien.value=r; ob.render(draw,scena,kamera);
    gl.readPixels(48,48,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pasek);
    return pasek[0];
  }
  ob.resetHistorii();
  const bezHistorii=odczyt(3.5);
  ob.resetHistorii();
  const tlo=odczyt(0), blysk=odczyt(3.5), po=odczyt(0);
  let lampa;
  for(let i=0;i<8;i++)lampa=odczyt(3.5,2);
  const pomiar={bezHistorii,tlo,blysk,po,lampa};
  if(blysk>bezHistorii-5||lampa<bezHistorii-6||Math.abs(po-tlo)>10)throw Error(JSON.stringify(pomiar));
  wyniki.push(pomiar);
  return JSON.stringify(wyniki);
}
try {document.body.textContent='OK '+test();} catch(e){document.body.textContent=e.stack;}
