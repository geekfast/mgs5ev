#!/usr/bin/env python3
"""Read-only Blender 5.x SDNA mesh exporter for this MG S5 project.
Exports a lightweight glTF preview: native base meshes, named door pivots,
base PBR properties and existing UV image textures. No Blender evaluation.
"""
from pathlib import Path
from collections import defaultdict, Counter
from array import array
import struct as S, re, json, math, subprocess, sys, time
ROOT=Path(__file__).resolve().parent
SOURCE=Path(sys.argv[1]) if len(sys.argv)>1 else ROOT.parent/'MG_S5_EV.blend'
OUT=Path(sys.argv[2]) if len(sys.argv)>2 else ROOT/'mgs5.glb'
b=SOURCE.read_bytes()
if b[:4]==b'\x28\xb5\x2f\xfd': b=subprocess.run(['zstd','-dcq',str(SOURCE)],check=True,capture_output=True).stdout  # compressed .blend; needs the zstd command
if not b.startswith(b'BLENDER17-01'): raise ValueError('Expected a Blender 5.x file')
def u(fmt,p): return S.unpack_from('<'+fmt,b,p)
blocks=[]; byaddr={}; p=17
while p+32<=len(b):
    code,sdna,addr,size,n,_=u('4sIQQII',p); d=p+32
    if code==b'ENDB':break
    assert d+size<=len(b)
    x=(code,addr,size,sdna,n,d);blocks.append(x);byaddr[addr]=x;p=d+size
dna=next(x for x in blocks if x[0]==b'DNA1');p=dna[-1]+8
def strings():
    global p
    n=u('I',p)[0];p+=4;out=[]
    for _ in range(n):
        e=b.index(0,p);out.append(b[p:e].decode());p=e+1
    p=(p-dna[-1]+3)//4*4+dna[-1]
    return out
names=strings();p+=4;types=strings();p+=4
lens=u(str(len(types))+'H',p);p+=2*len(types);p=(p-dna[-1]+3)//4*4+dna[-1];assert b[p:p+4]==b'STRC';p+=4
n=u('I',p)[0];p+=4;structs=[];fields={}
for _ in range(n):
    t,nf=u('HH',p);p+=4;off=0;fs={}
    for i in range(nf):
        k,j=u('HH',p);p+=4;name=names[j];typ=types[k];ptr='*' in name.split('[')[0];mul=math.prod(map(int,re.findall(r'\[(\d+)\]',name)))
        length=mul*(8 if ptr else lens[k]);fs[name.lstrip('*').split('[')[0]]=(name,typ,off,length);off+=length
    structs.append(types[t]);fields[types[t]]=fs;assert off==lens[t],types[t]
def field(t,n):return fields[t][n]
def read(t,n,d,fmt=None):
    name,ty,off,length=field(t,n);v=d+off
    if fmt:return u(fmt,v)
    if '*' in name:return u('Q',v)[0]
    if ty=='char':return b[v:v+length].split(b'\0')[0].decode(errors='replace')
    if ty=='int':return u('i',v)[0]
    return v
def blockname(x):return read('ID','name',x[-1]+field(structs[x[3]],'id')[2])[2:]
def raw(x):return memoryview(b)[x[-1]:x[-1]+x[2]]
def get_array(x,code):
    a=array(code);a.frombytes(raw(x));return a
def walk(t,ptr):
    while ptr:
        x=byaddr[ptr];yield x[-1];ptr=read(t,'next',x[-1])
def colobjects(x):
    return [read('CollectionObject','ob',d) for d in walk('CollectionObject',u('Q',read('Collection','gobject',x[-1]))[0])]
car_ids=set()
for x in blocks:
    if x[0]==b'GR\0\0' and blockname(x) in ('Body','Wheels','Trim','Interior'):
        car_ids.update(colobjects(x))
