'use strict';
// 오늘 뭐 하지? — an isometric PS1-style life sim of two Seoul neighbourhoods.
// game.js hands over its engine (catalogue, renderer, skeleton, outfits) through window.TOWN.
window.TOWN = E => {
const {HAIRS,ALL_LOOKS,CLOSETS,BUILD,WHO,mul,mv,grow,rx,rz,Painter,POSES,skeleton,wear,base} = E;
const $ = i => document.getElementById(i);
const el = (t,p={},...k) => { const e=Object.assign(document.createElement(t),p); e.append(...k); return e; };
const sin=Math.sin, cos=Math.cos, PI=Math.PI, clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rnd = a => a[Math.floor(Math.random()*a.length)];
const hash = (x,y,z=0) => { const s=sin(x*127.1+y*311.7+z*74.7)*43758.5453; return s-Math.floor(s); };
const won = n => n.toLocaleString('ko-KR')+'원';
let sayT=0; const toast = s => { $('msg').textContent=s; $('msg').className='on'; clearTimeout(sayT); sayT=setTimeout(()=>$('msg').className='',2600); };

const view=$('view'), P=Painter(view);
if(!P){ $('msg').textContent='이 브라우저에서는 3D 화면(WebGL)을 열 수 없어요'; $('msg').className='on'; return; }
const gl=P.gl, CHAR=gl.getParameter(gl.CURRENT_PROGRAM);

// ---------- world shader: same snapped vertices and 15-bit dither as the characters ----------
// texture alpha is a material: 255 plain, 128 glows by itself at night (signs, lamps), 64 window that lights up, 0 hole
const WP=(()=>{
  const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));return o};
  const pr=gl.createProgram();
  gl.attachShader(pr,sh(gl.VERTEX_SHADER,`attribute vec3 p;attribute vec2 u;attribute float s;uniform mat4 V;uniform vec2 R;varying vec2 v;varying float l;
void main(){vec4 c=V*vec4(p,1.);vec2 g=R*.5;c.xy=floor(c.xy*g+.5)/g;gl_Position=c;v=u;l=s;}`));
  gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,`precision highp float;uniform sampler2D T;uniform vec3 D;uniform float N,H;varying vec2 v;varying float l;
float d2(vec2 a){a=floor(a);return fract(a.x*.5+a.y*a.y*.75);}
void main(){vec4 t=texture2D(T,v);vec2 f=floor(gl_FragCoord.xy);if(t.a<.1||(H>.5&&mod(f.x+f.y,2.)<1.))discard;
vec3 c=t.rgb*l*D;if(t.a<.35)c=mix(c,vec3(1.,.82,.46)*(.7+.3*l),N);else if(t.a<.75)c=mix(c,t.rgb*1.1,N);
float d=d2(gl_FragCoord.xy*.5)*.25+d2(gl_FragCoord.xy);c=floor(c*31.+d*.9+.05)/31.;gl_FragColor=vec4(c,1.);}`));
  gl.bindAttribLocation(pr,0,'p');gl.bindAttribLocation(pr,1,'u');gl.bindAttribLocation(pr,2,'s');gl.linkProgram(pr);
  const U={};for(const n of 'VRTDNH')U[n]=gl.getUniformLocation(pr,n);return{pr,U};
})();

// ---------- texture atlas, painted here pixel by pixel ----------
const AW=512, AH=1024, PX=new Uint8Array(AW*AH*4), TILE={};
const hex = h => [1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const sh = (c,k) => c.map(v=>clamp(Math.round(v*k),0,255));
const mixc = (a,b,t) => a.map((v,i)=>Math.round(v+(b[i]-v)*t));
let ax=0, ay=0, rowH=0, dirty=true;
function paint(name,w,h,fn){
  if(ax+w>AW){ax=0;ay+=rowH;rowH=0}
  const r=[ax,ay,ax+w,ay+h]; ax+=w; rowH=Math.max(rowH,h); TILE[name]=r; dirty=true;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const c=fn(x,y),q=((r[1]+y)*AW+r[0]+x)*4;PX[q]=c[0];PX[q+1]=c[1];PX[q+2]=c[2];PX[q+3]=c[3]??255}
  if(ay+rowH>AH)console.warn('atlas full');
  return r;
}
const sol = (h,a=255) => TILE['s'+h+a] || paint('s'+h+a,8,8,(x,y)=>[...sh(hex(h),.97+.06*hash(x,y,a)),a]);
const T = n => TILE[n];
{
  const noisy=(h,k=.08,s=1)=>(x,y)=>sh(hex(h),1-k/2+k*hash(x>>s-1,y>>s-1,h.length));
  paint('pave',16,16,(x,y)=>x%8===0||y%8===0?hex('#b9ad98'):sh(hex('#d6cbb4'),.95+.09*hash(x>>3,y>>3,1)+.03*hash(x,y)));
  paint('plaza',16,16,(x,y)=>x%16===0||y%16===0?hex('#c9bfae'):sh(hex('#ebe3d2'),.96+.06*hash(x>>2,y>>2,2)));
  paint('asph',16,16,(x,y)=>sh(hex('#6a7183'),.94+.1*hash(x,y,3)));
  paint('alley',16,16,(x,y)=>sh(hex('#8f93a0'),.94+.1*hash(x,y,4)-(hash(x>>2,y>>2,9)>.93?.12:0)));
  paint('cross',16,16,(x,y)=>y>=3&&y<=11?sh(hex('#f1efe6'),.95+.06*hash(x,y,5)):sh(hex('#6a7183'),.94+.1*hash(x,y,3)));
  for(const [n,h] of [['grassA','#7fbf6a'],['grassB','#74b562']]) paint(n,16,16,(x,y)=>{const k=hash(x,y,6);return sh(hex(h),k>.9?1.14:k<.12?.88:.97+.05*hash(x>>2,y>>2))});
  paint('flower',16,16,(x,y)=>{const k=hash(x>>1,y>>1,7);return k>.9?hex('#f6a6c0'):k>.82?hex('#fff0a8'):sh(hex('#7fbf6a'),.95+.08*hash(x,y,6))});
  paint('water',16,16,(x,y)=>(y+((x>>2)%2))%6===0&&hash(x>>2,y,8)>.4?hex('#c8ecf6'):sh(hex('#6fb6dc'),.95+.08*hash(x>>1,y>>1,8)));
  paint('dirt',16,16,noisy('#d9bf8f',.1));
  paint('track',16,16,(x,y)=>sh(hex('#c8695a'),.95+.08*hash(x,y,10)));
  paint('deck',16,16,(x,y)=>y%4===0?hex('#9a6d45'):sh(hex('#c79866'),.93+.1*hash(x>>3,y>>2,11)));
  paint('floor',16,16,(x,y)=>y%4===0||(x+(y>>2)%2*8)%16===0?hex('#c9975f'):sh(hex('#e3b77e'),.95+.07*hash(x>>4,y>>2,12)));
  paint('cliff',16,16,(x,y)=>sh(hex('#8d7a5f'),.9+.16*hash(x>>1,y>>2,13)-(y<2?-.1:0)));
  paint('leaf',16,16,(x,y)=>{const k=hash(x>>1,y>>1,14);return sh(hex('#4f9d58'),k>.8?1.2:k<.25?.8:1)});
  paint('leafY',16,16,(x,y)=>{const k=hash(x>>1,y>>1,15);return sh(hex('#e8bd3f'),k>.8?1.13:k<.25?.84:1)});
  paint('leafP',16,16,(x,y)=>{const k=hash(x>>1,y>>1,16);return sh(hex('#f3a9c4'),k>.8?1.1:k<.25?.86:1)});
  paint('pine',16,16,(x,y)=>{const k=hash(x>>1,y>>1,17);return sh(hex('#356f4c'),k>.8?1.2:k<.25?.8:1)});
  paint('roofG',16,16,(x,y)=>sh(hex('#5fa272'),.95+.08*hash(x>>1,y>>1,18)));
  paint('roofC',16,16,(x,y)=>x%8===0||y%8===0?hex('#a39f96'):sh(hex('#bdb9ae'),.96+.06*hash(x,y,19)));
  paint('roofD',16,16,noisy('#737a8a',.08));
  paint('tile',16,16,(x,y)=>x%4===0||y%4===0?hex('#cfe1e6'):hex('#eef7f8'));
  paint('rug',16,16,(x,y)=>x<2||y<2||x>13||y>13?hex('#f6a6c0'):(x+y)%4===0?hex('#fff0c8'):hex('#ffd0d8'));
  paint('shadow',16,16,(x,y)=>[30,34,60,Math.hypot(x-7.5,(y-7.5)*1.5)<7.5?255:0]);
  paint('pool',16,16,(x,y)=>[255,226,150,Math.hypot(x-7.5,y-7.5)<7.5?128:0]);
  paint('ring',16,16,(x,y)=>{const r=Math.hypot(x-7.5,y-7.5);return [255,255,255,r<7.5&&r>4.5?128:0]});
  paint('tent',16,16,(x,y)=>(x>>2)%2?hex('#e8552f'):hex('#f6a03a'));
  paint('stripe',16,16,(x,y)=>(x>>2)%2?hex('#f1efe6'):hex('#d8454a'));
  paint('glassD',16,16,(x,y)=>x%8===0||y%8===0?hex('#3d4a66'):mixc(hex('#5d7f9c'),hex('#8fb7d4'),(x+y)%16/22));
  // walls: plain, with a window, with a window that is lit at night
  const WALLS={brick:['#b5654a','#8f4a38'],beige:['#d9c7a3','#b6a180'],white:['#ebe8df','#c4c1b7'],grey:['#a7abb3','#858a95'],pink:['#e9b7b1','#c48f8c'],mint:['#a9d6c4','#80b09e'],navy:['#62739c','#48587f'],yellow:['#efd591','#c9ad69']};
  for(const n in WALLS){const B=hex(WALLS[n][0]),Tm=hex(WALLS[n][1]);
    const wall=(x,y)=>n==='brick'?(y%4===0||(x+(y>>2)%2*4)%8===0?Tm:sh(B,.95+.1*hash(x>>3,y>>2,20))):y===0?Tm:sh(B,.97+.05*hash(x>>2,y>>2,21));
    paint('w_'+n+'_p',16,24,wall);
    for(const [s,a] of [['w',255],['l',64]]) paint('w_'+n+'_'+s,16,24,(x,y)=>{
      if(x<3||x>12||y<5||y>18)return wall(x,y); if(y===18)return sh(Tm,.9);
      if(x===3||x===12||y===5||y===17||x===7||x===8)return hex('#f4f1e8');
      return [...mixc(hex('#55708f'),hex('#86a9c6'),clamp((x-y+14)/22,0,1)),a]});
  }
  for(const [s,a] of [['w',255],['l',64]]) paint('w_glass_'+s,16,24,(x,y)=>x===0||y===0?hex('#4d6b8c'):[...mixc(hex('#6f9cc2'),hex('#a8d0e8'),clamp((x-y+20)/34,0,1)),a]);
  TILE.w_glass_p=TILE.w_glass_w;
  // shop fronts: striped awning, glass that is always lit after dark
  const AWN={red:'#d8454a',blue:'#3f78c4',green:'#3f9a62',yellow:'#efb93a',pink:'#f08fae',orange:'#ee8038',brown:'#8a5a3c',navy:'#33416f',teal:'#1f9294',purple:'#8562b5'};
  for(const n in AWN){const A=hex(AWN[n]),fr=hex('#f4efe2'),base_=hex('#6b5a50');
    const front=door=>(x,y)=>{
      if(y<6)return y===5?sh(A,.72):(x>>2)%2?A:hex('#fbf6ea'); if(y>=21&&!door)return base_; if(x===0||x===15||y===6)return fr;
      if(door){if(x<3||x>12)return [...hex('#9cc3dc'),64]; if(x===3||x===12||y===7)return sh(A,.8); if(x===10&&y>13&&y<17)return hex('#f4d35e'); return [...hex('#b9dcee'),64]}
      const k=hash(x>>1,y>>1,n.length+x); if(y>13&&k>.55)return [...sh(hex(['#f6a6c0','#fff0a8','#9fd6a8','#f6a03a'][(x>>1)%4]),.95),64];
      return [...mixc(hex('#9cc3dc'),hex('#d2ecf6'),clamp((x-y+16)/26,0,1)),64]};
    paint('shop_'+n+'_w',16,24,front(false)); paint('shop_'+n+'_d',16,24,front(true));
  }
}
// signboards: Korean text drawn with the page font, then hardened to two colours
const scv=document.createElement('canvas'), sg=scv.getContext('2d',{willReadFrequently:true});
function sign(text,bg='#d8323f',fg='#ffffff',vert=false){
  const id='S'+text+bg+fg+vert; if(TILE[id])return TILE[id];
  const F='12px Galmuri11,"Apple SD Gothic Neo","Malgun Gothic",sans-serif', ch=[...text]; sg.font=F;
  const w=vert?16:Math.ceil(sg.measureText(text).width)+8, h=vert?ch.length*13+5:16;
  scv.width=w; scv.height=h; sg.font=F; sg.fillStyle='#000'; sg.fillRect(0,0,w,h); sg.fillStyle='#fff'; sg.textBaseline='middle';
  if(vert){sg.textAlign='center';ch.forEach((c,i)=>sg.fillText(c,8,9.5+i*13))}else sg.fillText(text,4,8.5);
  const d=sg.getImageData(0,0,w,h).data, B=hex(bg), Fg=hex(fg), Bd=sh(B,.68);
  return paint(id,w,h,(x,y)=>{const c=d[(y*w+x)*4]>110?Fg:(x===0||y===0||x===w-1||y===h-1)?Bd:B;return [c[0],c[1],c[2],128]});
}
const atlas=gl.createTexture();
function upload(){ gl.bindTexture(gl.TEXTURE_2D,atlas); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,AW,AH,0,gl.RGBA,gl.UNSIGNED_BYTE,PX);
  for(const [a,b] of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b); dirty=false; }

