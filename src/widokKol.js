// Położenie piasty względem poziomej podstawy auta. Gracz ma pomiary
// z czterech punktów zawieszenia, ruch uliczny tylko spadek drogi.
export function wysokoscPiasty(r, os, nach, h, flak) {
  return r + (h ?? (os * Math.sin(nach) - flak * .055));
}

// Współrzędne modelu koła są w metrach, przed skalowaniem do danego auta.
// Wysokość w nadkolu liczymy po obrocie. Ciemna strefa nie kręci się z felgą.
export const KOLO_VERT = `
 if(iCol.r<0.){
   float wys=(im3*position).y*iCol.g;
   float luk=smoothstep(.03,.34,wys);
   float styk=1.-smoothstep(-.33,-.20,wys);
   vZ=.52*luk+.40*styk;
   vTx=0.;
 }
`;

export const KOLO_KOLOR = `
 if(vIC.r<0.){
   float r=length(vDm.xy);
   float bok=smoothstep(.065,.098,abs(vDm.z));
   if(vPn==11. && r>.20){
     // Matowy bark i obrzeże gumy. Bez drobnego wzoru migoczącego w ruchu.
     float bark=smoothstep(.293,.318,r);
     diffuseColor.rgb*=mix(.72,1.10,bok)*(1.-.22*bark);
     pG=.045+.07*uWet;
   } else if(vPn==12.){
     float front=smoothstep(.008,.075,vDm.z);
     diffuseColor.rgb*=mix(.54,1.,front);
     pG=mix(.13,.48,front);
   }
 }
`;

// Koła mają wyłącznie gumę (11) i metal (12). Ten sam program i materiał
// dla wszystkich modeli, bez atlasów karoserii, tablic, kloszy i kabiny.
export const powlokaKola = {
  key:'fleetKolo', snow:.8, wet:.4, gloss:'pG', warstwa:'szorstkosc=.24;',
  vhead:`attribute float aP; attribute vec4 aC,iCol,iLt;
    flat varying float vPn; varying float vZ; flat varying vec3 vPC; varying vec3 vDm;`,
  vert:`vPn=aP; vDm=position;
    vPC=aP==12. && aC.w<0. && iLt.x>0.?vec3(.25818,.27050,.29614)*iLt.x:aC.rgb;
    mat3 im3=mat3(instanceMatrix);
    float vTx=0.; vZ=0.;
    ${KOLO_VERT}`,
  fhead:'flat varying float vPn; varying float vZ; flat varying vec3 vPC; varying vec3 vDm;',
  color:`diffuseColor.rgb=vPC;
    float pG=0.;
    const vec3 vIC=vec3(-1.);
    ${KOLO_KOLOR}
    float z=clamp(vZ,0.,1.);
    diffuseColor.rgb*=1.-.86*smoothstep(.10,.72,z);
    pG*=1.-smoothstep(.12,.55,z);`
};
