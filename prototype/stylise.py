# Stylises the approved neutral picture: python3 prototype/stylise.py <neutral.webp> <out.png>
# Same Aunty, same room. Shapes are pushed a little, surfaces are painted, and the eyes are redrawn
# because they are only 17 pixels tall in the photo.
import os,sys,cv2,numpy as np
src=cv2.imread(sys.argv[1]);X0,Y0,X1,Y1=520,0,1330,941;S=2
im=src[Y0:Y1,X0:X1];h,w=im.shape[:2]
big=cv2.resize(im,None,fx=S,fy=S,interpolation=cv2.INTER_LANCZOS4)
yy,xx=np.mgrid[0:h*S,0:w*S].astype(np.float32);xx=xx/S+X0;yy=yy/S+Y0      # photo coordinates everywhere
sm=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1))
fall=lambda c,rx,ry:sm(1-np.sqrt(((xx-c[0])/rx)**2+((yy-c[1])/ry)**2))
mx,my=xx.copy(),yy.copy()
def shift(c,rx,ry,vx,vy):
    global mx,my;f=fall(c,rx,ry);mx=mx-vx*f;my=my-vy*f
def bulge(c,rx,ry,k):
    global mx,my;f=(1-1/k)*fall(c,rx,ry);mx=mx-(xx-c[0])*f;my=my-(yy-c[1])*f
# brows up and arched, rounder cheeks, fuller nose, bigger knowing smile, slightly bigger hair
shift((800,284),80,46,-1,-15);shift((968,252),80,46,2,-18)
bulge((785,392),95,80,1.16);bulge((1008,352),80,80,1.16);bulge((908,382),70,60,1.16)
shift((838,458),52,40,-9,-8);shift((985,424),50,42,10,-12);bulge((915,450),85,34,1.10)
bulge((905,120),330,190,1.06)
warp=lambda i:cv2.remap(i,(mx-X0)*S,(my-Y0)*S,cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_REPLICATE)
o=warp(big)
# take the old eyes out before anything is painted
EYES=[dict(a=(773,325),b=(849,320),up=16,lo=6,peak=.52,iris=(812,314.5)),dict(a=(931,298),b=(1005,278),up=15,lo=6,peak=.5,iris=(967,281.5))]
hole=np.zeros(o.shape[:2],np.uint8)
for e in EYES:
    c=((e['a'][0]+e['b'][0])/2,(e['a'][1]+e['b'][1])/2);ang=np.degrees(np.arctan2(e['b'][1]-e['a'][1],e['b'][0]-e['a'][0]))
    cv2.ellipse(hole,(int((c[0]-X0)*S),int((c[1]-3-Y0)*S)),(43*S,15*S),ang,0,360,255,-1)
q=cv2.resize(o,(w,h),interpolation=cv2.INTER_AREA);hq=cv2.resize(hole,(w,h),interpolation=cv2.INTER_NEAREST)
q=cv2.inpaint(q,hq,5,cv2.INPAINT_TELEA);fill=cv2.resize(cv2.GaussianBlur(q,(0,0),2.5),(w*S,h*S),interpolation=cv2.INTER_CUBIC)
k=cv2.GaussianBlur(hole.astype(np.float32)/255,(0,0),3)[...,None];o=(o*(1-k)+fill*k).astype(np.uint8)
def kuwahara(a,r):                       # brush strokes: each point takes the calmest of eight neighbouring sectors
    f=a.astype(np.float32);g=cv2.cvtColor(a,cv2.COLOR_BGR2GRAY).astype(np.float32)
    y,x=np.mgrid[-r:r+1,-r:r+1].astype(np.float32);d=np.hypot(x,y);t=np.arctan2(y,x);num=0;den=0
    for i in range(8):
        dt=np.angle(np.exp(1j*(t-i*np.pi/4)));kr=np.exp(-(dt/.42)**2)*np.exp(-(d/(r*.6))**2)*(d<=r);kr=(kr/kr.sum()).astype(np.float32)
        m=cv2.filter2D(f,-1,kr);v=cv2.filter2D(g*g,-1,kr)-cv2.filter2D(g,-1,kr)**2
        wgt=1/(1+np.maximum(v,0)/18)**4;num=num+m*wgt[...,None];den=den+wgt
    return num/den[...,None]
