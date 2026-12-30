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

const OW=144, OH=112, MPT=2.5;   // a real-map neighbourhood: 144 x 112 tiles of 2.5 m
const pnpoly=(r,x,y)=>{let c=false;for(let k=0,n=r.length;k<n;k+=2){const xa=r[k],ya=r[k+1],xb=r[(k+2)%n],yb=r[(k+3)%n];if((ya>y)!==(yb>y)&&x<xa+(y-ya)/(yb-ya)*(xb-xa))c=!c}return c};
{const q=new URLSearchParams(location.search).get('probe');if(q){probe(q);return}}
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
const AW=512, AH=2048, PX=new Uint8Array(AW*AH*4), TILE={};
const hex = h => [1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const sh = (c,k) => c.map(v=>clamp(Math.round(v*k),0,255));
const mixc = (a,b,t) => a.map((v,i)=>Math.round(v+(b[i]-v)*t));
let ax=0, ay=0, rowH=0, dirty=true, osmSign=false, ox=0, oy=AH/2, orow=0;
function paint(name,w,h,fn){
  let r;
  if(name[0]==='O'){if(ox+w>AW){ox=0;oy+=orow;orow=0}r=[ox,oy,ox+w,oy+h];ox+=w;orow=Math.max(orow,h)}
  else{if(ax+w>AW){ax=0;ay+=rowH;rowH=0}r=[ax,ay,ax+w,ay+h];ax+=w;rowH=Math.max(rowH,h)}
  TILE[name]=r; dirty=true;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const c=fn(x,y),q=((r[1]+y)*AW+r[0]+x)*4;PX[q]=c[0];PX[q+1]=c[1];PX[q+2]=c[2];PX[q+3]=c[3]??255}
  if(ay+rowH>AH/2||oy+orow>AH)console.warn('atlas full');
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
  const id=(osmSign?'O':'S')+text+bg+fg+vert; if(TILE[id])return TILE[id];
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
let W=60, H=48;
function district(def){
  W=def.W||60; H=def.H||48;
  const g=new Array(W*H).fill('p'), blk=new Uint8Array(W*H), G=Batch(), Pp=Batch(), blds=[], objs=[], lamps=[], lights=[], lanes=[], zone=[];
  const fill=(x0,y0,x1,y1,c)=>{for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++)if(i>=0&&j>=0&&i<W&&j<H)g[j*W+i]=c};
  const block=(x0,y0,x1=x0,y1=y0)=>{for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++)if(i>=0&&j>=0&&i<W&&j<H)blk[j*W+i]=1};
  const [ej,en]=def.ew||[0,0], [ni,nn]=def.ns||[0,0];
  const lane=(pts,o={})=>{const len=[0];for(let i=1;i<pts.length;i++)len.push(len[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));if(len[len.length-1]>8)lanes.push({pts,len,total:len[len.length-1],...o})};
  if(def.ew){
    fill(0,ej,W-1,ej+en-1,'r'); fill(ni,0,ni+nn-1,H-1,'r');
    fill(ni-4,ej,ni-2,ej+en-1,'x'); fill(ni+nn+1,ej,ni+nn+3,ej+en-1,'x'); fill(ni,ej-4,ni+nn-1,ej-2,'y'); fill(ni,ej+en+1,ni+nn-1,ej+en+3,'y');
    for(let k=0;k<en/2;k++){const c=ej+1+2*k;if(k<en/4)lane([[-6,c],[W+6,c]],{ax:0,stop:ni-5.3+6});else lane([[W+6,c],[-6,c]],{ax:0,stop:W+6-(ni+nn+5.3)})}
    for(let k=0;k<nn/2;k++){const c=ni+1+2*k;if(k<nn/4)lane([[c,H+6],[c,-6]],{ax:1,stop:H+6-(ej+en+5.3)});else lane([[c,-6],[c,H+6]],{ax:1,stop:ej-5.3+6})}
  }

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
  // a building with any footprint, used for real map data: walls only where a tile meets the outside
  function mass(tiles,o){
    const B=Batch(),S=new Set(tiles.map(([i,j])=>j*W+i)),HH=o.fl*FH,st=o.st||'beige';let x0=1e9,y0=1e9,x1=-1,y1=-1;
    const ED=[['s',0,-1,(i,j)=>[[i,j],[i+1,j]]],['e',1,0,(i,j)=>[[i+1,j],[i+1,j+1]]],['n',0,1,(i,j)=>[[i+1,j+1],[i,j+1]]],['w',-1,0,(i,j)=>[[i,j+1],[i,j]]]];
    const has=(i,j)=>i>=0&&i<W&&S.has(j*W+i);
    for(const [i,j] of tiles){blk[j*W+i]=1;x0=Math.min(x0,i);y0=Math.min(y0,j);x1=Math.max(x1,i+1);y1=Math.max(y1,j+1);
      for(const [sd,di,dj,pq] of ED){if(has(i+di,j+dj))continue;const [p,q]=pq(i,j),door=o.door&&o.door[0]===i&&o.door[1]===j&&o.door[2]===sd;
        for(let f=0;f<o.fl;f++){const r=hash(i*3+f,j*5+f,sd.charCodeAt(0)+o.seed);let t;
          if(f===0&&o.shop)t=T('shop_'+o.shop+(door?'_d':'_w'));else if(f===0&&door)t=T('shop_brown_d');else if(st==='glass')t=T(r<.45?'w_glass_l':'w_glass_w');else t=T('w_'+st+((i+j)%2?'_p':r<.5?'_l':'_w'));
          B.quad([[p[0],p[1],f*FH],[q[0],q[1],f*FH],[q[0],q[1],f*FH+FH],[p[0],p[1],f*FH+FH]],t,LUM[sd])}}}
    const rt=T(o.roof==='G'?'roofG':o.roof==='D'?'roofD':'roofC'),rows={};for(const [i,j] of tiles)(rows[j]??=[]).push(i);
    for(const j in rows){const r=rows[j].sort((a,b)=>a-b);let a=r[0],p=a;for(let k=1;k<=r.length;k++){if(r[k]!==p+1){B.quad([[a,+j,HH],[p+1,+j,HH],[p+1,+j+1,HH],[a,+j+1,HH]],rt,1);a=r[k]}p=r[k]}}
    if(o.sign&&o.door){const [i,j,sd]=o.door,V={s:[[1,0],[0,-1],[i+.5,j]],e:[[0,1],[1,0],[i+1,j+.5]],n:[[-1,0],[0,1],[i+.5,j+1]],w:[[0,-1],[-1,0],[i,j+.5]]}[sd],[rtv,nv,c0]=V;
      let run=0;const edge=k=>has(i+rtv[0]*k,j+rtv[1]*k)&&!has(i+rtv[0]*k+nv[0],j+rtv[1]*k+nv[1]);while(run<4&&edge(run+1)&&edge(-run-1))run++;
      const t=sign(...o.sign),sw=Math.min(run*2+.8,(t[2]-t[0])/16*.8),z0=o.fl>1?1.52:1.5,c=[c0[0]+nv[0]*.1,c0[1]+nv[1]*.1];
      if(sw>1.5)B.quad([[c[0]-rtv[0]*sw/2,c[1]-rtv[1]*sw/2,z0],[c[0]+rtv[0]*sw/2,c[1]+rtv[1]*sw/2,z0],[c[0]+rtv[0]*sw/2,c[1]+rtv[1]*sw/2,z0+.8],[c[0]-rtv[0]*sw/2,c[1]-rtv[1]*sw/2,z0+.8]],t,1)}
    blds.push({b:B.done(),x0,y0,x1,y1,h:HH});
  }
  const C={g,blk,fill,block,bld,mass,lane,tree,lamp,bench,cart,subway,signal,pole,wire,obj,Pp,bed_,ej,en,ni,nn,zone};
  const info=def.make(C)||{};

  // corners of the crossing: signals and lamps
  if(def.ew){for(const [x,y] of [[ni-1,ej-1],[ni+nn,ej-1],[ni-1,ej+en],[ni+nn,ej+en]])signal(x,y);
  for(let i=3;i<W;i+=9){if(Math.abs(i-ni-nn/2)>7){if(g[(ej-1)*W+i]==='p'&&!blk[(ej-1)*W+i])lamp(i,ej-1,0,1);if(g[(ej+en)*W+i]==='p'&&!blk[(ej+en)*W+i])lamp(i,ej+en,0,-1)}}
  for(let j=4;j<H;j+=9){if(Math.abs(j-ej-en/2)>7){if(g[j*W+ni-1]==='p'&&!blk[j*W+ni-1])lamp(ni-1,j,1,0);if(g[j*W+ni+nn]==='p'&&!blk[j*W+ni+nn])lamp(ni+nn,j,-1,0)}}}

  // ground
  const GT={p:'pave',z:'plaza',r:'asph',x:'cross',y:'cross',w:'water',d:'dirt',k:'deck',a:'alley',h:'floor',b:'track',t:'tile'};
  const zt={};for(const [i,j,t] of zone)zt[j*W+i]=t;
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){const c=g[j*W+i],z=c==='w'?-.3:0,t=T(zt[j*W+i]||(c==='g'?(hash(i,j,1)>.5?'grassA':'grassB'):GT[c]));
    G.quad([[i,j,z],[i+1,j,z],[i+1,j+1,z],[i,j+1,z]],t,c==='r'||c==='x'||c==='y'?.96:1,c==='y'?1:0);
    if(c==='w')for(const [di,dj,p] of [[0,-1,[[i,j],[i+1,j]]],[1,0,[[i+1,j],[i+1,j+1]]],[0,1,[[i+1,j+1],[i,j+1]]],[-1,0,[[i,j+1],[i,j]]]]){const q=i+di<0||i+di>=W?null:g[(j+dj)*W+i+di];if(q&&q!=='w')G.quad([[...p[0],-.3],[...p[1],-.3],[...p[1],0],[...p[0],0]],T('cliff'),.8)}}
  // lane paint
  if(def.ew){const yl=sol('#f0c850'), wl=sol('#f1efe6'), seg=(x0,y0,x1,y1,t)=>G.quad([[x0,y0,.012],[x1,y0,.012],[x1,y1,.012],[x0,y1,.012]],t,1);
  const gapx=[ni-5.5,ni+nn+5.5], gapy=[ej-5.5,ej+en+5.5];
  for(const [a,b] of [[0,gapx[0]],[gapx[1],W]]){seg(a,ej+en/2-.12,b,ej+en/2+.12,yl);for(let k=2;k<en;k+=2)if(k!==en/2)for(let x=a+.5;x<b-1;x+=3)seg(x,ej+k-.06,x+1.5,ej+k+.06,wl)}
  for(const [a,b] of [[0,gapy[0]],[gapy[1],H]]){seg(ni+nn/2-.12,a,ni+nn/2+.12,b,yl);for(let k=2;k<nn;k+=2)if(k!==nn/2)for(let y=a+.5;y<b-1;y+=3)seg(ni+k-.06,y,ni+k+.06,y+1.5,wl)}
  seg(ni-5.4,ej,ni-5.1,ej+en/2,wl);seg(ni+nn+5.1,ej+en/2,ni+nn+5.4,ej+en,wl);seg(ni,ej+en+5.1,ni+nn/2,ej+en+5.4,wl);seg(ni+nn/2,ej-5.4,ni+nn,ej-5.1,wl);}
  // the slab the diorama sits on
  for(const [p,q,l] of [[[0,0],[W,0],.8],[[W,0],[W,H],.66],[[W,H],[0,H],.5],[[0,H],[0,0],.6]])G.quad([[...p,-2.2],[...q,-2.2],[...q,0],[...p,0]],sol('#8d7a5f'),l);

  const walk=new Uint8Array(W*H), cost=new Float32Array(W*H);
  for(let n=0;n<W*H;n++){const c=g[n];walk[n]=!blk[n]&&c!=='r'&&c!=='w'?1:0;cost[n]=c==='g'?1.5:c==='x'||c==='y'?1.15:1}
  return {...def,...info,g,walk,cost,G:G.done(),Pp:Pp.done(),blds,objs,lamps,lights,lanes,ej,en,ni,nn,npcs:[],cars:[],W,H,free:!def.ew};
}

