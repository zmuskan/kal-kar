# Makes the closed and turned eyes for each face by gently warping the existing pictures.
# Run: python3 prototype/make-eyes.py
import os
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'make-layers.py')).read().split('H,W=base')[0])
H,W=base.shape[:2]
EY={'neutral':[(812,315),(962,281)],'eyebrow':[(832,311),(974,264)],'sarcastic':[(817,314),(967,283)],'disappointed':[(812,324),(966,286)],'scolding':[(812,341),(967,302)],'proud':[(814,300),(964,266)]}
yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
def bump(cx,cy,rx,ry,ang):
    a=np.deg2rad(ang);dx,dy=xx-cx,yy-cy;u=(dx*np.cos(a)+dy*np.sin(a))/rx;v=(-dx*np.sin(a)+dy*np.cos(a))/ry
    return np.clip(1.25-np.sqrt(u*u+v*v)*1.25,0,1)
sm=lambda t:t*t*(3-2*t)
rects={};view=[]
def save(name,im,f,rx,ry,img):
    m=np.zeros((H,W),np.float32)
    for c in EY[f]: m=np.maximum(m,np.clip(bump(c[0],c[1]-1,rx,ry,-12)*2.2,0,1))
    m=cv2.GaussianBlur(m,(0,0),2);ys,xs=np.where(m>.01);x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1
    Image.fromarray(np.dstack([im,(m*255).astype(np.uint8)])[y0:y1,x0:x1]).save(OUT+f'{name}.webp',quality=88,method=6);rects[name]=[int(x0),int(y0),int(x1-x0),int(y1-y0)]
    out=(img*(1-m[...,None])+im*m[...,None]).astype(np.uint8);return out
crop=lambda i,f:cv2.resize(i[EY[f][0][1]-70:EY[f][0][1]+50,740:1030],None,fx=2,fy=2)
for f in EY:
    im=comp(f);row=[crop(im,f)]
    mk=np.zeros((H,W),np.uint8)
    for (cx,cy) in EY[f]: cv2.ellipse(mk,(int(cx+3),int(cy)),(36,14),-12,0,360,255,-1)
    fl=cv2.inpaint(im,mk,4,cv2.INPAINT_TELEA);fl=cv2.GaussianBlur(fl,(0,0),2.2).astype(np.float32)
    grain=im.astype(np.float32)-cv2.GaussianBlur(im,(0,0),2.5).astype(np.float32);grain=np.roll(grain,-34,0)  # skin texture from the cheek just below
    for (cx,cy) in EY[f]: # the lid is round: lit on top, darker towards the lashes
        t=np.clip((yy-(cy-12-.21*(xx-cx)))/24,0,1);w=sm(bump(cx+3,cy,40,18,-12))[...,None];fl*=1+w*(.10-.26*t[...,None])
    k=cv2.GaussianBlur(mk.astype(np.float32)/255,(0,0),2.5)[...,None];bl=im*(1-k)+(fl+grain*.5)*k
    for (cx,cy) in EY[f]:
        a=np.deg2rad(-12);dx=xx-cx-3;u=dx/33;line=cy+7+np.tan(a)*dx-7*u*u
        l=np.exp(-((yy-line)/1.7)**2)*np.clip(1.1-u*u,0,1);bl=bl*(1-.7*l[...,None])
    row.append(crop(save(f+'-blink',bl.clip(0,255).astype(np.uint8),f,46,27,im),f))
    d={'eyebrow':8,'scolding':-6,'neutral':-6}.get(f)
    if d:
        mx=xx.copy()
        for (cx,cy) in EY[f]: mx-=d*sm(np.clip(bump(cx+d/2,cy,24,17,-12)*1.6,0,1))
        lk=cv2.remap(im,mx,yy,cv2.INTER_CUBIC);row.append(crop(save(f+'-look',lk,f,34,17,im),f))
    else: row.append(row[0]*0)
    view.append(np.hstack(row))
json.dump(rects,open(OUT+'eyes.json','w'));print(rects)
if len(__import__('sys').argv)>1: Image.fromarray(np.vstack(view)).save(__import__('sys').argv[1]) # a sheet to look at
