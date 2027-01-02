"""Wypalanie tekstur nadwozia. Python 3, numpy scipy pillow xatlas embreex.
Uruchom z katalogu gry. Siatki źródłowe i UV lamp pozostają bez zmian.
"""
from pathlib import Path
import gzip, json, struct, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
import xatlas
from embreex import rtcore_scene
from embreex.mesh_construction import TriangleMesh

SIZE = 2048
def unit(a):
    return a / np.maximum(1e-10, np.linalg.norm(a, axis=1, keepdims=True))

def model(k):
    b = gzip.open('data/auta/'+k+'.bin.gz').read()
    l = int.from_bytes(b[:4], 'little')
    lod = json.loads(b[4:4+l])['lods'][0]
    v = np.frombuffer(b,dtype='3i2,u1,u1,3i1,u1,4u1,2u2',offset=l+4,count=lod['n'])
    tri = np.frombuffer(b,dtype='u4',offset=l+4+lod['i'],count=lod['c']).reshape(-1,3)
    p = v['f0'].astype('f') / 5000
    n = unit(v['f3'].astype('f'))
    m = v['f1']
    sel = np.isin(m[tri[:,0]],[0,3,4])
    assert np.all(m[tri[sel]] == m[tri[sel,0,None]])
    sub = tri[sel]
    # Połącz duplikaty pozycji w obrębie jednego materiału przed podziałem UV.
    _,src,rev = np.unique(np.column_stack((v['f0'],m)),axis=0,return_index=True,return_inverse=True)
    pack = xatlas.PackOptions()
    pack.padding=6
    pack.resolution=SIZE
    chart=xatlas.ChartOptions()
    chart.max_iterations=1
    atlas=xatlas.Atlas()
    atlas.add_mesh(p[src],rev[sub].astype('u4'))
    print(k,'rozkładanie',len(sub),flush=True)
    atlas.generate(chart,pack)
    vm,ix,uv=atlas[0]
    assert np.array_equal(p[src[vm[ix]]],p[sub])
    coords=uv[ix]
    print(k,atlas.chart_count,atlas.width,atlas.height,flush=True)
    # Na szwach UV dochodzą kopie pojedynczych wierzchołków.
    uv16=np.rint(coords*65535).astype('<u2')
    all_uv=np.zeros((*tri.shape,2),dtype='<u2')
    all_uv[sel]=uv16
    keys = np.column_stack((tri.ravel(),all_uv.reshape(-1,2)))
    uniq,newix=np.unique(keys,axis=0,return_inverse=True)
    assert np.array_equal(uniq[newix,0],tri.ravel())
    out=Path('assets/auta')/k
    raw=struct.pack('<4I',len(v),tri.size,len(uniq),int(tri.sum()%(2**32)))
    raw+=uniq[:,0].astype('<u4').tobytes()+uniq[:,1:].astype('<u2').tobytes()+newix.astype('<u4').tobytes()
    out.with_suffix('.uv.gz').write_bytes(gzip.compress(raw,6,mtime=0))
    return p,n,tri,sub,coords,v,out

def raster(uv):
    # Pokrycie i barycentryczne w centrach texeli. Osobno próbka awaryjna dla
    # maleńkich śrub i lameli węższych od jednego texela.
    uv=uv*SIZE-.5
    tri=np.full((SIZE,SIZE),-1,'i')
    weights=np.zeros((SIZE,SIZE,3),'f')
    u,v=np.rint(uv.mean(axis=1)).astype(int).clip(0,SIZE-1).T
    tri[v,u]=np.arange(len(u))
    weights[v,u]=1/3
    lo=np.floor(uv.min(axis=1)).astype(int).clip(0,SIZE-1)
    w,h=(np.ceil(uv.max(axis=1)).astype(int).clip(0,SIZE-1)-lo+1).T
    for part in np.array_split(np.arange(len(uv)),100):
        area=(w*h)[part]
        ix=np.repeat(part,area)
        i=np.arange(len(ix))-np.repeat(area.cumsum()-area,area)
        x=lo[ix,0]+i%w[ix]
        y=lo[ix,1]+i//w[ix]
        a,b,c=uv[ix].transpose(1,0,2)
        dx,dy=x-a[:,0],y-a[:,1]
        q,r=(b-a).T
        s,t=(c-a).T
        det=q*t-r*s
        det[det==0]=np.inf
        u,v=(dx*t-dy*s)/det,(dy*q-dx*r)/det
        ok=(u>=0)&(v>=0)&(u+v<=1)&np.isfinite(det)
        tri[y[ok],x[ok]]=ix[ok]
        weights[y[ok],x[ok]]=np.stack((1-u-v,u,v),axis=1)[ok]
    return tri,weights

