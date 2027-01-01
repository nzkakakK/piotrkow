// Historia jest w przestrzeni ekranu bez przesunięcia próbki. RGB jak w buforze sceny,
// A to odległość wzdłuż osi kamery w metrach, także przy zmianie bliskiej płaszczyzny.
import { T } from './core.js';

const FS = `
  uniform sampler2D scena, poprzedni, tD;
  uniform mat4 doPoprzedniej;
  uniform vec2 nf, krok, przesuniecie;
  uniform bool ciaglosc; uniform float czasHistorii;
  void main(){
    float d=texture2D(tD,v).r;
    float z=nf.x*nf.y/(nf.y-d*(nf.y-nf.x));
    vec3 m=texture2D(scena,v).rgb;
    if(!ciaglosc){ gl_FragColor=vec4(m,z); return; }

    vec4 p=doPoprzedniej*vec4(v*2.-1.,d*2.-1.,1.);
    vec2 uv=.5+.5*p.xy/max(p.w,.0001);
    vec4 h=texture2D(poprzedni,uv);
    float oczekiwane=p.w*z;
    float blad=abs(h.a-oczekiwane)/max(oczekiwane,.5);
    float zgodnosc=1.-smoothstep(.007,.032,blad);
    if(p.w<=0. || any(greaterThan(abs(uv-.5),vec2(.5)))) zgodnosc=0.;

    vec3 a=texture2D(scena,v-vec2(krok.x,0.)).rgb;
    vec3 b=texture2D(scena,v+vec2(krok.x,0.)).rgb;
    vec3 c=texture2D(scena,v-vec2(0.,krok.y)).rgb;
    vec3 e=texture2D(scena,v+vec2(0.,krok.y)).rgb;
    // Pojedynczy rozbłysk HDR bez potwierdzenia w sąsiedztwie i
    // poprzedniej klatce. Zachowaj barwę i ciągłe światła oraz nowe tło.
    vec3 otoczenie=max(max(a,b),max(c,e));
    float pik=max(m.r,max(m.g,m.b));
    float prog=max(1.,max(otoczenie.r,max(otoczenie.g,otoczenie.b)))+.14;
    float poprzedniPik=max(h.r,max(h.g,h.b));
    float nadwyzka=max(0.,pik-max(prog,poprzedniPik+.16));
    m*=1.-zgodnosc*(nadwyzka*nadwyzka/(.22+nadwyzka))/max(1.,pik);
    vec3 lo=min(m,min(min(a,b),min(c,e))), hi=max(m,max(max(a,b),max(c,e)));
    // Tło odsłonięte przez pojazd nie może odziedziczyć jego koloru.
    // Przy zmianie refleksu w obrębie jednej powierzchni tolerujemy drobne wahania.
    vec3 historia=clamp(h.rgb,lo-.012,hi+.012);
    vec3 roznica=abs(h.rgb-m);
    float zmiana=max(roznica.r,max(roznica.g,roznica.b));
    float ruch=length((uv-v)/krok);
    // Na gładkich zboczach faktury długi ślad interpolacji usuwa detal.
    // Przy naprzemiennych cienkich liniach sąsiedzi są podobni do siebie.
    vec3 grad=abs(a-b)+abs(c-e);
    float krawedz=smoothstep(.058,.23,max(grad.r,max(grad.g,grad.b)));
    float waga=mix(.89,.68,smoothstep(1.,24.,ruch))*czasHistorii*zgodnosc;
    // Tłumimy podpikselowe drgania, ale skracamy historię na czytelnym konturze.
    // Przy dojeździe siatka okien rozszerza się wokół osi widoku.
    // Wtedy nawet małe przesunięcie środka nie oznacza stabilnego detalu.
    float dojazd=smoothstep(.002,.012,abs(p.w-1.));
    float przemieszczenie=smoothstep(.02,.22,ruch)*(1.-dojazd);
    float spojnosc=1.-smoothstep(.032,.104,zmiana);
    waga*=1.-.60*krawedz*przemieszczenie*spojnosc;
    float szczyt=max(max(m.r,m.g),m.b);
    float hdr=smoothstep(1.,2.,szczyt);
    waga*=1.-mix(.94,.49,hdr)*smoothstep(.17,.48,zmiana);
    waga=min(waga,.91);
    // Blisko kamery ruch auta często różni się od ruchu jezdni.
    waga*=1.-.82*(1.-smoothstep(4.,13.,z))*smoothstep(.4,4.,ruch);

    // Gdy historia odpada, przywracamy środek próbki z sąsiednich pikseli.
    vec2 f=abs(przesuniecie)*(1.-.7*waga);
    vec3 teraz=m+(przesuniecie.x<0.?a-m:b-m)*f.x+(przesuniecie.y<0.?c-m:e-m)*f.y;
    // Częściowa kompensacja kolejnych interpolacji dwuliniowych.
    // Pomijamy duży kontrast, cienkie światła i zmiany głębokości.
    vec3 zakres=hi-lo;
    float amplituda=max(zakres.r,max(zakres.g,zakres.b));
    vec3 detal=m-.25*(a+b+c+e);
    float pasmo=(1.-smoothstep(.15,.38,amplituda))*krawedz*spojnosc;
    // Tylko przy oscylacji niezgodnej z kierunkiem ruchu: pochłaniaj
    // zmienną część sygnału, bez powielania krawędzi odsłoniętego tła.
    float zmienny=(1.-spojnosc)*zgodnosc*(1.-smoothstep(.15,.31,amplituda));
    teraz-=detal*zmienny*.30;
    vec3 kolor=mix(teraz,historia,waga);
    kolor+=clamp(detal,-.035,.035)*pasmo*waga*.84*przemieszczenie;
    gl_FragColor=vec4(clamp(kolor,lo-.012,hi+.012),z);
  }`;