// ---------- real neighbourhoods: OpenStreetMap around any point in Seoul, fetched when you go there ----------
// one tile is 2.5 m. Everything is first boiled down to a small plain form (tile coordinates), then rastered.
const CAT_NAME={cafe:'카페',meal:'식당',fast:'분식',conv:'편의점',bakery:'빵집',bar:'술집',karaoke:'노래방',flower:'꽃집',ice:'아이스크림',arcade:'오락실',gym:'헬스장',shop:'가게',book:'서점',cinema:'영화관'};
function poiCat(t){
  const a=t.amenity,s=t.shop,l=t.leisure;
  if(a==='bench')return 'bench'; if(a==='cafe')return 'cafe'; if(a==='restaurant'||a==='food_court')return 'meal'; if(a==='fast_food')return 'fast'; if(a==='bar'||a==='pub')return 'bar';
  if(a==='karaoke_box')return 'karaoke'; if(a==='ice_cream')return 'ice'; if(a==='cinema')return 'cinema'; if(a==='library')return 'book';
  if(s==='convenience'||s==='supermarket')return 'conv'; if(s==='bakery')return 'bakery'; if(s==='florist')return 'flower'; if(s==='books')return 'book';
  if(['clothes','shoes','cosmetics','gift','stationery','department_store','mall','variety_store','toys','jewelry'].includes(s))return 'shop';
  if(l==='amusement_arcade')return 'arcade'; if(l==='fitness_centre')return 'gym'; return null;
}
function compact(js,bb){
  const X=lon=>+((lon-bb.w)/(bb.e-bb.w)*OW).toFixed(1),Y=lat=>+((lat-bb.s)/(bb.n-bb.s)*OH).toFixed(1),c={b:[],r:[],a:[],l:[],p:[],c:[],t:[],e:[]};
  const flat=geo=>{const o=[];for(const q of geo)o.push(X(q.lon),Y(q.lat));return o};
  const RW={motorway:22,trunk:22,primary:20,secondary:15,tertiary:11,motorway_link:8,trunk_link:8,primary_link:8,secondary_link:7,tertiary_link:7,residential:6,unclassified:6,living_street:5,service:4,pedestrian:5,footway:2.5,path:2.5,steps:2.5,cycleway:2.5};
  const kind=t=>{const b=t.building;return b==='apartments'||b==='dormitory'?'apt':b==='office'||b==='commercial'?'office':b==='house'||b==='detached'||b==='terrace'?'house':''};
  const centre=f=>{let x=0,y=0;for(let k=0;k<f.length;k+=2){x+=f[k];y+=f[k+1]}return [+(x/(f.length/2)).toFixed(1),+(y/(f.length/2)).toFixed(1)]};
  for(const e of js.elements){const t=e.tags||{},nm=(t['name:ko']||t.name||'').slice(0,24);
    if(e.type==='node'){const x=X(e.lon),y=Y(e.lat);if(t.highway==='crossing')c.c.push([x,y]);else if(t.natural==='tree')c.t.push([x,y]);else if(t.railway==='subway_entrance')c.e.push([x,y,t.ref||'']);else{const k=poiCat(t);if(k)c.p.push([x,y,k,nm])}continue}
    if(e.type==='relation'){for(const m of e.members||[])if(m.role!=='inner'&&m.geometry&&m.geometry.length>3){const g=m.geometry,a=g[0],z=g[g.length-1];if(t.building&&a.lat===z.lat&&a.lon===z.lon)c.b.push([+t['building:levels']||0,kind(t),flat(g)])}continue}
    if(!e.geometry||e.geometry.length<2)continue; const f=flat(e.geometry);
    if(t.building){c.b.push([+t['building:levels']||0,kind(t),f]);const k=poiCat(t);if(k)c.p.push([...centre(f),k,nm])}
    else if(t.highway){let m=RW[t.highway];if(!m)continue;if(+t.lanes>0&&m>=10)m=Math.max(m,+t.lanes*3.3);c.r.push([t.highway,+(m/MPT).toFixed(1),t.oneway==='yes'?1:0,nm,f])}
    else if(t.waterway)c.l.push([t.waterway==='river'?16:t.waterway==='canal'?5:3,f]);
    else if(t.natural==='water')c.a.push(['w',f]); else if(t.leisure==='pitch')c.a.push(['b',f]); else if(t.leisure==='playground')c.a.push(['d',f]); else if(t.leisure||t.landuse||t.natural)c.a.push(['g',f]);
  }
  // the Han itself: its banks are huge relations, so take the centre line baked into seoul.js and give it its width
  for(const r of window.SEOUL.river){const f=[];let near=false;for(let k=0;k<r.length;k+=2){const x=X(r[k]),y=Y(r[k+1]);f.push(x,y);if(x>-260&&x<OW+260&&y>-260&&y<OH+260)near=true}if(near)c.l.unshift([360,f])}
  return c;
}
async function osmFetch(lat,lon){
  const dLat=OH*MPT/2/111000,dLon=OW*MPT/2/(111320*cos(lat*PI/180)),bb={s:lat-dLat,n:lat+dLat,w:lon-dLon,e:lon+dLon},b=`(${bb.s.toFixed(5)},${bb.w.toFixed(5)},${bb.n.toFixed(5)},${bb.e.toFixed(5)})`;
  const q=`[out:json][timeout:25];(way["building"]${b};relation["building"]${b};way["highway"]${b};way["leisure"~"^(park|garden|playground|pitch)$"]${b};way["landuse"~"^(grass|forest|recreation_ground|village_green)$"]${b};way["natural"~"^(water|wood|scrub)$"]${b};way["waterway"~"^(river|stream|canal)$"]${b};node["amenity"]${b};node["shop"]${b};node["leisure"~"^(amusement_arcade|fitness_centre)$"]${b};node["railway"="subway_entrance"]${b};node["highway"="crossing"]${b};node["natural"="tree"]${b};);out geom qt;`;
  for(const u of ['https://overpass-api.de/api/interpreter','https://overpass.private.coffee/api/interpreter','https://overpass.kumi.systems/api/interpreter']){
    try{const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),22000),r=await fetch(u,{method:'POST',body:'data='+encodeURIComponent(q),headers:{'Content-Type':'application/x-www-form-urlencoded'},signal:ac.signal});clearTimeout(tm);
      if(!r.ok)continue;const js=await r.json();if(js.elements)return compact(js,bb)}catch(e){}}
  return null;
}
function fakeOsm(seed){ // when the map cannot be fetched: a plausible block of avenues, alleys and lots
  let s=seed>>>0||7;const rs=()=>((s=Math.imul(s^s>>>15,2246822507)^Math.imul(s^s>>>13,3266489909),s^=s>>>16)>>>0)/4294967296,c={b:[],r:[],a:[],l:[],p:[],c:[],t:[],e:[],fake:1};
  const ay=OH*(.4+rs()*.2),axx=OW*(.35+rs()*.3);c.r.push(['primary',8,0,'큰길',[-10,ay,OW+10,ay]],['secondary',6,0,'가로수길',[axx,-10,axx,OH+10]]);
  for(let x=12;x<OW;x+=20)c.r.push(['residential',2.4,0,'',[x+rs()*5,0,x+rs()*5,OH]]);for(let y=10;y<OH;y+=18)c.r.push(['residential',2.4,0,'',[0,y+rs()*4,OW,y+rs()*4]]);
  for(let y=3;y<OH-7;y+=8)for(let x=3;x<OW-8;x+=9){if(rs()<.14)continue;const w=4+rs()*4,d=4+rs()*3;c.b.push([Math.floor(2+rs()*4),rs()<.15?'apt':'',[x,y,x+w,y,x+w,y+d,x,y+d,x,y]])}
  const px=OW*(.55+rs()*.2),py=OH*(.6+rs()*.1);c.a.push(['g',[px,py,px+26,py,px+26,py+20,px,py+20]]);return c;
}
function osmRaster(c){
  const g=new Array(OW*OH).fill('p'),bid=new Int32Array(OW*OH),B=[],set=(i,j,v)=>{g[j*OW+i]=v},inb=(i,j)=>i>=0&&j>=0&&i<OW&&j<OH;
  const poly=(pts,fn)=>{let y0=1e9,y1=-1e9;for(let k=1;k<pts.length;k+=2){y0=Math.min(y0,pts[k]);y1=Math.max(y1,pts[k])}
    for(let j=Math.max(0,Math.floor(y0));j<=Math.min(OH-1,Math.ceil(y1));j++){const y=j+.5,xs=[];for(let k=0,n=pts.length;k<n;k+=2){const xa=pts[k],ya=pts[k+1],xb=pts[(k+2)%n],yb=pts[(k+3)%n];if((ya>y)!==(yb>y))xs.push(xa+(y-ya)/(yb-ya)*(xb-xa))}
      xs.sort((a,b)=>a-b);for(let q=0;q+1<xs.length;q+=2)for(let i=Math.max(0,Math.ceil(xs[q]-.5));i<=Math.min(OW-1,Math.floor(xs[q+1]-.5));i++)fn(i,j)}};
  const stamp=(pts,w,fn)=>{const r=Math.max(w/2,.5);for(let k=0;k+3<pts.length;k+=2){const ax=pts[k],ay=pts[k+1],vx=pts[k+2]-ax,vy=pts[k+3]-ay,L=vx*vx+vy*vy||1;
    for(let j=Math.max(0,Math.floor(Math.min(ay,ay+vy)-r));j<=Math.min(OH-1,Math.floor(Math.max(ay,ay+vy)+r));j++)for(let i=Math.max(0,Math.floor(Math.min(ax,ax+vx)-r));i<=Math.min(OW-1,Math.floor(Math.max(ax,ax+vx)+r));i++){const px=i+.5-ax,py=j+.5-ay,t=clamp((px*vx+py*vy)/L,0,1);if(Math.hypot(px-vx*t,py-vy*t)<=r)fn(i,j)}}};
  for(const [t,f] of c.a)poly(f,(i,j)=>set(i,j,t));
  for(const [w,f] of c.l)stamp(f,w,(i,j)=>set(i,j,'w'));
  const cars=[];
  for(const r of c.r){const w=r[1];
    if(['footway','path','steps','cycleway','pedestrian'].includes(r[0])){stamp(r[4],w,(i,j)=>{const q=g[j*OW+i];if(q==='g')set(i,j,'d');else if(q==='w')set(i,j,'k')});continue}
    if(w*MPT<10)stamp(r[4],Math.max(1.3,w),(i,j)=>set(i,j,'a'));else cars.push(r)}
  for(const r of cars)stamp(r[4],r[1],(i,j)=>set(i,j,'r'));
  // join pieces of the same road end to end, then lay lanes and crossings along them
  const big=cars.map(r=>({name:r[3],w:r[1],one:r[2],p:r[4].slice()}));
  for(let again=true;again;){again=false;scan:for(let a=0;a<big.length;a++)for(let b=0;b<big.length;b++){if(a===b)continue;const A=big[a],Bq=big[b],n=A.p.length;
    if(A.name&&A.name===Bq.name&&A.one===Bq.one&&Math.abs(A.p[n-2]-Bq.p[0])<.25&&Math.abs(A.p[n-1]-Bq.p[1])<.25){A.p.push(...Bq.p.slice(2));big.splice(b,1);again=true;break scan}}}
  const lanes=[],lamps=[],marks=[],near=p=>p[0]>-10&&p[1]>-10&&p[0]<OW+10&&p[1]<OH+10;
  const crossAt=(x,y,dx,dy,w)=>{if(!inb(Math.floor(x),Math.floor(y))||marks.some(m=>Math.hypot(m[0]-x,m[1]-y)<10))return;marks.push([x,y]);const t=Math.abs(dx)>Math.abs(dy)?'x':'y';
    for(let a=-1.3;a<=1.3;a+=.45)for(let b=-(w/2+1.5);b<=w/2+1.5;b+=.45){const i=Math.floor(x+dx*a-dy*b),j=Math.floor(y+dy*a+dx*b);if(inb(i,j)&&g[j*OW+i]==='r')set(i,j,t)}
    lamps.push([Math.floor(x-dy*(w/2+1.2)),Math.floor(y+dx*(w/2+1.2))])};
  for(const [x,y] of c.c){let best=3,hit=null;for(const b of big)for(let k=0;k+3<b.p.length;k+=2){const ax=b.p[k],ay=b.p[k+1],vx=b.p[k+2]-ax,vy=b.p[k+3]-ay,L=vx*vx+vy*vy||1,t=clamp(((x-ax)*vx+(y-ay)*vy)/L,0,1),d=Math.hypot(x-ax-vx*t,y-ay-vy*t);if(d<best){best=d;const l=Math.sqrt(L);hit=[ax+vx*t,ay+vy*t,vx/l,vy/l,b.w]}}if(hit)crossAt(...hit)}
  for(const b of big){const Pn=[];for(let k=0;k<b.p.length;k+=2){if(k){const [qx,qy]=Pn[Pn.length-1],n=Math.ceil(Math.hypot(b.p[k]-qx,b.p[k+1]-qy)/10);for(let m=1;m<n;m++)Pn.push([qx+(b.p[k]-qx)*m/n,qy+(b.p[k+1]-qy)*m/n])}Pn.push([b.p[k],b.p[k+1]])}
    let s=0,next=14;for(let k=0;k+1<Pn.length;k++){const dx=Pn[k+1][0]-Pn[k][0],dy=Pn[k+1][1]-Pn[k][1],l=Math.hypot(dx,dy)||1;while(next<s+l){const t=(next-s)/l;crossAt(Pn[k][0]+dx*t,Pn[k][1]+dy*t,dx/l,dy/l,b.w);next+=26}s+=l}
    const a=Pn.findIndex(near);if(a<0)continue;let z=Pn.length-1;while(z>a&&!near(Pn[z]))z--;const Q=Pn.slice(Math.max(0,a-1),Math.min(Pn.length,z+2));if(Q.length<2)continue;
    const off=(pts,o)=>pts.map((p,i)=>{const q=pts[Math.max(0,i-1)],r=pts[Math.min(pts.length-1,i+1)],dx=r[0]-q[0],dy=r[1]-q[1],l=Math.hypot(dx,dy)||1;return [p[0]+dy/l*o,p[1]-dx/l*o]});
    if(b.one){if(b.w>=5){lanes.push(off(Q,b.w/4),off(Q,-b.w/4))}else lanes.push(Q)}else{lanes.push(off(Q,b.w/4),off(Q.slice().reverse(),b.w/4))}}
  // buildings
  for(const [lv,kind,f] of c.b){const tiles=[];poly(f,(i,j)=>{const q=g[j*OW+i];if(!bid[j*OW+i]&&q!=='r'&&q!=='a'&&q!=='w'&&q!=='x'&&q!=='y'){bid[j*OW+i]=B.length+1;tiles.push([i,j])}});
    let fl=lv||(kind==='apt'?12:kind==='office'?6:kind==='house'?2:tiles.length>160?6:tiles.length>40?4:tiles.length>10?3:2),sx=0,sy=0;for(const [i,j] of tiles){sx+=i+.5;sy+=j+.5}
    B.push({tiles,fl:clamp(Math.round(fl),1,7),kind,pois:[],cx:sx/(tiles.length||1),cy:sy/(tiles.length||1)})}
  // shops go to the building they sit in, or the nearest one
  const bench=[],count={};
  for(const p of c.p){if(p[2]==='bench'){bench.push([Math.floor(p[0]),Math.floor(p[1])]);continue}const i=Math.floor(p[0]),j=Math.floor(p[1]);let b=inb(i,j)?bid[j*OW+i]:0;
    for(let r=1;!b&&r<=3;r++)for(let dj=-r;dj<=r&&!b;dj++)for(let di=-r;di<=r&&!b;di++)if(inb(i+di,j+dj))b=bid[(j+dj)*OW+i+di];
    if(b&&(count[p[2]]=(count[p[2]]||0)+1)<=8)B[b-1].pois.push(p)}
  let shops=B.filter(b=>b.pois.length);shops.slice(42).forEach(b=>{b.pois=[]});
  const spare=B.filter(b=>!b.pois.length&&b.tiles.length>=6&&b.tiles.length<400);   // every neighbourhood needs somewhere to eat
  ['conv','cafe','meal','fast','karaoke'].forEach((k,n)=>{if(!count[k]&&spare.length){const b=spare[Math.floor(hash(n,spare.length,5)*spare.length)];if(!b.pois.length)b.pois.push([b.cx,b.cy,k,''])}});
  const trees=[];for(const [x,y] of c.t){const i=Math.floor(x),j=Math.floor(y);if(inb(i,j))trees.push([i,j])}
  for(let j=1;j<OH-1;j++)for(let i=1;i<OW-1;i++)if(g[j*OW+i]==='g'&&!bid[j*OW+i]&&hash(i,j,31)<.075)trees.push([i,j]);
  const ent=c.e.map(([x,y,ref])=>[Math.floor(x),Math.floor(y),ref]).filter(e=>inb(e[0],e[1]));
  return {g,bid,B,trees:trees.slice(0,220),ent,bench,lanes:lanes.slice(0,16),lamps:lamps.slice(0,16)};
}
const CAT_ACT={cafe:ACT.cafe,conv:ACT.conv,bakery:ACT.bakery,karaoke:ACT.karaoke,flower:ACT.flower,ice:ACT.gelato,arcade:ACT.arcade,
  meal:[A('한 끼 식사',30,{h:72,e:4},{cost:9000,say:['잘 먹겠습니다','여기 맛집이네']})],fast:[A('간단히 먹기',15,{h:42,f:4},{cost:6500,say:['냠냠','빨리 나온다']})],
  bar:[A('한잔하기',45,{f:38,s:10,e:-8},{cost:12000,open:[17,24],say:['짠!','캬']})],gym:[A('운동하기',40,{f:14,e:-14,c:-16},{cost:5000,say:['하나 둘, 하나 둘']})],
  shop:[A('구경하기',15,{f:14},{say:['이거 예쁘다','살까 말까']})],book:[A('책 구경하기',25,{f:22},{say:['이 책 재밌겠다']})],cinema:[A('영화 보기',120,{f:80,e:-4},{cost:14000,say:['팝콘 냠냠'],fast:1})]};
