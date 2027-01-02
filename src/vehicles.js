import { powlokaKola, wysokoscPiasty } from './widokKol.js';
import {SZCZELINA} from './prezentacja/osprzet.js';
import {panorama,mikroLakier,PIGMENT,PROFIL} from './prezentacja/lakier.js';
import { POWLOKA } from './powloka.js';
// Wygląd pojazdów: pełny model Laguny gracza oraz instancje pozostałych aut z kołami i światłami
import { T, U, std, patch, canvas, tex, clamp, damp, CIENIE } from './core.js';
import { zbudujKolo, DOBOR2 } from './kola.js';
import { WARIANTY, EL, doloz, tablice, malowanie } from './auta.js';
import { DENT, DENTF, dentDepth } from './szkody.js';
import { relU } from './teren.js';
import { rysujTablice } from './tablica.js';
import { zagescWTle } from './zageszczanie.js';
import { DETAL, KLOSZE, LINIE, TABLICA, lampaTyp } from './klosze.js';
export { createLaguna } from './laguna.js';
const V = (x, y, z) => new T.Vector3(x, y, z);
export const MZK = new T.Color('#2fae2b'); // zieleń autobusów MZK
export const COLORS = ['#d9d8d2', '#17181b', '#8f959a', '#45484d', '#6e1418', '#1c3a66', '#b4b7b8', '#26272b', '#8f2a1c', '#24463a', '#4a3a2c', '#2b5f78', '#a8823a'].map(c => new T.Color(c));
/* wnętrze widziane przez szybę: promień od kamery wpada do prostopadłościanu kabiny i trafia w deskę, kierownicę, fotele, ludzi albo wylatuje oknem po drugiej stronie.
   Wynik jest gotowym światłem (nie przechodzi przez oświetlenie karoserii); szyby za kierowcą są przyciemniane */
const CAB = `
  float ell(vec3 o,vec3 d,vec3 c,vec3 r){ vec3 a=(o-c)/r,b=d/r; float k=dot(b,b),m=dot(a,b),q=m*m-k*(dot(a,a)-1.); return q<0.?1e3:(-m-sqrt(q))/k; }
  float cT; vec3 cC,cN; void eo(vec3 p,vec3 d,vec3 c,vec3 r,vec3 k){ float e=ell(p,d,c,r); if(e>-.02&&e<cT){ cT=e; cC=k; cN=normalize((p+d*e-c)/(r*r)); } }
  vec3 hf(float n){ return n<.3?vec3(.022,.014,.010):n<.55?vec3(.07,.038,.018):n<.72?vec3(.19,.12,.05):n<.88?vec3(.20,.19,.18):vec3(.012,.011,.012); }
  void osoba(vec3 p,vec3 d,float z,float n,float prow){ vec3 h=vec3(vSt.x+.07,vSt.y+(n-.5)*.05,z),sk=n<.85?vec3(.27,.155,.105):vec3(.15,.08,.05),kol=fract(n*5.3)<.22?vec3(.20,.035,.03):fract(n*5.3)<.45?vec3(.035,.06,.13):fract(n*5.3)<.62?vec3(.32,.30,.27):fract(n*5.3)<.8?vec3(.03,.032,.036):vec3(.09,.105,.07);
    float a=cT;
    float detal=1.-smoothstep(5.,12.,length(vCL));
    vec3 wlos=hf(fract(n*3.7));
    eo(p,d,h,vec3(.099,.132,.083),sk);
    if(cT<a){
      vec3 q=p+d*cT-h;
      float oko=length((vec2(abs(q.z),q.y)-vec2(.032,.009))*vec2(.54,1.));
      float czolo=smoothstep(.047,.062,q.y-.28*q.x);
      float skron=1.-smoothstep(-.037,.018,q.x);
      cC=mix(sk,wlos,max(czolo,skron*smoothstep(-.077,.014,q.y)));
      if(q.x>.045){
        cC*=1.-detal*(.43*(1.-smoothstep(.004,.012,oko))+.2*(1.-smoothstep(.012,.026,oko)));
        cC*=1.-.24*detal*(1.-smoothstep(.003,.009,abs(q.y+.054)))*(1.-smoothstep(.018,.029,abs(q.z)));
      }
    }
    eo(p,d,h+vec3(-.022,.052,0.),vec3(.099,.090,.086),wlos*.68);
    if(detal>.001){
      eo(p,d,h+vec3(.093,-.012,0.),vec3(.022,.031,.015)*detal,sk*.94);
      eo(p,d,h+vec3(-.012,-.013,d.z>0.?-.079:.079),vec3(.016,.029,.012)*detal,sk*.82);
    }
    eo(p,d,h-vec3(.03,.16,0.),vec3(.06,.10,.055),sk*.8); eo(p,d,h-vec3(.05,.46,0.),vec3(.135,.29,.215),kol); eo(p,d,h-vec3(.03,.27,0.),vec3(.09,.075,.235),kol);
    if(cT<a && detal>0.){
      vec3 q=p+d*cT-h;
      float pas=abs(q.z-sign(z)*(.39+q.y*.87));
      if(q.y<-.218 && q.x>-.078) cC=mix(cC,vec3(.012,.014,.017),detal*(1.-smoothstep(.020,.030,pas)));
    }
    if(prow>.5) for(int i=0;i<2;i++){ float s=i==0?-1.:1.; // Pochylone ramię od barku do łokcia.
      vec3 lok=h+vec3(.104,-.345,s*.185);
      vec3 ram=p-lok;
      ram.y+=.55*ram.x;
      eo(ram,vec3(d.x,d.y+.55*d.x,d.z),vec3(0.),vec3(.165,.068,.062),kol*.9); eo(p,d,h+vec3(.31,-.372,s*.165),vec3(.14,.041,.039),fract(n*7.7)<.5?kol*.9:sk); eo(p,d,h+vec3(.43,-.33,s*.155),vec3(.04,.045,.03),sk); } }
  vec3 cabin(vec3 gl,vec3 p){ if(vSt.y<.1) return vec3(.012,.016,.02); vec3 d=normalize(p-vCL); d=mix(vec3(-1.),vec3(1.),step(vec3(0.),d))*max(abs(d),vec3(.00001)); bool dwa=vSt.w>1.5||vSt.w<.5; vec3 hi=vec3(vSt.x+1.08,vSt.y+.20,abs(vSt.z)+.36),lo=vec3(vSt.x-(dwa?1.95:.62),vSt.y-.85,-hi.z); p=clamp(p,lo,hi);
    vec3 tt=max((lo-p)/d,(hi-p)/d); float t=min(tt.x,min(tt.y,tt.z)); vec3 q=p+d*t; float u=vSt.x-q.x,pas=vSt.y-.29; bool okno=false; vec3 sw=uHor*.62+uTop*.18+uSunC*.16; sw+=uLamp*vec3(.05,.034,.016)+vFl.y*vec3(.62,.50,.33);
    cT=t; cN=vec3(0.,1.,0.); cC=vec3(.018); if(tt.y<=t) cC=d.y>0.?vec3(.15,.145,.135):vec3(.012); else if(tt.z<=t) okno=q.y>pas&&q.y<vSt.y+.145&&!(u>.20&&u<.31)&&!(u>1.10&&u<1.19)&&u<(dwa?1.72:.30)&&u>-.62-(vSt.y-q.y)*1.2; else okno=q.y>pas+(d.x>0.?-.02:.03)&&q.y<vSt.y+.13&&(d.x>0.||dwa)&&abs(q.z)<hi.z-.13;
    for(int i=0;i<2;i++){ float z=i==0?-vSt.z:vSt.z; vec3 s=vec3(vSt.x-.17,vSt.y-.43,z); eo(p,d,s,vec3(.10,.40,.23),vec3(.030,.030,.034)); eo(p,d,s+vec3(-.03,.47,0.),vec3(.067,.119,.135),vec3(.036,.036,.040)); } if(dwa){ eo(p,d,vec3(vSt.x-1.06,vSt.y-.50,0.),vec3(.13,.36,hi.z-.08),vec3(.028,.028,.032)); for(int i=0;i<2;i++) eo(p,d,vec3(vSt.x-1.10,vSt.y-.11,i==0?-.36:.36),vec3(.062,.102,.12),vec3(.032)); }
    eo(p,d,vec3(vSt.x+.98,vSt.y-.50,0.),vec3(.44,.21,hi.z+.3),vec3(.022,.022,.024)); { float sx=vSt.x+.50,den=d.x+d.y*.35,tw=abs(den)<.00001?-1.:(sx-p.x-(p.y-vSt.y+.36)*.35)/den; vec2 k=(p+d*tw).yz-vec2(vSt.y-.35,-vSt.z); float r=length(k); if(tw>0.&&tw<cT&&(abs(r-.175)<.015||r<.055||r<.17&&abs(k.x+.01)<.018)){ cT=tw; cC=vec3(.014); cN=vec3(-.5,.8,0.); } }
    // Profilowany daszek zegarów oraz lusterko nad szybą.
    float skalaKab=1.-smoothstep(9.,15.,length(vCL)); if(skalaKab>.001){
      eo(p,d,vec3(vSt.x+.79,vSt.y-.298,-vSt.z),vec3(.21,.084,.226)*skalaKab,vec3(.014,.016,.019));
      eo(p,d,vec3(vSt.x+.56,vSt.y+.086,0.),vec3(.033,.039,.127)*skalaKab,vec3(.018,.019,.021));
      eo(p,d,vec3(vSt.x+.56,vSt.y+.15,0.),vec3(.014,.081,.013)*skalaKab,vec3(.018));
    }
    if(vSt.w>.5){ osoba(p,d,-vSt.z,vRd,1.); if(fract(vRd*7.31)<.36&&vRd<.985) osoba(p,d,vSt.z,fract(vRd*3.17+.31),0.); }
    vec3 c; if(cT<t){ vec3 h=p+d*cT; float gora=smoothstep(vSt.y-.75,vSt.y-.05,h.y); float cienDachu=1.-.36*smoothstep(vSt.y-.08,vSt.y+.17,h.y);
      c=cC*sw*(.32+.67*max(cN.y,0.)+.42*abs(cN.z)+.36*max(cN.x,0.))*(.25+.85*gora)*cienDachu; } else if(okno){
      /* Tło widać tylko przez drugą szybę, gdy po drodze nie ma fotela ani pasażera. */
      vec3 I=normalize(vW-uCam);
      vec3 ob=mix(uHaze*vec3(.17,.17,.15),mix(uHaze*.46,uHor,smoothstep(.06,.4,I.y)),smoothstep(-.13,.19,I.y));
      c=ob*vec3(.47,.53,.54);
    } else c=cC*sw*(.3+.5*smoothstep(vSt.y-.7,vSt.y,q.y));
    // Stopniowe przejście przy słupku i lekkie przyciemnienie pod dachem.
    float tyl=dwa ? 1.-smoothstep(-.32,-.16,vDm.x-vSt.x) : 0.;
    float ciem=mix(.80,fract(vRd*11.7)<.55?.30:.57,tyl);
    float pasGorny=smoothstep(.035,.19,vDm.y-vSt.y);
    return c*ciem*mix(vec3(.93,1.,.97),vec3(.66,.81,.82),pasGorny)+uHaze*.004; }`;
