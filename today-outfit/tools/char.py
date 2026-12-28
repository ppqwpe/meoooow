import bpy,os,sys,math,numpy as np
from mathutils import Vector,Matrix
from PIL import Image
WHO=sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else sys.argv[1]; FINAL='final' in sys.argv
OUT=f'out/{WHO}/'; A=WHO=='a'; CC=WHO=='c'; os.makedirs(OUT,exist_ok=True); os.makedirs('out/render',exist_ok=True)
R=lambda *c: np.array(c,float)
SK=R((84,48,44),(134,84,70),(178,122,98),(212,156,126),(234,186,152),(246,210,180)) if A else R((92,54,52),(150,98,88),(196,142,126),(228,178,158),(245,208,188),(253,228,212))
HR=R((16,13,14),(29,23,23),(45,35,32),(64,49,43),(90,70,59)) if A else R((20,14,14),(36,25,23),(54,38,33),(76,54,45),(104,76,62))
if CC: SK=R((112,66,62),(170,112,100),(212,156,138),(238,192,170),(251,220,202),(255,237,224)); HR=R((18,13,15),(33,25,26),(50,38,37),(74,57,53),(150,122,108))
WH=R((112,118,134),(146,151,164),(178,181,188),(206,207,208),(230,229,223))
DN=R((20,28,48),(30,43,72),(43,61,98),(60,83,126),(84,110,152))
TL=R((6,44,54),(8,70,80),(12,102,110),(24,136,140),(70,176,172))
OR=R((92,34,14),(142,56,18),(190,82,24),(224,110,36),(244,148,70))
KN=R((44,16,18),(72,26,27),(100,38,36),(128,54,48),(150,74,62))
rng=np.random.default_rng(4); g=lambda x,m,s: math.exp(-((x-m)/s)**2)
def pal(P,t): return P[int(np.clip(round(t),0,len(P)-1))]
def seg(px,py,x0,y0,x1,y1):
    dx,dy=x1-x0,y1-y0; t=np.clip(((px-x0)*dx+(py-y0)*dy)/(dx*dx+dy*dy),0,1); return math.hypot(px-x0-t*dx,py-y0-t*dy),t
# ------------------------------------------------------------------ mesh helper
class B:
    def __init__(s): s.v=[];s.f=[];s.uv=[];s.g=[]
    def add(s,p,g): s.v.append(tuple(map(float,p))); s.g.append(g); return len(s.v)-1
    def face(s,idx,uv): s.f.append(list(idx)); s.uv.append([(u/256,1-v/256) for u,v in uv])
hd,bd,gl=B(),B(),B()
# ------------------------------------------------------------------ HEAD: one closed grid, no front/back seam
# row: z(mm above chin), half width, front y, back y   (y forward is negative)
ROW=[(0,31 if A else 27,-79,20),(8,46 if A else 40,-87,34),(23,58 if A else 52,-85,52),(43,67.5 if A else 62.5,-90,66),(64,73 if A else 69,-88,78),(86,76.5 if A else 72.5,-87,88),(106,76.5 if A else 74,-83,94),(124,77.5 if A else 75.5,-87,97),(148,78,-87,97),(174,76,-79,91),(198,66,-60,75),(215,46,-34,50),(224,20,-10,24)]
if CC: ROW=[(0,22,-78,18),(8,37,-85,33),(23,52,-85,51),(43,65.5,-88,65),(64,74,-87,77),(86,76.5,-86,88),(106,76.5,-83,94),(124,76.5,-85,97),(148,77.5,-87,97),(174,75.5,-79,91),(198,66,-60,75),(215,46,-34,50),(224,20,-10,24)]
NZ=len(ROW); N=20; TW,TH=176,80
RZ=np.array([r[0] for r in ROW],float); TOP=226.
def surf(th,z):          # th 0=front .. 2pi, any z
    w=np.interp(z,RZ,[r[1] for r in ROW]); yf=np.interp(z,RZ,[r[2] for r in ROW]); yb=np.interp(z,RZ,[r[3] for r in ROW])
    s,c=math.sin(th),math.cos(th); x=w*math.copysign(abs(s)**.86,s); y=(yf if c>0 else yb)*abs(c)**(.80 if c>0 else .9)
    k=max(0,1-z/92.); zz=z+k*(y-yf)*.27                 # jaw line climbs towards the ear
    if z<43: x*=1+.05*(1-z/43)*np.clip((y-yf)/60,0,1)
    return np.array([x,y,zz])
HS=(1.2 if A else 1.60 if CC else 1.23)/1000; VZ=.88 if CC else 1; Z0=1.492
def W(p): return (p[0]*HS,p[1]*HS+.012,Z0+p[2]*HS*VZ)
def huv(k,z): return (np.clip(k/N*TW,.4,TW-.4),np.clip((TOP-z)/TOP*TH,.4,TH-.4))
ids=[[hd.add(W(surf(2*math.pi*k/N,r[0])),'head') for k in range(N)] for r in ROW]
for i in range(NZ-1):
    for k in range(N):
        k2=(k+1)%N; hd.face([ids[i][k],ids[i][k2],ids[i+1][k2],ids[i+1][k]],[huv(k,RZ[i]),huv(k+1,RZ[i]),huv(k+1,RZ[i+1]),huv(k,RZ[i+1])])
top=hd.add(W((0,6,TOP)),'head'); bot=hd.add(W((0,-10,26)),'head')
for k in range(N):
    k2=(k+1)%N; hd.face([ids[-1][k],ids[-1][k2],top],[huv(k,222),huv(k+1,222),huv(k+.5,225)]); hd.face([ids[0][k2],ids[0][k],bot],[(180,100),(190,100),(185,108)])
# nose
def nz(x,y,z): return hd.add(W((x,y,z)),'head')
def xu(x): return (np.sign(x)*(abs(x)/75.)**(1/.86))      # sin(theta)
def nuv(x,z): return ((math.asin(np.clip(xu(x),-1,1))/(2*math.pi)*TW)%TW,(TOP-z)/TOP*TH)
nw=15.5 if A else 9.5 if CC else 17
b0=nz(0,-86,112);b1=nz(0,-91.5 if CC else -96,92);tip=nz(0,-95.5 if CC else -105.5,75 if CC else 73.5);bs=nz(0,-88 if CC else -91,66 if CC else 63)
if CC: b0=nz(0,-85,92);b1=nz(0,-89,84)
for sg in (-1,1):
    s0=nz(sg*(4.5 if CC else 9),-84 if CC else -83,90 if CC else 108);s1=nz(sg*(11 if A else 7 if CC else 12.5),-85,82 if CC else 88);wg=nz(sg*nw,-86.5 if CC else -88,72 if CC else 70);wb=nz(sg*(6.5 if CC else 11),-87.5 if CC else -89,66 if CC else 63); T=[(188,116),(200,116),(200,124)]
    lit=3.7 if sg<0 else 3.2; col=[(180 if sg<0 else 192,112),(188 if sg<0 else 200,112),(188 if sg<0 else 200,120)]
    for t,u in (((b0,s0,s1),col),((b0,s1,b1),col),((b1,s1,wg),col),((b1,wg,tip),col),((tip,wg,wb),[(204,112),(212,112),(212,120)]),((tip,wb,bs),[(204,112),(212,112),(212,120)])):
        t=list(t); a,b,c=[Vector(hd.v[i]) for i in t]
        if (b-a).cross(c-a).dot(Vector((sg*.6,-1,.05)))<0: t=t[::-1]
        hd.face(t,u)