def ao(p,tri,pos,n):
    scene=rtcore_scene.EmbreeScene()
    mesh=TriangleMesh(scene,p,tri.astype('i'))
    o=pos+n*.002
    # 32 kierunki o równomiernym rozkładzie na półkuli po uwzględnieniu cosinusa.
    ref=np.zeros_like(n)
    ref[:,1]=1
    ref[abs(n[:,1])>.96]=[1,0,0]
    t=unit(np.cross(ref,n))
    b=np.cross(n,t)
    shade=np.zeros(len(n),'f')
    for j in range(32):
        a=j*2.39996323
        r=((j+.5)/32)**.5
        d=n*np.float32((1-r*r)**.5)+(t*np.float32(np.cos(a))+b*np.float32(np.sin(a)))*r
        hit=scene.run(o,d,query='DISTANCE')
        shade+=np.maximum(0,1-hit/.37)**2
    return 1-shade/32

def bake(k,p,n,tri,sub,coords,v,out):
    labels,bary=raster(coords)
    ok=labels>=0
    ii=sub[labels[ok]]
    def interp(arr):
        return np.einsum('ijk,ij->ik',arr[ii],bary[ok])
    pos=interp(p)
    norm=unit(interp(n))
    ids=ii[:,0]
    mat=v['f1'][ids]
    lak=mat==0
    chrom=mat==4
    print(k,'texele',len(pos),flush=True)
    occ=ao(p,tri,pos,norm)
    rng=np.random.default_rng(515 if k=='mondeo5' else 811)
    x,y,z=pos.T
    grain=rng.normal(size=ok.shape).astype('f')
    sm=nd.gaussian_filter(grain,2)
    dust=np.clip((.65-y)*1.6,0,1)*np.clip(.6+sm[ok]*1.3,0,1)
    # Sól przy dolnych krawędziach, osad we wnękach i przy kołach.
    dust=np.minimum(.94,dust*(.62+.38*np.abs(z))+.17*(1-occ))
    base=interp(v['f5'][:,:3].astype('f'))/255
    base[lak]=np.array([.994,.995,1])
    base[chrom]=np.maximum(base[chrom],.43)
    base*=1-.14*dust[:,None]
    base=np.clip(base*(1+grain[ok,None]*.009),.004,1)
    rough=np.where(lak,.224 if k=='mondeo5' else .195,np.where(chrom,.18,.61))
    rough+=.235*dust+.12*(1-occ)+grain[ok]*.013
    metal=np.where(lak,.39 if k=='mondeo5' else .46,np.where(chrom,.93,.018))*(1-.5*dust)
    # Normalne styczne. Mikrorelief lakieru, ślady tłoczenia i ziarnisty polimer.
    height=grain*.33+sm
    height[ok]+=occ*.16
    dy,dx=np.gradient(height)
    slope=np.where(lak,.032,np.where(chrom,.013,.124))+.025*dust
    nr=np.stack((.5-dx[ok]*slope,.5-dy[ok]*slope,occ,rough),axis=1)
    al=np.column_stack((base,metal))
    # Osobne wyspy z marginesem do filtrowania mipów. Dane normalnych liniowe.
    dist,near=nd.distance_transform_edt(~ok,return_indices=True)
    for name,q,bg in [('barwa',al,[244,244,244,96]),('relief',nr,[128,128,255,68])]:
        a=np.zeros((*ok.shape,4),'u1')
        a[ok]=np.rint(q.clip(0,1)*255)
        a=a[tuple(near)]
        a[dist>7]=bg
        # Kwantyzacja do ok. 6 bitów dla fizycznych parametrów materiału.
        a[:,:,2:]=(a[:,:,2:]//4)*4+2
        if name=='barwa':
            a[:,:,:3]=np.minimum(255,(a[:,:,:3].astype('i')+2)//4*4)
        file=out.with_name(k+'-'+name+'.webp')
        Image.fromarray(a).save(file,lossless=True,method=3,exact=True)
        print(file,file.stat().st_size,flush=True)

if __name__=='__main__':
    for k in sys.argv[1:] or ['mondeo5','wrxsti']:
        bake(k,*model(k))
