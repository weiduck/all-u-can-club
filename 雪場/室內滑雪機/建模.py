# 室內滑雪機：blender -b --factory-startup -P 建模.py -- [render]
# 座標先用網頁那一套想（x 左右、y 上、z 往坡上），v() 換成 Blender 的（x, -z, y）。鉸鏈在 (0, 0.5, 0)，坡面＝鉸鏈座標的 y=0。
import bpy, os, sys, json, math
from mathutils import Vector, Matrix
D=os.path.dirname(os.path.abspath(__file__)); C=json.load(open(D+'/設定.json')); A,T,H=C['查到'],C['推定'],C['假設']
ARGS=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
R=H['滾筒半徑']; Z0=T['下滾筒到鉸鏈']; Z1=Z0+A['可滑長']; L=A['總長']-A['前平台'][1]; W=A['總寬']; BW=A['可滑寬']; HY=A['前平台'][2]
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; COL=S.collection
v=lambda x,y,z:Vector((x,-z,y))
def mat(n,c,r=.6,m=0.,img=None,em=0,alpha=1):
    M=bpy.data.materials.new(n); M.use_nodes=True; b=M.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*[((k+.055)/1.055)**2.4 if k>.04 else k/12.92 for k in c],1); b.inputs['Roughness'].default_value=r; b.inputs['Metallic'].default_value=m
    if img and 'export' not in ARGS:
        t=M.node_tree.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(f'{D}/貼圖/{img}',check_existing=True); M.node_tree.links.new(t.outputs[0],b.inputs['Base Color'])
    if em: b.inputs['Emission Color'].default_value=(*c,1); b.inputs['Emission Strength'].default_value=em
    if alpha<1: b.inputs['Alpha'].default_value=alpha; M.surface_render_method='BLENDED'
    return M
M=dict(carpet=mat('雪毯',(.93,.94,.96),.85,img='雪毯.jpg'),strip=mat('邊條地毯',(.13,.24,.52),.95),steel=mat('鋼架',(.33,.37,.43),.5,.6),
  inox=mat('不鏽鋼',(.80,.82,.85),.25,.9),pad=mat('軟墊',(.95,.96,.97),.55),yellow=mat('黃圈',(.96,.74,.10),.5),red=mat('急停紅',(.85,.10,.10),.4),
  ply=mat('底板夾板',(.80,.64,.42),.7),rubber=mat('滾筒包膠',(.16,.17,.19),.7),motor=mat('馬達',(.94,.42,.11),.45,.2),cyl=mat('油壓缸筒',(.95,.70,.12),.4,.3),
  rod=mat('油壓活塞桿',(.86,.88,.90),.12,1.),wood=mat('踢腳木板',(.45,.30,.20),.6),skirt=mat('側裙布',(.22,.27,.35),.95),wall=mat('後牆板',(.97,.98,.99),.6,img='後牆.jpg'),
  mirror=mat('鏡面',(.92,.95,.97),.02,1.),floor=mat('地板',(.66,.64,.61),.75),mural=mat('壁畫',(.7,.82,.93),.95,img='壁畫.jpg'),dark=mat('深色件',(.10,.12,.15),.5),
  screen=mat('螢幕',(.15,.75,.70),.3,em=1.2),lamp=mat('燈',(1,.98,.94),.5,em=6),pipe=mat('水管',(.20,.52,.80),.4,.2),chain=mat('鏈條',(.30,.31,.33),.4,.8),glass=mat('圍欄透明板',(.80,.90,.97),.1,alpha=.22))
tilt=bpy.data.objects.new('tilt',None); COL.objects.link(tilt); tilt.location=v(0,HY,0)
def add(n,verts,faces,m,par=None,uv=None,smooth=False,loc=None,ref=None):
    me=bpy.data.meshes.new(n); me.from_pydata([v(*p) for p in verts],[],faces); me.materials.append(M[m]); 
    if uv:
        U=me.uv_layers.new(name='UV'); 
        for l in me.loops: U.data[l.index].uv=uv(l.vertex_index,l.index)
    if smooth: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    me.validate(); me.update(); o=bpy.data.objects.new(n,me); COL.objects.link(o)
    if par: o.parent=par
    if loc: o.location=v(*loc)
    return o