/* siatka na daleki plan: wierzchołki z jednej kratki (i tej samej części auta) schodzą się w jeden */
/* Kierunki powierzchni w prostszej siatce brane z dokładnego modelu: gotowe siatki dalekie miały je połamane i lakier dostawał czarne plamy, a światło na nim przeskakiwało przy zmianie odległości */
function wygladz(g, d) {
  const K = .07, M = new Map(), kl = (a, b, c) => (a + 200) * 160000 + (b + 200) * 400 + c + 200, q = v => Math.floor(v / K), n = g.A.length, G = new Float32Array(n * 3), N = new Float32Array(g.N); for (let i = 0; i < d.A.length; i++) { const k = kl(q(d.P[i * 3]), q(d.P[i * 3 + 1]), q(d.P[i * 3 + 2])); let l = M.get(k); if (!l) M.set(k, l = []); l.push(i); }
  for (let i = 0; i < g.I.length; i += 3) { const [a, b, c] = [g.I[i] * 3, g.I[i + 1] * 3, g.I[i + 2] * 3], P = g.P, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const e of [a, b, c]) { G[e] += x; G[e + 1] += y; G[e + 2] += z; } }
  for (let i = 0; i < n; i++) { const o = i * 3, X = g.P[o], Y = g.P[o + 1], Z = g.P[o + 2], l = Math.hypot(G[o], G[o + 1], G[o + 2]) || 1, gx = G[o] / l, gy = G[o + 1] / l, gz = G[o + 2] / l, a = q(X), b = q(Y), c = q(Z); let sx = 0, sy = 0, sz = 0, ox = 0, oy = 0, oz = 0, wp = 0, wo = 0; for (let e = -1; e < 2; e++) for (let f = -1; f < 2; f++) for (let h = -1; h < 2; h++) for (const j of M.get(kl(a + e, b + f, c + h)) || []) { if (d.A[j] !== g.A[i]) continue; const p = j * 3, r = (d.P[p] - X) ** 2 + (d.P[p + 1] - Y) ** 2 + (d.P[p + 2] - Z) ** 2, t = d.N[p] * gx + d.N[p + 1] * gy + d.N[p + 2] * gz; if (r > .0049 || Math.abs(t) < .35) continue; const w = Math.exp(-r / .0009) * t * t; /* część ścian ma odwrócony obieg: wygrywa strona, za którą stoi dokładny model */ if (t > 0) { wp += w; sx += d.N[p] * w; sy += d.N[p + 1] * w; sz += d.N[p + 2] * w; } else { wo += w; ox += d.N[p] * w; oy += d.N[p + 1] * w; oz += d.N[p + 2] * w; } } if (wo > wp * 1.5) { sx = ox; sy = oy; sz = oz; } const L = Math.hypot(sx, sy, sz); if (L > 1e-4) { N[o] = sx / L; N[o + 1] = sy / L; N[o + 2] = sz / L; } else if (l > 1e-9) { N[o] = gx; N[o + 1] = gy; N[o + 2] = gz; } }
  g.N = N; return g; }
