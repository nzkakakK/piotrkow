// Rośliny i dzika zieleń całego miasta: łąki, pola, trawniki, drzewa, krzewy, pobocza dróg za miastem.
// Karty roślin pochodzą z jednej tablicy (modele Poly Haven, CC0; liście drzew własne), opis w tools/rosliny.
import { T, U, NOISE, std, colMat, clamp } from './core.js';
import { SLAD } from './slady.js';
const rng = s => () => { s = s * 16807 % 2147483647; return (s - 1) / 2147483646; }, V = (x, y, z) => new T.Vector3(x, y, z);
/* mapa łąk z kafla: x = odległość od krawędzi asfaltu drogi wiejskiej [m] (15 i więcej: brak drogi), y = bujność trawy 0..1 */
export const LAK = 'uniform sampler2D uDr; uniform float uPr; vec2 lak(vec2 p){ vec2 q=texture2D(uDr,(p-uB.xy)/uB.zw).rg; return vec2(q.x*15.9375-3.5,q.y); }';
export const lakU = () => ({ uDr: U.uDr, uPr: U.uPr });
/* pobocze schodzi łagodnie do poziomu jezdni */
export const LAKY = '{ vec2 lk=lak((modelMatrix*vec4(position,1.)).xz); if(transformed.y>.01&&transformed.y<.13&&lk.x<3.) transformed.y*=smoothstep(.5,2.6,lk.x); }';
export const lakH = (C, x, z, h) => { if (!C?.lak || h < .05 || h > .13) return h; const i = clamp((x - C.x0) * 1.28 | 0, 0, 511), j = clamp((z - C.z0) * 1.28 | 0, 0, 511), d = clamp((C.lak[(j * 512 + i) * 2] / 16 - 4) / 2.1, 0, 1); return h * d * d * (3 - 2 * d); };
/* grunt: spękany brzeg i starta linia dróg za miastem, piach wchodzący na asfalt, pola, łąki i koszone trawniki */
export const LAKG = `
#if KL>=2||(KL==0&&WIEJ==1)
if(vWN.y>.5&&(vL<7.5||vL>8.5)&&vL<19.5){ vec2 lk=lak(vW.xz); float d=lk.x+2.8, n=fbm(vW.xz*.9), n2=vn(vW.xz*6.3); vec3 c=diffuseColor.rgb;

#if KL==0
  /* przeskok pola (wylot na inną jezdnię) to nie jest krawędź drogi */ float sk=length(vec2(dFdx(lk.x),dFdy(lk.x)))/max(length(vec4(dFdx(vW.xz),dFdy(vW.xz))),1e-4);
  if(vL<1.5&&lk.x<.6&&sk<2.2){ vec3 pi=texture(uMd,vec3(vW.xz*.37,6.)).rgb*vec3(1.02,.98,.92), pe=texture(uMd,vec3(vW.xz*.23,15.)).rgb, pf=texture(uMd,vec3(vW.zx*.41+.3,15.)).rgb; float n3=fbm(vW.xz*.055+3.), br=smoothstep(1.1,2.5,d+(n-.5)*1.6); c*=mix(1.,clamp(pe.g*7.,.22,1.1),.35+.65*br)*mix(1.,clamp(pf.g*7.,.3,1.1),br*.8); c*=mix(vec3(1.12,1.10,1.06),vec3(1.32,1.27,1.16),smoothstep(.35,.6,n3)); c*=1.-.18*smoothstep(.35,.0,abs(d-.95))*(.6+n);
    float ln=smoothstep(.075,.05,abs(d-2.36))*smoothstep(.30,.62,n2*.45+n*.75); c=mix(c,vec3(.56,.55,.51),ln*.86); c=mix(c,pi*.9,smoothstep(2.5,2.78,d+(n-.5)*1.15+(n2-.5)*.18)); }

#else
  if(vL>8.5&&vL<9.5&&lk.x<6.||vL>10.5){ vec3 pi=texture(uMd,vec3(vW.xz*.37,6.)).rgb*vec3(1.02,.98,.92), la=texture(uMd,vec3(vW.xz*.29,5.)).rgb; float n3=fbm(vW.xz*.055+3.); vec3 tr=la*mix(vec3(.50,.50,.27),vec3(.78,.66,.40),smoothstep(.38,.66,n3))*(.75+.5*n);
    if(vL<9.5) c=mix(pi,tr*.9,smoothstep(.40,.62,n+(d-3.3)*.55+(n2-.5)*.25));
    else { vec3 tk=c*mix(vec3(.80,.86,.80),vec3(1.05,.96,.78),smoothstep(.35,.68,n3)); /* trawnik */
      if(vL>13.5){ vec3 pt=vL<14.5?pi*vec3(.52,.40,.31)*(.8+.4*n):la*(vL<15.5?vec3(.44,.54,.25):vL<16.5?vec3(1.02,.84,.48):vL<17.5?vec3(.38,.48,.24):vL<18.5?vec3(.82,.74,.42):vec3(.98,.84,.27))*(.75+.5*n); tk=pt; tr=pt; }
      else if(vL<12.5) tk=tr=mix(c,tr,vL<11.5?0.:.45);
      c=mix(tk,tr,smoothstep(.05,.6,lk.y)); if(lk.x<3.) c=mix(pi*.85,c,smoothstep(3.2,4.3,d+(n-.5)*2.)); } }

#endif
  diffuseColor.rgb=mix(diffuseColor.rgb,c,1.-sn); }
#endif
`;
/* piasek plaży i placów zabaw oraz śnieg: materiały ze zdjęć (warstwy 16..20), relief dołków i zasp, mokry pas przy wodzie, koleiny */
export const SYPF = `uniform sampler2D uSurf; ${SLAD}
/* wydeptane dołki: nieregularne owale w siatce; xy = pochylenie, z = głębokość */
vec3 dolki(vec2 p, float k){ vec2 q=p*k, c=floor(q); vec3 o=vec3(0.); for(int i=-1;i<2;i++) for(int j=-1;j<2;j++){ vec2 g=c+vec2(i,j); float a=h21(g)*6.283, r=.20+.22*h21(g+7.1); vec2 d=q-g-vec2(h21(g+3.3),h21(g+5.7)); vec2 e=vec2(cos(a)*d.x+sin(a)*d.y,(cos(a)*d.y-sin(a)*d.x)*1.55); float l=length(e)/r, w=step(.25,h21(g+9.4)); if(l<1.7){ float h=exp(-l*l*1.9); o.xy+=normalize(d+1e-4)*l*h*w; o.z+=(h-.35*exp(-(l-1.25)*(l-1.25)*9.))*w; } } return o; }`;
export const SYPKIE = `if(vWN.y>.5){ float dc=length(vW-uCam), bl=1.-smoothstep(14.,46.,dc); vec2 P=vW.xz, P2=mat2(.8,-.6,.6,.8)*P; vec3 nz=vec3(0.); float uz=0.;
  /* ślad: przesunięcie zależne od kąta patrzenia daje wrażenie wgłębienia */
  vec2 PS=P; vec4 sl=vec4(0.); vec2 sg=vec2(0.);
#if KL<2&&SNIEG==0
  if(max(abs(P.x-uSlC.x),abs(P.y-uSlC.y))<uSlC.w) sl=slad(P);
#else
  { vec2 ed=abs(P-uSlC.xy); if(max(ed.x,ed.y)<uSlC.w){ vec3 vd=(vW-uCam)/dc; vec2 kr=vd.xz/max(-vd.y,.22)*(sn>.2?.10:.075); for(int i=0;i<2;i++) PS=P-kr*sladH(PS); sl=slad(PS); float e=.032; sg=vec2(sladH(PS+vec2(e,0.))-sladH(PS-vec2(e,0.)),sladH(PS+vec2(0.,e))-sladH(PS-vec2(0.,e))); } }

#endif
  if(sn<.3&&sl.b>.01){ float b=sl.b*(1.-uWet)*(vL>8.5&&vL<9.5?0.:1.); diffuseColor.rgb*=1.-.48*b; pd=max(pd,b*.35); }
  if(sn<.3&&vL>9.5&&sl.r+sl.g>.01){ bool tr=vL>11.5&&vL<13.5; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*(tr?vec3(.72,.70,.62):vec3(.62,.58,.54)),smoothstep(.05,.7,sl.r)); nz.xz-=sg*(tr?.35:.9); uz=1.; }
  /* brzeg: mokra skarpa, wilgoć podchodząca z falą i cienki rąbek piany tam, dokąd woda sięga */

#if BRZEG==1
  if(vBr>.004&&sn<.5){ float nb=fbm(P*.9), nk=vn(P*5.); float fal=sin(uTime*.8+fbm(P*.23+2.)*9.)*.5+.5, zas=.70-.075*fal-.22*(nb-.5), mk=smoothstep(.30,.62,vBr+(nb-.5)*.3); bool pi2=vL>8.5&&vL<9.5;
    if(!pi2) diffuseColor.rgb=mix(diffuseColor.rgb,texture(uMd,vec3(P*.33,6.)).rgb*vec3(.50,.44,.36)*(.7+.5*nk),smoothstep(.22,.5,vBr+(nb-.5)*.35));
    diffuseColor.rgb*=1.-.34*mk; pd=max(pd,mk*.22); float fl=smoothstep(zas-.03,zas+.03,vBr); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.27,.205,.115)*(.8+.4*nk),smoothstep(.44,.74,vBr+(nb-.5)*.5+(nk-.5)*.12)*.92); diffuseColor.rgb*=1.-.15*fl; pd=max(pd,fl*.16); float ra=smoothstep(zas-.03,zas-.004,vBr)*(1.-smoothstep(zas+.004,zas+.035,vBr))*smoothstep(.35,.7,nk); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.62,.58),ra*.5*smoothstep(.1,.5,fal)); }

#endif
#if PLAZA==1
  if(vL>8.5&&vL<9.5||vL>12.5&&vL<13.5){ float lx=lak(P).x; vec2 jt=vec2(vn(P*2.1),vn(P*2.1+31.))-.5; float sid=texture2D(uSurf,(P+jt*2.6-uB.xy)/uB.zw).r*255.; bool pl=vL<9.5, brz=sid>8.5&&sid<9.5;
    if(lx>6.&&(pl||brz)){ float m1=fbm(P*.05), m2=fbm(P*.43+9.), wt=0.; for(int i=0;i<12;i++){ float fi=float(i), a=fi*2.39996, r=.5+fi*.34; wt+=smoothstep(.0,.04,texture2D(uWat,(P+vec2(cos(a),sin(a))*r-uB.xy)/uB.zw).r); } wt/=12.; float mok=smoothstep(.0,.34,wt+(m2-.5)*.22-.02), kra=smoothstep(.0,.07,wt+(m2-.5)*.16)*(1.-smoothstep(.10,.26,wt+(m2-.5)*.16));
      vec3 g1=texture(uMd,vec3(P*.46,16.)).rgb/vec3(.299,.222,.127), g2=texture(uMd,vec3(P2*.137,16.)).rgb/vec3(.299,.222,.127), n1=texture(uMn,vec3(P*.46,16.)).rgb; vec3 c=vec3(.52,.415,.275)*mix(vec3(.90,.89,.86),vec3(1.10,1.08,1.05),smoothstep(.36,.66,m1))*mix(g1*g1,vec3(1.),.35)*mix(vec3(1.),g2,.8); c*=.90+.2*h21(floor(P*170.))*bl+.1*(1.-bl);
      float dep=smoothstep(.40,.56,fbm(P*.09+21.))*(1.-mok); vec3 d1=dolki(P,1.35), d2=dolki(P2+4.,2.3); vec3 dd=(d1+d2*.55)*mix(.35,1.,dep)*(1.-.75*mok); uz=1.; nz.xz+=dd.xy*.62*bl; c*=1.-clamp(dd.z,-.4,1.2)*.17;
      float fz=dot(P,vec2(.83,.56))*21.+fbm(P*.35)*17.+vn(P*1.3)*2.4, rp=(1.-dep)*(1.-mok)*smoothstep(26.,8.,dc)*.9; nz.xz+=vec2(.83,.56)*cos(fz)*.17*rp; c*=1.+.055*sin(fz)*rp;
      vec3 mu=texture(uMd,vec3(P*.40+.3,17.)).rgb*3.6; c=mix(c,mu*vec3(1.,.95,.86),clamp(kra*.85+.55*smoothstep(.70,.80,vn(P*.9+50.))*smoothstep(.5,.62,m2),0.,.9)*smoothstep(.10,.34,dot(mu,vec3(.34))+.12));
      c*=mix(vec3(1.),vec3(.47,.44,.42),mok); nz.xz+=(n1.xy-.5)*vec2(1.,-1.)*mix(.9,.35,mok);
      if(!pl){ float t=smoothstep(.25,.7,vn(P*7.)+.25); c=mix(diffuseColor.rgb,c,t); uz=t; nz*=t; } diffuseColor.rgb=mix(diffuseColor.rgb,c,1.-sn); nz*=1.-sn; pd=max(pd,mok*mok*.5*(1.-sn)); if(pl) fN=vec2(0.); if(pl){ diffuseColor.rgb*=(1.-.34*smoothstep(.05,.8,sl.r))*mix(vec3(1.),vec3(.90,.86,.80),smoothstep(.3,.9,sl.r))*(1.+.10*sl.g*(1.-sl.r)); nz.xz-=sg*1.5*(1.-sn); } } }

#endif
#if SNIEG==1
  if(sn>.02&&(vL<7.5||vL>8.5)){ float m1=fbm(P*.045+2.), m2=fbm(P*.37), m3=vn(P*1.9); bool jez=vL<2.5, cho=vL>2.5&&vL<7.5; vec3 f1=texture(uMd,vec3(P*.31,18.)).rgb/.386, u1=texture(uMd,vec3(P2*.37,19.)).rgb/.485, nf=texture(uMn,vec3(P*.31,18.)).rgb, nu=texture(uMn,vec3(P2*.37,19.)).rgb;
    float ud=jez?.75:cho?mix(.45,1.,smoothstep(.35,.6,m2)):.75*smoothstep(.60,.70,fbm(P*.11+40.)); vec3 c=mix(vec3(.80,.835,.89),vec3(.90,.91,.93),smoothstep(.35,.65,m1))*mix(mix(vec3(1.),f1,.55),mix(vec3(1.),u1,.95),ud); c*=.965+.07*h21(floor(P*140.))*bl; vec2 e=vec2(.35,0.); float h0=vn(P*.55)+.45*vn(P*1.3); vec2 gr=vec2(vn((P+e)*.55)+.45*vn((P+e)*1.3)-h0,vn((P+e.yx)*.55)+.45*vn((P+e.yx)*1.3)-h0)/.35; vec3 ns=vec3(0.);
    ns.xz=-gr*(jez?.10:cho?.12:.34)*(1.-smoothstep(60.,160.,dc)); c*=1.+clamp((h0-.72)*.22,-.10,.06); vec2 qf=(nf.xy-.5)*vec2(1.,-1.)*.9, qu=(nu.xy-.5)*vec2(1.,-1.); qu=vec2(.8*qu.x-.6*qu.y,.6*qu.x+.8*qu.y)*1.7; ns.xz+=mix(qf,qu,ud)*(1.-.6*sl.r); ns.xz-=sg*1.35; c*=mix(vec3(1.),vec3(.80,.83,.88),smoothstep(.05,.7,sl.r)); c*=1.+.05*sl.g*(1.-sl.r);
    if(jez){ vec2 lk=lak(P); float kol; if(lk.x<1.) kol=max(smoothstep(.36,.16,abs(lk.x+.72+(m2-.5)*.3)),smoothstep(.36,.16,abs(lk.x+2.18+(m2-.5)*.3)))*.95+smoothstep(-2.9,-3.4,lk.x)*.35; else kol=smoothstep(.40,.60,fbm(P*.16+7.)*.7+m2*.3); if(vL>1.5) kol*=.55; kol*=.84+.24*smoothstep(.15,.85,m3); vec3 br=texture(uMd,vec3(P*.34,0.)).rgb*vec3(.62,.60,.58); kol*=.8; float sz=clamp(max(kol*1.25,smoothstep(.25,.75,sl.r)*(.72+.3*m3))-dot(u1,vec3(.333))*.25+.05,0.,1.); c*=mix(vec3(1.),vec3(.80,.785,.765),smoothstep(.0,.5,kol)); c=mix(c,br,smoothstep(.36,.95,sz)); pd=max(pd,.30*smoothstep(.5,.9,sz)); }
    else if(!cho&&vL>10.5){ vec3 pz=texture(uMd,vec3(P*.44,20.)).rgb; float k=max(smoothstep(.54,.68,fbm(P*.13+11.)*.75+m2*.25),smoothstep(.45,.85,sl.r)*.75); c=mix(c,pz*1.9,k*.8); ns.xz+=(texture(uMn,vec3(P*.44,20.)).xy-.5)*vec2(1.,-1.)*k*1.2; }
    c=min(c,vec3(.93)); diffuseColor.rgb=mix(diffuseColor.rgb,c,smoothstep(.1,.75,sn)); nz=mix(nz,ns,sn); uz=max(uz,sn);
    vec2 is=floor(P*62.); vec3 vv=normalize(uCam-vW); float isk=step(.9965,h21(is))*pow(max(0.,sin(h21(is+4.)*40.+dot(vv,vec3(23.,17.,29.)))),6.)*(1.-smoothstep(6.,22.,dc))*sn; diffuseColor.rgb+=isk*1.6; }

#endif
  if(uz>0.) normal=normalize(normal+(viewMatrix*vec4(nz.x,0.,nz.z,0.)).xyz); }`;
