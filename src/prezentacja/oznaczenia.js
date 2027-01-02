import {T,canvas,tex} from '../core.js';

// Jeden atlas sitodruku na przełącznikach i pokrętłach. Powstaje tylko przy
// pierwszym wejściu do kabiny, napisy nie wymagają aktualizacji co klatkę.
export function oznaczenia(g,z,sti){
  const a=canvas(1024,512),p=a.getContext('2d'),xyz=[],uv=[],ix=[];
  p.textAlign='center';p.textBaseline='middle';
  let i=0;
  function nadruk(x,y,v,w,h,tekst,kol='#eff3f7'){
    const X=(i%4)*256,Y=Math.floor(i/4)*128;
    const u=X/1024,t=1-Y/512;
    const j=i++*4;
    xyz.push(x,y-h/2,v-w/2,x,y-h/2,v+w/2,x,y+h/2,v+w/2,x,y+h/2,v-w/2);
    uv.push(u,t-.25,u+.25,t-.25,u+.25,t,u,t);
    ix.push(j,j+1,j+2,j,j+2,j+3);
    p.font='bold 62px sans-serif';p.fillStyle=kol;
    p.fillText(tekst,X+128,Y+67,225);
  }
  for(const s of [-1,1]){
    nadruk(.501,-.42,z+s*.09,.041,.019,s===1?'A/C':'AUTO');
    nadruk(.521,-.36,z+s*.129,.026,.014,s===1?'TUNE':'VOL');
    for(let i=0;i<4;i++){
      const v=z+s*(.016+i*.027);
      nadruk(.531,-.364,v,.025,.014,(s<0?['◀','▶','I◀','M']:['II','▶I','FM','▶'])[i]);
    }
  }
  nadruk(.482,-.412,z,.04,.019,sti?'MODE':'SYNC');
  if(!sti)nadruk(.53,-.228,z-.184,.029,.015,'START','#b9efff');
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);
  const m=new T.MeshBasicMaterial({map:tex(a,{clamp:true,an:4}),transparent:true,depthWrite:false,toneMapped:false});
  g.add(new T.Mesh(geo,m));
  return m;
}
