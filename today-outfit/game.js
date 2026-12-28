'use strict';
{
// ---------- catalogue ----------
const C = {white:'#e9e8e2',black:'#34343e',gray:'#8d929e',red:'#cf3b40',orange:'#e8752a',yellow:'#efbf3c',green:'#4f9358',teal:'#1f9294',blue:'#3f6bb8',navy:'#33416f',sky:'#86bfe6',pink:'#f097af',purple:'#8562b5',brown:'#8a5a38',beige:'#d8bd92',denim:'#46659c',wine:'#8a3230'};
const NAMES = {white:'흰색',black:'검정',gray:'회색',red:'빨강',orange:'주황',yellow:'노랑',green:'초록',teal:'청록',blue:'파랑',navy:'남색',sky:'하늘',pink:'분홍',purple:'보라',brown:'갈색',beige:'베이지',denim:'청',wine:'버건디'};
const DYE = ['white','black','gray','red','orange','yellow','green','teal','blue','navy','sky','pink','purple','brown','beige'];
// [id, name, main colour, accent colour]
const CAT = [
 {id:'top',name:'상의',items:[['tee','반팔 티','white','black'],['stripe','스트라이프 티','white','navy'],['hoodie','후드티','gray','white'],['check','체크 셔츠','red','yellow'],['knit','꽈배기 니트','beige','brown'],['jersey','축구 유니폼','blue','white'],['hawaii','하와이안 셔츠','teal','pink'],['sweat','외계인 맨투맨','purple','green'],['toast','식빵 공룡 티','sky','white'],['octo','구름 문어 티','navy','white'],['owl','선인장 부엉이 티','orange','white'],['yam','우주 고구마 티','black','white'],['monhood','문어 빅프린트 후드','black','white'],['ramen','라면 거북이 빅티','teal','white'],['nordic','버건디 니트','wine','white']]},
 {id:'outer',name:'겉옷',none:1,items:[['puffer','숏패딩','teal','black'],['longpuff','롱패딩','black','white'],['fleece','뽀글이','beige','brown'],['varsity','야구점퍼','navy','beige'],['cardi','가디건','green','beige'],['coat','롱코트','brown','black'],['rain','노란 우비','yellow','white']]},
 {id:'bottom',name:'하의',items:[['jeans','청바지','denim','white'],['baggy','배기 바지','orange','white'],['wide','와이드 청바지','denim','white'],['jogger','조거 팬츠','gray','white'],['shorts','반바지','beige','white'],['cargo','카고 바지','green','white'],['slacks','슬랙스','black','white'],['track','트레이닝 바지','navy','white'],['pajama','잠옷 바지','sky','white']]},
 {id:'shoes',name:'신발',items:[['sneakers','스니커즈','black','white'],['chunky','청키 운동화','orange','yellow'],['hitop','하이탑','red','white'],['boots','워커','brown','black'],['slides','삼선 슬리퍼','navy','white'],['loafers','로퍼','brown','black'],['bunny','토끼 슬리퍼','pink','white']]},
 {id:'hat',name:'모자',none:1,items:[['beanie','비니','red','white'],['cap','볼캡','blue','white'],['bucket','버킷햇','beige','white'],['trapper','귀달이 모자','brown','beige'],['frog','개구리 모자','green','white'],['party','고깔모자','pink','yellow'],['crown','왕관','red','yellow']]},
 {id:'eyes',name:'안경',none:1,items:[['horn','검정 뿔테','black','pink'],['wire','은테','gray','pink'],['sun','선글라스','black','pink'],['heart','하트 안경','red','pink']]},
 {id:'prop',name:'소품',multi:1,items:[['phones','헤드폰','black','red'],['scarf','목도리','red','white'],['tie','넥타이','navy','yellow'],['cross','크로스백','brown','black'],['pack','백팩','yellow','brown'],['coffee','커피','brown','white'],['balloon','풍선','red','white']]},
 {id:'hair',name:'머리색'}];
const HAIRS = {black:'#2d2523',cocoa:'#4c3129',brown:'#6b412a',blond:'#dcae58',red:'#b84a2c',pink:'#ee8fae',blue:'#4a78c8',green:'#5fa566',silver:'#b9bdc9'};
const HNAME = {black:'흑발',cocoa:'흑갈색',brown:'갈색',blond:'금발',red:'빨강',pink:'분홍',blue:'파랑',green:'초록',silver:'은발'};
const ALL_LOOKS = [
 ['기본',null],
 ['출근',{top:'check',outer:'coat',bottom:'slacks',shoes:'loafers',prop:['tie','coffee'],c:{'top.check':['sky','white'],'outer.coat':['beige','black']}}],
 ['스트릿',{top:'hoodie',outer:'puffer',bottom:'baggy',shoes:'chunky',hat:'beanie',prop:['phones'],c:{'hat.beanie':['black','white']}}],
 ['캠퍼스',{top:'sweat',outer:'varsity',bottom:'cargo',shoes:'sneakers',prop:['pack']}],
 ['휴가',{top:'hawaii',bottom:'shorts',shoes:'slides',hat:'bucket',eyes:'sun',prop:[]}],
 ['겨울',{top:'knit',outer:'coat',bottom:'jeans',shoes:'boots',hat:'beanie',prop:['scarf']}],
 ['잠옷',{top:'stripe',outer:'cardi',bottom:'pajama',shoes:'bunny',prop:[]}],
 ['한파',{top:'monhood',outer:'longpuff',bottom:'jogger',shoes:'hitop',hat:'trapper',prop:[]}],
 ['몬스터',{top:'ramen',bottom:'wide',shoes:'chunky',hat:'cap',prop:['cross']}],
 ['니트',{top:'nordic',bottom:'wide',shoes:'hitop',prop:[]}],
 ['뽀글이',{top:'owl',outer:'fleece',bottom:'jogger',shoes:'chunky',hat:'cap',prop:['cross'],c:{'top.owl':['white','white'],'hat.cap':['green','white']}}],
 ['파티',{top:'sweat',bottom:'track',shoes:'sneakers',hat:'party',eyes:'heart',prop:['balloon']}]];
// each character also has a page of their own (glasses/, puffer/) with their own closet, looks and room
const SOLO = document.documentElement.dataset.who || null;
const CLOSET = {
 a:{top:'tee stripe hoodie check knit jersey hawaii sweat',outer:'varsity cardi coat rain',bottom:'jeans shorts cargo slacks track pajama',shoes:'sneakers boots slides loafers bunny',hat:'beanie cap bucket frog party crown',eyes:'horn sun heart',prop:'scarf tie cross pack coffee balloon',looks:'기본 출근 캠퍼스 휴가 겨울 잠옷 파티'},
 b:{top:'tee ramen toast octo owl yam monhood nordic hoodie stripe',outer:'puffer longpuff fleece varsity',bottom:'baggy wide jogger cargo track',shoes:'chunky hitop sneakers boots slides',hat:'beanie trapper cap bucket',eyes:'wire sun heart',prop:'phones scarf cross pack coffee balloon',looks:'기본 스트릿 한파 몬스터 니트 뽀글이'}}[SOLO];
if (CLOSET) for (const c of CAT) if (c.items) { const w=CLOSET[c.id].split(' '); c.items=w.map(i=>c.items.find(k=>k[0]===i)); }
const item = (c,i) => CAT.find(k=>k.id===c).items.find(k=>k[0]===i);
const $ = i => document.getElementById(i);
// two wearers: their own head, hats and glasses; every other garment is shared
const WHO = {a:'뿔테',b:'은테'};
const HOME = {a:{top:'tee',bottom:'jeans',shoes:'sneakers',eyes:'horn',hair:'black'},b:{top:'tee',outer:'puffer',bottom:'baggy',shoes:'chunky',eyes:'wire',hair:'cocoa'}};
const LOOKS = CLOSET ? CLOSET.looks.split(' ').map(n=>ALL_LOOKS.find(l=>l[0]===n)) : ALL_LOOKS;
const base = (w=who) => ({top:'tee',outer:null,bottom:'jeans',shoes:'sneakers',hat:null,eyes:null,prop:[],hair:'black',c:{},...JSON.parse(JSON.stringify(HOME[w]))});
let who = SOLO||'b', duo = false; const ALL = {a:base('a'),b:base('b')};
const put = s => { S = ALL[who] = s; };
let S = ALL[who], tab = 'top', dyeFor = 'top.tee', pose = 'idle', slots = [];
const colorOf = (key,s=S) => { const [c,i]=key.split('.'), it=item(c,i); return s.c[key]||[it[2],it[3]]; };

// ---------- palettes: five-step ramps, shadows lean blue, lights lean warm ----------
const rgb = h => [1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const ramp = h => { const c=rgb(h); return [.40,.60,.80,1,1.20].map((m,k)=>c.map((v,i)=>Math.max(0,Math.min(255,Math.round(v*m+[[-4,-4,10],[-2,-2,8],[0,0,3],[0,0,0],[8,6,-2]][k][i]+(m>1?14:0)))))); };
const bytes = (b,T) => { const s=atob(b),u=new Uint8Array(s.length); for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i); return new T(u.buffer); };
const D = window.DRESS, MESH = {};
for (const k in D.mesh) { const m=D.mesh[k]; MESH[k]={w:m.w,h:m.h,pal:m.pal,p:bytes(m.p,Int16Array),u:bytes(m.u,Uint16Array),b:bytes(m.b,Uint8Array),s:bytes(m.s,Uint8Array),i:bytes(m.i,Uint16Array),t:m.t[0]==='@'?null:bytes(m.t,Uint8Array),ref:m.t.slice(1)}; }
for (const k in MESH) if(!MESH[k].t) MESH[k].t=MESH[MESH[k].ref].t;
const own = (k,w) => w==='b'&&MESH['b.'+k]?'b.'+k:k;
const NB = D.bones.length;
// the second room: mint wall, orange curtains, teal rug
const REPAINT = {ffe9b8:'c9e8df',ffdf9f:'b2dcd2',ffd0d8:'f7b27a','8c3a58':'8e3614','b9587a':'b8501a',e0809c:'e0702a',f5a8bb:'f29048','8a1e2c':'0c5a62',ba2c38:'14787e',dc4a4c:'1f9294',f07c72:'5cbcb8'};
const BUILD = {a:[1.045,1,.985],b:[.955,.97,1.02]};   // broad / slim

// ---------- small matrix kit (column-major) ----------
const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o};
const I4=()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
const mv=(x,y,z)=>{const m=I4();m[12]=x;m[13]=y;m[14]=z;return m};
const grow=([x,y,z])=>{const m=I4();m[0]=x;m[5]=y;m[10]=z;return m};
const rx=a=>{const m=I4(),c=Math.cos(a),s=Math.sin(a);m[5]=c;m[6]=s;m[9]=-s;m[10]=c;return m};
const ry=a=>{const m=I4(),c=Math.cos(a),s=Math.sin(a);m[0]=c;m[2]=-s;m[8]=s;m[10]=c;return m};
const rz=a=>{const m=I4(),c=Math.cos(a),s=Math.sin(a);m[0]=c;m[1]=s;m[4]=-s;m[5]=c;return m};
const persp=(f,a,n,q)=>{const t=1/Math.tan(f/2),m=new Float32Array(16);m[0]=t/a;m[5]=t;m[10]=(q+n)/(n-q);m[11]=-1;m[14]=2*q*n/(n-q);return m};
// world is z-up and the character faces -y
const camera=(tx,tz,dist,lift)=>mul(rx(-Math.PI/2+Math.atan2(lift,dist)),mv(-tx,dist,-(tz+lift)));