function osmZone(meta,c){
  const R=osmRaster(c),AWC=['red','blue','green','yellow','pink','orange','teal','purple','navy','brown'],STY=['brick','beige','white','grey','pink','mint','yellow','navy','brick','beige'],SGN=['#d8454a','#3f78c4','#3f9a62','#8a5a3c','#1f9294','#8562b5','#33416f','#ee8038'];
  const open_=(i,j)=>i>=0&&j>=0&&i<OW&&j<OH&&!R.bid[j*OW+i]&&'padgxybk'.includes(R.g[j*OW+i]);
  // signs of real-map zones live in their own part of the atlas, wiped each time
  for(const k in TILE)if(k[0]==='O')delete TILE[k]; osmSign=true; ox=0; oy=AH/2; orow=0;
  const z=district({name:meta.name,sub:meta.sub,W:OW,H:OH,lat:meta.lat,lon:meta.lon,make(k){
    for(let n=0;n<OW*OH;n++)k.g[n]=R.g[n];
    R.B.forEach((b,n)=>{ if(!b.tiles.length)return; const h=hash(n,b.tiles.length,3),st=b.kind==='apt'?(h<.5?'white':'beige'):b.kind==='office'||b.fl>7?(h<.6?'glass':'grey'):STY[Math.floor(h*STY.length)];
      let door=null,spot=null,face=0,best=1e9; const p0=b.pois[0];
      if(p0)for(const [i,j] of b.tiles)for(const [sd,di,dj] of [['s',0,-1],['e',1,0],['n',0,1],['w',-1,0]])if(open_(i+di,j+dj)){const d=Math.hypot(i+.5-p0[0],j+.5-p0[1])+(R.g[(j+dj)*OW+i+di]==='g'?3:0);if(d<best){best=d;door=[i,j,sd];spot=[i+di,j+dj];face=Math.atan2(-di,dj)}}
      k.mass(b.tiles,{fl:b.fl,st,roof:h<.4?'G':h<.75?'C':'D',shop:door?AWC[n%10]:null,door,sign:door&&p0[3]?[p0[3].slice(0,10),SGN[n%8]]:null,seed:n});
      if(door){const acts=[];for(const p of b.pois.slice(0,2))for(const a of CAT_ACT[p[2]]||[])if(acts.length<4&&!acts.includes(a))acts.push(a);
        const e={s:[.5,0],e:[1,.5],n:[.5,1],w:[0,.5]}[door[2]];k.obj(p0[3]||CAT_NAME[p0[2]],door[0]+e[0],door[1]+e[1],Math.min(b.fl*1.5,3)+.55,spot,acts,{inside:1,face})}});
    for(const [i,j] of R.trees)if(open_(i,j)&&!k.blk[j*OW+i]&&R.g[j*OW+i]!=='a')k.tree(i,j,['leaf','leafY','leafP','pine','leaf'][Math.floor(hash(i,j,9)*5)],1+hash(i,j,4)*.25);
    for(const [i,j] of R.bench)if(open_(i,j)&&open_(i+1,j)&&open_(i,j-1)&&!k.blk[j*OW+i]&&!k.blk[j*OW+i+1])k.bench(i,j,'x');
    for(const [i,j] of R.lamps)if(open_(i,j))k.lamp(i,j);
    for(const L of R.lanes)k.lane(L);
    const post=(i,j,label)=>{const t=sign(label,'#33416f'),sw=(t[2]-t[0])/16*.7;k.Pp.box(i+.44,j+.44,0,i+.56,j+.56,2.6,sol('#4a5266'));k.Pp.box(i+.5-sw/2,j+.46,2.6,i+.5+sw/2,j+.54,3.3,sol('#33416f'),{s:t,n:t});k.obj(label,i+.5,j+.5,3.5,[i,j],[],{station:1})};
    let spawn=null;for(let r=0;r<50&&!spawn;r++)for(let dj=-r;dj<=r&&!spawn;dj++)for(let di=-r;di<=r&&!spawn;di++){const i=(OW>>1)+di,j=(OH>>1)+dj;if(open_(i,j)&&!k.blk[j*OW+i]&&R.g[j*OW+i]!=='g')spawn=[i,j]}
    spawn=spawn||[OW>>1,OH>>1];
    const ents=R.ent.filter(e=>open_(e[0],e[1])&&!k.blk[e[1]*OW+e[0]]).slice(0,6);for(const [i,j,ref] of ents)post(i,j,`${meta.station||'지하철'}${ref?' '+ref+'번 출구':' 입구'}`);
    if(meta.station&&!ents.length){const [i,j]=spawn;post(open_(i+1,j)?i+1:i,j,meta.station+' 입구')}
    return {spawn,station:spawn,fake:!!c.fake};
  }});
  osmSign=false; z.id=meta.id; z.meta={name:meta.plain,lat:meta.lat,lon:meta.lon,station:!!meta.station}; return z;
}
const guAt=(lat,lon)=>{const q=window.SEOUL.gu.find(([,,rings])=>rings.some(r=>pnpoly(r,lon,lat)));return q?q[0]:''};
function freeZone(z){for(const b of [z.G,z.Pp,...z.blds.map(b=>b.b)])if(b.buf)gl.deleteBuffer(b.buf)}
async function osmLoad(id,d){
  let c=null;const key='town-osm:'+id;try{c=JSON.parse(localStorage.getItem(key))}catch(e){}
  if(!c){c=await osmFetch(d.lat,d.lon);if(c&&c.b.length+c.r.length>3)try{let ix=JSON.parse(localStorage.getItem('town-osm-ix')||'[]').filter(k=>k!==key);ix.push(key);while(ix.length>5)localStorage.removeItem(ix.shift());localStorage.setItem(key,JSON.stringify(c));localStorage.setItem('town-osm-ix',JSON.stringify(ix))}catch(e){}}
  if(!c||c.b.length+c.r.length<=3)c=fakeOsm(Math.round(d.lat*1e4)*31+Math.round(d.lon*1e4));
  for(const k in ZONES)if(k.startsWith('osm:')&&k!==Z?.id){freeZone(ZONES[k]);delete ZONES[k]}
  const wh=[W,H];ZONES[id]=osmZone({id,name:d.name+(d.station?'역':''),plain:d.name,sub:guAt(d.lat,d.lon)||'서울',lat:d.lat,lon:d.lon,station:d.station?d.name+'역':''},c);[W,H]=wh;
}
async function probe(arg){ // ?probe=lat,lon prints what the real map turns into, without any 3D
  const [lat,lon]=arg.split(',').map(Number),pre=el('pre',{style:'position:fixed;inset:0;overflow:auto;background:#fff;color:#000;font:9px/9px monospace;margin:0;z-index:99;white-space:pre;user-select:text'});document.body.append(pre);pre.textContent='loading';
  const c=await osmFetch(lat,lon);if(!c){pre.textContent='FETCH FAILED';return}const R=osmRaster(c);
  let s=`buildings=${c.b.length} roads=${c.r.length} areas=${c.a.length} pois=${c.p.length} crossings=${c.c.length} trees=${c.t.length} entrances=${c.e.length} lanes=${R.lanes.length} shops=${R.B.filter(b=>b.pois.length).length} bytes=${JSON.stringify(c).length}\npois: ${c.p.slice(0,30).map(p=>p[2]+':'+p[3]).join(', ')}\nroads: ${[...new Set(c.r.map(r=>r[0]+':'+r[3]))].slice(0,20).join(', ')}\n`;
  for(let j=OH-1;j>=0;j-=2){for(let i=0;i<OW;i+=2)s+=R.bid[j*OW+i]?(R.B[R.bid[j*OW+i]-1].pois.length?'@':'#'):({p:'.',r:'=',a:'-',g:',',w:'~',x:'+',y:'+',d:':',b:'b',k:'k'}[R.g[j*OW+i]]||'?');s+='\n'}
  pre.textContent=s;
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
function keep(){ try{localStorage.setItem(KEY,JSON.stringify({who,money,clock,auto,rel,hh:cam.hh,zone:Z.id,zmeta:Z.meta,x:me.x,y:me.y,n:me.n}))}catch(e){} }

function enter(id,at){
  Z=ZONES[id]||(ZONES[id]=Object.assign(district(DEFS[id]),{id})); W=Z.W; H=Z.H; at=at||Z.station||Z.spawn;
  if(!Z.npcs.length){const free=[];for(let n=0;n<W*H;n++)if(Z.walk[n]&&Z.g[n]==='p')free.push(n);
    const spawn=p=>{const n=rnd(free);p.x=n%W+.5;p.y=(n/W|0)+.5;Z.npcs.push(p)};
    for(let k=0;k<7;k++)spawn(stranger()); Z.friends={};for(const w in WHO){const p=person(w,lookOf(w),{name:WHO[w],friend:1});Z.friends[w]=p;spawn(p)}}
  if(!me)me=person(who,lookOf(who),{name:WHO[who],me:1,n:save.n||{h:72,e:86,f:64,s:58,c:80}});
  me.act=null;me.queue=[];me.path=[];me.hidden=false;me.pose=null;me.z=0;[me.x,me.y]=[at[0]+.5,at[1]+.5];
  people=[me,...Z.npcs.filter(p=>p.w!==who||!p.friend)];
  cam.x=me.x;cam.y=me.y;cam.px=cam.py=0;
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
const mayCross=t=>Z.free||(t==='x'?sig>=12.6&&sig<19:sig>=.6&&sig<7);   // x lies across the east-west road
const CARS=[['#f1efe6',3.4,1.5,1.25],['#c9ccd4',3.4,1.5,1.25],['#34343e',3.4,1.5,1.25],['#3f6bb8',3.2,1.5,1.3],['#e89a3c',3.4,1.5,1.25,'taxi'],['#e89a3c',3.4,1.5,1.25,'taxi'],['#3f6fc8',7.2,1.8,2.3,'bus'],['#4c9a55',6.2,1.8,2.2,'bus'],['#d8454a',1.5,.6,1.1,'bike']];
const laneAt=(L,s)=>{const n=L.pts.length;let i=1;while(i<n-1&&L.len[i]<s)i++;const a=L.pts[i-1],b=L.pts[i],d=L.len[i]-L.len[i-1]||1,t=(s-L.len[i-1])/d;return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,(b[0]-a[0])/d,(b[1]-a[1])/d]};
function traffic(dt){
  sig=(sig+dt)%24;
  for(const L of Z.lanes){L.t=(L.t??Math.random()*6)-dt;
    if(L.t<=0){L.t=3+Math.random()*8+(Z.free?5:0);const k=rnd(CARS);if(Z.cars.length<26&&!Z.cars.some(c=>c.L===L&&c.s<12))Z.cars.push({L,s:0,x:-99,y:-99,dx:1,dy:0,col:k[0],len:k[1],wid:k[2],h:k[3],kind:k[4],v:0})}}
  for(const c of Z.cars){const L=c.L,fs=c.s+c.len/2;let go=true;
    if(L.stop!=null&&!carsGo(L.ax)&&L.stop-fs>-.2&&L.stop-fs<1.2)go=false;
    for(const o of Z.cars)if(o!==c&&o.L===L){const gap=o.s-c.s-(o.len+c.len)/2;if(gap>-1&&gap<1.4)go=false}
    [c.x,c.y,c.dx,c.dy]=laneAt(L,c.s);const fx=c.x+c.dx*c.len/2,fy=c.y+c.dy*c.len/2;
    for(const p of people){if(p.hidden)continue;const ux=p.x-fx,uy=p.y-fy,al=ux*c.dx+uy*c.dy,la=Math.abs(ux*c.dy-uy*c.dx);if(la<1.3&&al>-.3&&al<2.6)go=false}
    c.v+=((go?(Z.free?5.5:7.5):0)-c.v)*Math.min(1,dt*4);c.s+=c.v*dt}
  Z.cars=Z.cars.filter(c=>c.s<c.L.total+4);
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
  if(d.fn==='map'){finish(p);if(p.me)openMap();return}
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
// ---------- the whole city: 25 districts, the Han, mountains, subway lines. One unit is 300 m ----------
const SE=window.SEOUL, LON0=126.76, LAT0=37.41, KX=88.3/.3, KY=111/.3;
const toMap=(lat,lon)=>[(lon-LON0)*KX,(lat-LAT0)*KY], fromMap=(x,y)=>({lat:LAT0+y/KY,lon:LON0+x/KX});
const MAPV={B:null,gu:null,cell:null,x:60,y:55,hh:50,yaw:PI/4,yawTo:PI/4,MW:0,MH:0};
const PEAKS=[['북한산',37.6587,126.9779,7,5],['도봉산',37.6989,127.0155,4,4],['수락산',37.699,127.0817,3.4,3.4],['불암산',37.6645,127.097,2.4,2.8],['관악산',37.4452,126.964,5.5,4.2],['남산',37.5512,126.9882,2.4,2.2],['인왕산',37.5846,126.9585,1.9,2.2],['북악산',37.593,126.9737,1.9,2.3],['아차산',37.572,127.1034,2.1,2],['우면산',37.469,127.008,2.3,1.8],['대모산',37.475,127.079,2.1,1.8],['안산',37.576,126.946,1.5,1.7]];
const SIGHTS=[['N서울타워',37.5512,126.9882],['롯데월드타워',37.5126,127.1026],['63빌딩',37.5198,126.9403],['경복궁',37.5796,126.977],['국회의사당',37.5319,126.9141]];
function buildMap(){
  const MW=MAPV.MW=Math.ceil((127.19-LON0)*KX),MH=MAPV.MH=Math.ceil((37.72-LAT0)*KY),B=Batch(),cell=MAPV.cell=new Int8Array(MW*MH).fill(-1),hgt=new Float32Array(MW*MH).fill(-9);
  const conv=r=>{const o=[];for(let k=0;k<r.length;k+=2)o.push(...toMap(r[k+1],r[k]));return o};
  const G=MAPV.gu=SE.gu.map(([n,s,rings])=>{const R=rings.map(conv);let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const r of R)for(let k=0;k<r.length;k+=2){x0=Math.min(x0,r[k]);x1=Math.max(x1,r[k]);y0=Math.min(y0,r[k+1]);y1=Math.max(y1,r[k+1])}return{n,s,R,x0,x1,y0,y1,cx:0,cy:0,m:0}});
  const rv=SE.river.map(conv),rd=(x,y)=>{let b=1e9;for(const r of rv)for(let k=0;k+3<r.length;k+=2){const ax=r[k],ay=r[k+1],vx=r[k+2]-ax,vy=r[k+3]-ay,L=vx*vx+vy*vy||1,t=clamp(((x-ax)*vx+(y-ay)*vy)/L,0,1);b=Math.min(b,Math.hypot(x-ax-vx*t,y-ay-vy*t))}return b};
  const PAL=['#f6c9a8','#f3dc9c','#cfe3a2','#a9d6c4','#b9d3ee','#d2c3ea','#f0bcd0','#e9d2b0'];
  for(let j=0;j<MH;j++)for(let i=0;i<MW;i++){const x=i+.5,y=j+.5,n=j*MW+i;for(let k=0;k<G.length;k++){const q=G[k];if(x<q.x0||x>q.x1||y<q.y0||y>q.y1)continue;if(q.R.some(r=>pnpoly(r,x,y))){cell[n]=k;q.cx+=x;q.cy+=y;q.m++;break}}
    if(cell[n]>=0)hgt[n]=rd(x,y)<1.7?.12:.55+(cell[n]*5%4)*.13}
  for(const q of G){q.cx/=q.m||1;q.cy/=q.m||1}
  for(let j=0;j<MH;j++)for(let i=0;i<MW;i++){const n=j*MW+i,h=hgt[n];if(cell[n]<0)continue;const wet=h<.2,t=wet?T('water'):sol(PAL[cell[n]*3%8]);
    B.quad([[i,j,h],[i+1,j,h],[i+1,j+1,h],[i,j+1,h]],t,wet?1:.96+.06*hash(i,j,2));
    for(const [di,dj,p,q,l] of [[0,-1,[i,j],[i+1,j],.82],[1,0,[i+1,j],[i+1,j+1],.7],[0,1,[i+1,j+1],[i,j+1],.56],[-1,0,[i,j+1],[i,j],.64]]){const o=i+di<0||i+di>=MW||j+dj<0||j+dj>=MH?-9:hgt[(j+dj)*MW+i+di],lo=Math.max(o,-1.4);if(lo<h-.01)B.quad([[...p,lo],[...q,lo],[...q,h],[...p,h]],o<-1?sol('#8d7a5f'):t,l)}}
  for(const [,la,lo,r,h] of PEAKS){const [x,y]=toMap(la,lo);B.frust(x,y,.55,.55+h*.45,r,r*.62,T('leaf'));B.frust(x,y,.55+h*.45,.55+h*.8,r*.62,r*.3,T('pine'));B.frust(x,y,.55+h*.8,.55+h,r*.3,.05,T('pine'))}
  { const at=n=>toMap(SIGHTS[n][1],SIGHTS[n][2]); let [x,y]=at(0); B.box(x-.08,y-.08,2.7,x+.08,y+.08,4.3,sol('#e9eef2'));B.box(x-.22,y-.22,3.7,x+.22,y+.22,3.95,sol('#c9ccd4'));
    [x,y]=at(1); B.frust(x,y,.6,7,.42,.12,T('w_glass_w')); [x,y]=at(2); B.box(x-.3,y-.22,.6,x+.3,y+.22,3.4,sol('#e8bd3f'));
    [x,y]=at(3); B.box(x-.7,y-.45,.6,x+.7,y+.45,1.05,sol('#b5654a'));B.frust(x,y,1.05,1.5,.95,.3,sol('#4f6f8a')); [x,y]=at(4); B.box(x-.6,y-.4,.6,x+.6,y+.4,1.2,sol('#ebe8df'));B.frust(x,y,1.2,1.6,.36,.1,sol('#7fb5a0')); }
  // subway: links as flat ribbons, stations as studs
  for(const [a,b,l] of SE.ed){const A=toMap(SE.st[a][1],SE.st[a][2]),Bp=toMap(SE.st[b][1],SE.st[b][2]),dx=Bp[0]-A[0],dy=Bp[1]-A[1],L=Math.hypot(dx,dy)||1,nx=-dy/L*.11,ny=dx/L*.11,o=(l%3-1)*.14,ox_=-dy/L*o,oy_=dx/L*o;
    B.quad([[A[0]-nx+ox_,A[1]-ny+oy_,1.06],[Bp[0]-nx+ox_,Bp[1]-ny+oy_,1.06],[Bp[0]+nx+ox_,Bp[1]+ny+oy_,1.06],[A[0]+nx+ox_,A[1]+ny+oy_,1.06]],sol(SE.ln[l][2],128),1)}
  for(const s of SE.st){const [x,y]=toMap(s[1],s[2]),r=s[3].length>1?.26:.17;B.box(x-r,y-r,.9,x+r,y+r,1.16,sol('#fffdf4'),{top:sol(s[3].length>1?'#fffdf4':SE.ln[s[3][0]]?.[2]||'#fffdf4')})}
  MAPV.B=B.done();
}
let mode='town';
function openMap(){ if(!MAPV.B)buildMap(); mode='map'; $('menu').hidden=true; [MAPV.x,MAPV.y]=toMap(Z.lat,Z.lon); MAPV.hh=Math.min(MAPV.hh,36); for(const k of ['needs','queue'])$(k).hidden=true; drawTags(true); buildHud(); }
function closeMap(){ if(mode!=='map')return; mode='town'; $('menu').hidden=true; for(const k of ['needs','queue'])$(k).hidden=false; drawTags(true); buildHud(); }
const HAND={내방:'naebang',양재:'yangjae'};
const kmTo=d=>Math.hypot((Z.lat-d.lat)*111,(Z.lon-d.lon)*88.3);
function fareTo(d){const k=kmTo(d),sub=d.station&&Z.objs.some(o=>o.station);return sub?{mode:'지하철',cost:1500,min:Math.round(8+k*2.2)}:{mode:'택시',cost:Math.round((4800+k*1000)/100)*100,min:Math.round(4+k*2.5)}}
function menuMap(d,ev){
  const m=$('menu'),rect=view.getBoundingClientRect(),f=fareTo(d),here=kmTo(d)<.12;
  m.replaceChildren(el('h2',{textContent:d.name+(d.station?'역':'')}),el('p',{textContent:d.station?d.lines.map(l=>SE.ln[l][1]).join(' · '):'역이 아닌 곳은 택시로 가요'}),
    here?el('p',{textContent:'지금 여기에 있어요'}):el('button',{className:'b go',disabled:f.cost>money,onclick(){m.hidden=true;ride(d)}},`${f.mode} 타고 가기`,el('small',{textContent:`${won(f.cost)} · ${f.min}분${f.cost>money?' · 돈 부족':''}`})),
    el('button',{className:'b',textContent:'닫기',onclick(){m.hidden=true}}));
  m.hidden=false;const w=m.offsetWidth,h=m.offsetHeight;m.style.left=clamp(ev.clientX-rect.left+8,6,rect.width-w-6)+'px';m.style.top=clamp(ev.clientY-rect.top-h/2,6,rect.height-h-6)+'px';m.querySelector('button')?.focus();
}
async function ride(d){ // d: {name,lat,lon,station}
  const f=fareTo(d); if(money<f.cost){toast('돈이 모자라요');return} money-=f.cost; const from=Z.name; closeMap(); cancelAll();
  $('ride').replaceChildren(el('b',{textContent:`${d.name}${d.station?'역':''}(으)로 가는 중`}),el('div',{className:'line'},...[from,f.mode,d.name+(d.station?'역':'')].flatMap((s,i)=>[...(i?[el('span',{textContent:'→'})]:[]),el('span',{className:'st',textContent:s})])),el('div',{id:'ride-note',textContent:f.mode==='지하철'?'덜컹덜컹…':'부릉부릉…'}));
  $('ride').hidden=false; const t0=performance.now(),id=d.station&&HAND[d.name]||`osm:${d.lat.toFixed(4)},${d.lon.toFixed(4)}`;
  if(!ZONES[id]&&!DEFS[id]){$('ride-note').textContent='실제 지도를 불러오는 중…';await osmLoad(id,d)}
  await new Promise(r=>setTimeout(r,Math.max(0,1500-(performance.now()-t0))));
  clock+=f.min; for(const k in NEED)me.n[k]=clamp(me.n[k]-NEED[k][1]*f.min,0,100);
  enter(id); $('ride').hidden=true; toast(`${Z.name}에 도착했어요${Z.fake?' · 지도를 못 받아서 임시 동네예요':''}`); buildHud(); keep();
}
function frameMap(rect,now){
  const t=now/1000; MAPV.yaw+=(MAPV.yawTo-MAPV.yaw)*.15; setCamera(rect,MAPV.x,MAPV.y,.6,MAPV.hh,MAPV.yaw); if(dirty)upload();
  gl.useProgram(CHAR); for(let i=0;i<4;i++)gl.enableVertexAttribArray(i); P.begin(RW,RH,VP,REST,[.56,.78,.91,1]);
  gl.useProgram(WP.pr); gl.disableVertexAttribArray(3); gl.bindTexture(gl.TEXTURE_2D,atlas); gl.uniformMatrix4fv(WP.U.V,false,VP); gl.uniform2f(WP.U.R,RW,RH); gl.uniform1i(WP.U.T,0); gl.uniform3f(WP.U.D,1,1,1); gl.uniform1f(WP.U.N,0);
  drawBatch(MAPV.B);
  const [hx,hy]=toMap(Z.lat,Z.lon),z=1.7+sin(t*3)*.14,g_=sol('#58e06a',128);dyn.frust(hx,hy,z,z+.8,.04,.42,g_);dyn.frust(hx,hy,z+.8,z+1.6,.42,.04,g_);drawBatch(dyn.done(true));
  tagRect=rect; seen=new Set();
  for(const q of MAPV.gu)tagPut('g'+q.n,'name gu',q.n,q.cx,q.cy,1.3);
  if(MAPV.hh<34)for(const [n,la,lo] of SIGHTS){const [x,y]=toMap(la,lo);tagPut('L'+n,'name',n,x,y,n==='롯데월드타워'?7.3:n==='N서울타워'?4.6:3.6)}
  tagPut('here','say','지금 여기',hx,hy,z+1.9);
  SE.st.forEach((s,i)=>{const k=s[3].length;if(!(MAPV.hh<17||(MAPV.hh<30&&k>1)||k>2||HAND[s[0]]))return;const [x,y]=toMap(s[1],s[2]);tagPut('s'+i,k>1?'st hub':'st',s[0],x,y,1.25,ev=>{ev.stopPropagation();menuMap({name:s[0],lat:s[1],lon:s[2],station:true,lines:s[3]},ev)})});
  tagEnd();
}

// ---------- camera ----------
const EL=33*PI/180; let VP=new Float32Array(16), R3=[1,0,0], U3=[0,0,1], F3=[0,1,0], camA=0, camB=0, hw=1, RW=320, RH=240;
let HHc=9, YAWc=0;
function setCamera(rect,tx,ty,tz,hh,yaw){
  RH=clamp(Math.round(rect.height/(rect.height>720?2:1.6)),200,460); RW=Math.max(160,Math.round(RH*rect.width/rect.height)); hw=hh*RW/RH; HHc=hh; YAWc=yaw;
  const c=cos(yaw),s=sin(yaw),ce=cos(EL),se=sin(EL); R3=[c,s,0]; F3=[-s*ce,c*ce,-se]; U3=[-s*se,c*se,ce];
  const Tg=[tx,ty,tz],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],px=2*hw/RW;
  camA=Math.round(dot(Tg,R3)/px)*px; camB=Math.round(dot(Tg,U3)/px)*px; const cz=dot(Tg,F3), zr=hh>22?260:90;
  VP.set([R3[0]/hw,U3[0]/hh,F3[0]/zr,0, R3[1]/hw,U3[1]/hh,F3[1]/zr,0, R3[2]/hw,U3[2]/hh,F3[2]/zr,0, -camA/hw,-camB/hh,-cz/zr,1]);
}
const project=(x,y,z)=>[VP[0]*x+VP[4]*y+VP[8]*z+VP[12],VP[1]*x+VP[5]*y+VP[9]*z+VP[13],VP[2]*x+VP[6]*y+VP[10]*z+VP[14]];
function ground(nx,ny){const a=nx*hw+camA,b=ny*HHc+camB,t=U3[2]*b/sin(EL);return [R3[0]*a+U3[0]*b+F3[0]*t,R3[1]*a+U3[1]*b+F3[1]*t]}