// ---------- geometry: position, uv, light per vertex ----------
function Batch(){ const a=[]; return {a,n:0,buf:null,
  quad(p,t,l=1,rot=0){const e=.06,U=[[t[0]+e,t[3]-e],[t[2]-e,t[3]-e],[t[2]-e,t[1]+e],[t[0]+e,t[1]+e]];for(const i of [0,1,2,0,2,3]){const q=p[i],uv=U[(i+rot)%4];a.push(q[0],q[1],q[2],uv[0]/AW,uv[1]/AH,l)}},
  box(x0,y0,z0,x1,y1,z1,t,o={}){const L=o.l||1;
    this.quad([[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]],o.s||t,.9*L); this.quad([[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1]],o.e||t,.76*L);
    this.quad([[x1,y1,z0],[x0,y1,z0],[x0,y1,z1],[x1,y1,z1]],o.n||t,.6*L); this.quad([[x0,y1,z0],[x0,y0,z0],[x0,y0,z1],[x0,y1,z1]],o.w||t,.7*L);
    this.quad([[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],o.top||t,L);},
  frust(x,y,z0,z1,r0,r1,t,L=1){const c=[[-1,-1],[1,-1],[1,1],[-1,1]],lm=[.9,.76,.6,.7];
    for(let i=0;i<4;i++){const p=c[i],q=c[(i+1)%4];this.quad([[x+p[0]*r0,y+p[1]*r0,z0],[x+q[0]*r0,y+q[1]*r0,z0],[x+q[0]*r1,y+q[1]*r1,z1],[x+p[0]*r1,y+p[1]*r1,z1]],t,lm[i]*L)}
    this.quad(c.map(q=>[x+q[0]*r1,y+q[1]*r1,z1]),t,L); if(z0>0)this.quad(c.map(q=>[x+q[0]*r0,y+q[1]*r0,z0]),t,.5*L);},
  done(dyn){const d=new Float32Array(a);this.n=d.length/6;this.buf??=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);gl.bufferData(gl.ARRAY_BUFFER,d,dyn?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);a.length=0;return this}};
}
function drawBatch(b,holes){ if(!b.n)return; gl.bindBuffer(gl.ARRAY_BUFFER,b.buf); gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0); gl.vertexAttribPointer(1,2,gl.FLOAT,false,24,12); gl.vertexAttribPointer(2,1,gl.FLOAT,false,24,20); gl.uniform1f(WP.U.H,holes?1:0); gl.drawArrays(gl.TRIANGLES,0,b.n); }

// ---------- what people can do: every place advertises actions and what they give (the Sims' smart objects) ----------
// d: change to needs over the whole action. h 포만, e 에너지, f 재미, s 친구, c 청결
const NEED={h:['포만',.09],e:['에너지',.06],f:['재미',.08],s:['친구',.05],c:['청결',.045]};
const A=(label,min,d,o={})=>({label,min,d,...o});
const ACT={
  bed:[A('잠자기',480,{e:100,h:-18},{pose:'sleep',until:'e',say:['쿨쿨…','zzZ'],priv:1,fast:1}),A('낮잠 한 시간',60,{e:22},{pose:'sleep',say:['zzZ'],priv:1,fast:1})],
  shower:[A('샤워하기',20,{c:80,e:4},{hide:1,say:['쏴아아','흥얼흥얼 ♪'],priv:1})],
  pc:[A('게임하기',60,{f:45,e:-6,s:4},{pose:'type',say:['한 판만 더…','이겼다!'],priv:1})],
  fridge:[A('냉장고 털기',15,{h:28},{pose:'eat',say:['냠냠'],priv:1})],
  closet:[A('옷 갈아입기',5,{f:6},{say:['이게 낫나?'],priv:1,fn:'change'}),A('옷장 게임 열기',0,{},{priv:1,fn:'wardrobe'})],
  conv:[A('삼각김밥',10,{h:24},{cost:1500,pose:'eat',say:['참치마요!']}),A('컵라면',15,{h:36,f:3},{cost:2000,pose:'eat',say:['후루룩']})],
  bunsik:[A('떡볶이',20,{h:46,f:8},{cost:4500,say:['매콤해!','냠냠']}),A('김밥 한 줄',12,{h:30},{cost:4000,say:['든든하다']})],
  cart:[A('떡볶이',15,{h:40,f:10},{cost:4000,pose:'eat',say:['호호 뜨거','이 맛이지']}),A('어묵 하나',6,{h:12,f:4},{cost:1000,pose:'eat',say:['국물이 끝내줘']})],
  cafe:[A('아메리카노',20,{e:20,f:8},{cost:4500,say:['카페인 충전','후…']}),A('케이크 한 조각',25,{h:20,f:16},{cost:6500,say:['달다 달아']})],
  bakery:[A('소금빵',10,{h:22,f:8},{cost:3500,say:['갓 나온 빵!']})],
  gelato:[A('젤라또 한 컵',12,{h:10,f:20},{cost:5000,say:['두 가지 맛으로요']})],
  flower:[A('꽃 구경하기',15,{f:16},{say:['향기 좋다']}),A('꽃 한 다발 사기',10,{f:28},{cost:12000,say:['오늘은 나한테 선물']})],
  karaoke:[A('코인노래방 세 곡',20,{f:42,e:-5},{cost:2000,say:['♪ 라라라','고음 불가…','앵콜!']})],
  arcade:[A('인형 뽑기',10,{f:18},{cost:2000,say:['아 거의 됐는데','뽑았다!']}),A('리듬 게임',15,{f:30,e:-6,c:-6},{cost:1500,say:['퍼펙트!']})],
  gukbap:[A('순대국밥',30,{h:75,e:6},{cost:10000,say:['뜨끈하다','이 집 잘하네']})],
  chicken:[A('치킨 반 마리',40,{h:62,f:18},{cost:11000,say:['바삭!','치킨은 진리']})],
  bench:[A('앉아서 쉬기',30,{e:8,f:6},{pose:'sit',say:['좋다…','바람이 솔솔']})],
  gym:[A('운동기구 타기',20,{f:16,e:-8,c:-10},{pose:'workout',say:['하나 둘, 하나 둘']})],
  pavilion:[A('정자에서 멍하니 있기',40,{e:10,f:12},{pose:'sit',say:['멍…']})],
  stream:[A('천변 산책하기',45,{f:34,e:-6},{route:1,say:['물소리 좋다','오리다!']})],
  office:[A('출근하기 (4시간)',240,{e:-28,f:-24,h:-10,s:8},{pay:48000,hide:1,open:[7,20],say:['타닥타닥','회의 중…','렌더 거는 중'],priv:1,fast:1})],
  civic:[A('구청 광장 구경하기',15,{f:8},{say:['분수가 나오네']})],
};
const TALK=A('말 걸기',16,{s:30,f:8},{pose:'talk',face:'happy'});
const LINES=['오늘 뭐 했어?','밥 먹었어?','그 옷 어디서 샀어?','날씨 좋다','주말에 뭐 해?','ㅋㅋㅋㅋ','진짜?','나도 나도','떡볶이 먹으러 갈래?','요즘 뭐 봐?'];