// Osiem par o zerowej średniej. Na postoju bez szumu od przesuwania projekcji.
const X = [0, -.25, .25, -.375, .375, -.125, .125, 0];
const Y = [-1/6, 1/6, -7/18, -1/18, 5/18, -5/18, 1/18, 7/18];

export function createTAA(A, rt, material) {
  const buf = [rt(), rt()];
  const u = { czasHistorii:{value:1},
    scena: { value: A.texture }, poprzedni: { value: null },
    doPoprzedniej: { value: new T.Matrix4() }, ciaglosc: { value: false },
    krok: { value: new T.Vector2() }, przesuniecie: { value: new T.Vector2() }
  };
  const shader = material(FS, u);
  const stara = new T.Matrix4(), teraz = new T.Matrix4(), odwrotna = new T.Matrix4();
  const pozycja = new T.Vector3(), obrot = new T.Quaternion();
  let indeks = 0, faza = 0, gotowe = false, ogniskowa = 0, w = 0, h = 0;
  return {
    reset() { gotowe = false; faza = 0; },
    rysuj(draw, scene, cam, dt=1/60) {
      u.czasHistorii.value=Math.pow(.82,Math.max(.5,Math.min(3,dt*60))-1);
      if (w !== A.vw || h !== A.vh || buf[0].width !== A.width || buf[0].height !== A.height) {
        this.reset();
        w = A.vw; h = A.vh;
        u.krok.value.set(1 / w, 1 / h);
        for (const t of buf) {
          t.setSize(A.width, A.height);
          t.viewport.copy(A.viewport);
        }
      }
      cam.updateMatrixWorld();
      const P = cam.projectionMatrix, el = P.elements;
      const droga = pozycja.distanceTo(cam.position), kat = obrot.angleTo(cam.quaternion);
      const zoom = Math.abs(el[5] - ogniskowa);
      const ciaglosc = gotowe && droga < 9 && kat < .38 && zoom < .16;
      u.ciaglosc.value = ciaglosc;
      gotowe = false;
      teraz.multiplyMatrices(P, cam.matrixWorldInverse);
      // Składamy macierze na CPU w podwójnej precyzji. W shaderze nie odejmujemy
      // od siebie współrzędnych świata odległych o kilometry od punktu startu.
      if (ciaglosc) u.doPoprzedniej.value.multiplyMatrices(stara, odwrotna.copy(teraz).invert());
      const k = ciaglosc ? Math.min(1, h * (droga / 40 + kat + zoom * .25)) : 0;
      const j = u.przesuniecie.value.set(X[faza] * k, Y[faza] * k);
      if (k > 0) faza = (faza + 1) % X.length;
      const x = el[8], y = el[9];
      odwrotna.copy(cam.projectionMatrixInverse);
      el[8] -= 2 * j.x / w; el[9] -= 2 * j.y / h;
      cam.projectionMatrixInverse.copy(P).invert();
      try { draw(scene, cam); }
      finally {
        el[8] = x; el[9] = y;
        cam.projectionMatrixInverse.copy(odwrotna);
      }
      pozycja.copy(cam.position); obrot.copy(cam.quaternion); ogniskowa = el[5];
    },
    polacz(pass, draw) {
      u.poprzedni.value = buf[indeks].texture;
      const wynik = buf[1 - indeks];
      pass(draw, shader, wynik);
      indeks = 1 - indeks;
      stara.copy(teraz);
      gotowe = true;
      return wynik.texture;
    }
  };
}