function uprosc(g, k, dokl) {
  const M = new Map(), nr = new Int32Array(g.A.length), wz = []; for (let i = 0; i < g.A.length; i++) { const n = [0, 1, 2].map(j => Math.round(g.N[i * 3 + j] * .9)), q = [0, 1, 2].map(j => Math.round(g.P[i * 3 + j] / k)).join() + ',' + g.A[i] + ',' + n + (dokl ? ',' + Math.round(g.U[i * 2] * 40 * dokl) + ',' + Math.round(g.U[i * 2 + 1] * 40 * dokl) : ''); let v = M.get(q); if (v === undefined) { v = wz.length; M.set(q, v); wz.push(i); } nr[i] = v; }
  const I = []; for (let i = 0; i < g.I.length; i += 3) { const a = nr[g.I[i]], b = nr[g.I[i + 1]], c = nr[g.I[i + 2]]; if (a !== b && b !== c && a !== c) I.push(a, b, c); } const w = (T_, s, n) => { const o = new T_(wz.length * n); wz.forEach((i, j) => { for (let e = 0; e < n; e++) o[j * n + e] = s[i * n + e]; }); return o; };
  return { P: w(Float32Array, g.P, 3), N: w(Float32Array, g.N, 3), A: w(Float32Array, g.A, 1), C: w(Float32Array, g.C, 4), U: w(Float32Array, g.U, 2), I: new Uint16Array(I) };
}
export function createFleet({ buf, at, head }, scene, Q, AU) {
  const PC = [[1, 1, 1], '#2c4450', '#26242b', '#201e25', '#b9babd', '#a9adb2', '#a5241f', '#a5241f', '#e0984a', '#b9581c', '#dcd8d2', '#232128', '#8b8e94', '#f2ede0', '#a5241f', '#201e25', '#ece8dc', '#e8b62c', '#27467e', '#d9752b', '#8a5f3c', '#8b8d92', '#b3302c', '#3f7a5c'].map(c => Array.isArray(c) ? new T.Color(1, 1, 1) : new T.Color(c));
  const biala = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); biala.needsUpdate = true; const uTab = { value: tablice() };
  /* osobne materiały: 0 blacha i reszta, 1 szyby z wnętrzem i lampy; do tego wersja uszkodzona. Wnętrze kabiny liczy się tylko tam, gdzie widać je przez szybę */
  const texy = new Set(); const mat = (tx, liv, d, lm, lr, el, kl, li, ta, la, profil=0, pbr=[]) => { for (const t of [tx, liv, uTab.value,...pbr]) if (t) texy.add(t); const O = { key: 'fleet', snow: .8, wet: .4, gloss: 'pG',
    warstwa: POWLOKA, uniforms: { uPC: { value: PC }, uTab, uEl: { value: el ? 1 : 0 }, uTex: { value: tx || biala }, uProfil:{value:profil},uNieboAuta:{value:profil?panorama():biala},uBarwa:{value:pbr[0]||biala},uRelief:{value:pbr[1]||biala}, uLiv: { value: liv || (profil ? mikroLakier() : biala) }, uLm: { value: new T.Vector3(...(lm || [0, 0, 0])) }, uLd: { value: new T.Vector4(...(d || [0, 1, 1]), liv ? 1 : 0) }, uTa: { value: new T.Vector3(...(ta || [0, 0, 0])) }, uTn: U.uNight, uLa: { value: new T.Vector4(...(la || [0, 9, 2, 0])) }, uLi: { value: new T.Vector4(...(li || [0, 0, 0, 0])) }, uKl: { value: new T.Vector4(...(kl || [0, 0, 0, 0])) }, uLr: { value: new T.Vector3(...(lr || [0, 0, 0])) } }, vhead: DENT + 'uniform vec3 uCam; attribute vec4 aC; attribute vec2 aU; varying vec2 vU; varying float vZ; varying vec3 vOn; flat varying vec3 vIC; flat varying float vTx,vPn; attribute vec2 aH; attribute vec4 iA,iB; varying vec4 vDm; flat varying float vK; attribute float aP; attribute vec4 iCol; attribute vec4 iLt; attribute vec4 aS; flat varying vec4 vSt; flat varying vec3 vCL; uniform vec3 uPC[24]; flat varying float vG; flat varying float vRd; flat varying vec3 vPC,vPE; flat varying vec4 vLt; flat varying vec3 vFl;',
    vert: '/* w iLt.y: hamulec + 2 wsteczny + 4 lampka w kabinie + 8 opuszczone szyby */ /* Gracz ma stały numer .37. Zakresy 2..3 i 4..5 kodują obrót lusterek bez nowego atrybutu. */ if(abs(iCol.a)>2.){ bool sti=abs(iCol.a)>=4.; float z=abs(position.z),x=sti?.59:.70; if(abs(position.x-x)<.184 && position.y>.965 && position.y<1.17 && z>.787){ float a=(abs(iCol.a)-(sti?4.:2.))*smoothstep(.787,.858,z)*1.13; vec2 p=vec2(position.x-x,z-.798); transformed.xz=vec2(x,sign(position.z)*.798)+vec2(1.,sign(position.z))*(mat2(cos(a),sin(a),-sin(a),cos(a))*p); }} float opt=floor(iLt.y/2048.),ly=iLt.y-opt*2048.,okn=floor((ly+.125)/8.); ly-=8.*okn; if(okn>1.)okn=(okn-1.)/128.; float kb=step(3.5,ly); ly-=4.*kb; float rv=step(1.5,ly),ham=ly-2.*rv,poz=iLt.x<.04?0.:iLt.x<.1?.8:smoothstep(.15,.6,iLt.x)*min(iLt.x,1.2); vFl=vec3(poz,kb,opt+.5*okn); vLt=vec4(iLt.x,ham,position.z<0.?iLt.z:iLt.w,rv); vec4 dq=vec4(0.); float dl=0.; int p=int(aP+.5);\n#if DM==1\n if(aH.x>0.){ dq=dent(position,iA,iB,aH); transformed+=dq.xyz; if(p==24){ /* tablica gnie się razem ze zderzakiem, wisi na jednej śrubie, a przy mocnym uderzeniu odpada */ float pu=position.x>0.?max(iA.x,iA.y):max(iA.z,iA.w), zw=smoothstep(.17,.24,pu)*step(pu,.30); transformed.y-=zw*(position.z+.26)*.62; transformed.x+=sign(position.x)*(sin(position.z*19.+position.y*7.)*.05*smoothstep(.05,.2,pu)+.012); if(pu>.30) transformed=vec3(0.,-4.,0.); } dl=dLamp(position,iA); } vDm=vec4(position,p==1?dGlass(position,iA,iB,max(aH,vec2(.1))):dq.w);\n#else\n vDm=vec4(position,0.);\n#endif\n vK=p==0&&aH.x>0.?1.:p==1?2.:0.; vU=aU; vOn=normal; vIC=iCol.rgb; vPn=aP; vTx=aC.w< -1.5?-1.:max(aC.w,0.); vZ=aC.w>=1.?(aC.w-1.)/.9:max(aC.w,0.)/.45; float side=position.z<0.?iLt.z:iLt.w; vPC=p==0?iCol.rgb:p==12&&aC.w<0.&&iLt.x>0.?uPC[p]*iLt.x:aC.w>=0.&&(p<5||p>9&&p<14)&&p!=1?aC.rgb:p<24?uPC[p]:vec3(1.); mat3 im3=mat3(instanceMatrix); vCL=(uCam-instanceMatrix[3].xyz)*im3; vSt=aS*vec4(1.,1.,1.,iCol.a>=0.?1.:0.); vRd=abs(iCol.a)>2.?.37:fract(abs(iCol.a)); /* stały numer auta: tablica, brud i kierowca nie zależą od miejsca */ vK=p==0&&aH.x<=0.?3.:p==16?3.:vK; if(p==24) vK=4.; vG=p==0?1.:p==1||p==5?1.35:p==4||p==12?.5:0.; vPE=p==5?vec3(1.,.93,.75)*iLt.x*1.3:p==6||p==14?vec3(1.,.045,.02)*(poz*.55+ham*2.2):p==7?vec3(1.,.05,.022)*ham*3.:p==8||p==9?vec3(1.,.5,.05)*side*1.5:p==15?vec3(1.,.6,.12):vec3(0.); if(p>4&&p<10 || (p==4 && opt>=4.)) vFl.y=dl;', fhead: DENTF + 'uniform float uProfil; uniform sampler2D uTex,uTab,uLiv,uBarwa,uRelief,uNieboAuta; uniform float uEl; uniform vec4 uLd; uniform vec3 uLm; varying vec2 vU; varying float vZ; varying vec3 vOn; flat varying vec3 vIC; flat varying float vTx,vPn; varying vec4 vDm; flat varying float vK; flat varying float vG; flat varying float vRd; flat varying vec4 vSt; flat varying vec3 vCL,vPC,vPE; flat varying vec4 vLt; flat varying vec3 vFl; uniform vec3 uLr; uniform vec4 uKl,uLi,uLa; uniform vec3 uTa; uniform float uTn;\n#if CZ==1\n' + CAB + '\n#endif\n',
    color: `diffuseColor.rgb=vPC; float szybaDown=fract(vFl.z)*2.; float pG=vG,sz=0.,lkr=0.,lakS=0.; /* lkr: ile w tym miejscu lakieru, żeby czerwone auto nie świeciło całe */
 vec4 tq=texture2D(uTex,vU); if(vTx>.5&&vK!=2.){ float lm_=clamp((1.-tq.a)*1.645,0.,1.); lkr=lm_; diffuseColor.rgb=mix(tq.rgb*(vPn<.5||vPn>4.5&&vPn<9.5?vec3(1.):vPC),vIC*tq.rgb*1.47,lm_); if(vPn<.5){ /* białe obwódki i barwne plamy tekstury przy progach, nadkolach i wydechach */ if(vDm.y<.60&&min(tq.r,min(tq.g,tq.b))>.42&&lm_<.6) diffuseColor.rgb=mix(diffuseColor.rgb,vIC*.9,.9); if(vDm.x<-1.7&&vDm.y<.40){ float sz_=dot(tq.rgb,vec3(.33)); if(max(abs(tq.r-tq.g),abs(tq.g-tq.b))>.03&&lm_<.5) diffuseColor.rgb=vec3(sz_)*.9; } } if(vPn<.5) pG=mix(.25,1.,lm_); }
      vec3 em=vPE; if(vTx>.5&&vPn>4.5&&vPn<5.5) em*=.14+.85*smoothstep(.02,.6,dot(tq.rgb,vec3(.33))); /* klosz świeci według rysunku lampy */
#if CZ==0
 if(uLm.z>1.5&&vLt.x>.05&&vPn<1.5&&vDm.x>uLd.x-.52){ vec2 lq=vec2(abs(vDm.z)-uLm.y,vDm.y-uLm.x); float jas=dot(diffuseColor.rgb,vec3(.33)), s1=smoothstep(.055,.028,length(lq-vec2(.05,0.)))+smoothstep(.055,.028,length(lq+vec2(.06,0.))), ob=smoothstep(.17,.11,length(lq*vec2(.72,1.45))); em+=vec3(1.,.93,.78)*vLt.x*smoothstep(.45,.2,lkr)*ob*(s1*2.6+jas*1.1); }
 if(uLr.z>.5&&vFl.x+vLt.y>.05&&vPn<1.5&&vDm.x<.55-uLd.x){ vec2 lq=vec2(abs(vDm.z)-uLr.y,vDm.y-uLr.x); float cz_=smoothstep(.08,.30,diffuseColor.r-max(diffuseColor.g,diffuseColor.b)*1.6)*smoothstep(.34,.20,length(lq)); if(vTx>.5) em+=vec3(1.,.040,.016)*cz_*smoothstep(.45,.2,lkr)*(vFl.x*.75+vLt.y*2.6); }
#endif
#if CZ==1
 if(uLm.z>.5&&vPn>4.5&&vPn<5.5&&vTx<.5){ /* reflektor: ciemna głębia, chromowany odbłyśnik z soczewką, pas świateł dziennych */
        vec2 lq=vec2(abs(vDm.z)-uLm.y,(vDm.y-uLm.x)*1.12); float a1=length(lq-vec2(.050,-.004)),a2=length(lq+vec2(.052,.004)),a0=min(a1,a2), r1=.030, ob=smoothstep(r1+.0035,r1+.001,a0)*smoothstep(r1-.006,r1-.0035,a0), so=smoothstep(r1-.003,r1-.006,a0); float pas=smoothstep(.0065,.0035,abs(lq.y+.046-abs(lq.x)*.10))*smoothstep(.115,.095,abs(lq.x)); vec2 sl=a1<a2?lq-vec2(.050,-.004):lq+vec2(.052,.004); float bl=smoothstep(.0085,.003,length(sl-vec2(-.008,.011)))+.35*smoothstep(.016,.004,length(sl-vec2(.007,-.010)));
        diffuseColor.rgb=vec3(.030,.033,.038)*(1.+1.6*smoothstep(-.05,.07,lq.y))+vec3(.012)*step(.5,fract((lq.x+lq.y*.4)*70.))*smoothstep(.034,.05,a0); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.21,.225),ob); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.016,.019,.026)+vec3(.05,.055,.07)*smoothstep(-.02,.03,sl.y)+vec3(.45)*bl,so); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.34,.35),pas*.8); em=vPE*(so*3.4+ob*1.2+.035+pas*(1.2+4.*step(vPE.x,.4))); pG=1.2; }

#endif
#if CZ==1||LT==1
      if(uLr.x>.1&&vDm.x<-.9&&vK!=2.&&vK!=4.&&(vPn>5.5&&vPn<9.5||uLr.z>.5&&vPn<1.5)){ /* tylna lampa: klosz z rastrem, rura świateł pozycyjnych, pole stopu, kierunkowskaz i biały wsteczny */
        vec2 q=vec2(abs(vDm.z)-uLr.y,vDm.y-uLr.x); bool wl=vPn>5.5||(vTx>.5&&lkr<.35&&abs(q.x)<.085&&abs(q.y)<.075&&dot(diffuseColor.rgb,vec3(1.,-1.6,-.6))>.0);
        if(wl){ vec2 rs=fract(vec2(vDm.z+vDm.x*.6,vDm.y)*46.)-.5; float fac=mix(.62+.75*(1.-smoothstep(.05,.55,length(rs))),.86,smoothstep(5.,16.,length(vCL))), blis=smoothstep(.42,.24,abs(q.y))*step(abs(vDm.z),2.);
          if(abs(vDm.z)<.24&&q.y>.12){ em=vec3(1.,.045,.02)*vLt.y*3.2*fac; } else if(q.y<-.22){ em=vec3(0.); diffuseColor.rgb=vec3(.20,.012,.01)*fac; }
          else { float cof=smoothstep(.052,.044,abs(q.x+.035))*smoothstep(.024,.017,abs(q.y+.030)), kie=smoothstep(.026,.018,abs(q.y-.040))*step(-.05,q.x), rur=smoothstep(.020,.008,abs(length(q*vec2(1.,1.5))-.062));
            vec3 kl=vec3(.26,.014,.012)*fac; kl=mix(kl,vec3(.42,.43,.44)*fac,cof); if(vPn>5.5) diffuseColor.rgb=mix(kl,diffuseColor.rgb,step(3.5,uLr.x)); pG=1.25;
            em=vec3(1.,.040,.016)*(vFl.x*(.22+1.5*rur)*.8+vLt.y*3.4*fac)*(1.-cof)+vec3(1.,.36,.03)*vLt.z*3.*kie*fac+vec3(1.,.97,.90)*vLt.w*3.2*cof*fac; if(vLt.z>.1&&kie>.3) em.gb+=vec2(.1,0.); } } }

#endif
#if CZ==0

      if(vK==4.){ float nr=vRd>.985?31.:floor(vRd*31.4); vec2 tu=(vec2(mod(nr,4.),floor(nr/4.))+clamp(vU,.01,.99))/vec2(4.,8.); diffuseColor.rgb=texture2D(uTab,tu).rgb; if(uEl>.5&&min(diffuseColor.r,diffuseColor.g)>.5) diffuseColor.rgb*=vec3(.42,.86,.46); pG=.15; }

#endif
#if CZ==0&&MAL==1
      if(uLd.w>.5&&vPn<.5){ vec3 on=normalize(vOn); vec2 lu_=vec2(-1.); float wr=clamp(vDm.y/uLd.y,.002,.998); if(abs(on.z)>.5) lu_=vec2(on.z>0.?(vDm.x+uLd.x)/(2.*uLd.x):(uLd.x-vDm.x)/(2.*uLd.x),(on.z>0.?2.:1.)+wr); else if(on.x<-.6) lu_=vec2(vDm.z/uLd.z*.5+.5,wr); if(lu_.y>=0.){ vec4 lq=texture2D(uLiv,vec2(lu_.x,(lu_.y*682.+2.)/2048.)); if(lq.a>.4&&lq.a<.62){ diffuseColor.rgb=vec3(.012,.018,.022); pG=1.5; sz=1.; } else diffuseColor.rgb=mix(diffuseColor.rgb,lq.rgb,lq.a); } }
#endif
#if CZ==1
 if(vK==2.){ if(uProfil>0.&&vFl.z>=8.&&szybaDown>0.&&vDm.y>vSt.y+mix(.29,-.24,szybaDown))discard; em+=cabin(vPC,vDm.xyz); diffuseColor.rgb=vec3(.004); pG=1.; if(szybaDown>0.&&abs(vOn.z)>.45&&(uProfil>0.?vDm.y>vSt.y+mix(.29,-.24,szybaDown)&&vDm.y<vSt.y+.28:vDm.y<vSt.y+.16)){ /* opuszczona szyba: bez odbić i przyciemnienia, zostaje wąski pas szkła przy uszczelce */ pG=0.; em*=1.12; } }
#endif
` + KLOSZE + DETAL + `
#if DM==1 && CZ==1
 // Klosz może świecić z kilku warstw. Wygaszenie po zsumowaniu
 // obejmuje także kierunkowskaz, stop i światło cofania.
 if(vPn>=5. && vPn<=9. && vFl.y>0.){
   float zbite=vFl.y;
   float rysa=dCrack(vec2(vDm.z+.6*vDm.x,vDm.y)*12.);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.024,.027,.03)+.18*rysa,zbite);
   em*=1.-zbite;
   pG*=1.-.85*zbite;
 }
#endif
` + LINIE + PIGMENT + SZCZELINA + '\n if(vPn<.5&&(vTx<.5||lkr>.3)){ /* lakier: warstwa barwna pod bezbarwnym jest głęboka i nasycona; bez tego w pełnym słońcu kolor bladł, jakby leżała na nim mgła */ vec3 c=diffuseColor.rgb; float mx=max(c.r,max(c.g,c.b)), mn=min(c.r,min(c.g,c.b)), s=(mx-mn)/max(mx,.001), dz=1.-uTn, l=dot(c,vec3(.3,.59,.11)); c=max(mix(vec3(l),c,1.+.42*s*dz),0.); diffuseColor.rgb=c*(1.-(.18+.24*s)*dz); lakS=s*dz; }\n { /* szczeliny, kratki i nadkola: mniej światła i mniej odbić */ float z=clamp(vZ,0.,1.); if(vK!=2.){ diffuseColor.rgb*=1.-.86*smoothstep(.10,.72,z); pG*=1.-smoothstep(.12,.55,z); } }\n' + TABLICA + '\n#if CZ==0\n if((vK==3.||vK==1.)&&sz<.5){ float dn=fbm(vec2(vDm.x+vRd*9.,vDm.y*2.)*2.2); float dk=smoothstep(.5,.16,vDm.y-dn*.3)*(.04+(vRd>.985?.03:vRd*vRd*.5)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.17,.135),dk); pG*=1.-dk*.8; }\n#endif\n#if DM==1\n if(vDm.w>.02){ if(vK==1.){ diffuseColor.rgb=dPaint(diffuseColor.rgb,vDm.xyz,vDm.w); pG*=1.-.6*min(1.,vDm.w); } else if(vK==2.){ if(vDm.w>.2){ vec2 cq=vec2(vDm.z+vDm.x*.8,vDm.y-abs(vDm.x)*.5); float prog=.72+.4*vn(cq*4.);float hl=uProfil>0.?smoothstep(prog-.15,prog+.08,vDm.w):step(prog,vDm.w); em*=1.-hl; diffuseColor.rgb=mix(mix(diffuseColor.rgb,vec3(.86,.92,.94),dCrack(cq*(uProfil>0.?12.:6.5))*(uProfil>0.?.44:.8)*smoothstep(.2,.4,vDm.w)),vec3(.03,.03,.035),hl); pG*=1.-hl; } } else diffuseColor.rgb*=1.-.35*min(1.,vDm.w); }\n#endif\n', normal:PROFIL, emis: 'totalEmissiveRadiance+=em;' }; const L = {}; return (CZ, DM) => L[CZ + '' + DM] ||= (() => { const m = patch(new T.MeshLambertMaterial({}), O); m.defines = { CZ, DM, LT: lr?.[2] ? 1 : 0, MAL: liv ? 1 : 0 }; return m; })(); };
  /* trójkąty ułożone częściami; zwraca listę materiałów dla grup */
  const czesci = (g, M, dm = 0) => { const I = g.index.array, A = g.attributes.aP.array, K = [[], []]; for (let i = 0; i < I.length; i += 3) { const p = A[I[i]]; K[p === 1 || p > 4 && p < 10 || p === 14 ? 1 : 0].push(I[i], I[i + 1], I[i + 2]); } const o = new I.constructor(I.length), r = []; let n = 0; g.clearGroups(); K.forEach((l, k) => { if (!l.length) return; o.set(l, n); g.addGroup(n, l.length, r.length); n += l.length; r.push(M(k, dm)); }); g.setIndex(new T.BufferAttribute(o, 1)); if (r.length < 2) { g.clearGroups(); return r[0]; } return r; };
  const mKola = patch(new T.MeshLambertMaterial(), powlokaKola);
  const koloMat = () => mKola;
  const M0 = mat(), nowa = (g, n) => { for (const k of ['iA', 'iB']) g.setAttribute(k, new T.InstancedBufferAttribute(new Float32Array(n * 4), 4)); g.setAttribute('iCol', new T.InstancedBufferAttribute(new Float32Array(n * 4), 4)); g.setAttribute('iLt', new T.InstancedBufferAttribute(new Float32Array(n * 4), 4)); return g; };
  // Wymiary strefy zgniotu i pozycja fotela są wspólne dla całej grupy.
  // Dzielnik równy pojemności grupy daje wszystkim instancjom jeden rekord.
  function staleModelu(g, n, P, H, S) {
    let hl = 0;
    if (H) for (let i=0; i<P.length; i+=3) hl = Math.max(hl, Math.abs(P[i]));
    const fotel = new Float32Array(4);
    fotel.set(S);
    g.setAttribute('aH', new T.InstancedBufferAttribute(new Float32Array([hl,H || 0]), 2, false, n));
    g.setAttribute('aS', new T.InstancedBufferAttribute(fotel, 4, false, n));
  }
  const geoA = (m, n, H, S = [0, 0, 0, 0]) => { const g = new T.InstancedBufferGeometry(), N = m.A.length, B = (k, a, i) => g.setAttribute(k, new T.BufferAttribute(a, i)); B('position', m.P, 3); B('normal', m.N, 3); B('aP', m.A, 1); B('aC', m.C, 4); B('aU', m.U, 2); staleModelu(g,n,m.P,H,S); g.setIndex(new T.BufferAttribute(m.I, 1)); return nowa(g, n); };
  const geo = (h, n, H, S = [0, 0, 0, 0]) => { if (h.P) return geoA(h, n, H, S); const g = new T.InstancedBufferGeometry(), p = new Int16Array(buf, at + h.p, h.n * 4), q = new Int8Array(buf, at + h.q, h.n * 4), P = new Float32Array(h.n * 3), N = new Float32Array(h.n * 3), A = new Float32Array(h.n); for (let i = 0; i < h.n; i++) { for (let k = 0; k < 3; k++) { P[i * 3 + k] = p[i * 4 + k] / 1000; N[i * 3 + k] = q[i * 4 + k] / 127; } A[i] = q[i * 4 + 3]; } g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('aP', new T.BufferAttribute(A, 1)); g.setIndex(new T.BufferAttribute(new Uint16Array(buf, at + h.i, h.c), 1)); staleModelu(g,n,P,H,S); { const a = new Float32Array(h.n * 4); for (let i = 0; i < h.n; i++) a[i * 4 + 3] = -1; g.setAttribute('aC', new T.BufferAttribute(a, 4)); g.setAttribute('aU', new T.BufferAttribute(new Float32Array(h.n * 2), 2)); } return nowa(g, n); };
  /* zagęszczona siatka dla uszkodzonych aut: liczy ją osobny wątek (zageszczanie.js), gdy auto jest blisko gracza */
  // Macierze grup floty są jednostkowe i stałe. Poruszają się wyłącznie
  // instancje, również w osobnych grupach cieni i po zderzeniu.
  const nowe = []; let zam = 0; const zamow = (t, n, H, m0, pilne) => { /* auto gracza i już uderzone poza kolejką, reszta po dwa naraz */ if (t.hp || t.hpz || zam > 1 && !pilne) return; t.hpz = true; zam++; const g = geo(t.lods[t.pbr?0:t.pz || 0], n, H, t.seat), a = k => g.attributes[k].array;
    zagescWTle({ P: a('position'), N: a('normal'), A: a('aP'), H: a('aH'), C: a('aC'), W: a('aU'), S: a('aS').slice(0, 4), I: g.index.array, m: m0 }).then(d => { zam--; if (!d || !Object.values(types).includes(t)) return; for (const [k, x, w] of [['position', d.P, 3], ['normal', d.N, 3], ['aP', d.A, 1], ['aC', d.C, 4], ['aU', d.W, 2]]) g.setAttribute(k, new T.BufferAttribute(x, w)); g.setIndex(new T.BufferAttribute(d.I, 1)); g.clearGroups(); const M = t.M || M0, r = []; let b = 0; d.g.forEach((l, k) => { if (!l) return; g.addGroup(b, l, r.length); b += l; r.push(M(k, 1)); }); if (r.length < 2) g.clearGroups();
      const m = new T.InstancedMesh(g, r.length < 2 ? r[0] : r, n); m.customDepthMaterial = fdm; m.frustumCulled = m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; m.castShadow = m.receiveShadow = true; m.count = 0; m.visible = false; scene.add(m); t.hp = { m, g, n, c: 0, ok: false }; nowe.push(t.hp); }); };
  const fdm = dentDepth('attribute vec2 aH; attribute vec4 iA,iB;', { v: 'iA,iB,aH' }), pool = (h, n, H = 0, S, M = M0) => { const g = geo(h, n, H, S), m = new T.InstancedMesh(g, czesci(g, M, H ? 1 : 0), n); if (H) m.customDepthMaterial = fdm; m.frustumCulled = m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; m.castShadow = m.receiveShadow = true; m.count = 0; scene.add(m); return { m, g, n, c: 0 }; };
  const types = {}, big = k => k === 'autobus' || head.types[k]?.long === 2; for (const [k, t] of Object.entries(head.types)) if (!AU?.[WARIANTY[k]?.b || k]) types[k] = { ...t, w: t.wheels, l: [pool(t.lods[0], big(k) ? 12 : 40, 0, t.seat), pool(t.lods[1], big(k) ? 24 : 160, 0, t.seat)], hp: null }; const nowyTyp = k => { const w = WARIANTY[k], t = AU[w?.b || k], lm = t.lamps, d = w?.b === 'dostawczy' || k === 'dostawczy', hw = Math.min(t.hw, d ? 1.03 : .93), M = mat(t.tex, w?.liv && malowanie(w.liv, t.hl, t.top, hw), [t.hl, t.top, hw], [lm[1], lm[2], t.lods[0].A.includes(5) ? 1 : 2], [lm[4], lm[5] ?? lm[2] * 1.05, t.lods[0].A.includes(6) ? 0 : 1], EL.has(k), t.klo, t.lin, t.tab?.[1], lampaTyp(w?.b || k),k==="mondeo5"?1:k==="wrxsti"?2:0,t.pbr), bry = w?.bry?.map(q => typeof q[2] === 'string' ? [q[0], q[1], t.top + +q[2], ...q.slice(3)] : q), kolo = w?.kolo ? [0, 1].map(i => zbudujKolo(w.kolo, i)) : t.kolo, k2 = !w && DOBOR2[k] ? [0, 1].map(i => zbudujKolo(DOBOR2[k], i)) : [], pz = t.lods.length - 3, L = t.lods.map((g, i) => { if (i <= pz) return g; /* dalsze poziomy powstają z dokładnego modelu, z błędem mniejszym niż piksel w swojej odległości; gotowe siatki dalekie bywały połamane i gubiły szyby. Gdy uproszczenie wychodzi za ciężkie, zostaje gotowa siatka z poprawionym światłem */ const d = t.lods[pz], prog = i === pz + 1 ? [.030, .040, .052, .066] : [.095, .13, .17, .22], maks = i === pz + 1 ? 24000 : 9000; for (const e of prog) { const u = uprosc(d, e, e < .05 ? 1 : e < .16 ? .5 : .2); if (u.I.length <= maks) return wygladz(u, d); } return i > pz + 1 ? null : wygladz(g, d); }).map((g, i, W) => g || W[i - 1] /* nie da się ładnie uprościć: zostaje siatka ze średniej odległości, trójkąty są tanie */).map((g, i) => i < pz + 2 || w?.bry ? doloz(g, i < pz + 2 ? t.tab : [], bry, (w?.b || k)==='grandtour' && i<=pz) : g), n = pz ? [10, 24, 70, 170] : [24, 70, 170]; types[k] = { ...t, kog: bry?.filter(b => b[0] === 18).map(b => [b[1], b[2], b[3]]), pz, lods: L, hw, H: d ? 1 : 0, lamps: lm, w: t.wheels, M, now: 1, l: L.map((g, i) => pool(g, n[i], 0, t.seat, M)), kl: [...kolo, ...k2].map((g, i) => pool(g, i % 2 ? 420 : 72, 0, undefined, koloMat)), hp: null }; { /* poziomy pośrednie: uproszczenie mniejsze niż piksel w odległości, od której wchodzą, więc na ekranie ich nie widać, a karta nie liczy trójkątów drobniejszych od piksela */ const t = types[k]; t.nk = t.kl.length; const dod = (g, e, n, seat, wz) => { const u = uprosc(g, e, 1); if (u.I.length > g.I.length * .72) return null; if (wz) wygladz(u, wz); const P = pool(u, n, 0, seat, wz ? M : koloMat); t.kl.push(P); return P; }; t.sA = L[pz].I.length > 21000 ? dod(L[pz], .018, 24, t.seat, L[pz]) : null; t.sB = dod(L[pz + 1], .040, 70, t.seat, L[pz]); t.km = [...kolo, ...k2].map((g, i) => i % 2 ? null : dod(g, .0095, 120)); } };
  const pochodne = b => [b, ...Object.keys(WARIANTY).filter(k => WARIANTY[k].b === b && k !== b)]; if (AU) for (const b of Object.keys(AU)) for (const k of pochodne(b)) nowyTyp(k);
  const grzej = na => { /* siatki wszystkich modeli idą na kartę za ekranem wczytywania; inaczej szły przy pierwszym pojawieniu się auta i zatrzymywały obraz */ for (const t of Object.values(types)) { if (t.wgr) continue; t.wgr = 1; for (const l of [...t.l, ...t.kl || []]) na(l.m); } }, wywal = P => { scene.remove(P.m); P.g.dispose(); P.m.dispose(); for (const m of [P.m.material].flat()) if (m !== mKola) m.dispose?.(); };
  /* auta dochodzą i odchodzą w trakcie gry; zwalnia się geometria, tekstury i siatki cieni */
  const dodaj = async (b, dane) => { if (AU[b]) return; AU[b] = dane; for (const k of pochodne(b)) { nowyTyp(k); await new Promise(r => setTimeout(r, 0)); } }, usun = b => { for (const k of pochodne(b)) { const t = types[k]; if (!t) continue; delete types[k]; for (const l of [...t.l, ...t.kl || [], ...t.hp ? [t.hp] : []]) wywal(l); if (t.ci) for (const c of t.ci) { scene.remove(c.m); c.m.dispose(); const i = CIENIE.indexOf(c.m); if (i >= 0) CIENIE.splice(i, 1); } for (const s of [-1, 1]) DRZWI.delete(k + s); } for(const mapa of AU[b]?.pbr||[]){mapa.dispose();texy.delete(mapa);} AU[b]?.tex?.dispose(); texy.delete(AU[b]?.tex); delete AU[b]; };
  if (types.autobus) { const w = types.autobus.w = [...types.autobus.w]; w[3] += .05; if (w[5] != null) w[5] += .05; } /* koło autobusu przed listwą progową */
  const wl = head.wheel.map((h, i) => pool(zbudujKolo(i > 1 ? 'piec' : 'ciezar', i % 2), i % 2 ? 1400 : 160, 0, undefined, koloMat));
  /* koło z daleka: walec i tarcza felgi zamiast pełnej siatki */
  const kd = (() => { const P = [], N = [], A = [], C = [], I = [], n = 14, r = .331, h = .1, v = (x, y, z, a, b, c, k) => { P.push(x, y, z); N.push(a, b, c); A.push(11); C.push(...k, 0); return A.length - 1; }, op = [.024, .024, .026], fe = [.21, .215, .225];
    for (let i = 0; i < n; i++) { const a = i / n * 6.2831853, b = (i + 1) / n * 6.2831853, [c, s, d, t] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)]; const q = [v(c * r, s * r, -h, c, s, 0, op), v(d * r, t * r, -h, d, t, 0, op), v(d * r, t * r, h, d, t, 0, op), v(c * r, s * r, h, c, s, 0, op)]; I.push(q[0], q[1], q[2], q[0], q[2], q[3]); for (const [z, R1, k] of [[h, r, op], [h + .004, r * .66, fe], [-h, r, op], [-h - .004, r * .66, fe]]) { const g = Math.sign(z), o = [v(0, 0, z, 0, 0, g, k), v(c * R1, s * R1, z, 0, 0, g, k), v(d * R1, t * R1, z, 0, 0, g, k)]; I.push(o[0], o[g > 0 ? 1 : 2], o[g > 0 ? 2 : 1]); } }
    return pool({ P: new Float32Array(P), N: new Float32Array(N), A: new Float32Array(A), C: new Float32Array(C), U: new Float32Array(A.length * 2), I: new Uint16Array(I) }, 900, 0, undefined, koloMat); })(); kd.m.castShadow = false;
  /* cienie aut rysują osobne, lżejsze siatki tylko z położeniem wierzchołków; w zwykłym przebiegu ich nie ma (CIENIE w core.js) */
  const cm = new T.MeshBasicMaterial(); cm.userData.klucz = 'fleet'; const cpool = (g, n) => { const o = new T.BufferGeometry(); o.setAttribute('position', g.attributes.position); o.setIndex(g.index); const m = new T.InstancedMesh(o, cm, n); m.frustumCulled = m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; m.castShadow = true; m.count = 0; m.visible = false; m.layers.mask = 0; scene.add(m); CIENIE.push(m); return { m, n, c: 0 }; };
  const ck = cpool(new T.CylinderGeometry(.33, .33, .2, 14).rotateX(Math.PI / 2), 160); for (const w of wl) w.m.castShadow = false;
  const cienA = t => t.ci ||= (() => { for (const l of [...t.l, ...t.kl || []]) l.m.castShadow = false; const L = t.l.length; return [cpool(t.l[L - 2].g, 24), cpool(t.l[L - 1].g, 60)]; })();
  const fr = new T.Frustum(), fm = new T.Matrix4(), kula = new T.Sphere();
  /* poświaty lamp i plamy świateł na jezdni */
  const NG = 700, gp = new Float32Array(NG * 3), gc = new Float32Array(NG * 3), gg = new T.BufferGeometry(); gg.setAttribute('position', new T.BufferAttribute(gp, 3)); gg.setAttribute('color', new T.BufferAttribute(gc, 3)); const gz = new Float32Array(NG); gg.setAttribute('gs', new T.BufferAttribute(gz, 1)); const hc = canvas(64), hx = hc.getContext('2d'), gr = hx.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.12, 'rgba(255,255,255,.42)'); gr.addColorStop(.35, 'rgba(255,255,255,.1)'); gr.addColorStop(.65, 'rgba(255,255,255,.022)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); hx.fillStyle = gr; hx.fillRect(0, 0, 64, 64);
  const glow = new T.Points(gg, new T.PointsMaterial({ map: new T.CanvasTexture(hc), vertexColors: true, size: 1, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); glow.material.onBeforeCompile = s => { relU(s); s.vertexShader = s.vertexShader.replace('uniform float size;', 'uniform float size; attribute float gs;').replace('gl_PointSize = size;', 'gl_PointSize = size*gs;'); }; glow.frustumCulled = false; scene.add(glow); let ng = 0;
  // Dla ruchu i profilu bez dynamicznego reflektora. Dwa kanały jednej
  // tekstury i jedna instancja na auto, bez drugiej plamy pod autem gracza.
  const bc=canvas(128,128),bx=bc.getContext('2d'),im=bx.createImageData(128,128);
  for(let j=0;j<128;j++)for(let i=0;i<128;i++){
    const x=i/127*20,z=(j/127-.5)*10,o=(j*128+i)*4;
    for(let k=0;k<2;k++){
      const dz=z-(k?1:-1)*(.64+.036*x);
      const a=Math.atan2(dz,x+.01),r=Math.hypot(x,dz);
      const v=Math.exp(-a*a*13-r*.2)*Math.min(1,r/1.6,(20-x)/5,(5-Math.abs(z))/1.5);
      im.data[o+k]=clamp(v*210,0,255);
    }
    im.data[o+3]=255;
  }
  bx.putImageData(im,0,0);
  const pg = new T.PlaneGeometry(20, 10); pg.rotateX(-Math.PI / 2); pg.translate(12, .15, 0); const pools = new T.InstancedMesh(pg, new T.MeshBasicMaterial({ map: new T.CanvasTexture(bc), color: new T.Color(.34, .32, .28), transparent: true, depthWrite: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -9 }), 90); pools.frustumCulled = false; pools.count = 0; scene.add(pools);
  const czynne=new T.InstancedBufferAttribute(new Float32Array(180),2);
  pg.setAttribute('aCzynne',czynne);
  pools.material.onBeforeCompile=s=>{
    relU(s);
    s.vertexShader='attribute vec2 aCzynne; varying vec2 vCzynne;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCzynne=aCzynne;');
    s.fragmentShader='varying vec2 vCzynne;\n'+s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.a*=min(1.,dot(texture2D(map,vMapUv).rg,vCzynne));');
  };
  function plama(m,d){
    const L=d?d.lamp(1,0):1,R=d?d.lamp(1,1):1;
    if(!(L||R)||pools.count>=90)return;
    czynne.setXY(pools.count,L,R);
    pools.setMatrixAt(pools.count++,m);
  }
  /* miękki cień zetknięcia z jezdnią pod każdym autem, widoczny także tam, gdzie nie sięga słońce */
  const sc = canvas(64, 64), sx = sc.getContext('2d'), sd = sx.createImageData(64, 64); for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) { const u = Math.abs(i / 31.5 - 1), v = Math.abs(j / 31.5 - 1), f = t => 1 - Math.min(1, Math.max(0, (t - .62) / .38)), k = f(u) * f(v); sd.data[(j * 64 + i) * 4 + 3] = 200 * k * k * (3 - 2 * k); } sx.putImageData(sd, 0, 0); const ug = new T.PlaneGeometry(2, 2); ug.rotateX(-Math.PI / 2); ug.translate(0, .025, 0);
  const styk = new T.InstancedMesh(ug, new T.MeshBasicMaterial({ map: new T.CanvasTexture(sc), color: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }), 540); styk.frustumCulled = false; styk.count = 0; styk.renderOrder = 1; scene.add(styk); const s2 = V(1, 1, 1), M2 = new T.Matrix4(), Q2 = new T.Quaternion(), P2 = V(0, 0, 0), UP = V(0, 1, 0);
  const piasta = new T.Matrix4(), obrotKola = new T.Matrix4();
  // Cztery małe plamy w tym samym wywołaniu co cień podwozia.
  // Rezerwujemy 220 miejsc na nadwozia niezależnie od kolejności aut.
  let stykiKol = 0;
  function stykKola(m, yaw, nach, r, flak, d) {
    if (stykiKol >= 320 || styk.count >= 540) return;
    const k = Math.min(1, (32-d)/10) * r / .331;
    P2.setFromMatrixPosition(m);
    P2.y -= r - flak*.055;
    styk.setMatrixAt(styk.count++, M2.compose(P2, Q2.setFromEuler(EC.set(0,yaw,nach,'YXZ')), s2.set(.31*k,1,.20*k)));
    stykiKol++;
  }
  /* cień kontaktowy leży na jezdni także na rampie: pochyla się razem z nią */ const EC = new T.Euler(), cien = (x, y, z, yaw, hl, hw, nach = 0) => { if (!Q.post || styk.count - stykiKol >= 220) return; styk.setMatrixAt(styk.count++, M2.compose(P2.set(x, y, z), Q2.setFromEuler(EC.set(0, yaw, nach, 'YXZ')), s2.set(hl * 1.12, 1, hw * 1.28))); };
  const A = new T.Matrix4(), B = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), p = V(0, 0, 0), s1 = V(1, 1, 1), cv = V(0, 0, 0);
  /* poświata lampy: mała, tylko od strony, w którą lampa świeci; z daleka rośnie, żeby światła aut było widać na końcu ulicy. kier: 1 przód, -1 tył, 0 dookoła */
  const addGlow = (m, x, y, z, r, g, b, kier = 0) => { if (ng >= NG || r+g+b<=0) return; cv.set(x, y, z).applyMatrix4(m); const E = m.elements, c = U.uCam.value, dx = c.x - cv.x, dy = c.y - cv.y, dz = c.z - cv.z, d = Math.hypot(dx, dy, dz) || 1; let k = 1; if (kier) { const f = kier * (dx * E[0] + dy * E[1] + dz * E[2]) / d; if (f < .04) return; k = Math.min(1, f * f * 1.25) * (.3 + .7 * Math.min(1, U.uNight.value + U.uLamp.value * .5)); cv.x += dx / d * .06; cv.y += dy / d * .06; cv.z += dz / d * .06; }
    // Ten sam odcień przy dużej mocy, bez przepalania pojedynczego kanału.
    k /= 1 + .38 * k * Math.max(r,g,b);
    const i=ng*3;
    gp[i]=cv.x; gp[i+1]=cv.y; gp[i+2]=cv.z;
    gz[ng++]=kier ? Math.min(2.4,.42+d*.014) : 1.5;
    gc[i]=r*k; gc[i+1]=g*k; gc[i+2]=b*k;
  };
  /* przednie drzwi wycięte z siatki danego auta (szyba, rama i poszycie), z wewnętrzną tapicerką; do tego ten sam kształt jako ciemny otwór w karoserii */
  const DRZWI = new Map(), wytnij = (m, x0, x1, y0, zmin, s, top) => tnijSiatke(m, [q => q[0] - x0 - Math.max(0, .9 - q[1]) * .10, q => x1 - q[0] - Math.max(0, q[1] - .92) * 1.15, q => q[1] - y0, q => q[2] * s - zmin, q => top - q[1]], p => !p.every(q => q[4] > .82) && p[0][2] * s >= 0, s), tnijSiatke = (m, lim, filtr, s = 0) => { const L = [], W = 13, v = i => [m.P[i * 3], m.P[i * 3 + 1], m.P[i * 3 + 2], m.N[i * 3], m.N[i * 3 + 1], m.N[i * 3 + 2], m.C[i * 4], m.C[i * 4 + 1], m.C[i * 4 + 2], m.C[i * 4 + 3], m.U[i * 2], m.U[i * 2 + 1], m.A[i]], tnij = (p, f) => { const o = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], u = f(a), w = f(b); if (u >= 0) o.push(a); if (u >= 0 !== w >= 0) { const t = u / (u - w); o.push(a.map((q, k) => k === 9 || k === 12 ? q : q + (b[k] - q) * t)); } } return o; };
    for (let i = 0; i < m.I.length; i += 3) { let p = [v(m.I[i]), v(m.I[i + 1]), v(m.I[i + 2])]; if (!filtr(p)) continue; for (const f of lim) { p = tnij(p, f); if (p.length < 3) break; } if (p.length < 3) continue; for (let k = 2; k < p.length; k++) L.push(p[0], p[k - 1], p[k]); }
    if (L.length < 12) return null; const mk = (L, wn) => { const n = L.length, o = { P: new Float32Array(n * 3), N: new Float32Array(n * 3), A: new Float32Array(n), C: new Float32Array(n * 4), U: new Float32Array(n * 2), I: new Uint32Array(n) }; L.forEach((q, i) => { o.P.set(q.slice(0, 3), i * 3); o.N.set(q.slice(3, 6), i * 3); o.C.set(q.slice(6, 10), i * 4); o.U.set(q.slice(10, 12), i * 2); o.A[i] = q[12]; o.I[i] = i; }); return o; };
    const wew = []; for (let i = 0; i < L.length; i += 3) for (const k of [2, 1, 0]) { const q = [...L[i + k]]; const gr = q[12] === 1 ? .012 : s ? .055 : .035; if (s) q[2] -= s * gr; else for (const j of [0, 1, 2]) q[j] -= q[j + 3] * gr; for (const j of [3, 4, 5]) q[j] = -q[j]; if (q[12] !== 1) { q[12] = 3; q[9] = 0; q[6] = q[7] = q[8] = .04; } wew.push(q); } return { skrzydlo: mk([...L, ...wew]), otwor: mk(L.map(q => { const r = [...q]; if (s) r[2] += s * .004; else for (const j of [0, 1, 2]) r[j] += r[j + 3] * .005; return r; })), pkt: L }; };
  const drzwi = (type, s) => { const t = types[type]; if (!t?.now || t.now !== 1) return null; const k = type + s; if (DRZWI.has(k)) return DRZWI.get(k); // Wymiary w lokalnym układzie karoserii. Położenie fotela zależy od kokpitu.
    const ex = t.seat[0], x0 = type === 'mondeo5' ? -.135 : type === 'wrxsti' ? -.228 : ex - .50,
      x1 = type === 'mondeo5' ? .953 : type === 'wrxsti' ? .88 : ex + .66,
      m = wytnij(t.lods[0], x0, x1, .30, t.hw * .52, s, t.top - .075); if (!m) { DRZWI.set(k, null); return null; } const gs = geoA(m.skrzydlo, 1, 0, t.seat), sk = new T.InstancedMesh(gs, czesci(gs, t.M), 1), ot = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(m.otwor.P, 3)).setAttribute('normal', new T.BufferAttribute(m.otwor.N, 3)), ciemny); for (const o of [sk, ot]) { o.frustumCulled = false; o.visible = false; scene.add(o); } sk.castShadow = sk.receiveShadow = true; const r = { sk, ot, zaw: [x1 - .02, t.hw * .97] }; DRZWI.set(k, r); return r; }, ciemny = std({ color: 0x08080a, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }, { key: 'otwor', snow: 0, wet: 0 });
  /* narzędzia dla ruchomych elementów (funkcje.js) */
  const wytnijCzesc = (k, lim, f) => { const t = types[k]; return t?.lods ? tnijSiatke(t.lods[0], lim, f) : null; }, plat = (k, m) => { const t = types[k], g = geoA(m, 1, 0, t.seat), o = new T.InstancedMesh(g, czesci(g, t.M), 1); o.frustumCulled = false; o.visible = false; o.castShadow = o.receiveShadow = true; scene.add(o); return o; };
  const wysokosc = (k, x) => { const m = types[k].lods[types[k].pz || 0]; let y = 0; for (let i = 0; i < m.P.length; i += 3) if (Math.abs(m.P[i] - x) < .06 && Math.abs(m.P[i + 2]) < .4) y = Math.max(y, m.P[i + 1]); return y; }, szybaGora = k => { const m = types[k].lods[0]; let y = 0, x = 0; for (let i = 0; i < m.A.length; i++) if (m.P[i * 3] > -.2 && Math.abs(m.P[i * 3 + 2]) < .35 && m.P[i * 3 + 1] > y) { y = m.P[i * 3 + 1]; x = m.P[i * 3]; } return [x, y]; };
  const tablica = t => { const c = uTab.value.image; rysujTablice(c.getContext('2d'), 3 * 768, 0, 768, 192, t); uTab.value.needsUpdate = true; };
  /* po jednym przykładzie każdej odmiany pogiętej blachy: kompilują się przed jazdą, a nie przy pierwszej stłuczce */
  const wzoryGiecia = () => { const b = new Set(), o = []; for (const t of Object.values(types)) for (const cz of [0, 1]) { const m = (t.M || M0)(cz, 1), k = Object.entries(m.defines).join(); if (b.has(k)) continue; b.add(k); const q = new T.InstancedMesh(t.l[t.l.length - 1].g, m, 1); q.receiveShadow = true; o.push(q); } return o; };
  // Przygotowujemy wyłącznie używany fragment bufora, bez składania list atrybutów w każdej klatce.
  function wyslij(a, ile) {
    if (!ile) return;
    a.clearUpdateRanges();
    a.addUpdateRange(0, ile * a.itemSize);
    a.needsUpdate = true;
  }
  // Grupy aut na parkingu często pozostają identyczne przez wiele klatek.
  // Porównujemy tylko czynny prefiks, niezależnie dla macierzy, lakieru,
  // lamp i wgnieceń. Zmiana kolejności lub powrót auta też zmienia dane.
  const poprzednie = new WeakMap();
  function wyslijZmiany(a, ile) {
    if (!ile) return;
    const n = ile * a.itemSize, src = a.array;
    let stan = poprzednie.get(a);
    if (!stan || stan.kopia.length < n) {
      stan = { kopia: new Float32Array(Math.min(src.length, n * 2)), n: 0 };
      poprzednie.set(a, stan);
    }
    const kopia = stan.kopia;
    if (stan.n === n) {
      let i = 0;
      while (i < n && kopia[i] === src[i]) i++;
      if (i === n) return;
    }
    stan.n = n;
    for (let i = 0; i < n; i++) kopia[i] = src[i];
    wyslij(a, ile);
  }
  function zeruj(l) { l.c = 0; l.hurt = false; }
  function instancje(p) {
    p.m.count = p.c;
    p.m.visible = p.c > 0;
    wyslijZmiany(p.m.instanceMatrix, p.c);
  }
  function karoseria(p) {
    instancje(p);
    if (!p.c) return;
    const a = p.g.attributes;
    wyslijZmiany(a.iCol, p.c);
    wyslijZmiany(a.iLt, p.c);
    if (p.hurt) { wyslijZmiany(a.iA, p.c); wyslijZmiany(a.iB, p.c); }
  }
  return { get liczbaPoswiat(){return ng;}, get wzoryPlam(){return pools.visible ? pools.count : 0;}, wzoryGiecia, get wzorCienia() { const t = Object.values(types).find(t => t.now); return t && { g: t.l[t.l.length - 1].g, m: t.l[t.l.length - 1].m.material, d: fdm }; }, grzej, nowe, tablica, wytnijCzesc, plat, wysokosc, szybaGora, dodaj, usun, pochodne, ma: k => !!types[k], AU, texy, types, drzwi, glow, cien, begin(kam, m) { kam.updateMatrixWorld(); fr.setFromProjectionMatrix(fm.multiplyMatrices(kam.projectionMatrix, fm.copy(m || kam.matrixWorld).invert())); kd.c = ck.c = 0;
      styk.count = stykiKol = 0;
      for (const k in types) {
        const t = types[k];
        if (t.ci) for (const c of t.ci) c.c = 0;
        t.l.forEach(zeruj);
        t.kl?.forEach(zeruj);
        if (t.hp) t.hp.c = 0;
      }
      for (const w of wl) w.c = 0; ng = 0; pools.count = 0; pools.material.color.setRGB(.34, .32, .28).multiplyScalar(U.uNight.value * .8); },
    add(type, x, y, z, yaw, col, o = {}, cam) { // o: pitch, roll, steer, rot, head, brake, l, r, wh, far
      const t = types[type] || types.hatch5, d = Math.hypot(x - cam.x, z - cam.z); if (d > (o.parked ? 230 * Q.dist : 420)) return; kula.center.set(x, y + .8, z); kula.radius = t.hl + .7; const poza = !fr.intersectsSphere(kula); if (poza && d > 30) return; const pz = t.pz || 0; let nr = d < (t.now ? 18 : 42) * Q.dist && t.l[pz].c < t.l[pz].n ? pz : pz + 1; if (t.now && nr > pz && (d > 60 * Q.dist || t.l[pz + 1].c >= t.l[pz + 1].n)) nr = pz + 2; if (pz && (d < 7.5 * Q.dist || t.pbr&&o.gracz&&d<19) && t.l[0].c < t.l[0].n) nr = 0; if (poza) nr = t.l.length - 1; const sr = !t.now || poza ? null : nr === pz && d > 17.5 ? t.sA : nr === pz + 1 && d > 36 ? t.sB : null; const l = (t.rim ? 2 : 0) + (d < 28 ? 0 : 1), D0 = o.dm?.any && d < 160; if ((D0 || !poza && d < 20) && !t.hp) zamow(t, 12, t.H === 2 ? 1.27 : t.H || .9, big(type) ? .5 : t.H ? .34 : .26, D0 || o.dm); const D = D0 && t.hp?.ok ? o.dm : null, P = D ? t.hp : sr && sr.c < sr.n ? sr : t.l[nr]; // Uszkodzone nadwozie samo rzuca cień. Dla pozostałych aut poza kadrem
      // zostają osobne siatki cieni, poświaty i plamy reflektorów.
      const widac = !poza || D;
      if (widac && P.c >= P.n) return;
      const hd = o.head || 0;
      if (d < 110 && !(o.lot > .22)) /* w locie zostaje tylko prawdziwy cień od słońca */ cien(x, (o.gy ?? y) - (o.lot || 0), z, yaw, t.hl, t.hw, o.nach || 0); e.set(o.roll || 0, yaw, o.pitch || 0, 'YXZ'); A.compose(p.set(x, y, z), q.setFromEuler(e), s1); if (!D && d < Q.shadowR * 1.55) { const c = cienA(t)[d < 26 ? 0 : 1]; if (c.c < c.n) c.m.setMatrixAt(c.c++, A); }
      if (widac) {
        const i = P.c++;
        P.m.setMatrixAt(i,A);
        P.g.attributes.iCol.setXYZW(i, col.r, col.g, col.b, o.lustra>0 ? (o.parked?-1:1)*((type==="wrxsti"?4:2)+o.lustra) : o.parked ? -(((x * .377 + z * .613) % 1 + 1) % 1) - 1 : o.nr ?? (col.r * 37 + col.g * 71) % 1); P.g.attributes.iLt.setXYZW(i, hd, ((o.optyka||0)+(o.pp>.1?4:0))*2048 + Math.min(1, o.brake || 0) + (o.rev ? 2 : 0) + (o.kabina ? 4 : 0) + (o.opuszczenie>0 ? 8*(1+Math.ceil(o.opuszczenie*128)) : o.okna ? 8 : 0), o.l || 0, o.r || 0); if (D0) o.dm.rysuj?.(); if (D) { P.g.attributes.iA.array.set(D.wa || D.a, i * 4); P.g.attributes.iB.array.set(D.wb || D.b, i * 4); P.hurt = true; }
      }
      if (d < 150 * Q.dist && (!poza || d < 26)) { const lezy = Math.abs(o.roll || 0) > .3; if (lezy) B.copy(A); else { e.set(0, yaw, 0); B.compose(p.set(x, o.gy ?? y, z), q.setFromEuler(e), s1); } /* przewrócone auto zabiera koła ze sobą */ const [xf, xr, rf, tr, rr = rf, tr2 = tr] = t.w, bl = d < 26, W = poza || d > 34 * Q.dist ? kd : t.kl ? (al => d > 8.5 && d < 16 * Q.dist && t.km[al] && t.km[al].c < t.km[al].n - 3 ? t.km[al] : t.kl[al + (d < 14 * Q.dist && t.kl[al].c < t.kl[al].n - 3 ? 0 : 1)])(t.nk > 2 && (o.al !== undefined ? o.al : (col.r * 311 + col.g * 197 + col.b * 71 + (o.id ?? o.nr ?? 0) * 13) % 1 > .56) ? 2 : 0) : wl[l]; for (let k = 0; k < 4 && W.c < W.n; k++) { const f = k < 2, sd = k % 2 ? 1 : -1, w = o.wh?.[k], r = f ? rf : rr; const os = f ? xf : xr, nach = o.nach || 0;
        const bend = o.dm?.widokBend?.[k] ?? o.dm?.bend?.[k] ?? 0;
        const flak = o.dm?.widokFlat?.[k] ?? o.dm?.flat?.[k] ?? 0;
        const skret = (f ? o.steer || 0 : o.steer2 || 0);
        const h = lezy ? r-.05 : wysokoscPiasty(r,os,nach,w?.h,flak) + (w ? 0 : y - (o.gy ?? y));
        // Uderzona zwrotnica cofa się w nadkolu i pochyla do środka.
        const m = piasta.compose(p.set(os - Math.sign(os)*bend*.083, h, sd*((f ? tr : tr2)-.042*bend)),
          q.setFromEuler(e.set(-sd*bend*.20,(sd<0 ? Math.PI : 0)-skret+sd*bend*.075,0,'YXZ')), cv.setScalar(r/.331));
        m.premultiply(B);
        const kat = w ? w.rot : (o.rot || 0) * .331/r;
        m.multiply(obrotKola.makeRotationZ(-sd*kat));
        if (Q.post && !lezy && !poza && d<32) stykKola(m,yaw-skret,nach,r,flak,d);
        if (bl && ck.c < ck.n) ck.m.setMatrixAt(ck.c++, m);
        if (poza) continue;
        W.m.setMatrixAt(W.c, m); const kolor = W.g.attributes.iCol.array; kolor[W.c*4]=-1;
        kolor[W.c*4+2]=obrotKola.elements[0];kolor[W.c*4+3]=obrotKola.elements[1];
         kolor[W.c*4+1]=.331/r; W.g.attributes.iLt.array[W.c*4]=t.rim ? 1.1 : .55 + (col.r * 53 + col.b * 17) % 1 * .75; W.c++; } }
      if (!o.parked) { const D=o.dm; const [L, h, w, Lr, hr, wr = w * 1.15] = t.lamps; if (hd > .05) { for (const s of [-w, w]) { if (!D || D.lamp(true, s > 0)) addGlow(A, L, h, s, 1.1 * hd, 1.05 * hd, .95 * hd, 1); if (hd < .1 || hd > .3) if (!D || D.lamp(false, s > 0)) addGlow(A, Lr, hr, s / w * wr, .2 * (hd < .1 ? .8 : hd), .006, .005, -1); } if (o.pp > .1) for (const s of [-w, w]) if(!D||D.lamp(true,s>0)) addGlow(A, L - .06, .34, s * 1.05, .75, .72, .62, 1); if (!o.gracz && hd > .3 && U.uLamp.value > .06 && !(D && !D.lamp(true, 0) && !D.lamp(true, 1)) && d < 150 * Q.dist && pools.count < 90) plama(B,o.dm); } if (o.rev) for (const s of [-w, w]) if (!D || D.lamp(false, s > 0)) addGlow(A, Lr, hr - .03, s / w * wr * .94, .5, .49, .45, -1); if (o.brake > .1) for (const s of [-w, w]) if (!D || D.lamp(false, s > 0)) addGlow(A, Lr, hr, s / w * wr, .55 * o.brake, .016, .01, -1); for (const [v, s] of [[o.l, -w], [o.r, w]]) if (v > .1) { if (!D || D.lamp(true, s > 0)) addGlow(A, L - .15, h, s * 1.15, .9 * v, .34 * v, 0, 1); if (!D || D.lamp(false, s > 0)) addGlow(A, Lr, hr, s / w * wr, .9 * v, .34 * v, 0, -1); } }
    },
    pool(x, z, yaw, y = 0,d) { if (pools.count >= 90) return; e.set(0, yaw, 0); A.compose(p.set(x, y, z), q.setFromEuler(e), s1); plama(A,d); },
    /* płomień z wydechu przy strzale: niebieskawy rdzeń i pomarańczowa poświata */
    plomien(x, y, z, yaw, hl, hw, s) { e.set(0, yaw, 0); A.compose(p.set(x, y, z), q.setFromEuler(e), s1); for (const o of [-hw * .62, hw * .62]) { addGlow(A, -hl - .05, .30, o, .5 * s, .6 * s, 1.1 * s); addGlow(A, -hl - .16, .30, o, 1.7 * s, .62 * s, .12 * s); if (s > .5) addGlow(A, -hl - .30, .31, o, 1.1 * s, .30 * s, .04 * s); } },
    kog: k => types[k]?.kog?.length || 0,
    przod(x, y, z, yaw, xf, w, h, o) { e.set(0, yaw, 0, 'YZX'); A.compose(p.set(x, y, z), q.setFromEuler(e), s1); for (const s of [-w, w]) { addGlow(A, xf, h, s, 1.05 * o.mij, 1.0 * o.mij, .9 * o.mij, 1); const v = s < 0 ? o.l : o.r; if (v) addGlow(A, xf, h - .2, s * 1.1, .9, .34, 0, 1); } if (o.mij > .55 && U.uLamp.value > .06 && pools.count < 90) plama(A); },
    ogon(x, y, z, yaw, pitch, xr, w, o) { e.set(0, yaw, pitch, 'YZX'); A.compose(p.set(x, y, z), q.setFromEuler(e), s1); for (const s of [-w, w]) { if (o.tyl > .1) addGlow(A, xr, .95, s, .2 * o.tyl, .006, .005, -1); if (o.stop > .1) addGlow(A, xr, .95, s, .6 * o.stop, .016, .01, -1); const v = s < 0 ? o.l : o.r; if (v) addGlow(A, xr, .95, s * 1.12, .9, .34, 0, -1); } },
    /* belka: podwójny błysk na przemian lewa i prawa strona, z poświatą */
    beacon(x, y, z, yaw, t, k = 'radiowoz', pitch = 0, roll = 0) { const L = types[k]?.kog; if (!L) return; e.set(roll, yaw, pitch, 'YZX'); A.compose(p.set(x, y, z), q.setFromEuler(e), s1); const f = t * 1.9 % 1, m = f % .5 / .5, on = m < .22 || m > .34 && m < .56; if (!on) return; for (const [a, b, c] of L) if (c > 0 === f < .5 || L.length < 2) { addGlow(A, a, b, c, .35, .8, 9); addGlow(A, a - .13, b, c * 1.1, .2, .5, 7); addGlow(A, a + .13, b, c * 1.1, .2, .5, 7); addGlow(A, a, b + .02, c, .8, 1.2, 3); } },
    lights(x, z, yaw, lt, y = 0, D) { const ok = (f, s) => !D || D.lamp(f, s > 0); e.set(0, yaw, 0); A.compose(p.set(x, y, z), q.setFromEuler(e), s1); if (lt.head > .05) for (const s of [-.6, .6]) { if (ok(1, s)) addGlow(A, 2.2, .72, s, .8, .8, .75, 1); if (ok(0, s)) addGlow(A, -2.3, .87, s * 1.25, .1, .004, .004, -1); } if (lt.rev) for (const s of [-.66, .66]) if (ok(0, s)) addGlow(A, -2.3, .84, s, .5, .49, .45, -1); if (lt.brake > .1) for (const s of [-.8, .8]) if (ok(0, s)) addGlow(A, -2.3, .87, s, .22 * lt.brake, .008, .006, -1); for (const [v, s] of [[lt.l, -.78], [lt.r, .78]]) if (v > .1) { if (ok(1, s)) addGlow(A, 1.98, .74, s, .9 * v, .34 * v, 0, 1); if (ok(0, s)) addGlow(A, -2.24, .88, s, .9 * v, .34 * v, 0, -1); } },
    end() {
      wyslij(styk.instanceMatrix, styk.count);
      for (const k in types) {
        const t = types[k];
        t.l.forEach(karoseria);
        if (t.hp) karoseria(t.hp);
        t.kl?.forEach(karoseria);
        t.ci?.forEach(instancje);
      }
      wl.forEach(karoseria);
      karoseria(kd);
      instancje(ck);
      glow.visible=ng>0; gg.setDrawRange(0, ng);
      wyslij(gg.attributes.position, ng);
      wyslij(gg.attributes.color, ng);
      wyslij(gg.attributes.gs, ng);
      pools.visible = pools.count > 0 && U.uNight.value > .001;
      wyslij(pools.instanceMatrix, pools.count); wyslij(czynne,pools.count);
    } };
}