/* bruk rozłożony według danych mapy (vN): 1 trylinka, 2 czerwono-szara kostka, 3 szara kostka na jezdni, 4 szara „kość” */
export const BRUK = `
#if KL==1
if(vN>.5&&vWN.y>.5){ float dc=length(vW-uCam); vec2 P=mat2(.963,.269,-.269,.963)*vW.xz; int kd=int(vN+.5); vec2 id, gr=vec2(0.); float ed, px=length(fwidth(P))*.7, m1=fbm(vW.xz*.07+4.), m2=vn(vW.xz*1.7); vec3 c, be=texture(uMd,vec3(P*(kd==1?1.3:1.9),9.)).rgb*4.5;
  if(kd==1){ vec2 q=P/.36, r=vec2(1.,1.7320508), h=r*.5, a=mod(q,r)-h, b=mod(q-h,r)-h, g=dot(a,a)<dot(b,b)?a:b; id=floor((q-g)*2.+.5); vec2 ag=abs(g); float e1=dot(ag,normalize(r)), e2=ag.x; ed=(.5-max(e1,e2))*.36; gr=(e1>e2?sign(g)*normalize(r):vec2(sign(g.x),0.)); }
  else { vec2 s=kd==3?vec2(.20,.10):vec2(.20,.165); float zz=abs(fract(P.y/s.y)*2.-1.); vec2 q=P; float ro=floor(q.y/s.y); if(kd!=3) q.x+=(zz<.45?.017:-.017)*(mod(ro,2.)<.5?1.:-1.); q.x+=mod(ro,2.)*s.x*.5; id=vec2(floor(q.x/s.x),ro); vec2 f=(fract(q/s)-.5), d=(.5-abs(f))*s; ed=min(d.x,d.y); gr=d.x<d.y?vec2(sign(f.x),0.):vec2(0.,sign(f.y)); }
  float h=h21(id*.37+2.1), h2=h21(id*.71+9.3), fg=smoothstep(.10,.03,px);
  if(kd==1) c=mix(vec3(.165,.172,.176),vec3(.25,.258,.26),h)*mix(vec3(1.),be,.75)*(1.-.35*smoothstep(.70,.86,h21(floor(P*95.)))*smoothstep(16.,5.,dc));
  else if(kd==2){ bool cz=mod(id.x+floor(id.y*.5),2.)<.5; if(fbm(vW.xz*.021+60.)>.56) cz=true; c=(cz?mix(vec3(.30,.105,.075),vec3(.40,.165,.12),h):mix(vec3(.29,.275,.25),vec3(.40,.385,.35),h))*mix(vec3(1.),be,.6); }
  else c=(kd==3?mix(vec3(.24,.235,.225),vec3(.35,.34,.32),h):mix(vec3(.31,.30,.28),vec3(.43,.415,.385),h))*mix(vec3(1.),be,.6);
  c*=.80+.4*m1; float sp=kd==1?.008:.004, fu=1.-smoothstep(sp,sp+.006+px*1.2,ed); vec3 fc=mix(vec3(.105,.095,.075),vec3(.115,.13,.055),smoothstep(.56,.72,fbm(vW.xz*.33+8.))); c=mix(c,fc,fu*mix(.18,kd==1?.80:.55,fg)); c*=1.-.10*smoothstep(.55,.7,m2);
  diffuseColor.rgb=mix(diffuseColor.rgb,c,1.-sn); fN=vec2(0.); vec2 nk=gr*smoothstep(.020,.004,ed)*.45*fg+(vec2(h,h2)-.5)*.085*fg; nk=mat2(.963,-.269,.269,.963)*nk; normal=normalize(normal+(viewMatrix*vec4(nk.x,0.,nk.y,0.)).xyz*(1.-sn)); }
#endif
`;
const UV = c => [(c % 4) / 4 + .003, 1 - ((c >> 2) + 1) / 4 + .003, 1 / 4 - .006, 1 / 4 - .006]; // pole tablicy: u, v, szerokość, wysokość
// Nie wzmacniaj bez ograniczeń półprzezroczystych otworów pomiędzy
// liśćmi. Z daleka zlewały się w duże, pełne płaty.
const LODA = `vec2 sx=dFdx(vRo*2048.), sy=dFdy(vRo*2048.);
  float mi=.5*log2(max(1.,max(dot(sx,sx),dot(sy,sy))));
  diffuseColor.a=min(1.,diffuseColor.a*(1.+.17*min(mi,3.8)));`;