class B:   # 把很多小件併成一個物件
    def __init__(s): s.v=[]; s.f=[]
    def box(s,x0,x1,y0,y1,z0,z1):
        i=len(s.v); s.v+=[(x,y,z) for z in(z0,z1) for y in(y0,y1) for x in(x0,x1)]
        # 每面都朝外（v() 之後是右手系）
        s.f+=[[i+k for k in q] for q in((0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5))]; return s
    def tube(s,pts,r,n=12,cap=True):
        P=[Vector(p) for p in pts]; i0=len(s.v); up=None
        for k,p in enumerate(P):
            d=((P[k]-P[k-1]).normalized() if k else Vector()) + ((P[k+1]-P[k]).normalized() if k<len(P)-1 else Vector()); d.normalize()
            a=(Vector((0,1,0)) if abs(d.y)<.9 else Vector((1,0,0))) if up is None else up
            a=(a-d*a.dot(d)).normalized(); up=a; b=d.cross(a)
            s.v+=[tuple(p+(a*math.cos(t)+b*math.sin(t))*r) for t in[2*math.pi*q/n for q in range(n)]]
        for k in range(len(P)-1):
            for q in range(n): a=i0+k*n+q; b=i0+k*n+(q+1)%n; s.f.append([a,b,b+n,a+n])
        if cap: s.f.append([i0+q for q in range(n)][::-1]); s.f.append([i0+(len(P)-1)*n+q for q in range(n)])
        return s
    def ball(s,c,r,n=14):
        i=len(s.v); k=n//2
        for a in range(k+1):
            for q in range(n): t=math.pi*a/k; u=2*math.pi*q/n; s.v.append((c[0]+r*math.sin(t)*math.cos(u),c[1]+r*math.cos(t),c[2]+r*math.sin(t)*math.sin(u)))
        for a in range(k):
            for q in range(n): s.f.append([i+a*n+q,i+a*n+(q+1)%n,i+(a+1)*n+(q+1)%n,i+(a+1)*n+q])
        return s
    def add(s,n,m,par=None,smooth=False,loc=None): return add(n,s.v,s.f,m,par,smooth=smooth,loc=loc)
def auto(o,a=35):
    for p in o.data.polygons: p.use_smooth=True
    o.data.set_sharp_from_angle(angle=math.radians(a)); return o

# ---- 雪毯：繞兩支滾筒一整圈，UV 的 v 沿長度走，一圈＝4 張貼圖 ----
LOOP=2*A['可滑長']+2*math.pi*R; pts=[]; s=0; N=26
def ring():
    q=[]
    for k in range(N+1): q.append((0,Z0+(Z1-Z0)*k/N,(Z1-Z0)*k/N))
    s=Z1-Z0
    for k in range(1,17): t=math.pi*k/16; q.append((-R+R*math.cos(t),Z1+R*math.sin(t),s+R*t))
    s+=math.pi*R
    for k in range(1,N+1): q.append((-2*R,Z1-(Z1-Z0)*k/N,s+(Z1-Z0)*k/N))
    s+=Z1-Z0
    for k in range(1,17): t=math.pi*k/16; q.append((-R-R*math.cos(t),Z0-R*math.sin(t),s+R*t))
    return q
rg=ring(); vs=[]; uvv=[]
for y,z,s in rg:
    for x in(-BW/2,BW/2): vs.append((x,y,z)); uvv.append(((x+BW/2)/BW,s/LOOP*4))
fs=[[2*k,2*k+1,2*k+3,2*k+2] for k in range(len(rg)-1)]
belt=add('belt',vs,fs,'carpet',tilt,uv=lambda vi,li:uvv[vi],smooth=True)
# 滾筒：包膠筒身＋端蓋上的偏心孔（轉起來看得出來）
def roller(n,z):
    b=B(); b.tube([(-BW/2-.04,0,0),(BW/2+.04,0,0)],R-.008,36); o=auto(b.add(n,'rubber',tilt,loc=(0,-R,z)))
    c=B(); c.tube([(-2.72,0,0),(2.72,0,0)],.045,16)
    for sx in(-1,1):
        x=sx*(BW/2+.045)
        for k in range(6): t=k*math.pi/3; c.tube([(x,.03*math.cos(t),.03*math.sin(t)),(x,(R-.03)*math.cos(t),(R-.03)*math.sin(t))],.014,6)
    auto(c.add(n+'_軸','inox',o)); return o