// ---------- drawing ----------
const dyn=Batch(), dynS=Batch();
function obox(B,cx,cy,dx,dy,a0,a1,b0,b1,z0,z1,t,o={}){ // a box turned to face (dx,dy)
  const px=-dy,py=dx,Q=(a,b,z)=>[cx+dx*a+px*b,cy+dy*a+py*b,z];
  [[a0,b0,a1,b0,-px,-py],[a1,b0,a1,b1,dx,dy],[a1,b1,a0,b1,px,py],[a0,b1,a0,b0,-dx,-dy]].forEach(([p,q,r,s,nx,ny])=>B.quad([Q(p,q,z0),Q(r,s,z0),Q(r,s,z1),Q(p,q,z1)],t,.76-.14*ny+.05*nx));
  B.quad([Q(a0,b0,z1),Q(a1,b0,z1),Q(a1,b1,z1),Q(a0,b1,z1)],o.top||t,1);
}
function carMesh(B,c){
  const hl=c.len/2,hwd=c.wid/2,body=sol(c.col),gl_=T('glassD'),R_=(a0,a1,b0,b1,z0,z1,t,o)=>obox(B,c.x,c.y,c.dx,c.dy,a0,a1,b0,b1,z0,z1,t,o);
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
  if(mode==='map'){last=now;return frameMap(rect,now)}
  const dt=Math.min(.1,(now-last)/1000)||0; last=now; simulate(dt);
  let da=cam.yawTo-cam.yaw;cam.yaw+=da*Math.min(1,dt*8); cam.x+=(me.x-cam.x)*Math.min(1,dt*5);cam.y+=(me.y-cam.y)*Math.min(1,dt*5); if(me.moving||me.act){cam.px*=1-Math.min(1,dt*2);cam.py*=1-Math.min(1,dt*2)}
  setCamera(rect,cam.x+cam.px,cam.y+cam.py,.9,cam.hh,cam.yaw); const S=sky(clock/60%24), t=now/1000;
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
  for(const c of Z.cars)if(c.x>.6&&c.x<W-.6&&c.y>.6&&c.y<H-.6)carMesh(dyn,c);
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
const tagEls=new Map(); let seen=new Set(), tagRect=null;
function tagPut(id,cls,text,x,y,z,onclick){
  const q=project(x,y,z); if(q[0]<-1.05||q[0]>1.05||q[1]<-1.05||q[1]>1.05)return; seen.add(id); let e=tagEls.get(id);
  if(!e){e=el(onclick?'button':'div',{className:'tag '+cls});if(onclick)e.onclick=onclick;$('tags').append(e);tagEls.set(id,e)} if(e.textContent!==text)e.textContent=text; if(e.className!=='tag '+cls)e.className='tag '+cls;
  e.style.transform=`translate(${Math.round((q[0]*.5+.5)*tagRect.width)}px,${Math.round((.5-q[1]*.5)*tagRect.height)}px) translate(-50%,-100%)`;
}
function tagEnd(){for(const [id,e] of tagEls)if(!seen.has(id)){e.remove();tagEls.delete(id)}}
function drawTags(reset){
  if(reset){$('tags').replaceChildren();tagEls.clear()} if(!Z||mode==='map')return; tagRect=view.getBoundingClientRect(); seen=new Set();
  Z.objs.forEach((o,i)=>{ if(o.home&&!o.acts.length)return tagPut('o'+i,'name',o.name,o.x,o.y,o.z); tagPut('o'+i,isOpen(o)?'':'shut',o.name,o.x,o.y,o.z,ev=>{ev.stopPropagation();menuFor(o,ev)}) });
  for(const p of people){ const inn=p.hidden&&p.act?.phase==='do';
    if(p.say&&(!p.hidden||inn))tagPut('s'+p.key,'say',p.say,inn?p.act.obj.x:p.x,inn?p.act.obj.y:p.y,inn?p.act.obj.z+.9:p.pose==='sleep'?1.4:2.05*BUILD[p.w][2]+(p.me?.5:0));
    else if(p.friend&&!p.hidden)tagPut('n'+p.key,'name',p.name+(rel[p.name]?` ♥${rel[p.name]}`:''),p.x,p.y,2.0*BUILD[p.w][2]) }
  tagEnd();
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
  $('place').replaceChildren(el('div',{className:'card',textContent:mode==='map'?'서울 지도 · 역이나 땅을 눌러 갈 곳을 고르세요':`${Z.name} · ${Z.sub}`}),...(mode==='map'||Z.free?[el('div',{className:'card credit',textContent:Z.fake&&mode!=='map'?'임시로 지어낸 동네':'지도 © OpenStreetMap contributors'})]:[]));
  $('tools').replaceChildren(...(mode==='map'?[el('button',{className:'b go',textContent:'돌아가기',onclick:closeMap})]:[el('button',{className:'b go',textContent:'서울 지도',onclick:openMap})]),
    el('button',{className:'b',textContent:'↺ 돌리기',onclick(){turn(PI/2)}}),el('button',{className:'b',textContent:'＋',ariaLabel:'확대',onclick(){zoom(-1.5)}}),el('button',{className:'b',textContent:'－',ariaLabel:'축소',onclick(){zoom(1.5)}}),
    ...(mode==='map'?[]:[press(el('button',{className:'b',textContent:'자유의지',onclick(){auto=!auto;toast(auto?'가만히 두면 알아서 움직여요':'시키는 일만 해요');buildHud();keep()}}),auto),
    el('button',{className:'b',textContent:`${WHO[who]} 바꾸기`,onclick(){const k=Object.keys(WHO);who=k[(k.indexOf(who)+1)%k.length];const at=tileOf(me),n=me.n;me=null;save.n=n;enter(Z.id,at);buildHud();toast(`${WHO[who]}(으)로 바꿨어요`);keep()}})]));
  drawHud();
}
const zoom=d=>{if(mode==='map')MAPV.hh=clamp(MAPV.hh+d*3,7,62);else cam.hh=clamp(cam.hh+d,4.5,20)}, turn=d=>{if(mode==='map')MAPV.yawTo+=d;else cam.yawTo+=d};
function menuFor(o,ev){
  const m=$('menu'), rect=view.getBoundingClientRect(), items=[];
  if(o.station)items.push({label:'서울 지도에서 갈 곳 고르기',min:0,d:{},fn:'map'});
  for(const d of o.acts)items.push(d);
  if(o.key)items.push(TALK);
  m.replaceChildren(el('h2',{textContent:o.name}),...(o.open?[el('p',{textContent:`영업 ${o.open[0]}시 ~ ${o.open[1]}시${isOpen(o)?'':' · 지금은 닫았어요'}`})]:[]),
    ...items.map(d=>{const shut=!openOf(o,d),poor=(d.cost||0)>money,b=el('button',{className:'b',disabled:shut||poor,onclick(){m.hidden=true;order({obj:o,def:d})}},d.label,el('small',{textContent:d.fn==='map'?'역까지 걸어가서 타요':[d.cost?won(d.cost):d.pay?`+${won(d.pay)}`:'무료',d.min?(d.min>=60?`${d.min/60}시간`:`${d.min}분`):'',shut?'닫음':poor?'돈 부족':''].filter(Boolean).join(' · ')}));return b}),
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
  const rect=view.getBoundingClientRect(),kx=-dx/rect.width*2*hw,ky=dy/rect.height*2*HHc/sin(EL); const mx=R3[0]*kx-sin(YAWc)*ky,my=R3[1]*kx+cos(YAWc)*ky; if(mode==='map'){MAPV.x=clamp(MAPV.x+mx,0,MAPV.MW);MAPV.y=clamp(MAPV.y+my,0,MAPV.MH)}else{cam.px+=mx;cam.py+=my} };
view.onpointerup=e=>{ touches.delete(e.pointerId); pinch=0; if(!drag||drag.moved||touches.size){if(!touches.size)drag=null;return} drag=null;
  const rect=view.getBoundingClientRect(),nx=(e.clientX-rect.left)/rect.width*2-1,ny=1-(e.clientY-rect.top)/rect.height*2;
  if(mode==='map'){const [gx,gy]=ground(nx,ny),i=Math.floor(gx),j=Math.floor(gy),k=i>=0&&j>=0&&i<MAPV.MW&&j<MAPV.MH?MAPV.cell[j*MAPV.MW+i]:-1; if(k<0)return;
    const d=fromMap(gx,gy);let near=null,nd=1.2;for(const s of SE.st){const q=Math.hypot((s[1]-d.lat)*111,(s[2]-d.lon)*88.3);if(q<nd){nd=q;near=s}}
    return menuMap({name:near?`${near[0]}역 근처`:`${MAPV.gu[k].n} 어딘가`,lat:d.lat,lon:d.lon},e)}
  for(const p of people){ if(p===me||p.hidden)continue; const q=project(p.x,p.y,.9*BUILD[p.w][2]); if(Math.abs(q[0]-nx)*rect.width/2<22&&Math.abs(q[1]-ny)*rect.height/2<34)return menuFor(p,e) }
  const [gx,gy]=ground(nx,ny),t=nearWalk(clamp(Math.floor(gx),0,W-1),clamp(Math.floor(gy),0,H-1)); if(!t)return;
  cancelAll(); const path=findPath(tileOf(me),t); if(path){me.path=path;me.idle=0}else toast('거기는 갈 수 없어요'); };
view.onpointercancel=e=>{touches.delete(e.pointerId);drag=null};
view.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.sign(e.deltaY)*1.2)},{passive:false});
addEventListener('keydown',e=>{ if(e.target.closest('#menu'))return void(e.key==='Escape'&&($('menu').hidden=true)); const k=e.key.toLowerCase();
  if(k==='q')turn(-PI/2);else if(k==='e')turn(PI/2);else if(k==='m')(mode==='map'?closeMap:openMap)();else if(k==='+'||k==='=')zoom(-1.5);else if(k==='-')zoom(1.5);else if(k===' '){speed=speed?0:1;buildHud();e.preventDefault()}else if(k==='escape'){if($('menu').hidden)closeMap();$('menu').hidden=true}
  else if(mode!=='map'&&['arrowup','arrowdown','arrowleft','arrowright'].includes(k)){const d={arrowup:[0,1],arrowdown:[0,-1],arrowleft:[-1,0],arrowright:[1,0]}[k],fx=-sin(cam.yawTo),fy=cos(cam.yawTo),rx_=cos(cam.yawTo),ry_=sin(cam.yawTo);
    const t=nearWalk(clamp(Math.round(me.x-.5+(rx_*d[0]+fx*d[1])*3),0,W-1),clamp(Math.round(me.y-.5+(ry_*d[0]+fy*d[1])*3),0,H-1));if(t){cancelAll();me.path=findPath(tileOf(me),t)||[]}e.preventDefault()} });
