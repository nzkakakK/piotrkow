import { GOT } from './gotowe.js';
// Rysunek lamp dopasowany do kształtu klosza: vU biegnie wzdłuż lampy (0 przy środku auta, 1 przy boku) i od dołu do góry, uKl to jej wymiary w metrach. Styl zależy od auta.
// Wnętrze lampy leży za szybką: każda warstwa (listwa świetlna, soczewki, dno) ma własną głębokość i przesuwa się względem pozostałych razem z kątem patrzenia.
export const KLOSZE = `
#if CZ==1
 if(uKl.x>0.&&vTx<.5&&vPn>4.5&&vPn<6.5){ float stl=fract(uKl.x*7.31+uKl.y*13.7+uKl.w*5.1),poz=vFl.x; bool prz=vPn<5.5; vec2 K=prz?uKl.xy:uKl.zw,p=vU*K; float L=K.x,H=K.y,aa=fwidth(p.y)+.0005;
  /* przesunięcie na metr głębokości: kierunek patrzenia w układzie klosza */
  vec3 e1=dFdx(vDm.xyz),e2=dFdy(vDm.xyz),nn=normalize(cross(e1,e2)),v=normalize(vDm.xyz-vCL); vec2 d1=dFdx(p),d2=dFdy(p); if(dot(nn,v)>0.) nn=-nn; vec3 a1=cross(e2,nn),a2=cross(nn,e1); float dt=dot(e1,a1); vec2 g=vec2(dot(v,(a1*d1.x+a2*d2.x)/dt),dot(v,(a1*d1.y+a2*d2.y)/dt))/max(-dot(v,nn),.35); g=clamp(g,-1.6,1.6)*.72; float br=min(min(p.y,H-p.y),min(p.x,L-p.x)*1.2);
  if(vU.x<.005){ vec2 q=p; diffuseColor.rgb=prz?vec3(.10,.105,.11):vec3(.16,.01,.01); { vec2 od=fract(vec2(vDm.z,vDm.y)*90.)-.5; if(!prz) diffuseColor.rgb*=.6+.9*smoothstep(.5,.1,length(od)); } em=prz?vec3(0.):vPE*.05; pG=1.1; }
  else if(prz&&uLa.w>2.5){ /* Laguna III: dwie okrągłe soczewki liczone promieniem w układzie auta, grafitowe dno i chromowana brew */
    float xo=uLa.w<3.5?1.393:uLa.w<4.5?1.340:1.313,yo=uLa.w>4.5?-.004:0.,sg=sign(vDm.z),hd=vLt.x,on=step(.05,hd),mij=smoothstep(.36,.55,hd),dl=smoothstep(1.25,1.5,hd),pz=on*step(hd,.1); vec3 o=vDm.xyz*vec3(1.,1.,sg),d=v*vec3(1.,1.,sg); vec2 pd=p+g*.055,pl=p+g*.010; float yy=clamp(pd.y/H,0.,1.);
    vec3 b=vec3(.036,.038,.042)*(.35+1.1*yy); b+=vec3(.035,.037,.040)*smoothstep(.42,.5,abs(fract(pd.x*26.)-.5))*(1.-yy); float brew=smoothstep(.80,.84,pl.y/H)*smoothstep(1.,.97,pl.y/H); b=mix(b,vec3(.34,.355,.37)*(.55+.9*pow(.5+.5*sin(pl.x*9.+g.x*2.5),2.)),brew*.9); vec3 lum=vec3(0.);
    for(int i=0;i<2;i++){ vec3 c=i==0?vec3(xo+.815,.712+yo,.500):vec3(xo+.625,.738+yo,.652),ax=normalize(i==0?vec3(1.,.06,.30):vec3(1.,.06,.62)); float dn=dot(d,ax); if(dn>-.16) continue; float tt=dot(c-o,ax)/dn; vec3 h=o+d*tt-c; vec3 px=normalize(cross(vec3(0.,1.,0.),ax)),py=cross(ax,px); vec2 q=vec2(dot(h,px),dot(h,py)); float a=length(q),R=i==0?.047:.053,r=i==0?.031:.036,e=fwidth(a)+.0004,pal=i==1?on*(1.-pz):dl; vec3 h2=o+d*(tt-.026/max(-dn,.2)*-1.)-c; vec2 q2=vec2(dot(h2,px),dot(h2,py)); float ad=length(q2),th=atan(q2.y,q2.x);
      float ob=smoothstep(R+e,R-e,a)*smoothstep(R*.90-e,R*.90+e,a),mi=smoothstep(R*.92+e,R*.92-e,a),so=smoothstep(r+e,r-e,a); vec3 odb=vec3(.07)+vec3(.42,.435,.45)*pow(.5+.5*sin(th+1.1+g.x*2.),3.)+vec3(.10)*pow(.5+.5*sin(th*3.),6.); b=mix(b,odb*(.35+.8*smoothstep(r*.8,R,ad)),mi); b=mix(b,vec3(.40,.415,.43),ob); vec2 u=q/r; float bb=smoothstep(.36,.10,length(u-vec2(-.28,.38)-g*.10))+.40*smoothstep(.55,.1,length(u-vec2(.26,-.36)+g*.15))+.20*smoothstep(.6,.95,length(u))*smoothstep(-.2,.7,u.y); b=mix(b,vec3(.020,.024,.034)+vec3(.60,.64,.70)*bb,so); b=mix(b,vec3(.30),smoothstep(r*1.10+e,r*1.10-e,a)*smoothstep(r-e,r+e,a)*.8);
      vec3 cie=vec3(1.,.96,.88); lum+=mix(.6,1.,mij)*cie*pal*(so*(2.6+2.*bb)*(.6+.4*smoothstep(.3,-.05,u.y))+mi*(1.-so)*(.35+.9*odb.g)+ob*.5); if(i==0) lum+=vec3(1.,.90,.72)*pz*(1.4*exp(-a*a/(r*r)*7.)+.18*mi); }
    float ki=step(.1,vLt.z),kr=smoothstep(.70,.74,pd.x/L)*smoothstep(.93,.90,pd.x/L)*smoothstep(.22,.28,yy)*smoothstep(.78,.72,yy); b=mix(b,vec3(.125,.115,.105)*(.6+.7*pow(.5+.5*sin(pd.x*160.),2.)),kr*.7); lum+=vec3(1.,.27,.004)*ki*(kr*2.2+brew*step(.45,pl.x/L)*.25);
    diffuseColor.rgb=b*(smoothstep(0.,.005,br)*.9+.1); em=lum*(vPE.x>0.||ki>.05?1.:0.); pG=.50; }
  else if(prz){ int ty=int(uLa.x+.5),st=int(uLa.y+.5),ns=int(uLa.z+.5);
    int opc=int(mod(floor(vFl.z),4.));
    if(uProfil>0.){
      if(opc>0){ty=opc==2?1:0;ns=2;}
      else if(uProfil<1.5){ns=2;st=7;}
    }
    float zn=uLa.w, hd=vLt.x, on=step(.05,hd), mij=smoothstep(.36,.55,hd), dl=smoothstep(1.25,1.5,hd), ki=vLt.z; float pz=on*step(hd,.1); bool nieruch=vSt.w<.5; if(nieruch) on*=mij;
    float lz=ty==0?1.:.86, r=min(H*(ty==0?.40:ty==1?.36:ns>2?.24:.31),L/float(ns)*(ty==0?.44:.36)); r=min(r,ty==0?.085:.050); float w=clamp(H*(st==7?.055:.085),.004,.011); vec2 pd=p+g*.055,ps=p+g*.030,pl=p+g*.012;
    /* dno: czarna obudowa z żebrami, w starszych lampach jaśniejsza i gładka; ścianki boczne widać, gdy promień wychodzi poza obrys */
    vec2 za=max(max(-pd,pd-K),0.); float sc=smoothstep(.0,.004,max(za.x,za.y)); vec3 b=(ty==0?vec3(.075,.078,.082):vec3(.010,.011,.013))*(1.+1.6*clamp(pd.y/H,0.,1.)); b+=vec3(.026,.028,.032)*smoothstep(.55,.95,fract((pd.x*.8+pd.y*.45)*62.))*(1.-sc)*(ty==0?.4:1.); b=mix(b,vec3(.050,.054,.060)*(.4+.6*smoothstep(0.,.05,max(za.x,za.y))),sc);
    float so=0.,ob=0.,ha=0.,bl=0.,sw=0.,zar=0.; vec3 miska=vec3(0.),lum=vec3(0.),pil=vec3(0.); float x0=ty==0?.30:ns==1?.42:.28,x1=ty==0?.68:ns>2?.80:.62; vec3 cie=ty==0?vec3(1.,.80,.50):ty==1?vec3(.93,.97,1.):vec3(1.,.99,.96);
    if(uProfil>0.)cie=opc==3?vec3(1.,.51,.055):opc==2?vec3(.69,.85,1.):opc==1?vec3(1.,.68,.33):vec3(1.,.98,.93);
    for(int i=0;i<4;i++){ if(i>=ns) break; float t=ns==1?.5:float(i)/float(ns-1); vec2 c=vec2(L*(ns==1?.45:mix(x0,x1,t)),H*.53),qs=ps-c,qd=p+g*.046-c; float a=length(qs),ad=length(qd),R=ty==0?r*1.05:r*1.28,th=atan(qd.y,qd.x);
      /* światła mijania po stronie zewnętrznej, drogowe po wewnętrznej; jeden klosz robi jedno i drugie */
      float pal=ns==1?1.:ty==2&&ns>2?(i<ns-1?1.:dl):(i==ns-1?1.:dl), ruch=ty==2?mij:on; float cel=pal*ruch*(1.-pz); if(i==0) pil=vec3(1.,.90,.70)*pz*(1.6*exp(-dot(qd,qd)/(r*r)*9.)+.25*smoothstep(R,0.,ad));
      float mi=smoothstep(R+aa,R-aa,ad); vec3 odb=vec3(.09,.095,.10)+vec3(.46,.48,.50)*pow(.5+.5*sin(th+1.2+g.x*2.),3.)+vec3(.14)*pow(.5+.5*sin(th*3.+g.y*3.),6.);
      if(ty==0){ /* gładka misa z żarówką w środku i ciemnym kapturkiem */ float gl=clamp(ad/R,0.,1.); odb*=.45+.75*gl; odb+=vec3(.05)*step(.5,fract(th*2.55))*smoothstep(.5,1.,gl); float zk=smoothstep(R*.26+aa,R*.26-aa,length(p+g*.030-c)),rant=smoothstep(R*1.0+aa,R*1.0-aa,ad)*smoothstep(R*.93-aa,R*.93+aa,ad); b=mix(b,odb,mi); b=mix(b,vec3(.20,.205,.21),rant); b=mix(b,mix(vec3(.16,.165,.17),vec3(.42,.42,.40),smoothstep(R*.16,R*.05,length(p+g*.030-c-vec2(-.05,.07)*R))),zk); lum+=cie*cel*(mi*(.55+1.5*pow(1.-gl,2.)+.8*odb.g)+zk*2.4)*mix(.55,1.35,mij); }
      else { mi*=1.-smoothstep(r*lz+aa,r*lz-aa,a); vec3 m2=odb*smoothstep(r*.7,R,ad); b=mix(b,m2,mi); float s0=smoothstep(r*lz+aa,r*lz-aa,a),o0=smoothstep(r*.98+aa,r*.98-aa,a)*smoothstep(r*.84-aa,r*.84+aa,a); vec2 h=qs/r; float bb=length(h)<.9?smoothstep(.34,.08,length(h-vec2(-.26,.36)-g*.10))+.45*smoothstep(.55,.1,length(h-vec2(.24,-.36)+g*.16))+.16*smoothstep(.55,.86,length(h))*smoothstep(-.2,.7,h.y):0.; b=mix(b,(ty==1?vec3(.014,.020,.040):vec3(.010,.013,.022))+vec3(.62,.66,.74)*bb,s0); b=mix(b,vec3(.40,.41,.42),o0); lum+=mix(.6,1.,mij)*cie*cel*(s0*(2.4+2.4*bb)*(.55+.45*smoothstep(.25,-.05,h.y))+o0*1.2+mi*.5);
        if(st==5){ float rg=smoothstep(w*.5+aa,w*.5-aa,abs(length(pl-c)-r*1.18))*step(-.80,(pl.y-c.y)/r); b=mix(b,vec3(.50,.51,.52),rg); lum+=vec3(1.,.95,.86)*rg*on*(ty==1?1.1:mix(2.2,.8,mij))*(1.-step(.1,ki)*step(.5,zn)); lum+=vec3(1.,.27,.004)*2.*rg*step(.1,ki)*step(.5,zn); } } }
    /* listwa świateł dziennych: kształt zależy od auta, halogeny i część ksenonów jej nie mają */
    if(ty==2&&st!=5||ty==1&&(st<5||st==7)){ vec2 u=pl/K; float dd=1e3; float dol=abs(pl.y-H*.16),gor=abs(H*.86-pl.y); if(st==0) dd=min(dol,max(abs(pl.x-L*.92),pl.y-H*.72)); else if(st==1) dd=max(gor,L*.12-pl.x); else if(st==2) dd=min(max(dol,pl.x-L*.72),max(abs(pl.x-L*.09),pl.y-H*.80)); else if(st==3) dd=min(max(abs(pl.x-L*.08),abs(pl.y-H*.5)-H*.36),max(min(dol,gor),pl.x-L*.40)); else if(st==4){ dd=max(dol,abs(fract(pl.x/L*7.)-.5)*L/7.-L*.055); } else if(st==6) dd=min(abs(pl.y-H*(.88-.72*u.x))*.92,max(abs(pl.y-H*(.60-.40*u.x))*.92,L*.42-pl.x)); else if(st==7) dd=dol; else dd=abs(fract((pl.x-pl.y*.35)/(L*.27))-.5)*L*.27+max(0.,abs(pl.y-H*.52)-H*.30)*4.;
      if(uProfil>0.){
        // Dolna prowadnica MK5 i łuk C wokół soczewki STI.
        float dno=H*(.15+.28*max(0.,.26-u.x)+.62*max(0.,u.x-.73));
        dd=abs(pl.y-dno);
        if(uProfil>1.5)dd=min(max(dd,.28*L-pl.x),min(max(gor,.29*L-pl.x),abs(pl.x-L*.88)));
        else dd=min(dd,max(abs(pl.x-.88*L),H*.23-pl.y));
        w=clamp(H*.093,.006,.014);
      }
      if(st==8) w=L*.045; float pk=smoothstep(.0,.03,u.x)*smoothstep(1.,.97,u.x),pas=smoothstep(w*.5+aa,w*.5-aa,dd)*pk; b*=1.-.55*smoothstep(w*1.6,w*.5,dd)*pk*(1.-pas); b=mix(b,vec3(.50,.51,.52),pas); lum*=1.-pas; if(ty<2) lum+=pil; float kj=step(.1,ki), jas=(1.-.6*pz)*on*mix(ty==1?1.4:2.4,zn>1.5?0.:zn>.5?.55:1.3,mij); /* po włączeniu mijania: pozycyjne przygaszone, zgaszone albo prawie bez zmian */ if(zn>.5) lum+=pas*mix(vec3(1.,.97,.92)*jas,vec3(1.,.27,.004)*2.,kj); else lum+=pas*vec3(1.,.97,.92)*jas*(1.-.75*kj); }
    if(ty==0||ty==1&&(st==5||st>8)) lum+=pil; if(!(ty==2&&zn>.5)){ /* osobny kierunkowskaz: komora przy zewnętrznym końcu, pomarańczowa żarówka */ vec2 q=(pd-vec2(L*.90,H*.52))/vec2(L*.085,H*.36); float ko=smoothstep(1.06,.94,max(abs(q.x),abs(q.y))); vec3 kk=(ty==0?vec3(.34,.16,.045):vec3(.10,.075,.055))*(.5+.9*pow(.5+.5*sin(q.x*3.+q.y*2.+g.x*4.),2.)); b=mix(b,kk,ko*.85); lum+=vec3(1.,.27,.004)*step(.1,ki)*ko*(.75+1.1*exp(-dot(q,q)*2.)); }
    if(uProfil>0.){
      if(ty==0&&ki<.1)lum*=mij;
      // Zostaw czytelny pierścień i soczewkę, także przy pełnych mijania.
      lum=lum/(1.+.215*max(lum.r,max(lum.g,lum.b)));
    }
    diffuseColor.rgb=b*(smoothstep(0.,.005,br)*.9+.1); em=lum*(vPE.x>0.||ki>.05?1.:0.); pG=.95; }
  else { float w=clamp(H*.11,.007,.015); vec2 pf=p+g*.016,pd=p+g*.062,pl=p+g*.008,pm=p+g*.040;
    /* komory: ścianki stoją od dna aż pod szkło, więc przy patrzeniu z boku zasłaniają sąsiednie wnętrze */
    float nk=max(2.,floor(L/.105+.5)),lk=L/nk,hy=H*.46; vec2 kf=vec2(floor(pf.x/lk),step(hy,pf.y)),kd=vec2(floor(pd.x/lk),step(hy,pd.y)); vec2 za=max(max(-pd,pd-K),0.); float zaw=max(za.x,za.y); bool sciana=any(notEqual(kf,kd))||zaw>0.; float ile=sciana?1.:0.;
    vec2 lo=vec2(kf.x*lk,kf.y>.5?hy:0.),hi=vec2(lo.x+lk,kf.y>.5?H:hy),ck=(lo+hi)*.5,hk=(hi-lo)*.5,q=(pd-ck)/hk; float ix=kf.x; bool dol=kf.y<.5; bool cof=dol&&ix<.5,kie=dol&&ix>.5&&ix<nk-.5&&ix>nk-2.5;
    if(uLa.w>2.5){ /* pas bezbarwny przez środek: cofania od wewnątrz, kierunkowskaz na zewnątrz */ vec2 qq=pd/K; if(uLa.w<3.5){ bool pas_=abs(qq.y-.47)<.115; cof=pas_&&ix<nk*.45; kie=pas_&&!cof; } else if(uLa.w<4.5){ /* hatchback: biały dół na klapie, pomarańczowe okienko na błotniku */ cof=qq.y<.56&&qq.x<.58; kie=qq.y<.60&&qq.x>.64&&qq.x<.82; } else { /* coupé: przydymione pola nad i pod czerwoną linią diod */ bool pol_=abs(qq.y-.5)>.12&&abs(qq.y-.5)<.40; cof=pol_&&qq.x>.20&&qq.x<.44; kie=pol_&&qq.x>.52&&qq.x<.90; } }
    /* dno komory: miska odbłyśnika wklęsła ku środkowi, z drobnym rastrem i diodami */
    vec2 qm=(pm-ck)/hk; float mis=clamp(1.-dot(q,q)*.55,0.,1.),blk=pow(.5+.5*sin(atan(qm.y,qm.x)*2.+1.4+g.x*3.+g.y*2.),4.)*smoothstep(.15,.9,length(qm)); vec2 rs=fract(pd*95.)-.5; float ras=mix(.65+.6*(1.-smoothstep(.05,.5,length(rs))),.82,smoothstep(.002,.009,aa)); vec2 dq=vec2(fract(pd.x/lk*4.)-.5,(pd.y-ck.y)/lk*4.); float dio=mix(1.-smoothstep(.10,.20,length(dq)),.073,smoothstep(.004,.016,aa));
    vec3 bw=cof?vec3(.44,.45,.47):kie?(uLa.w>2.5?vec3(.42,.40,.38):vec3(.40,.155,.050)):vec3(.30,.016,.014); vec3 k=bw*(.10+.42*mis*ras+.75*blk)+bw*dio*.5; float gla=sciana?clamp(zaw>0.?zaw/.05:.5,0.,1.):0.; vec3 sk0=bw*mix(.05,.30,smoothstep(-1.,1.,g.x*(pd.x<ck.x?1.:-1.)))+vec3(.006,.0006,.0006); k=mix(k,sk0,ile);
    /* grzbiety ścianek pod szkłem i ich cień */
    float gx=min(abs(fract(pf.x/lk+.5)-.5)*lk,abs(pf.y-hy)); k*=1.-.6*smoothstep(.012,.002,gx)*(1.-ile); k=mix(k,vec3(.040,.004,.004),smoothstep(.0022+aa,.0022-aa,gx));
    /* rura świetlna: walec tuż za szkłem, z połyskiem u góry */
    float bd=min(min(pl.y,H-pl.y),min(pl.x,L-pl.x)),od=min(H*.17,.024),dr=stl>.5?min(abs(bd-od)+step(pl.y,H*.42)*9.,abs(pl.y-hy)):abs(bd-od),rw=dr/(w*.5),rur=smoothstep(1.+aa/w*2.,1.-aa/w*2.,rw),wal=sqrt(max(0.,1.-rw*rw)); vec2 pc=pl+g*.020; float bc=min(min(pc.y,H-pc.y),min(pc.x,L-pc.x)); k*=1.-.65*smoothstep(w,w*.3,stl>.5?min(abs(bc-od)+step(pc.y,H*.42)*9.,abs(pc.y-hy)):abs(bc-od)); k=mix(k,vec3(.30,.020,.017)*(.30+.9*wal)+vec3(.30,.20,.20)*pow(wal,14.),rur);
    /* czerwone szkło przyciemnia głąb pod małym kątem, brzeg klosza jest czarny */
    k*=mix(1.,.55,clamp(length(g)*.7,0.,1.)); if(uLa.w>2.5) k=cof||kie?(uLa.w>4.5?vec3(.20,.085,.085)*(.55+.9*smoothstep(.2,.5,abs(fract(pd.x*70.)-.5)))+vec3(.10)*blk:k*1.7+vec3(.07)):vec3(.34,.008,.010)*(.45+.75*mis*ras+.5*blk)*(1.-.45*smoothstep(.012,.002,gx)); diffuseColor.rgb=k*smoothstep(.0015,.007,br)+vec3(.004); float b2=smoothstep(.001,.006,br),dn=(1.-ile)*(.35+.65*mis*ras+1.4*dio);
    if(uProfil>0.){
      vec2 uv=pl/K;
      // Prowadnica o łagodnym łuku i matryca oddzielnych, filtrowanych diod.
      float pion=abs(pl.x-L*(.865-.085*pow(abs(uv.y-.5)*2.,2.)));
      float pas=min(abs(pl.y-.82*H),abs(pl.y-H*(.16+.1*smoothstep(.22,.62,uv.x))));
      float wzor=uProfil<1.5?min(pion,pas):min(max(pas,L*.2-pl.x),pion);
      rur=1.-smoothstep(w*.47,w*.68+aa,wzor);
      wal=.6+.4*rur;
      vec2 punkty=uv*vec2(uProfil<1.5?25.:17.,6.);
      float filtr=1.-smoothstep(.15,.55,length(fwidth(punkty)));
      float led=1.-smoothstep(.14,.36,length(fract(punkty)-.5));
      dn*=mix(.67,.34+.69*led,filtr);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.46,.018,.008),.7*rur);
    }
    em=b2*(vec3(1.,.040,.016)*(poz*(.10*dn*float(!cof)+2.6*rur*(.35+.65*wal))+vLt.y*float(!cof&&!kie)*(3.2*dn+.35*ile)+vLt.y*.9*rur)+vec3(1.,.27,.004)*vLt.z*float(kie)*(2.2*dn+.3*ile)+vec3(1.,.97,.90)*vLt.w*float(cof)*(3.6*dn+.5*ile)); pG=uLa.w>2.5?.45:1.25; } }
#endif
`;
/* krawędzie drzwi i klamki tam, gdzie siatka ich nie ma: uLi = przód drzwi, słupek, tył, dół szyb */
export const LINIE = `
#if CZ==0
 if(uLi.w>.1&&vPn<.5&&abs(vOn.z)>.5&&vDm.y>.24&&vDm.y<uLi.w+.03){ float y=vDm.y,x=vDm.x,k=uLi.w-y,aa=fwidth(x)+fwidth(y)+.0008,g=.0028; float d=abs(x-uLi.x-.05*smoothstep(0.,.30,k)+.10*smoothstep(.34,.62,k)); d=min(d,abs(x-uLi.y)); if(uLi.z<uLi.y-.2) d=min(d,abs(x-uLi.z-.30*smoothstep(.06,.52,k)*smoothstep(.06,.52,k)));
  float dol=abs(y-.30); if(x<uLi.x&&x>uLi.z+.28) d=min(d,dol); float l=smoothstep(g+aa,g-aa*.4,d)*step(.297,y)*clamp(.012/aa,0.,1.); diffuseColor.rgb*=1.-.88*l; pG*=1.-l;
  for(int i=0;i<2;i++){ float hx=(i==0?uLi.y:uLi.z)+.13; if(i==1&&uLi.z>uLi.y-.2) break; vec2 h=vec2(x-hx,y-uLi.w+.095-(x-hx)*.03); float e=length(vec2(max(abs(h.x)-.075,0.),h.y)); float c=smoothstep(.015+aa,.015-aa,e); diffuseColor.rgb*=1.-.55*smoothstep(.026,.012,length(vec2(max(abs(h.x)-.055,0.)*1.0,h.y+.012)))*(1.-c); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*(1.+.35*smoothstep(-.012,.012,h.y))+.012,c); } }
#endif
`;
/* lampki tablicy: dwa punkty nad tablicą, światło spływa po niej i po klapie; uTa = x, y, z tylnej tablicy */
export const TABLICA = `
#if CZ==0
 if(vFl.x>.05&&uTa.x<-.1&&vDm.x<uTa.x+.32&&abs(vDm.z-uTa.z)<.6){ vec2 q=vec2(abs(vDm.z-uTa.z)-.115,vDm.y-uTa.y-.070); float d=length(q*vec2(.75,1.)),k=(q.y<.012?1.:smoothstep(.05,.012,q.y))*exp(-max(-q.y,0.)*7.)*(1.4/(1.+d*d*260.)+.12*exp(-d*d*40.)); em+=diffuseColor.rgb*vec3(1.,.93,.80)*k*min(vFl.x*1.25,1.)*(vK==4.?1.7:1.1)*uTn; }
#endif
`;
/* rodzaj reflektorów auta: h halogen, x ksenon z soczewką, l pełny LED; potem kształt świateł dziennych (0–8, 5 to pierścienie, 9 brak), liczba kloszy
   i zachowanie listwy: 0 osobny kierunkowskaz, przy mijaniu bez zmian; 1 listwa jest kierunkowskazem i przygasa przy mijaniu; 2 jak 1, ale przy mijaniu gaśnie */