rt=roller('roller_top',Z1); rb=roller('roller_bot',Z0)
# ---- 傾斜架：側樑、橫樑、18 mm 底板 ----
b=B()
for sx in(-1,1): b.box(*sorted((sx*2.60,sx*2.74)),-.36,-.06,.12,L-.05); b.box(*sorted((sx*3.26,sx*3.36)),-.20,-.04,.02,L-.02)
k=0
for i in range(9): z=.92+i*.84; b.box(-2.6,2.6,-.14,-.06,z-.04,z+.04)
for i in range(11): z=.15+i*.895; [b.box(*sorted((sx*2.74,sx*3.26)),-.12,-.05,z-.03,z+.03) for sx in(-1,1)]
b.box(-2.6,2.6,-.62,-.54,8.42,8.50).box(-2.6,2.6,-.62,-.54,9.02,9.10)
for sx in(-1,1): b.box(*sorted((sx*2.60,sx*2.74)),-.62,-.36,8.38,9.14); b.box(*sorted((sx*2.74,sx*3.08)),-.33,-.17,6.52,6.68)
b.add('frame','steel',tilt)
B().box(-BW/2-.06,BW/2+.06,-.058,-.058+A['底板厚'],Z0+.12,Z1-.12).add('deck','ply',tilt)
b=B()
for z in H['回程托輪']: b.tube([(-2.6,-2*R-.055,z),(2.6,-2*R-.055,z)],.045,14)
auto(b.add('idlers','inox',tilt))
# ---- 邊條（藍地毯）、踢腳板、圍欄、後牆 ----
b=B()
for sx in(-1,1): b.box(*sorted((sx*(BW/2+.02),sx*W/2)),-.05,.012,0,L)
b.box(-BW/2-.02,BW/2+.02,-.03,.012,.0,Z0-R-.02).box(-BW/2-.02,BW/2+.02,.002,.012,Z0-R-.02,Z0-.03); b.box(-BW/2-.02,BW/2+.02,-.05,.012,Z1+R+.02,L).box(-BW/2-.02,BW/2+.02,.002,.012,Z1+.03,Z1+R+.02); b.add('strips','strip',tilt)
FX=W/2-.06; b=B(); g=B(); w=B()
for sx in(-1,1):
    for i in range(9): z=.12+i*(L-.24)/8; b.tube([(sx*FX,0,z),(sx*FX,T['圍欄高'],z)],.024,8)
    b.tube([(sx*FX,.50,.12),(sx*FX,.86,.05),(sx*FX,T['圍欄高'],.22),(sx*FX,T['圍欄高'],L-.12)],.030,10)
    b.tube([(sx*FX,.34,.12),(sx*FX,.34,L-.12)],.016,8)
    g.box(*sorted((sx*(FX-.006),sx*(FX+.006))),.38,.92,.16,L-.16); w.box(*sorted((sx*(FX-.05),sx*(FX-.02))),.02,.30,.06,L-.06)
auto(b.add('rails','inox',tilt)); g.add('rail_glass','glass',tilt); w.add('kick','wood',tilt)
hw=W/2-.02; bh=T['後牆高']
B().box(-hw,hw,0,bh,L-.05,L).add('backwall','pad',tilt)
add('backwall_sign',[(-hw+.05,.02,L-.056),(hw-.05,.02,L-.056),(hw-.05,bh-.02,L-.056),(-hw+.05,bh-.02,L-.056)],[[3,2,1,0]],'wall',tilt,uv=lambda vi,li:[(1,0),(0,0),(0,1),(1,1)][vi])
# ---- 前扶桿（油壓升降）：雙管包軟墊 ----
bar=bpy.data.objects.new('bar',None); COL.objects.link(bar); bar.parent=tilt; bar.location=v(0,0,.95)
hb=T['扶桿高']; X=2.62; bb=B().tube([(-X,-.05,0),(-X,hb-.10,0),(-X+.10,hb,0),(X-.10,hb,0),(X,hb-.10,0),(X,-.05,0)],.028,10); auto(bb.add('bar_tube','inox',bar))
b=B().tube([(-X+.16,hb,0),(X-.16,hb,0)],.062,16).tube([(-X+.03,hb-.27,0),(X-.03,hb-.27,0)],.045,14); auto(b.add('bar_pad','pad',bar))
b=B(); [b.tube([(x-.05,hb,0),(x+.05,hb,0)],.066,16) for x in(-1.25,1.25)]; auto(b.add('bar_ring','yellow',bar)); auto(B().tube([(-.05,hb,0),(.05,hb,0)],.066,16).add('bar_ring_mid','red',bar))
b=B(); [b.tube([(sx*X,-.34,.95),(sx*X,.10,.95)],.045,12) for sx in(-1,1)]; auto(b.add('bar_socket','steel',tilt))
# ---- 四個急停、感測器、灑水管 ----
b=B(); r2=B()
for sx in(-1,1):
    for z in(1.9,6.6): b.box(*sorted((sx*(FX-.10),sx*(FX-.02))),.62,.76,z-.07,z+.07); r2.tube([(sx*(FX-.10),.69,z),(sx*(FX-.15),.69,z)],.045,14)
    b.box(*sorted((sx*(FX-.11),sx*(FX-.02))),.16,.27,H['感測器']-.05,H['感測器']+.05)
