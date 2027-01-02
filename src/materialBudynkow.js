// Wspólny materiał bliskich i dalekich elewacji.
import { U, PROMIEN_POKOJU } from './core.js';

export function materialBudynkow(FT, pal, rf, PRO) {
  return {
    key: 'bld', wet: .45, gloss: 'gG*1.15*(1.-.7*gR)', uniforms: { tMap: { value: FT }, uPal: { value: pal }, uRf: { value: rf } }, vhead: 'attribute vec2 aUv; attribute vec4 aInf; varying vec2 vB; flat varying vec4 vI;', vert: 'vB=aUv/200.; vI=aInf; if(position.y<.06&&normal.y<.5) transformed.y-=.7;',
    fhead: PROMIEN_POKOJU + 'uniform mediump sampler2DArray tMap; uniform vec3 uPal[36], uRf[11]; varying vec2 vB; flat varying vec4 vI; float gG=0., gH=0., gR=0.; vec3 gI=vec3(0.); vec2 gN=vec2(0.); float stp(float e,float x,float w){ return clamp((x-e)/w+.5,0.,1.); } float pasmo(float x,float e){ return floor(x)*(1.-e)+max(fract(x)-e,0.); } float rys(float n,float x,float e,float w){ float f=fract(x*n), q=clamp(w*n,.001,1.); return (pasmo(f+.5*q,e)-pasmo(f-.5*q,e))/q; } float wyp(float a){ return mix(-1.,.55,smoothstep(.1,.4,a))*(1.-smoothstep(.7,.95,a)); }',
    map: `int st=int(vI.x+.5); vec2 cc=floor(vB); float sd=vI.z*.37, h=hcal(cc.x,cc.y+1.,vI.z+.5), sk=mod(floor(cc.x*.5)*7.+floor(vI.z+.5)*3.,11.), ch=hcal(cc.x,0.,vI.z+.5); int la=20; vec2 dx=dFdx(vB), dy=dFdy(vB); vec2 atlasX=vec2(dx.x,-dx.y), atlasY=vec2(dy.x,-dy.y); bool win=vI.w>.5; float wx=max(length(vec2(dx.x,dy.x)),1e-4), wy=max(length(vec2(dx.y,dy.y)),1e-4), czy=h21(vec2(floor(vI.z+.5),5.7)); float vr=mod(floor(vI.z+.5)*5.+3.,16.);
      if(win){ bool g0=cc.y<.5; if(st==0) la=mod(cc.x+floor(vr),5.)<.5&&vr<11.?24:g0?3:ch<.24?2:vr>12.&&ch>.7?26:h<.55?0:1; else if(st==1) la=g0&&ch<.17?6:ch<.36?7:ch>.88?20:!g0&&ch>.74?25:g0&&ch>.7&&vr>8.?26:vr<2.5?27:(vI.z<128.?4:5); else if(st==2) la=ch<.42?9:8; else if(st==3) la=g0&&h<.4?11:10; else if(st==4) la=12; else if(st==5) la=13; else if(st==6) la=h<.25?7:20; else if(st==7) la=14; else if(st==8) la=g0&&ch<.3?16:15; else if(st==14) la=g0?(sk<5.5?11:ch<.24?6:23):(ch<.12?23:22); }
      else la=st==9?17:st==10?18:st==11?19:st==13?16:st==3?10:st==8?15:20;
      vec4 c1=textureGrad(tMap,vec3(fract(vB.x),1.-fract(vB.y),float(la)),atlasX,atlasY); gG=(1.-smoothstep(.05,.45,c1.a))*(win||st==13?1.:0.); gH=h;
      if(gG>.05){ /* cień glifu: szyba cofnięta w murze */ float go=textureGrad(tMap,vec3(fract(vB.x+.022),1.-fract(vB.y+.030),float(la)),atlasX,atlasY).a; gR=smoothstep(.05,.45,go)*(1.-smoothstep(.02,.06,length(dx)+length(dy))); }
      vec3 wc=uPal[int(vI.y+.5)]; if(st==9||st==11) wc=uRf[int(vI.y+.5)]; if(st==10) wc=vI.y<.5?vec3(.36,.355,.34):min(uRf[int(vI.y+.5)]*1.45,vec3(.62,.62,.60)); if(vWN.y>.5) wc=min(wc,vec3(.62,.62,.60)); bool wal=vWN.y<.5;
      if(st==0&&wal){ float band=step(.62,h21(vec2(floor(cc.x/3.),sd+2.))); vec3 ac=mod(vI.y,3.)<.5?vec3(.68,.3,.14):mod(vI.y,3.)<1.5?vec3(.28,.46,.34):vec3(.26,.42,.54); wc=mix(wc,ac,band*.8); }
      if(st==8&&wal){ wc=mix(vec3(.56,.17,.12),vec3(.78,.72,.62),step(.5,h21(vec2(floor(cc.x/2.),3.)))); if(la==15&&vW.y>12.2) wc=vec3(.22,.2,.27); }
      if(st==14&&wal&&cc.y<.5&&win) wc=mix(wc,vec3(.42,.36,.38),step(.55,fract(vI.z*.071))*.6);
      if(st==2&&wal) wc=mix(wc,vec3(.33,.29,.34),step(.72,h21(vec2(floor(cc.x/2.),sd))));
      vec2 fu=fract(vB); if(wal&&win){ /* zróżnicowanie: pasy, cokoły, okładziny, boniowanie, barwa stolarki */
        if(st==0){ if(vr>9.5&&fu.y<.22&&!(cc.y<.5)) wc=mix(wc,uPal[int(mod(vI.y+7.,20.))]*.82,.75); if(vr<4.5&&mod(cc.x,7.)<1.) wc*=.8; if(cc.y<.5&&vr>5.) wc*=vec3(.8,.76,.74); }
        else if(st==1){ float ck=.16+.05*mod(vr,3.); if(cc.y<.5&&fu.y<ck) wc=vr<5.?vec3(.5,.45,.42):vr<10.?vec3(.56,.33,.24)*(.88+.2*step(.5,fract(vB.x*6.+step(.5,fract(fu.y*12.))*.5))):vec3(.6,.57,.52); else if(vr>12.5&&cc.y>.5) wc=vec3(.6,.42,.27)*(.84+.2*rys(9.,vB.y,.18,wy)); else if(vr>9.5&&vr<11.5&&ch<.4) wc=vec3(.36,.36,.38); else if(vr>5.5&&vr<8.5){ vec2 q=abs(fu-vec2(.5,.53)); wc=mix(wc,vec3(1.),.6*(1.-stp(.33,q.x,wx))*(1.-stp(.3,q.y,wy))); } }
        else if(st==14){ if(cc.y<.5) wc*=.80+.20*rys(5.,vB.y,.10,wy); else if(vr>10.) wc=mix(wc,vec3(.98,.94,.86),.62*max(1.-stp(.07,fu.x,wx),stp(.93,fu.x,wx))); if(vr<2.5) wc=mix(wc,vec3(.62,.3,.2)*(.86+.2*rys(11.,vB.y,.2,wy)),.85); if(cc.y<.5) wc=mix(vec3(.45,.42,.4),wc,stp(.12,fu.y,wy)); }
        else if(st==4){ if(vr<5.) wc=mix(wc,fu.y<.27?vec3(.42,.5,.56):wc,.6); else if(vr>11.) wc*=.84+.16*stp(.08,fu.x,wx); }
        float tz=clamp((c1.a-.502)/.498,0.,1.), ra=step(.8,c1.r)*step(.8,c1.g)*smoothstep(.44,.49,c1.a)*(1.-step(.995,tz)); if(st==1||st==14) c1.rgb=mix(c1.rgb,mix(vr>13.?vec3(.27,.26,.28):vec3(.45,.27,.17),vec3(1.),tz),ra*step(vr>8.?12.:8.,vr+step(vr,3.)*9.)*(fu.y>.22?1.:0.)); }
      wc=max(mix(vec3(dot(wc,vec3(.3,.6,.1))),wc,mix(1.02,1.12,step(8.5,float(st)))),0.); float ty=clamp((c1.a-.502)/.498,0.,1.); vec3 cx=mix(max(c1.rgb-ty,0.)+ty*wc,c1.rgb*wc,smoothstep(.94,1.,ty)); float dirt=fbm(vec2(vW.x+vW.z,vW.y)*vec2(.35,.22)+sd);
      if(wal) cx*=(.92+.14*smoothstep(.48,.52,dirt))*mix(vec3(.74,.73,.71),vec3(1.),smoothstep(.2,1.6,vW.y)); else { if(st==10){ int ri=int(vI.y+.5); if(ri==5) cx=mix(cx,vec3(.36,.365,.36),.82); else if(ri==7) cx=mix(cx,vec3(.12,.36,.74),.75); else if(ri==3) cx=mix(cx,vec3(.78,.42,.2),.65); } cx*=.9+.2*dirt; if(st==10){ cx=mix(cx,wc*(.42+.16*dot(c1.rgb,vec3(.33))),.8); cx=min(cx*2.1,vec3(.66)); } /* papa i blacha płaskich dachów tak jasna jak na zdjęciach */ } ${U.uFh.value ? `vec3 tw_=vec3(vWN.z,0.,-vWN.x); float tx_=dot(vW,tw_); vec2 a_=vec2(dFdx(tx_),dFdy(tx_)), b_=vec2(dFdx(vW.y),dFdy(vW.y)); if(gG>.05){ /* za szybą pokój liczony z kierunku patrzenia: ściany, sufit, podłoga i meble przesuwają się z perspektywą; do tego firany i żaluzje */
        float bl=smoothstep(.0,.05,c1.b-c1.r); vec3 tw=tw_, I=normalize(vW-uCam); vec2 a=a_, b=b_; float mx=dot(a,vec2(dx.x,dy.x))/max(dot(a,a),1e-9), my=dot(b,vec2(dx.y,dy.y))/max(dot(b,b),1e-9); mx=clamp(mx,-1.2,1.2); my=clamp(my,-1.,1.);
        vec3 d=vec3(dot(I,tw)*mx,I.y*my,max(-dot(I,vWN),.02)*.24), p0=vec3(fu,0.), e3=odleglosciScian(p0,d); float t=min(min(e3.x,e3.y),e3.z); vec3 r=p0+d*t; float hb=h21(cc*1.7+sd+3.), hc=h21(cc*2.3+sd+8.);
        bool sk1=st==3||st==8||st==14&&la==11, biu=st==2||st==4; vec3 sc=hb<.3?vec3(.62,.56,.45):hb<.5?vec3(.50,.55,.46):hb<.7?vec3(.62,.61,.58):hb<.85?vec3(.45,.51,.56):vec3(.60,.44,.36); vec3 rm=sc*.8;
        if(t==e3.y) rm=d.y>0.?vec3(.72):(biu||sk1?vec3(.30,.31,.33):vec3(.34,.21,.12)*(.8+.4*step(.5,fract(r.x*7.)))); else if(t==e3.z){ rm=sc; float mb=step(r.y,.30+.42*step(.5,h21(vec2(floor(r.x*3.+hb*5.),sd+cc.y)))); vec3 mk=hc<.5?vec3(.22,.13,.08):hc<.75?vec3(.55,.53,.50):vec3(.13,.13,.15); if(sk1){ /* półki: grupy podobnych towarów o różnej wysokości, przygaszone barwy, listwy cenowe */ float po=floor(r.y*6.5), fy=fract(r.y*6.5), gr=h21(vec2(floor(r.x*5.+po*1.7),po+sd)); vec2 pl=vec2(floor(r.x*(24.+30.*gr)),po); float hx=h21(pl+sd); vec3 to=mix(vec3(.42,.40,.36),vec3(h21(vec2(gr,1.)),h21(vec2(gr,4.)),h21(vec2(gr,9.)))*.75+.08,.55)*(.7+.5*hx); float szerTowaru=24.+30.*gr;
          float wy_=1.-stp(.52+.36*fract(gr*7.)+.06*hx,fy,wy*6.5);
          float widocznosc=1.-smoothstep(.25,.85,wx*szerTowaru);
          vec3 towar=mix(vec3(.13,.12,.11),to,wy_*rys(szerTowaru,r.x,.10,wx));
          mk=mix(vec3(.28,.25,.22),towar,widocznosc);
          mk=mix(vec3(.62,.60,.55),mk,rys(6.5,r.y,.07,wy));
          mb=1.-stp(.74,r.y,wy); } rm=mix(rm,mk,mb); vec2 ob=abs(r.xy-vec2(.3+.4*hb,.66)); if(!sk1&&ob.x<.10&&ob.y<.07) rm=mix(vec3(.7,.6,.4),vec3(hb,hc,.4)*.5,step(ob.x,.085)*step(ob.y,.055)); }
        rm*=mix(1.,.45,r.z)*(.75+.25*smoothstep(0.,.12,min(min(r.x,1.-r.x),min(r.y,1.-r.y))));
        // Uwzględnij wielkość piksela na elewacji. Drobne pasy z daleka
        // dają średnią jasność, a krawędź zasłony przesuwa się stopniowo.
        float of=1.-smoothstep(.01,.03,length(dx)+length(dy));
        float fo=.80+.20*sin(vB.x*150.+sin(vB.x*37.)*2.)*of;
        float zs=0.; vec3 zc=vec3(.74,.73,.70)*fo;
        if(!sk1){
          if(biu){
            if(hc<.55){
              zs=stp(1.-hb*.75,fu.y+.18,wy)*.85;
              float pas=rys(38.,vB.y,.6,wy);
              zc=vec3(.60,.61,.62)*(1.-.35*pas);
            }
          } else {
            if(hc<.34) zs=.62;
            else if(hc<.62) zs=.70*stp(.10+.13*hb,abs(fu.x-.5),wx);
            if(hb>.6) zs*=stp(.45,fu.y,wy);
            if(hb<.3 && of>0.){
              float kwiat=smoothstep(.0,.45,of)*(1.-stp(.36+.13*vn0(vec2(vB.x*22.,sd)),fu.y,wy));
              zs=mix(zs,.9,kwiat);
              zc=mix(zc,vec3(.07,.16,.05)*(.6+.8*vn0(vB*70.)),kwiat);
            }
          }
        }
        gI=mix(mix(rm,zc,zs),c1.rgb*.85,1.-bl); vec3 dz=mix(mix(rm*(sk1?vec3(.62,.58,.50)*(.55+.6*smoothstep(.2,.95,r.y)):vec3(.115,.12,.13)),zc*vec3(.42,.44,.46),zs),c1.rgb*vec3(.44,.45,.46),1.-bl); cx=mix(cx,dz,gG); }` : ''} if(wal&&win&&gG<.5&&(st<2||st==14)){ vec2 z=vec2(abs(fu.x-.5),.31-fu.y); float zk=smoothstep(.0,.02,z.y)*smoothstep(.31,.04,z.y)*smoothstep(.33,.26,z.x); cx*=1.-zk*(.03+.24*smoothstep(.35,1.,czy)*smoothstep(.45,.8,vn0(vec2(vB.x*44.,vB.y*1.3+sd)))*(.5+.5*smoothstep(.12,.27,z.x))); } ${PRO ? `if(wal&&win){ /* wypukłość opasek, parapetów i gzymsów, cofnięte szyby, miękki cień w narożach */ float bk=1.-smoothstep(.004,.022,wx+wy); if(bk>0.){ float e=.009, h0=wyp(c1.a), hx=wyp(textureGrad(tMap,vec3(fract(vB.x+e),1.-fract(vB.y),float(la)),atlasX,atlasY).a), hy=wyp(textureGrad(tMap,vec3(fract(vB.x),1.-fract(vB.y+e),float(la)),atlasX,atlasY).a), hd=wyp(textureGrad(tMap,vec3(fract(vB.x),1.-fract(vB.y+.035),float(la)),atlasX,atlasY).a); gN=vec2(hx-h0,hy-h0)*bk; if(st==14&&cc.y<.5) gN.y+=.55*bk*(smoothstep(.16,.10,fract(vB.y*5.))-smoothstep(.10,.03,fract(vB.y*5.))-smoothstep(.97,1.,fract(vB.y*5.))); cx*=1.-.34*bk*clamp(hd-h0,0.,1.)*(1.-gG); } }` : ''} diffuseColor.rgb=cx*(1.-.6*gR);`,
    normal: PRO ? 'if(gG<.6&&abs(vWN.y)<.5&&(gN.x!=0.||gN.y!=0.)){ vec3 tw=vec3(vWN.z,0.,-vWN.x); float zn=dFdx(vB.x)*dot(dFdx(vW),tw)+dFdy(vB.x)*dot(dFdy(vW),tw)<0.?-1.:1.; normal=normalize(normal-(viewMatrix*vec4(tw*gN.x*zn+vec3(0.,gN.y,0.),0.)).xyz*.55); }' : '',
    odb: 1, emis: 'if(gG>.05){ float on=smoothstep(0.,.025,h21(floor(vB)+vI.z+17.)-1.+uNight*.45); vec3 wc2=mix(vec3(1.,.62,.24),vec3(1.,.84,.5),step(.6,gH)); if(gH>.95) wc2=vec3(.4,.68,1.); if(int(vI.x+.5)==3||int(vI.x+.5)==8) on=uNight*.8; totalEmissiveRadiance+=gG*on*wc2*' + (U.uFh.value ? '(gI*2.1/(1.+.38*max(0.,max(gI.r,max(gI.g,gI.b))-.45)))' : '(.5+c1.r*.9)') + '*(1.-.45*gR); }',
    ao: '(vWN.y>.5?1.:1.-.35*exp(-max(vW.y,0.)*.7))',
  };
}