objects={x[1]:x for x in blocks if x[0]==b'OB\0\0' and x[1] in car_ids}
names_by_id={k:blockname(v) for k,v in objects.items()}
hinge_names=['Hinge_Front_L','Hinge_Front_R','Hinge_Rear_L','Hinge_Rear_R','Hinge_Tailgate','Hinge_Bonnet']
hinge_ids={k:v for k,v in names_by_id.items() if v in hinge_names}
assert len(hinge_ids)==len(hinge_names), hinge_ids
hinge_ids.update({k:v for k,v in names_by_id.items() if v=='Hinge_BonnetProp'})
link_origins={}
socket=None
I=[1.,0,0,0,0,1.,0,0,0,0,1.,0,0,0,0,1.]
def mult(a,b):return [sum(a[r*4+k]*b[k*4+c] for k in range(4)) for r in range(4) for c in range(4)]
def transl(x,y,z):return [1,0,0,x,0,1,0,y,0,0,1,z,0,0,0,1]
def transpose(a):return [a[c*4+r] for r in range(4) for c in range(4)]
def locmatrix(d):
    x,y,z=read('Object','loc',d,'3f');rx,ry,rz=read('Object','rot',d,'3f');sx,sy,sz=read('Object','size',d,'3f')
    # Blender XYZ euler, normal project objects all use Euler.
    a,c,e=math.cos(rx),math.cos(ry),math.cos(rz);bb,dd,ff=math.sin(rx),math.sin(ry),math.sin(rz)
    return [(e*c)*sx,(e*dd*bb-ff*a)*sy,(e*dd*a+ff*bb)*sz,x,(ff*c)*sx,(ff*dd*bb+e*a)*sy,(ff*dd*a-e*bb)*sz,y,-dd*sx,c*bb*sy,c*a*sz,z,0,0,0,1]
wheel_centres={n[6:]:read('Object','loc',objects[k][-1],'3f') for k,n in names_by_id.items() if n.startswith('Wheel_')}
assert len(wheel_centres)==4
def relative(k):
    d=objects[k][-1];n=names_by_id[k];m=locmatrix(d);par=read('Object','parent',d)
    if not par or par not in objects:return 'Static',m
    m=mult(transpose(read('Object','parentinv',d,'16f')),m)
    if par in hinge_ids:return hinge_ids[par],m
    g,p=relative(par);return g,mult(p,m)
def pos(m,v):x,y,z=v;return (m[0]*x+m[1]*y+m[2]*z+m[3],m[4]*x+m[5]*y+m[6]*z+m[7],m[8]*x+m[9]*y+m[10]*z+m[11])
def normal(x,y,z):
    l=math.sqrt(x*x+y*y+z*z)
    return (x/l,y/l,z/l) if l>1e-16 else (0.,0.,1.)
# Each mesh has its own serialized, possibly reused temporary attribute addresses.
meshes={}
for i,x in enumerate(blocks):
    if x[0]==b'ME\0\0':
        local={};j=i+1
        while j<len(blocks) and blocks[j][0]==b'DATA':
            y=blocks[j];local[y[1]]=y;j+=1
        meshes[x[1]]=(x,local)