b.add('boxes','dark',tilt); auto(r2.add('estop','red',tilt))
b=B().tube([(-2.5,.16,8.62),(2.5,.16,8.62)],.022,10)
for i in range(9): x=-2.4+i*.6; b.tube([(x,.16,8.62),(x,.11,8.55)],.012,8)
auto(b.add('sprinkler','pipe',tilt))
# ---- 馬達、減速機、鏈條（帶上滾筒）----
mz,my=8.76,-.40; b=B().tube([(.35,my,mz),(1.15,my,mz)],.165,24).tube([(1.15,my,mz),(1.24,my,mz)],.12,20)
for i in range(7): b.tube([(.45+i*.1,my,mz),(.48+i*.1,my,mz)],.182,24)
auto(b.add('motor','motor',tilt)); b=B().box(1.24,1.62,my-.17,my+.15,mz-.17,mz+.17).tube([(1.62,my,mz),(2.86,my,mz)],.035,14); auto(b.add('gearbox','steel',tilt))
cx=2.84; r=.095; p1=Vector((0,my,mz)); p2=Vector((0,-R,Z1)); d=(p2-p1).normalized(); nrm=Vector((0,d.z,-d.y)); path=[]
a0=math.atan2(nrm.z,nrm.y)
for i in range(13): t=a0+math.pi*i/12; path.append((cx,p2.y+r*math.cos(t),p2.z+r*math.sin(t)))
if (Vector(path[6])-Vector((cx,p1.y,p1.z))).length<(p2-p1).length: path=[(cx,p2.y+r*math.cos(a0-math.pi*i/12),p2.z+r*math.sin(a0-math.pi*i/12)) for i in range(13)]
sg=1 if path[1]==(cx,p2.y+r*math.cos(a0+math.pi/12),p2.z+r*math.sin(a0+math.pi/12)) else -1
path+=[(cx,p1.y+r*math.cos(a0+sg*(math.pi+math.pi*i/12)),p1.z+r*math.sin(a0+sg*(math.pi+math.pi*i/12))) for i in range(13)]; path.append(path[0])
b=B().tube(path,.018,6,False).tube([(cx-.012,p1.y,p1.z),(cx+.012,p1.y,p1.z)],r-.012,20).tube([(cx-.012,p2.y,p2.z),(cx+.012,p2.y,p2.z)],r-.012,20).tube([(2.7,p2.y,p2.z),(2.86,p2.y,p2.z)],.035,12); auto(b.add('chain','chain',tilt))
# ---- 底座、鉸鏈、油壓缸 ----
b=B()
for sx in(-1,1): b.box(*sorted((sx*2.92,sx*3.08)),0,.10,-.2,L-.2); b.box(*sorted((sx*2.92,sx*3.08)),.10,HY-.10,-.10,.02)
for z in(-.1,2.6,5.2,8.6): b.box(-2.95,2.95,0,.07,z-.05,z+.05)
b.add('base','steel'); b=B(); [b.tube([(sx*2.55,HY-.09,0.0),(sx*3.2,HY-.09,0.0)],.04,14) for sx in(-1,1)]; auto(b.add('hinge','inox'))
CB,CT=H['油壓缸底座'],H['油壓缸上端']; b=B(); [b.box(*sorted((sx*2.90,sx*3.10)),.07,.22,CB[2]-.09,CB[2]+.09) for sx in(-1,1)]; b.add('cyl_foot','steel')
cy=[]   # 缸筒、活塞桿：原點在各自的銷孔，沿自己的 +y 伸
for sx,n in((-1,'L'),(1,'R')):
    a=auto(B().tube([(0,-.03,0),(0,1.50,0)],.075,20).tube([(0,1.42,0),(0,1.52,0)],.088,20).add('cyl_body_'+n,'cyl')); a.location=v(sx*CB[0],CB[1],CB[2])
    c=auto(B().tube([(0,0,0),(0,1.55,0)],.042,16).tube([(-.07,0,0),(.07,0,0)],.05,14).add('cyl_rod_'+n,'rod')); cy.append((sx,a,c))