const LAMPY = { grandtour: 'x932', laguna3: 'x942', lagunac: 'x952', gc8: 'h902', wrxsti: 'l302', evox: 'x902', m3e46: 'x901', supra80: 'h903', mondeo5: 'l703', miejski: 'h902', kompakt: 'h902', hatch3: 'h901', kombi: 'h902', sedan: 'h902', klasyk: 'h902', maluch: 'h901', van: 'h902', pikap: 'h902', mini: 'h901', hatch5: 'h902', kombi3: 'h902', dostawczy: 'h902', radiowoz: 'h902', suv: 'h902', logan: 'h901', up: 'h901', p207b: 'h902', megane2: 'h902', kangoo: 'h901', azura: 'h902', toyama: 'h902', hilux: 'h902', t6: 'h902', daily: 'h902', citaro: 'h902', gklasa: 'h901', p208: 'h902',
  e90: 'x502', mazda6: 'x902', prius: 'x901', rcz: 'x001', gl350: 'x902', limuzyna: 'x901', coupe: 'x201', kombi2: 'x902', sedan2: 'x901', mondeo: 'x902', gensuv: 'x502', w212: 'x202',
  tucson: 'l002', q7: 'l212', countryman: 'l511', chr: 'l111', civic22: 'l113', niro: 'l403', cx5: 'l302', ioniq5: 'l804', passat: 'l702', glc: 'l112', model3: 'l122', m3g80: 'l512', a6av: 'l413', kadjar: 'l302', ttcab: 'l212', kamiq: 'l702', kona: 'l702', evoque: 'l002', velar: 'l212', mazda3: 'l301', focusc: 'l112', p308sw: 'l402', cybert: 'l711', urus: 'l612', x6: 'l612', a3l: 'l413', m5f90: 'l512', modelsp: 'l123', mustangl: 'l822', mmcsuv: 'l703', amggt: 'l112', liftback: 'l612', elektryk: 'l121' }; for (const k in GOT) LAMPY[k] = GOT[k][8];