view.addEventListener('webglcontextlost',e=>e.preventDefault()); view.addEventListener('webglcontextrestored',()=>location.reload());
addEventListener('pagehide',()=>{if(me)keep()});

// ---------- go ----------
const fonts=document.fonts?.load?Promise.race([document.fonts.load('12px Galmuri11','가나다'),new Promise(r=>setTimeout(r,2500))]).catch(()=>{}):Promise.resolve();
fonts.then(async()=>{
  for(const n in HAND){const q=SE.st.find(q=>q[0]===n);DEFS[HAND[n]].lat=q[1];DEFS[HAND[n]].lon=q[2]}
  let id=DEFS[save.zone]?save.zone:'naebang'; Z=null;
  if(String(save.zone).startsWith('osm:')&&save.zmeta){$('ride').replaceChildren(el('b',{textContent:'실제 지도를 불러오는 중…'}));$('ride').hidden=false;try{await osmLoad(save.zone,save.zmeta);id=save.zone}catch(e){}$('ride').hidden=true}
  const z=ZONES[id]||(ZONES[id]=Object.assign(district(DEFS[id]),{id}));
  const at=save.zone===id&&save.x!=null&&z.walk[Math.floor(save.y)*z.W+Math.floor(save.x)]?[Math.floor(save.x),Math.floor(save.y)]:z.spawn;
  enter(id,at); buildHud(); window.__town={get Z(){return Z},get me(){return me},cam,MAPV,order,ride,openMap,closeMap,set clock(v){clock=v},get clock(){return clock},enter,get people(){return people},ACT};
  if(!save.clock)toast('땅을 누르면 걸어가고, 이름표를 누르면 할 일이 떠요');
  requestAnimationFrame(frame);
});
};