# ---- 前平台、台階、控制台 ----
pw,pd,ph=A['前平台']; b=B().box(-pw/2,pw/2,ph-.03,ph+.012,-pd,-.01); b.add('platform_top','strip'); B().box(-pw/2,pw/2,0,ph-.03,-pd,-.02).add('platform','skirt')
B().box(pw/2+.01,pw/2+.33,0,.33,-1.1,-.15).box(pw/2+.33,pw/2+.63,0,.17,-1.1,-.15).add('steps','strip')
b=B().tube([(-2.95,ph,-.62),(-2.95,ph+.95,-.62)],.04,12); auto(b.add('console_post','inox'))
def tiltbox(n,m,x,y,z,w,h,d,a):
    b=B().box(-w/2,w/2,-d/2,d/2,-h/2,h/2); o=b.add(n,m,loc=(x,y,z)); o.rotation_euler=(a,0,.0); return o
tiltbox('console','dark',-2.95,ph+1.0,-.62,.46,.32,.06,math.radians(35)); tiltbox('console_screen','screen',-2.95,ph+1.034,-.60,.38,.24,.006,math.radians(35))
# ---- 鏡子：坡底正前方，往外仰 ----
mw,mh=T['鏡子']; mz0=-pd-.12; my0=.62; ta=math.radians(T['鏡子後仰'])
mg=bpy.data.objects.new('mirror_g',None); COL.objects.link(mg); mg.location=v(0,my0,mz0); mg.rotation_euler=(-ta,0,0)
b=B().box(-mw/2-.06,mw/2+.06,-.07,0,-.07,0).box(-mw/2-.06,mw/2+.06,mh,mh+.07,-.07,0).box(-mw/2-.07,-mw/2,-.07,mh+.07,-.07,0).box(mw/2,mw/2+.07,-.07,mh+.07,-.07,0); b.add('mirror_frame','inox',mg)
B().box(-mw/2,mw/2,0,mh,-.05,-.02).add('mirror_back','dark',mg)
add('mirror',[(-mw/2,0,-.012),(mw/2,0,-.012),(mw/2,mh,-.012),(-mw/2,mh,-.012)],[[0,1,2,3]],'mirror',mg)
b=B(); top=(my0+mh*math.cos(ta),mz0-mh*math.sin(ta))
for sx in(-1,1): x=sx*(mw/2+.03); b.tube([(x,0,mz0+.02),(x,my0,mz0-.03)],.035,8); b.tube([(x,0,mz0-1.15),(x,top[0]-.15,top[1]-.02)],.035,8); b.tube([(x,.25,mz0-.02),(x,.25,mz0-1.0)],.025,8)
auto(b.add('mirror_legs','inox'))
# ---- 側裙：上緣跟著坡走、下緣貼地；參考角度 0 度匯出，網頁自己把上緣轉過去 ----
def skirt():
    vs=[];fs=[]
    def strip(ps,flip):
        i=len(vs)
        for k,(x,z,off) in enumerate(ps): vs.append((x,HY-.05,z)); vs.append((x+off[0],0,z+off[1]))
        for k in range(len(ps)-1): a=i+2*k; q=[a,a+1,a+3,a+2]; fs.append(q[::-1] if flip else q)
    n=110
    for sx in(-1,1): strip([(sx*(W/2-.02+(.018 if k%2 else -.018)),.0+L*k/n,(sx*.02,0)) for k in range(n+1)],sx>0)
    m=80; strip([(-W/2+.02+(W-.04)*k/m,L-.01+(.018 if k%2 else -.018),(0,.02)) for k in range(m+1)],False)
    return add('skirt',vs,fs,'skirt')
