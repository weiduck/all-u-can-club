# 三張貼圖：雪毯（可無限接）、後牆字板、場館壁畫。全部自己算，沒有用業者的圖或標誌。
import os, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'貼圖'); rng=np.random.default_rng(7)
F='/System/Library/Fonts/Hiragino Sans GB.ttc'
def tilenoise(h,w,cy,cx):
    g=rng.random((cy,cx)); y=np.arange(h)/h*cy; x=np.arange(w)/w*cx
    y0=y.astype(int);x0=x.astype(int);fy=(y-y0)[:,None];fx=(x-x0)[None];fy=fy*fy*(3-2*fy);fx=fx*fx*(3-2*fx)
    a=g[y0%cy][:,x0%cx];b=g[y0%cy][:,(x0+1)%cx];c=g[(y0+1)%cy][:,x0%cx];d=g[(y0+1)%cy][:,(x0+1)%cx]
    return (a*(1-fx)+b*fx)*(1-fy)+(c*(1-fx)+d*fx)*fy
# 雪毯：5 m 寬 × 一圈的 1/4（4.064 m）。毛束排成列＋大塊濕痕＋一條橫的接縫
W,H=1024,832
y,x=np.mgrid[0:H,0:W]
tuft=0.5+0.5*np.cos(2*np.pi*x*128/W)*np.cos(2*np.pi*y*104/H)
v=228+10*tuft+10*(tilenoise(H,W,208,256)-0.5)+16*(tilenoise(H,W,5,6)-0.5)+10*(tilenoise(H,W,16,3)-0.5)
band=np.exp(-((y-H*0.5)/26.0)**2); v-=20*band
v-=16*np.exp(-((y-H*0.5)/2.2)**2)
rgb=np.stack([v-1,v+1,v+4],-1).clip(0,255).astype('uint8')
Image.fromarray(rgb).save(f'{D}/雪毯.jpg',quality=80)
# 後牆字板 6.6 × 1.15 m
im=Image.new('RGB',(1320,230),(247,249,252)); d=ImageDraw.Draw(im)
d.polygon([(0,230),(0,150),(120,92),(210,140),(330,60),(470,160),(560,118),(700,230)],fill=(221,232,244))
d.polygon([(1320,230),(1320,120),(1230,84),(1120,150),(1010,104),(880,230)],fill=(221,232,244))
f=ImageFont.truetype(F,96,index=1 if True else 0); d.text((660,96),'一路滑到掛',font=f,fill=(240,106,29),anchor='mm')
f2=ImageFont.truetype(F,34); d.text((660,184),'ALL YOU CAN RUN',font=f2,fill=(16,36,62),anchor='mm')
im.save(f'{D}/後牆.jpg',quality=86)
# 壁畫 13 × 5.3 m：天空、三層雪山、樹林
W,H=1600,652; sky=np.zeros((H,W,3)); t=np.linspace(0,1,H)[:,None]
sky[:]=(np.array([96,158,214])*(1-t)+np.array([240,226,214])*t)[:,None,:]
cl=(tilenoise(H,W,6,9)*0.6+tilenoise(H,W,14,22)*0.4); m=((cl-0.52)*4).clip(0,0.75)[...,None]*(1-t[...,None]*0.6); sky=sky*(1-m)+np.array([255,252,248])*m
im=Image.fromarray(sky.clip(0,255).astype('uint8')); px=np.array(im).astype(float)
def ridge(base,amp,seed):
    r=np.random.default_rng(seed); xs=np.arange(W); h=np.zeros(W)
    for o in range(1,8):
        n=int(3*2**o); p=r.random(n+1); h+=np.interp(xs/W*n,np.arange(n+1),p)*amp/1.75**o
    return base-h
for base,amp,seed,snow,rock in[(430,300,3,(232,240,250),(142,166,196)),(520,250,11,(246,249,253),(112,140,176)),(590,150,23,(250,252,255),(150,176,206))]:
    r=ridge(base,amp,seed); yy=np.arange(H)[:,None]; mask=yy>r[None]
    dep=(yy-r[None]); N1=tilenoise(H,W,9,46); N2=tilenoise(H,W,26,120); X=np.arange(W)[None]; di=dep.clip(0,H-1).astype(int)
    n=N1[di,((X+dep*0.75)%W).astype(int)]*0.62+N2[di,((X-dep*0.5)%W).astype(int)]*0.38
    sn=(n-dep/900+0.02)>0.40
    col=np.where(sn[...,None],np.array(snow),np.array(rock)); px=np.where(mask[...,None],col,px)
im=Image.fromarray(px.clip(0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.1)); d=ImageDraw.Draw(im); r=np.random.default_rng(5)
for i in range(420):
    X=r.integers(0,W); k=r.random(); Y=int(560+k*95); s=int(26+k*44); c=(int(38+20*k),int(72+22*k),int(84+14*k))
    for q in range(4): w=s*0.10*(q+1.3); yy=Y-s+q*s*0.24; d.polygon([(X,yy-s*0.16),(X-w,yy+s*0.24),(X+w,yy+s*0.24)],fill=c)
im.save(f'{D}/壁畫.jpg',quality=80)