// ---------- districts ----------
const W=60, H=48;
function district(def){
  const g=new Array(W*H).fill('p'), blk=new Uint8Array(W*H), G=Batch(), Pp=Batch(), blds=[], objs=[], lamps=[], lights=[], lanes=[], zone=[];
  const fill=(x0,y0,x1,y1,c)=>{for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++)if(i>=0&&j>=0&&i<W&&j<H)g[j*W+i]=c};
  const block=(x0,y0,x1=x0,y1=y0)=>{for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++)if(i>=0&&j>=0&&i<W&&j<H)blk[j*W+i]=1};
  const [ej,en]=def.ew, [ni,nn]=def.ns;
  fill(0,ej,W-1,ej+en-1,'r'); fill(ni,0,ni+nn-1,H-1,'r');
  fill(ni-4,ej,ni-2,ej+en-1,'x'); fill(ni+nn+1,ej,ni+nn+3,ej+en-1,'x'); fill(ni,ej-4,ni+nn-1,ej-2,'y'); fill(ni,ej+en+1,ni+nn-1,ej+en+3,'y');
  for(let k=0;k<en/2;k++)lanes.push({ax:0,c:ej+1+2*k,dir:k<en/4?1:-1,stop:k<en/4?ni-5.3:ni+nn+5.3});
  for(let k=0;k<nn/2;k++)lanes.push({ax:1,c:ni+1+2*k,dir:k<nn/4?-1:1,stop:k<nn/4?ej+en+5.3:ej-5.3});

  const obj=(name,x,y,z,spot,acts,o={})=>{const q={name,x,y,z,spot,acts,...o};objs.push(q);return q};
  // a building: one quad per metre of wall and per floor, shop front below, sign over the door
  const SIDE={s:b=>[[b.x,b.y],[1,0],[0,-1],b.w],e:b=>[[b.x+b.w,b.y],[0,1],[1,0],b.d],n:b=>[[b.x+b.w,b.y+b.d],[-1,0],[0,1],b.w],w:b=>[[b.x,b.y+b.d],[0,-1],[-1,0],b.d]};
  const LUM={s:.9,e:.76,n:.6,w:.7}, FH=1.5;
  function bld(b){
    const B=Batch(), HH=b.fl*FH, st=b.st||'beige', door=b.door||'s'; block(b.x,b.y,b.x+b.w-1,b.y+b.d-1);
    for(const sd in SIDE){const [o,rt,,len]=SIDE[sd](b), mid=len>>1;
      for(let k=0;k<len;k++)for(let f=0;f<b.fl;f++){
        let t; const r=hash(b.x*3+k,b.y*5+f,sd.charCodeAt(0));
        if(f===0&&b.shop&&(sd===door||b.shopAll))t=T('shop_'+b.shop+(sd===door&&k===mid?'_d':'_w'));
        else if(f===0&&sd===door&&k===mid)t=T('shop_'+(b.shop||'brown')+'_d');
        else if(st==='glass')t=T(r<.45?'w_glass_l':'w_glass_w');
        else t=T('w_'+st+((k+(b.x&1))%2||f===0&&!b.shop&&r<.3?'_p':r<.5?'_l':'_w'));
        const p0=[o[0]+rt[0]*k,o[1]+rt[1]*k], p1=[o[0]+rt[0]*(k+1),o[1]+rt[1]*(k+1)], z=f*FH;
        B.quad([[p0[0],p0[1],z],[p1[0],p1[1],z],[p1[0],p1[1],z+FH],[p0[0],p0[1],z+FH]],t,LUM[sd]);
      }}
    // roof, parapet, rooftop things
    const rt=T(b.roof==='G'?'roofG':b.roof==='D'?'roofD':'roofC'), x1=b.x+b.w, y1=b.y+b.d;
    B.quad([[b.x,b.y,HH],[x1,b.y,HH],[x1,y1,HH],[b.x,y1,HH]],rt,1);
    const pc=sol(st==='glass'?'#4d6b8c':'#cfc8b8');
    B.box(b.x,b.y,HH,x1,b.y+.18,HH+.3,pc); B.box(b.x,y1-.18,HH,x1,y1,HH+.3,pc); B.box(b.x,b.y,HH,b.x+.18,y1,HH+.3,pc); B.box(x1-.18,b.y,HH,x1,y1,HH+.3,pc);
    const rx_=b.x+b.w*.3, ry_=b.y+b.d*.55;
    if(b.top==='tank'){B.box(rx_,ry_,HH+.5,rx_+1.3,ry_+1.3,HH+1.6,sol('#f0c850'));for(const [u,v] of [[0,0],[1.2,0],[0,1.2],[1.2,1.2]])B.box(rx_+u,ry_+v,HH,rx_+u+.1,ry_+v+.1,HH+.5,sol('#6f7480'))}
    if(b.top==='ac'||b.fl>3)for(let k=0;k<3;k++)B.box(b.x+.8+k*1.3,b.y+.7,HH,b.x+1.7+k*1.3,b.y+1.4,HH+.6,sol('#d9dbe0'),{s:T('glassD')});
    if(b.top==='room'){B.box(b.x+.6,y1-3,HH,b.x+3.4,y1-.6,HH+1.4,T('w_white_p'),{top:T('roofG'),s:T('w_white_w')})}
    if(b.top==='flag')for(let k=0;k<3;k++){const fx=b.x+1+k*1.3,fy=b.y+b.d+.7;B.box(fx,fy,0,fx+.07,fy+.07,4.2,sol('#d9dbe0'));B.box(fx+.07,fy+.01,3.5,fx+.9,fy+.05,4.1,sol(['#3f78c4','#f4f1e8','#3f9a62'][k]))}
    // signs
    const [o,rtv,nv,len]=SIDE[door](b), mid=(len>>1)+.5, dc=[o[0]+rtv[0]*mid,o[1]+rtv[1]*mid];
    if(b.sign){const t=sign(...b.sign), sw=Math.min(len-.3,(t[2]-t[0])/16*.85), z0=b.fl>1?1.52:1.5, c=[dc[0]+nv[0]*.1,dc[1]+nv[1]*.1];
      B.quad([[c[0]-rtv[0]*sw/2,c[1]-rtv[1]*sw/2,z0],[c[0]+rtv[0]*sw/2,c[1]+rtv[1]*sw/2,z0],[c[0]+rtv[0]*sw/2,c[1]+rtv[1]*sw/2,z0+.85],[c[0]-rtv[0]*sw/2,c[1]-rtv[1]*sw/2,z0+.85]],t,1);}
    (b.v||[]).forEach(([tx,bg,fg],k)=>{const t=sign(tx,bg,fg||'#ffffff',true), hh=(t[3]-t[1])/16*.62, at=len-.55-k*.8, c=[o[0]+rtv[0]*at+nv[0]*.1,o[1]+rtv[1]*at+nv[1]*.1], z1=Math.min(HH-.1,1.7+hh+ (b.fl>2?1.2:0));
      B.quad([[c[0]-rtv[0]*.31,c[1]-rtv[1]*.31,z1-hh],[c[0]+rtv[0]*.31,c[1]+rtv[1]*.31,z1-hh],[c[0]+rtv[0]*.31,c[1]+rtv[1]*.31,z1],[c[0]-rtv[0]*.31,c[1]-rtv[1]*.31,z1]],t,1)});
    blds.push({b:B.done(),x0:b.x,y0:b.y,x1,y1,h:HH});
    const spot=[Math.floor(dc[0]+nv[0]*.5),Math.floor(dc[1]+nv[1]*.5)];
    if(b.acts)obj(b.name,dc[0],dc[1],Math.min(HH,3)+.55,spot,b.acts,{inside:1,open:b.open,face:Math.atan2(-nv[0],nv[1])});
    return spot;
  }
  const tree=(x,y,k='leaf',s=1,z=0)=>{block(x,y);const cx=x+.5,cy=y+.5;Pp.box(cx-.1,cy-.1,z,cx+.1,cy+.1,z+1.1*s,sol('#7a5a3c'));Pp.frust(cx,cy,z+.9*s,z+1.9*s,.78*s,.62*s,T(k));Pp.frust(cx,cy,z+1.9*s,z+2.9*s,.62*s,.14*s,T(k))};
  const lamp=(x,y,dx=0,dy=0)=>{const cx=x+.5,cy=y+.5;Pp.box(cx-.05,cy-.05,0,cx+.05,cy+.05,3.3,sol('#4a5266'));Pp.box(cx-.05+Math.min(0,dx)*.9,cy-.05+Math.min(0,dy)*.9,3.2,cx+.05+Math.max(0,dx)*.9,cy+.05+Math.max(0,dy)*.9,3.3,sol('#4a5266'));
    const hx=cx+dx*.9,hy=cy+dy*.9;Pp.box(hx-.22,hy-.22,3.08,hx+.22,hy+.22,3.2,sol('#fff2c0',128));lamps.push([hx,hy])};
  const bench=(x,y,along='x',acts=ACT.bench,name='벤치',spot)=>{const s=sol('#b98052'),d=sol('#6f7480');
    if(along==='x'){block(x,y,x+1,y);Pp.box(x+.1,y+.2,.4,x+1.9,y+.75,.5,s);Pp.box(x+.1,y+.72,.5,x+1.9,y+.8,.95,s);Pp.box(x+.2,y+.3,0,x+.3,y+.7,.4,d);Pp.box(x+1.7,y+.3,0,x+1.8,y+.7,.4,d);
      obj(name,x+1,y+.5,1.15,spot||[x,y-1],acts,{pos:{x:x+.6,y:y+.42,dir:0,z:0}})}
    else{block(x,y,x,y+1);Pp.box(x+.2,y+.1,.4,x+.75,y+1.9,.5,s);Pp.box(x+.2,y+.1,.5,x+.28,y+1.9,.95,s);Pp.box(x+.3,y+.2,0,x+.7,y+.3,.4,d);Pp.box(x+.3,y+1.7,0,x+.7,y+1.8,.4,d);
      obj(name,x+.5,y+1,1,[x+1,y],acts,{pos:{x:x+.58,y:y+.6,dir:PI/2,z:0}})}};
  const cart=(x,y,name)=>{block(x,y,x+1,y);Pp.box(x+.05,y+.1,0,x+1.95,y+.9,.95,sol('#c9ccd4'),{top:sol('#e9e3d2')});for(const [u,v] of [[.1,.12],[1.82,.12],[.1,.8],[1.82,.8]])Pp.box(x+u,y+v,.95,x+u+.07,y+v+.07,1.9,sol('#6f7480'));
    Pp.frust(x+1,y+.5,1.9,2.45,1.25,.7,T('tent'));Pp.box(x+.3,y+.3,.95,x+.9,y+.7,1.08,sol('#d8454a'));Pp.box(x+1.1,y+.3,.95,x+1.7,y+.7,1.05,sol('#f6a03a'));Pp.box(x+1.9,y+.35,1.45,x+2.05,y+.65,1.85,sol('#ff6a4a',128));
    obj(name,x+1,y+.5,2.7,[x+1,y-1],ACT.cart,{face:PI})};
  const subway=(x,y,label,col,mouth)=>{block(x,y,x+1,y+1);const c=sol('#cfd3da'),gls=T('glassD');
    Pp.box(x,y,0,x+2,y+.15,1,c);Pp.box(x,y+1.85,0,x+2,y+2,1,c);if(mouth==='e')Pp.box(x,y,0,x+.15,y+2,1,c);else Pp.box(x+1.85,y,0,x+2,y+2,1,c);
    Pp.quad([[x+.15,y+.15,.02],[x+1.85,y+.15,.02],[x+1.85,y+1.85,.02],[x+.15,y+1.85,.02]],sol('#2a2f40'),1);
    for(const [u,v] of [[.02,.02],[1.9,.02],[.02,1.9],[1.9,1.9]])Pp.box(x+u,y+v,1,x+u+.08,y+v+.08,2.3,sol('#4a5266'));Pp.box(x-.1,y-.1,2.3,x+2.1,y+2.1,2.42,gls);
    const px=mouth==='e'?x+2.3:x-.3,t=sign(label,col,'#ffffff');Pp.box(px-.06,y+1-.06,0,px+.06,y+1+.06,3.1,sol('#4a5266'));const sw=(t[2]-t[0])/16*.8;
    Pp.box(px-sw/2,y+.95,3.1,px+sw/2,y+1.05,3.9,sol(col),{s:t,n:t});
    return [mouth==='e'?x+2:x-1,y+1]};
  const signal=(x,y)=>{Pp.box(x+.44,y+.44,0,x+.56,y+.56,3,sol('#4a5266'));Pp.box(x+.36,y+.36,2.5,x+.64,y+.64,3.3,sol('#2a2f40'));lights.push([x+.5,y+.5])};
  const pole=(x,y)=>{Pp.box(x+.42,y+.42,0,x+.58,y+.58,4.4,sol('#8d8a80'));Pp.box(x+.1,y+.46,3.9,x+.9,y+.54,4,sol('#8d8a80'));Pp.box(x+.3,y+.4,3.2,x+.7,y+.6,3.7,sol('#a7abb3'))};
  const wire=(x0,y0,x1,y1)=>{for(const z of [3.95,3.6])Pp.quad([[x0+.5,y0+.5,z],[x1+.5,y1+.5,z-.0],[x1+.5,y1+.5,z+.03],[x0+.5,y0+.5,z+.03]],sol('#2a2f40'),1)};
  const bed_=(x0,y0,x1,y1,t='flower')=>{fill(x0,y0,x1,y1,'g');for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++)zone.push([i,j,t])};
  const C={g,blk,fill,block,bld,tree,lamp,bench,cart,subway,signal,pole,wire,obj,Pp,bed_,ej,en,ni,nn,zone};
  const info=def.make(C)||{};

  // corners of the crossing: signals and lamps
  for(const [x,y] of [[ni-1,ej-1],[ni+nn,ej-1],[ni-1,ej+en],[ni+nn,ej+en]])signal(x,y);
  for(let i=3;i<W;i+=9){if(Math.abs(i-ni-nn/2)>7){if(g[(ej-1)*W+i]==='p'&&!blk[(ej-1)*W+i])lamp(i,ej-1,0,1);if(g[(ej+en)*W+i]==='p'&&!blk[(ej+en)*W+i])lamp(i,ej+en,0,-1)}}
  for(let j=4;j<H;j+=9){if(Math.abs(j-ej-en/2)>7){if(g[j*W+ni-1]==='p'&&!blk[j*W+ni-1])lamp(ni-1,j,1,0);if(g[j*W+ni+nn]==='p'&&!blk[j*W+ni+nn])lamp(ni+nn,j,-1,0)}}

  // ground
  const GT={p:'pave',z:'plaza',r:'asph',x:'cross',y:'cross',w:'water',d:'dirt',k:'deck',a:'alley',h:'floor',b:'track',t:'tile'};
  const zt={};for(const [i,j,t] of zone)zt[j*W+i]=t;
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){const c=g[j*W+i],z=c==='w'?-.3:0,t=T(zt[j*W+i]||(c==='g'?(hash(i,j,1)>.5?'grassA':'grassB'):GT[c]));
    G.quad([[i,j,z],[i+1,j,z],[i+1,j+1,z],[i,j+1,z]],t,c==='r'||c==='x'||c==='y'?.96:1,c==='y'?1:0);
    if(c==='w')for(const [di,dj,p] of [[0,-1,[[i,j],[i+1,j]]],[1,0,[[i+1,j],[i+1,j+1]]],[0,1,[[i+1,j+1],[i,j+1]]],[-1,0,[[i,j+1],[i,j]]]]){const q=i+di<0||i+di>=W?null:g[(j+dj)*W+i+di];if(q&&q!=='w')G.quad([[...p[0],-.3],[...p[1],-.3],[...p[1],0],[...p[0],0]],T('cliff'),.8)}}
  // lane paint
  const yl=sol('#f0c850'), wl=sol('#f1efe6'), seg=(x0,y0,x1,y1,t)=>G.quad([[x0,y0,.012],[x1,y0,.012],[x1,y1,.012],[x0,y1,.012]],t,1);
  const gapx=[ni-5.5,ni+nn+5.5], gapy=[ej-5.5,ej+en+5.5];
  for(const [a,b] of [[0,gapx[0]],[gapx[1],W]]){seg(a,ej+en/2-.12,b,ej+en/2+.12,yl);for(let k=2;k<en;k+=2)if(k!==en/2)for(let x=a+.5;x<b-1;x+=3)seg(x,ej+k-.06,x+1.5,ej+k+.06,wl)}
  for(const [a,b] of [[0,gapy[0]],[gapy[1],H]]){seg(ni+nn/2-.12,a,ni+nn/2+.12,b,yl);for(let k=2;k<nn;k+=2)if(k!==nn/2)for(let y=a+.5;y<b-1;y+=3)seg(ni+k-.06,y,ni+k+.06,y+1.5,wl)}
  seg(ni-5.4,ej,ni-5.1,ej+en/2,wl);seg(ni+nn+5.1,ej+en/2,ni+nn+5.4,ej+en,wl);seg(ni,ej+en+5.1,ni+nn/2,ej+en+5.4,wl);seg(ni+nn/2,ej-5.4,ni+nn,ej-5.1,wl);
  // the slab the diorama sits on
  for(const [p,q,l] of [[[0,0],[W,0],.8],[[W,0],[W,H],.66],[[W,H],[0,H],.5],[[0,H],[0,0],.6]])G.quad([[...p,-2.2],[...q,-2.2],[...q,0],[...p,0]],sol('#8d7a5f'),l);

  const walk=new Uint8Array(W*H), cost=new Float32Array(W*H);
  for(let n=0;n<W*H;n++){const c=g[n];walk[n]=!blk[n]&&c!=='r'&&c!=='w'?1:0;cost[n]=c==='g'?1.5:c==='x'||c==='y'?1.15:1}
  return {...def,...info,g,walk,cost,G:G.done(),Pp:Pp.done(),blds,objs,lamps,lights,lanes,ej,en,ni,nn,npcs:[],cars:[]};
}