// ---------- renderer: snapped vertices, nearest texels, 15-bit dither ----------
const VS=`attribute vec3 p;attribute vec2 u;attribute float b,s;uniform mat4 B[${NB}];uniform mat4 V,M;uniform vec2 R;uniform vec2 K;varying vec2 v;varying float l;
void main(){vec3 q=p*4.096;q.xy*=(b<1.5?K.x:1.);vec4 c=V*M*B[int(b+.5)]*vec4(q,1.);vec2 g=R*.5;c.xy=floor(c.xy/c.w*g+.5)/g*c.w;gl_Position=c;v=u;l=s*1.1;}`;
const FS=`precision highp float;uniform sampler2D T;uniform float A;varying vec2 v;varying float l;
float d2(vec2 a){a=floor(a);return fract(a.x*.5+a.y*a.y*.75);}
void main(){vec3 c=texture2D(T,v).rgb*l*A;float d=d2(gl_FragCoord.xy*.5)*.25+d2(gl_FragCoord.xy);c=floor(c*31.+d*.9+.05)/31.;gl_FragColor=vec4(c,1.);}`;
function Painter(cv){
  const gl=cv.getContext('webgl',{antialias:false,alpha:true,preserveDrawingBuffer:true}); if(!gl) return null;
  const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));return o};
  const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);gl.useProgram(pr);
  const A={},U={};for(const n of 'pubs')A[n]=gl.getAttribLocation(pr,n);for(const n of ['B','V','M','R','T','A','K'])U[n]=gl.getUniformLocation(pr,n);
  for(const n in A)gl.enableVertexAttribArray(A[n]);gl.enable(gl.DEPTH_TEST);
  const buf={},tex={};
  const vb=(d,t)=>{const o=gl.createBuffer();gl.bindBuffer(t||gl.ARRAY_BUFFER,o);gl.bufferData(t||gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);return o};
  const HIDE={arms:[4,5,6,10,11,12,20],upper:[4,10]};   // bones whose triangles are left out under outerwear
  const mesh=(k,v)=>buf[k+(v||'')]||(m=>{let ix=m.i;if(v){const o=[];for(let i=0;i<ix.length;i+=3)if(!HIDE[v].includes(m.b[ix[i]])&&!HIDE[v].includes(m.b[ix[i+1]])&&!HIDE[v].includes(m.b[ix[i+2]]))o.push(ix[i],ix[i+1],ix[i+2]);ix=new Uint16Array(o)}return buf[k+(v||'')]={p:vb(m.p),u:vb(m.u),b:vb(m.b),s:vb(m.s),i:vb(ix,gl.ELEMENT_ARRAY_BUFFER),n:ix.length}})(MESH[k]);
  const texture=(k,cols)=>{const id=k+'|'+cols.join();if(tex[id])return tex[id];const m=MESH[k],R=[0,ramp(cols[0]),ramp(cols[1]),ramp(cols[2]||cols[0]),D.skin[cols[3]||'a']],pal=m.pal.map(c=>c[1]===0&&c[0]>0&&c[0]<5&&c[2]<5?R[c[0]][c[2]]:c),o=new Uint8Array(m.w*m.h*4);
    if(k==='room'&&SOLO==='b')for(let i=0;i<pal.length;i++){const q=REPAINT[pal[i].map(v=>v.toString(16).padStart(2,'0')).join('')];if(q)pal[i]=rgb('#'+q)}
    for(let i=0;i<m.t.length;i++){const c=pal[m.t[i]];o[i*4]=c[0];o[i*4+1]=c[1];o[i*4+2]=c[2];o[i*4+3]=255}
    const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,m.w,m.h,0,gl.RGBA,gl.UNSIGNED_BYTE,o);for(const [a,b] of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);return tex[id]=t};
  return {gl,pose(b){gl.uniformMatrix4fv(U.B,false,b)},begin(w,h,view,bones,bg){if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}gl.viewport(0,0,w,h);gl.clearColor(...bg);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniformMatrix4fv(U.V,false,view);gl.uniformMatrix4fv(U.B,false,bones);gl.uniform2f(U.R,w,h);gl.uniform1i(U.T,0)},
    draw(k,cols,model,lum=1,squeeze=1,hide){const m=mesh(k,hide);gl.uniformMatrix4fv(U.M,false,model);gl.uniform1f(U.A,lum);gl.uniform2f(U.K,squeeze,1);gl.bindTexture(gl.TEXTURE_2D,texture(k,cols));
      const at=(n,s,t,z)=>{gl.bindBuffer(gl.ARRAY_BUFFER,m[n]);gl.vertexAttribPointer(A[n],s,t,z,0,0)};at('p',3,gl.SHORT,true);at('u',2,gl.UNSIGNED_SHORT,true);at('b',1,gl.UNSIGNED_BYTE,false);at('s',1,gl.UNSIGNED_BYTE,true);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.i);gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_SHORT,0)}};
}