gl={'asset':{'version':'2.0','generator':'MGS5 read-only preview exporter'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[],'meshes':[],'materials':[],'accessors':[],'bufferViews':[],'buffers':[{}],'images':[],'textures':[],'extensionsUsed':[]}
data=bytearray()
def view(a,target=None):
    while len(data)%4:data.append(0)
    idx=len(gl['bufferViews']);v={'buffer':0,'byteOffset':len(data),'byteLength':len(a)}
    if target:v['target']=target
    gl['bufferViews'].append(v);data.extend(a);return idx
def acc(a,kind,type_,count,minmax=None,target=None):
    vv={'bufferView':view(a.tobytes(),target),'componentType':kind,'count':count,'type':type_}
    if minmax:vv['min'],vv['max']=minmax
    gl['accessors'].append(vv);return len(gl['accessors'])-1
def ext(name):
    if name not in gl['extensionsUsed']:gl['extensionsUsed'].append(name)
textures={}
def texture(path):
    if path in textures:return textures[path]
    p=ROOT.parent/'baku_car'/'tex'/path
    if not p.exists():return None
    idx=len(gl['images']);gl['images'].append({'name':path,'bufferView':view(p.read_bytes()),'mimeType':'image/png'})
    gl['textures'].append({'source':idx});textures[path]=len(gl['textures'])-1;return textures[path]
def pbr_values(x):
    out={}; ntp=read('Material','nodetree',x[-1])
    if not ntp:return out
    nt=byaddr[ntp][-1]
    for nd in walk('bNode',u('Q',read('bNodeTree','nodes',nt))[0]):
        if read('bNode','idname',nd)!='ShaderNodeBsdfPrincipled':continue
        for sd in walk('bNodeSocket',u('Q',read('bNode','inputs',nd))[0]):
            nm=read('bNodeSocket','name',sd);dv=read('bNodeSocket','default_value',sd)
            if dv and dv in byaddr:
                value=byaddr[dv];t=structs[value[3]]
                if t=='bNodeSocketValueFloat':out[nm]=u('f',value[-1]+4)[0]
                if t=='bNodeSocketValueRGBA':out[nm]=list(u('4f',value[-1]))
        break
    return out
materials={};mapped=set()
for x in blocks:
    if x[0]!=b'MA\0\0':continue
    nm=blockname(x);v=pbr_values(x);color=list(read('Material','r',x[-1],'4f'))
    pbr={'baseColorFactor':color,'metallicFactor':max(0,min(1,v.get('Metallic',0))),'roughnessFactor':max(.03,min(1,v.get('Roughness',.45)))}
    m={'name':nm,'pbrMetallicRoughness':pbr,'doubleSided':True}
    if v.get('Coat Weight',0)>0:
        ext('KHR_materials_clearcoat');m['extensions']={'KHR_materials_clearcoat':{'clearcoatFactor':v['Coat Weight'],'clearcoatRoughnessFactor':max(.03,v.get('Coat Roughness',.03))}}
    if v.get('Emission Strength',0)>0:
        strength=v['Emission Strength'];m['emissiveFactor']=v.get('Emission Color',[1,1,1,1])[:3]
        if strength>1:ext('KHR_materials_emissive_strength');m.setdefault('extensions',{})['KHR_materials_emissive_strength']={'emissiveStrength':strength}
        else:m['emissiveFactor']=[f*strength for f in m['emissiveFactor']]
    if nm in ('Glass','GlassDark','LampCover','TailCover','LampSmoke'):
        alpha={'Glass':.25,'GlassDark':.43,'LampCover':.08,'TailCover':.11,'LampSmoke':.55}[nm];pbr.update(baseColorFactor=[.08,.11,.13,alpha],metallicFactor=.35,roughnessFactor=.09);m['alphaMode']='BLEND'
    if nm in ('ScrCentre','ScrDriver') or nm.startswith('Dec_'):
        path={'ScrCentre':'screen_centre.png','ScrDriver':'screen_driver.png'}.get(nm,nm[4:]+'.png');t=texture(path)
        if t is not None:
            mapped.add(len(gl['materials']));pbr['baseColorTexture']={'index':t};pbr['baseColorFactor']=[1,1,1,1]
            if nm.startswith('Dec_'):m['alphaMode']='MASK';m['alphaCutoff']=.25
            else:m['emissiveTexture']={'index':t};m['emissiveFactor']=[.7,.7,.7]
    materials[x[1]]=len(gl['materials']);gl['materials'].append(m)
defaultmat=len(gl['materials']);gl['materials'].append({'name':'Default','pbrMetallicRoughness':{'baseColorFactor':[.25,.25,.25,1],'metallicFactor':0,'roughnessFactor':.6},'doubleSided':True})
class Bucket:
    def __init__(self,uv):self.p=array('f');self.n=array('f');self.uv=array('f') if uv else None;self.i=array('I')
buckets={};triangles=0;exported=0;warnings=[]
def bucket(g,m):
    k=(g,m)
    if k not in buckets:buckets[k]=Bucket(m in mapped)
    return buckets[k]
def attrs(x,local):
    d=x[-1];storage=read('Mesh','attribute_storage',d);ptr=read('AttributeStorage','dna_attributes',storage)
    if not ptr:return {}
    a=local[ptr];out={}
    for j in range(a[4]):
        ad=a[-1]+j*24;nm=bytes(raw(local[read('Attribute','name',ad)])).split(b'\0')[0].decode();p=read('Attribute','data',ad);av=local[p]
        if structs[av[3]]=='AttributeArray':
            val=local[read('AttributeArray','data',av[-1])];out[nm]=val
        elif structs[av[3]]=='AttributeSingle':
            val=local.get(read('AttributeSingle','data',av[-1]));out[nm]=val
    return out
def earclip(coords):
    # Blender quads are essentially convex; use ear clipping for larger caps.
    n=len(coords)
    if n<=4:return [(0,j,j+1) for j in range(1,n-1)]
    nx=ny=nz=0
    for i,(x,y,z) in enumerate(coords):
        a,c,d=coords[(i+1)%n];nx+=(y-c)*(z+d);ny+=(z-d)*(x+a);nz+=(x-a)*(y+c)
    axis=max(range(3),key=lambda k:abs((nx,ny,nz)[k]));a=[tuple(p[k] for k in range(3) if k!=axis) for p in coords]
    def cross(p,q,r):return (q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0])
    sg=1 if sum(a[i][0]*a[(i+1)%n][1]-a[(i+1)%n][0]*a[i][1] for i in range(n))>=0 else -1
    left=list(range(n));out=[]
    while len(left)>3:
        cut=False
        for j,q in enumerate(left):
            p=left[j-1];r=left[(j+1)%len(left)]
            if sg*cross(a[p],a[q],a[r])<=1e-13:continue
            if any(sg*cross(a[p],a[q],a[t])>1e-12 and sg*cross(a[q],a[r],a[t])>1e-12 and sg*cross(a[r],a[p],a[t])>1e-12 for t in left if t not in (p,q,r)):continue
            out.append((p,q,r));left.pop(j);cut=True;break
        if not cut:
            out.extend((left[0],left[j],left[j+1]) for j in range(1,len(left)-1));return out
    return out+[tuple(left)]
