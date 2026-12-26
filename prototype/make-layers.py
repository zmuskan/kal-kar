# Cuts Aunty out of her room and fills the wall behind her, from public/aunty. The originals are only read.
# Needs opencv-python-headless and Pillow. Run: python3 prototype/make-layers.py
import cv2,numpy as np,json,os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
P=ROOT+'/public/aunty/';OUT=ROOT+'/public/next/art/';F=json.load(open(P+'faces.json'))
rd=lambda n:np.array(Image.open(P+n+'.webp').convert('RGBA'))
base=rd('neutral')[...,:3]
def comp(n):
    c=base.copy()
    if n!='neutral':
        x,y,w,h=F[n];l=rd(n)[:h,:w];a=l[...,3:]/255.;c[y:y+h,x:x+w]=c[y:y+h,x:x+w]*(1-a)+l[...,:3]*a
    return c
H,W=base.shape[:2]
def matte(im):
    s=.5;sm=cv2.resize(im,None,fx=s,fy=s,interpolation=cv2.INTER_AREA);h,w=sm.shape[:2]
    gc=np.full((h,w),cv2.GC_BGD,np.uint8)
    p=lambda pts:np.int32(np.array(pts)*s)
    cv2.fillPoly(gc,[p([(540,-5),(1180,-5),(1190,420),(1330,500),(1470,941),(290,941),(340,700),(520,480),(560,400)])],int(cv2.GC_PR_FGD))
    cv2.fillPoly(gc,[p([(640,60),(1080,60),(1090,330),(1040,480),(1230,540),(1370,941),(400,941),(460,640),(720,500),(640,330)])],int(cv2.GC_FGD))
    cv2.setRNGSeed(1);cv2.grabCut(cv2.cvtColor(sm,cv2.COLOR_RGB2BGR),gc,None,np.zeros((1,65)),np.zeros((1,65)),5,cv2.GC_INIT_WITH_MASK)
    m=((gc==1)|(gc==3)).astype(np.uint8);n,l,st,_=cv2.connectedComponentsWithStats(m);m=(l==1+st[1:,4].argmax()).astype(np.uint8)
    m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8))
    return m
names=['neutral','eyebrow','sarcastic','disappointed','scolding','laughing','proud']
u=np.maximum.reduce([matte(comp(n)) for n in names])
soft=cv2.GaussianBlur(cv2.dilate(u,np.ones((5,5),np.uint8)).astype(np.float32),(0,0),3)
A=(cv2.resize(soft,(W,H))*255).astype(np.uint8)
Image.fromarray(np.dstack([np.zeros((H//2,W//2,3),np.uint8),cv2.resize(A,(W//2,H//2))])).save(OUT+'her-mask.webp',quality=80)
hole=cv2.dilate(u,np.ones((23,23),np.uint8))
q=cv2.resize(base,(W//4,H//4),interpolation=cv2.INTER_AREA);hq=cv2.dilate(cv2.resize(hole,(W//4,H//4),interpolation=cv2.INTER_NEAREST),np.ones((5,5),np.uint8))
fill=cv2.inpaint(q,hq,9,cv2.INPAINT_TELEA);fill=cv2.GaussianBlur(fill,(0,0),2)
fill=cv2.resize(fill,(W,H),interpolation=cv2.INTER_CUBIC)
hm=cv2.GaussianBlur(cv2.resize(cv2.dilate(hole,np.ones((5,5),np.uint8)).astype(np.float32),(W,H)),(0,0),5)[...,None]
plate=(base*(1-hm)+fill*hm).astype(np.uint8)
Image.fromarray(plate).save(OUT+'room.webp',quality=82,method=6)
b=cv2.resize(cv2.GaussianBlur(plate,(0,0),7),(W//2,H//2));Image.fromarray(b).save(OUT+'room-soft.webp',quality=75,method=6)