# ears (the bob covers them)
for sg in (() if CC else (-1,1)):
    ol=[(11,24),(12,13),(16,7),(24,5),(31,9),(35,18),(34,34),(32,46),(28,52),(22,53),(17,46),(13,36)]
    ep=lambda u,v,o: hd.add(W((sg*(75.5+o),-2+(u-9)*1.05,122-(v-3)*1.05)),'head'); c=ep(23,28,4); e=[ep(u,v,1.5+max(0,u-9)*.55) for u,v in ol]; bk=ep(20,30,-6)
    for k in range(12):
        k2=(k+1)%12; f=[c,e[k],e[k2]];u=[(208+23,28),(208+ol[k][0],ol[k][1]),(208+ol[k2][0],ol[k2][1])]; h=[bk,e[k2],e[k]]
        if sg<0: f=f[::-1];u=u[::-1];h=h[::-1]
        hd.face(f,u); hd.face(h,[(182,102),(190,102),(186,108)])
# hair shell -------------------------------------------------------------------
KH=40; TS=[0,.22,.5,.78] if A else [0,.09,.22,.40,.58,.76,.89,.965] if CC else [0,.13,.28,.46,.66,.85]
def edge(a):             # hair edge height (mm) by angle in degrees 0..180 (signed for the bob: + is the viewer's right)
    if CC: return np.interp(abs(a),[0,30,45,54,62,70,110,180],[148,142,134,112,78,66,64,60])      # only the scalp under the locks
    if A: return np.interp(a,[0,20,38,50,58,64,78,84,92,112,124,150,180],[173,172,168,160,140,112,100,112,128,122,72,58,56])
    return np.interp(a,[0,18,36,50,58,66,80,90,104,120,150,180],[139,137,136,130,108,92,86,100,96,60,42,40])
def off(t): return np.interp(t,[0,.22,.5,.78,1],[3.5,8,12,12,14]) if A else np.interp(t,[0,.13,.28,.46,.66,.85,1],[8,16,23,25,21,18,17])
r2=np.random.default_rng(9 if A else 21); jag=r2.uniform(-1,1,KH)
def hz(k,t):
    a=360*k/KH; a=a if a<=180 else 360-a; e=edge(360*k/KH if CC and k<=KH/2 else -a if CC else a); f=(k%2)*(5 if A or CC else 9)*(1 if a<62 else .55)+jag[k%KH]*(2 if A else 3); return e-f+(TOP+2-(e-f))*(t if t else 0)
def hp(k,t):
    if CC:               # one smooth bell: full at the ears, tucked under at the tips
        th=2*math.pi*k/KH; z=hz(k,t); d=abs((360*k/KH+180)%360-180); q=np.clip((d-44)/18,0,1); bk=np.clip((d-105)/45,0,1); n=np.array([math.sin(th),-math.cos(th),0])
        p=surf(th,max(min(z,224),100-24*bk)); u=t**1.6; p=p+n*(np.interp(t,[0,.15,1],[3,7,7])*(1-u*.4)); p[2]=z+15*u; return p
    th=2*math.pi*k/KH; z=hz(k,t); p=surf(th,min(z,224)); o=off(t); n=np.array([math.sin(th),-math.cos(th),0]); u=t**1.6
    p=p+n*o*(1-u*.45); p[2]=(p[2] if z<92 else z)+o*u*1.25; 
    if t>0: p=p+np.array([0,0,1])*r2.uniform(-1.2,1.2)+n*(r2.uniform(-1.5,1.5) if A else 3.2*math.sin(k*math.pi/2+t*19)+r2.uniform(-1.8,1.8))
    return p
HU,HV=0,84; HWID,HH=176,56
hids=[[hd.add(W(hp(k,t)),'head') for k in range(KH)] for t in TS]
def hu(k,t): return (HU+np.clip(k/KH*HWID,.4,HWID-.4),HV+np.clip((1-t)*HH,.4,HH-.4))
for i in range(len(TS)-1):
    for k in range(KH):
        k2=(k+1)%KH; hd.face([hids[i][k],hids[i][k2],hids[i+1][k2],hids[i+1][k]],[hu(k,TS[i]),hu(k+1,TS[i]),hu(k+1,TS[i+1]),hu(k,TS[i+1])])
crown=hd.add(W((0,16,TOP+(15 if A or CC else 19))),'head')
for k in range(KH): hd.face([hids[-1][k],hids[-1][(k+1)%KH],crown],[hu(k,TS[-1]),hu(k+1,TS[-1]),hu(k+.5,1)])
for k in range(KH):     # underside of the hair edge
    k2=(k+1)%KH; q=[hd.add(W(surf(2*math.pi*j/KH,hz(j%KH,0)+3)),'head') for j in (k,k+1)]; hd.face([hids[0][k2],hids[0][k],q[0],q[1]],[(HU+4,HV+HH-1)]*4)
LV=166; LW,LHH=22,58     # eight painted lock tiles below the hair sheet
NL=[0]
def lock3(d0,z0,o0,w,d1,z1,o1,bulge=4,ridge=5,lean=0,shine=0):
    """one pointed lock: root angle/height/offset, half width in degrees, tip angle/height/offset"""
    S=[0,.18,.38,.58,.78,1]; WW=[.62,1,1.06,.94,.64,0]; q=NL[0]%4+(0 if shine else 4); NL[0]+=1; rows=[]
    def pt(d,z,o):
        t=math.radians(d); n=np.array([math.sin(t),-math.cos(t),0]); p=surf(t,min(max(z,92),223))+n*o; p[2]=z+np.interp(z,[160,190,210,226],[0,14,20,21]); return p
    for s_,k in zip(S,WW):
        d=d0+(d1-d0)*s_**1.15+lean*math.sin(math.pi*s_); z=z0+(z1-z0)*s_; o=o0+(o1-o0)*s_+bulge*math.sin(math.pi*s_)
        rows.append([pt(d,z,o)] if k==0 else [pt(d-w*k,z+3*k,o-1.5),pt(d,z,o+ridge*min(1,k)),pt(d+w*k,z+3*k,o-1.5)])
    I=[[hd.add(W(p),'head') for p in r] for r in rows]; u0=q*LW+1; U=(u0,u0+LW/2-1,u0+LW-2); V=[LV+.6+s_*(LHH-1.4) for s_ in S]
    for i in range(5):
        for k in range(2):
            if len(I[i+1])==1: f,u=[I[i][k],I[i+1][0],I[i][k+1]],[(U[k],V[i]),(U[1],V[i+1]),(U[k+1],V[i])]
            else: f,u=[I[i][k],I[i+1][k],I[i+1][k+1],I[i][k+1]],[(U[k],V[i]),(U[k],V[i+1]),(U[k+1],V[i+1]),(U[k+1],V[i])]
            hd.face(f,u)
if CC:                 # a short layered cut built from pointed locks, three layers deep
    # under layer: long side pieces hugging the cheeks, nape
    for d,w,d1,z1,o1 in ((57,12,53,36,3),(76,14,68,8,5),(97,14,95,20,9),(118,14,120,28,10),(140,14,144,24,9),(162,14,165,30,8),(180,12,181,20,8)):
        lock3(d,165,3,w,d1,z1,o1,7)
        if d<180: lock3(-d,165,3,w,-d1,z1-3,o1,7)
    # middle layer: shorter, flicking outwards
    for d,z1 in ((84,66),(110,72),(138,66),(166,72)):
        lock3(d,178,4,17,d+6,z1,19,7); lock3(-d,178,4,17,-d-6,z1-5,19,7)
    # fringe: spikes that lean towards the middle, the longest one between the eyes
    for d,w,d1,z1 in ((-56,9,-52,78),(-43,10,-43,110),(-28,10,-30,118),(-14,10,-9,101),(2,9,7,113),(16,10,21,120),(31,10,33,116),(46,10,46,106),(57,8,53,74)):
        lock3(d*.86,196,4,w*1.2,d1,z1,7,7,4,-2 if d<0 else 2)
    # crown layer: a star of broad locks falling from the parting
    for d,z1 in ((-64,120),(-34,140),(-6,148),(22,142),(52,128),(82,112),(112,106),(144,112),(176,104),(-94,108),(-124,114),(-152,106)):
        lock3(d,225,10,34,d+(6 if d>0 else -6),z1,19 if abs(d)>50 else 14,7,4,0,1)
