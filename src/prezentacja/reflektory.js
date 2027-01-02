// Jedna pozycja w tablicy świateł Three. Dwie soczewki dzielą obliczenie
// materiału, lecz mają oddzielne początki, osie i rozkład natężenia.
export function reflektory(l,typ,yaw,lewa,prawa,drogowe,mgla,mijania){
  const q=l.userData.para ||= {};
  q.lewa=lewa;q.prawa=prawa;q.drogowe=drogowe;
  const rozstaw=typ==='wrxsti'?.67:typ==='mondeo5'?.705:.62;
  q.x=Math.sin(yaw)*rozstaw;q.z=Math.cos(yaw)*rozstaw;
  q.mgla=mgla?(mijania>.05?1:-1):0;
}
export const SOCZEWKI=`
#if NUM_SPOT_LIGHTS > 0
float soczewka(float bok,float gora,float x,float strona,float dlugie,float mgla){
  float inv=1./max(1.2,x);
  float u=bok*inv-.044*strona, v=gora*inv;
  // Ruch prawostronny. Nisko po lewej, więcej zasięgu na poboczu.
  float linia=-.019+.047*smoothstep(-.02,.27,u);
  float odciecie=1.-smoothstep(linia-.024,linia+.017,v);
  float dol= smoothstep(-.66,-.16,v);
  float szer=1.-smoothstep(.19,.62,abs(u));
  float srodek=1.-smoothstep(.023,.22,abs(u-.037));
  float krotkie=(.48*szer+1.24*srodek)*odciecie*dol;
  float dal=1.-smoothstep(.012,.205,length(vec2(u+.034*strona,(v+.014)*1.6)));
  float nisko=(1.-smoothstep(.3,1.03,abs(u)))*(1.-smoothstep(-.09,-.02,v))*smoothstep(-.78,-.26,v);
  return (mgla<0.?0.:mix(krotkie,krotkie*.49+dal*1.72,dlugie))+abs(mgla)*nisko*(mgla<0.?1.25:.32);
}
void projekcja(const in SpotLight l,vec3 p,out IncidentLight sw){
  sw.color=vec3(0.);sw.direction=l.direction;sw.visible=false;
  if(max(max(l.color.r,l.color.g),l.color.b)<.0001)return;
  vec3 roz=uSw[11].xyz;
  if(dot(roz,roz)<.001){getSpotLightInfo(l,p,sw);return;}
  vec3 delta=p-l.position;
  float x=-dot(delta,l.direction);
  if(x<=.12||x>=l.distance)return;
  float r=length(roz);
  vec3 bok=roz/r;
  float z=dot(delta,bok), y=dot(delta,cross(bok,-l.direction));
  if(abs(z)>x*1.12+2.||y>x*.24+1.||y< -x-.9)return;
  float L=uSw[7].y*soczewka(z+r,y,x,-1.,uSw[7].w,uSw[11].w);
  float R=uSw[7].z*soczewka(z-r,y,x, 1.,uSw[7].w,uSw[11].w);
  if(L+R<.0001)return;
  vec3 kier=roz*((R-L)/(L+R))-delta;
  float d=length(kier);
  sw.direction=kier/max(d,.01);
  float zasieg=getDistanceAttenuation(max(d,2.4),l.distance,l.decay);
  sw.color=l.color*(L+R)*.5*zasieg*smoothstep(.12,1.15,x);
  sw.visible=true;
}
#endif
`;