let tR = null; const tablica = (img, Q) => { if (tR) return tR; tR = new T.Texture(img); tR.colorSpace = T.SRGBColorSpace; tR.anisotropy = Q.an; tR.generateMipmaps = true; tR.minFilter = T.LinearMipmapLinearFilter; tR.needsUpdate = true; return tR; };
const buf = () => ({ P: [], N: [], C: [], K: [], I: [] }), done = b => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(b.P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(b.N, 3)); g.setAttribute('aCol', new T.Float32BufferAttribute(b.C, 4)); if (b.K.length) g.setAttribute('uv', new T.Float32BufferAttribute(b.K, 2)); g.setIndex(b.I); return g; };
const czworo = (b, p0, p1, p2, p3, n, c) => { const v = b.P.length / 3; col.set(c); for (const q of [p0, p1, p2, p3]) { b.P.push(q.x, q.y, q.z); b.N.push(n.x, n.y, n.z); b.C.push(col.r, col.g, col.b, 0); } b.I.push(v, v + 2, v + 1, v, v + 3, v + 2); };
const col = new T.Color(), rura = (b, a, e, r0, r1, n, c0, c1) => { const d = e.clone().sub(a).normalize(), u = V(-d.z, .001, d.x).normalize(); if (Math.abs(d.y) > .98) u.set(1, 0, 0); const w = V(0, 0, 0).crossVectors(d, u).normalize(); u.crossVectors(w, d); const v = b.P.length / 3; for (const [o, r, c] of [[a, r0, c0], [e, r1, c1 || c0]]) for (let k = 0; k <= n; k++) { const t = -k / n * 6.2832, x = Math.cos(t), y = Math.sin(t), nx = u.x * x + w.x * y, ny = u.y * x + w.y * y, nz = u.z * x + w.z * y; b.P.push(o.x + nx * r, o.y + ny * r, o.z + nz * r); b.N.push(nx, ny, nz); col.set(c); b.C.push(col.r, col.g, col.b, 0); } for (let k = 0; k < n; k++) { const i = v + k, j = i + n + 1; b.I.push(i, i + 1, j, i + 1, j + 1, j); } };
const karta = (b, x, y, z, w, h, cell, r, n, sh, stoi) => { const [u0, v0, du, dv] = UV(cell), v = b.P.length / 3, a = r() * 6.2832, M = new T.Matrix4().makeRotationFromEuler(stoi ? new T.Euler((r() - .5) * .3, a, (r() - .5) * .25, 'YXZ') : new T.Euler((r() - .5) * 2, a, r() * 6.28, 'YXZ')), q = V(0, 0, 0), f = r() < .5; for (const [p, o] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { q.set(p * w / 2, o * h / 2, 0).applyMatrix4(M); b.P.push(x + q.x, y + q.y, z + q.z); b.N.push(n.x + q.x * .12, n.y, n.z + q.z * .12); b.C.push(sh[0], sh[1], sh[2], 0); b.K.push(u0 + (f ? 1 - (p + 1) / 2 : (p + 1) / 2) * du, v0 + (o + 1) / 2 * dv); } b.I.push(v, v + 1, v + 2, v, v + 2, v + 3); };

/* ---------- drzewa: 0 lipa, 1 dąb, 2 brzoza, 3 sosna, 4 żywotnik, 5 krzew, 6 żywotnik kolumnowy, 7 klon, 10 duży krzew, 11 świerk ---------- */
// Poziomy szczegółowości zachowują te same gałązki, ich obrót, kolor i UV.
// Przed zmianą siatki zbędne kępki kurczą się, pozostałe rosną wokół środka.
// Odstęp przed progiem uwzględnia aktualizację list drzew co 5 m.
function korony(bufory, progi, maly) {
  const b = bufory[0], liczby = bufory.map(g => g.I.length / 6);
  let lista = Array.from({ length: liczby[0] }, (_, i) => i), skala = 1;
  return liczby.map((n, l) => {
    const m = liczby[l + 1] || 0, dalej = [];
    for (let j = 0; j < m; j++) dalej.push(lista[Math.floor((j + .5) * n / m)]);
    const zostaje = new Set(dalej), g = buf(), zmiana = [];
    const prog = m ? progi[l] * (maly ? .55 : 1) : 0;
    const cel = m ? Math.min(2.4, Math.sqrt(liczby[0] / m)) : skala;
    for (const i of lista) {
      const v = g.P.length / 3, koniec = !m ? skala : zostaje.has(i) ? cel : 0;
      for (let j = 0; j < 4; j++) {
        const a = i * 4 + j;
        for (let k = 0; k < 3; k++) {
          const p = b.P[a * 3 + k], d = (p - b.P[(a ^ 2) * 3 + k]) * .5;
          g.P.push(p + d * (skala - 1));
          zmiana.push(d * (koniec - skala));
          g.N.push(b.N[a * 3 + k]);
        }
        zmiana.push(prog);
        g.C.push(...b.C.slice(a * 4, a * 4 + 4));
        g.K.push(b.K[a * 2], b.K[a * 2 + 1]);
      }
      g.I.push(v, v + 1, v + 2, v, v + 2, v + 3);
    }
    const geo = done(g);
    geo.setAttribute('aKorona', new T.Float32BufferAttribute(zmiana, 4));
    lista = dalej;
    skala = cel;
    return geo;
  });
}

export function drzewa(img, Q) {
  const tR = tablica(img, Q);
  const lm = colMat({ map: tR, alphaTest: .42, side: T.DoubleSide }, { key: 'lisc2', snow: 0, wet: .3, vhead: 'attribute vec4 aKorona;', vert: `
    if(aKorona.w>0.){
      float d=length(vec3(instanceMatrix[3].xz-uCam.xz,uCam.y*.6));
      float koniec=max(aKorona.w*.8,aKorona.w-6.);
      transformed+=aKorona.xyz*smoothstep(koniec*.67,koniec,d);
    }
    vec3 baza=transformed;
    // Jeden odcień i faza podmuchu na drzewo, niezależne od pozycji kamery.
    vec2 pien=instanceMatrix[3].xz;
    float odmiana=fract(dot(pien,vec2(.2371,.618)));
    float wysokosc=smoothstep(.4,10.,baza.y);
    vCol.rgb*=mix(vec3(.86,.95,.94),vec3(1.09,1.04,.82),odmiana)
              *mix(vec3(.89,.94,.98),vec3(1.08,1.045,.98),wysokosc);
    // Środek korony jest chłodniejszy i ciemniejszy. Wysunięte gałązki
    // łapią więcej światła. Położenie pozostaje lokalne dla każdego drzewa.
    float brzeg=smoothstep(.35,2.9,length(baza.xz));
    float mlode=smoothstep(.3,1.,.52*wysokosc+.48*brzeg);
    vCol.rgb*=mix(vec3(.79,.88,.90),vec3(1.11,1.08,.95),mlode);
    float faza=uTime*1.12+dot(pien,vec2(.083,.047));
    float fala=sin(faza+.24*baza.y)+.28*sin(2.17*faza+odmiana*6.);
    transformed.xz+=vec2(.84,.46)*(.012*uWind*max(baza.y,0.)*fala);
    // Drobny ruch gałązek zanika, zanim stanie się mniejszy od piksela.
    vec2 doDrzewa=pien-uCam.xz;
    float detal=1.-smoothstep(625.,6400.,dot(doDrzewa,doDrzewa));
    if(detal>0.) transformed+=vec3(sin(uTime*2.7+baza.x*3.+pien.x),sin(uTime*2.3+baza.z*4.),cos(uTime*2.5+baza.y*3.))*.024*uWind*detal*(.45+.70*brzeg);`,
    rest: { normal: 'normal=normalize(vNormal);', map: `#include <map_fragment>\n vec2 vRo=vMapUv; ${LODA}
      // Przyciemnij nasadę i rozluźnij obrys każdej kępki. Bez dodatkowego
      // odczytu tekstury ani losowania pikseli w przestrzeni ekranu.
      vec2 lokalne=fract(vRo*4.)-.5;
      float obrzeze=smoothstep(.08,.255,dot(lokalne,lokalne));
      diffuseColor.a*=1.-obrzeze*.48;
      diffuseColor.rgb*=mix(vec3(.92,.95,.94),vec3(1.10,1.075,.98),.5+lokalne.y);
      float lisz=0.; if(uSnow>.35){ vec2 kq=vRo*4., p=fract(kq)-.5; float ce=floor(kq.x)+4.*(3.-floor(kq.y)); if(ce<9.5||ce>11.5&&ce<13.5){ lisz=1.; float r=length(p), q=1e3; float px=length(fwidth(vRo))*2.8, h0=h21(vec2(ce,3.7)); for(int i=0;i<13;i++){ float fi=float(i), an=fi*2.39996+h0*6., ro=fi<5.?0.:.07+.022*fi; vec2 d0=vec2(cos(an),sin(an)), o=d0*ro, d1=normalize(d0+vec2(-d0.y,d0.x)*(fract(fi*.618)-.5)*1.5); vec2 w=p-o; float t=dot(w,d1), L=fi<5.?.44:.24; w-=d1*clamp(t,0.,L)+vec2(-d1.y,d1.x)*.018*sin(t*34.+fi); q=min(q,length(w)-mix(.0075,.0022,clamp(t/L,0.,1.))); float t2=fract(t/.055)-.5, sd=sign(dot(p-o,vec2(-d1.y,d1.x))), ds=abs(dot(p-o,vec2(-d1.y,d1.x))); if(t>.03&&t<L) q=min(q,abs(t2*.055-ds*.75+.02)*.8-.0016+step(.075*(1.-t/L)+.012,ds)); }
      float g=exp2(floor(log2(max(px,.0008)*2.)))*1.5; float ln=1.-smoothstep(px*.25,px*.9,q), dz=step(h21(floor(p/g)+ce),.26*smoothstep(.49,.22,r)); diffuseColor.a=mix(ln,dz,smoothstep(.006,.014,px)); diffuseColor.rgb=mix(vec3(.17,.14,.115),vec3(.62,.65,.70),.12+.4*smoothstep(.5,.75,vn(vRo*200.))); } } { vec3 fn=normalize(cross(dFdx(vW),dFdy(vW))); diffuseColor.a*=smoothstep(.16,.50,abs(dot(fn,normalize(vW-uCam)))); }`, emis: '', light: `{
        float podSlonce=max(dot(normalize(vW-uCam),uSun),0.);
        float swiatlo=(.019+.245*podSlonce*podSlonce*podSlonce)*(.9+.28*obrzeze);
        totalEmissiveRadiance+=diffuseColor.rgb*uSunC*swiatlo*(.18+.82*widokSlonca)*vec3(1.08,1.,.53);
      }` }, color: 'if(uSnow>.01) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.88,.95),(1.-lisz)*uSnow*.88*smoothstep(.42,.80,vWN.y*.55+dot(diffuseColor.rgb,vec3(1.1))+(vn(vRo*330.)-.5)*.8));' }); lm.alphaToCoverage = true;
  const wm = colMat({}, { key: 'tree', wet: .3, snow: .5 });
  const lisciaste = (l, o) => { const r = rng(o.s), t = buf(), b = buf(), k = o.k, s = [9, 6, 4][l], g = o.g; rura(t, V(0, -.3, 0), V(.06, 1.5, .02), g * 1.4, g, s, k); rura(t, V(.06, 1.5, .02), V(0, 3.2, .05), g, g * .8, s, k);
    for (let i = 0; i < [9, 5, 0][l]; i++) { const a = i * 2.4 + .4, q = (1.3 + r() * 1.7) * o.R / 3.3, m = V(Math.cos(a) * q * .55, 4.4 + r() * 1.4, Math.sin(a) * q * .55), e = V(Math.cos(a) * q, 6.2 + r() * 3, Math.sin(a) * q); rura(t, V(0, 2.7 + i * .16, .05), m, g * .52, .07, 5, k); rura(t, m, e, .07, .02, 4, k); }
    const n = Math.round([290, 150, 44][l] * o.n), w = [1.65, 2.05, 3.4][l]; for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n, a = i * 2.39996, q = Math.sqrt(1 - y * y), f = .55 + .45 * Math.sqrt(r()), lob = 1 + o.lob * Math.sin(a * 3 + y * 4 + o.s), sz = o.st ? 1 - o.st * Math.max(0, y) : 1, X = Math.cos(a) * q * o.R * f * lob * sz, Z = Math.sin(a) * q * o.R * f * lob * sz, Y = o.y + y * o.H * f, nn = V(Math.cos(a) * q * .8, y * .8 + .35, Math.sin(a) * q * .8).normalize(), c = (.42 + .62 * f * (.62 + .38 * (y + 1) / 2)) * (.86 + r() * .28); karta(b, X, Y, Z, w * (.8 + r() * .45), w * (.8 + r() * .45), o.c[r() * o.c.length | 0], r, nn, [c * o.t[0], c * o.t[1], c * o.t[2]]); } return [t, b]; };
  const krzew = (l, sk) => { const r = rng(61), t = buf(), b = buf(), n = [64, 22, 8][l], w = [.85, 1.35, 2.1][l] * sk; rura(t, V(0, -.1, 0), V(.05, .9 * sk, 0), .04, .02, 4, '#5b4a3a'); for (let i = 0; i < 5 && l < 2; i++) { const a = i * 2.5; rura(t, V(0, .1, 0), V(Math.cos(a) * .7 * sk, (1 + r() * .5) * sk, Math.sin(a) * .7 * sk), .025, .01, 3, '#5b4a3a'); } for (let i = 0; i < n; i++) { const y = (i + .5) / n, a = i * 2.39996, q = Math.sqrt(1 - y * y * .92), f = .5 + .5 * Math.sqrt(r()), k = 1 + .22 * Math.sin(a * 2 + 1.3), c = (.46 + .5 * f * (.55 + .45 * y)) * (.85 + r() * .3); karta(b, Math.cos(a) * q * 1.05 * sk * f * k, (.22 + y * 1.55 * f) * sk, Math.sin(a) * q * 1.05 * sk * f * k, w * (.8 + r() * .4), w * (.8 + r() * .4), i % 4 ? 13 : 12, r, V(Math.cos(a) * q * .7, .35 + y * .7, Math.sin(a) * q * .7).normalize(), [c * .94, c, c * .74]); } return [t, b]; };
  const zywotnik = (l, H, R) => { const r = rng(41), t = buf(), b = buf(), n = [30, 11, 4][l], w = [.62, .95, 1.5][l]; rura(t, V(0, -.1, 0), V(0, H * .8, 0), .05, .02, 4, '#4c3d30'); for (let i = 0; i < n; i++) { const u = (i + .5) / n, y = H * (.10 + .80 * u), q = R * Math.pow(1 - u, .55) * (.75 + r() * .25), a = i * 2.39996, c = .55 + .5 * u + r() * .16; karta(b, Math.cos(a) * q * .7, y, Math.sin(a) * q * .7, w * (R > .4 ? 1 : .75), w * 1.15, 15, r, V(Math.cos(a) * .85, .4, Math.sin(a) * .85).normalize(), [c, c, c * .92], true); } return [t, b]; };
  const swierk = l => { const r = rng(43), t = buf(), b = buf(), n = [300, 96, 30][l], w = [1.95, 3, 4.6][l], s = [7, 5, 4][l]; rura(t, V(0, -.3, 0), V(0, 13.4, 0), .2, .03, s, '#5a4a3f'); for (let i = 0; i < n; i++) { const u = (i + .5) / n, y = .9 + 12.6 * Math.pow(u, 1.25), R0 = 2.9 * Math.pow(1 - y / 14.2, .85) * (.86 + .14 * Math.sin(y * 5.2)), a = i * 2.39996, f = .3 + .7 * Math.sqrt(r()), k = w * (.55 + .45 * (1 - y / 14)), c = (.50 + .55 * f) * (.85 + r() * .25); karta(b, Math.cos(a) * R0 * f, y - f * .35, Math.sin(a) * R0 * f, k, k * .75, 14, r, V(Math.cos(a) * .8, .5, Math.sin(a) * .8).normalize(), [c * .86, c * .98, c * .86]); } return [t, b]; };
  const B = { 0: l => lisciaste(l, { s: 73, k: '#6b6156', g: .2, R: 3.1, H: 4, y: 6.7, n: 1.05, lob: .1, st: .28, c: [13], t: [.98, 1, .80] }), 1: l => lisciaste(l, { s: 79, k: '#655a4e', g: .25, R: 3.8, H: 3.5, y: 6.6, n: 1.15, lob: .24, c: [12], t: [1, .98, .78] }), 7: l => lisciaste(l, { s: 71, k: '#7b7062', g: .21, R: 3.3, H: 3.7, y: 6.7, n: 1, lob: .2, c: [6, 7], t: [.98, 1, .80] }), 5: l => krzew(l, .66), 10: l => krzew(l, 1), 4: l => zywotnik(l, 1.9, .55), 6: l => zywotnik(l, 2.6, .34), 11: swierk,
    2: l => { const r = rng(83), t = buf(), b = buf(), s = [8, 5, 4][l], n0 = [30, 12, 4][l], os = y => V(Math.sin(y * .35) * .16, y, Math.sin(y * .27 + 1) * .14); // brzoza
      for (let i = 0; i < n0; i++) { const y0 = -.2 + i * 11.4 / n0, y1 = y0 + 11.4 / n0, q = y => .155 * (1 - Math.max(0, y) / 12.6), k = y => y < .25 ? '#4a433b' : y < .8 ? '#8d8579' : ['#cfcabd', '#d8d3c7', '#c8c2b4'][Math.abs(Math.round(y * 7)) % 3]; rura(t, os(y0), os(y1), q(y0), q(y1), s, k(y0), k(y1)); }
      /* ciemne, poprzeczne spękania kory: krótkie łuki na części obwodu, najgęściej przy ziemi */ if (l < 2) for (let i = 0; i < [64, 26][l]; i++) { const y = .3 + 8.6 * r() ** 1.5, R0 = .157 * (1 - y / 12.6), a = r() * 6.283, w = .3 + r() * 1.1, h = (.012 + r() * .05) * (y < 1.6 ? 2 : 1), o = os(y), m = w > .9 ? 3 : 2; for (let j = 0; j < m; j++) { const a0 = a + w * j / m, a1 = a + w * (j + 1) / m, e = u => h * (1 - Math.abs(u * 2 - 1) * .75), P = (u, g) => V(o.x + Math.cos(u) * R0, y + g, o.z + Math.sin(u) * R0); czworo(t, P(a0, -e(j / m)), P(a1, -e((j + 1) / m)), P(a1, e((j + 1) / m)), P(a0, e(j / m)), V(Math.cos(a), 0, Math.sin(a)), '#3b3731'); } }
      for (let i = 0; i < [15, 6, 0][l]; i++) { const a = i * 2.4, y = 3.2 + i * .52, q = 1.5 * (1 - (y - 3) / 11), o = os(y); rura(t, o, V(o.x + Math.cos(a) * q, y + 1.1, o.z + Math.sin(a) * q), .032, .01, 4, '#5b5148'); }
      const n = [105, 40, 16][l], w = [1.6, 2.4, 3.3][l]; for (let i = 0; i < n; i++) { const u = (i + .5) / n, y = 3.3 + 8.3 * u, R0 = 1.75 * Math.pow(Math.sin(Math.PI * Math.min(.97, .16 + .80 * u)), .7), a = i * 2.39996, f = .25 + .75 * Math.sqrt(r()), X = Math.cos(a) * R0 * f, Z = Math.sin(a) * R0 * f, c = (.58 + .42 * f) * (.86 + r() * .26) * (.82 + .22 * u); karta(b, X, y, Z, w * (.75 + r() * .4), w * (.95 + r() * .5), r() < .5 ? 8 : 9, r, V(Math.cos(a) * .7, .45, Math.sin(a) * .7).normalize(), [c * 1.02, c, c * .80], true); } return [t, b]; },
    3: l => { const r = rng(97), t = buf(), b = buf(), s = [8, 5, 4][l]; rura(t, V(0, -.3, 0), V(.05, 4.5, .02), .21, .165, s, '#594a40', '#6d5443'); rura(t, V(.05, 4.5, .02), V(-.03, 9, .06), .165, .115, s, '#6d5443', '#a3704f'); rura(t, V(-.03, 9, .06), V(0, 13.2, 0), .115, .03, s, '#a3704f', '#a3704f'); // sosna
      for (let i = 0; i < [20, 8, 0][l]; i++) { const a = i * 2.4, y = 4.6 + i * .42, q = y < 7.4 ? .5 + r() * .7 : 1.5 * (1 - (y - 7.4) / 9); rura(t, V(0, y, 0), V(Math.cos(a) * q, y + (y < 7.4 ? -.05 : .5), Math.sin(a) * q), .035, .012, 4, '#6b5344'); }
      const n = [74, 30, 12][l], w = [1.75, 2.5, 3.6][l]; for (let i = 0; i < n; i++) { const u = (i + .5) / n, y = 7.4 + 6 * u, R0 = 2.15 * Math.sin(Math.PI * Math.min(.96, .2 + .74 * u)), a = i * 2.39996, f = .3 + .7 * Math.sqrt(r()), c = (.80 + .7 * f) * (.85 + r() * .3); karta(b, Math.cos(a) * R0 * f, y + (r() - .5) * .5, Math.sin(a) * R0 * f, w, w * .8, 10, r, V(Math.cos(a) * .6, .6, Math.sin(a) * .6).normalize(), [c * 1.1, c * 1.12, c * .85]); } return [t, b]; },
  };
  const LOD = [], LIS = []; for (const k in B) { LOD[k] = []; const bufory = []; for (const l of [0, 1, 2]) { const [t, b] = B[k](l); LOD[k].push(done(t)); bufory.push(b); } LIS[k] = korony(bufory, Q.treeD || [78, 215], [4,5,6,10].includes(+k)); } return { LOD, LIS, wm, lm };
}

