// Warstwa optyczna floty, nakładana po odczycie odbić i przed oświetleniem rozproszonym.
export const POWLOKA = `
      // Fresnel szkła. Tylko zamknięta szyba tłumi światło kabiny.
      float kat=1.-clamp(nd,0.,1.);
      float kat2=kat*kat, fresnel=kat2*kat2*kat;
      if(vK==2. && pG>.9){
        fr=.04+.96*fresnel;
        totalEmissiveRadiance-=em*(.04+fresnel*.86);
        rc*=vec3(.94,.99,1.);
      } else if(vPn<.5 && pG>0.){
        // Bezbarwna powłoka nad pigmentem. Przy stycznym spojrzeniu widać
        // więcej otoczenia, mniej światła rozproszonego przez kolor bazowy.
        float powloka=clamp(pG*(1.-sn),0.,1.);
        diffuseColor.rgb*=1.-powloka*(.035+.45*fresnel);
        fr=mix(fr,.042+.958*fresnel,powloka);
        rc*=mix(vec3(1.),vec3(.91,.96,1.),lakS*(1.-kat)*.55);
      }
`;
