"""將 Booca All Sports 骨架與動作轉成滑雪遊戲用的關節軌跡，僅用 Python 標準函式庫。"""
import base64
import json
import math
import struct
import sys
from pathlib import Path

SOURCE = 'e373472cfe7cc2fc778bafc977fcfb6d501e31ff'
CLIPS = 'sb_carving sb_rutschen sb_ollie sb_grab ski_abfahrt ski_schwung ski_slalom ski_pflug ski_start fs_grab fs_360 fs_backflip sb_180 sb_360'.split()
TRACK = [0,1,2,3,4,5,8,11,29,31,33,34,38,41,59,61,63,64]
def plus(a,b): return tuple(x+y for x,y in zip(a,b))
def sub(a,b): return tuple(x-y for x,y in zip(a,b))
def scale(a,k): return tuple(k*x for x in a)
def unit(v): return scale(v,1/math.hypot(*v))
def cross(a,b):
    x,y,z=a
    i,j,k=b
    return y*k-z*j,z*i-x*k,x*j-y*i
def dot(a,b): return sum(x*y for x,y in zip(a,b))
def mul(a,b):
    u,v=a[:3],b[:3]
    return (*plus(plus(scale(v,a[3]),scale(u,b[3])),cross(u,v)),a[3]*b[3]-dot(u,v))
def rotate(q,v):
    u=q[:3]
    return plus(v,scale(cross(u,plus(cross(u,v),scale(v,q[3]))),2))

class Skeleton:
    def __init__(self,home):
        self.home=home/'app/a'
        with (self.home/'muskel/muskel.glb').open('rb') as f:
            assert f.read(4)==b'glTF'
            f.seek(12)
            n,kind=struct.unpack('<I4s',f.read(8))
            assert kind==b'JSON'
            d=json.loads(f.read(n))
        joints=d['skins'][0]['joints']
        self.nodes=[d['nodes'][i] for i in joints]
        self.parents={joints.index(c):i for i,v in enumerate(self.nodes) for c in v.get('children',[]) if c in joints}
        self.rest=[node['translation'] for node in self.nodes]
        assert len(joints)==66 and self.nodes[34]['name']=='m_LeftFoot'
        assert not any(node.get('rotation') or node.get('scale') for node in self.nodes)

    def read(self,name):
        data=(self.home/'clips'/(name+'.bin')).read_bytes()
        end=4+struct.unpack_from('<I',data)[0]
        h=json.loads(data[4:end])
        self.h=h
        n=h['n']
        free,fixed=h['frei'],h['fest']
        assert sorted(free+fixed)==list(range(len(self.nodes)))
        off=end+n*len(free)*8
        frozen={k:unit(struct.unpack_from('<4h',data,off+8*i)) for i,k in enumerate(fixed)}
        root=off+len(fixed)*8
        assert root%4==0 and root+n*(12+28*len(h['ding']))<=len(data)
        def frame(t):
            pos,rot={},{}
            local={k:unit(struct.unpack_from('<4h',data,end+8*(t*len(free)+i))) for i,k in enumerate(free)}
            local.update(frozen)
            pos[0]=struct.unpack_from('<3f',data,root+12*t)
            rot[0]=local[0]
            def solve(k):
                if k in pos:return
                j=self.parents[k]
                solve(j)
                pos[k]=plus(pos[j],rotate(rot[j],self.rest[k]))
                rot[k]=mul(rot[j],local[k])
            for k in TRACK:solve(k)
            gear=root+12*n
            gearQ=unit(struct.unpack_from('<4f',data,gear+12*n+16*t))
            return pos,rot,gearQ
        return frame

def build(sk):
    # 正面朝 +X 的單板與朝 -Z 的雙板。先去掉原始動畫的位移，保留受力姿態。
    rest=sk.read('sb_carving')(0)[0]
    lengths={k:round(math.dist(rest[a],rest[b]),6) for k,a,b in (
        ('upper',8,11),('fore',11,29),('thigh',31,33),('shin',33,34),('width',31,61),('neck',4,5))}
    lengths['back']=[round(math.hypot(*sk.rest[k]),6) for k in range(1,5)]
    tracks={}
    for name in CLIPS:
        get=sk.read(name)
        h=sk.h
        n=h['n']
        binary=bytearray()
        for i in range(0,n,2):
            pos,rot,q=get(i)
            center=scale(plus(pos[34],pos[64]),.5)
            if name.startswith(('sb_', 'fs_')):
                qi=(-q[0],-q[1],-q[2],q[3])
                def align(v):
                    x,y,z=rotate(qi,v)
                    return -x,y,-z
            else:
                # 用雙腳平均方向消除原片轉向。雙板分別立刃，保留身體傾角。
                ax=plus(rotate(rot[34],(0,0,1)),rotate(rot[64],(0,0,1)))
                sn,_,cs=unit((ax[0],0,ax[2]))
                def align(v):
                    x,y,z=v
                    return -cs*x+sn*z,y,-sn*x-cs*z
            for j in TRACK:
                v=align(sub(pos[j],center))
                binary.extend(struct.pack('<hhh',*(round(1000*x) for x in v)))
        tracks[name]=[h['fps']/2,base64.b64encode(binary).decode('ascii')]
    return dict(version=SOURCE,lengths=lengths,joints=[sk.nodes[j]['name'][2:] for j in TRACK],tracks=tracks)

if __name__=='__main__':
    import subprocess
    folder=Path(sys.argv[1])
    rev=subprocess.check_output(['git','-C',str(folder),'rev-parse','HEAD'],text=True).strip()
    if rev!=SOURCE: raise ValueError('請核對上游版本 '+rev)
    sk=Skeleton(folder)
    data=build(sk)
    print(data['lengths'],data['joints'])
    out=Path(__file__).parent/'畫面'/'booca-data.js'
    out.write_text('// Booca All Sports © 2026 Booca, Inc. • https://github.com/marcohildebrandmh-ops/booca-all-sports\n'
                   '// CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ • 骨架轉換、降採樣、量化。\n'
                   'window.ClubMotion='+json.dumps(data,separators=(',',':'))+';\n',encoding='utf8')