def curl(deg,z,rad,out,tw=0):      # one soft lock: a squashed five-sided ball half sunk in the shell
    a=math.radians(deg); p=surf(a,min(z,222)); n=np.array([math.sin(a),-math.cos(a),.35 if z>190 else 0]); t=np.array([math.cos(a),math.sin(a),0]); up=np.array([0,0,1.]); c=p+n*out; c[2]=z+(6 if z>190 else 0)
    rr=[]
    for h,w in ((-.55,.80),(.45,.92)):
        rr.append([hd.add(W(c+up*rad*h+(t*math.sin(2*math.pi*q/5+tw)+n*.8*math.cos(2*math.pi*q/5+tw))*rad*w),'head') for q in range(5)])
    a_=hd.add(W(c+up*rad*1.05+t*rad*.2),'head'); b_=hd.add(W(c-up*rad*1.15-t*rad*.25+n*rad*.15),'head'); u0=(deg%360)/360*150+6; v0=HV+14+(z*1.7)%20
    for q in range(5):
        q2=(q+1)%5; hd.face([rr[0][q],rr[0][q2],rr[1][q2],rr[1][q]],[(u0+q*2,v0+7),(u0+q*2+2,v0+7),(u0+q*2+2,v0+2),(u0+q*2,v0+2)]); hd.face([rr[1][q],rr[1][q2],a_],[(u0+q*2,v0+2),(u0+q*2+2,v0+2),(u0+q*2+1,v0)]); hd.face([rr[0][q2],rr[0][q],b_],[(u0+q*2+2,v0+7),(u0+q*2,v0+7),(u0+q*2+1,v0+10)])
if not A and not CC:
    for q,(dg,z,rad,o) in enumerate([(-54,137,11,9),(-40,143,12,9),(-25,141,12.5,9),(-9,144,12,9),(7,141,13,9),(22,144,12,9),(37,140,12.5,9),(52,137,11,9),(-72,112,11,8),(72,110,11,8),(-84,132,14,15),(84,133,14,15),(-98,118,11,13),(98,116,11,13),(-122,92,13,12),(122,90,13,12),(-145,70,13,10),(145,72,13,10),(-165,58,12,9),(165,60,12,9),(180,64,13,10),(-108,142,15,18),(108,143,15,18),(-135,120,15,18),(135,118,15,18),(-160,100,15,18),(162,102,15,18),(-66,158,13,18),(66,157,13,18),(-30,166,12,18),(32,167,12,18),(0,170,12,18)]): curl(dg,z,rad,o,q*1.3)
tuft=[(-44,-40,214,-15,-16,12),(-27,-56,222,-9,-22,13),(-9,-62,226,5,-24,15),(10,-60,227,12,-20,12),(29,-54,222,8,-24,14),(46,-38,213,17,-12,11),(-34,-14,230,-14,-10,11),(-12,-26,236,-9,-16,12),(12,-24,237,10,-18,13),(34,-10,230,15,-9,10),(-16,14,236,-10,-4,9),(16,18,235,12,-6,9)] if A else [(2,6,256,22,-16,17),(-5,14,255,-20,2,9)] if CC else [(-10,14,243,-10,8,9),(8,18,243,10,10,8)]
if not A and not CC:
    for q,(dg,z,rad,o) in enumerate([(-45,196,14,18),(-12,202,14,16),(22,200,14,17),(55,194,14,18),(90,192,15,18),(130,196,15,17),(172,194,15,18),(-140,195,15,17),(-95,193,15,18),(-20,222,14,12),(45,223,14,12),(120,222,14,12),(-120,222,14,12),(180,224,13,12)]): curl(dg,z,rad,o,q*1.9)
for x,y,z,dx,dy,dz in tuft:
    a=[nz(x-13,y,z-9),nz(x+13,y,z-9),nz(x,y+20,z-7),nz(x+dx,y+dy*.7,z-5+dz)]
    for t in ((0,1,3),(1,2,3),(2,0,3)): hd.face([a[i] for i in t],[(30,HV+14),(38,HV+14),(34,HV+4)])
# neck
def ring(b,c,rx,ry,g_,n=8,sup=1.0):
    r=[]
    for k in range(n):
        a=2*math.pi*k/n; x=math.sin(a);y=-math.cos(a); x=math.copysign(abs(x)**sup,x);y=math.copysign(abs(y)**sup,y)
        r.append(b.add((c[0]+x*rx,c[1]+y*(ry if not isinstance(ry,tuple) else (ry[0] if y<0 else ry[1])),c[2]),g_))
    return r
def tube(b,rs,vs,u0,u1):
    n=len(rs[0])
    for i in range(len(rs)-1):
        for k in range(n):
            k2=(k+1)%n; ua=u0+(u1-u0)*k/n; ub=u0+(u1-u0)*(k+1)/n; b.face([rs[i][k],rs[i+1][k],rs[i+1][k2],rs[i][k2]],[(ua,vs[i]),(ua,vs[i+1]),(ub,vs[i+1]),(ub,vs[i])])
nk_=.056 if A else .047 if CC else .051
tube(hd,[ring(hd,(0,.018,1.575),nk_-.002,nk_-.002,'neck',10),ring(hd,(0,.022,1.495),nk_,nk_,'neck',10),ring(hd,(0,.03,1.425),.070,.066,'spine',10)],[146,154,162],1,63)
# ------------------------------------------------------------------ glasses
def gy(x): return np.interp(abs(x),[0,15,45,70,78],[-101,-99,-96,-86,-76])
def G(p,uv,want):
    I=[gl.add(W(c),'head') for c in p]; a,b,c=[Vector(gl.v[i]) for i in I[:3]]
    if (b-a).cross(c-a).dot(Vector(want))<0: I=I[::-1]
    gl.face(I,uv)
sw_=lambda i:[(4+i*12,232),(10+i*12,232),(10+i*12,240),(4+i*12,240)]
DK,LT,SV=sw_(0),sw_(1),sw_(2)
cxg,czg=(33.5,103)
NS=14
for sg in (-1,1):
    if A: ro,ri,zo,zi,td=(27.5,22.3),None,25.5,20.6,4
    ou=[];inn=[]
    for k in range(NS):
        a=2*math.pi*(k+.5)/NS; s,c=math.sin(a),math.cos(a)
        if A: ou.append((sg*(cxg+27.5*s),czg+25.5*c)); inn.append((sg*(cxg+22.3*s),czg-.6+20.8*c))
        else:
            sq=lambda q:math.copysign(abs(q)**.8,q); th=1.0 if c>-.2 else .45
            ou.append((sg*(cxg+25*sq(s)),czg+1+16.5*sq(c))); inn.append((sg*(cxg+(25-2.5*th)*sq(s)),czg+1+(16.5-2.7*th)*sq(c)))
    td=4 if A else 1.5; base=DK if A else SV
    for k in range(NS):
        k2=(k+1)%NS; o1,o2,i1,i2=ou[k],ou[k2],inn[k],inn[k2]; F=lambda p,o=0:(p[0],gy(p[0])+o,p[1]); m=(o1[0]+o2[0]-2*sg*cxg,o1[1]+o2[1]-2*czg)
        G([F(o1),F(o2),F(i2),F(i1)],LT if A and m[1]>30 and m[0]<8 else base,(0,-1,0)); G([F(o1,td),F(o2,td),F(i2,td),F(i1,td)],base,(0,1,0))
        G([F(o1),F(o2),F(o2,td),F(o1,td)],LT if A and m[1]>20 else base,(m[0],0,m[1])); G([F(i1),F(i2),F(i2,td),F(i1,td)],base,(-m[0],0,-m[1]))
    zt=121 if A else 114
    if A:
        G([(sg*54,gy(54)-.6,122),(sg*70,gy(70)-1,123),(sg*70,gy(70)-1,112.5),(sg*59,gy(59)-.6,110)],DK,(0,-1,0)); G([(sg*60,gy(60)-2,119.6),(sg*67,gy(67)-2,120),(sg*67,gy(67)-2,116.4),(sg*60,gy(60)-2,116)],SV,(0,-1,0))
        zt,zb=121,114.5
    else: zt,zb=115,112.2; G([(sg*56,gy(56)-.5,115.5),(sg*73,gy(73)-.5,116),(sg*73,gy(73)-.5,112),(sg*56,gy(56)-.5,111.5)],SV,(0,-1,0))
    xa=72; q=[(sg*xa,gy(xa),zt),(sg*xa,gy(xa),zb),(sg*81,4,zb-1),(sg*81,4,zt-1)]; q2=[(sg*(xa-3),y,z) if i<2 else (sg*78,y,z) for i,(x,y,z) in enumerate(q)]
    G(q,base,(sg,0,0));G(q2,base,(-sg,0,0));G([q[0],q[3],q2[3],q2[0]],base,(0,0,1));G([q[1],q[2],q2[2],q2[1]],base,(0,0,-1))