export function createDzicz(world, scene, Q, img) {
  if (!Q.post) return null; const tR = tablica(img, Q), root = new T.Group(); scene.add(root); U.uPr.value = 1;
  /* ---------- łąka: skrzyżowane kępy wokół kamery, wysokość zależna od odległości od jezdni ---------- */
  const laka = (S, n, w, S0, seed) => {
    const p = [], uv = [], nn = [], I = []; for (let k = 0; k < 2; k++) { const a = k * 1.75 + .3, c = Math.cos(a) * .5, s = Math.sin(a) * .5, v = p.length / 3; for (const [x, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { /* kartki stoją obok siebie i lekko się rozchylają; skrzyżowane w środku wyglądały z góry jak gwiazdki */ const od = (k ? -.27 : .27) + (k ? -.2 : .2) * y; p.push(x * c - s * 2 * od, y, x * s + c * 2 * od); uv.push(x * .5 + .5, y); nn.push(0, 1, 0); } I.push(v, v + 1, v + 2, v, v + 2, v + 3); }
    const g = new T.InstancedBufferGeometry(), r = rng(seed), o = new Float32Array(n * 3).map(() => r()); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new T.Float32BufferAttribute(nn, 3)); g.setIndex(I); g.setAttribute('aO', new T.InstancedBufferAttribute(o, 3)); g.instanceCount = n;
    const m = std({ side: T.DoubleSide, alphaTest: .42, roughness: .9 }, { key: 'laka' + S, snow: 0, wet: .3, uniforms: { ...lakU(), tRo: { value: tR }, uWat: { value: world.watT } },
      vhead: `attribute vec3 aO; uniform sampler2D uSurf,uWat; uniform vec4 uB; uniform vec3 uCam; uniform float uSnow; varying vec2 vRo; varying vec4 vK; varying vec3 vKb; ${NOISE} ${SLAD} ${LAK}`,
      vert: `float S=${S.toFixed(1)}; vec2 gp=uCam.xz+(fract(aO.xy-uCam.xz/S)-.5)*S, lk=lak(gp); float dc=length(gp-uCam.xz), d=lk.x+2.8, wi0=lk.y, h1=h21(aO.xy*91.7), h2=h21(aO.yx*57.3+3.), id=texture2D(uSurf,(gp-uB.xy)/uB.zw).r*255.; float pl=fbm(gp*.07+5.), ps=vn(gp*.21+17.);
        float ro=d<5.6?2.:(pl>.56?1.:pl<.40?11.:0.), kh=1.; if(d<5.6&&h1>.8) ro=1.; if(d>5.&&ps>(d<14.?.70:.80)&&h1>.25) ro=3.; else if(d>4.6&&ps<.27&&h1>.45) ro=4.; else if(d>5.6&&h1>.86) ro=2.; vec3 kb=vec3(1.);
        if(id>13.5&&id<19.5&&d>9.){ /* uprawy */ if(id<14.5){ kh=step(.93,h1)*.5; ro=4.; } else if(id<15.5){ ro=0.; kh=.62; kb=vec3(.82,1.02,.62); } else if(id<16.5||id>17.5&&id<18.5){ ro=11.; kh=id<17.?.82:.6; } else if(id<17.5){ ro=0.; kh=.42; kb=vec3(.72,.98,.62); } else { ro=2.; kh=1.25; kb=vec3(1.15,1.05,.55); } }
        if(id>11.5&&id<12.5){ ro=h1>.7?3.:h1>.4?0.:4.; kh=.9; }
        if(wi0<.35){ ro=h1>.93?2.:0.; kb=vec3(.84,.95,.76); }
        float hh=mix(.40,1.08,smoothstep(3.6,8.5,d))*(.62+.62*h2)*(ro>2.5&&ro<4.5?1.12:1.)*kh*mix(.13,1.,smoothstep(.08,.85,wi0)); hh*=1.-smoothstep(${(S * .40).toFixed(1)},${(S * .5).toFixed(1)},dc); ${S0 ? `hh*=smoothstep(${(S0 * .30).toFixed(1)},${(S0 * .44).toFixed(1)},dc)*step(.28,wi0);` : ''} hh*=1.-uSnow*.35; hh*=1.-.86*smoothstep(.04,.2,max(slad(gp).r,slad(gp+vec2(.12,.05)).r));
        float ok=step(3.25+(h1-.5)*.9,d)*(id>10.5&&id<19.5||id>8.5&&id<9.5&&d<9.?1.:0.); if(ok<.5||hh<.05||abs(wi0-.0118)<.0025) hh=0.; /* 3/255: trawa koszona na lotnisku, bez kęp */ float wb=0.; if(hh>0.){ for(int i=0;i<4;i++){ float qa=float(i)*1.5708+.4; vec2 qv=vec2(cos(qa),sin(qa)); wb=max(wb,step(.002,texture2D(uWat,(gp+qv*1.5-uB.xy)/uB.zw).r)*.10); wb=max(wb,step(.002,texture2D(uWat,(gp+qv*.7-uB.xy)/uB.zw).r)*.26); } if(wb>.2) hh=0.; }
        float an=aO.z*39., W=${w.toFixed(2)}*(.8+.5*h1)*mix(.42,1.,smoothstep(3.8,7.5,d))*mix(.36,1.,smoothstep(.05,.6,wi0))*mix(.24,1.,smoothstep(.10,.50,hh)); transformed.xz=mat2(cos(an),-sin(an),sin(an),cos(an))*transformed.xz*W; transformed.y*=hh*${w > 2 ? '1.25' : '1.12'}; if(hh<.01) transformed=vec3(0.,-9.,0.);
        float wi=(sin(uTime*1.5+gp.x*.22+gp.y*.13)+.45*sin(uTime*3.7+gp.x*1.3+h1*6.))*uWind*.055*uv.y*uv.y*hh; transformed.xz+=vec2(wi,wi*.5); transformed+=vec3(gp.x,.02-wb,gp.y);
        vec2 ce=vec2(mod(ro,4.),floor(ro/4.)); vRo=vec2((ce.x+.006+(h2>.5?uv.x:1.-uv.x)*.988)/4.,1.-(ce.y+1.-uv.y*.985-.008)/4.); vK=vec4(uv.y,h1,pl,min(d,mix(4.,20.,wi0))); vKb=kb;`,
      fhead: 'uniform sampler2D tRo; varying vec2 vRo; varying vec4 vK; varying vec3 vKb;', map: `diffuseColor=texture2D(tRo,vRo); ${LODA}`, color: 'diffuseColor.rgb*=mix(mix(.62,.34,smoothstep(4.,8.,vK.w)),1.12,smoothstep(0.,.75,vK.x))*(.80+.36*vK.y)*vKb; diffuseColor.rgb*=mix(vec3(1.0,1.03,.80),vec3(1.20,1.05,.78),smoothstep(.38,.6,vK.z)); diffuseColor.rgb*=mix(vec3(.60,.80,.58),vec3(1.),smoothstep(8.5,12.5,vK.w)); if(uSnow>.01) diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.95,.85,.75),vec3(.80,.84,.92),uSnow*(.22+.55*vK.x*vK.x+.18*vn(vRo*vec2(90.,40.))));',
      normal: 'normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);', light: '{ float bk=max(dot(normalize(vW-uCam),uSun),0.); totalEmissiveRadiance+=diffuseColor.rgb*uSunC*(.015+.17*bk*bk)*(.2+.8*widokSlonca)*vK.x*vec3(1.05,1.,.6); }' });
    m.alphaToCoverage = true; const q = new T.Mesh(g, m); q.frustumCulled = false; q.receiveShadow = true; root.add(q); return q; };
  const U2 = Q.post > 1; laka(U2 ? 84 : 66, U2 ? 17000 : 9500, 1.15, 0, 5); laka(U2 ? 250 : 210, U2 ? 21000 : 12500, 2.6, U2 ? 84 : 66, 9);

  const P = world.GW.proba; if (P?.length) { const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const LL = L.at(-1);
  const at = (s, d) => { let i = 1; while (i < P.length - 1 && L[i] < s) i++; const l = L[i] - L[i - 1], t = (s - L[i - 1]) / l, dx = (P[i][0] - P[i - 1][0]) / l, dz = (P[i][1] - P[i - 1][1]) / l; return { x: P[i - 1][0] + dx * l * t - dz * d, z: P[i - 1][1] + dz * l * t + dx * d, dx, dz }; };
  /* ---------- słupy, płot, słupki drogowe, bele słomy, wiata ---------- */
  { const wm = colMat({}, { key: 'tree', wet: .3, snow: .5 }), w = buf(), s = buf(), r = rng(19), pud = (b, x, y, z, a, sx, sy, sz, c) => { const g = new T.BoxGeometry(sx, sy, sz), M = new T.Matrix4().makeRotationY(a).setPosition(x, y, z), v = b.P.length / 3; g.applyMatrix4(M); b.P.push(...g.attributes.position.array); b.N.push(...g.attributes.normal.array); col.set(c); for (let i = 0; i < 24; i++) b.C.push(col.r, col.g, col.b, 0); for (const i of g.index.array) b.I.push(v + i); };
    let o = null; const sl = []; for (let t = 24; t < LL - 6; t += 44) { const q = at(t, 9.4), a = Math.atan2(-q.dz, q.dx), lean = (r() - .5) * .16; sl.push([q.x, q.z, .16]); rura(w, V(q.x, -.4, q.z), V(q.x + lean, 7.6, q.z), .14, .095, 8, '#6f6558'); pud(w, q.x + lean, 7.2, q.z, a + Math.PI / 2, 1.5, .1, .1, '#665c50'); const e = [-.65, 0, .65].map(k => V(q.x + lean - q.dz * k, 7.38, q.z + q.dx * k)); for (const p of e) pud(s, p.x, 7.32, p.z, 0, .06, .13, .06, '#cfcabd'); if (o) for (let k = 0; k < 3; k++) for (let i = 0; i < 9; i++) { const p = f => o[k].clone().lerp(e[k], f).add(V(0, -Math.sin(f * Math.PI) * .75, 0)); rura(s, p(i / 9), p((i + 1) / 9), .012, .012, 3, '#1b1b1b'); } o = e; }
    for (const [a, b, d] of [[60, 250, -13.5], [330, 520, 15], [560, 700, -14.5]]) { let o2 = null; for (let t = a; t < Math.min(b, LL); t += 3.1) { const q = at(t, d + (r() - .5) * .15), h = 1.1 + r() * .18, ln = (r() - .5) * .14; rura(w, V(q.x, -.2, q.z), V(q.x + ln, h, q.z + (r() - .5) * .1), .055, .05, 6, r() < .5 ? '#857a6a' : '#6c6254'); const e = V(q.x + ln, h - .12, q.z); if (o2 && r() > .06) for (const y of [0, -.36, -.68]) rura(s, o2.clone().add(V(0, y, 0)), e.clone().add(V(0, y, 0)), .006, .006, 3, '#4a4038'); o2 = e; } }
    for (let t = 12; t < LL - 8; t += 50) for (const k of [1, -1]) { const q = at(t + (k > 0 ? 0 : 3), 3.75 * k), a = Math.atan2(-q.dz, q.dx); pud(s, q.x, .5, q.z, a, .05, 1.02, .12, '#d3d1c8'); pud(s, q.x, .84, q.z, a, .054, .2, .124, '#1d1d1d'); pud(s, q.x, .84, q.z, a, .058, .15, .05, k > 0 ? '#a01c14' : '#a01c14'); }
    const bele = []; for (let i = 0; i < 26; i++) { const k = r() < .5 ? 1 : -1, q = at(30 + r() * (LL - 60), k * (34 + r() * 44)), a = r() * 3.1, c = Math.cos(a) * .62, d = Math.sin(a) * .62; bele.push([q.x, q.z]); const A = V(q.x - c, .68, q.z - d), B = V(q.x + c, .68, q.z + d), n = r() < .5 ? '#a58a55' : '#b39a62'; rura(s, A, B, .72, .72, 18, n); rura(s, V(q.x - c * 1.001, .68, q.z - d * 1.001), A, .02, .72, 18, '#8d7443'); rura(s, B, V(q.x + c * 1.001, .68, q.z + d * 1.001), .72, .02, 18, '#8d7443'); }
    /* murowana wiata przystankowa jak przy dawnych szosach */
    const q = at(LL * .47, 5.6), a = Math.atan2(-q.dz, q.dx), W = (x, y, z, sx, sy, sz, c, b = s) => { const X = Math.cos(a) * x + Math.sin(a) * z, Z = -Math.sin(a) * x + Math.cos(a) * z; pud(b, q.x + X, y, q.z + Z, a, sx, sy, sz, c); }, sd = 1; W(0, .06, .4 * sd, 4.6, .16, 3.4, '#8d8a82'); W(0, 1.25, 1.75 * sd, 4.2, 2.4, .24, '#d2cab6'); for (const k of [-1, 1]) W(k * 1.98, 1.25, .75 * sd, .24, 2.4, 2.1, '#cbc3ae'); W(0, 2.54, .6 * sd, 4.9, .2, 3, '#77746d'); W(0, .36, 1.763 * sd, 4.22, .62, .25, '#6e4a3a'); W(0, .52, 1.4 * sd, 3.2, .08, .4, '#6b5a45', w); for (const k of [-1.2, 1.2]) W(k, .28, 1.4 * sd, .16, .44, .34, '#8d8a82');
    for (const [b, m] of [[w, wm], [s, colMat({}, { key: 'probs', wet: .4 })]]) { const g = done(b), q2 = new T.Mesh(g, m); q2.castShadow = q2.receiveShadow = true; q2.layers.enable(5); q2.frustumCulled = false; root.add(q2); }
    const wi = [at(LL * .47 - 2.1, 7.3), at(LL * .47 + 2.1, 7.3)], wn = (C, x, z) => x >= C.x0 && x < C.x0 + 400 && z >= C.z0 && z < C.z0 + 400;
    world.hooks.push({ add: C => { for (const p of sl) if (wn(C, p[0], p[1])) world.post(C, p[0], p[1], p[2]); for (const p of bele) if (wn(C, p[0], p[1])) world.post(C, p[0], p[1], .8); if (wn(C, wi[0].x, wi[0].z)) world.segs(C, [wi[0].x, wi[0].z], [wi[1].x, wi[1].z], 2.4); } }); } }
  /* ---------- inne drogi za miastem: słupki, słupy z drutami, bele na ścierniskach ---------- */
  const wm = colMat({}, { key: 'tree', wet: .3, snow: .5 }), sm = colMat({}, { key: 'probs', wet: .4 }), G = f => { const b = buf(); f(b); return done(b); };
  const pudG = (b, x, y, z, sx, sy, sz, c) => { const g = new T.BoxGeometry(sx, sy, sz).translate(x, y, z), v = b.P.length / 3; b.P.push(...g.attributes.position.array); b.N.push(...g.attributes.normal.array); col.set(c); for (let i = 0; i < 24; i++) b.C.push(col.r, col.g, col.b, 0); for (const i of g.index.array) b.I.push(v + i); };
  const gs = G(b => { pudG(b, 0, .5, 0, .05, 1.02, .12, '#d3d1c8'); pudG(b, 0, .84, 0, .054, .2, .124, '#1d1d1d'); pudG(b, 0, .84, 0, .058, .15, .05, '#a01c14'); }), gp = G(b => { rura(b, V(0, -.4, 0), V(0, 7.6, 0), .14, .095, 8, '#6f6558'); pudG(b, 0, 7.2, 0, .1, .1, 1.5, '#665c50'); }), gb = G(b => { rura(b, V(-.62, .68, 0), V(.62, .68, 0), .72, .72, 18, '#ab915b'); rura(b, V(-.621, .68, 0), V(-.62, .68, 0), .02, .72, 18, '#8d7443'); rura(b, V(.62, .68, 0), V(.621, .68, 0), .72, .02, 18, '#8d7443'); });
  world.wzor(gs, gp); world.hooks.push({ add: (C, W) => {
    const l = W.wies || [], inn = p => p[0] >= C.x0 && p[0] < C.x0 + 400 && p[1] >= C.z0 && p[1] < C.z0 + 400, a = l.filter(p => p[3] === 0), s = l.filter(p => p[3] === 1); if (a.length) world.inst(C, gs, sm, a.map(p => [p[0], 0, p[1], p[2]]), 160);
    if (s.length) { const m = s.filter(inn); if (m.length) world.inst(C, gp, wm, m.map(p => [p[0], 0, p[1], p[2]]), 420); for (const p of m) world.post(C, p[0], p[1], .15);
      const b = buf(); for (const p of m) { const e = s.find(q => q[5] === p[5] && q[4] === p[4] + 1); if (!e) continue; for (const k of [-.65, 0, .65]) { const A = V(p[0] + Math.sin(p[2]) * k, 7.38, p[1] + Math.cos(p[2]) * k), E = V(e[0] + Math.sin(e[2]) * k, 7.38, e[1] + Math.cos(e[2]) * k), f = t => A.clone().lerp(E, t).add(V(0, -Math.sin(t * Math.PI) * .75, 0)); for (let i = 0; i < 7; i++) rura(b, f(i / 7), f((i + 1) / 7), .012, .012, 3, '#1b1b1b'); } } if (b.P.length) world.mesh(C, done(b), sm, 420); }
    if (C.ids) { const r = rng(Math.abs(C.i * 911 + C.j * 37) + 7), bl = []; for (let i = 0; i < 46 && bl.length < 14; i++) { const x = r() * 512 | 0, z = r() * 512 | 0, id = C.ids[z * 512 + x]; if ((id === 16 || id === 18) && (!C.lak || C.lak[(z * 512 + x) * 2] > 250 && C.lak[(z * 512 + x) * 2 + 1] > 200)) bl.push([C.x0 + x * .78125, 0, C.z0 + z * .78125, r() * 3.1]); } if (bl.length) { world.inst(C, gb, sm, bl, 380); for (const p of bl) world.post(C, p[0], p[2], .8); } }
  } });
  return { root };
}
