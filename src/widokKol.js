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