// ---------- poses: bone -> [x,y,z] degrees, about its joint ----------
const BN=['hips','spine','neck','head','aR','fR','hR','tR','sR','oR','aL','fL','hL','tL','sL','oL','dL','dR','kL','kR','hood'];
const sin=Math.sin, holding=s=>s.prop.includes('coffee')||s.prop.includes('balloon');
const POSES={
 idle:['차렷',t=>({spine:[sin(t*1.6)*.8,0,0],head:[sin(t*1.6+.6)*1.2,0,sin(t*.5)*7],aL:[0,-3+sin(t*1.6),0],aR:[0,3-sin(t*1.6),0],fL:[-14,0,0],fR:[-10,0,0]})],
 pocket:['짝다리',t=>({hips:[0,2.5,0],spine:[2,-5+sin(t*1.4)*.7,0],head:[-3,7,-8+sin(t*.6)*5],aL:[8,-20,0],fL:[-10,48,0],aR:[8,20,0],fR:[-10,-48,0],tL:[-6,-4,0],sL:[8,0,0],tR:[0,2,0]})],
 wave:['안녕',t=>({head:[0,6,8],spine:[0,2,0],aL:[0,-128,0],fL:[0,-28+sin(t*8)*20,0],aR:[0,6,0],fR:[-12,0,0]})],
 cheer:['만세',t=>({z:Math.abs(sin(t*5))*.05,head:[-8,0,sin(t*5)*4],aL:[0,-150+sin(t*10)*6,0],aR:[0,150-sin(t*10)*6,0],fL:[0,14,0],fR:[0,-14,0],tL:[0,-5,0],tR:[0,5,0]})],
 walk:['걷기',t=>{const a=sin(t*6),b=Math.max(0,sin(t*6+1.2)),c=Math.max(0,-sin(t*6+1.2));return{z:Math.abs(Math.cos(t*6))*.018,spine:[2,0,a*5],head:[0,0,-a*4],aL:[a*26,-4,0],aR:[-a*26,4,0],fL:[-26,0,0],fR:[-26,0,0],tL:[-a*22,0,0],tR:[a*22,0,0],sL:[b*34,0,0],sR:[c*34,0,0]}}],
 dance:['댄스',t=>{const a=sin(t*7),q=Math.abs(sin(t*7));return{z:-q*.03,hips:[0,a*5,a*8],spine:[0,-a*9,0],head:[q*7,a*8,0],aL:[-34,-52-a*30,0],aR:[-34,52-a*30,0],fL:[-74,22,0],fR:[-74,-22,0],tL:[-q*13,-6-a*4,0],tR:[-q*13,6-a*4,0],sL:[q*24,0,0],sR:[q*24,0,0],oL:[-q*10,0,0],oR:[-q*10,0,0]}}]};
