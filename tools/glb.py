"""Czyta GLB (dane niezaufane, tylko odczyt) i zwraca listę kawałków w układzie świata: nazwa węzła, materiał, pozycje, normalne, uv, indeksy."""
import json,struct,numpy as np,io
from PIL import Image
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
class G:
    def __init__(s,f):
        b=open(f,'rb').read();n=struct.unpack('<I',b[12:16])[0];s.J=json.loads(b[20:20+n]);s.B=b[28+n:]
    def acc(s,i):
        a=s.J['accessors'][i];v=s.J['bufferViews'][a['bufferView']];d=np.dtype(CT[a['componentType']]);c=NC[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride') or d.itemsize*c
        r=np.lib.stride_tricks.as_strided(np.frombuffer(s.B,np.uint8,offset=o,count=st*(a['count']-1)+d.itemsize*c),(a['count'],d.itemsize*c),(st,1)).copy().view(d).reshape(a['count'],c)
        if a.get('normalized'): r=r/np.iinfo(d).max
        return r
    def img(s,t):
        i=s.J['images'][s.J['textures'][t]['source']];v=s.J['bufferViews'][i['bufferView']];o=v.get('byteOffset',0);return Image.open(io.BytesIO(s.B[o:o+v['byteLength']]))
    def parts(s):
        out=[];J=s.J
        def M(n):
            if 'matrix' in n: return np.array(n['matrix'],float).reshape(4,4).T
            m=np.eye(4);x,y,z,w=n.get('rotation',[0,0,0,1]);R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]]);m[:3,:3]=R*np.array(n.get('scale',[1,1,1]));m[:3,3]=n.get('translation',[0,0,0]);return m
        def go(i,P,path):
            n=J['nodes'][i];W=P@M(n);p=path+'/'+n.get('name','')
            if 'mesh' in n:
                for q in J['meshes'][n['mesh']]['primitives']:
                    if q.get('mode',4)!=4 or 'POSITION' not in q['attributes']: continue
                    A=q['attributes'];v=s.acc(A['POSITION']).astype(float)@W[:3,:3].T+W[:3,3];ix=s.acc(q['indices']).ravel().astype(np.uint32) if 'indices' in q else np.arange(len(v),dtype=np.uint32)
                    N=s.acc(A['NORMAL']).astype(float)@np.linalg.inv(W[:3,:3]) if 'NORMAL' in A else None
                    if N is not None: N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
                    if np.linalg.det(W[:3,:3])<0: ix=ix.reshape(-1,3)[:,::-1].ravel()
                    out.append(dict(W=W,node=p,mat=q.get('material',-1),p=v,n=N,uv=s.acc(A['TEXCOORD_0']).astype(float) if 'TEXCOORD_0' in A else None,i=ix))
            for c in n.get('children',[]): go(c,W,p)
        for r in J['scenes'][J.get('scene',0)]['nodes']: go(r,np.eye(4),'')
        return out
    def mat(s,i):
        if i<0: return dict(name='brak',c=[.8,.8,.8,1],t=None,al='OPAQUE')
        m=s.J['materials'][i];q=m.get('pbrMetallicRoughness',{});t=q.get('baseColorTexture');sg=m.get('extensions',{}).get('KHR_materials_pbrSpecularGlossiness')
        if sg: q={'baseColorFactor':sg.get('diffuseFactor',[1,1,1,1])};t=sg.get('diffuseTexture')
        return dict(name=m.get('name','?'),c=q.get('baseColorFactor',[1,1,1,1]),t=t['index'] if t else None,al=m.get('alphaMode','OPAQUE'),m=q.get('metallicFactor',1),r=q.get('roughnessFactor',1))