export const lampaTyp = k => { const [a, b, c, d] = LAMPY[k] || 'h902'; return ['hxl'.indexOf(a), +b, +d, +c]; };

// Obrzeże klosza i odbicie w uszczelce. Filtrujemy cienkie elementy,
// zanim ich szerokość spadnie poniżej jednego piksela.
export const DETAL = `
#if CZ==1
 if(vPn>=5. && vPn<=6. && vTx<.5 && uKl.x>0. && vU.x>.005){
   vec2 wym=vPn==5.?uKl.xy:uKl.zw;
   vec2 marg=min(vU,1.-vU)*wym;
   float brzeg=min(marg.x,marg.y);
   float piksel=max(.0006,length(vCL)*.0011);
   float faza=1.-smoothstep(.001,.002+piksel,abs(brzeg-.006));
   float blisko=1.-smoothstep(.003,.014,piksel);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.18,.19,.20),.52*faza*blisko);
   pG+=.32*faza*blisko;
 }
#else
 if(vIC.r>=0. && vDm.x>uLd.x-.34 && uLd.x>1. && vOn.x>.55 && vDm.y<.85){
   float k=1.-smoothstep(5.,17.,length(vCL));
   // Ciemne tworzywo wlotu powietrza, poza tablicą i lakierem.
   if(vPn==3. && vTx<.5 && abs(vDm.z)<.62 && vDm.y>.19){
     float zebra=smoothstep(.22,.45,abs(fract(vDm.y*31.)-.5));
     diffuseColor.rgb*=mix(1.,.55+zebra*1.1,k);
     pG+=.14*zebra*k;
   }
 }
#endif
`;