const RAD=Math.PI/180;
let door=0; const last={};
const BULK={longpuff:13,puffer:11,fleece:7,coat:7,rain:7,varsity:6,cardi:4};   // thick sleeves push the arms out
function skeleton(P,smooth,w,s){
  const push=BULK[s.outer]||0; if(push){P={...P};for(const [n,d] of [['aL',-1],['aR',1]]){const v=P[n]||[0,0,0];if(Math.abs(v[1])<30)P[n]=[v[0],v[1]+d*Math.max(0,push-Math.abs(v[1])*.4),v[2]]}}
  const out=new Float32Array(NB*16),W=[]; if(holding(s)&&P.aR&&pose!=='cheer'&&pose!=='dance'){P={...P,aR:[4,9,0],fR:[s.prop.includes('coffee')?-72:-18,0,0],hR:[s.prop.includes('coffee')?66:14,0,0]}}
const cur={},L=last[w]; for(const n of BN){const v0=P[n]||[0,0,0],l=smooth&&L?L[n]:v0;cur[n]=v0.map((v,i)=>l[i]+(v-l[i])*(smooth||1))} if(smooth)last[w]=cur;
  cur.kL=cur.tL.map(v=>v*.96); cur.kR=cur.tR.map(v=>v*.96);      // coat tails follow the thighs
  D.bones.forEach(([x,y,z,p],i)=>{let r=cur[BN[i]];if(BN[i]==='dL')r=[0,0,-door*112];if(BN[i]==='dR')r=[0,0,door*112];
    const m=mul(mv(x,y,z),mul(rz(r[2]*RAD),mul(ry(r[1]*RAD),mul(rx(r[0]*RAD),mv(-x,-y,-z)))));W[i]=p<0?m:mul(W[p],m);out.set(W[i],i*16)});
  return out;
}
const REST=(()=>{const o=new Float32Array(NB*16);for(let i=0;i<NB;i++)o.set(I4(),i*16);return o})();