bz1,bz2=(113,107) if A else (110,107.4)
G([(-8,gy(0)-.5,bz1),(8,gy(0)-.5,bz1),(8,gy(0)-.5,bz2),(-8,gy(0)-.5,bz2)],DK if A else SV,(0,-1,0)); G([(-8,gy(0),bz1),(8,gy(0),bz1),(8,gy(0)+5,bz1),(-8,gy(0)+5,bz1)],LT if A else SV,(0,0,1))
# ------------------------------------------------------------------ BODY
def bz(z): return float(np.interp(z,[0,.93,1.39,1.46,1.6],[0,1.005,1.415,1.478,1.6]))
NB=12
def torso(rows,zt,zb,wmax):
    rs=[ring(bd,c,rx,ry,g_,NB,.86) for c,rx,ry,g_ in rows]
    for i in range(len(rs)-1):
        for k in range(NB):
            k2=(k+1)%NB; am=(k+.5)/NB; fr=am<.25 or am>.75
            t=lambda q:((56+bd.v[q][0]/wmax*55.4) if fr else 112+56-bd.v[q][0]/wmax*55.4,np.clip((zt-bd.v[q][2])/(zt-zb)*120,.6,119.4))
            f=[rs[i][k],rs[i+1][k],rs[i+1][k2],rs[i][k2]]; bd.face(f,[t(j) for j in f])
    return rs
if A:
    ZT,ZB,WM=1.475,.93,.2
    rs=torso([((0,.03,1.452),.078,(.066,.058),'spine'),((0,.022,1.428),.122,(.086,.078),'spine'),((0,.014,1.39),.172,(.100,.096),'spine'),((0,.006,1.31),.178,(.118,.106),'spine'),((0,0,1.20),.166,(.118,.100),'spine'),((0,-.002,1.08),.168,(.120,.104),'hips'),((0,0,.93),.180,(.124,.116),'hips')],ZT,ZB,WM)
else:                    # puffer: pinched and swollen rings
    ZT,ZB,WM=1.50,.95,.25; rows=[]
    seams=[1.425,1.325,1.215,1.10,.99]; rad=[(.150,.100),(.200,.132),(.204,.140),(.202,.140),(.186,.128)]
    for i,(z,(rx,ry)) in enumerate(zip(seams,rad)):
        gname='spine' if z>1.1 else 'hips'; rows.append(((0,.008,z),rx,(ry,ry*.94),gname))
        if i<4:
            r_=rad[i+1]; zz=(z+seams[i+1])/2; mx=max(rx,r_[0]) if i else .180; rows.append(((0,.008,zz),mx+.027,(max(ry,r_[1])+.026,(max(ry,r_[1])+.026)*.96),gname))
    rows+= [((0,.006,.962),.186,(.128,.124),'hips')]
    rs=torso(rows,ZT,ZB,WM)
    col=[ring(bd,(0,.012+.012*(1-i/3),z),rx,(ry,ry),'neck' if i>1 else 'spine',NB,.95) for i,(z,rx,ry) in enumerate([(1.425,.150*.72,.088),(1.452,.104,.098),(1.472,.100,.094),(1.500,.090,.086)])]
    tube(bd,[rs[0],col[0]],[1,4],2,110); tube(bd,col,[186,192,200,215],100,186)
    inn=ring(bd,(0,.014,1.502),.080,.076,'neck',NB,.95); inn2=ring(bd,(0,.022,1.45),.068,.066,'spine',NB,.95); tube(bd,[col[-1],inn,inn2],[218,221,230],116,186)
if not A:                # long white tee under the cropped jacket
    tee=[ring(bd,(0,0,z),rx,ry,'hips',NB,.88) for z,rx,ry in ((1.0,.158,.108),(.93,.178,.124),(.885,.190,.134),(.915,.16,.11))]; tube(bd,tee,[186,200,212,215],2,60)
