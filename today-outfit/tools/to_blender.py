"""data.js -> one .blend per character: body, rig and every garment as its own object.
usage: python tools/to_blender.py a|b|c out.blend      (needs bpy 5.3 or run it inside Blender)"""
import bpy,sys,os,re,json,base64,numpy as np
HERE=os.path.dirname(os.path.abspath(__file__)); who,out=sys.argv[-2:]
D=json.loads(open(os.path.join(HERE,'..','data.js'),encoding='utf-8').read()[len('window.DRESS='):-1]); js=open(os.path.join(HERE,'..','game.js'),encoding='utf-8').read()
C=dict(re.findall(r"(\w+):'(#[0-9a-f]{6})'",js[js.index('const C ='):js.index('const NAMES')])); H=dict(re.findall(r"(\w+):'(#[0-9a-f]{6})'",js[js.index('const HAIRS'):js.index('const HNAME')]))
CAT={}; cur=None
for m in re.finditer(r"\{id:'(\w+)',name:'([^']+)'|\['(\w+)','([^']+)','(\w+)','(\w+)'\]",js[js.index('const CAT'):js.index('const HAIRS')]):
    if m[1]: cur=m[1]; CAT[cur]=(m[2],[])
    else: CAT[cur][1].append(m.groups()[2:])
WEAR={'a':{'top.tee','bottom.jeans','shoes.sneakers','eyes.horn'},'b':{'top.tee','outer.puffer','bottom.baggy','shoes.chunky','eyes.wire'},'c':{'top.tee','outer.puffer','bottom.wide','shoes.sneakers','prop.knitscarf'}}[who]; HAIR=H['black' if who=='a' else 'cocoa']
def ramp(h):
    c=[int(h[i:i+2],16) for i in (1,3,5)]; return [[max(0,min(255,round(v*m+o[i]+(14 if m>1 else 0)))) for i,v in enumerate(c)] for m,o in zip((.4,.6,.8,1,1.2),((-4,-4,10),(-2,-2,8),(0,0,3),(0,0,0),(8,6,-2)))]
arr=lambda b,t:np.frombuffer(base64.b64decode(b),t)
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
ar=bpy.data.armatures.new('Rig'); rig=bpy.data.objects.new('Rig',ar); sc.collection.objects.link(rig); bpy.context.view_layer.objects.active=rig; bpy.ops.object.mode_set(mode='EDIT')
TAIL={'skirt.L':(0,0,-.45),'skirt.R':(0,0,-.45),'hood':(0,.12,.25),'hips':(0,0,.17),'spine':(0,0,.30),'neck':(0,0,.08),'head':(0,0,.28)}
for (x,y,z,p),n in zip(D['bones'],D['names']):
    if n.startswith('door'): continue
    b=ar.edit_bones.new(n); b.head=(x,y,z); kid=[q for q in D['bones'] if q[3]>=4 and D['names'][q[3]]==n]
    t=TAIL.get(n) or ((kid[0][0]-x,kid[0][1]-y,kid[0][2]-z) if kid else ((0,-.15,-.06) if n[:4]=='foot' else (0,-.03,-.19))); b.tail=(x+t[0],y+t[1],z+t[2])
    if p>=0: b.parent=ar.edit_bones[D['names'][p]]
bpy.ops.object.mode_set(mode='OBJECT'); rig.show_in_front=True
for q in 'LR':      # coat tails follow the thighs
    c=rig.pose.bones['skirt.'+q].constraints.new('COPY_ROTATION'); c.target=rig; c.subtarget='thigh.'+q; c.influence=.96; c.target_space=c.owner_space='LOCAL'