// ---------- what to draw for an outfit ----------
function wear(s,o=who){
  const L=[],h=HAIRS[s.hair],w=C.white,add=(k,sq,hide)=>{const c=colorOf(k,s);L.push([own(k,o),[C[c[0]],C[c[1]],h,o],sq||1,hide])};
  for(const k of ['head.skin','head.neck','head.hair','body'])L.push([own(k,o),[w,w,h,o],1,k==='body'&&s.outer?'upper':'']);
  if(!s.hat||s.hat==='party'||s.hat==='crown')L.push([own('head.tuft',o),[w,w,h,o],1]);
  add('bottom.'+s.bottom);add('top.'+s.top,s.outer?.93:1,s.outer?'arms':'');add('shoes.'+s.shoes);
  if(s.outer)add('outer.'+s.outer);if(s.hat)add('hat.'+s.hat);if(s.eyes)add('eyes.'+s.eyes);for(const p of s.prop)add('prop.'+p,s.outer&&(p==='cross'||p==='pack')?(BULK[s.outer]>10?1.24:1.13):1);
  return L;
}
const view=$('view'), P1=Painter(view), tcv=document.createElement('canvas'), P2=Painter(tcv);
if(!P1){$('msg').textContent='이 브라우저에서는 3D 화면(WebGL)을 열 수 없어요';$('msg').className='on'}