for oi,(k,ob) in enumerate(objects.items()):
    d=ob[-1];nm=names_by_id[k]
    if read('Object','type',d,'h')[0]!=1:continue
    mp=read('Object','data',d)
    if mp not in meshes:continue
    x,local=meshes[mp];md=x[-1];nv=read('Mesh','totvert',md);nf=read('Mesh','totpoly',md);nl=read('Mesh','totloop',md)
    if not (nv and nf and nl):continue
    at=attrs(x,local)
    if not all(s in at for s in ('position','.corner_vert')):warnings.append(nm+' no attributes');continue
    p0=get_array(at['position'],'f');cv=get_array(at['.corner_vert'],'i');offset=get_array(local[read('Mesh','poly_offset_indices',md)],'i')
    assert len(p0)==nv*3 and len(cv)==nl and len(offset)==nf+1,(nm,nv,nf,nl)
    mi=get_array(at['material_index'],'i') if 'material_index' in at else None
    sharp=get_array(at['sharp_face'],'B') if 'sharp_face' in at else None
    uv=get_array(at['UVMap'],'f') if 'UVMap' in at else None
    slots=read('Mesh','mat',md);mats=[materials.get(a,defaultmat) for a in u(str(read('Mesh','totcol',md,'h')[0])+'Q',local[slots][-1])] if slots and slots in local else [defaultmat]
    g,m=relative(k)
    for tag,centre in wheel_centres.items():
        if names_by_id.get(read('Object','parent',d))=='Wheel_'+tag or nm=='CapBadge_'+tag:
            g=('Caliper_' if nm.startswith('Caliper_') else 'Wheel_')+tag
            m=mult(transl(*[-v for v in centre]),m)
            break
    if nm.startswith(('StrutRod_','StrutTube_','HoodStrutRod_','HoodStrutTube_')):
        g=nm;m=I
    if nm.startswith('HoodHingeLink_'):
        link_origins[nm]=[m[3],m[7],m[11]]
        g=nm;m=I
    points=[pos(m,p0[j:j+3]) for j in range(0,len(p0),3)]
    if nm=='Bonnet_PropSocket':
        socket=[(min(a)+max(a))/2 for a in zip(*points)]
    # Normals respect flat-shaded faces, smooth faces share area-weighted normals.
    accum=[0.0]*(nv*3);fn=[]
    for f in range(nf):
        ids=cv[offset[f]:offset[f+1]];nx=ny=nz=0.0
        for j,h in enumerate(ids):
            ax,ay,az=points[h];bx,by,bz=points[ids[(j+1)%len(ids)]]
            nx+=(ay-by)*(az+bz);ny+=(az-bz)*(ax+bx);nz+=(ax-bx)*(ay+by)
        fn.append(normal(nx,ny,nz))
        if not sharp or not sharp[f if len(sharp)>1 else 0]:
            for h in ids:
                h*=3;accum[h]+=nx;accum[h+1]+=ny;accum[h+2]+=nz
    ns=[normal(*accum[j:j+3]) for j in range(0,len(accum),3)]
    cached={}
    for f in range(nf):
        start,end=offset[f],offset[f+1];ids=cv[start:end]
        if len(ids)<3:continue
        matidx=mi[f if len(mi)>1 else 0] if mi else 0;mat=mats[matidx] if 0<=matidx<len(mats) else defaultmat
        bu=bucket(g,mat);isflat=bool(sharp and sharp[f if len(sharp)>1 else 0]);mapping=[]
        for j,h in enumerate(ids):
            tex=(uv[2*(start+j)],1-uv[2*(start+j)+1]) if uv and bu.uv is not None else (0.,0.)
            key=(mat,h,f if isflat else -1,tex);r=cached.get(key)
            if r is None:
                r=len(bu.p)//3;cached[key]=r;bu.p.extend(points[h]);bu.n.extend(fn[f] if isflat else ns[h]);
                if bu.uv is not None:bu.uv.extend(tex)
            mapping.append(r)
        for a,c,e in earclip([points[h] for h in ids]):
            bu.i.extend((mapping[a],mapping[c],mapping[e]));triangles+=1
    exported+=1
    if exported%100==0:print('exported',exported,'meshes',triangles,'triangles',file=sys.stderr,flush=True)