def build(key,label,cols,coll,show):
    k=who+'.'+key if who+'.'+key in D['mesh'] else key; m=D['mesh'][k]; t=m['t'] if m['t'][0]!='@' else D['mesh'][m['t'][1:]]['t']
    R={1:ramp(cols[0]),2:ramp(cols[1]),3:ramp(HAIR),4:D['skin'][who]}; pal=np.array([R[c[0]][c[2]] if c[1]==0 and 0<c[0]<5 and c[2]<5 else c for c in m['pal']],float)
    px=np.ones((m['h'],m['w'],4),np.float32); px[...,:3]=pal[arr(t,'u1')].reshape(m['h'],m['w'],3)/255
    im=bpy.data.images.new(key,m['w'],m['h'],alpha=True); im.pixels.foreach_set(px[::-1].ravel()); im.update(); im.pack()
    P=arr(m['p'],'<i2').reshape(-1,3)/8000; U=arr(m['u'],'<u2').reshape(-1,2)/65535; B=arr(m['b'],'u1'); S=arr(m['s'],'u1')/255*1.1; I=arr(m['i'],'<u2').reshape(-1,3)
    V,first,inv=np.unique(np.c_[P,B],axis=0,return_index=True,return_inverse=True); inv=inv.reshape(-1); F=inv[I]; ok=[len(set(f))==3 for f in F]; F=F[ok]; I=I[ok]
    me=bpy.data.meshes.new(key); me.from_pydata(V[:,:3].tolist(),[],F.tolist()); uv=me.uv_layers.new(name='UVMap')
    for p,tri in zip(me.polygons,I):
        p.use_smooth=True
        for li,i in zip(p.loop_indices,tri): uv.data[li].uv=(U[i][0],1-U[i][1])
    ca=me.color_attributes.new('Shade','FLOAT_COLOR','POINT')
    for v,s in enumerate(S[first]): ca.data[v].color=(s,s,s,1)
    mt=bpy.data.materials.new(key); mt.use_nodes=True; nt=mt.node_tree; nt.nodes.clear(); N=nt.nodes.new; L=nt.links.new
    a,c,x,e,o=[N('ShaderNode'+q) for q in ('TexImage','VertexColor','Mix','Emission','OutputMaterial')]; a.image=im; a.interpolation='Closest'; c.layer_name='Shade'; x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs[0].default_value=1
    for q,n in enumerate((a,c,x,e,o)): n.location=(q*240-600,(-260 if n is c else 0))
    L(a.outputs[0],x.inputs[6]);L(c.outputs[0],x.inputs[7]);L(x.outputs[2],e.inputs[0]);L(e.outputs[0],o.inputs[0]); me.materials.append(mt)
    ob=bpy.data.objects.new(key,me); coll.objects.link(ob); ob['name_ko']=label
    for b in sorted(set(B.tolist())): ob.vertex_groups.new(name=D['names'][b]).add(np.nonzero(V[:,3]==b)[0].tolist(),1,'REPLACE')
    ob.parent=rig; ob.modifiers.new('Rig','ARMATURE').object=rig; ob.hide_viewport=ob.hide_render=not show
def coll(n): c=bpy.data.collections.new(n); sc.collection.children.link(c); return c
c=coll('00 Character')
for k,l in (('head.skin','얼굴'),('head.neck','목'),('head.hair','머리카락'),('head.tuft','뻗친 머리'),('body','손 팔 다리')): build(k,l,('#ffffff','#ffffff'),c,True)
for q,(k,(label,items)) in enumerate((k,v) for k,v in CAT.items() if v[1]):
    c=coll(f'{q+1:02d} {k}')
    for i,l,m,x in items: build(f'{k}.{i}',l,(C[m],C[x]),c,f'{k}.{i}' in WEAR)
if 'outer.puffer' in WEAR: bpy.data.objects['top.tee'].scale=(.97,.97,1)
cam=bpy.data.objects.new('Camera',bpy.data.cameras.new('Camera')); sc.collection.objects.link(cam); sc.camera=cam; cam.data.lens=70; cam.location=(-2.6,-3.8,1.0); cam.rotation_euler=(1.553,0,-.6)
sc.view_settings.view_transform='Standard'; sc.render.resolution_x,sc.render.resolution_y=240,340; w=bpy.data.worlds.new('World'); sc.world=w
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(out),compress=True); print(len(bpy.data.objects),'objects')