hem=ring(bd,(0,0,.965 if A else 1.0),.15,.095,'hips',NB,.86); tube(bd,[rs[-1],hem],[170,174],1,60)
for sg,sd in ((-1,'R'),(1,'L')):
    def lim(b,specs,n,vs,u0,u1):
        r=[ring(b,(sg*c[0],c[1],c[2]),rx,ry,g_+'.'+sd,n) for c,rx,ry,g_ in specs]; tube(b,r,vs,u0,u1); return r
    if A:
        lim(bd,[((.128,.014,1.418),.036,.05,'upper'),((.168,.012,1.385),.054,.068,'upper'),((.196,.01,1.31),.057,.068,'upper'),((.226,.004,1.165),.068,.076,'upper')],8,[120.6,130,145,167.4],.6,31.4)
        s0=ring(bd,(sg*.226,.004,1.165),.068,.076,'upper.'+sd,8); s1=ring(bd,(sg*.222,.006,1.2),.044,.05,'upper.'+sd,8); tube(bd,[s0,s1],[170,174],1,60)
        lim(bd,[((.220,.008,1.20),.041,.045,'upper'),((.236,.008,1.09),.037,.040,'upper'),((.240,.004,1.05),.038,.041,'fore'),((.248,-.012,.97),.035,.039,'fore'),((.256,-.034,.875),.023,.028,'fore')],8,[121,140,152,168,183],64.6,95.4)
    else:
        cen=[(.140,.014,1.418),(.200,.012,1.372),(.226,.010,1.30),(.240,.008,1.225),(.250,.007,1.15),(.257,.006,1.08),(.262,.0,1.02),(.266,-.010,.965),(.269,-.020,.915),(.270,-.030,.865)]
        rd=[.052,.088,.070,.090,.070,.086,.066,.080,.062,.040]
        lim(bd,[(c,r_,r_*1.06,'upper' if c[2]>1.07 else 'fore') for c,r_ in zip(cen,rd)],8,[121,125,130,135,140,145,150,155,160,166],.6,31.4)
    dx=0 if A else .013
    h=lim(bd,[((.256+dx,-.034,.878),.022,.028,'hand'),((.261+dx,-.044,.82),.024,.050,'hand'),((.262+dx,-.052,.77),.022,.049,'hand'),((.256+dx,-.060,.715),.019,.040,'hand'),((.246+dx,-.064,.675),.012,.024,'hand')],6,[185,194,199,209,215],64.6,95.4)
    tp=bd.add((sg*(.242+dx),-.066,.664),'hand.'+sd)
    for k in range(6): bd.face([h[-1][k],tp,h[-1][(k+1)%6]],[(70,214),(72,215),(74,214)])
    th=[bd.add((sg*(x-.055+dx),y-.004,zz+.012),'hand.'+sd) for x,y,zz in [(.302,-.060,.848),(.326,-.064,.838),(.314,-.05,.785),(.294,-.108,.79),(.314,-.112,.785),(.302,-.092,.755),(.294,-.114,.735)]]
    for f in ([0,1,4,3],[1,2,5,4],[2,0,3,5],[3,4,6],[4,5,6],[5,3,6]): bd.face([th[i] for i in f],[(66,186),(70,186),(70,192),(66,192)][:len(f)])
    LEG=[((.074,-.002,1.0),.080,.088,'thigh'),((.083,0,.93),.086,.098,'thigh'),((.086,.002,.80),.083,.096,'thigh'),((.091,.0,.64),.070,.079,'thigh'),((.096,-.006,.49),.060,.066,'thigh'),((.099,.004,.40),.058,.066,'shin'),((.105,.012,.22),.060,.067,'shin'),((.112,.004,.06),.070,.083,'shin')] if A else [((.062,-.002,1.0),.066,.076,'thigh'),((.080,.002,.90),.088,.102,'thigh'),((.102,.004,.80),.106,.122,'thigh'),((.117,.0,.63),.116,.128,'thigh'),((.127,-.010,.46),.122,.134,'thigh'),((.132,-.004,.31),.116,.126,'shin'),((.134,-.012,.245),.128,.142,'shin'),((.135,.002,.19),.112,.124,'shin'),((.137,-.010,.135),.130,.146,'shin'),((.138,.002,.085),.114,.130,'shin'),((.140,-.012,.012),.130,.158,'shin')]
    lim(bd,LEG,8,[128.6,144,160,184,202,214,236,255.4] if A else [128.6,142,154,176,199,216,224,231,239,246,255.4],192.6,255.4)
    if not A:      # dark inside of the wide hem
        e0=ring(bd,(sg*.140,-.012,.012),.130,.158,'shin.'+sd,8); e1=ring(bd,(sg*.130,.004,.09),.07,.08,'shin.'+sd,8); tube(bd,[e0,e1],[125,126],193,254)
    Q=(1,1,.022,0) if A else (1.22,1.2,.050,.030); x0=sg*(.116 if A else .142); prof=[(.088,.034,.040,.085),(.05,.042,.045,.10),(-.03,.047,.051,.098),(-.11,.052,.057,.078),(-.172,.046,.050,.058),(-.200,.026,.029,.040)]; sr=[]
    for y,wt,wb,ht in [(a_*Q[1],b_*Q[0],c_*Q[0],d_+Q[3]) for a_,b_,c_,d_ in prof]: sr.append([bd.add((p[0]+sg*(.05-p[1])*.17,p[1],p[2]),'foot.'+sd) for p in [(x0-wb,y,0),(x0-wb,y,Q[2]),(x0-wt*.8,y,ht),(x0+wt*.8,y,ht),(x0+wb,y,Q[2]),(x0+wb,y,0)]])
    vv=[247,240,218,218,240,247]
    for i in range(5):
        for k in range(5):
            ua,ub=66+i*8,74+i*8; bd.face([sr[i][k],sr[i+1][k],sr[i+1][k+1],sr[i][k+1]],[(ua,vv[k]),(ub,vv[k]),(ub,vv[k+1]),(ua,vv[k+1])] if k!=2 else [(ua,217),(ub,217),(ub,231),(ua,231)])
        bd.face([sr[i][5],sr[i+1][5],sr[i+1][0],sr[i][0]],[(80,234)]*4)
    for e in (0,5): bd.face(sr[e] if e else sr[e][::-1],[(66+3*q_,vv[q_]) for q_ in range(6)])
bd.v=[(x,y,bz(z)) for x,y,z in bd.v]
# ------------------------------------------------------------------ TEXTURES (painted)
H=np.zeros((256,256,3))
EYE=MOUTH=''            # selfie expressions swap these two; '' is the everyday face
def eye_ex(h,sx,z,c):
    k=EYE; z+=4*CC      # her eyes sit a little lower
    if k=='wink': k='happy' if sx<0 else ''
    if k=='happy':
        a=109-((h-33)/15.5)**2*8.5
        if 18<h<48.5 and a-1<z<a+3: return R(36,22,24)
    elif k=='wide':
        q=((h-33)/14.5)**2+((z-105.5)/11)**2
        if q<1: return R(24,16,18) if ((h-33)/6)**2+((z-105.5)/6.5)**2<1 and not (z>107 and (sx>0)==(h<33) and abs(h-33)<4.5) else R(255,253,248)
        if q<1.42: return R(40,24,26)
    elif k=='heart':
        a,b=(h-33)/13,(z-104)/12
        if (a*a+b*b-.55)**3-a*a*b**3*1.5<0: return R(226,44,72) if not (a<-.15 and b>.2 and a>-.5) else R(255,170,186)
    return c
def mouth_ex(h,sx,z,c):
    if MOUTH=='grin':
        lo=47-15*math.sqrt(max(0,1-(h/19)**2))
        if h<19 and lo<z<=48: return R(236,120,128) if z<lo+6 and h<11 else R(112,32,40)
        if h<21.5 and (48<z<50.8 and h>15): return R(140,62,60)
    elif MOUTH=='o':
        q=(h/8)**2+((z-41)/9.5)**2
        if q<1: return R(112,32,40)
        if q<1.7: return R(224,132,126)
    elif MOUTH=='kiss':
        if (h/9)**2+((z-42.5)/7)**2<1: return R(140,48,56) if 41<z<44.2 and h<4 else R(236,116,124)
    elif MOUTH=='tongue':
        if h<20 and 43<z<=46+max(0,h-12)*.5: return R(140,58,58)
        if 0<sx<14 and 29<z<=43 and ((sx-7)/7)**2+(max(0,37-z)/8)**2<1: return R(240,128,138) if abs(sx-7)>1.6 else R(212,92,108)
    return c
def face_c(h,sx,z,y):    # soft oval, warm half-moon eyes, rosy lips
    t=4.0-.8*(1 if y+(z-70)*.55>-20 else 0)-(1.0 if z<3 else 0)-.7*(h<8)*(58<z<62); c=pal(SK,t)
    q=((h-48)/14)**2+((z-74)/8.5)**2
    if q<1: c=c*(.72 if q<.45 else .84)+R(246,128,126)*(.28 if q<.45 else .16)
    c0=c; ed=44+max(0,h-4)**2*.045
    if h<16 and abs(z-ed)<1.45: c=R(160,70,74)
    elif h<6 and ed<z<ed+3: c=R(232,140,138)
    elif h<8 and ed-5<z<ed: c=R(240,146,146) if not (2<sx<8 and z>ed-4) else R(251,184,180)
    if MOUTH: c=mouth_ex(h,sx,z,c0)
    lo=124.6 if h<40 else 122
    if 17<h<48 and lo<z<lo+(5.6 if h<40 else 3): c=HR[3]*.8+SK[1]*.2
    c1=c; arc=112-((h-33)/17)**2*5; q=((h-33.5)/16)**2+(min(0,z-101)/12.5)**2
    if 17<h<51 and arc<z<arc+4.6: c=R(40,25,27)
    elif 48<h<54.5 and arc+2.6<z<arc+6: c=R(58,36,36)
    elif 18.5<h<49 and z<=arc and q<1:
        c=R(255,250,246) if z<arc-2.8 else R(228,212,212); ir=((h-33.5)/10)**2+((z-100)/12.5)**2
        if ir<1: c=R(34,20,22) if z>101 else R(92,54,44) if z>96 else R(150,96,70) if z>91 else R(196,140,104)
        if ir<1 and abs(h-33.5)<3 and 96<z<=101: c=R(34,20,22)
        if ir<1 and 101<z<110 and ((sx<0 and 34<h<42) or (sx>0 and 25<h<33)): c=R(255,255,252)
        if ir<1 and 92<z<96 and ((sx<0 and 25<h<30) or (sx>0 and 37<h<42)): c=R(255,236,220)
    elif 26<h<42 and z<arc and q<1.4: c=pal(SK,2.6)
    elif 21<h<49 and arc+5.6<=z<arc+8.2: c=SK[2]*.6+SK[3]*.4
    if EYE and not (EYE=='wink' and sx>=0): c=eye_ex(h,sx,z,c1)
    return c