let spin=-.42, vel=0, hop=0, drag=null, t0=performance.now();
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
function frame(now){
  const t=(now-t0)/1000, r=view.getBoundingClientRect(); requestAnimationFrame(frame); if(!P1||r.width<2)return;
  const asp=r.width/r.height, h=Math.min(400,Math.round(r.height/(r.height>700?2.2:1.7))), w=Math.round(h*asp);
  if(!drag){spin+=vel;vel*=.93} if(hop>0)hop=Math.max(0,hop-.045); door+=(1-door)*(still?1:.035);
  const turn=still?0:(1-(1-hop)**2)*Math.PI*2*(hop>0?1:0);
  const dist=(asp<.9?5.4:4.7)*(duo&&asp<.8?1.12:1), vm=mul(persp(.50,asp,.3,30),camera(asp>1.15?-.18:0,.99,dist*(asp<.62?1.25:1),.55));
  const cast=duo?[['a',-.36],['b',.36]]:[[who,0]], pack=cast.map(([o,x])=>{const f=POSES[pose][1](still?0:t+(o==='a'?0:.35)),me=o===who;return{o,B:skeleton(f,.22,o,ALL[o]),M:mul(mv(x,-.05,(f.z||0)+(me?Math.sin(hop*Math.PI)*.10:0)),mul(rz(spin+(me?turn:0)),grow(BUILD[o])))}});
  P1.begin(w,h,vm,skeleton({},0,'room',{prop:[],outer:null}),[1,.87,.62,1]);   // the room stays still while people move
  P1.draw('room',[C.white,C.white],I4(),1.04);
  for(const {o,B,M} of pack){P1.pose(B);for(const [k,c,q,v] of wear(ALL[o],o))P1.draw(k,c,M,1,q,v)}
}
requestAnimationFrame(frame);
view.onpointerdown=e=>{drag=e.clientX;vel=0;view.setPointerCapture(e.pointerId)};
view.onpointermove=e=>{if(drag===null)return;const d=(e.clientX-drag)*.012;spin+=d;vel=d;drag=e.clientX};
view.onpointerup=view.onpointercancel=()=>drag=null;
view.onkeydown=e=>{if(e.key==='ArrowLeft')vel=-.09;else if(e.key==='ArrowRight')vel=.09};

// ---------- thumbnails ----------
const SHOT={top:[0,1.24,.80,-.35],outer:[0,1.16,1.02,-.35],bottom:[0,.54,1.22,-.35],shoes:[0,.10,.52,-.7],hat:[0,1.70,.36,-.4],eyes:[0,1.612,.27,-.35],prop:[0,1.3,1.0,-.35]};
const FIT={'outer.coat':[0,.99,1.2],'prop.phones':[0,1.64,.52],'prop.scarf':[0,1.33,.60],'prop.tie':[0,1.26,.50],'prop.cross':[.06,1.20,.72,-.5],'prop.pack':[0,1.26,.52,2.6],'prop.coffee':[-.245,.83,.24],'prop.balloon':[-.27,1.50,1.35],'hat.party':[0,1.80,.36],'hat.crown':[0,1.755,.27],'bottom.shorts':[0,.80,.72],'shoes.boots':[0,.14,.56],'outer.rain':[0,1.08,1.1],'outer.longpuff':[0,.94,1.3],'shoes.hitop':[0,.12,.54]};
function snap(ctx,key,s,o){ // draws one garment, or a whole outfit, into a 2D canvas
  const cv=ctx.canvas,w=o||who; if(!P2)return; const a=cv.width/cv.height;
  if(key){const q=[...(FIT[key]||SHOT[key.split('.')[0]])],yaw=q[3]??SHOT[key.split('.')[0]][3];const v=mul(persp(.30,a,.1,40),camera(0,q[1],q[2]/.27,.12)),c=colorOf(key);P2.begin(cv.width,cv.height,v,REST,[0,0,0,0]);P2.draw(own(key,w),[C[c[0]],C[c[1]],C.black,w],mul(rz(yaw),mv(-q[0],key==='prop.coffee'?.11:0,0)))}
  else{const v=mul(persp(.30,a,.1,40),camera(0,.93,7.2,.3));P2.begin(cv.width,cv.height,v,REST,[1,.91,.72,1]);for(const [k,c,q,v] of wear(s,w))P2.draw(k,c,mul(rz(-.4),grow(BUILD[w])),1,q,v)}
  ctx.clearRect(0,0,cv.width,cv.height);ctx.drawImage(tcv,0,0);
}

