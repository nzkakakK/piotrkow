// Jedna strona atlasu na kafel. Dla tej trasy mieszczą się cztery kolumny
// i cztery wiersze po 400 m. Po opuszczeniu okolicy wraca zwykły streaming.
export function naTrasie(x,z) {
  return x>=1540 && x<=2190 && z>=690 && z<=1050;
}
export function kafleTrasy(i,j) {
  return i>=3 && i<=6 && j>=0 && j<=3 && (j!==0 || i===3 || i===4);
}

// Wartość zmierzchu na Ultra sięga 2. Udział obu żarówek jest średnią,
// dzięki czemu uszkodzenie jednej zabiera połowę światła.
export function mocLamp(noc, mijania, dlugie, mgla, lewa, prawa) {
  const udzial=Math.min(1,Math.max(0,(lewa+prawa)*.5));
  const zmierzch=Math.min(1,Math.max(0,noc*.5));
  return Math.max(mijania*(82+109*dlugie),mgla?36:0)*udzial*zmierzch;
}

export function rozgrzejGeometrie(ren, zas, mini, cam, o) {
  const g=o.geometry;
  if (!o.isMesh || g.attributes.position?.isInterleavedBufferAttribute) return;
  const f=o.frustumCulled, v=o.visible, rt=ren.getRenderTarget(), kids=o.children;
  const {start,count}=g.drawRange;
  // Three r188 przygotowuje atrybuty i indeks przed rysowaniem.
  // Wystarczy jeden trójkąt, również dla siatek instancjonowanych.
  try {
    o.frustumCulled=false; o.visible=true; o.children=[];
    g.setDrawRange(start,Math.min(count,3));
    zas.children.push(o);
    ren.setRenderTarget(mini);
    ren.render(zas,cam);
  } finally {
    zas.children.length=0;
    g.setDrawRange(start,count);
    o.frustumCulled=f; o.visible=v; o.children=kids;
    ren.setRenderTarget(rt);
  }
}

// Jedna zmiana celu rysowania na porcję. Obiekty mogą współdzielić
// geometrię, ale każda instancjonowana siatka ma własne macierze.
export function rozgrzejKafle(ren, zas, mini, cam, cells) {
  const partia=[], znane=new Set();
  for(const C of cells.values()){
    C.g.traverse(o=>{
      if(!o.isMesh || o.geometry.attributes.position?.isInterleavedBufferAttribute)return;
      if(!o.isInstancedMesh && znane.has(o.geometry))return;
      znane.add(o.geometry);
      partia.push(o);
    });
    wyslijPartie(ren,zas,mini,cam,partia);
    partia.length=0;
  }
}

export function wyslijPartie(ren,zas,mini,cam,partia){
    const rt=ren.getRenderTarget();
    if(!partia.length)return;
    const zakresy=new Map(), stan=[];
    try {
      for(const o of partia){
        const g=o.geometry;
        if(!zakresy.has(g)){
          const {start,count}=g.drawRange;
          zakresy.set(g,[start,count]);
          g.setDrawRange(start, Math.min(3,count));
        }
        stan.push([o,o.frustumCulled,o.visible,o.children]);
        o.frustumCulled=false; o.visible=true; o.children=[];
        zas.children.push(o);
      }
      ren.setRenderTarget(mini);
      ren.render(zas,cam);
    } finally {
      zas.children.length=0;
      for(const [o,f,v,kids] of stan){o.frustumCulled=f;o.visible=v;o.children=kids;}
      for(const [g,[start,count]] of zakresy)g.setDrawRange(start,count);
      ren.setRenderTarget(rt);
    }
  }
