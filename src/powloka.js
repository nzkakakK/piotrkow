// Warstwa optyczna floty, nakładana po odczycie odbić i przed oświetleniem rozproszonym.
export const POWLOKA = `
      // Fresnel szkła. Tylko zamknięta szyba tłumi światło kabiny.
      float kat=1.-clamp(nd,0.,1.);
      float kat2=kat*kat, fresnel=kat2*kat2*kat;
      if(vK==2. && pG>.9){
        fr=.04+.96*fresnel;
        szorstkosc=.15;
        totalEmissiveRadiance-=em*(.04+fresnel*.86);
        rc*=vec3(.94,.99,1.);
      } else if(vPn<.5 && pG>0.){
        // Bezbarwna powłoka nad pigmentem. Przy stycznym spojrzeniu widać
        // więcej otoczenia, mniej światła rozproszonego przez kolor bazowy.
        float powloka=clamp(pG*(1.-sn),0.,1.);
        diffuseColor.rgb*=1.-powloka*(.035+.45*fresnel);
        szorstkosc=mix(.32,.20-.045*uWet,powloka);
        if(uProfil>0.){
          float pyl=detalLak.b*(1.-smoothstep(.22,.62,vDm.y));
          szorstkosc=clamp(szorstkosc+(uProfil<1.5?.046:.022)+.11*pyl+.14*min(1.,vDm.w),.19,.58);
          rc*=mix(vec3(1.),vIC+.15,uProfil<1.5?.075:.042);
        }
        fr=mix(fr,.042+.958*fresnel,powloka);
        rc*=mix(vec3(1.),vec3(.91,.96,1.),lakS*(1.-kat)*.55);
      }
`;

// Laguna ma prawdziwe wnętrze i osobne przezroczyste szyby.
// Kąt zmienia jednocześnie odbicie i ilość widocznego wnętrza.
export const SZYBA = `
      float brzeg=1.-clamp(abs(dot(-I,wn)),0.,1.);
      float fr2=brzeg*brzeg;
      float fresnel=.043+.957*fr2*fr2*brzeg;
      float czysta=1.-smoothstep(.2,.8,vDm.w);
      diffuseColor.a=mix(diffuseColor.a,.92,fresnel*czysta);
      fr=fresnel*(.57+.43*czysta);
      rc*=vec3(.90,.98,1.);
      szorstkosc=mix(.36,.15,czysta);
`;

export const LAKIER = `
      float brzeg=1.-clamp(nd,0.,1.);
      float fr2=brzeg*brzeg;
      fr=.042+.958*fr2*fr2*brzeg;
      float warstwa=(1.-sn)*(1.-.52*min(vDm.w,1.));
      diffuseColor.rgb*=1.-fr*warstwa*.55;
      fr*=1.-sn;
      szorstkosc=mix(.38,.19-.045*uWet,warstwa);
`;

// Rozkład GGX dla odblasku bezbarwnej warstwy. Szerszy płat pod spodem
// oddaje rozproszenie w pigmencie. Ślad piksela ogranicza iskrzenie.
export const BLASK = `
      float a2=szorstkosc*szorstkosc;
      a2*=a2;
      // Minimalna szerokość tarczy także na szybach i na mokrym lakierze.
      float szer=max(.0028,a2)+min(.08,.18*dot(rozmycie,rozmycie));
      float odchylenie=(1.-kierunek)*.5;
      float pik=szer/(szer+(1.-szer)*odchylenie);
      float baza=.031/(.031+.969*odchylenie);
      float blask=(max(.0028,a2)/szer)*pik*pik*.29+baza*baza*.095;
      blaskSlonca=uSunC*silaMaterialu*blask*smoothstep(0.,.20,dot(wn,uSun));
`;