def facecol(h,sx,z,y,j,i):
    if CC: return face_c(h,sx,z,y)
    t=4.0-.9*(1 if y+(z-70)*.55>-22 else 0)-(1.0 if z<4 else 0)
    if A: t-=.35*g(h,33,20)*g(z,120,6)
    else: t-=.0
    t-=.9*(h<9)*(56<z<61.5)-0
    t-=.8*(h<10)*(26<z<30)
    c=pal(SK,t)
    if g(h,45,12)*g(z,77,9)>.42: c=c*.8+np.array([240,130,120] if not A else [236,140,122])*.2
    c0=c
    if A:
        up=42.5+(max(0,h-12)/12)**2*2.2; 
        if h<20 and abs(z-up)<1.75: c=R(124,62,58)
        elif h<13 and 44<z<48.5: c=R(206,134,116)
        elif h<13-(42-z)*.5 and 35<z<=41: c=R(224,150,132)
    else:                # open, friendly smile
        if h<15 and 42.4<z<=45.2: c=R(150,66,64)
        elif 15<=h<22.5 and 45.2<z<=48: c=R(156,78,72)
        elif h<12 and 45.2<z<=48.4: c=R(214,132,124) if h>3 else R(228,160,148)
        elif h<13 and 39.5<z<=42.4: c=R(232,142,136)
        elif h<9.5 and 36.7<z<=39.5: c=R(238,162,152) if h<5 else R(222,130,126)
    if MOUTH: c=mouth_ex(h,sx,z,c0)
    # brows
    if A:
        if 11<h<49 and np.interp(h,[11,34,49],[125.5,127,124])<z<np.interp(h,[11,20,36,49],[133,135.5,136,128.5]): c=HR[1] if h>14 else HR[2]
    elif 12<h<49 and np.interp(h,[12,33,49],[121.5,124,119.5])<z<np.interp(h,[12,20,35,49],[128,130.5,131,124.5]): c=HR[3] if h<17 or z<np.interp(h,[12,33,49],[121.5,124,119.5])+2.6 else HR[2]
    c1=c
    # eyes
    if A:
        if 114<z<117.5 and 20<h<46: c=SK[3]
        if 110<z<=114 and 17<h<49: c=R(34,22,22)
        if 100.5<z<=110 and 17<h<48:
            c=R(248,244,238) if z>103.5 else R(226,216,210)
            if 25<h<40: c=R(30,20,20) if z>103.5 else R(78,50,42)
            if z>106.5 and ((sx<0 and 34<h<40) or (sx>0 and 25<h<31)): c=R(255,255,252)
            if (h<20.5 or h>45) and z<=103.5: c=SK[3]
        if 97.5<z<=100.5 and 23<h<43: c=SK[3]
    else:                # narrow, smiling crescents
        arc=108.5-((h-33)/16)**2*2.6
        if 18<h<49 and arc<z<arc+3.2: c=R(40,26,26)
        elif 20<h<46 and arc-7<z<=arc:
            c=R(248,244,240)
            if 27<h<39: c=R(34,22,22)
            if arc-3.2<z and ((sx<0 and 34<h<39) or (sx>0 and 27<h<32)): c=R(255,255,252)
        elif 24<h<42 and arc-10<z<=arc-7: c=SK[3]
        elif 21<h<46 and arc+3.2<=z<arc+6.2: c=SK[2]
    if EYE and not (EYE=='wink' and sx>=0): c=eye_ex(h,sx,z,c1)
    return c
def paint_face(H):
    for j in range(TH):
        for i in range(TW):
            th=2*math.pi*(i+.5)/TW; z=TOP-(j+.5)/TH*TOP; k=th/(2*math.pi)*N; k0=int(k); fr=k-k0
            p=surf(2*math.pi*k0/N,z)*(1-fr)+surf(2*math.pi*(k0+1)/N,z)*fr; a=math.degrees(th); a=a if a<=180 else 360-a
            c=facecol(abs(p[0]),p[0],z,p[1],j,i) if a<95 else pal(SK,3.0 if a<150 else 2.9)
            e=edge(math.degrees(th)-(360 if th>math.pi else 0) if CC else a)
            if z>e+2: c=HR[1]
            elif z>e-(4 if A else 9) and a<60: c=SK[3]                            # shadow under the fringe
            H[j,i]=c