// ---------- closet ----------
const el=(tag,o={},...kids)=>{const n=Object.assign(document.createElement(tag),o);n.append(...kids);return n};
const press=(n,v)=>(n.setAttribute('aria-pressed',v),n);
const on=(c,i)=>c==='prop'?S.prop.includes(i):S[c]===i;
let mt; const say=m=>{$('msg').textContent=m;$('msg').className='on';clearTimeout(mt);mt=setTimeout(()=>$('msg').className='',1800)};
function changed(big){ if(big&&!still)hop=1; draw(); keep(); }
function pick(c,i){
  const cat=CAT.find(k=>k.id===c);
  if(c==='prop'){const had=S.prop.includes(i);S.prop=had?S.prop.filter(x=>x!==i):[...S.prop.filter(x=>!(['coffee','balloon'].includes(i)&&['coffee','balloon'].includes(x))&&!(i==='scarf'&&x==='tie')&&!(i==='tie'&&x==='scarf')&&!(i==='pack'&&x==='cross')&&!(i==='cross'&&x==='pack')),i];if(!had)dyeFor=c+'.'+i;else dyeFor=S.prop.length?c+'.'+S.prop.at(-1):null}
  else if(S[c]===i&&cat.none){S[c]=null;dyeFor=null}
  else{S[c]=i;dyeFor=i?c+'.'+i:null}
  changed(true);
}
function firstDye(){ if(tab==='hair')return null; if(tab==='prop')return S.prop.length?'prop.'+S.prop.at(-1):null; return S[tab]?tab+'.'+S[tab]:null }
function draw(){
  $('tabs').replaceChildren(...CAT.map(c=>{const b=el('button',{textContent:c.name,id:'tab-'+c.id,onclick(){tab=c.id;dyeFor=firstDye();draw();$('rack').scrollTop=0;$('tab-'+c.id).focus()}});b.setAttribute('role','tab');b.setAttribute('aria-selected',c.id===tab);return b}));
  const cat=CAT.find(c=>c.id===tab), R=[];
  if(tab==='hair'){
    for(const k in HAIRS){const cv=el('canvas',{width:96,height:96});const b=press(el('button',{className:'it',onclick(){S.hair=k;changed(true)}},cv,el('span',{textContent:HNAME[k]})),S.hair===k);R.push(b);
      if(P2){const s={...S,hair:k,hat:null,prop:[]};P2.begin(96,96,mul(persp(.30,1,.1,40),camera(0,1.62,1.75,.05)),REST,[0,0,0,0]);for(const [m,c,q,v] of wear(s))P2.draw(m,c,rz(-.4),1,q,v);cv.getContext('2d').drawImage(tcv,0,0)}}
  } else {
    if(cat.none)R.push(press(el('button',{className:'it',onclick(){S[tab]=null;dyeFor=null;changed(true)}},el('span',{className:'none'}),el('span',{textContent:'안 입기'})),!S[tab]));
    if(cat.none&&(tab==='hat'||tab==='eyes'))R[0].lastChild.textContent='안 쓰기';
    for(const [i,name] of cat.items){const cv=el('canvas',{width:96,height:96});snap(cv.getContext('2d'),tab+'.'+i);R.push(press(el('button',{className:'it',id:'it-'+tab+'-'+i,onclick(){pick(tab,i)}},cv,el('span',{textContent:name})),on(tab,i)))}
  }
  const foc=document.activeElement?.id, y=$('rack').scrollTop; $('rack').replaceChildren(...R); $('rack').scrollTop=y; if(foc&&foc.startsWith('it-'))$(foc)?.focus();
  const rows=[]; if(dyeFor){const [c,i]=dyeFor.split('.'),now=colorOf(dyeFor);
    const two=MESH[dyeFor].pal.some(p=>p[0]===2&&p[1]===0&&p[2]<5);
    ['색상',two?'포인트':null].forEach((lab,n)=>lab&&rows.push(el('div',{},el('span',{textContent:lab}),...[...(n===0&&['denim','wine'].includes(item(c,i)[2])?[item(c,i)[2]]:[]),...DYE].map(k=>{const b=press(el('button',{className:'sw',title:NAMES[k],onclick(){const v=[...colorOf(dyeFor)];v[n]=k;S.c={...S.c,[dyeFor]:v};changed(false)}}),now[n]===k);b.style.background=C[k];b.setAttribute('aria-label',`${item(c,i)[1]} ${lab} ${NAMES[k]}`);return b}))));
  } else rows.push(el('div',{},tab==='hair'?'머리색을 골라 보세요':'옷을 고르면 여기서 색을 바꿀 수 있어요'));
  $('dye').replaceChildren(...rows); drawSlots();
}
function drawSlots(){
  const keepBtn=el('button',{className:'b',textContent:'코디 저장',onclick(){if(slots.length>=8)slots.shift();slots.push({w:who,s:JSON.parse(JSON.stringify(S))});say('코디를 저장했어요');keep();drawSlots();$('save').scrollLeft=9999}});
  $('save').replaceChildren(keepBtn,...slots.map(({w,s},n)=>{const cv=el('canvas',{width:58,height:70});snap(cv.getContext('2d'),null,s,w);const b=el('button',{className:'slot',onclick(){who=w;put(JSON.parse(JSON.stringify(s)));drawWho();dyeFor=firstDye();changed(true)}},cv);b.setAttribute('aria-label',`저장한 코디 ${n+1} 입기`);return b}),...(slots.length?[el('button',{className:'b',textContent:'비우기',onclick(){slots=[];keep();drawSlots()}})]:[]));
}
const rnd=a=>a[Math.floor(Math.random()*a.length)];
function randomLook(){
  const s=base(); s.hair=Math.random()<.6?S.hair:rnd(Object.keys(HAIRS));
  for(const c of CAT){if(!c.items||c.id==='prop')continue;s[c.id]=c.none&&Math.random()<(c.id==='eyes'?.15:.45)?null:rnd(c.items)[0]}
  if(Math.random()<.6)s.prop=[rnd(CAT.find(c=>c.id==='prop').items)[0]];
  for(const c of ['top','outer','bottom','shoes','hat'])if(s[c]&&Math.random()<.6){const k=c+'.'+s[c];s.c[k]=[rnd(DYE),colorOf(k,s)[1]]}
  put(s);dyeFor=firstDye();changed(true);
}
$('sets').append(el('button',{className:'b go',textContent:'랜덤',onclick:randomLook}),...LOOKS.map(([n,l],i)=>el('button',{className:'b look',textContent:n,onclick(){put({...base(),...(l?{outer:null,hair:S.hair,...JSON.parse(JSON.stringify(l))}:{})});dyeFor=firstDye();changed(true)}})));
const drawPoses=()=>{$('poses').replaceChildren(...Object.entries(POSES).map(([k,[n]])=>press(el('button',{className:'b',id:'pose-'+k,textContent:n,onclick(){pose=k;drawPoses();$('pose-'+k).focus();keep()}}),pose===k)),...(saver?[el('button',{className:'b go',textContent:'찰칵',onclick:shoot})]:[]))};
const drawWho=()=>SOLO?($('who').hidden=true):$('who').replaceChildren(...Object.entries(WHO).map(([k,n])=>press(el('button',{className:'b',id:'who-'+k,textContent:n,onclick(){who=k;S=ALL[k];dyeFor=firstDye();drawWho();$('who-'+k).focus();changed(true)}}),who===k)),press(el('button',{className:'b',id:'who-duo',textContent:'둘이 같이',onclick(){duo=!duo;drawWho();$('who-duo').focus();keep()}}),duo));
let saver=null;
async function shoot(){
  const k=3,c=el('canvas',{width:view.width*k,height:view.height*k}),x=c.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(view,0,0,c.width,c.height);
  try{const data=await new Promise(r=>c.toBlob(r,'image/png'));await saver.save({filename:'today-outfit.png',data});say('사진을 저장했어요')}catch(e){say('사진을 저장하지 못했어요')}
}
window.claude?.use?.('downloads').then(d=>{if(d){saver=d;drawPoses()}}).catch(()=>{});