const L7='#747f00', L3='#ef7c1c';
const DEFS={
naebang:{name:'내방역',sub:'방배동',ew:[20,8],ns:[27,4],ride:['7호선 내방','고속터미널 환승','3호선 양재'],
 make(c){const {fill,block,bld,tree,lamp,bench,cart,subway,pole,wire,obj,Pp,bed_}=c;
  // south-west: home, the alley behind the shops
  fill(0,11,23,12,'a');
  fill(2,3,10,10,'h');block(2,3,10,3);block(2,10,10,10);block(2,3,2,10);block(10,3,10,10);c.blk[10*W+6]=0;
  const wl=T('w_white_p'),cap=sol('#f4f1e8');for(const [x0,y0,x1,y1] of [[2,3,11,3.25],[2,10.75,6,11],[7,10.75,11,11],[2,3,2.25,11],[10.75,3,11,11]])Pp.box(x0,y0,0,x1,y1,.9,wl,{top:cap});
  fill(8,7,9,9,'t');Pp.quad([[4.5,5.5,.015],[8,5.5,.015],[8,8,.015],[4.5,8,.015]],T('rug'),1);
  block(3,8,3,9);Pp.box(3.05,8.05,0,3.95,9.95,.38,sol('#b98052'));Pp.box(3.08,8.1,.38,3.92,9.9,.5,sol('#fff6df'));Pp.box(3.08,8.1,.5,3.92,9.2,.56,sol('#f6a6c0'));Pp.box(3.2,9.45,.5,3.8,9.85,.62,sol('#ffffff'));Pp.box(3.02,9.9,0,3.98,10,.9,sol('#b98052'));
  obj('침대',3.5,9,1,[4,8],ACT.bed,{pos:{x:3.5,y:8.2,dir:0,z:.52}});
  block(3,4,3,5);Pp.box(3.05,4.05,0,3.75,5.95,1.95,sol('#c79866'),{e:T('deck')});Pp.box(3.75,4.9,.7,3.8,5.1,1.2,sol('#f4d35e'));obj('옷장',3.4,5,2.1,[4,5],ACT.closet,{face:-PI/2});
  block(6,4,7,4);Pp.box(6.05,4.1,.68,7.95,4.9,.76,sol('#c79866'));for(const u of [6.08,7.84])Pp.box(u,4.15,0,u+.08,4.85,.68,sol('#8a5a3c'));Pp.box(6.6,4.2,.76,7.4,4.3,1.3,sol('#2a2f40'),{n:sol('#86bfe6',128)});Pp.box(6.9,4.25,.76,7.1,4.35,.82,sol('#2a2f40'));
  Pp.box(6.75,4.95,0,7.25,5.4,.45,sol('#d8454a'));obj('컴퓨터',7,4.5,1.5,[7,5],ACT.pc,{pos:{x:7,y:5.3,dir:0,z:0}});
  block(9,4);Pp.box(9.1,4.1,0,9.9,4.85,1.8,sol('#e9eef2'),{n:sol('#cfd9e0')});Pp.box(9.15,4.85,1,9.2,4.9,1.5,sol('#8d929e'));obj('냉장고',9.5,4.5,2,[9,5],ACT.fridge,{face:0});
  block(9,8,9,9);Pp.box(9,8,0,10,10,.12,sol('#cfe1e6'));for(const [u,v] of [[9,8],[9.92,8],[9,9.92],[9.92,9.92]])Pp.box(u,v,0,u+.08,v+.08,2,sol('#d9dbe0'));Pp.box(9.4,9.85,1.7,9.6,9.95,1.9,sol('#8d929e'));Pp.quad([[9,8,.1],[9,10,.1],[9,10,2],[9,8,2]],T('glassD'),.9);
  obj('샤워부스',9.5,9,2.1,[8,9],ACT.shower,{face:PI/2});
  Pp.box(5.3,9.9,0,5.7,10.3,.5,sol('#b5654a'));Pp.frust(5.5,10.1,.5,1.3,.32,.1,T('leaf'));
  obj('우리 집',6.5,10.9,1.5,[6,11],[],{home:1});
  bld({x:13,y:4,w:6,d:7,fl:2,st:'white',shop:'green',roof:'C',door:'n',name:'편의점',sign:['24시 편의점','#3f9a62'],acts:ACT.conv,top:'ac'});
  bld({x:20,y:4,w:4,d:7,fl:3,st:'navy',shop:'purple',roof:'D',door:'n',name:'코인노래방',sign:['코인노래방','#8562b5','#fff0a8'],acts:ACT.karaoke,v:[['노래','#d8454a']]});
  bld({x:2,y:13,w:7,d:4,fl:2,st:'brick',shop:'red',roof:'G',door:'n',name:'방배분식',sign:['방배분식','#d8454a'],acts:ACT.bunsik,open:[9,22],top:'tank'});
  bld({x:10,y:13,w:6,d:4,fl:2,st:'beige',shop:'yellow',roof:'C',door:'n',name:'빵집',sign:['서리풀 빵집','#8a5a3c','#fff0c8'],acts:ACT.bakery,open:[7,21]});
  bld({x:17,y:13,w:6,d:4,fl:4,st:'grey',shop:'blue',roof:'D',door:'n',sign:['내방프라자','#33416f'],v:[['치과','#3f78c4'],['수학학원','#d8454a'],['필라테스','#1f9294']]});
  for(const x of [1,9,16,23])pole(x,11);for(const [a,b] of [[1,9],[9,16],[16,23]])wire(a,11,b,11);
  for(const x of [11,12,19])Pp.box(x+.2,11.15,0,x+.8,11.5,.9,sol(['#3f78c4','#f0c850','#3f9a62'][x%3]));   // recycling bins
  const sw=subway(24,17,'내방역 7',L7,'e');obj('내방역',25,18,2.6,[26,18],[],{station:1});
  // south-east: plaza building, arcade, villas
  bld({x:35,y:9,w:9,d:8,fl:5,st:'beige',shop:'navy',roof:'C',door:'n',sign:['서리풀프라자','#1f9294'],v:[['내과','#3f9a62'],['영어학원','#3f78c4'],['PC방','#d8454a'],['헬스','#8562b5']],top:'tank'});
  bld({x:45,y:11,w:6,d:6,fl:2,st:'pink',shop:'pink',roof:'D',door:'n',name:'오락실',sign:['뿅뿅 오락실','#f08fae','#33416f'],acts:ACT.arcade});
  for(const [x,st] of [[35,'brick'],[42,'yellow'],[49,'brick']])bld({x,y:1,w:6,d:6,fl:3,st,roof:'G',door:'n',top:'room'});
  fill(31,7,59,8,'a');for(const x of [34,41,48])pole(x,7);wire(34,7,41,7);wire(41,7,48,7);
  cart(37,18,'포장마차');
  for(const x of [32,40,47])tree(x,17,'leafY');for(const x of [3,12,20])tree(x,19,'leafY');
  // north-west: the café lanes by exit 7
  fill(11,31,12,47,'a');fill(0,39,10,39,'a');
  bld({x:2,y:32,w:8,d:6,fl:2,st:'white',shop:'teal',roof:'C',door:'e',name:'카페 서리',sign:['카페 서리','#1f9294'],acts:ACT.cafe,open:[8,22]});
  bld({x:2,y:41,w:8,d:6,fl:2,st:'mint',shop:'pink',roof:'G',door:'e',name:'젤라또 가게',sign:['젤라또','#f08fae'],acts:ACT.gelato,open:[11,22]});
  bld({x:14,y:32,w:8,d:6,fl:3,st:'brick',shop:'orange',roof:'G',door:'w',name:'브런치 카페',sign:['브런치 방배','#ee8038'],acts:ACT.cafe,open:[9,21],top:'room'});
  bld({x:14,y:41,w:8,d:6,fl:2,st:'yellow',shop:'green',roof:'C',door:'w',name:'꽃집',sign:['꽃집 내방','#3f9a62'],acts:ACT.flower,open:[9,20]});
  for(const y of [34,37,43,46]){Pp.box(10.2,y+.2,0,10.8,y+.8,.35,sol('#b5654a'));Pp.frust(10.5,y+.5,.35,1,.34,.12,T(y%2?'leafP':'leaf'))}
  for(const [x,y] of [[13,38],[13,40]]){Pp.box(x+.2,y+.2,.6,x+.8,y+.8,.68,sol('#fff6df'));Pp.box(x+.45,y+.45,0,x+.55,y+.55,.6,sol('#6f7480'));block(x,y)}
  for(const x of [3,8,15,21])tree(x,29,'leafP');pole(12,31);pole(12,39);pole(12,47);wire(12,31,12,39);wire(12,39,12,47);
  subway(32,29,'내방역 7',L7,'w');obj('내방역',33,30,2.6,[31,30],[],{station:1});
  // north-east: Seoripul park and the hill the tunnel runs through
  fill(34,31,51,47,'g');fill(34,35,51,36,'d');fill(41,31,42,47,'d');bed_(36,45,39,46);bed_(44,32,47,33);
  for(const [x,y,k] of [[35,33,'leaf'],[38,32,'pine'],[36,38,'leafP'],[38,42,'leaf'],[35,44,'pine'],[45,39,'leaf'],[49,33,'leafP'],[50,38,'pine'],[47,44,'leaf'],[50,46,'leafP'],[44,46,'pine'],[39,38,'leafY']])tree(x,y,k,1.15);
  bench(44,37,'x');bench(38,34,'x');
  // pavilion
  for(const [u,v] of [[46,41],[48.8,41],[46,43.8],[48.8,43.8]])Pp.box(u,v,0,u+.2,v+.2,2.2,sol('#8a3230'));Pp.box(45.9,40.9,.3,49.1,44.1,.42,T('deck'));Pp.frust(47.5,42.5,2.2,3.3,2.1,.3,sol('#4f6f8a'));block(46,41,48,43);
  obj('정자',47.5,42.5,2,[45,42],ACT.pavilion,{pos:{x:46.6,y:42.5,dir:-PI/2,z:.42-.0}});
  // outdoor gym
  for(const x of [45,47]){Pp.box(x+.1,34.9,0,x+.2,35.0,1.5,sol('#f0c850'));Pp.box(x+.8,34.9,0,x+.9,35.0,1.5,sol('#f0c850'));Pp.box(x+.1,34.9,1.4,x+.9,35.0,1.5,sol('#3f78c4'));Pp.box(x+.25,34.6,.15,x+.75,35.2,.25,sol('#3f78c4'))}
  obj('운동기구',46.5,35,1.6,[46,36],ACT.gym,{pos:{x:46.5,y:35.6,dir:PI,z:0}});block(45,34,47,34);
  // the hill with Seoripul tunnel
  const hx=52;block(hx,12,59,19);block(hx,28,59,47);Pp.box(hx,12,0,60,20,4.5,T('cliff'),{top:T('grassB')});Pp.box(hx,28,0,60,48,5.5,T('cliff'),{top:T('grassA')});
  Pp.box(hx,20,3.4,60,28,5,T('cliff'),{top:T('grassB'),w:sol('#bdb9ae')});Pp.quad([[hx-.02,20.3,0],[hx-.02,27.7,0],[hx-.02,27.7,3.2],[hx-.02,20.3,3.2]],sol('#1b2238'),1);
  Pp.quad([[59.98,20,0],[59.98,28,0],[59.98,28,3.4],[59.98,20,3.4]],sol('#1b2238'),1);Pp.box(hx-.15,20,0,hx,20.35,3.5,sol('#bdb9ae'));Pp.box(hx-.15,27.65,0,hx,28,3.5,sol('#bdb9ae'));const ts=sign('서리풀터널','#3f9a62');Pp.quad([[hx-.2,26.2,3.5],[hx-.2,21.8,3.5],[hx-.2,21.8,4.4],[hx-.2,26.2,4.4]],ts,1);
  for(const [x,y,z] of [[54,14,4.5],[57,17,4.5],[55,31,5.5],[58,35,5.5],[54,40,5.5],[57,44,5.5],[53,46,5.5],[56,24,5]])tree(x,y,(x+y)%3?'pine':'leaf',1.2,z);
  return {spawn:[6,7],station:[26,18],stations:[[26,18],[31,30]]};
 }},
yangjae:{name:'양재역',sub:'양재동',ew:[22,8],ns:[26,8],ride:['3호선 양재','고속터미널 환승','7호선 내방'],
 make(c){const {fill,block,bld,tree,bench,cart,subway,pole,wire,obj,Pp,bed_,ni,nn}=c;
  // Yangjae stream along the south edge, the bridge carries the avenue over it
  for(const [a,b] of [[0,ni-4],[ni+nn+3,W-1]]){fill(a,0,b,0,'g');fill(a,1,b,3,'w');fill(a,4,b,4,'g');fill(a,5,b,6,'b');fill(a,7,b,7,'g')}
  fill(12,1,12,3,'k');fill(46,1,46,3,'k');
  for(const x of [ni-3.1,ni+nn+3]){Pp.box(x,0,0,x+.1,8,.95,sol('#d9dbe0'))}
  for(const x of [2,7,16,20,39,44,50,56])tree(x,7,x%3?'leafP':'leaf',1.1);for(const x of [4,10,18,41,48,54])bed_(x,4,x+1,4);
  bench(8,4,'x',ACT.bench,'천변 벤치',[8,5]);bench(52,4,'x',ACT.bench,'천변 벤치',[52,5]);
  obj('양재천',15,5.5,1.2,[15,6],ACT.stream,{route:[[3,6],[3,5],[20,5],[15,6]]});obj('양재천',43,5.5,1.2,[43,6],ACT.stream,{route:[[57,6],[57,5],[38,5],[43,6]]});
  // south-west: the district office and its plaza
  fill(3,15,21,18,'z');
  bld({x:5,y:9,w:14,d:6,fl:4,st:'white',roof:'C',door:'n',name:'구청',sign:['서초구청','#3f78c4'],acts:ACT.civic,top:'flag'});
  Pp.box(10.5,16,0,13.5,18,.3,sol('#cfd3da'));Pp.quad([[10.8,16.3,.31],[13.2,16.3,.31],[13.2,17.7,.31],[10.8,17.7,.31]],T('water'),1);Pp.box(11.9,16.9,.3,12.1,17.1,1.1,sol('#c8ecf6',128));block(10,16,13,17);
  bench(5,17,'x');bench(17,17,'x');for(const x of [3,8,15,21])tree(x,15,'leaf');
  // south-east: Maljukgeori food alley
  fill(37,12,59,13,'a');
  bld({x:37,y:14,w:7,d:5,fl:2,st:'brick',shop:'brown',roof:'G',door:'s',name:'국밥집',sign:['말죽거리 국밥','#8a5a3c','#fff0c8'],acts:ACT.gukbap,top:'tank'});
  bld({x:45,y:14,w:7,d:5,fl:3,st:'yellow',shop:'orange',roof:'C',door:'s',name:'치킨집',sign:['통닭 호프','#ee8038'],acts:ACT.chicken,open:[11,24],v:[['호프','#d8454a']]});
  bld({x:53,y:14,w:6,d:5,fl:2,st:'pink',shop:'pink',roof:'D',door:'s',name:'오락실',sign:['말죽 오락실','#f08fae','#33416f'],acts:ACT.arcade});
  bld({x:37,y:8,w:6,d:4,fl:2,st:'white',shop:'green',roof:'C',door:'n',name:'편의점',sign:['24시 편의점','#3f9a62'],acts:ACT.conv});
  bld({x:44,y:8,w:5,d:4,fl:3,st:'navy',shop:'purple',roof:'D',door:'n',name:'코인노래방',sign:['코인노래방','#8562b5','#fff0a8'],acts:ACT.karaoke});
  bld({x:54,y:8,w:5,d:4,fl:3,st:'brick',roof:'G',door:'n',top:'room'});
  cart(50,11,'포장마차');for(const x of [36,44,52,59])pole(x,13);wire(36,13,44,13);wire(44,13,52,13);wire(52,13,59,13);
  for(let x=38;x<59;x+=4)Pp.box(x+.3,12.9,2.6,x+.7,13.1,3,sol(['#d8454a','#f0c850','#3f78c4'][x%3],128));   // lanterns over the alley
  // north-east: offices
  fill(37,33,58,33,'z');
  bld({x:38,y:34,w:10,d:9,fl:7,st:'glass',roof:'D',door:'s',name:'회사',sign:['AI 스튜디오','#33416f'],acts:ACT.office,top:'ac'});
  bld({x:50,y:34,w:7,d:5,fl:2,st:'white',shop:'teal',roof:'C',door:'s',name:'테이크아웃 카페',sign:['커피 양재','#1f9294'],acts:ACT.cafe,open:[7,21]});
  bld({x:50,y:41,w:8,d:6,fl:6,st:'navy',roof:'D',door:'w',top:'ac'});
  for(const x of [37,48,58])tree(x,33,'leafY');bench(44,32,'x');
  // north-west: shops, bus stop, flower shop
  bld({x:3,y:34,w:9,d:8,fl:5,st:'grey',shop:'blue',roof:'C',door:'s',sign:['양재타워','#33416f'],v:[['은행','#3f78c4'],['안과','#1f9294'],['스터디카페','#8a5a3c']],top:'tank'});
  bld({x:14,y:34,w:8,d:6,fl:2,st:'mint',shop:'green',roof:'G',door:'s',name:'꽃집',sign:['양재 꽃집','#3f9a62'],acts:ACT.flower,open:[8,20]});
  fill(14,41,22,46,'g');for(const [x,y,k] of [[15,42,'leafP'],[18,45,'leaf'],[21,42,'pine'],[20,46,'leafP']])tree(x,y,k,1.1);bench(16,44,'x');
  // bus shelter
  for(const u of [8,11.9])Pp.box(u,30.1,0,u+.1,30.2,2.2,sol('#4a5266'));Pp.box(7.9,29.9,2.2,12.1,30.9,2.3,T('glassD'));Pp.box(8,30.15,0,12,30.2,1.6,T('glassD'));Pp.box(8.5,30.3,.4,11.5,30.7,.5,sol('#b98052'));block(8,30,11,30);
  const bs=sign('양재역 버스정류장','#3f78c4');Pp.quad([[8.2,30.1,1.65],[11.8,30.1,1.65],[11.8,30.1,2.15],[8.2,30.1,2.15]],bs,1);
  for(const x of [2,13,20])tree(x,31,'leafY');
  subway(23,19,'양재역 3',L3,'e');obj('양재역',24,20,2.6,[25,20],[],{station:1});
  subway(35,31,'양재역 3',L3,'w');obj('양재역',36,32,2.6,[34,32],[],{station:1});
  return {spawn:[25,20],station:[25,20]};
 }}};