ycc=cv2.cvtColor(cv2.GaussianBlur(o,(0,0),4),cv2.COLOR_BGR2YCrCb)
skin=((ycc[...,1]>140)&(ycc[...,2]<128)&(ycc[...,0]>45)&(ycc[...,0]<205)).astype(np.uint8)
skin=cv2.GaussianBlur(cv2.morphologyEx(skin,cv2.MORPH_CLOSE,np.ones((41,41))).astype(np.float32),(0,0),8)[...,None]
G=lambda a,s:cv2.GaussianBlur(a.astype(np.float32),(0,0),s)
f=o.astype(np.float32)
paint=kuwahara(o,9);folds=G(f,3)-G(f,20)      # her wrinkles are who she is: put the folds back, leave the pores out
face=paint*.8+G(paint,5)*.2+folds*.5+(G(f,1.4)-G(f,4))*.45*np.maximum(fall((770,345),70,60),fall((1012,305),60,60))[...,None]
hair=kuwahara(o,5);hair=hair+(G(hair,1.2)-G(hair,7))*.55
res=face*skin+hair*(1-skin)
L=cv2.cvtColor(res.clip(0,255).astype(np.uint8),cv2.COLOR_BGR2LAB).astype(np.float32)
l=cv2.resize(L[...,0],(w//2,h//2));form=cv2.resize(G(l,11)-G(l,45),(w*S,h*S))
L[...,0]=(L[...,0]+form*.30*skin[...,0]-128)*1.05+130
L[...,1]=128+(L[...,1]-128)*1.07;L[...,2]=128+(L[...,2]-128)*1.10
res=cv2.cvtColor(L.clip(0,255).astype(np.uint8),cv2.COLOR_LAB2BGR).astype(np.float32)
for c,a in(((792,273),-14),((968,238),-17)):
    d=np.deg2rad(a);p=(xx-c[0])*np.cos(d)+(yy-c[1])*np.sin(d);q2=-(xx-c[0])*np.sin(d)+(yy-c[1])*np.cos(d)+.006*(p*p);b=np.exp(-(p/38)**4-(q2/8)**2)
    res*=(1-.34*b)[...,None]
gem=np.zeros_like(xx)
for c,a in(((701,422),20),((1060,350),20),((874,389),9)):gem=np.maximum(gem,sm(fall(c,a*1.5,a*1.5)*1.8))
gem=gem[...,None];res=res*(1-gem)+np.clip(f+(f-G(f,3))*.5,0,255)*gem   # jewellery stays sharp
def lay(col,a):
    global res;a=np.clip(a,0,1)[...,None];res=res*(1-a)+(col if isinstance(col,np.ndarray) else np.float32(col))*a
st=lambda e0,e1,x:sm((x-e0)/(e1-e0))
for e in EYES:
    ax,ay=e['a'];dx,dy=e['b'][0]-ax,e['b'][1]-ay;n=np.hypot(dx,dy);ux,uy=dx/n,dy/n
    u=((xx-ax)*ux+(yy-ay)*uy)/n;v=-(xx-ax)*uy+(yy-ay)*ux;uu=np.clip(u,0,1)
    p=e['peak'];ex=np.log(.5)/np.log(p);arc=lambda t:np.sin(np.pi*np.clip(t,0,1)**ex)**.8
    top=-e['up']*arc(uu);low=e['lo']*np.sin(np.pi*uu)**.9
    far=np.maximum(np.maximum(-u,u-1),0)*n
    inside=st(-.8,.8,v-top)*st(-.8,.8,low-v)*(far<=0)
    lay((38,62,120),.42*np.exp(-((v-top+3)/8)**2)*np.exp(-(far/5)**2)*(v<top+4))      # soft shade of the socket
    white=np.dstack([np.full_like(u,c) for c in (158,174,204)]).astype(np.float32)
    shade=(1-.55*np.exp(-np.maximum(v-top,0)/5))*(1-.5*np.abs(2*uu-1)**2);lay(white*shade[...,None],inside)
    ix,iy=e['iris'];R=14;r=np.hypot(xx-ix,yy-iy)/R;t=np.arctan2(yy-iy,xx-ix)
    glow=np.exp(-(((xx-ix)/10)**2+((yy-iy-6)/6)**2));fib=.5+.5*np.sin(t*23+np.sin(t*7)*2)
    c0=np.float32([12,20,38]);c1=np.float32([26,60,112]);iris=c0+(c1-c0)*(glow*(.72+.28*fib))[...,None]
    iris*=(1-.6*st(.78,1,r))[...,None]*(1-.45*np.exp(-np.maximum(v-top,0)/5))[...,None]
    lay(iris,st(1.03,.95,r)*inside);lay((8,10,14),st(.50,.42,r)*inside)
    lay((240,246,252),st(1.1,.6,np.hypot(xx-ix+4.5,yy-iy+3)/3.1)*inside);lay((215,225,235),.7*st(1.1,.6,np.hypot(xx-ix-6,yy-iy-4)/1.8)*inside)
    th=1.2+1.9*np.sin(np.pi*uu)**.7;lay((18,24,42),.93*st(th+.9,th-.9,np.abs(v-top+th*.5))*np.exp(-(far/2.5)**2))   # lashes
    lay((40,52,92),.75*np.exp(-((v-low-.6)/1.3)**2)*np.exp(-(far/3)**2))                                         # lower lid
    lay((120,160,214),.35*np.exp(-((v-low-3.6)/1.8)**2)*(far<=0)*np.sin(np.pi*uu))
    lay((36,52,98),.7*np.exp(-((v-top+7-2*np.abs(2*uu-1))/1.5)**2)*np.sin(np.pi*np.clip(uu,.0,1))**.5*(far<=0)) # crease
res=cv2.resize(res.clip(0,255).astype(np.uint8),(w,h),interpolation=cv2.INTER_AREA).astype(np.float32)
# only she changes: the mask that already cuts her out of the room, warped the same way
m0=cv2.imread(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../public/next/art/her-mask.webp'),cv2.IMREAD_UNCHANGED);m0=(m0[...,3] if m0.ndim==3 and m0.shape[2]==4 else cv2.cvtColor(m0,cv2.COLOR_BGR2GRAY))
m0=cv2.resize(m0,(src.shape[1],src.shape[0]))[Y0:Y1,X0:X1]
m=cv2.resize(warp(cv2.resize(m0,None,fx=S,fy=S)),(w,h),interpolation=cv2.INTER_AREA).astype(np.float32)/255;m=np.maximum(m,m0/255.)
r=np.clip(np.minimum(np.arange(w),w-1-np.arange(w))/25,0,1)[None];m=(np.clip((cv2.GaussianBlur(m.astype(np.float32),(0,0),1.5)-.22)/.7,0,1)*r)[...,None]
fin=src.copy();fin[Y0:Y1,X0:X1]=(im*(1-m)+res*m).clip(0,255).astype(np.uint8);cv2.imwrite(sys.argv[2],fin)