# use Blender z-up coordinates underneath one glTF Y-up transform.
gl['nodes'].append({'name':'MG_S5_EV','rotation':[-math.sqrt(.5),0,0,math.sqrt(.5)],'children':[]})
groupnodes={}
groups=defaultdict(list)
for (g,mat),bu in buckets.items():groups[g].append((mat,bu))
origins={n:read('Object','loc',objects[k][-1],'3f') for k,n in hinge_ids.items()}
origins.update(link_origins)
for tag,centre in wheel_centres.items():
    for prefix in ('Wheel_','Caliper_'):
        origins[prefix+tag]=centre
        assert prefix+tag in groups
for g,bs in groups.items():
    prim=[]
    for mat,bu in bs:
        if not bu.i:continue
        n=len(bu.p)//3;mins=[min(bu.p[j::3]) for j in range(3)];maxs=[max(bu.p[j::3]) for j in range(3)]
        attrs0={'POSITION':acc(bu.p,5126,'VEC3',n,(mins,maxs),34962),'NORMAL':acc(bu.n,5126,'VEC3',n,target=34962)}
        if bu.uv is not None:attrs0['TEXCOORD_0']=acc(bu.uv,5126,'VEC2',n,target=34962)
        inds=bu.i;itype=5125
        if n<=65535:inds=array('H',inds);itype=5123
        prim.append({'attributes':attrs0,'indices':acc(inds,itype,'SCALAR',len(inds),target=34963),'material':mat,'mode':4})
    gl['meshes'].append({'name':g,'primitives':prim});node={'name':g,'mesh':len(gl['meshes'])-1}
    if g in origins:node['translation']=origins[g]
    if g=='Hinge_BonnetProp':
        node['rotation']=[math.sqrt(.5),0,0,math.sqrt(.5)]
    ni=len(gl['nodes']);gl['nodes'].append(node);gl['nodes'][0]['children'].append(ni);groupnodes[g]=ni
# Two anchor nodes per gas strut (transforms follow original tailgate).
for k,n in names_by_id.items():
    if n.startswith(('StrutBody_','StrutGate_','HoodStrutBody_','HoodStrutTop_','HoodHingePin_')):
        g,m=relative(k);ni=len(gl['nodes']);gl['nodes'].append({'name':n,'translation':[m[3],m[7],m[11]]})
        gl['nodes'][groupnodes[g]].setdefault('children',[]).append(ni)
if socket:
    gl['nodes'][groupnodes['Hinge_Bonnet']].setdefault('children',[]).append(len(gl['nodes']))
    gl['nodes'].append({'name':'PropSocket','translation':socket})
# Strut meshes stay in root coordinates, viewer tracks endpoints.
assert all(g in groupnodes for g in hinge_names)
gl['buffers'][0]['byteLength']=len(data);j=json.dumps(gl,separators=(',',':')).encode();j+=b' '*((-len(j))%4);data.extend(b'\0'*((-len(data))%4))
OUT.parent.mkdir(parents=True,exist_ok=True)
with OUT.open('wb') as f:
    f.write(S.pack('<4sII',b'glTF',2,12+8+len(j)+8+len(data)));f.write(S.pack('<I4s',len(j),b'JSON'));f.write(j);f.write(S.pack('<I4s',len(data),b'BIN\0'));f.write(data)
print(json.dumps({'path':OUT.name,'source':SOURCE.name,'source_meshes':exported,'triangles':triangles,'groups':{g:len(bs) for g,bs in groups.items()},'bytes':OUT.stat().st_size,'warnings':warnings},indent=2))