const ZONES={};

// ---------- people ----------
let uid=0;
const person=(w,s,o={})=>({key:'p'+(uid++),w,s,x:0,y:0,z:0,dir:0,ph:Math.random()*9,path:[],queue:[],act:null,idle:0,n:Object.fromEntries(Object.keys(NEED).map(k=>[k,55+Math.random()*40])),...o});
const lookOf=w=>{ // what they put on in the wardrobe game carries over
  for(const k of ['closet-'+w,'closet-v1'])try{const q=JSON.parse(localStorage.getItem(k));if(q?.ALL?.[w]?.top)return {...base(w),...q.ALL[w]}}catch(e){}
  return base(w)};
const closetLooks=w=>CLOSETS[w].looks.split(' ').map(n=>ALL_LOOKS.find(l=>l[0]===n.replace('_',' ')));
const dressed=(w,l)=>({...base(w),...(l?{outer:null,hair:base(w).hair,...JSON.parse(JSON.stringify(l))}:{})});
function stranger(){const w=rnd(['a','b','c']),s=dressed(w,rnd(closetLooks(w))[1]);s.hair=rnd(['black','cocoa','choco','brown','brown','blond','silver']);if(Math.random()<.6)s.eyes=null;s.prop=s.prop.filter(p=>p!=='balloon');return person(w,s,{name:'동네 주민'})}

const TP={
  sit:t=>({z:-.5,spine:[2,0,0],head:[sin(t*1.2)*2,0,sin(t*.5)*10],tL:[-88,0,0],tR:[-88,0,0],sL:[86,0,0],sR:[86,0,0],aL:[-16,-5,0],aR:[-16,5,0],fL:[-42,0,0],fR:[-42,0,0]}),
  type:t=>({z:-.5,spine:[6,0,0],head:[8,0,sin(t*.7)*4],tL:[-88,0,0],tR:[-88,0,0],sL:[86,0,0],sR:[86,0,0],aL:[-34,-4,0],aR:[-34,4,0],fL:[-64+sin(t*14)*5,0,0],fR:[-64+sin(t*14+2)*5,0,0]}),
  eat:t=>({head:[6+sin(t*5)*3,0,0],spine:[2,0,0],aR:[-24,12,0],fR:[-112+sin(t*5)*16,0,-20],aL:[-12,-6,0],fL:[-70,0,20]}),
  talk:t=>({head:[sin(t*2.2)*3,0,sin(t*1.3)*7],spine:[0,sin(t*1.1)*2,0],aR:[-12,8,0],fR:[-58+sin(t*4)*22,0,0],aL:[0,-5,0],fL:[-16,0,0]}),
  workout:t=>({z:-Math.abs(sin(t*4))*.06,aL:[-40+sin(t*8)*50,-8,0],aR:[-40-sin(t*8)*50,8,0],fL:[-50,0,0],fR:[-50,0,0],tL:[-Math.abs(sin(t*4))*18,0,0],tR:[-Math.abs(sin(t*4))*18,0,0],sL:[Math.abs(sin(t*4))*30,0,0],sR:[Math.abs(sin(t*4))*30,0,0]}),
  sleep:t=>({pin:1,head:[0,0,12],aL:[0,-10,0],aR:[0,10,0],spine:[sin(t*1.2)*1.2,0,0]}),
};

// ---------- state ----------
const KEY='town-v1';
let save={}; try{save=JSON.parse(localStorage.getItem(KEY))||{}}catch(e){}
let who=WHO[save.who]?save.who:'c', money=save.money??30000, clock=save.clock??(8*60), speed=1, auto=save.auto??true, rel=save.rel||{};
let Z=null, me=null, people=[];
const cam={yaw:PI/4,yawTo:PI/4,hh:save.hh||7.5,x:0,y:0,px:0,py:0};
function keep(){ try{localStorage.setItem(KEY,JSON.stringify({who,money,clock,auto,rel,hh:cam.hh,zone:Z.id,x:me.x,y:me.y,n:me.n}))}catch(e){} }

function enter(id,at){
  Z=ZONES[id]||(ZONES[id]=Object.assign(district(DEFS[id]),{id}));
  if(!Z.npcs.length){const free=[];for(let n=0;n<W*H;n++)if(Z.walk[n]&&Z.g[n]==='p')free.push(n);
    const spawn=p=>{const n=rnd(free);p.x=n%W+.5;p.y=(n/W|0)+.5;Z.npcs.push(p)};
    for(let k=0;k<7;k++)spawn(stranger()); Z.friends={};for(const w in WHO){const p=person(w,lookOf(w),{name:WHO[w],friend:1});Z.friends[w]=p;spawn(p)}}
  if(!me)me=person(who,lookOf(who),{name:WHO[who],me:1,n:save.n||{h:72,e:86,f:64,s:58,c:80}});
  me.act=null;me.queue=[];me.path=[];me.hidden=false;me.pose=null;me.z=0;[me.x,me.y]=[at[0]+.5,at[1]+.5];
  people=[me,...Z.npcs.filter(p=>p.w!==who||!p.friend)];
  cam.x=me.x;cam.y=me.y;cam.px=cam.py=0;
  $('place').replaceChildren(el('div',{className:'card',textContent:`${Z.name} · ${Z.sub}`}));
  drawTags(true);
}