sk=skirt(); SK0=[tuple(p.co) for p in sk.data.vertices]
# ---- 場館（示意）----
CH=H['天花板高']; X0=6.5; ZB=11.0; ZF=-6.0
room=add('floor',[(-X0,0,ZF),(X0,0,ZF),(X0,0,ZB),(-X0,0,ZB)],[[3,2,1,0]],'floor')
q=lambda n,a,b_,uvs,m:add(n,[(*a[:1],0,a[1]),(*b_[:1],0,b_[1]),(*b_[:1],CH,b_[1]),(*a[:1],CH,a[1])],[[0,1,2,3]],m,uv=lambda vi,li:[(uvs[0],0),(uvs[1],0),(uvs[1],1),(uvs[0],1)][vi])
q('wall_back',(X0,ZB),(-X0,ZB),(1,0),'mural'); q('wall_L',(-X0,ZB),(-X0,ZF),(0,1),'mural'); q('wall_R',(X0,ZF),(X0,ZB),(1,0),'mural')
q('wall_F',(-X0,ZF),(X0,ZF),(0,1),'pad'); add('ceiling',[(-X0,CH,ZF),(X0,CH,ZF),(X0,CH,ZB),(-X0,CH,ZB)],[[0,1,2,3]],'pad')
b=B()
for x in(-3.4,0,3.4):
    for z in(-2.6,1.4,5.4,9.2): b.tube([(x,CH-.16,z),(x,CH-.06,z)],.13,16)
auto(b.add('lamps','lamp'))
for o in S.objects:   # 法線一律朝外（單面的板子已經照順序排好，不動）
    if o.type=='MESH' and o.name not in('belt','skirt','floor','wall_back','wall_L','wall_R','wall_F','ceiling','mirror','backwall_sign'):
        import bmesh; bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o.data); bm.free()

def aim(deg):
    a=math.radians(deg); tilt.rotation_euler=(-a,0,0)
    rot=lambda x,y,z:(x,HY+y*math.cos(a)+z*math.sin(a),-y*math.sin(a)+z*math.cos(a))
    for sx,bd,rd in cy:
        p=Vector((sx*CB[0],CB[1],CB[2])); t=Vector(rot(sx*CT[0],CT[1],CT[2])); d=t-p; ang=math.atan2(d.z,d.y)
        bd.rotation_euler=(ang,0,0); rd.location=v(*t); rd.rotation_euler=(ang+math.pi,0,0)
        LEN=d.length
    for i,co in enumerate(SK0):
        x,z,y=co[0],-co[1],co[2]
        if y>.01: sk.data.vertices[i].co=v(*rot(x,y-HY,z))
    sk.data.update(); return LEN
if 'export' in ARGS:
    aim(0) if False else None
    skip=('floor','wall_back','wall_L','wall_R')
    for o in S.objects: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=D+'/build/machine.glb',export_format='GLB',export_yup=True,export_apply=False,export_materials='EXPORT',export_image_format='NONE',export_animations=False,export_tangents=False)
    print('GLB',os.path.getsize(D+'/build/machine.glb')); sys.exit(0)
for d_ in(9,10,14,20): print('油壓缸全長 %d 度 = %.2f m'%(d_,aim(d_)))
a=math.radians(20); print('後牆頂 20 度 = %.2f m；人站在雪毯最高處（1.75 m）頭頂 = %.2f m'%(HY+L*math.sin(a)+bh*math.cos(a),HY+Z1*math.sin(a)+1.75))
print('時速 35 時滾筒每分鐘 %.0f 轉；雪毯一圈 %.2f m'%(35/3.6/(2*math.pi*R)*60,LOOP))