paint_face(H)
lock=r2.normal(size=200); lock2=r2.normal(size=200)
for j in range(HH):
    for i in range(HWID):
        t=1-(j+.5)/HH; w=i+2.2*math.sin(j*.11+i*.05); L=lock[int(w/3)%200]*.7+lock2[int(w/7)%200]*.45
        v=1.35+L*.62+(1.15 if A else 1.35)*g(t,.52+.06*lock2[int(w/5)%200],.10)-(.7 if t<.10 else 0)-(.4 if t>.9 else 0)
        if CC: v=.9+L*.35      # seen only between the locks
        elif not A:    # small C-shaped curls instead of straight locks
            cy=int(j//14); cx=int((i+8*(cy%2))//16); jx=lock[(cx*7+cy*13)%200]; dx=i+8*(cy%2)-cx*16-8-jx*1.5; dy=(j-cy*14-7)*1.05; r=math.hypot(dx,dy)
            v=1.4+.72*math.sin(r*.72+jx*2.6+dx*.22)*(1 if r<9 else .5)+lock[int((i+3*math.sin(j*.35+cx))/4)%200]*.32+.8*g(t,.58,.15)-(.7 if t<.07 else 0)+lock2[(cx*3+cy*5)%200]*.25
        H[HV+j,HU+i]=pal(HR,v)
if CC:                 # cel-painted locks: flat colour, ink edges, a zigzag of shine
    for q in range(8):
        r_=np.random.default_rng(40+q); zg=[r_.integers(-3,5) for _ in range(8)]; st=[(r_.uniform(3,LW-4),r_.uniform(.30,.55),r_.uniform(.75,1.05)) for _ in range(3)]
        for j in range(LHH):
            for i in range(LW):
                y=j/LHH; x=abs(i-LW/2+.5)/(LW/2); v=3
                if x>.80 and y>.22: v=2
                if x>.90 and y>.40: v=1
                if any(abs(i-a_-(j*.03))<.6 and .62<y<c_ for a_,b_,c_ in st[:2]): v=2 if y<.70 else 1
                if q<4:
                    top=17+abs(i%8-4)*1.1+zg[i//4%8]*.3; bot=top+3.5+(3-abs((i+q)%6-3))*2.2
                    if top<j<bot: v=4
                    if any(abs(i-c_)<.6 and (j<14+e_ or 30+e_<j<50) for c_,e_ in ((4+q,2),(11,-3),(16-q%2,1))): v=2
                elif y<.42: v=2 if y>.30 else 1       # tucked under the crown
                if y>.90: v=2
                H[LV+j,q*LW+i]=HR[v]
    H[HV+2:HV+18,28:42]=HR[3]; H[HV+12:HV+18,28:42]=HR[2]      # the stray tuft
for j in range(32):      # ears, sampled at half res
    for i in range(20):
        u,v=i*2+1,j*2+1; t=3.8; d1=abs(math.hypot((u-23)/11.5,(v-27)/23)-.98); t+=.9*(d1<.13)
        if math.hypot((u-24)/7,(v-27)/14)<1: t=2.6
        if math.hypot((u-20)/3.6,(v-32)/6)<1: t=1.6
        H[j*2:j*2+2,208+i*2:210+i*2]=pal(SK,t)
H[96:110,178:194]=pal(SK,2.9); H[110:124,178:190]=pal(SK,4.4); H[110:124,190:202]=pal(SK,3.4); H[110:124,202:216]=pal(SK,2.2)
H[144:164,0:64]=pal(SK,3); H[144:150,0:64]=pal(SK,2)
for q,c in ((0,(24,24,29)),(1,(62,66,78)),(2,(200,203,208) if A else (176,180,188))): H[228:244,q*12:q*12+12]=c
Image.fromarray(H.clip(0,255).astype(np.uint8)).save(OUT+'head_tex.png')
BT=np.zeros((256,256,3))
def cloth(w,h,st,base,P,add=None):
    o=np.zeros((h,w,3))
    for j in range(h):
        for i in range(w):
            a,b=i//2*2+1,j//2*2+1; t=base+(add(a,b) if add else 0)
            for x0,y0,x1,y1,wd,am in st:
                r,q=seg(a,b,x0,y0,x1,y1); w_=wd*(1-.6*q)
                if r<w_: t+=am*(1-.35*q)
                elif am<0 and r<w_+3 and a*(y1-y0)-b*(x1-x0)<x0*(y1-y0)-y0*(x1-x0): t+=.7
            o[j,i]=pal(P,t)
    return o
if A:
    sf=cloth(112,120,[(10,24,40,44,5,-1.2),(8,36,34,64,4,-1.0),(102,24,72,42,5,-1.3),(104,38,80,66,4,-1.1),(14,96,54,84,4,-1.0),(98,92,60,104,4,-1.1),(30,112,20,82,4,-.9),(84,114,92,84,4,-1.),(4,60,12,116,6,-.9),(108,60,100,116,6,-1.1)],3.35,WH)
    sb=cloth(112,120,[(14,22,46,34,5,-1.),(98,22,66,34,5,-1.),(20,100,48,88,4,-.9),(92,100,64,86,4,-.9)],3.2,WH)
    for t_,dep in ((sf,15),(sb,5)):
        for i in range(112):
            x=(i//2*2+1-56)/56
            if abs(x)<.45:
                y=int(dep*math.sqrt(max(0,1-(x/.45)**2)))//2*2; t_[y:y+4,i]=WH[3]; t_[y+4:y+6,i]=WH[1]; t_[:y,i]=SK[3]
        t_[112:114]=WH[1]
    BT[0:120,0:112]=sf;BT[0:120,112:224]=sb; sl=cloth(32,48,[(4,6,14,34,3,-1.),(26,4,20,30,3,-1.1),(10,40,24,32,2,-.8)],3.3,WH); sl[42:44]=WH[1]; BT[120:168,0:32]=sl; BT[168:176,0:64]=WH[0]*.6; PT=DN;SH=((38,36,42),(54,52,60),(222,220,212))
else:
    sv=[(ZT-z)/(ZT-ZB)*120 for z in seams]
    def baf(b,ss):
        for q in range(len(ss)-1):
            if ss[q]<=b<ss[q+1]:
                f=(b-ss[q])/(ss[q+1]-ss[q]); return -1.5 if f<.09 else (1.5 if .2<f<.42 else (.5 if f<.62 else (-.4 if f<.84 else -1.2)))
        return -.8
    pk=[(x,s_+3,x+d,s_+9,1.6,-.8) for s_ in sv[:-1] for x,d in ((24,2),(44,-2),(73,2),(91,-2))]
    fr_=cloth(112,120,pk,2.2,TL,lambda a,b:baf(b,sv)); bk_=cloth(112,120,pk,2.2,TL,lambda a,b:baf(b,sv))
    fr_[int(sv[0]):,54:58]=TL[0]; fr_[int(sv[0]):,58:60]=TL[3]; BT[0:120,0:112]=fr_;BT[0:120,112:224]=bk_
    ss=[1,10,20,30,46]; ss=[5-4,10,20,30,40,46]; BT[120:168,0:32]=cloth(32,48,[(8,12,10,18,2,-.9),(22,22,20,28,2,-.9),(12,32,14,38,2,-.9)],2.2,TL,lambda a,b:baf(b,ss)); BT[164:168,0:32]=TL[0]
    BT[168:176,0:64]=TL[0]
    for j in range(180,216): 
        for i in range(98,190): BT[j,i]=pal(TL,2.2+(1.4 if 192<j<198 else 0)-(1.2 if j<187 or 201<=j<204 else 0)+(.8 if 206<j<210 else 0))
    BT[180:216,98:101]=TL[0]; BT[180:216,184:190]=TL[0]
    for j in range(216,236):
        for i in range(114,190): BT[j,i]=KN[1+(i//2+j//3)%3]
    BT[184:216,0:64]=cloth(64,32,[(8,4,14,24,2.5,-1.),(40,2,34,26,2.5,-1.),(56,6,52,24,2,-1.)],3.4,WH); BT[208:210,0:64]=WH[1]
    PT=OR;SH=((214,92,24),(244,140,58),(236,232,222))
for j in range(64):
    for i in range(32):
        u=(i//2)/16; b=j//2; BT[120+j,64+i]=pal(SK,3.75+.4*g(u,0,.12)+.4*g(u,1,.12)-.8*g(u,.5,.2))
for j in range(32):
    for i in range(32):
        a,b=i//2,j//2; BT[184+j,64+i]=pal(SK,3.8-.8*(b<2)-1.3*(b>=7 and a%8 in (2,4,6)))
dst=[(6,70,22,78,3,-1.1),(58,72,42,80,3,-1.1),(8,82,26,74,2,-.9),(56,86,40,76,2,-.9),(2,4,18,14,3,-1.),(62,4,46,14,3,-1.),(4,112,24,106,3,-1.1),(60,114,40,106,3,-1.1),(10,120,30,116,2,-1.),(54,120,34,117,2,-1.)]
if not A: dst=[(1,6,14,20,3,-1.1),(63,6,50,20,3,-1.1),(1,22,10,30,2.4,-1.),(63,22,54,30,2.4,-1.),(14,34,4,50,2.6,-.9),(50,40,60,54,2.6,-.9),(16,70,4,78,3,-1.1),(48,66,60,76,3,-1.1),(30,40,24,64,3,-.9),(36,60,42,84,3,-.9)]+[(x,y,x+d,y+e,2.8,-1.2) for x,y,d,e in ((0,92,18,5),(63,94,-16,4),(22,97,20,-4),(4,108,20,-5),(60,106,-20,5),(26,112,18,4),(0,121,16,-4),(62,120,-18,-3),(24,122,16,3))]
pn=cloth(64,128,dst,2.05 if A else 2.6,PT,lambda a,b:(1.35 if A else .8)*g(min(a,64-a),1,9)*(g(b,36,26)+(.8 if A else .15)*g(b,76,10))-.6*(min(a,64-a)>24))
for y in range(128):
    for x in (18,19,44,45): pn[y,x]=PT[0]
pn[14:28,[24,25,38,39]]=PT[4]; pn[14:16,24:40]=PT[4]; pn[28:30,24:40]=PT[4]; pn[122:124]=PT[0]
if not A:
    pn[122:124]=PT[1]; pn[126:128]=PT[0]
    for x in range(64):
        xc=min(x,63-x)
        if xc<15 and x%4<3: pn[44:46,x]=PT[4]; pn[86:88,x]=PT[4]
    for y in range(44,88):
        if y%4<3: pn[y,[14,15,48,49]]=PT[4]
BT[128:256,192:256]=pn
if not A: BT[124:128,192:256]=PT[0]*.7
s_=np.zeros((32,48,3)); s_[:]=SH[0]; s_[10:14]=SH[1]; s_[24:32]=SH[2]; s_[24:26]=np.array(SH[2])*.68
for x in range(16,32,4): s_[4:6,x:x+2]=s_[8:10,x:x+2]=s_[12:14,x:x+2]=SH[2]
BT[216:248,64:98]=s_[:,:34]; BT[216:248,98:112]=s_[:,34:48]
Image.fromarray(BT.clip(0,255).astype(np.uint8)).save(OUT+'body_tex.png')
if not A:
    s2=s_; H[200:232,200:248]=s2     # unused spare
# ------------------------------------------------------------------ SCENE
def build():
    bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; objs=[]
    im={n:bpy.data.images.load(os.path.abspath(OUT+n+'_tex.png')) for n in ('head','body')}
    for i in im.values(): i.pack()
    def mat(name,img):
        m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); k=nt.links.new
        t=nt.nodes.new('ShaderNodeTexImage'); t.image=img; t.interpolation='Closest'; c=nt.nodes.new('ShaderNodeVertexColor'); c.layer_name='Shade'
        x=nt.nodes.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs[0].default_value=1; e=nt.nodes.new('ShaderNodeEmission'); o=nt.nodes.new('ShaderNodeOutputMaterial')
        k(t.outputs[0],x.inputs[6]);k(c.outputs[0],x.inputs[7]);k(x.outputs[2],e.inputs[0]);k(e.outputs[0],o.inputs[0]); return m
    def make(name,b,m,amb):
        me=bpy.data.meshes.new(name); me.from_pydata(b.v,[],b.f); me.update(); ul=me.uv_layers.new(name='UVMap')
        for p,uv in zip(me.polygons,b.uv):
            p.use_smooth=True
            for li,c in zip(p.loop_indices,uv): ul.data[li].uv=c
        ob=bpy.data.objects.new(name,me); sc.collection.objects.link(ob); me.materials.append(m)
        for g_ in sorted(set(b.g)): ob.vertex_groups.new(name=g_).add([i for i,x in enumerate(b.g) if x==g_],1,'REPLACE')
        ca=me.color_attributes.new('Shade','FLOAT_COLOR','POINT'); L_=Vector((-.45,-.75,.62)).normalized()
        for v in me.vertices:
            s=amb+(1.06-amb)*max(0,v.normal.dot(L_))**.9; s*=.85 if v.normal.z<-.5 else 1; ca.data[v.index].color=(s,s,s*1.01,1)
        objs.append(ob)
    make('Head',hd,mat('head',im['head']),.74); make('Body',bd,mat('body',im['body']),.6); make('Glasses',gl,mat('glasses',im['head']),.9)
    ar=bpy.data.armatures.new('Rig'); rig=bpy.data.objects.new('Rig',ar); sc.collection.objects.link(rig); bpy.context.view_layer.objects.active=rig; bpy.ops.object.mode_set(mode='EDIT')
    def bone(n,h,t,p=None):
        b=ar.edit_bones.new(n); b.head=(h[0],h[1],bz(h[2])); b.tail=(t[0],t[1],bz(t[2]) if t[2]<1.6 else 1.78)
        if p: b.parent=ar.edit_bones[p]
    bone('hips',(0,0,.95),(0,0,1.12)); bone('spine',(0,0,1.12),(0,.03,1.41),'hips'); bone('neck',(0,.03,1.41),(0,.02,1.49),'spine'); bone('head',(0,.02,1.49),(0,.02,1.78),'neck')
    for sg,sd in ((-1,'R'),(1,'L')):
        s='.'+sd; bone('upper'+s,(sg*.165,.012,1.385),(sg*.238,.006,1.07),'spine');bone('fore'+s,(sg*.238,.006,1.07),(sg*.256,-.034,.875),'upper'+s);bone('hand'+s,(sg*.256,-.034,.875),(sg*.246,-.064,.68),'fore'+s)
        bone('thigh'+s,(sg*.095,0,.93),(sg*.111,0,.445),'hips');bone('shin'+s,(sg*.111,0,.445),(sg*.119,.012,.08),'thigh'+s);bone('foot'+s,(sg*.119,.012,.08),(sg*.122,-.15,.02),'shin'+s)
    bpy.ops.object.mode_set(mode='OBJECT'); rig.show_in_front=True
    for o in objs: o.parent=rig; o.modifiers.new('Rig','ARMATURE').object=rig
    print('TRIS',{o.name:sum(len(p.vertices)-2 for p in o.data.polygons) for o in objs})
    def rot(b,ax,dg):
        p=rig.pose.bones[b]; bpy.context.view_layer.update(); h_=p.head.copy(); p.matrix=Matrix.Translation(h_)@Matrix.Rotation(math.radians(dg),4,ax)@Matrix.Translation(-h_)@p.matrix; bpy.context.view_layer.update()
    if A: rot('fore.L','X',-14);rot('fore.R','X',-9);rot('head','Z',4)
    else:
        rot('thigh.L','Y',-2.5);rot('thigh.R','Y',1);rot('thigh.L','X',-7);rot('shin.L','X',9)
        rot('hips','Y',2.5);rot('spine','Y',-5);rot('spine','X',3);rot('head','Y',9);rot('head','Z',-8);rot('head','X',-5)
        for sd,q in (('L',-1),('R',1)): rot('upper.'+sd,'Y',q*20);rot('upper.'+sd,'X',7);rot('fore.'+sd,'Y',-q*50);rot('fore.'+sd,'X',-3);rot('hand.'+sd,'Y',-q*8);rot('hand.'+sd,'X',12)
    return sc,rig
sc,rig=build()
w=bpy.data.worlds.new('W'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.045,.05,.055,1)
cam=bpy.data.objects.new('Camera',bpy.data.cameras.new('Camera')); sc.collection.objects.link(cam); sc.camera=cam; cam.data.lens=70
sc.render.engine='CYCLES'; sc.cycles.samples=1; sc.cycles.use_denoising=False; sc.cycles.pixel_filter_type='BOX'; sc.cycles.filter_width=.01; sc.cycles.use_adaptive_sampling=False
sc.view_settings.view_transform='Standard'; sc.render.film_transparent=True; sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'
def shot(f,ang,tz,dist,rx,ry,h=0):
    a=math.radians(ang); cam.location=(math.sin(a)*dist,-math.cos(a)*dist,tz+h); cam.rotation_euler=(Vector((0,0,tz))-cam.location).to_track_quat('-Z','Y').to_euler()
    sc.render.resolution_x=rx; sc.render.resolution_y=ry; sc.render.filepath=os.path.abspath(f'out/render/{WHO}_{f}.png'); bpy.ops.render.render(write_still=True)
AN=(0,-40,-90,180,40)
for i,a in enumerate(AN): shot(f'full{i}',a,.90,4.7,180,340); shot(f'bust{i}',a,1.61,1.12,240,240)
if FINAL:
    for i in range(48): shot(f'tt{i:02d}',-i*7.5,.90,4.7,240,340)
    shot('hero',-28,1.52,1.6,300,300,.03)
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(OUT)+'/'+'ps1_character.blend',compress=True)
if FINAL:
    for m in bpy.data.materials:
        nt=m.node_tree; img=[n for n in nt.nodes if n.type=='TEX_IMAGE'][0]; o=[n for n in nt.nodes if n.type=='OUTPUT_MATERIAL'][0]; p=nt.nodes.new('ShaderNodeBsdfPrincipled'); p.inputs['Roughness'].default_value=1; p.inputs['Specular IOR Level'].default_value=0
        nt.links.new(img.outputs[0],p.inputs['Base Color']); nt.links.new(p.outputs[0],o.inputs[0])
    bpy.ops.export_scene.gltf(filepath=os.path.abspath(OUT)+'/'+'ps1_character.glb',export_format='GLB',export_cameras=False)