// ---------- paths: A* over the tile grid, no cutting corners ----------
function findPath(s,t){
  const ok=(i,j)=>i>=0&&j>=0&&i<W&&j<H&&Z.walk[j*W+i]; if(!ok(t[0],t[1]))return null; if(s[0]===t[0]&&s[1]===t[1])return [];
  const N=W*H,gs=new Float32Array(N).fill(1e9),from=new Int32Array(N).fill(-1),open=[];
  const push=(n,f)=>{open.push([f,n]);let i=open.length-1;while(i>0){const p=(i-1)>>1;if(open[p][0]<=open[i][0])break;[open[p],open[i]]=[open[i],open[p]];i=p}};
  const pop=()=>{const r=open[0],l=open.pop();if(open.length){open[0]=l;let i=0;for(;;){const a=i*2+1,b=a+1;let m=i;if(a<open.length&&open[a][0]<open[m][0])m=a;if(b<open.length&&open[b][0]<open[m][0])m=b;if(m===i)break;[open[m],open[i]]=[open[i],open[m]];i=m}}return r};
  const si=s[1]*W+s[0],ti=t[1]*W+t[0];gs[si]=0;push(si,0);
  while(open.length){const n=pop()[1];if(n===ti)break;const i=n%W,j=(n/W)|0;
    for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const x=i+di,y=j+dj;if(!ok(x,y))continue;if(di&&dj&&(!ok(i+di,j)||!ok(i,j+dj)))continue;
      const m=y*W+x,c=gs[n]+(di&&dj?1.414:1)*Z.cost[m];if(c<gs[m]){gs[m]=c;from[m]=n;push(m,c+Math.hypot(x-t[0],y-t[1]))}}}
  if(from[ti]<0)return null;const p=[];for(let n=ti;n!==si;n=from[n])p.push([n%W,(n/W)|0]);return p.reverse();
}
const tileOf=p=>[Math.floor(p.x),Math.floor(p.y)];
function nearWalk(i,j){ if(Z.walk[j*W+i])return [i,j]; for(let r=1;r<5;r++)for(let dj=-r;dj<=r;dj++)for(let di=-r;di<=r;di++){const x=i+di,y=j+dj;if(x>=0&&y>=0&&x<W&&y<H&&Z.walk[y*W+x])return [x,y]} return null; }

// ---------- traffic: one signal cycle for the whole crossing ----------
let sig=0; // 0-10 east-west cars go, 12-22 north-south cars go
const carsGo=ax=>ax===0?sig<10:sig>=12&&sig<22;
const mayCross=t=>t==='x'?sig>=12.6&&sig<19:sig>=.6&&sig<7;   // x lies across the east-west road
const CARS=[['#f1efe6',3.4,1.5,1.25],['#c9ccd4',3.4,1.5,1.25],['#34343e',3.4,1.5,1.25],['#3f6bb8',3.2,1.5,1.3],['#e89a3c',3.4,1.5,1.25,'taxi'],['#e89a3c',3.4,1.5,1.25,'taxi'],['#3f6fc8',7.2,1.8,2.3,'bus'],['#4c9a55',6.2,1.8,2.2,'bus'],['#d8454a',1.5,.6,1.1,'bike']];
function traffic(dt){
  sig=(sig+dt)%24;
  for(const L of Z.lanes){L.t=(L.t||Math.random()*5)-dt;const len=L.ax?H:W;
    if(L.t<=0){L.t=3+Math.random()*7;const k=rnd(CARS),p=L.dir>0?-4:len+4;if(!Z.cars.some(c=>c.L===L&&Math.abs(c.p-p)<10))Z.cars.push({L,p,col:k[0],len:k[1],wid:k[2],h:k[3],kind:k[4],v:0})}}
  for(const c of Z.cars){const L=c.L,front=c.p+L.dir*c.len/2;let go=true;
    if(!carsGo(L.ax)&&(L.stop-front)*L.dir>-.2&&(L.stop-front)*L.dir<1.2)go=false;
    for(const o of Z.cars)if(o!==c&&o.L===L){const gap=(o.p-c.p)*L.dir-(o.len+c.len)/2;if(gap>-1&&gap<1.4)go=false}
    for(const p of people){if(p.hidden)continue;const a=L.ax?p.y:p.x,b=L.ax?p.x:p.y,d=(a-front)*L.dir;if(Math.abs(b-L.c)<1.3&&d>-.3&&d<2.6)go=false}
    c.v+=((go?7.5:0)-c.v)*Math.min(1,dt*4);c.p+=L.dir*c.v*dt}
  Z.cars=Z.cars.filter(c=>c.p>-9&&c.p<(c.L.ax?H:W)+9);
}

// ---------- doing things ----------
const isOpen=o=>{if(!o.open)return true;const h=clock/60%24;return o.open[0]<o.open[1]?h>=o.open[0]&&h<o.open[1]:h>=o.open[0]||h<o.open[1]};
const openOf=(o,d)=>isOpen({open:d.open||o.open});
function begin(p,job){
  const o=job.obj; let spot=o.spot;
  if(o.key){const [i,j]=tileOf(o);spot=null;let best=1e9;for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=i+di,y=j+dj;if(Z.walk[y*W+x]){const d=Math.hypot(x+.5-p.x,y+.5-p.y);if(d<best){best=d;spot=[x,y]}}}
    if(!spot)return false; if(!o.act||o.act.phase==='go'){o.path=[];o.hold=14;o.act=null}}
  const path=findPath(tileOf(p),spot); if(!path){if(p.me)toast('거기까지 갈 길이 없어요');return false}
  p.act={...job,phase:'go',left:job.def.min,spot}; p.path=path; p.hold=0; return true;
}
function arrive(p){
  const c=p.act,o=c.obj,d=c.def;
  if(o.key){ if((o.act&&o.act.phase==='do')||Math.hypot(o.x-p.x,o.y-p.y)>2.2)return finish(p,true);
    o.path=[];o.hold=0;o.act={obj:p,def:TALK,phase:'do',left:d.min,guest:1};o.pose='talk';o.face='happy';o.dir=Math.atan2(p.x-o.x,-(p.y-o.y));o.say=rnd(LINES);
    if(p.me){rel[o.name]=(rel[o.name]||0)+1} }
  else if(!openOf(o,d)){if(p.me)toast(`${o.name}: 지금은 문을 닫았어요`);return finish(p,true)}
  if(p.me&&d.cost){if(money<d.cost){toast('돈이 모자라요');return finish(p,true)}money-=d.cost}
  if(d.go)return travel(d.go);
  if(d.fn==='wardrobe'){keep();location.href='../'+{a:'glasses',b:'puffer',c:'bob'}[who]+'/';return}
  if(d.fn==='change'){const L=closetLooks(p.w);p.look=((p.look??0)+1)%L.length;p.s=dressed(p.w,L[p.look][1]);p.fit=null;if(p.me)toast(`${L[p.look][0]} 코디로 갈아입었어요`)}
  c.phase='do';c.total=c.left;p.pose=d.pose||null;p.face=d.face||(d.pose==='sleep'?'happy':'');p.fit=null;p.hidden=!!(o.inside||d.hide);
  if(o.pos){p.x=o.pos.x;p.y=o.pos.y;p.dir=o.pos.dir;p.z=o.pos.z||0}else if(o.face!=null&&!o.key)p.dir=o.face;else p.dir=Math.atan2(o.x-p.x,-(o.y-p.y));
  if(d.route)c.route=o.route.map(r=>[...r]);
  p.say=d.say?rnd(d.say):o.key?rnd(LINES):'';p.sayT=5;
}
function finish(p,fail){
  const c=p.act;if(!c)return; const o=c.obj,d=c.def;
  if(c.phase==='do'){ if(o.pos&&c.spot){p.x=c.spot[0]+.5;p.y=c.spot[1]+.5} if(o.key&&o.act?.guest&&o.act.obj===p){o.act=null;o.pose=null;o.face='';o.fit=null;o.say=''}
    if(p.me&&d.pay&&!fail){const part=Math.round(d.pay*(1-Math.max(0,c.left)/c.total)/100)*100;money+=part;toast(`일하고 ${won(part)} 벌었어요`)} }
  p.act=null;p.pose=null;p.face='';p.fit=null;p.hidden=false;p.z=0;p.path=[];p.say='';p.idle=0;
  if(p.queue.length){const n=p.queue.shift();if(!begin(p,n))finish(p,true)}
}
function order(job){ if(me.act){ if(me.queue.length>=4){toast('할 일이 너무 많아요');return} me.queue.push(job)} else begin(me,job); me.idle=0; }
function cancelAll(){me.queue=[];if(me.act)finish(me,true)}

// the Sims' needs-based choice: score every advert by how much it would help, attenuated by distance
function choose(p){
  let best=null,bs=p.me?5:3.5; const want=k=>((100-p.n[k])/100)**2*1.3+.02;
  const score=(d,dist,cost)=>{let s=0;for(const k in d)s+=(d[k]>0?Math.min(d[k],100-p.n[k]):d[k]*.6)*want(k);return s-dist*.1-(p.me?(cost||0)/1200:0)};
  for(const o of Z.objs)for(const d of o.acts){ if(d.priv&&!p.me)continue; if(d.fn||!openOf(o,d))continue; if(p.me&&(d.cost||0)>money)continue; if(d.pay&&(money>60000||p.n.e<40))continue;
    const s=score(d,Math.hypot(o.x-p.x,o.y-p.y),d.cost)*(p.me?1:.7+.6*Math.random()); if(d.pay&&p.me&&money<8000) { if(40>bs){bs=40;best={obj:o,def:d}} continue }
    if(s>bs){bs=s;best={obj:o,def:d}}}
  if(p.n.s<70)for(const o of people){if(o===p||o.hidden||o.act||(o.me&&(o.path.length||o.queue.length||o.idle<4)))continue;const dist=Math.hypot(o.x-p.x,o.y-p.y);if(dist>22)continue;const s=score(TALK.d,dist,0)*(.7+.6*Math.random());if(s>bs){bs=s;best={obj:o,def:TALK}}}
  return best;
}
function think(p,dt){
  if(p.act||p.path.length||p.hold>0)return; p.idle+=dt;
  if(p.me){ if(auto&&p.idle>8){const j=choose(p);if(j){begin(p,j);toast(`${j.obj.name}: ${j.def.label}`)}p.idle=2} return }
  if(p.idle>1.5+p.ph%3){p.idle=0;const j=choose(p);if(j&&begin(p,j))return;
    for(let k=0;k<8;k++){const t=[Math.floor(p.x+(Math.random()-.5)*26),Math.floor(p.y+(Math.random()-.5)*26)];if(t[0]>0&&t[1]>0&&t[0]<W&&t[1]<H&&Z.walk[t[1]*W+t[0]]&&Z.g[t[1]*W+t[0]]!=='h'){const path=findPath(tileOf(p),t);if(path){p.path=path;break}}}}
}
function step(p,dt,gm){
  for(const k in NEED)p.n[k]=clamp(p.n[k]-NEED[k][1]*gm*(p.pose==='sleep'&&k!=='e'?.4:1),0,100);
  if(p.hold>0)p.hold-=dt; if(p.sayT>0){p.sayT-=dt;if(p.sayT<=0&&!(p.act&&p.act.phase==='do'&&p.hidden))p.say=''}
  const c=p.act;
  if(c&&c.phase==='do'){const d=c.def;for(const k in d.d)p.n[k]=clamp(p.n[k]+d.d[k]*gm/d.min,0,100);c.left-=gm;
    if(Math.random()<dt*.12&&d.say){p.say=rnd(d.say);p.sayT=4} if(c.obj.key&&Math.random()<dt*.3){p.say=rnd(LINES);p.sayT=3}
    if(c.route){if(!p.path.length){if(!c.route.length)return finish(p);p.path=findPath(tileOf(p),c.route.shift())||[]}}
    else if(!c.guest&&(c.left<=0||(d.until&&p.n[d.until]>=99.5)))return finish(p); else if(c.guest&&c.left<=-2)return finish(p); if(!c.route)return}
  if(p.path.length){const [ti,tj]=p.path[0],tt=Z.g[tj*W+ti],ct=Z.g[Math.floor(p.y)*W+Math.floor(p.x)];
    if((tt==='x'||tt==='y')&&ct!==tt&&!mayCross(tt)){p.moving=false;return}
    const dx=ti+.5-p.x,dy=tj+.5-p.y,d=Math.hypot(dx,dy),s=(p.n.h<8?1.5:2.5)*dt; let da=Math.atan2(dx,-dy)-p.dir;da=Math.atan2(sin(da),cos(da));p.dir+=da*Math.min(1,dt*12);
    if(d<=s){p.x=ti+.5;p.y=tj+.5;p.path.shift()}else{p.x+=dx/d*s;p.y+=dy/d*s} p.moving=true;
    if(!p.path.length&&c&&c.phase==='go')arrive(p)}
  else{p.moving=false; if(c&&c.phase==='go')arrive(p)}
}
function travel(to){
  const from=Z; $('ride').replaceChildren(el('b',{textContent:`${DEFS[to].name}으로 가는 중`}),el('div',{className:'line'},...from.ride.flatMap((s,i)=>[...(i?[el('span',{textContent:'→'})]:[]),el('span',{className:'st',textContent:s})])),el('div',{textContent:'덜컹덜컹…'}));
  $('ride').hidden=false; me.act=null; clock+=25; for(const k in NEED)me.n[k]=clamp(me.n[k]-NEED[k][1]*25,0,100);
  setTimeout(()=>{enter(to,DEFS[to].station||ZONES[to]?.station||[25,20]);const st=Z.station;[me.x,me.y]=[st[0]+.5,st[1]+.5];cam.x=me.x;cam.y=me.y;$('ride').hidden=true;toast(`${Z.name}에 도착했어요`);keep()},1700);
}