# ================= 只給 Blender 預覽圖用：站在上面的人（和遊戲同一個比例）、燈、相機 =================
def person(x,z,deg,head,ski,yaw):
    a=math.radians(deg); g=bpy.data.objects.new('人',None); COL.objects.link(g); g.location=v(x,HY+z*math.sin(a)+.02,z*math.cos(a))
    m={k:mat('人_'+k,c,.6) for k,c in dict(j=(1,.35,.12),p=(.11,.17,.28),d=(.08,.09,.11),h=(.95,.96,.98),y=(1,.7,0),b=(.06,.70,.64)).items()}; M.update({'人'+k:x_ for k,x_ in m.items()})
    def limb(p,q_,w,mm): b=B().tube([p,q_],w,10); o=auto(b.add('人件','人'+mm,g)); return o
    c=.35; hy=.88-.36*c; hx=.02+.08*c; kx=.17+.12*c; ky=(.2+hy)/2; sx,sy=hx+.07+.24*c,hy+.52-.07*c
    for s in(-1,1): limb((hx,hy,.11*s),(kx,ky,.22*s),.085,'p'); limb((kx,ky,.22*s),(.02,.12,.25*s),.075,'p'); limb((.02,.03,.25*s),(.02,.2,.25*s),.08,'d'); limb((sx,sy-.05,.2*s),(sx+.12,sy-.22,.52*s),.055,'j'); limb((sx+.12,sy-.22,.52*s),(sx+.125,sy-.225,.56*s),.065,'d')
    limb((hx,hy-.04,0),(sx,sy,-.02),.17,'j'); auto(B().ball((sx+.05,sy+.18,-.04),.13,20).add('人件','人h',g),80); B().box(sx-.03,sx+.13,sy+.13,sy+.21,-.18,-.12).add('人件','人y',g)
    B().box(-.135,.135,0,.03,-.63,.63).add('人件','人b',g); [B().tube([(0,0,s*.63),(0,.03,s*.63)],.135,18).add('人件','人b',g) for s in(-1,1)]
    g.rotation_mode='QUATERNION'; g.rotation_quaternion=(Matrix.Rotation(-a,3,'X')@Matrix.Rotation(yaw,3,'Z')@Matrix.Rotation(head,3,'Y')).to_quaternion(); return g
if 'render' in ARGS:
    S.render.engine='BLENDER_EEVEE' if 'BLENDER_EEVEE' in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE_NEXT'
    try: S.eevee.use_raytracing=True; S.eevee.taa_render_samples=48
    except Exception as e: print(e)
    S.render.resolution_x,S.render.resolution_y=1800,1125; S.view_settings.view_transform='AgX'; S.view_settings.exposure=.55
    wd=bpy.data.worlds.new('w'); S.world=wd; wd.use_nodes=True; wd.node_tree.nodes['Background'].inputs[0].default_value=(.80,.86,.95,1); wd.node_tree.nodes['Background'].inputs[1].default_value=.55
    for x,z,e,s in((-2.6,-1.5,260,3),(2.6,3.2,340,4),(-2.6,7.8,260,4)):
        l=bpy.data.lights.new('l','AREA'); l.energy=e; l.size=s; l.color=(1,.97,.92); l.specular_factor=0; o=bpy.data.objects.new('l',l); COL.objects.link(o); o.location=v(x,CH-.25,z)
    cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); COL.objects.link(co); S.camera=co
    def shot(n,p,t,f,deg,hide=(),ppl=True):
        aim(deg); gs=[person(.35,4.6,deg,.5,False,.12)] if ppl else []
        for o in S.objects: o.hide_render=o.name in hide or o.name in('wall_F','ceiling')
        co.location=v(*p); co.rotation_euler=(v(*t)-v(*p)).to_track_quat('-Z','Y').to_euler(); cam.lens=f; S.render.filepath=f'{D}/預覽圖/{n}.jpg'; S.render.image_settings.file_format='JPEG'; bpy.ops.render.render(write_still=True)
        for g in gs:
            for c_ in list(g.children): bpy.data.objects.remove(c_)
            bpy.data.objects.remove(g)
    sel=[a_ for a_ in ARGS if a_ in '1234'] or list('1234')
    if '1' in sel: shot('01_整台',(-8.6,4.9,-6.6),(-.1,1.25,3.0),30,14,('wall_L',))
    if '2' in sel: shot('02_從坡頂看鏡子',(1.7,4.75,9.6),(-.1,1.1,-.6),24,14)
    if '3' in sel: shot('03_構造',(-7.6,2.7,9.8),(-.1,.95,4.4),30,20,('skirt','wall_L','wall_back','kick','rail_glass','strips','backwall','backwall_sign'),False)
    if '4' in sel: shot('04_扶桿與雪毯',(-1.9,2.35,-1.0),(.5,1.25,4.6),24,12)
aim(14); bpy.context.preferences.filepaths.save_version=0
bpy.ops.file.pack_all(); bpy.ops.wm.save_as_mainfile(filepath=D+'/室內滑雪機.blend')
