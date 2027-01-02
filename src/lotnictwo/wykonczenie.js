// Odbicie rozległego nieba i satynowy refleks słońca. Bez próbkowania
// miejskiej panoramy (w locie przemieszczała się po poszyciu).
export const odbicie = szklo => `{
  vec3 kier=normalize(vW-uCam), n=normalize((vec4(normal,0.)*viewMatrix).xyz);
  vec3 odb=reflect(kier,n);
  float rant=pow(1.-clamp(abs(dot(kier,n)),0.,1.),4.);
  vec3 niebo=mix(uHaze*.24,mix(uHor,uTop,smoothstep(.02,.85,odb.y)),smoothstep(-.19,.13,odb.y));
  float sl=clamp(dot(odb,uSun),0.,1.);
  float polysk=pow(sl,68.)*.12+pow(sl,240.)*.28;
  ${szklo ? `
    diffuseColor.a*=1.+2.65*rant;
    diffuseColor.rgb*=.37;
    totalEmissiveRadiance+=niebo*(.54+.34*rant)+min(uSunC*polysk,vec3(.75));
  ` : `
    totalEmissiveRadiance+=niebo*(.035+.24*rant)+min(uSunC*polysk,vec3(.52))*(.55+.45*rant);
  `}
}`;

export const oznaczenia = `
  // Grafitowe i cynobrowe pasy na końcówkach. Wzór w układzie płata
  // pozostaje na miejscu również przy skręcie lotki.
  if(abs(vL.z)>2. && vCol.a<.14){
    float z=abs(vL.z), pas=z+.54*(vL.x-.05*z);
    float aa=max(.002,fwidth(pas));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.036,.068),smoothstep(7.10-aa,7.10+aa,pas));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.94,.066,.012),smoothstep(7.32-aa,7.32+aa,pas));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.96,.96,.93),kr(pas-7.265,.032));
    if(vCol.a>.125){
      float koniec=abs(z-4.81);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93),kr(koniec,.045));
    }
  }
  if(vL.x< -5. && vL.y>.94 && abs(vL.z)<.15){
    float p=vL.y+.18*(vL.x+5.6);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.01,.033,.066),smoothstep(1.09,1.10,p));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.9,.052,.012),smoothstep(1.155,1.165,p));
  }
`;

// Przyrządy w rzeczywistej skali płaszczyzny tablicy, we wspólnej siatce z daszkiem.
export function oprawki(T, mat4) {
  const czesci=[];
  for(const [u,v,r] of [[190,190,168],[546,190,168],[850,205,150],[170,520,125],[440,530,125],[700,540,118]]){
    const y=.012+(.5-v/700)*.243, z=(u/1024-.5)*.355, R=r*.355/1024;
    for(const [dr,gr,x,kol] of [[0,.0027,-.006,'#13191f'],[-.002,.00085,-.0085,'#889191']]){
      czesci.push([new T.TorusGeometry(R+dr,gr,6,56),mat4(x,y,z,0,-Math.PI/2),kol]);
    }
    for(const a of [-1,1]) for(const b of [-1,1]){
      const yy=y+a*.78*R, zz=z+b*.78*R;
      czesci.push([new T.CylinderGeometry(.002,.0024,.0016,10),mat4(-.005,yy,zz,0,0,Math.PI/2),'#929a9e'],
        [new T.BoxGeometry(.0004,.00065,.0034),mat4(-.0059,yy,zz,a*b*.5),'#161c20']);
    }
  }
  return czesci;
}

// Miękka rękawica ze wzmocnieniem kciuka. Współrzędne względem chwytu.
export function rekawica(kula,mat4,s){
  const g=[];
  function czesc(x,y,z,a,b,c,k,kat=0){
    g.push([kula(1,14,10),mat4(x,y,z*s,0,kat*s,0,a,b,c),k,.5]);
  }
  czesc(-.009,0,.009,.031,.044,.026,'#313b43');
  czesc(-.018,-.015,.021,.027,.029,.022,'#20272d');
  for(let i=0;i<4;i++){
    const y=.028-.018*i;
    czesc(.019,y,.014,.026,.0098,.013,'#41494f',.34);
    czesc(.037,y,-.002,.012,.0095,.021,'#242c32',.32);
  }
  czesc(-.008,.022,-.021,.029,.013,.012,'#252e35',.42);
  czesc(.008,.025,-.03,.016,.011,.01,'#485259');
  return g;
}