// ---------- camera ----------
const EL=33*PI/180; let VP=new Float32Array(16), R3=[1,0,0], U3=[0,0,1], F3=[0,1,0], camA=0, camB=0, hw=1, RW=320, RH=240;
function setCamera(rect){
  RH=clamp(Math.round(rect.height/(rect.height>720?2:1.6)),200,460); RW=Math.max(160,Math.round(RH*rect.width/rect.height)); hw=cam.hh*RW/RH;
  const y=cam.yaw,c=cos(y),s=sin(y),ce=cos(EL),se=sin(EL); R3=[c,s,0]; F3=[-s*ce,c*ce,-se]; U3=[-s*se,c*se,ce];
  const Tg=[cam.x+cam.px,cam.y+cam.py,.9],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],px=2*hw/RW;
  camA=Math.round(dot(Tg,R3)/px)*px; camB=Math.round(dot(Tg,U3)/px)*px; const cz=dot(Tg,F3), zr=90;
  VP.set([R3[0]/hw,U3[0]/cam.hh,F3[0]/zr,0, R3[1]/hw,U3[1]/cam.hh,F3[1]/zr,0, R3[2]/hw,U3[2]/cam.hh,F3[2]/zr,0, -camA/hw,-camB/cam.hh,-cz/zr,1]);
}
const project=(x,y,z)=>[VP[0]*x+VP[4]*y+VP[8]*z+VP[12],VP[1]*x+VP[5]*y+VP[9]*z+VP[13],VP[2]*x+VP[6]*y+VP[10]*z+VP[14]];
function ground(nx,ny){const a=nx*hw+camA,b=ny*cam.hh+camB,t=U3[2]*b/sin(EL);return [R3[0]*a+U3[0]*b+F3[0]*t,R3[1]*a+U3[1]*b+F3[1]*t]}

// ---------- drawing ----------
const dyn=Batch(), dynS=Batch();
function carMesh(B,c){
  const L=c.L,hl=c.len/2,hwd=c.wid/2,f=L.dir,body=sol(c.col),gl_=T('glassD');
  const R_=(a0,a1,b0,b1,z0,z1,t,o)=>{const p0=c.p+Math.min(a0*f,a1*f),p1=c.p+Math.max(a0*f,a1*f);if(L.ax)B.box(L.c+b0,p0,z0,L.c+b1,p1,z1,t,o);else B.box(p0,L.c+b0,z0,p1,L.c+b1,z1,t,o)};
  if(c.kind==='bike'){R_(-.6,.6,-.12,.12,.25,.6,body);R_(-.7,-.2,-.28,.28,.6,1.15,sol('#f1efe6'));R_(.3,.5,-.2,.2,.6,1.0,sol('#34343e'));R_(-.75,-.45,-.1,.1,0,.4,sol('#22242c'));R_(.45,.75,-.1,.1,0,.4,sol('#22242c'));R_(-.1,.25,-.18,.18,.6,1.45,sol('#3f6bb8'));R_(-.05,.2,-.15,.15,1.45,1.75,sol('#f4d35e'));return}
  for(const a of [-hl*.62,hl*.62])for(const b of [-hwd,hwd-.22])R_(a-.3,a+.3,b,b+.22,0,.5,sol('#22242c'));
  if(c.kind==='bus'){R_(-hl,hl,-hwd,hwd,.3,c.h,body,{top:sol('#e9eef2')});R_(-hl+.2,hl-.2,-hwd-.02,hwd+.02,1.15,1.9,gl_);R_(hl-.05,hl+.02,-hwd+.1,hwd-.1,1,1.95,gl_)}
  else{R_(-hl,hl,-hwd,hwd,.25,.25+c.h*.5,body);R_(-hl*.55,hl*.35,-hwd+.08,hwd-.08,.25+c.h*.5,.25+c.h,gl_,{top:body});if(c.kind==='taxi')R_(-.25,.15,-.2,.2,.25+c.h,.42+c.h,sol('#fff2c0',128))}
  for(const b of [-hwd+.12,hwd-.42]){R_(hl-.03,hl+.03,b,b+.3,.5,.7,sol('#fff6c8',128));R_(-hl-.03,-hl+.03,b,b+.3,.5,.7,sol('#e03a3a',128))}
}
function sky(h){ // tint, night amount, backdrop by the hour
  const K=[[0,[.40,.46,.74],1,[20,24,48]],[5,[.42,.48,.74],1,[24,30,58]],[6.5,[.86,.72,.78],.5,[226,170,150]],[8,[1,1,1],0,[143,199,232]],[16.5,[1,1,1],0,[143,199,232]],[18.2,[1.02,.80,.66],.25,[244,170,120]],[19.6,[.56,.52,.78],.9,[70,60,110]],[21,[.40,.46,.74],1,[20,24,48]],[24,[.40,.46,.74],1,[20,24,48]]];
  let i=0;while(K[i+1][0]<=h)i++;const a=K[i],b=K[i+1],t=(h-a[0])/(b[0]-a[0]),m=(p,q)=>p+(q-p)*t;return {tint:a[1].map((v,k)=>m(v,b[1][k])),night:m(a[2],b[2]),bg:a[3].map((v,k)=>m(v,b[3][k])/255)};
}
function frame(now){
  requestAnimationFrame(frame); const rect=view.getBoundingClientRect(); if(rect.width<2||document.hidden||!Z)return;
  const dt=Math.min(.1,(now-last)/1000)||0; last=now; simulate(dt);
  let da=cam.yawTo-cam.yaw;cam.yaw+=da*Math.min(1,dt*8); cam.x+=(me.x-cam.x)*Math.min(1,dt*5);cam.y+=(me.y-cam.y)*Math.min(1,dt*5); if(me.moving||me.act){cam.px*=1-Math.min(1,dt*2);cam.py*=1-Math.min(1,dt*2)}
  setCamera(rect); const S=sky(clock/60%24), t=now/1000;
  if(dirty)upload();
  gl.useProgram(CHAR); for(let i=0;i<4;i++)gl.enableVertexAttribArray(i);
  P.begin(RW,RH,VP,REST,[...S.bg,1]);
  gl.useProgram(WP.pr); gl.disableVertexAttribArray(3); gl.bindTexture(gl.TEXTURE_2D,atlas);
  gl.uniformMatrix4fv(WP.U.V,false,VP); gl.uniform2f(WP.U.R,RW,RH); gl.uniform1i(WP.U.T,0); gl.uniform3fv(WP.U.D,S.tint); gl.uniform1f(WP.U.N,S.night);
  drawBatch(Z.G); drawBatch(Z.Pp);
  const hides=(b,z)=>{let t0=0,t1=1e9;const o=[me.x,me.y,z],lo=[b.x0,b.y0,0],hi=[b.x1,b.y1,b.h];for(let k=0;k<3;k++){const d=-F3[k];if(Math.abs(d)<1e-6){if(o[k]<lo[k]||o[k]>hi[k])return false}else{let p=(lo[k]-o[k])/d,q=(hi[k]-o[k])/d;if(p>q)[p,q]=[q,p];t0=Math.max(t0,p);t1=Math.min(t1,q);if(t0>t1)return false}}return true};
  for(const b of Z.blds){let x0=9,x1=-9,y0=9,y1=-9;for(const x of [b.x0,b.x1])for(const y of [b.y0,b.y1])for(const z of [0,b.h]){const q=project(x,y,z);x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);y0=Math.min(y0,q[1]);y1=Math.max(y1,q[1])}
    if(x1<-1.05||x0>1.05||y1<-1.05||y0>1.05)continue; drawBatch(b.b,!me.hidden&&(hides(b,.3)||hides(b,1.5)));}
  // moving things
  for(const c of Z.cars)if(c.p>.6&&c.p<(c.L.ax?H:W)-.6)carMesh(dyn,c);
  for(const [x,y] of Z.lights){const ew=carsGo(0),ns=carsGo(1),amber=!ew&&!ns;dyn.box(x-.17,y-.17,3.0,x+.17,y+.17,3.22,sol(amber?'#f0c850':ew?'#4fd27a':'#e03a3a',128));dyn.box(x-.17,y-.17,2.6,x+.17,y+.17,2.82,sol(amber?'#f0c850':ns?'#4fd27a':'#e03a3a',128))}
  for(const p of people)if(!p.hidden&&p.pose!=='sleep')dynS.quad([[p.x-.42,p.y-.42,.03],[p.x+.42,p.y-.42,.03],[p.x+.42,p.y+.42,.03],[p.x-.42,p.y+.42,.03]],T('shadow'),1);
  if(S.night>.4)for(const [x,y] of Z.lamps)dynS.quad([[x-2.2,y-2.2,.025],[x+2.2,y-2.2,.025],[x+2.2,y+2.2,.025],[x-2.2,y+2.2,.025]],T('pool'),1);
  if(me.path.length&&!me.act){const [i,j]=me.path[me.path.length-1],r=.32+sin(t*6)*.06;dyn.quad([[i+.5-r,j+.5-r,.04],[i+.5+r,j+.5-r,.04],[i+.5+r,j+.5+r,.04],[i+.5-r,j+.5+r,.04]],T('ring'),1)}
  if(!me.hidden&&me.pose!=='sleep'){const z=1.78*BUILD[me.w][2]+.42+sin(t*3)*.05+(me.pose==='sit'||me.pose==='type'?-.5:0),g_=sol('#58e06a',128);dyn.frust(me.x,me.y,z,z+.26,.02,.13,g_);dyn.frust(me.x,me.y,z+.26,z+.52,.13,.02,g_)}
  drawBatch(dyn.done(true)); drawBatch(dynS.done(true),true);
  // people
  gl.useProgram(CHAR); gl.enableVertexAttribArray(3); P.filter(S.night>.6?4:0); const lum=.78+.3*(1-S.night)*Math.min(1,S.tint[1]);
  for(const p of people){ if(p.hidden)continue; const q=project(p.x,p.y,1); if(q[0]<-1.2||q[0]>1.2||q[1]<-1.3||q[1]>1.2)continue;
    const pose=p.pose||(p.moving?'walk':'idle'), f=(TP[pose]||POSES[pose][1])(t*(pose==='walk'?1.75:1)+p.ph), sc=grow(BUILD[p.w]);
    const M=pose==='sleep'?mul(mv(p.x,p.y,p.z+.1),mul(rz(p.dir),mul(rx(-PI/2),sc))):mul(mv(p.x,p.y,(f.z||0)*BUILD[p.w][2]+p.z),mul(rz(p.dir),sc));
    P.pose(skeleton(f,.35,p.key,p.s)); p.fit??=wear(p.s,p.w,p.face||''); for(const [k,c,sq,v] of p.fit)P.draw(k,c,M,lum,sq,v); }
  drawTags(); if(now-hudT>250){hudT=now;drawHud()}
}
const REST=(()=>{const n=window.DRESS.bones.length,o=new Float32Array(n*16);for(let i=0;i<n;i++){o[i*16]=o[i*16+5]=o[i*16+10]=o[i*16+15]=1}return o})();
let last=0, hudT=0, saveT=0, nag=0;
function simulate(dt){
  const busy=me.act&&me.act.phase==='do'&&me.act.def.fast, sp=speed===0?0:busy?Math.max(speed,10):speed, d=dt*sp, gm=d*2;   // two game minutes a second
  if(!sp)return; clock+=gm; traffic(d);
  for(const p of people){step(p,d,gm);think(p,d)}
  if(me.n.e<=0&&me.pose!=='sleep'){cancelAll();me.act={obj:{name:'길바닥'},def:A('기절',120,{e:30},{pose:'sleep'}),phase:'do',left:120,total:120};me.pose='sleep';me.fit=null;me.face='happy';toast('너무 피곤해서 쓰러졌어요…')}
  nag-=d;if(nag<=0){nag=14;const low=Object.keys(NEED).filter(k=>me.n[k]<22);if(low.length&&!me.hidden&&me.pose!=='sleep'){me.say={h:'배고파…',e:'졸려…',f:'심심해',s:'누구랑 얘기하고 싶다',c:'찝찝해…'}[rnd(low)];me.sayT=4}}
  saveT+=dt;if(saveT>8){saveT=0;keep()}
}

