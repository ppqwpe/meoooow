"""Builds every wearable + the room as palette-indexed PS1 meshes -> data.js"""
import os,sys,math,json,base64,numpy as np
HERE=os.path.dirname(os.path.abspath(__file__))
if len(sys.argv)<2:      # no argument: build every character and merge them into data.js
    import subprocess
    parts=[]
    for who in 'abc': subprocess.check_call([sys.executable,os.path.abspath(__file__),who]); f=os.path.join(HERE,f'part_{who}.json'); parts.append(json.load(open(f))); os.remove(f)
    for q in parts[1:]: parts[0]['mesh'].update(q['mesh'])
    for n in ('face','skin'): parts[0][n]={w:q[n] for w,q in zip('abc',parts)}
    s='window.DRESS='+json.dumps(parts[0],separators=(',',':'))+';'; open(os.path.join(HERE,'..','data.js'),'w',encoding='utf-8').write(s); print(len(s)//1024,'KB',len(parts[0]['mesh']),'meshes'); sys.exit()
WHO=sys.argv[1]; sys.argv=['char.py',WHO]; HO=dict(a=0,b=11,c=17)[WHO]     # hats sit further out on the fuller hair
src=open(os.path.join(HERE,'char.py'),encoding='utf-8').read()
i0=src.index("# ------------------------------------------------------------------ BODY"); i1=src.index("# ------------------------------------------------------------------ TEXTURES"); i2=src.index("BT=np.zeros((256,256,3))")
head=src[:i0].replace("# hair shell ---","MARK={'hair':len(hd.f)}\n# hair shell ---").replace("tuft=[(-44","MARK['tuft']=len(hd.f)\ntuft=[(-44").replace("# neck\ndef ring","MARK['neck']=len(hd.f)\n# neck\ndef ring")
tex=src[i1:i2].replace("Image.fromarray(H.clip(0,255).astype(np.uint8)).save(OUT+'head_tex.png')","")
head=head.replace('import bpy,os,sys','import sys').replace("; os.makedirs(OUT,exist_ok=True); os.makedirs('out/render',exist_ok=True)",'').replace('from mathutils import Vector,Matrix','')
class Vector(np.ndarray):   # just enough of mathutils to build the head without Blender
    def __new__(c,v): return np.asarray(v,float).view(c)
    def cross(a,b): return np.cross(a,b).view(Vector)
    def dot(a,b): return float(np.dot(np.asarray(a),np.asarray(b)))
exec(head); exec(tex)
def bz(z): return float(np.interp(z,[0,.93,1.39,1.46,1.6],[0,1.005,1.415,1.478,1.6]))
BONES=['hips','spine','neck','head','upper.R','fore.R','hand.R','thigh.R','shin.R','foot.R','upper.L','fore.L','hand.L','thigh.L','shin.L','foot.L','doorL','doorR','skirt.L','skirt.R','hood']
def J(x,y,z): return [x,y,bz(z)]
JO={'hips':(J(0,0,.95),-1),'spine':(J(0,0,1.12),0),'neck':(J(0,.03,1.41),1),'head':(J(0,.02,1.49),2)}
for sg,sd in ((-1,'R'),(1,'L')):
    o=4 if sd=='R' else 10
    JO['upper.'+sd]=(J(sg*.165,.012,1.385),1);JO['fore.'+sd]=(J(sg*.238,.006,1.07),o);JO['hand.'+sd]=(J(sg*.256,-.034,.875),o+1)
    JO['thigh.'+sd]=(J(sg*.085,0,.93),0);JO['shin.'+sd]=(J(sg*.105,0,.445),o+3);JO['foot.'+sd]=(J(sg*.117,.012,.08),o+4)
DX=(-1.34,-.30); DY=.56
JO['skirt.L']=(JO['thigh.L'][0],0);JO['skirt.R']=(JO['thigh.R'][0],0);JO['hood']=(JO['spine'][0],1)
JO['doorL']=([DX[0],DY,0],-1);JO['doorR']=([DX[1],DY,0],-1)
# ---------------------------------------------------------------- palettes: sentinels M (main) and X (accent) are recoloured live
M=[np.array((1,0,i),float) for i in range(5)]; X=[np.array((2,0,i),float) for i in range(5)]; HAIR=[np.array((3,0,i),float) for i in range(5)]
fx=lambda *h:[np.array([int(c[j:j+2],16) for j in (0,2,4)],float) for c in h]
WHT=fx('707688','9297a6','b4b7c0','d2d3d6','f0efe8'); BLK=fx('101015','1c1c23','2a2a33','3c3c48','5a5a68'); SKN=[np.array((4,0,i),float) for i in range(5)]
GLD=fx('6b430e','9a661a','cc9226','ecbd45','fbe48c'); WOD=fx('4a2a1c','6e412a','96603c','b98052','d8a673'); RED=fx('5c1420','8a1e2c','ba2c38','dc4a4c','f07c72'); GRN=fx('1c3a26','2b5836','437c48','6aa35e','98c67e'); PNK=fx('8c3a58','b9587a','e0809c','f5a8bb','ffd0d8'); SKY=fx('4a86b8','6aa8d4','92c8ea','b8e0f4','dcf2fa'); CRM=fx('a08a6c','c0aa88','dcc8a6','efe0c2','fbf3de')
def T(P,t): return P[int(np.clip(round(t),0,4))]
class G:
    def __init__(s,W=128,H=96): s.W,s.H=W,H; s.v=[];s.g=[];s.f=[];s.uv=[];s.t=np.zeros((H,W,3)); s.raw=set()
    def add(s,p,g,raw=False):
        s.v.append((float(p[0]),float(p[1]),float(p[2]) if raw else bz(p[2]))); s.g.append(g); return len(s.v)-1
    def face(s,i,uv): s.f.append(list(i)); s.uv.append([(u/s.W,w/s.H) for u,w in uv])
    def ring(s,c,rx,ry,g,n=8,sup=1.,raw=False):
        r=[]
        for k in range(n):
            a=2*math.pi*k/n; x=math.sin(a);y=-math.cos(a); x=math.copysign(abs(x)**sup,x);y=math.copysign(abs(y)**sup,y)
            r.append(s.add((c[0]+x*rx,c[1]+y*(ry[0] if y<0 else ry[1]) if isinstance(ry,tuple) else c[1]+y*ry,c[2]),g,raw))
        return r
    def tube(s,rs,vs,u0,u1,skip=()):
        n=len(rs[0])
        for i in range(len(rs)-1):
            for k in range(n):
                if k in skip: continue
                k2=(k+1)%n; ua=u0+(u1-u0)*k/n; ub=u0+(u1-u0)*(k+1)/n; s.face([rs[i][k],rs[i+1][k],rs[i+1][k2],rs[i][k2]],[(ua,vs[i]),(ua,vs[i+1]),(ub,vs[i+1]),(ub,vs[i])])
    def cap(s,r,c,g,uv,raw=False):
        m=s.add(c,g,raw); n=len(r)
        for k in range(n): s.face([r[k],r[(k+1)%n],m],[uv]*3)
    def box(s,a,b,g,uv,raw=True):   # uv: dict or single rect (x0,y0,x1,y1); faces F B L R T D
        x0,y0,z0=a;x1,y1,z1=b; P=[(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)]
        for n_,q in dict(F=(0,1,5,4),R=(1,2,6,5),B=(2,3,7,6),L=(3,0,4,7),T=(4,5,6,7),D=(3,2,1,0)).items():
            r=uv.get(n_,uv.get('*')) if isinstance(uv,dict) else uv
            if r is None: continue
            e=.08 if r[2]>r[0] else -.08; s.face([s.add(P[i],g,raw) for i in q],[(r[0]+e,r[3]-.08),(r[2]-e,r[3]-.08),(r[2]-e,r[1]+.08),(r[0]+e,r[1]+.08)])
    def paint(s,x0,y0,w,h,fn):
        for j in range(h):
            for i in range(w):
                c=fn(i,j)
                if c is not None: s.t[y0+j,x0+i]=c
CUR={}
def folds(st,a,b):
    t=0
    for x0,y0,x1,y1,wd,am in st:
        r,q=seg(a,b,x0,y0,x1,y1); w=wd*(1-.6*q)
        if r<w: t+=am*(1-.35*q)
        elif am<0 and r<w+1.5 and a*(y1-y0)-b*(x1-x0)<x0*(y1-y0)-y0*(x1-x0): t+=.7
    return t
FF=[(5,12,20,22,2.5,-1.1),(4,18,17,32,2,-1.),(51,12,36,21,2.5,-1.2),(52,19,40,33,2,-1.),(7,48,27,42,2,-1.),(49,46,30,52,2,-1.),(15,56,10,41,2,-.9),(42,57,46,42,2,-.9),(2,30,6,58,3,-.8),(54,30,50,58,3,-1.)]
FB=[(7,11,23,17,2.5,-1.),(49,11,33,17,2.5,-1.),(10,50,24,44,2,-.9),(46,50,32,43,2,-.9)]
FS=[(2,3,7,17,1.6,-1.),(13,2,10,15,1.6,-1.),(4,20,12,25,1.6,-1.),(12,24,5,30,1.4,-.8)]
TOR=[((0,.03,1.452),.078,(.066,.058),'spine'),((0,.022,1.428),.122,(.086,.078),'spine'),((0,.014,1.39),.172,(.100,.096),'spine'),((0,.006,1.31),.178,(.118,.106),'spine'),((0,0,1.20),.166,(.118,.100),'spine'),((0,-.002,1.08),.168,(.120,.104),'hips'),((0,0,.93),.180,(.124,.116),'hips')]
ARM=[(.128,.014,1.418,.036,.05),(.168,.012,1.385,.054,.066),(.196,.01,1.31,.056,.066),(.222,.007,1.19,.056,.062),(.236,.006,1.09,.048,.052),(.241,.002,1.03,.049,.053),(.249,-.014,.95,.046,.050),(.256,-.033,.878,.038,.042)]
def garment(pat,fit=0,hem=.93,sleeve='long',sfit=0,slv=None,gap=(),n=12,W=128,H=96,base=2.9,cuff=True,collar=None,hood=False,neck=0,ff=FF,fb=FB,puff=0):
    """pat(part,a,b)->(ramp,tone offset) ; part F/B (56x60) or S (16x32)"""
    o=G(W,H); rows=[]
    for c,rx,ry,g_ in TOR:
        k=0 if c[2]>1.44 else (.5 if c[2]>1.41 else 1); rows.append([c,rx+fit*k,(ry[0]+fit*.8*k,ry[1]+fit*.8*k),g_])
    rows[-1][0]=(0,0,hem) if hem>=.90 else rows[-1][0]
    if hem<.90:
        for z,e in ((.78,.024),(.64,.046),(.50,.058),(hem,.064)):
            if z>=hem: rows.append([(0,0,z),.180+fit+e,(.132+fit+e,.124+fit+e),'hips'])
    if puff:
        nr=[]
        for i,r in enumerate(rows):
            nr.append(r)
            if 1<=i<len(rows)-1:
                q=rows[i+1]; nr.append([tuple((np.array(r[0])+np.array(q[0]))/2),max(r[1],q[1])+puff,(max(r[2][0],q[2][0])+puff,max(r[2][1],q[2][1])+puff),r[3]])
        rows=nr
    zt=1.475; zb=rows[-1][0][2]; wm=max(r[1] for r in rows)+.002
    if fit>.018: rows[0][1]+=.014; rows[0][2]=tuple(v+.014 for v in rows[0][2])
    rs=[o.ring(c,rx,ry,g_,n,.86) for c,rx,ry,g_ in rows]
    for r_,row in zip(rs,rows):         # coat tails swing with the legs
        if row[0][2]<.86:
            for q in r_: o.g[q]='skirt.L' if o.v[q][0]>.03 else 'skirt.R' if o.v[q][0]<-.03 else 'hips'
    CUR['s']=[(zt-r[0][2])/(zt-zb)*60 for r in rows][1::2] if puff else []
    for i in range(len(rs)-1):
        for k in range(n):
            if k in gap: continue
            k2=(k+1)%n; am=(k+.5)/n; fr=am<.25 or am>.75; zz=lambda q:rows[i][0][2] if q in rs[i] else rows[i+1][0][2]
            f=[rs[i][k],rs[i+1][k],rs[i+1][k2],rs[i][k2]]
            o.face(f,[((28+o.v[q][0]/wm*27.6) if fr else 84-o.v[q][0]/wm*27.6,np.clip((zt-zz(q))/(zt-zb)*60,.3,59.7)) for q in f])
    o.paint(0,0,56,60,lambda i,j:(lambda r:T(r[0],base+r[1]+(folds(ff,i,j) if len(r)<3 else 0)))(pat('F',i,j)))
    o.paint(56,0,56,60,lambda i,j:(lambda r:T(r[0],base-.1+r[1]+(folds(fb,i,j) if len(r)<3 else 0)))(pat('B',i,j)))
    if sleeve:
        L=ARM[:4] if sleeve=='short' else ARM
        for sg,sd in ((-1,'R'),(1,'L')):
            rr=[]
            for q,(x,y,z,rx,ry) in enumerate(L):
                e=sfit*(0 if q==0 else 1)+(.012 if sleeve=='short' and q==3 else 0)
                rr.append(o.ring((sg*(x+sfit*.4),y,z),rx+e,ry+e,('upper.' if z>1.07 else 'fore.')+sd,8))
                if puff and 1<=q<len(L)-1:
                    p_=L[q+1]; rr.append(o.ring((sg*((x+p_[0])/2+sfit*.4),(y+p_[1])/2,(z+p_[2])/2),max(rx,p_[3])+sfit+puff*.8,max(ry,p_[4])+sfit+puff*.8,('upper.' if (z+p_[2])/2>1.07 else 'fore.')+sd,8))
            o.tube(rr,list(np.linspace(60.4,91.6,len(rr))),.3,15.7)
            l=L[-1]; inn=o.ring((sg*(l[0]+sfit*.4-.002),l[1],l[2]+.03),l[3]*.8,l[4]*.8,('upper.' if sleeve=='short' else 'fore.')+sd,8); o.tube([rr[-1],inn],[93,94],.3,15.7)
        o.paint(0,60,16,32,lambda i,j:(lambda r:T(r[0],base+r[1]+(folds(FS,i,j) if len(r)<3 else 0)))(pat('S',i,j)))
        o.paint(0,92,16,4,lambda i,j:T(pat('S',i,29)[0],0))
    c,rx,ry,g_=rows[-1]; inn=o.ring((0,0,c[2]+.035),rx*.93,(ry[0]*.93,ry[1]*.93),g_,n,.86)
    if c[2]<.86:
        for q in inn: o.g[q]='skirt.L' if o.v[q][0]>.03 else 'skirt.R' if o.v[q][0]<-.03 else 'hips'
    o.tube([rs[-1],inn],[93,94],1,15,gap)
    if collar:      # fold-over collar
        a=o.ring((0,.024,1.455),.080,.070,'neck',n,.95); b=o.ring((0,.026,1.490),.072,.066,'neck',n,.95); d=o.ring((0,.018,1.432),.108,(.098,.080),'spine',n,.95)
        gp=gap or (0,n-1) if collar=='open' else gap; o.tube([a,b],[62,66],18,40,gp); o.tube([b,d],[62,70],18,40,gap)
        o.paint(16,60,26,12,lambda i,j:T(pat('C',i,j)[0],3.6-(j<3)*1.2-(j>8)*.8))
    if neck:        # turtle / stand collar
        k_=.016 if fit>.018 else 0; a=o.ring((0,.024,1.44),.086+k_,.078+k_,'spine',n,.95);b=o.ring((0,.024,1.47),.078+k_,.072+k_,'neck',n,.95); d=o.ring((0,.020,1.47+neck),.070+k_,.068+k_,'neck',n,.95); e=o.ring((0,.022,1.45+neck),.060+k_,.060+k_,'neck',n,.95)
        o.tube([a,b,d,e],[60.5,64,70,71.5],18,40,gap); o.paint(16,60,26,12,lambda i,j:T(pat('C',i,j)[0],3-(j in(3,7))*1.1-(j>10)*2+(1 if i%3==0 and neck<.05 else 0)))
    if hood:        # soft hood resting on the back
        H_=[]
        for y,z,w,h in ((-.055,1.418,.088,.020),(.00,1.448,.112,.034),(.07,1.462,.118,.05),(.125,1.425,.098,.058),(.150,1.37,.05,.03)):
            H_.append([o.add((x*w,y+dy,z+zz*h),'hood') for x,zz,dy in ((-1,-.2,0),(-.86,.7,.0),(-.5,.75 if y>.05 else .3,.012),(0,.72 if y>.05 else -.4,.02),(.5,.75 if y>.05 else .3,.012),(.86,.7,.0),(1,-.2,0))])
        for i in range(4):
            for k in range(6):
                if i<1 and k in (2,3): continue
                o.face([H_[i][k],H_[i][k+1],H_[i+1][k+1],H_[i+1][k]],[(44+k*3,61+i*3),(47+k*3,61+i*3),(47+k*3,64+i*3),(44+k*3,64+i*3)])
        o.paint(43,60,21,14,lambda i,j:T(pat('C',i,j)[0],3.4-abs(i-10)*.09-(2 if 7<i<13 and j<7 else 0)-(j>10)))
    return o
def crew(i,j,part,dep=7,skin=True):
    x=(i-27.5)/28; d=dep if part=='F' else 2.5
    if part in 'FB' and abs(x)<.45:
        y=d*math.sqrt(max(0,1-(x/.45)**2))
        if j<y-.5: return (SKN,.1,1)
        if j<y+1.5: return 'rib'
        if j<y+2.5: return 'line'
def tee(part,i,j):
    c=crew(i,j,part)
    if isinstance(c,tuple): return c
    if c=='rib': return (M,.6,1)
    if c=='line' or (part in 'FB' and j==56) or (part=='S' and j==28): return (M,-1.6,1)
    return (M,.35)
def stripe(part,i,j):
    c=crew(i,j,part,6)
    if isinstance(c,tuple): return c
    if c: return (X,0,1)
    if part=='S': return (X if j%6<3 else M,.2)
    return (X if j%7<3 and j>9 else M,.2)
def nordic(part,i,j):      # burgundy knit with two bands of pale stitches
    c=crew(i,j,part,5)
    if isinstance(c,tuple): return c
    if c or part in 'FB' and j>54 or part=='S' and j>27: return (M,-.9 if i%2 else .2,1)
    for a in ((24,38) if part!='S' else (12,20)):
        if a<=j<a+7: return (X,.9 if (i+j)%3 else -.6,1) if j-a in(0,3,6) else (GRN,-1.2 if (i+j)%2 else -.4,1)
    return (M,.4 if i%4<2 else -.35)
def hoodie(part,i,j):
    c=crew(i,j,part,6)
    if isinstance(c,tuple): return (X,-1,1)
    if part in 'FB' and j>55 or part=='S' and j>28: return (M,-.6 if i%2 else .1,1)
    if part=='F':
        if 40<=j<54 and 13+max(0,(j-46)*-.6)<i<43-max(0,(j-46)*-.6): return (M,-1.2 if j==40 or i in(14,41) else .3,1)
        if i in (23,32) and 7<j<19: return (WHT,1,1)
    return (M,.1)
def check(part,i,j):
    if part=='F' and j<10 and abs(i-27.5)<(10-j)*.75: return (WHT,.8,1)
    if part=='F' and i in(27,28): return (X if j%9==4 else M,1 if j%9==4 else -.7,1)
    a,b=i%8<3,j%8<3; t=(-1.2 if a and b else (-.5 if a or b else .5))
    if i%8==5 or j%8==5: return (X,.5)
    return (M,t)
def knit(part,i,j):
    if part in 'FB' and j>54 or part=='S' and j>27: return (M,-.9 if i%2 else .2,1)
    if part=='F':
        q=(i-27.5); w=math.sin(j*.55)*2.4
        for c0 in (-13,0,13):
            if abs(q-c0-w)<1.3: return (M,1.2,1)
            if abs(q-c0+w)<1.3: return (M,.5,1)
            if 4<abs(q-c0)<5.2: return (M,-1.3,1)
    return (M,-.1+(.5 if (i+j)%4==0 else 0))
def jersey(part,i,j):
    c=crew(i,j,part,8)
    if isinstance(c,tuple): return c
    if c: return (X,.4,1)
    D7=["11111","11111","00011","00110","00110","01100","01100"]
    if part in 'FB':
        k=2 if part=='B' else 1.4; y0=16 if part=='B' else 18; a,b=int((i-(28-2.5*k))/k) if i>=28-2.5*k else -1,int((j-y0)/k) if j>=y0 else -1
        if 0<=a<5 and 0<=b<7 and D7[b][a]=='1': return (X,.8,1)
        if i<5 or i>50: return (X,-.2)
    if part=='S' and (j>26 or i in(7,8)): return (X,.3,1)
    return (M,.2+(.35 if j%4==0 else 0))
rf=np.random.default_rng(5); FL=[(rf.uniform(0,56),rf.uniform(4,60)) for _ in range(17)]
def hawaii(part,i,j):
    if part=='F' and j<16 and abs(i-27.5)<(16-j)*.55: return (SKN,0,1)
    if part=='F' and i==28 : return (M,-1.4,1)
    for q,(x,y) in enumerate(FL):
        dx,dy=(i-x),(j-y); r=math.hypot(dx,dy); a=math.atan2(dy,dx)
        if r<1.1: return (GLD,.6,1)
        if r<2.4+1.5*math.cos(5*a+q): return ((X,.3,1) if q%3 else (WHT,1,1))
        if 4<r<6.3 and math.cos(3*a+q)>.86: return (GRN,-.3,1)
    return (M,0)
def sweat(part,i,j):
    c=crew(i,j,part,6)
    if isinstance(c,tuple): return (WHT,.8,1)
    if c or part in 'FB' and j>55 or part=='S' and j>28: return (M,-.8 if i%2 else 0,1)
    if part=='F':     # little alien face
        x,y=(i-27.5)/9.5,(j-27)/8; r=x*x*(1.0 if y<0 else 1+y*1.1)+y*y
        if r<1:
            if ((abs(x)-.42)/.24)**2+((y-.08-abs(x)*-.25)/.33)**2<1: return (BLK,-.5,1)
            return (X,.4 if r<.75 else -.8,1)
    return (M,.1)
def puffy(part,i,j):
    s=j%10 if part in 'FB' else j%6.4; h=10 if part in 'FB' else 6.4; f=s/h
    if part=='C': return (M,0)
    if part=='F' and i in (18,37): return (BLK,-1,1)
    if part in 'FB' and j>56 or part=='S' and j>29: return (M,-2,1)
    return (M,(-1.6 if f<.12 else 1.1 if f<.45 else .1 if f<.7 else -.9),1)
def longpuff(part,i,j):
    if part=='C': return (M,0)
    if part=='S': return puffy(part,i,j)
    if part=='F' and i in(18,37): return (BLK,-1,1)
    q=CUR['s']
    for a,b in zip(q,q[1:]):
        if a<=j+.5<b: f=(j+.5-a)/(b-a); return (M,-1.7 if f<.13 else 1.1 if f<.45 else .1 if f<.72 else -.9,1)
    return (M,.4 if j<q[0] else -1.8,1)
def fleece(part,i,j):
    if part=='C' or part in 'FB' and j>56 or part=='S' and j>28 or part in 'FB' and j<17: return (X,-.2+(.7 if (i*3+j*5)%7==0 else 0),1)
    if part=='F' and 37<i<48 and 18<j<29: return (X,.3 if 38<i<47 and j>19 else -1.2,1)
    return (M,(.8 if (i*5+j*3)%9<2 else -.7 if (i*7+j*4)%11<2 else .2),1)
# ---- original monsters, drawn from shapes; x,y run -1..1
el=lambda x,y,cx,cy,rx,ry:((x-cx)/rx)**2+((y-cy)/ry)**2<1
def toast(x,y):        # 식빵 공룡
    for k in range(3):
        if -1.0<y<-.70 and abs(x+.34-k*.34)<(y+1.0)*.55: return (GRN,0)
    if abs(x)<.66 and -.55<y<.62 or el(x,y,-.36,-.52,.40,.26) or el(x,y,.36,-.52,.40,.26):
        if (abs(x)-.27)**2/.012+(y+.12)**2/.022<1: return (BLK,0)
        if el(x,y,0,.10,.20,.10) and y>.08: return (RED,0)
        if el(x,y,-.45,.08,.10,.07) or el(x,y,.45,.08,.10,.07): return (PNK,0)
        return (CRM,1) if abs(x)<.52 and -.60<y<.50 else (WOD,.3)
    if .62<y<.88 and .14<abs(x)<.46: return (WOD,-.6)
    if .62<x<1.0 and .28<y<.60 and y>.28+(x-.62)*.5: return (GRN,-.4)
    if .64<abs(x)<.86 and -.02<y<.16: return (WOD,0)
def octo(x,y):         # 구름 문어
    if el(x,y,0,-.42,.52,.44) or el(x,y,-.52,-.18,.38,.34) or el(x,y,.52,-.18,.38,.34):
        if el(x,y,-.24,-.16,.10,.15) or el(x,y,.24,-.16,.10,.15): return (BLK,0)
        if el(x,y,0,.02,.11,.06): return (RED,0)
        if el(x,y,-.50,.0,.12,.07) or el(x,y,.50,.0,.12,.07): return (PNK,.4)
        return (WHT,1) if y<-.05 else (SKY,1)
    if .08<y<.95:
        for c0 in(-.62,-.22,.22,.62):
            if abs(x-c0-math.sin(y*7+c0*3)*.09)<.12-.03*y: return (PNK,-.6 if int(y*9)%2 else .4)
def owl(x,y):          # 선인장 부엉이
    if el(x,y,.12,-.86,.17,.13): return (PNK,0) if not el(x,y,.12,-.86,.06,.05) else (GLD,1)
    for s_ in(-1,1):
        if el(x,y,s_*.29,-.28,.27,.27): return (BLK,0) if el(x,y,s_*.26,-.26,.12,.13) else (WHT,1)
    if abs(x)<.13-(y+.10)*.4 and -.12<y<.16: return (GLD,.4)
    if el(x,y,0,.02,.62,.80): return (WHT,1) if (int((x+2)*7)%3==0 and int((y+2)*7)%3==0) else (GRN,-.9 if abs(abs(x)-.33)<.05 else .3)
    if el(x,y,-.76,.02,.18,.36) or el(x,y,.76,.02,.18,.36): return (GRN,-.6)
    if .78<y<.95 and .14<abs(x)<.36: return (GLD,-.2)
def yam(x,y):          # 우주 고구마
    PUR=fx('3c2350','5b3878','7c52a0','a077c4','c9a8e4'); a,b=x*.88+y*.47,-x*.47+y*.88
    if el(a,b,0,.02,.50,.86):
        if el(a,b,-.17,-.16,.09,.13) or el(a,b,.19,-.16,.09,.13): return (BLK,0)
        if el(a,b,0,.08,.13,.07): return (GLD,1)
        if b>.36 and b<.50: return (GLD,.2)
        return (PUR,.8 if a<-.22 else 0 if (int(a*9)+int(b*7))%5 else -.8)
    if abs(math.hypot(a/.62,(b+.25)/.60)-1)<.10 and b<.30: return (SKY,.8)
    for px,py in((-.80,.55),(.82,-.70),(.78,.62),(-.78,-.62)):
        if abs(x-px)+abs(y-py)<.15: return (GLD,1)
def ramen(x,y):        # 라면 거북이: a turtle that carries a bowl of ramen
    if el(x,y,-.70,.22,.27,.26):
        if el(x,y,-.78,.17,.065,.09): return (BLK,0)
        if el(x,y,-.62,.32,.08,.05): return (PNK,.2)
        return (GRN,.9)
    if .10<y<.62 and abs(x-.10)<.80-(y-.10)*.62: return (GLD,.6) if .24<y<.36 and int((x+2)*9)%2 else (RED,0 if y<.5 else -.8)
    if -.02<y<=.10 and abs(x-.10)<.86: return (WHT,1)
    if el(x,y,.36,-.14,.21,.19): return (GLD,1) if el(x,y,.36,-.12,.11,.10) else (WHT,1)
    if el(x,y,-.16,-.22,.19,.18): return (PNK,-.2) if .45<math.hypot((x+.16)/.19,(y+.22)/.18)<.75 else (WHT,1)
    if .52<x<.72 and -.62<y<0: return (GRN,-1.3)
    if el(x,y,.10,.02,.76,.34) and y<=0: return (GLD,1 if math.sin(x*22+math.sin(y*16)*1.6)>0 else -.4)
    if .62<=y<.88 and (abs(x+.28)<.13 or abs(x-.46)<.13): return (GRN,.2)
    if .84<x<1.0 and .28<y<.44: return (GRN,.2)
    for c0 in(-.05,.30):
        if -.98<y<-.62 and abs(x-c0-math.sin(y*14)*.07)<.045: return (WHT,.4)
def monster(fn,big=False,size=12.0):
    def pat(part,i,j):
        if part=='F' or part=='B' and big:
            k=(19 if fn is ramen else 14.5) if big else size; r=fn((i-27.5)/k,(j-(29 if big else 28))/k)
            if r: return (r[0],r[1],1)
        return (hoodie if big and fn is octo else tee)(part,i,j)
    return pat
def varsity(part,i,j):
    if part in 'FBS' and (j>54 if part!='S' else j>27): return (X if j%3==1 else M,-.4,1)
    if part=='S': return (X,.2)
    if part=='C': return (M,0)
    if part=='F' and 40<i<47 and 15<j<23: return (X,.8,1) if (i in(41,42) or j in(16,17,21,22) ) else None or (M,0)
    if part=='F' and i in(20,) and j%8==3: return (WHT,1,1)
    if part=='B':
        r=math.hypot((i-27.5)/11,(j-26)/11)
        if .8<r<1: return (X,.4,1)
        if r<.8 and abs(math.hypot((i-27.5)/11,(j-23)/11)-.35)<.09 or r<.75 and abs(i-27.5)<1.2 and j>26: return (X,.6,1)
    return (M,0)
def coat(part,i,j):
    if part=='F':
        q=abs(i-27.5)
        if 9<q<9+max(0,(24-j)*.5) and j<24: return (M,1.0 if q<8+(24-j)*.5 else -1.4,1)
        if j in(38,39) and 14<q<22: return (M,-1.6,1)
        if q<11 and j in(28,34): return (BLK,1,1) if 9.5<q<11 else (M,0)
    if part=='B' and i in(27,28) and j>34: return (M,-1.6,1)
    if part=='S' and j==27: return (M,-1.6,1)
    return (M,.1)
def rain(part,i,j):
    if part=='F' and (17<i<20 or 36<i<39): return (M,-1.1,1) if j%9!=4 else (WHT,1,1)
    if part in 'FB' and j>56 or part=='S' and j==27: return (M,-1.4,1)
    return (M,.4+(1 if (i*3+j)%23==0 else 0))
def cardi(part,i,j):
    if part=='C': return (M,0)
    if part in 'FB' and j>55 or part=='S' and j>28: return (X,-.8 if i%2 else .1,1)
    if part=='F' and 8.5<abs(i-27.5)<12: return (GLD,.8,1) if j%10==5 and i in(17,18) else (X,-.6 if j%2 else 0,1)
    return (M,.45 if (i+(j//2))%3==0 else -.15)
# ---- the bob's closet
def kitty(x,y):        # 고양이
    for s_ in(-1,1):
        if y<-.36 and abs(x-s_*.52)<(y+1.0)*.52 and y>-1: return (PNK,.6) if abs(x-s_*.52)<(y+.78)*.42 else (CRM,1)
    if el(x,y,0,.10,.86,.66):
        for s_ in(-1,1):
            if el(x,y,s_*.36,.04,.11,.15): return (WHT,1) if el(x,y,s_*.36-.04,-.02,.05,.06) else (BLK,0)
            if el(x,y,s_*.60,.30,.13,.08): return (PNK,.4)
            if abs(x)>.62 and abs(abs(y-.18)-.07)<.03: return (WOD,.6)
        if abs(x)<.10-(y-.20)*.9 and .20<y<.30: return (PNK,-.6)
        if .30<y<.44 and abs(abs(x)-.09-(.44-y)*-.25)<.05: return (WOD,.2)
        if y<-.28 and abs(x) in() or y<-.30 and int((x+1)*9)%3==0 and abs(x)<.3: return (GLD,.2)
        return (CRM,1)
def snowpat(part,i,j):     # knit with a snowman and falling snow
    c=crew(i,j,part,5)
    if isinstance(c,tuple): return c
    if c or part in 'FB' and j>54 or part=='S' and j>27: return (X,-.6 if i%2 else .3,1)
    if part=='F':
        x,y=(i-27.5)/9.,(j-31)/13.
        if el(x,y,0,-.62,.50,.34): return (BLK,0) if abs(abs(x)-.18)<.07 and abs(y+.68)<.06 else (fx('8a3a10','b8521a','e0702a','f29048','f7b27a'),.4) if 0<=x<.30 and abs(y+.54)<.05 else (WHT,1)
        if -.34<y<-.20 and abs(x)<.44 or .16<x<.36 and -.2<=y<.08: return (RED,.2)
        if el(x,y,0,.24,.80,.56): return (BLK,0) if abs(x)<.07 and (abs(y-.05)<.05 or abs(y-.35)<.05) else (WHT,1 if x<.4 else .2)
        if y<-.92 and y>-1.24 and abs(x)<.30 or -.98<y<-.88 and abs(x)<.48: return (BLK,.6)
    if (i%9==4 and j%10==3) or (i%9==0 and j%10==8): return (WHT,1,1)
    return (M,.35 if i%4<2 else -.3)
def heartk(part,i,j):
    c=crew(i,j,part,5)
    if isinstance(c,tuple): return c
    if c or part in 'FB' and j>54 or part=='S' and j>27: return (M,-.8 if i%2 else .2,1)
    a,b=((i+(7 if (j//11)%2 else 0))%14-6.5)/4.2,(6-(j%11))/4.2+.1
    if (a*a+b*b-.75)**3-a*a*b**3<0: return (X,.5,1)
    return (M,.35 if (i+j)%3 else -.1)
def ribbon(part,i,j):      # blouse with a round collar and a bow
    if part=='S' and j>26: return (M,-.8 if i%3==0 else .8,1)
    if part in 'FB':
        x=abs(i-27.5); d=math.hypot(x/15,(j+3)/(17 if part=='F' else 13))
        if part=='F':
            if 1<x<9 and abs(j-13)<1.5+x*.42 and x<8.5: return (X,.9 if abs(j-13)<x*.2 else -.3,1)
            if x<=1.5 and 11<j<16: return (X,-1,1)
            if 14<j<26 and abs(x-1.2-(j-14)*.30)<1.5: return (X,.2,1)
        if d<1: return (WHT,1,1)
        if d<1.09: return (X,-.2,1)
        if part=='F' and i in(27,28): return (GLD,.8,1) if j%9==4 and j>20 else (M,-.6,1)
    return (M,.3)
TOPS=dict(kitty=garment(monster(kitty,size=15.),base=3.,fit=.010,sfit=.010,sleeve='short'),snowman=garment(snowpat,fit=.016,sfit=.012),heart=garment(heartk,fit=.014,sfit=.012),ribbon=garment(ribbon,base=3.,fit=.012,sfit=.016),
    tee=garment(tee,base=3.,fit=.004,sfit=.006,sleeve='short'),stripe=garment(stripe,fit=.004,sfit=0),hoodie=garment(hoodie,fit=.016,sfit=.010,hood=True),check=garment(check,fit=.010,sfit=.003,collar='open'),knit=garment(knit,fit=.012,sfit=.008,neck=.028),jersey=garment(jersey,fit=.016,sfit=.012,sleeve='short'),hawaii=garment(hawaii,fit=.014,sfit=.010,sleeve='short',collar='open'),sweat=garment(sweat,fit=.014,sfit=.010),
    toast=garment(monster(toast),base=3.,fit=.012,sfit=.010,sleeve='short'),octo=garment(monster(octo),base=3.,fit=.012,sfit=.010,sleeve='short'),owl=garment(monster(owl),base=3.,fit=.012,sfit=.010,sleeve='short'),yam=garment(monster(yam),base=3.,fit=.012,sfit=.010,sleeve='short'),ramen=garment(monster(ramen,True),base=3.,fit=.018,sfit=.014,sleeve='short'),nordic=garment(nordic,fit=.014,sfit=.012),monhood=garment(monster(octo,True),fit=.016,sfit=.010,hood=True))
gp=(0,11)
OUTER=dict(puffer=garment(puffy,fit=.026,sfit=.020,hem=.96,gap=gp,neck=.055,puff=.020,base=2.4),varsity=garment(varsity,fit=.026,sfit=.017,gap=gp,neck=.02),cardi=garment(cardi,fit=.022,sfit=.013,gap=gp),coat=garment(coat,fit=.028,sfit=.018,hem=.46,gap=gp,collar='yes'),longpuff=garment(longpuff,fit=.030,sfit=.022,hem=.34,gap=gp,neck=.06,puff=.018,base=2.4),fleece=garment(fleece,fit=.026,sfit=.018,gap=gp,neck=.045,base=2.8),rain=garment(rain,fit=.028,sfit=.018,hem=.62,gap=gp,hood=True,base=3))
# ---------------------------------------------------------------- bottoms  (tile 32x64, u wraps the leg, front at u=0)
LS=[(.074,-.002,1.0,.080,.088),(.083,0,.93,.086,.098),(.086,.002,.80,.083,.096),(.091,0,.64,.070,.079),(.096,-.006,.49,.060,.066),(.099,.004,.40,.058,.066),(.105,.012,.22,.060,.067),(.112,.004,.06,.070,.083)]
BG=[(.062,-.002,1.0,.070,.080),(.080,.002,.90,.088,.102),(.102,.004,.80,.106,.122),(.117,0,.63,.116,.128),(.127,-.010,.46,.122,.134),(.132,-.004,.31,.116,.126),(.134,-.012,.245,.128,.142),(.135,.002,.19,.112,.124),(.137,-.010,.135,.130,.146),(.138,.002,.085,.114,.130),(.140,-.012,.012,.130,.158)]
FP=[(3,35,11,39,1.6,-1.1),(29,36,21,40,1.6,-1.1),(4,41,13,37,1.2,-.9),(28,43,20,38,1.2,-.9),(1,2,9,7,1.6,-1.),(31,2,23,7,1.6,-1.),(2,56,12,53,1.6,-1.),(30,57,20,53,1.6,-1.)]
FBG=[(0,3,7,10,1.6,-1.1),(32,3,25,10,1.6,-1.1),(7,17,2,25,1.4,-.9),(25,20,30,27,1.4,-.9),(8,35,2,39,1.6,-1.),(24,33,30,38,1.6,-1.)]+[(x,y,x+d,y+e,1.5,-1.1) for x,y,d,e in ((0,46,9,3),(31,47,-8,2),(11,49,10,-2),(2,54,10,-2),(30,53,-10,2),(0,60,8,-2),(31,60,-9,-1))]
def pants(pat,L=LS,k=1.,cut=None,st=FP,base=2.4,flare=0,boxes=False):
    o=G(64,80); rows=[r for r in L if cut is None or r[2]>cut]
    if cut: 
        z=cut; f=lambda c:np.interp(z,[r[2] for r in L][::-1],[r[c] for r in L][::-1]); rows.append((f(0),f(1),z,f(3)+flare,f(4)+flare))
    vs=[(1.0-r[2])/(1.0-rows[-1][2])*63.4+.3 for r in rows]
    for sg,sd in ((-1,'R'),(1,'L')):
        rr=[o.ring((sg*x,y,z),rx*k,ry*k,('thigh.' if z>.45 else 'shin.')+sd,8) for x,y,z,rx,ry in rows]; o.tube(rr,vs,.2,31.8)
        x,y,z,rx,ry=rows[-1]; o.tube([rr[-1],o.ring((sg*x,y,z+.05),rx*k*.7,ry*k*.7,('thigh.' if z>.45 else 'shin.')+sd,8)],[66,67],1,30)
        if boxes: o.box((sg*.175-.022 if sg>0 else -.175-.012,-.055,.66),(sg*.175+.012 if sg>0 else -.175+.022,.055,.82),'thigh.'+sd,(34,2,46,16),raw=False)
    o.paint(0,0,32,64,lambda i,j:(lambda r:T(r[0],base+r[1]+(folds(st,i,j) if len(r)<3 else 0)-(.5 if 11<i<21 else 0)+(.6 if (i<3 or i>28) and 6<j<40 else 0)))(pat(i,j)))
    o.paint(0,65,32,4,lambda i,j:T(pat(5,60)[0],0)); o.paint(32,0,16,20,lambda i,j:T(M,2.6-(1.4 if j in(6,) or i in(2,13) or j>14 else 0)))
    return o
def jean(i,j):
    if i in(9,22): return (M,-1.6,1)
    if 7<=j<14 and i in(12,19) or j in(7,14) and 12<=i<20: return (GLD,.2,1)
    if j==61: return (GLD,-.4,1)
    return (M,.1)
def plain(i,j): return (M,-1.4,1) if i in(9,22) or j==61 else (M,.2)
def bagj(i,j):
    if (j in(22,43) and (i<8 or i>23) or i in(7,24) and 22<=j<44) and (i+j)%2: return (M,1.8,1)
    return (M,-1.5,1) if i in(9,22) or j>61 else (M,.2)
def track(i,j): return (X,.7,1) if i in(6,7,9,10,21,22,24,25) else ((M,-1,1) if j>60 else (M,.1))
def pj(i,j): 
    a,b=i%8<2,j%8<2; return (X,.6 if a and b else 0) if a or b else (M,.4)
def slack(i,j): return (M,1.1,1) if i in(0,31) else (M,.1)
def short(i,j): return (M,-1.5,1) if j==59 or i in(9,22) else (M,.3)
JG=[r if r[2]>.1 else (.110,.010,.10,.050,.058) for r in [(x,y,z,a*(1.16 if .3<z<.95 else 1.02),b*(1.12 if .3<z<.95 else 1.0)) for x,y,z,a,b in LS]]
def jog(i,j): return (M,-.9 if i%2 else .1,1) if j>58 else (WHT,1,1) if (i in(1,30) and 1<j<9) else (M,.2)
BOTTOMS=dict(jeans=pants(jean),baggy=pants(bagj,BG,st=FBG),shorts=pants(short,k=1.05,cut=.52,flare=.022,base=2.8),cargo=pants(plain,k=1.12,boxes=True),slacks=pants(slack,k=.98,st=FP[4:],base=2.),track=pants(track,k=1.07,st=FP),pajama=pants(pj,k=1.10,st=FP[4:],base=2.8),wide=pants(jean,BG,st=FBG),jogger=pants(jog,JG,st=FP))
def skirt(pat,hem=.62,wide=.10,pleat=.010,n=24,tier=0):
    o=G(64,64); rs=[]; Z=[(1.02,.150,.100,0),(.95,.178,.122,.3),(.86,.178+wide*.42,.122+wide*.42,.7),((hem+.86)/2-.01,.178+wide*.75,.122+wide*.78,1),(hem,.178+wide,.122+wide,1.2)]
    if tier: Z=[(1.02,.150,.100,0),(.95,.180,.124,.4),(.875,.222,.160,1.3),(.872,.196,.138,.2),(.80,.232,.172,.6),(hem,.268,.208,1.6)]
    for z,rx_,ry_,k in Z:
        r=[]
        for q in range(n):
            a=2*math.pi*q/n; e=pleat*k*(1 if q%2 else -1); x=math.sin(a)*(rx_+e); r.append(o.add((x,-math.cos(a)*(ry_+e),z),'hips' if z>.9 or abs(x)<.05 else 'skirt.L' if x>0 else 'skirt.R'))
        rs.append(r)
    o.tube(rs,[1,7,20,21,29,39.6] if tier else [1,7,16,28,39.6],.2,63.8)
    for sg,sd in ((-1,'R'),(1,'L')):      # shorts underneath
        o.tube([o.ring((sg*x,0,z),a,b,'thigh.'+sd,8) for x,z,a,b in ((.070,.98,.074,.084),(.080,.90,.084,.094),(.084,.815,.083,.092),(.084,.83,.06,.07))],[50,54,60,62],1,30)
    o.paint(0,48,32,16,lambda i,j:T(BLK,1.6+(j==11)*1.2)); o.tube([rs[-1],[o.add((v[0]*.78,v[1]*.78,hem+.05),o.g[i],) for i in rs[-1] for v in [o.v[i]]]],[41,44],.2,63.8)
    o.paint(0,0,64,40,lambda i,j:T(pat(i,j)[0],2.8+pat(i,j)[1])); o.paint(0,40,64,8,lambda i,j:T(pat(i,30)[0],.4)); return o
def plaid(i,j):
    if j<5: return (M,-.9)
    f=(i%5.333)/5.333; sh=-1.0 if f<.2 else .7 if f>.72 else 0
    if j in(20,21) or i%16 in(5,6): return (X,sh*.6+.3)
    if j in(29,) or i%16==13: return (WHT,sh*.5)
    return (M,sh)
def denims(i,j):
    if j in(5,37) : return (GLD,.3)
    if i%32==0 or i in(1,63): return (M,-1.2)
    return (M,.4+(1. if abs((i%64)-32)>22 and 12<j<30 else 0))
_S=skirt
def overall():             # dungarees: wide legs, a bib and two straps
    o=pants(bagj,BG,st=FBG); o2=o; YF=lambda x,z:-(np.interp(z,[.93,1.08,1.20,1.31,1.39],[.128,.128,.128,.126,.112])+.010)*max(0,1-(abs(x)/.20)**2.4)**.5
    P=[[o.add((x*w,YF(x*w,z),z),'hips' if z<1.1 else 'spine') for x in(-1,-.5,0,.5,1)] for z,w in((.93,.165),(1.02,.150),(1.10,.112),(1.20,.104),(1.315,.098))]
    for a in range(4):
        for k in range(4): o.face([P[a][k],P[a][k+1],P[a+1][k+1],P[a+1][k]],[(33+k*7,79-a*3.4),(40+k*7,79-a*3.4),(40+k*7,75.6-a*3.4),(33+k*7,75.6-a*3.4)])
    bw=[[o.add((x*w,-YF(x*w,z)-.002,z),'hips' if z<1.1 else 'spine') for x in(1,.5,0,-.5,-1)] for z,w in((.93,.165),(1.02,.150),(1.10,.10),(1.18,.05))]
    for a in range(3):
        for k in range(4): o.face([bw[a][k],bw[a][k+1],bw[a+1][k+1],bw[a+1][k]],[(4,60),(6,60),(6,58),(4,58)])
    for z0,z1,w in((.93,1.02,.165),):       # hips, round the sides
        for sg in(-1,1):
            q=[o.add((sg*x,y,z),'hips') for x,y,z in((.165,YF(.165,z0),z0),(.190,0,z0),(.165,-YF(.165,z0),z0),(.150,YF(.15,z1),z1),(.180,0,z1),(.150,-YF(.15,z1),z1))]
            for a,b in((0,1),(1,2)): o.face([q[a],q[b],q[b+3],q[a+3]],[(4,60),(6,60),(6,58),(4,58)])
    for sg in(-1,1):
        a=[[o.add((sg*(x+d),y,z),'spine') for d in(-.016,.016)] for x,y,z in((.078,-.140,1.30),(.092,-.124,1.385),(.100,-.075,1.442),(.098,.02,1.478),(.080,.092,1.425),(.045,.122,1.30),(.02,.128,1.17))]
        for i in range(6): o.face([a[i][0],a[i][1],a[i+1][1],a[i+1][0]],[(4,60),(6,60),(6,58),(4,58)])
        b=[o.add((sg*.078+dx,-.148,z),'spine') for dx,z in((-.018,1.272),(.018,1.272),(.018,1.308),(-.018,1.308))]; o.face(b,[(50,24)]*4)
    o.paint(32,65,32,15,lambda i,j:T(GLD,3) if (i in(1,28) or j==1) and (i+j)%2 else T(M,1) if 8<i<21 and j in(3,) or i in(8,20) and 3<j<9 else T(M,2.8)); o.paint(48,20,8,8,lambda i,j:T(GLD,3.6)); return o
def tennis(i,j):
    if j<5: return (M,.4)
    f=(i%5.333)/5.333; return (X,.2) if j in(33,34) else (M,-1.1 if f<.2 else .7 if f>.72 else .1)
def frill(i,j):
    if j<5: return (M,-.6)
    f=(i%5.333)/5.333; return (X,.6) if j in(19,37,38) else (M,-.9 if f<.25 else .7 if f>.6 else 0)
def minid(i,j):
    if j in(4,37) or j<4 and i%8==2: return (GLD,.3)
    if i in(0,1,63) and j>5: return (M,-1.3)
    if j in(9,) and (6<i<15 or 49<i<58): return (GLD,0)
    return (M,.4+(.8 if (6<i<14 or 50<i<58) and 14<j<32 else 0)-(j==36)*.8)
BOTTOMS.update(tennis=skirt(tennis,hem=.735,wide=.080,pleat=.011),mini=skirt(minid,hem=.745,wide=.030,pleat=0,n=16),frill=skirt(frill,hem=.725,tier=1,pleat=.010),pleats=skirt(plaid),denimskirt=skirt(denims,hem=.60,wide=.045,pleat=0,n=16),overall=overall())
# ---------------------------------------------------------------- skin: hands, arms, legs
body=G(64,80)
for sg,sd in ((-1,'R'),(1,'L')):
    rr=[body.ring((sg*x,y,z),r1*.80,r2*.80,('upper.' if z>1.07 else 'fore.')+sd,8) for x,y,z,r1,r2 in ARM[2:-1]]+[body.ring((sg*.256,-.034,.875),.023,.028,'fore.'+sd,8)]; body.tube(rr,[1,8,15,20,26,31],.3,15.7)
    h=[body.ring((sg*x,y,z),r1,r2,'hand.'+sd,6) for x,y,z,r1,r2 in ((.256,-.034,.878,.022,.028),(.261,-.044,.82,.024,.050),(.262,-.052,.77,.022,.049),(.256,-.060,.715,.019,.040),(.246,-.064,.675,.012,.024))]; body.tube(h,[32.5,37,39.5,44,47],.3,15.7); body.cap(h[-1],(sg*.242,-.066,.664),'hand.'+sd,(4,46))
    th=[body.add((sg*(x-.055),y-.004,zz+.012),'hand.'+sd) for x,y,zz in [(.302,-.060,.848),(.326,-.064,.838),(.314,-.05,.785),(.294,-.108,.79),(.314,-.112,.785),(.302,-.092,.755),(.294,-.114,.735)]]
    for f in ([0,1,4,3],[1,2,5,4],[2,0,3,5],[3,4,6],[4,5,6],[5,3,6]): body.face([th[i] for i in f],[(1,33),(3,33),(3,36),(1,36)][:len(f)])
    lg=[body.ring((sg*x,y+(.006 if z<.45 and z>.1 else 0),z),r1*kk,r2*kk,('thigh.' if z>.45 else 'shin.')+sd,8) for (x,y,z,r1,r2),kk in zip(LS[1:],(.8,.8,.76,.72,.76,.62,.40))]; body.tube(lg,[1,14,28,42,50,62,78],20,40)
body.paint(0,0,16,32,lambda i,j:T(SKN,2.7+.4*(i<3 or i>13)-.8*g(i/16,.5,.2))); body.paint(0,32,16,16,lambda i,j:T(SKN,2.7-1.3*(j>=7 and i%8 in(2,4,6)))); body.paint(18,0,24,80,lambda i,j:T(SKN,2.7-.8*g((i-2)/20,.5,.2)-1.0*(39<j<44 and (i<4 or i>19))))
# her own legs: full thigh, narrow knee, calf set back, slim ankle
CLEG=[(.074,.000,.96,.078,.088),(.081,.000,.88,.081,.091),(.084,-.001,.79,.077,.086),(.088,-.002,.69,.068,.075),(.092,-.004,.58,.057,.063),(.095,-.007,.505,.049,.054),(.096,-.008,.455,.047,.051),(.097,.000,.405,.048,.052),(.100,.009,.335,.051,.055),(.104,.012,.265,.047,.051),(.108,.011,.185,.037,.041),(.112,.010,.115,.030,.035),(.114,.006,.055,.031,.038)]
def legtube(o,rows,k,vs,u0,u1,n=10):
    for sg,sd in ((-1,'R'),(1,'L')): o.tube([o.ring((sg*x,y,z),a*k,b*k,('thigh.' if z>.46 else 'shin.')+sd,n) for x,y,z,a,b in rows],vs,u0,u1)
cbody=None
if WHO=='c':
    cbody=G(64,80); keep=[i for i,g_ in enumerate(body.g) if g_[:5] not in('thigh','shin.')]; mp_={}
    for i in keep: mp_[i]=len(cbody.v); cbody.v.append(body.v[i]); cbody.g.append(body.g[i])
    for f_,u_ in zip(body.f,body.uv):
        if all(i in mp_ for i in f_): cbody.f.append([mp_[i] for i in f_]); cbody.uv.append(u_)
    cbody.t=body.t.copy(); legtube(cbody,CLEG,1,[1+76*(.96-r[2])/.905 for r in CLEG],20.2,43.8)
    def skinleg(i,j):       # front of the leg is at both edges of the tile
        z=.96-(j-1)/76*.905; f=min(i,23-i)/12; v=3.1 if f<.42 else 2.4
        if .445<z<.470 and f<.17: v=2.4                      # a hint of knee
        if .20<z<.40 and f<.10: v=3.6                        # shin
        return T(SKN,v)
    cbody.paint(20,0,24,80,skinleg)
socks=G(48,48); SK_=[r for r in CLEG if r[2]<.60]; legtube(socks,SK_,1.10,list(np.linspace(1,38,len(SK_))),.2,47.8); legtube(socks,[SK_[0],(SK_[0][0],SK_[0][1],SK_[0][2]-.02,.045,.050)],1.10,[1,4],.2,47.8)
socks.paint(0,0,48,48,lambda i,j:T(X,3.3) if j in(4,5,8,9) else T(M,3.1+(.6 if i%4<2 else -.4)-(.7 if 14<i<34 else 0)))
# ---------------------------------------------------------------- shoes
PROF=[(.088,.034,.040,.085),(.05,.042,.045,.10),(-.03,.047,.051,.098),(-.11,.052,.057,.078),(-.172,.046,.050,.058),(-.200,.026,.029,.040)]
def shoe(pal_,Q=(1,1,.022,0),x=.116,shaft=0,wd=1,extra=None,toe=None):
    o=G(48,48)
    for sg,sd in ((-1,'R'),(1,'L')):
        x0=sg*x; sr=[]
        for y,wt,wb,ht in PROF:
            y*=Q[1];wt*=Q[0];wb*=Q[0];ht=ht*(toe or 1)+Q[3]; sr.append([o.add((p[0]+sg*(.05-p[1])*.17,p[1],p[2]),'foot.'+sd) for p in [(x0-wb,y,0),(x0-wb,y,Q[2]),(x0-wt*.8,y,ht),(x0+wt*.8,y,ht),(x0+wb,y,Q[2]),(x0+wb,y,0)]])
        vv=[31.5,25,1,1,25,31.5]
        for i in range(5):
            for k in range(5):
                a,b=i*6+.2,i*6+6; o.face([sr[i][k],sr[i+1][k],sr[i+1][k+1],sr[i][k+1]],[(a,vv[k]),(b,vv[k]),(b,vv[k+1]),(a,vv[k+1])] if k!=2 else [(32,a/2),(32,b/2),(47,b/2),(47,a/2)])
        for e in (0,5): o.face(sr[e],[(2+q*3,vv[q]) for q in range(6)])
        if shaft: 
            r=[o.ring((sg*xx,yy,z),rx*wd,ry*wd,b_+sd,8) for xx,yy,z,rx,ry,b_ in ((.116,.03,.07,.052,.062,'foot.'),(.112,.022,.14,.056,.066,'shin.'),(.106,.016,shaft,.066,.074,'shin.'))]; r.append(o.ring((sg*.106,.016,shaft-.03),.05,.056,'shin.'+sd,8)); o.tube(r,[46,42,34,33],.3,30)
        if extra: extra(o,sg,sd,x0)
    pal_(o); return o
def sneak(o): o.paint(0,0,32,32,lambda i,j:T(WHT,4-(j==24)*2) if j>=24 else T(M,2.6+(1 if j in(8,9) else 0)-(1.3 if i%12==0 else 0))); o.paint(32,0,16,16,lambda i,j:T(WHT,4) if 5<j<12 and j%2==0 and 3<i<13 else T(M,2.7))
def chunk(o): o.paint(0,0,32,32,lambda i,j:T(WHT,4-(j in(24,28))*1.5) if j>=23 else (T(X,2.8) if (i+j)//7%3==0 else T(M,2.8))); o.paint(32,0,16,16,lambda i,j:T(X,3.6) if 4<j<12 and j%2==0 and 3<i<13 else T(M,2.8))
def hitop(o): o.paint(0,0,32,32,lambda i,j:T(WHT,4-(j==24)*2) if j>=24 else T(M,2.7-(1.2 if i%10==0 else 0))); o.paint(32,0,16,16,lambda i,j:T(WHT,4) if j>11 or 3<j<11 and j%2==0 and 3<i<13 else T(M,2.8)); o.paint(0,32,32,16,lambda i,j:T(X,3.2) if math.hypot((i-8)/2.6,(j-7)/2.6)<1 or math.hypot((i-24)/2.6,(j-7)/2.6)<1 else T(M,2.7-(j<2)) if not (i in(0,1,30,31) and j%2) else T(WHT,4))
def boot(o): o.paint(0,0,32,32,lambda i,j:T(BLK,1.6-(j==25)*1) if j>=25 else T(M,2.4-(j>20)*.8+(j<4)*.8)); o.paint(32,0,16,16,lambda i,j:T(M,3)); o.paint(0,32,32,16,lambda i,j:T(M,2.5-(1.4 if j in(1,) else 0)+(1 if i in(3,4) else 0)-(.7 if 11<i<21 else 0)) if j>0 else T(BLK,1))
def slide(o): o.paint(0,0,32,32,lambda i,j:T(M,2.4) if j>=24 else (T(M,3.0 if j%7 else 4) if 11<i<23 else T(WHT,3.6-(j%4==0)*.6))); o.paint(32,0,16,16,lambda i,j:T(WHT,4) if 5<j<13 and i%5==2 else T(M,3) if 5<j<13 else T(WHT,3.6)); o.paint(0,32,32,16,lambda i,j:T(WHT,3.8-(i%3==0)*.9) if j not in(4,5) else T(M,3))
def loaf(o): o.paint(0,0,32,32,lambda i,j:T(BLK,1.2) if j>=27 else T(M,2.2+(1.6 if j in(5,6) and i>14 else 0)-(j>22)*.7)); o.paint(32,0,16,16,lambda i,j:T(GLD,3) if j==9 and 4<i<11 else (T(M,1.2) if j in(8,10,11) else T(M,2.8+(j==13)*1.2)))
def bun(o): o.paint(0,0,32,32,lambda i,j:T(M,3.2-(j>26)*1.2+(.8 if (i*5+j*3)%11==0 else 0))); o.paint(32,0,16,16,lambda i,j:T(BLK,0) if j==12 and i in(4,5,10,11) else (T(PNK,2.6) if j==14 and i in(7,8) else T(M,3.4))); o.paint(0,34,16,8,lambda i,j:T(PNK,3) if 4<i<11 else T(M,3.4))
def ears(o,sg,sd,x0):
    for e in(-1,1):
        c=(x0+e*.026+sg*.03,-.10); a=[o.add((c[0]+dx,c[1]+dy,z),'foot.'+sd) for dx,dy,z in ((-.016,0,.09),(.016,0,.09),(.020+e*.01,.03,.15),(e*.016,.05,.20),(-.020+e*.01,.03,.15))]; o.face(a,[(4,41),(12,41),(14,38),(8,34),(1,38)])
def mary(o): o.paint(0,0,32,32,lambda i,j:T(BLK,.8) if j>=28 else T(M,2.7+(1 if j in(6,7) and 8<i<20 else 0)+(.8 if i>24 and j<12 else 0))); o.paint(32,0,16,16,lambda i,j:T(GLD,3.4) if j in(6,7) and i in(3,4) else T(M,3.3) if j in(6,7) or j>9 else T(X,3.4)); o.paint(0,32,32,16,lambda i,j:T(X,3.6-(i%4==0)*.7) if j>1 else T(X,4))
def ugg(o): o.paint(0,0,32,32,lambda i,j:T(WOD,1.4) if j>=27 else T(M,2.7-(i==14)*1.2)); o.paint(32,0,16,16,lambda i,j:T(M,2.9-(i==8)*1.0)); o.paint(0,32,32,16,lambda i,j:T(X,3.2+(.8 if (i*5+j*3)%7<2 else -.6 if (i*3+j*5)%8<2 else 0)) if j<6 else T(M,2.7-(i in(0,16))*1.2))
SHOES=dict(mary=shoe(mary,(.98,.96,.024,-.004),shaft=.20,wd=.82),ugg=shoe(ugg,(1.16,1.0,.030,.012),shaft=.27,wd=1.17),sneakers=shoe(sneak),chunky=shoe(chunk,(1.22,1.2,.050,.030),.122),hitop=shoe(hitop,(1.05,1.04,.032,.006),shaft=.19),boots=shoe(boot,(1.06,1.05,.03,.008),shaft=.25),slides=shoe(slide,(1.05,1.03,.03,-.006),shaft=.17),loafers=shoe(loaf,(1,1.08,.018,-.004)),bunny=shoe(bun,(1.2,1.0,.03,.02),extra=ears))
# ---------------------------------------------------------------- head: skin / hair / tufts
def sub(a,b,name):
    o=G(256,256); mp={}
    for f,uv in zip(hd.f[a:b],hd.uv[a:b]):
        ii=[]
        for i in f:
            if i not in mp: mp[i]=o.add(hd.v[i],hd.g[i],True)
            ii.append(mp[i])
        o.f.append(ii); o.uv.append([(u,1-v) for u,v in uv])
    o.t=H.copy()
    for k in range(5): o.t[(np.abs(H-HR[k]).sum(-1)<.5)]=HAIR[k]
    # keep brows and lashes dark whatever the hair colour
    for j in range(TH):
        for i in range(TW):
            z=TOP-(j+.5)/TH*TOP; a_=360*(i+.5)/TW; a_=min(a_,360-a_)
            if a_<50 and z<140 and o.t[j,i][0]==3: o.t[j,i]=H[j,i]
    return o
FACES={}
for n_,(e_,m_) in dict(happy=('happy','grin'),wink=('wink','tongue'),kiss=('happy','kiss'),wow=('wide','o'),love=('heart','grin')).items():
    globals().update(EYE=e_,MOUTH=m_); F_=np.zeros((TH,TW,3)); paint_face(F_)
    for j in range(TH):      # scalp follows the hair colour, brows and lashes do not
        for i in range(TW):
            z=TOP-(j+.5)/TH*TOP; a_=360*(i+.5)/TW; a_=min(a_,360-a_)
            if not (a_<50 and z<140):
                for k in range(5):
                    if np.abs(F_[j,i]-HR[k]).sum()<.5: F_[j,i]=HAIR[k]; break
    FACES[n_]=F_
globals().update(EYE='',MOUTH='')
HEAD=dict(skin=sub(0,MARK['hair'],'skin'),hair=sub(MARK['hair'],MARK['tuft'],'hair'),tuft=sub(MARK['tuft'],MARK['neck'],'tuft'),neck=sub(MARK['neck'],len(hd.f),'neck'))
# ---------------------------------------------------------------- hats (on the skull surface)
def dome(o,zf,zb,off,n=16,rows=(0,.3,.62,.86),topz=16,u=(0,48),v=(0,24),sq=1.):
    off+=HO; topz+=HO*.8
    rr=[]
    for t in rows:
        r=[]
        for k in range(n):
            a=2*math.pi*k/n; ze=zf+(zb-zf)*(1-math.cos(a))/2; z=ze+(TOP-4-ze)*t; p=surf(a,min(z,222)); nn=np.array([math.sin(a),-math.cos(a),0]); p=p+nn*off*(1-.35*t**2); p[2]=z+topz*t**1.5; r.append(o.add(W(p),'head',True))
        rr.append(r)
    o.tube(rr,[v[1]-(v[1]-v[0])*t-.2 for t in rows],u[0]+.2,u[1]-.2); c=o.add(W((0,6,TOP+topz)),'head',True)
    for k in range(n): o.face([rr[-1][k],rr[-1][(k+1)%n],c],[(u[0]+(u[1]-u[0])*k/n,v[0]+3),(u[0]+(u[1]-u[0])*(k+1)/n,v[0]+3),(u[0]+(u[1]-u[0])*(k+.5)/n,v[0]+.4)])
    return rr
def hballs(o,c,r,uv,n=6):
    a=[o.add(W((c[0]+r*math.sin(2*math.pi*k/n)*w,c[1]+r*math.cos(2*math.pi*k/n)*w,c[2]+h*r)),'head',True) for h,w in((-.5,.85),(.5,.85)) for k in range(n)]
    for k in range(n): o.face([a[k],a[(k+1)%n],a[n+(k+1)%n],a[n+k]],[(uv[0],uv[3]),(uv[2],uv[3]),(uv[2],uv[1]),(uv[0],uv[1])])
    for h,b in((1,n),(-1,0)):
        m=o.add(W((c[0],c[1],c[2]+h*r)),'head',True)
        for k in range(n): o.face([a[b+k],a[b+(k+1)%n],m],[(uv[0],uv[1]),(uv[2],uv[1]),(uv[0],uv[1])])
beanie=G(48,40); r=dome(beanie,158,112,19,topz=20); dome(beanie,150,104,23,rows=(0,.30),topz=0,v=(24,32)) if False else None
def cuff(o,zf,zb,off,h,v):
    off+=HO
    a=[];b=[]
    for q,(L,dz,of) in enumerate(((a,0,off),(b,h,off))):
        for k in range(16):
            an=2*math.pi*k/16; ze=zf+(zb-zf)*(1-math.cos(an))/2+dz; p=surf(an,min(ze,222)); p=p+np.array([math.sin(an),-math.cos(an),0])*of; p[2]=ze; L.append(o.add(W(p),'head',True))
    o.tube([a,b],[v[1],v[0]],.2,47.8)
cuff(beanie,150,102,24,30,(24.3,33.7)); beanie.paint(0,0,48,24,lambda i,j:T(M,2.7+(.9 if i%3==0 else -.4))); beanie.paint(0,24,48,10,lambda i,j:T(M,3.1+(.7 if i%3==0 else -.6)-(j>7)))
cap=G(48,40); dome(cap,170,128,20,topz=18)
def brim(o,z,out,wid,dz,uv,back=False):
    s=1 if not back else -1; A=[];B_=[]
    for k in range(-4,5):
        a=k/4*1.15; p=surf(a,z)+np.array([math.sin(a),-math.cos(a),0])*(19+HO); e=p+np.array([math.sin(a)*out*.25,-out*(math.cos(a*1.15)**.6 if abs(a*1.15)<1.5 else 0),-dz*(1+.9*(k/4)**2)]); A.append(o.add(W(p),'head',True));B_.append(o.add(W(e),'head',True))
    for k in range(8): o.face([A[k],B_[k],B_[k+1],A[k+1]],[(uv[0]+k*3,uv[1]),(uv[0]+k*3,uv[1]+6),(uv[0]+k*3+3,uv[1]+6),(uv[0]+k*3+3,uv[1])])
brim(cap,172,62,1,8,(0,25)); hballs(cap,(0,4,TOP+18),6,(30,26,33,29)); cap.paint(0,0,48,24,lambda i,j:T(X,3) if (min(i,48-i)<4 and 9<j<17) else T(M,2.8-(1.2 if i%8==0 else 0))); cap.paint(0,24,48,16,lambda i,j:T(X,2.8-(j>5)*.9))
bucket=G(48,40); rr=dome(bucket,166,142,20,rows=(0,.45,.82),topz=13); lo=[]
for k in range(16):
    a=2*math.pi*k/16; p=surf(a,160)+np.array([math.sin(a),-math.cos(a),0])*(46+HO); p[2]=142-(1-math.cos(a))*9; lo.append(bucket.add(W(p),'head',True))
bucket.tube([rr[0],lo],[25,34],.2,47.8); bucket.paint(0,0,48,24,lambda i,j:T(M,2.7+(.5 if (i+j)%6==0 else 0)-(1.3 if j in(8,22) else 0))); bucket.paint(0,24,48,12,lambda i,j:T(M,3-(1.2 if j%3==0 else 0)))
party=G(48,40); b0=[party.add(W((44*math.sin(2*math.pi*k/12),-6-44*math.cos(2*math.pi*k/12),TOP+4)),'head',True) for k in range(12)]; tp=party.add(W((0,0,TOP+118)),'head',True)
for k in range(12): party.face([b0[k],b0[(k+1)%12],tp],[(k*4,31),(k*4+4,31),(k*4+2,1)])
hballs(party,(0,0,TOP+120),13,(0,34,6,39)); party.paint(0,0,48,32,lambda i,j:T(X,3.2) if (i+j)%10<4 else T(M,3)); party.paint(0,33,48,7,lambda i,j:T(GLD,3+(i+j)%2))
crown=G(48,40); a=[];b=[]
for k in range(16):
    s,c=math.sin(2*math.pi*k/16),-math.cos(2*math.pi*k/16); a.append(crown.add(W((66*s,2+70*c,TOP-22)),'head',True)); b.append(crown.add(W((74*s,2+78*c,TOP+(34 if k%2 else 10))),'head',True))
crown.tube([a,b],[20,1],.2,47.8); crown.paint(0,0,48,24,lambda i,j:T(M,3.4) if (i%12 in(5,6) and 13<j<17) else T(GLD,3.4-(j>17)*1.2+(i%6==0)*.8))
frog=G(48,40); dome(frog,160,108,20,topz=18); [hballs(frog,(s*36,-38,TOP+20),19,(0,26,8,34),8) for s in(-1,1)]
for s in(-1,1):
    q=[frog.add(W((s*36+dx,-59,TOP+20+dz)),'head',True) for dx,dz in((-9,-9),(9,-9),(9,9),(-9,9))]; frog.face(q,[(10,34),(18,34),(18,26),(10,26)])
frog.paint(0,0,48,24,lambda i,j:T(M,3-(j>20)*1) if not (min(i,48-i)<7 and j==15+min(i,48-i)//4*-1) else T(M,.6)); frog.paint(0,24,10,16,lambda i,j:T(M,3.2)); frog.paint(10,26,8,8,lambda i,j:T(BLK,.4) if 1<i<6 and 1<j<6 else T(WHT,4))
trapper=G(48,40); dome(trapper,166,112,20,topz=17); cuff(trapper,152,102,25,26,(24.3,33.7))
for s_ in(-1,1):
    fl=[[trapper.add(W((s_*(xx+HO),yy,z)),'head',True) for yy in(-20,30)] for xx,z in((88,112),(98,84),(94,52),(84,44))]
    for q in range(3): trapper.face([fl[q][0],fl[q][1],fl[q+1][1],fl[q+1][0]],[(2,24.5+q*3),(14,24.5+q*3),(14,27.5+q*3),(2,27.5+q*3)])
trapper.paint(0,0,48,24,lambda i,j:T(M,2.7-(1.2 if i%12==0 else 0))); trapper.paint(0,24,48,10,lambda i,j:T(X,2.8+(.8 if (i*5+j*3)%7<2 else -.7 if (i*3+j*5)%8<2 else 0)))
catb=G(48,40); dome(catb,150,104,19,topz=16); cuff(catb,150,102,24,26,(24.3,33.7))
for s_ in(-1,1):
    c_=np.array([s_*56.,-4,TOP+12+HO*1.1]); b_=[catb.add(W(c_+np.array(q)*[s_,1,1]),'head',True) for q in((-27,-12,2),(27,-10,-22),(22,14,-20),(-24,14,2))]; tp_=catb.add(W(c_+np.array((s_*9.,0,48))),'head',True)
    for k in range(4): catb.face([b_[k],b_[(k+1)%4],tp_],[(2,39),(10,39),(6,35)] if k==0 else [(14,39),(18,39),(16,36)])
catb.paint(0,0,48,24,lambda i,j:T(M,2.7+(.9 if i%3==0 else -.4))); catb.paint(0,24,48,10,lambda i,j:T(M,3.1+(.7 if i%3==0 else -.6)-(j>7))); catb.paint(0,34,12,6,lambda i,j:T(X,3) if abs(i-6)<(j+1)*.55 else T(M,3)); catb.paint(12,34,10,6,lambda i,j:T(M,2.6))
beret=G(48,40); o_=beret; rr=[]
for z,r_,sh in((166,84,0),(178,103,2),(196,112,7),(216,98,12),(228,56,15)):
    rr.append([o_.add(W((-sh+(r_+HO)*math.sin(2*math.pi*k/16),6-(r_+HO)*1.05*math.cos(2*math.pi*k/16),z+22+(r_*.16)*math.sin(2*math.pi*k/16)+10*math.cos(2*math.pi*k/16)*-.6)),'head',True) for k in range(16)])
o_.tube(rr,[27,23,16,8,2],.2,47.8); c_=o_.add(W((-16,6,256)),'head',True)
for k in range(16): o_.face([rr[-1][k],rr[-1][(k+1)%16],c_],[(k*3,2),(k*3+3,2),(k*3+1.5,.4)])
hballs(o_,(-17,6,262),6,(30,33,33,36)); o_.paint(0,0,48,40,lambda i,j:T(M,2.8+(.9 if 9<j<12 else 0)-(j>22)*1.3))
muffs=G(48,40); arc=[]
for k in range(9):
    a=math.pi*(k/8)-math.pi/2; arc.append([muffs.add(W((math.sin(a)*(98+HO+d),y,112+math.cos(a)*(TOP+24+HO+d-112))),'head',True) for d in(0,-7) for y in(-7,11)])
for i in range(8):
    for q in((0,1),(2,3),(0,2),(1,3)): muffs.face([arc[i][q[0]],arc[i][q[1]],arc[i+1][q[1]],arc[i+1][q[0]]],[(1,1),(1,4),(5,4),(5,1)])
for s_ in(-1,1): hballs(muffs,(s_*(94+HO),2,104),30,(0,10,20,30),10)
muffs.paint(0,0,8,8,lambda i,j:T(X,3)); muffs.paint(0,8,24,24,lambda i,j:T(M,3.+(.9 if (i*5+j*3)%7<2 else -.9 if (i*3+j*5)%8<2 else 0)))
wrap=G(64,48)          # a knit muffler worn over the head, snow and all
rr=[]
for y,rx_,rz_,F_ in((-66,97,104,2.35),(-34,106,117,2.4),(10,110,122,2.55),(56,102,112,2.8),(92,76,84,3.1),(112,36,44,3.14)):
    rr.append([wrap.add(W(((rx_+HO)*math.sin(q),y+(18 if abs(q)>1.7 else 0)*(y<0),(118 if abs(q)<1.7 else 112)+(rz_+HO*.6)*math.cos(q))),'head',True) for q in np.linspace(-F_,F_,15)])
for i in range(5):
    for k in range(14): wrap.face([rr[i][k],rr[i][k+1],rr[i+1][k+1],rr[i+1][k]],[(k*4.5,i*6+.2),(k*4.5+4.5,i*6+.2),(k*4.5+4.5,i*6+6),(k*4.5,i*6+6)])
c_=wrap.add(W((0,118,118)),'head',True)
for k in range(14): wrap.face([rr[-1][k],rr[-1][k+1],c_],[(k*4.5,30),(k*4.5+4,30),(k*4.5+2,31)])
inn=[wrap.add(W(((97+HO-9)*math.sin(q),-60,(118 if abs(q)<1.7 else 112)+(104-9+HO*.6)*math.cos(q))),'head',True) for q in np.linspace(-2.35,2.35,15)]
for k in range(14): wrap.face([inn[k],inn[k+1],rr[0][k+1],rr[0][k]],[(k*4.5,33),(k*4.5+4.5,33),(k*4.5+4.5,36),(k*4.5,36)])
nk=[wrap.ring((0,.010+d,z),rx_,ry_,'neck',14,.95) for z,rx_,ry_,d in((1.418,.112,.112,0),(1.440,.142,.142,0),(1.475,.146,.150,-.002),(1.505,.132,.140,-.002),(1.522,.108,.112,0))]; wrap.tube(nk,[47,43,40,37,36.4],.2,62.8)
rs_=np.random.default_rng(12); SN=rs_.random((48,64))
wrap.paint(0,0,64,48,lambda i,j:T(WHT,4) if j<22 and 14<i<50 and SN[j//1,i]>.90 else T(M,3.4+(.6 if i%3==0 else -.7 if i%3==1 else 0)) if j<36 else T(M,3.4+(.9 if (j+i//5)%4==0 else -.7 if (j+i//5)%4==2 else 0)))
HATS=dict(catb=catb,beret=beret,muffs=muffs,wrap=wrap,trapper=trapper,beanie=beanie,cap=cap,bucket=bucket,frog=frog,party=party,crown=crown)
# ---------------------------------------------------------------- eyewear
def gmesh(kind):
    o=G(16,16)
    def Q(p,uv):
        o.face([o.add(W(c),'head',True) for c in p],[uv]*len(p))
    FR,HI,SI,LE=(2,2),(6,2),(10,2),(14,2)
    for sg in(-1,1):
        cx_,cz_=33.5,103; n=16; ou=[];inn=[]
        for k in range(n):
            a=2*math.pi*(k+.5)/n; s,c=math.sin(a),math.cos(a)
            if kind=='horn': O=(27.5*s,25.5*c);I=(22.3*s,-.6+20.8*c)
            elif kind=='wire' and WHO=='b': f=lambda q:math.copysign(abs(q)**.8,q); th_=1.0 if c>-.25 else .4; O=(25*f(s),1+16.5*f(c));I=((25-2.4*th_)*f(s),1+(16.5-2.6*th_)*f(c))   # oval, heavier top rim
            elif kind=='wire': O=(26*s,24*c);I=(23.8*s,21.8*c)
            elif kind=='sun': f=lambda q:math.copysign(abs(q)**.6,q); O=(28*f(s),1+19*f(c)-(3 if c<0 and s<0 else 0));I=(25*f(s),1+16*f(c)-(3 if c<0 and s<0 else 0))
            else:
                hx=16*math.sin(a)**3; hy=13*math.cos(a)-5*math.cos(2*a)-2*math.cos(3*a)-math.cos(4*a); O=(hx*1.72,hy*1.65+2);I=(hx*1.32,hy*1.25+2)
            ou.append((sg*(cx_+O[0]),cz_+O[1]));inn.append((sg*(cx_+I[0]),cz_+I[1]))
        F=lambda p,e=0:(p[0],gy(p[0])+e,p[1])
        for k in range(n):
            k2=(k+1)%n; Q([F(ou[k]),F(ou[k2]),F(inn[k2]),F(inn[k])],HI if k in(0,1,15) and kind!='wire' else FR); Q([F(ou[k]),F(ou[k2]),F(ou[k2],4),F(ou[k],4)],HI if k<3 or k>13 else FR); Q([F(ou[k],4),F(ou[k2],4),F(inn[k2],4),F(inn[k],4)],FR)
            if kind in('sun','heart'): Q([F(inn[k],1),F(inn[k2],1),(sg*cx_,gy(cx_)+1,cz_)],LE)
        zt=119 if kind in('horn','sun') else 113; h=6 if kind!='wire' else 2.4; x0=58
        Q([(sg*54,gy(54)-.6,zt),(sg*72,gy(72)-.6,zt),(sg*72,gy(72)-.6,zt-h),(sg*56,gy(56)-.6,zt-h-1)],SI if kind=='horn' else FR)
        q=[(sg*72,gy(72),zt),(sg*72,gy(72),zt-h),(sg*82,4,zt-h-1),(sg*82,4,zt-1)]; Q(q,FR); q2=[(x-sg*3,y,z) for x,y,z in q]; Q(q2,FR); Q([q[0],q[3],q2[3],q2[0]],HI)
    b=113 if kind!='wire' else 111; Q([(-9,gy(0)-.5,b),(9,gy(0)-.5,b),(9,gy(0)-.5,b-(6 if kind!='wire' else 2.4)),(-9,gy(0)-.5,b-(6 if kind!='wire' else 2.4))],FR)
    o.paint(0,0,4,16,lambda i,j:T(M,2)); o.paint(4,0,4,16,lambda i,j:T(M,3.6)); o.paint(8,0,4,16,lambda i,j:T(WHT,3)); o.paint(12,0,4,16,lambda i,j:T(BLK,1) if kind=='sun' else T(X,2.6)); return o
EYES=dict(horn=gmesh('horn'),wire=gmesh('wire'),sun=gmesh('sun'),heart=gmesh('heart'))
# ---------------------------------------------------------------- props
scarf=G(48,32); R0=[scarf.ring((0,.018,z),rx,ry,'neck',12,.95) for z,rx,ry in((1.425,.112,.104),(1.45,.128,.118),(1.49,.122,.112),(1.515,.094,.088))]; scarf.tube(R0,[15,10,4,1],.2,47.8)
t0=[(.055,-.115,1.45),(.075,-.150,1.38),(.080,-.160,1.24),(.082,-.158,1.10)]
P0=[[scarf.add((x+d,y+e,z),'spine') for d,e in((-.034,0),(.034,.006),(.034,.030),(-.034,.024))] for x,y,z in t0]
for i in range(3):
    for k in range(4): scarf.face([P0[i][k],P0[i][(k+1)%4],P0[i+1][(k+1)%4],P0[i+1][k]],[(0,16+i*5),(12,16+i*5),(12,21+i*5),(0,21+i*5)])
scarf.paint(0,0,48,16,lambda i,j:T(X,2.8) if i%12<4 else T(M,2.8-(j in(4,10))*1.2)); scarf.paint(0,16,16,16,lambda i,j:T(X,2.8) if j%6<2 else T(M,2.9-(i%4==0)*.8))
tie=G(16,48); K=[(.018,1.448,-.082),(.024,1.41,-.110),(.022,1.38,-.128),(.034,1.20,-.150),(.040,1.10,-.150),(.002,1.045,-.146)]; tv=[[tie.add((s*w,y,z),'spine') for s in(-1,1)] for w,z,y in K]
for i in range(5): tie.face([tv[i][0],tv[i][1],tv[i+1][1],tv[i+1][0]],[(0,i*8),(12,i*8),(12,i*8+8),(0,i*8+8)])
tie.paint(0,0,16,48,lambda i,j:T(X,3) if (i+j)%8<2 else T(M,2.8-(j<8)*.8))
cross=G(48,48); path=[(-.10,.06,1.452),(-.03,-.115,1.405),(.05,-.172,1.28),(.13,-.178,1.12),(.188,-.10,.99),(.20,.02,.95)]; back=[(-.10,.06,1.452),(-.06,.135,1.36),(.04,.155,1.20),(.14,.145,1.05),(.20,.02,.95)]
for pth in(path,back):
    a=[[cross.add((x+d*.6,y,z+d),'spine' if z>1.0 else 'hips') for d in(-.014,.014)] for x,y,z in pth]
    for i in range(len(a)-1): cross.face([a[i][0],a[i][1],a[i+1][1],a[i+1][0]],[(1,33),(1,36),(9,36),(9,33)])
cross.box((.175,-.115,.80),(.255,.095,.955),'hips',dict([('R',(0,0,24,16)),('L',(0,0,24,16)),('*',(26,2,34,14))]),raw=False)
cross.paint(0,0,24,16,lambda i,j:T(GLD,3.6) if j in(8,9) and i in(11,12) else T(M,2.7-(j==7)*1.6-(j>14)-(i in(0,23)))); cross.paint(24,0,12,16,lambda i,j:T(M,2)); cross.paint(0,32,16,6,lambda i,j:T(X,2.5))
pack=G(64,48); pack.box((-.125,.13,1.04),(.125,.27,1.40),'spine',dict([('B',(0,0,28,32)),('T',(30,0,44,8)),('*',(30,8,44,32))]),raw=False); pack.box((-.095,.26,1.06),(.095,.31,1.21),'spine',dict([('B',(0,33,24,47)),('*',(26,34,34,46))]),raw=False)
for s in(-1,1):
    a=[[pack.add((s*(x+d),y,z),'spine') for d in(-.017,.017)] for x,y,z in((.085,.13,1.40),(.095,.03,1.462),(.105,-.085,1.415),(.115,-.146,1.31),(.130,-.13,1.17),(.150,.0,1.10),(.12,.13,1.09))]
    for i in range(6): pack.face([a[i][0],a[i][1],a[i+1][1],a[i+1][0]],[(48,1+i*4),(53,1+i*4),(53,5+i*4),(48,5+i*4)])
pack.paint(0,0,28,32,lambda i,j:T(X,3) if j in(9,10) else T(M,2.8-(j in(0,31) or i in(0,27))*1.3)); pack.paint(28,0,18,33,lambda i,j:T(M,2.2)); pack.paint(0,33,28,15,lambda i,j:T(M,3-(j==2)*2-(i in(0,23))));pack.paint(26,33,12,15,lambda i,j:T(M,2)); pack.paint(47,0,8,30,lambda i,j:T(X,2.6-(i in(1,5))*1))
phones=G(32,16); 
arc=[]
for k in range(9):
    a=math.pi*(k/8)-math.pi/2; arc.append([phones.add(W((math.sin(a)*(96+HO),y,118+math.cos(a)*(TOP+20+HO-118))),'head',True) for y in(-8,12)]+[phones.add(W((math.sin(a)*(90+HO),y,118+math.cos(a)*(TOP+13+HO-118))),'head',True) for y in(-8,12)])
for i in range(8):
    for q in((0,1),(2,3),(0,2),(1,3)): phones.face([arc[i][q[0]],arc[i][q[1]],arc[i+1][q[1]],arc[i+1][q[0]]],[(1,1),(1,4),(5,4),(5,1)])
for s in(-1,1):
    rr=[[phones.add(W((s*x,2+r*math.sin(2*math.pi*k/10),100+r*1.15*math.cos(2*math.pi*k/10))),'head',True) for k in range(10)] for x,r in((80+HO,26),(92+HO,29),(102+HO,24))]; phones.tube(rr,[14,10,8.2],.2,15.8); phones.cap(rr[-1],W((s*(103+HO),2,100)),'head',(20,3),True)
phones.paint(0,0,8,8,lambda i,j:T(M,2.8)); phones.paint(0,8,16,8,lambda i,j:T(M,3) if j<3 else T(BLK,1.6)); phones.paint(16,0,8,8,lambda i,j:T(X,3))
coffee=G(24,16); cr=[coffee.ring((-.250,-.112,z),r_,r_,'hand.R',8) for z,r_ in((.715,.026),(.800,.036),(.805,.039),(.822,.036))]; coffee.tube(cr,[13,5,3.5,1],.2,15.8); coffee.cap(cr[-1],(-.250,-.112,.824),'hand.R',(20,2)); coffee.paint(0,0,16,16,lambda i,j:T(WHT,4) if j<4 else (T(M,2.8) if 6<j<11 else T(CRM,3.4))); coffee.paint(16,0,8,8,lambda i,j:T(WHT,3.6))
balloon=G(32,24); s0=[balloon.add((-.27+dx,-.10,z),'hand.R',True) for z,dx in((.80,-.002),(.80,.002),(1.64,.002),(1.64,-.002))]; balloon.face(s0,[(30,20)]*4); bl=[balloon.ring((-.27,-.10,z),r_,r_,'hand.R',10,raw=True) for z,r_ in((1.64,.012),(1.69,.075),(1.78,.125),(1.88,.135),(1.97,.09))]; balloon.tube(bl,[15,12,9,5,2],.2,27.8); balloon.cap(bl[-1],(-.27,-.10,2.005),'hand.R',(3,1),True); balloon.paint(0,0,28,16,lambda i,j:T(WHT,4) if 22<i<25 and 4<j<8 else T(M,3.2-(j>10)*.8+(j<3)*.6)); balloon.paint(28,16,4,8,lambda i,j:T(WHT,3))
phone=G(24,16); phone.box((-.286,-.108,.625),(-.214,-.092,.775),'hand.R',dict([('F',(0,0,8,15)),('B',(0,0,8,15)),('*',(10,2,14,8))]))      # for the mirror selfie
phone.paint(0,0,8,16,lambda i,j:T(SKY,4) if (i,j) in((1,12),(1,10)) else T(BLK,2 if (i in(1,2,3) and j>8) else 3)); phone.paint(8,0,8,16,lambda i,j:T(BLK,1))
# big ribbed knit muffler: three soft rolls, one tail in front
knitscarf=G(64,64); ks=[knitscarf.ring((0,.012,z),a_,b_,'neck',14,.95) for z,a_,b_ in((1.408,.108,.108),(1.424,.140,.138),(1.448,.146,.146),(1.466,.134,.134),(1.482,.143,.143),(1.503,.137,.138),(1.516,.118,.120),(1.508,.096,.098))]; knitscarf.tube(ks,[23,20,15,12,9,5,2,.4],.2,63.8)
for sg_,x_,L_ in((1,.072,(1.44,1.36,1.22,1.08,.99)),(-1,.058,(1.44,1.37,1.27,1.19))):
    ps=[[knitscarf.add((sg_*x_+d*(1+.15*q),(-.150 if q else -.120)+e-.004*q,z),'spine' if z>1.05 else 'hips') for d,e in((-.040,0),(.040,.006),(.040,.034),(-.040,.028))] for q,z in enumerate(L_)]
    for i in range(len(ps)-1):
        for k in range(4): knitscarf.face([ps[i][k],ps[i][(k+1)%4],ps[i+1][(k+1)%4],ps[i+1][k]],[(0,26+i*8),(16,26+i*8),(16,34+i*8),(0,34+i*8)])
    knitscarf.face(ps[-1],[(0,57),(16,57),(16,58),(0,58)])
knitscarf.paint(0,0,64,24,lambda i,j:T(M,3.3+(.7 if (j+i//6)%4==0 else -.8 if (j+i//6)%4==2 else .1)-(1.2 if j in(11,12,22,23) else 0)))
knitscarf.paint(0,24,18,40,lambda i,j:T(M,3.4+(.8 if i%3==0 else -.7 if i%3==1 else 0)))
# little digital camera on a neck strap
digi=G(48,32)
for s_ in(-1,1):
    a=[[digi.add((s_*(x+d),y,z),'spine') for d in(-.006,.006)] for x,y,z in((.02,.105,1.43),(.082,.05,1.482),(.100,-.06,1.445),(.092,-.128,1.36),(.062,-.150,1.24))]
    for i in range(4): digi.face([a[i][0],a[i][1],a[i+1][1],a[i+1][0]],[(1,29),(3,29),(3,31),(1,31)])
digi.box((-.066,-.192,1.150),(.066,-.150,1.242),'spine',dict([('F',(0,0,26,18)),('*',(28,0,40,10))]),raw=False)
lr=[[digi.add((.012+r_*math.sin(2*math.pi*k/10),y,1.194+r_*math.cos(2*math.pi*k/10)),'spine') for k in range(10)] for r_,y in((.031,-.192),(.030,-.212),(.022,-.212))]; digi.tube(lr,[20,24,27],.2,25.8); digi.cap(lr[-1],(.012,-.206,1.194),'spine',(34,14))
digi.box((-.052,-.182,1.242),(-.030,-.164,1.252),'spine',(28,18,32,22),raw=False)
digi.paint(0,0,26,18,lambda i,j:T(WHT,4) if 2<i<8 and 2<j<6 else T(X,3) if 18<i<24 and j in(3,4) else T(M,3.2-(j>14)*1.1-(j==9 and i<7)*1.5)); digi.paint(28,0,12,10,lambda i,j:T(M,2.7)); digi.paint(0,19,26,9,lambda i,j:T(WHT,2.4-(j>4)*.8+(i%5==0))); digi.paint(30,10,10,8,lambda i,j:T(SKY,1) if (i+j)%5 else T(SKY,4)); digi.paint(28,18,6,6,lambda i,j:T(X,3)); digi.paint(0,28,6,4,lambda i,j:T(BLK,2))
# star hair clips, on the viewer's right
clip=G(16,16)
for dg,z,r_ in((41,150,13),(53,134,10)):
    a=math.radians(dg); o_=W(surf(a,z)+np.array([math.sin(a),-math.cos(a),.1])*(20+HO*.5)); t_=np.array([math.cos(a),math.sin(a),0]); u_=np.array([0,0,1.]); n_=np.array([math.sin(a),-math.cos(a),0])
    pt=[clip.add(np.array(o_)+(t_*math.sin(math.pi*k/5+.2)+u_*math.cos(math.pi*k/5+.2))*HS*r_*(1 if k%2==0 else .48),'head',True) for k in range(10)]; m_=clip.add(np.array(o_)+n_*HS*5,'head',True)
    for k in range(10): clip.face([pt[k],pt[(k+1)%10],m_],[(2+k%2*3,12),(5-k%2*3,12),(4,3)])
clip.paint(0,0,16,16,lambda i,j:T(M,3.8-(j>9)*1.0))
bagh=G(48,32)          # heart shoulder bag
hp_=[(16*math.sin(q)**3/16,(13*math.cos(q)-5*math.cos(2*q)-2*math.cos(3*q)-math.cos(4*q))/16) for q in np.linspace(0,2*math.pi,14,endpoint=False)]
fr_=[[bagh.add((x_,.0+a*.095,.90+b*.092),'hips') for a,b in hp_] for x_ in(.262,.205)]
for f_,k_ in((fr_[0],0),(fr_[1],1)):
    m_=bagh.add((.274 if k_==0 else .198,0,.905),'hips')
    for k in range(14): k2=(k+1)%14; U_=lambda q:(15+hp_[q][0]*13,15-hp_[q][1]*13); bagh.face([f_[k],f_[k2],m_],[U_(k),U_(k2),(15,15)])
bagh.tube([fr_[0],fr_[1]],[4,12],33,47)
for pth in([(-.10,.06,1.452),(-.03,-.115,1.405),(.05,-.172,1.28),(.13,-.178,1.12),(.205,-.07,.99)],[(-.10,.06,1.452),(-.06,.135,1.36),(.04,.155,1.20),(.14,.145,1.05),(.205,.07,.99)]):
    a=[[bagh.add((x+d*.6,y,z+d),'spine' if z>1.0 else 'hips') for d in(-.010,.010)] for x,y,z in pth]
    for i in range(4): bagh.face([a[i][0],a[i][1],a[i+1][1],a[i+1][0]],[(34,20),(34,24),(44,24),(44,20)])
bagh.paint(0,0,32,32,lambda i,j:T(M,3.0+(1 if math.hypot(i-9,j-9)<3 else 0)-(j>20)*.8)); bagh.paint(32,0,16,16,lambda i,j:T(M,2)); bagh.paint(32,18,16,8,lambda i,j:T(X,3))
PROPS=dict(socks=socks,knitscarf=knitscarf,digi=digi,clip=clip,bagh=bagh,phone=phone,phones=phones,scarf=scarf,tie=tie,cross=cross,pack=pack,coffee=coffee,balloon=balloon)
# ---------------------------------------------------------------- room
room=G(256,256); RB=lambda a,b,uv,g='hips':room.box(a,b,g,uv)
def quad(p,uv,g='hips'): room.face([room.add(q,g,True) for q in p],uv)
WY=1.16; WX=2.6; WH_=2.75
for k in range(8): # wall tiles
    x0=-WX+k*WX/4;x1=x0+WX/4; quad([(x0,WY,0),(x1,WY,0),(x1,WY,WH_),(x0,WY,WH_)],[(0,96),(48,96),(48,0),(0,0)])
for s in(-1,1): 
    for k in range(4): y0=WY-k*.65; quad([(s*WX,y0,0),(s*WX,y0-.65,0),(s*WX,y0-.65,WH_),(s*WX,y0,WH_)],[(0,96),(48,96),(48,0),(0,0)])
for i in range(8):
    for j in range(5): x0=-WX+i*.65;y1=WY-j*.65; quad([(x0,y1-.65,0),(x0+.65,y1-.65,0),(x0+.65,y1,0),(x0,y1,0)],[(48,48),(96,48),(96,0),(48,0)])
room.paint(0,0,48,96,lambda i,j:(T(WOD,4-(j in(70,95))*1.6-(i%12==0)*1.0+.0) if False else (T(CRM,4-(j in(71,72))*1.6-(i%16 in(0,))*1.0-(j>92)*1.2) if j>70 else (T(PNK,4) if (i%16 in(7,8,9) and j%16 in(7,8)) or (i%16==8 and j%16 in(6,9)) else fx('ffe9b8')[0] if (i//8)%2 else fx('ffdf9f')[0]))))
room.paint(48,0,48,48,lambda i,j:T(WOD,3.0+((j//8*37+(i+(j//8)*19)//24*13)%3-1)*.55-(j%8==0)*1.3-((i+(j//8)*19)%24==0)*1.2))
# wardrobe
wx0,wx1=DX; wt=2.08; wd=(100,0,124,60)
RB((wx0-.03,DY,.0),(wx0+.02,1.12,wt),wd);RB((wx1-.02,DY,0),(wx1+.03,1.12,wt),wd);RB((wx0-.06,DY-.03,wt),(wx1+.06,1.13,wt+.10),(100,62,148,70));RB((wx0,DY,0),(wx1,1.12,.12),(100,62,148,70)); quad([(wx0,1.10,0),(wx1,1.10,0),(wx1,1.10,wt),(wx0,1.10,wt)],[(126,60),(150,60),(150,0),(126,0)])
RB((wx0,.62,1.70),(wx1,.64+.44,1.74),(100,62,148,70)); RB((wx0+.02,.82,1.60),(wx1-.02,.85,1.625),(152,60,156,64))
RB((-1.24,.68,1.74),(-.92,1.0,1.95),(160,0,184,16)); RB((-.80,.70,1.74),(-.44,1.0,1.90),(160,18,184,32))
hang=[(RED,0),(SKY,1),(GLD,2),(GRN,3),(PNK,4),(WHT,5),(fx('2b3a66','3b4f86','5068a6','6d86c2','93a9da'),6)]
for q,(P,k) in enumerate(hang):
    x=-1.22+q*.135; h=.62+.18*(q%3); a0=100+q*12; room.paint(a0,72,12,40,lambda i,j,P=P,k=k:T(P,2.8-(i%4==0)*1.1+(j<3)*.8) if not(k%3==1 and j%8<3) else T(WHT,3.6)); RB((x-.045,.70,1.56-h),(x+.045,.98,1.56),(a0,72,a0+11.8,111)); RB((x-.006,.83,1.56),(x+.006,.842,1.61),(152,60,156,64))
for s,b in((0,'doorL'),(1,'doorR')):
    a=(wx0,DY-.035,.12) if s==0 else ((wx0+wx1)/2,DY-.035,.12); e=((wx0+wx1)/2-.004,DY,wt) if s==0 else (wx1,DY,wt); r=(0,100,40,196); room.box(a,e,b,dict([('F',r if s==0 else (40,100,0,196)),('B',(44,100,84,196)),('*',(152,2,156,58))]))
room.paint(100,0,24,60,lambda i,j:T(WOD,2.4+(.6 if (i*7+j//9)%5==0 else 0))); room.paint(126,0,24,60,lambda i,j:T(WOD,.9+(.3 if i%6==0 else 0))); room.paint(100,62,48,8,lambda i,j:T(WOD,3.4-(j>5)*1.3)); room.paint(150,0,8,70,lambda i,j:T(WOD,2) if j<59 else T(GLD,3))
room.paint(0,100,40,96,lambda i,j:T(GLD,3.4) if 34<i<38 and 44<j<54 else T(WOD,3.0+(-1.4 if (i in(5,34) and (5<j<43 or 52<j<91)) or (j in(5,43,52,91) and 5<=i<=34) else 0)+(.8 if (i in(6,) and (5<j<43 or 52<j<91)) else 0)+(.35 if (i*5+j//11)%4==0 else 0)-(i in(0,39) or j in(0,95))*1.2))
room.paint(44,100,40,96,lambda i,j:T(SKY,4-(abs((i+j)%34-10)<3)*-1+(-1.0 if j>70 else 0)) if 6<i<33 and 8<j<84 else T(WOD,2.6)); room.paint(160,0,24,16,lambda i,j:T(CRM,3-(j<4)*.8+(i in(11,12))*-1)); room.paint(160,18,24,14,lambda i,j:T(PNK,2.6-(j<4)*.8))
# standing mirror
RB((.92,.78,.0),(1.62,.84,2.0),dict([('F',(88,100,128,196)),('*',(152,2,156,58))])); RB((.98,.62,0),(1.56,1.0,.05),(100,62,148,70))
room.paint(88,114-14,40,96,lambda i,j:T(SKY,3+(1 if abs((i*1.3+j)%46-14)<4 else 0)-(j>74)*.7) if 3<i<36 and 3<j<90 else T(GLD,3-(i in(0,39,3,36) or j in(0,95,3,90))*1.3))
# window
quad([(.02,WY-.01,1.15),(.72,WY-.01,1.15),(.72,WY-.01,2.15),(.02,WY-.01,2.15)],[(186,64),(234,64),(234,0),(186,0)])
def win(i,j):
    if i in(0,1,2,45,46,47,23,24) or j in(0,1,2,61,62,63,31,32): return T(WHT,4-(i in(2,47,24) or j in(2,63,32))*1.3)
    for cx0,cy0,rr0 in((13,20,5),(19,18,6),(25,21,5),(34,40,5),(39,41,4)):
        if math.hypot(i-cx0,(j-cy0)*1.3)<rr0: return T(WHT,4)
    return T(SKY,1.6+j/64*2)
room.paint(186,0,48,64,win)
for s in(0,1):
    x=.02-.16+s*.70+(0 if s==0 else .16); RB((x,WY-.07,1.02),(x+.16,WY-.02,2.24),(236,0,250,64))
room.paint(236,0,16,64,lambda i,j:T(PNK,3.3-(i%5==0)*1.3+(i%5==2)*.6)); RB((-.20,WY-.09,2.22),(.95,WY-.02,2.28),(100,62,148,70))
# rug, plant, stool with lamp, shoe boxes, poster
c0=room.add((0,-.02,.006),'hips',True); ro=[[room.add((math.sin(2*math.pi*k/20)*r_*1.25,-.02-math.cos(2*math.pi*k/20)*r_,.006),'hips',True) for k in range(20)] for r_ in(.78,.56,.30)]
for q,(u,vv) in enumerate(((132,100),(140,100))): 
    for k in range(20): k2=(k+1)%20; room.face([ro[q][k],ro[q][k2],ro[q+1][k2],ro[q+1][k]],[(u+1,vv+1+(k%2)*8)]*4 if q==0 else [(u+1,vv+1)]*4)
for k in range(20): room.face([ro[2][k],ro[2][(k+1)%20],c0],[(148,101)]*3)
room.paint(130,98,8,8,lambda i,j:T(RED,2.8)); room.paint(130,106,8,8,lambda i,j:T(RED,3.4)); room.paint(138,98,8,16,lambda i,j:T(CRM,4)); room.paint(146,98,8,16,lambda i,j:T(SKY,2.4))
RB((1.86,.55,0),(2.14,.83,.34),(160,34,176,50)); room.paint(160,34,16,16,lambda i,j:T(RED,3-(j<3)*-1-(j==3)*1.5))
for k in range(11):
    a=k*2.4; l=.34+.12*(k%3); h=.34+.10*(k%4)+.25; bx,by=2.0,.69; tx,ty=bx+math.cos(a)*l,by+math.sin(a)*l*.7; nx,ny=-math.sin(a)*.07,math.cos(a)*.07; mx,my=bx+math.cos(a)*l*.55,by+math.sin(a)*l*.4
    quad([(bx,by,.33),(mx+nx,my+ny,h+.12),(tx,ty,h+.08+.1*(k%2)),(mx-nx,my-ny,h+.12)],[(180,50),(178,42),(180,35),(184,42)])
room.paint(177,34,8,18,lambda i,j:T(GRN,2.6+(i in(3,))*1.4-(j>12)*.8))
RB((-2.25,.52,0),(-1.72,.95,.46),(100,0,124,60)); RB((-1.78,.70,.46),(-1.96,.76,.80),(152,60,156,64)); la=[[room.add((-1.99+math.sin(2*math.pi*k/8)*r_,.73+math.cos(2*math.pi*k/8)*r_,z),'hips',True) for k in range(8)] for z,r_ in((.78,.17),(1.02,.10))]; room.tube(la,[60,50],186,200); room.paint(186,66,16,12,lambda i,j:T(GLD,4)); 
for i in range(2): room.f[-1-i]
for f_ in range(len(room.f)-8,len(room.f)): room.uv[f_]=[(190/256,70/256)]*4
for q,(z,P0_) in enumerate(((0,160),(.16,160))): RB((-1.0+.05*q,.24,z),(-.62+.05*q,.52,z+.155),(160,(0 if q else 18),184,(16 if q else 32)))
quad([(-2.2,WY-.01,1.35),(-1.62,WY-.01,1.35),(-1.62,WY-.01,2.1),(-2.2,WY-.01,2.1)],[(186,152),(218,152),(218,112),(186,112)])
def poster(i,j):
    if i in(0,31) or j in(0,39): return T(WHT,4)
    x,y=(i-15.5)/9.5,(j-17)/10; r=x*x*(1 if y<0 else 1+y*1.1)+y*y
    if r<1: return T(BLK,0) if ((abs(x)-.42)/.24)**2+((y-.08+abs(x)*.25)/.33)**2<1 else T(GRN,4 if r<.8 else 2.6)
    if (i*7+j*13)%41==0: return T(GLD,4)
    return fx('3a2f6b')[0] if j<32 else fx('54458f')[0]
room.paint(186,112,32,40,poster)
# ---------------------------------------------------------------- export
def pack_(o,amb=.62,flat=False):
    v=np.array(o.v); nrm=np.zeros_like(v)
    for f in o.f:
        p=v[f]; n=np.zeros(3)
        for i in range(1,len(f)-1): n+=np.cross(p[i]-p[0],p[i+1]-p[0])
        for i in f: nrm[i]+=n
    nrm/=np.maximum(np.linalg.norm(nrm,axis=1,keepdims=True),1e-9); L=np.array([-.45,-.75,.62]); L/=np.linalg.norm(L)
    d=nrm@L
    if flat: d=np.abs(d)
    sh=np.clip(amb+(1.06-amb)*np.maximum(0,d)**.9,0,1.1); sh[nrm[:,2]<-.5]*=.85
    key={};P=[];Uv=[];Bn=[];Sh=[];I=[]
    for f,uv in zip(o.f,o.uv):
        q=[]
        for i,(a,b) in zip(f,uv):
            kk=(i,round(a*8192),round(b*8192))
            if kk not in key: key[kk]=len(P)//3; P+= [int(round(c*8000)) for c in v[i]]; Uv+=[int(np.clip(a,0,1)*65535),int(np.clip(b,0,1)*65535)]; Bn.append(BONES.index(o.g[i])); Sh.append(int(sh[i]/1.1*255))
            q.append(key[kk])
        for i in range(1,len(q)-1): I+=[q[0],q[i],q[i+1]]
    t=o.t.reshape(-1,3).round().astype(int); pal,idx=np.unique(t,axis=0,return_inverse=True); assert len(pal)<256,len(pal)
    b=lambda a,ty:base64.b64encode(np.array(a,ty).tobytes()).decode()
    return dict(p=b(P,'<i2'),u=b(Uv,'<u2'),b=b(Bn,'u1'),s=b(Sh,'u1'),i=b(I,'<u2'),w=o.W,h=o.H,t=b(idx.reshape(-1),'u1'),pal=pal.tolist())
D=dict(bones=[[*[round(c,4) for c in JO[n][0]],JO[n][1]] for n in BONES],names=BONES,skin=[[int(v) for v in c] for c in SK[1:]],mesh={})
PRE='' if WHO=='a' else WHO+'.'
def put(cat,d,amb=.62):
    for k,o in d.items(): D['mesh'][PRE+cat+'.'+k]=pack_(o,.88 if k in('knitscarf','wrap') else amb)
put('head',HEAD,.76)
for k in ('hair','tuft','neck'): D['mesh'][PRE+'head.'+k]['t']='@'+PRE+'head.skin'   # one shared head sheet
put('hat',HATS,.66);put('eyes',EYES,.9)
if WHO=='a':
    put('top',TOPS);put('outer',OUTER);put('bottom',BOTTOMS);put('shoes',SHOES,.7);put('prop',PROPS,.7);D['mesh']['body']=pack_(body,.7);D['mesh']['room']=pack_(room,.80,True)
else: put('prop',{'phones':phones,'clip':clip},.7)
if cbody: D['mesh']['c.body']=pack_(cbody,.74)
D['face']={}
for n_,F_ in FACES.items():
    pal,idx=np.unique(F_.reshape(-1,3).round().astype(int),axis=0,return_inverse=True); D['face'][n_]=dict(w=TW,h=TH,pal=pal.tolist(),t=base64.b64encode(idx.reshape(-1).astype('u1').tobytes()).decode())
json.dump(D,open(os.path.join(HERE,f'part_{WHO}.json'),'w'))