// ---------- remember, in this browser only ----------
const KEY=SOLO?'closet-'+SOLO:'closet-v1';
const state=()=>({ALL,who,duo,slots,pose,tab});
function keep(){try{localStorage.setItem(KEY,JSON.stringify(state()))}catch(e){} try{window.claude?.hot?.snapshot?.(state)}catch(e){}}
function start(d){
  let q=d&&(d.ALL||d.S)?d:null; if(!q)try{q=JSON.parse(localStorage.getItem(KEY))}catch(e){}
  const ok=s=>s&&item('top',s.top)&&item('bottom',s.bottom)&&item('shoes',s.shoes);
  try{if(q){const from=q.ALL||{a:q.S}; for(const k in WHO)if(ok(from[k]))ALL[k]={...base(k),...from[k]}; // q.S: saves from before there were two wearers
    who=SOLO||(WHO[q.who]?q.who:q.ALL?'b':'a');duo=!SOLO&&!!q.duo;slots=(q.slots||[]).map(x=>x.s?x:{w:'a',s:x}).filter(x=>ok(x.s));pose=POSES[q.pose]?q.pose:'idle';tab=CAT.some(c=>c.id===q.tab)?q.tab:'top'}}catch(e){}
  S=ALL[who];drawWho();
  dyeFor=firstDye();drawPoses();draw();
}
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});
}