// ---------- labels over the map ----------
const tagEls=new Map();
function drawTags(reset){
  const box=$('tags'); if(reset){box.replaceChildren();tagEls.clear()} if(!Z)return; const rect=view.getBoundingClientRect(), seen=new Set();
  const put=(id,cls,text,x,y,z,onclick)=>{const q=project(x,y,z);if(q[0]<-1.05||q[0]>1.05||q[1]<-1.05||q[1]>1.05)return;seen.add(id);let e=tagEls.get(id);
    if(!e){e=el(onclick?'button':'div',{className:'tag '+cls});if(onclick)e.onclick=onclick;box.append(e);tagEls.set(id,e)} if(e.textContent!==text)e.textContent=text; e.className='tag '+cls;
    e.style.transform=`translate(${Math.round((q[0]*.5+.5)*rect.width)}px,${Math.round((.5-q[1]*.5)*rect.height)}px) translate(-50%,-100%)`};
  Z.objs.forEach((o,i)=>{ if(o.home&&!o.acts.length)return put('o'+i,'name',o.name,o.x,o.y,o.z); put('o'+i,isOpen(o)?'':'shut',o.name,o.x,o.y,o.z,ev=>{ev.stopPropagation();menuFor(o,ev)}) });
  for(const p of people){ if(p.say&&!(p.hidden&&!p.act))put('s'+p.key,'say',p.say,p.act?.phase==='do'&&p.hidden?p.act.obj.x:p.x,p.act?.phase==='do'&&p.hidden?p.act.obj.y:p.y,p.hidden?p.act.obj.z+.9:p.pose==='sleep'?1.4:2.05*BUILD[p.w][2]+(p.me?.5:0));
    else if(p.friend&&!p.hidden)put('n'+p.key,'name',p.name+(rel[p.name]?` ♥${rel[p.name]}`:''),p.x,p.y,2.0*BUILD[p.w][2]) }
  for(const [id,e] of tagEls)if(!seen.has(id)){e.remove();tagEls.delete(id)}
}

// ---------- HUD ----------
const press=(b,on)=>{b.setAttribute('aria-pressed',on);return b};
function drawHud(){
  const h=clock/60%24, day=Math.floor(clock/1440)+1;
  $('clock').replaceChildren(el('b',{textContent:`${String(Math.floor(h)).padStart(2,'0')}:${String(Math.floor(clock%60/10)*10).padStart(2,'0')}`}),el('span',{textContent:`${day}일째 · ${won(money)}`}));
  const jobs=[me.act,...me.queue].filter(Boolean);
  $('queue').replaceChildren(...jobs.map((j,i)=>{const b=el('button',{className:'job',textContent:`${j.obj.name} · ${j.def.label}`,title:'누르면 취소',onclick(){if(i===0)finish(me,true);else me.queue.splice(i-1,1);drawHud()}});if(i===0&&j.phase==='do'&&j.total)b.append(el('i',{style:`width:${clamp(100-j.left/j.total*100,0,100)}%`}));return b}));
  for(const k in NEED){const e=$('bar-'+k),v=me.n[k];e.firstChild.style.width=v+'%';e.className='bar'+(v<25?' low':v<50?' mid':'')}
  const m=Object.keys(NEED).reduce((a,k)=>a+me.n[k],0)/5;$('mood').textContent=m>72?'기분 최고 ^^':m>48?'기분 보통':m>30?'기분 별로…':'기분 바닥';
}
function buildHud(){
  $('needs').replaceChildren(el('div',{className:'card'},...Object.keys(NEED).map(k=>el('div',{className:'need'},el('span',{textContent:NEED[k][0]}),el('div',{className:'bar',id:'bar-'+k},el('i')))),el('div',{id:'mood'})));
  const sp=[[0,'멈춤'],[1,'보통'],[4,'빠르게']].map(([v,n])=>press(el('button',{className:'b',textContent:n,onclick(){speed=v;buildHud()}}),speed===v));
  $('top').replaceChildren(el('div',{className:'card',id:'clock'}),...sp);
  $('tools').replaceChildren(
    el('button',{className:'b',textContent:'↺ 돌리기',onclick(){cam.yawTo+=PI/2}}),el('button',{className:'b',textContent:'＋',ariaLabel:'확대',onclick(){zoom(-1.5)}}),el('button',{className:'b',textContent:'－',ariaLabel:'축소',onclick(){zoom(1.5)}}),
    press(el('button',{className:'b',textContent:'자유의지',onclick(){auto=!auto;toast(auto?'가만히 두면 알아서 움직여요':'시키는 일만 해요');buildHud();keep()}}),auto),
    el('button',{className:'b',textContent:`${WHO[who]} 바꾸기`,onclick(){const k=Object.keys(WHO);who=k[(k.indexOf(who)+1)%k.length];const at=tileOf(me),n=me.n;me=null;save.n=n;enter(Z.id,at);buildHud();toast(`${WHO[who]}(으)로 바꿨어요`);keep()}}));
  drawHud();
}
const zoom=d=>{cam.hh=clamp(cam.hh+d,4.5,20)};
function menuFor(o,ev){
  const m=$('menu'), rect=view.getBoundingClientRect(), items=[];
  if(o.station)for(const id in DEFS)if(id!==Z.id)items.push({label:`${DEFS[id].name}으로 지하철 타기`,cost:1500,min:25,d:{},go:id});
  for(const d of o.acts)items.push(d);
  if(o.key)items.push(TALK);
  m.replaceChildren(el('h2',{textContent:o.name}),...(o.open?[el('p',{textContent:`영업 ${o.open[0]}시 ~ ${o.open[1]}시${isOpen(o)?'':' · 지금은 닫았어요'}`})]:[]),
    ...items.map(d=>{const shut=!openOf(o,d),poor=(d.cost||0)>money,b=el('button',{className:'b',disabled:shut||poor,onclick(){m.hidden=true;order({obj:o,def:d})}},d.label,el('small',{textContent:[d.cost?won(d.cost):d.pay?`+${won(d.pay)}`:'무료',d.min?(d.min>=60?`${d.min/60}시간`:`${d.min}분`):'',shut?'닫음':poor?'돈 부족':''].filter(Boolean).join(' · ')}));return b}),
    ...(items.length?[]:[el('p',{textContent:o.home?'집이에요. 침대, 옷장, 컴퓨터를 눌러 보세요.':'지금은 할 수 있는 일이 없어요'})]),el('button',{className:'b',textContent:'닫기',onclick(){m.hidden=true}}));
  m.hidden=false; const w=m.offsetWidth,h=m.offsetHeight; m.style.left=clamp(ev.clientX-rect.left+8,6,rect.width-w-6)+'px'; m.style.top=clamp(ev.clientY-rect.top-h/2,6,rect.height-h-6)+'px';
  m.querySelector('button:not([disabled])')?.focus();
}

// ---------- input ----------
let drag=null, pinch=0; const touches=new Map();
view.onpointerdown=e=>{view.setPointerCapture(e.pointerId);touches.set(e.pointerId,[e.clientX,e.clientY]);drag={x:e.clientX,y:e.clientY,moved:false};$('menu').hidden=true;if(touches.size===2){const [a,b]=[...touches.values()];pinch=Math.hypot(a[0]-b[0],a[1]-b[1])}};
view.onpointermove=e=>{ if(!touches.has(e.pointerId))return; touches.set(e.pointerId,[e.clientX,e.clientY]);
  if(touches.size===2){const [a,b]=[...touches.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)zoom((pinch-d)*.03);pinch=d;drag.moved=true;return}
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y; if(!drag.moved&&Math.hypot(dx,dy)<8)return; drag.moved=true; drag.x=e.clientX; drag.y=e.clientY;
  const rect=view.getBoundingClientRect(),kx=-dx/rect.width*2*hw,ky=dy/rect.height*2*cam.hh/sin(EL); cam.px+=R3[0]*kx+(-sin(cam.yaw))*ky; cam.py+=R3[1]*kx+cos(cam.yaw)*ky; };
view.onpointerup=e=>{ touches.delete(e.pointerId); pinch=0; if(!drag||drag.moved||touches.size){if(!touches.size)drag=null;return} drag=null;
  const rect=view.getBoundingClientRect(),nx=(e.clientX-rect.left)/rect.width*2-1,ny=1-(e.clientY-rect.top)/rect.height*2;
  for(const p of people){ if(p===me||p.hidden)continue; const q=project(p.x,p.y,.9*BUILD[p.w][2]); if(Math.abs(q[0]-nx)*rect.width/2<22&&Math.abs(q[1]-ny)*rect.height/2<34)return menuFor(p,e) }
  const [gx,gy]=ground(nx,ny),t=nearWalk(clamp(Math.floor(gx),0,W-1),clamp(Math.floor(gy),0,H-1)); if(!t)return;
  cancelAll(); const path=findPath(tileOf(me),t); if(path){me.path=path;me.idle=0}else toast('거기는 갈 수 없어요'); };
view.onpointercancel=e=>{touches.delete(e.pointerId);drag=null};
view.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.sign(e.deltaY)*1.2)},{passive:false});
addEventListener('keydown',e=>{ if(e.target.closest('#menu'))return void(e.key==='Escape'&&($('menu').hidden=true)); const k=e.key.toLowerCase();
  if(k==='q')cam.yawTo-=PI/2;else if(k==='e')cam.yawTo+=PI/2;else if(k==='+'||k==='=')zoom(-1.5);else if(k==='-')zoom(1.5);else if(k===' '){speed=speed?0:1;buildHud();e.preventDefault()}else if(k==='escape')$('menu').hidden=true;
  else if(['arrowup','arrowdown','arrowleft','arrowright'].includes(k)){const d={arrowup:[0,1],arrowdown:[0,-1],arrowleft:[-1,0],arrowright:[1,0]}[k],fx=-sin(cam.yawTo),fy=cos(cam.yawTo),rx_=cos(cam.yawTo),ry_=sin(cam.yawTo);
    const t=nearWalk(clamp(Math.round(me.x-.5+(rx_*d[0]+fx*d[1])*3),0,W-1),clamp(Math.round(me.y-.5+(ry_*d[0]+fy*d[1])*3),0,H-1));if(t){cancelAll();me.path=findPath(tileOf(me),t)||[]}e.preventDefault()} });
view.addEventListener('webglcontextlost',e=>e.preventDefault()); view.addEventListener('webglcontextrestored',()=>location.reload());
addEventListener('pagehide',()=>{if(me)keep()});

// ---------- go ----------
const fonts=document.fonts?.load?Promise.race([document.fonts.load('12px Galmuri11','가나다'),new Promise(r=>setTimeout(r,2500))]).catch(()=>{}):Promise.resolve();
fonts.then(()=>{
  const id=DEFS[save.zone]?save.zone:'naebang'; Z=null;
  ZONES[id]=Object.assign(district(DEFS[id]),{id});
  const at=save.x!=null&&ZONES[id].walk[Math.floor(save.y)*W+Math.floor(save.x)]?[Math.floor(save.x),Math.floor(save.y)]:ZONES[id].spawn;
  enter(id,at); buildHud(); window.__town={get Z(){return Z},get me(){return me},cam,order,set clock(v){clock=v},get clock(){return clock},enter,get people(){return people},ACT};
  if(!save.clock)toast('땅을 누르면 걸어가고, 이름표를 누르면 할 일이 떠요');
  requestAnimationFrame(frame);
});
};
