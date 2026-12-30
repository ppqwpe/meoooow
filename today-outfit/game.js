'use strict';
{
// ---------- catalogue ----------
const C = {white:'#e9e8e2',black:'#34343e',gray:'#8d929e',red:'#cf3b40',orange:'#e8752a',yellow:'#efbf3c',green:'#4f9358',teal:'#1f9294',blue:'#3f6bb8',navy:'#33416f',sky:'#86bfe6',pink:'#f097af',purple:'#8562b5',brown:'#8a5a38',beige:'#d8bd92',cream:'#efe4d0',denim:'#46659c',wine:'#8a3230'};
const NAMES = {white:'흰색',black:'검정',gray:'회색',red:'빨강',orange:'주황',yellow:'노랑',green:'초록',teal:'청록',blue:'파랑',navy:'남색',sky:'하늘',pink:'분홍',purple:'보라',brown:'갈색',beige:'베이지',cream:'크림',denim:'청',wine:'버건디'};
const DYE = ['white','black','gray','red','orange','yellow','green','teal','blue','navy','sky','pink','purple','brown','beige','cream'];
// [id, name, main colour, accent colour]
const CAT = [
 {id:'look',name:'코디'},
 {id:'top',name:'상의',items:[['tee','반팔 티','white','black'],['stripe','스트라이프 티','white','navy'],['hoodie','후드티','gray','white'],['check','체크 셔츠','red','yellow'],['knit','꽈배기 니트','beige','brown'],['jersey','축구 유니폼','blue','white'],['hawaii','하와이안 셔츠','teal','pink'],['sweat','외계인 맨투맨','purple','green'],['toast','식빵 공룡 티','sky','white'],['octo','구름 문어 티','navy','white'],['owl','선인장 부엉이 티','orange','white'],['yam','우주 고구마 티','black','white'],['monhood','문어 빅프린트 후드','black','white'],['ramen','라면 거북이 빅티','teal','white'],['nordic','버건디 니트','wine','white'],['kitty','고양이 티','pink','white'],['snowman','눈사람 니트','sky','navy'],['heart','하트 니트','white','red'],['ribbon','리본 블라우스','white','red']]},
 {id:'outer',name:'겉옷',none:1,items:[['puffer','숏패딩','teal','black'],['longpuff','롱패딩','black','white'],['fleece','뽀글이','beige','brown'],['varsity','야구점퍼','navy','beige'],['cardi','가디건','green','beige'],['coat','롱코트','brown','black'],['rain','노란 우비','yellow','white']]},
 {id:'bottom',name:'하의',items:[['jeans','청바지','denim','white'],['baggy','배기 바지','orange','white'],['wide','와이드 청바지','denim','white'],['jogger','조거 팬츠','gray','white'],['shorts','반바지','beige','white'],['cargo','카고 바지','green','white'],['slacks','슬랙스','black','white'],['track','트레이닝 바지','navy','white'],['pajama','잠옷 바지','sky','white'],['pleats','체크 주름치마','red','navy'],['denimskirt','청치마','denim','white'],['tennis','테니스 스커트','white','navy'],['mini','청 미니스커트','denim','white'],['frill','프릴 미니스커트','pink','white'],['overall','멜빵바지','denim','white']]},
 {id:'shoes',name:'신발',items:[['sneakers','스니커즈','black','white'],['chunky','청키 운동화','orange','yellow'],['hitop','하이탑','red','white'],['boots','워커','brown','black'],['slides','삼선 슬리퍼','navy','white'],['loafers','로퍼','brown','black'],['bunny','토끼 슬리퍼','pink','white'],['mary','메리제인','black','white'],['ugg','어그부츠','beige','white']]},
 {id:'hat',name:'모자',none:1,items:[['beanie','비니','red','white'],['cap','볼캡','blue','white'],['bucket','버킷햇','beige','white'],['trapper','귀달이 모자','brown','beige'],['frog','개구리 모자','green','white'],['party','고깔모자','pink','yellow'],['crown','왕관','red','yellow'],['wrap','머플러 두르기','cream','white'],['catb','고양이 비니','black','pink'],['beret','베레모','red','white'],['muffs','귀마개','white','pink']]},
 {id:'eyes',name:'안경',none:1,items:[['horn','검정 뿔테','black','pink'],['wire','은테','gray','pink'],['sun','선글라스','black','pink'],['heart','하트 안경','red','pink']]},
 {id:'prop',name:'소품',multi:1,items:[['phones','헤드폰','black','red'],['scarf','목도리','red','white'],['tie','넥타이','navy','yellow'],['cross','크로스백','brown','black'],['pack','백팩','yellow','brown'],['coffee','커피','brown','white'],['balloon','풍선','red','white'],['knitscarf','니트 목도리','cream','white'],['digi','똑딱이 카메라','pink','red'],['clip','별 머리핀','yellow','white'],['bagh','하트 가방','red','black'],['socks','니삭스','white','navy']]},
 {id:'hair',name:'머리색'}];
const HAIRS = {black:'#2d2523',cocoa:'#4c3129',choco:'#62402f',brown:'#6b412a',blond:'#dcae58',red:'#b84a2c',pink:'#ee8fae',blue:'#4a78c8',green:'#5fa566',silver:'#b9bdc9'};
const HNAME = {black:'흑발',cocoa:'흑갈색',choco:'초코',brown:'갈색',blond:'금발',red:'빨강',pink:'분홍',blue:'파랑',green:'초록',silver:'은발'};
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
 ['파티',{top:'sweat',bottom:'track',shoes:'sneakers',hat:'party',eyes:'heart',prop:['balloon']}],
 ['첫눈',{top:'heart',outer:'longpuff',bottom:'wide',shoes:'ugg',hat:'wrap',prop:['digi']}],
 ['동네 산책',{top:'kitty',outer:'fleece',bottom:'jogger',shoes:'ugg',hat:'catb',prop:['bagh'],c:{'outer.fleece':['white','pink']}}],
 ['데이트',{top:'ribbon',outer:'cardi',bottom:'frill',shoes:'mary',hat:'beret',prop:['bagh'],c:{'outer.cardi':['white','pink']}}],
 ['테니스',{top:'heart',bottom:'tennis',shoes:'sneakers',hat:'cap',prop:['socks'],c:{'top.heart':['sky','white'],'shoes.sneakers':['white','navy'],'hat.cap':['white','navy']}}],
 ['청 미니',{top:'stripe',outer:'puffer',bottom:'mini',shoes:'ugg',prop:['digi','clip'],c:{'outer.puffer':['cream','brown']}}],
 ['멜빵',{top:'stripe',bottom:'overall',shoes:'sneakers',prop:['clip','digi'],c:{'shoes.sneakers':['red','white']}}],
 ['눈사람',{top:'snowman',bottom:'pleats',shoes:'ugg',hat:'muffs',prop:['knitscarf'],c:{'bottom.pleats':['navy','red']}}],
 ['집콕',{top:'octo',outer:'cardi',bottom:'pajama',shoes:'bunny',prop:['clip'],c:{'top.octo':['purple','white'],'bottom.pajama':['pink','white'],'outer.cardi':['beige','white']}}]];
// each character also has a page of their own (glasses/, puffer/) with their own closet, looks and room
const SOLO = document.documentElement.dataset.who || null;
const CLOSETS = {
 a:{top:'tee stripe hoodie check knit jersey hawaii sweat',outer:'varsity cardi coat rain',bottom:'jeans shorts cargo slacks track pajama',shoes:'sneakers boots slides loafers bunny',hat:'beanie cap bucket frog party crown',eyes:'horn sun heart',prop:'scarf tie cross pack coffee balloon',looks:'기본 출근 캠퍼스 휴가 겨울 잠옷 파티'},
 b:{top:'tee ramen toast octo owl yam monhood nordic hoodie stripe',outer:'puffer longpuff fleece varsity',bottom:'baggy wide jogger cargo track',shoes:'chunky hitop sneakers boots slides',hat:'beanie trapper cap bucket',eyes:'wire sun heart',prop:'phones scarf cross pack coffee balloon',looks:'기본 스트릿 한파 몬스터 니트 뽀글이'},
 c:{top:'tee kitty snowman heart ribbon stripe hoodie octo toast',outer:'puffer longpuff fleece cardi coat',bottom:'wide tennis mini frill pleats denimskirt overall jogger pajama',shoes:'sneakers mary ugg chunky bunny',hat:'wrap catb beret muffs cap frog beanie',eyes:'heart sun wire',prop:'knitscarf digi clip bagh socks coffee balloon',looks:'기본 첫눈 동네_산책 데이트 테니스 청_미니 멜빵 눈사람 집콕'}}, CLOSET = CLOSETS[SOLO];
if (CLOSET) for (const c of CAT) if (c.items) { const w=CLOSET[c.id].split(' '); c.items=w.map(i=>c.items.find(k=>k[0]===i)); }
const item = (c,i) => CAT.find(k=>k.id===c).items.find(k=>k[0]===i);
const $ = i => document.getElementById(i);
// the wearers: their own head, hats and glasses; every other garment is shared
const WHO = {a:'뿔테',b:'은테',c:'단발'};
const HOME = {a:{top:'tee',bottom:'jeans',shoes:'sneakers',eyes:'horn',hair:'black'},b:{top:'tee',outer:'puffer',bottom:'baggy',shoes:'chunky',eyes:'wire',hair:'cocoa'},c:{top:'tee',outer:'puffer',bottom:'wide',shoes:'sneakers',hair:'choco',prop:['knitscarf'],c:{'outer.puffer':['black','black']}}};
const LOOKS = CLOSET ? CLOSET.looks.split(' ').map(n=>ALL_LOOKS.find(l=>l[0]===n.replace('_',' '))) : ALL_LOOKS;
const base = (w=who) => ({top:'tee',outer:null,bottom:'jeans',shoes:'sneakers',hat:null,eyes:null,prop:[],hair:'black',c:{},...JSON.parse(JSON.stringify(HOME[w]))});
let who = SOLO||'b', duo = false; const ALL = {a:base('a'),b:base('b'),c:base('c')};
const put = s => { S = ALL[who] = s; };
let S = ALL[who], tab = 'top', dyeFor = 'top.tee', pose = 'idle', slots = [];
const colorOf = (key,s=S) => { const [c,i]=key.split('.'), it=item(c,i); return s.c[key]||[it[2],it[3]]; };

// ---------- palettes: five-step ramps, shadows lean blue, lights lean warm ----------
const rgb = h => [1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const ramp = h => { const c=rgb(h); return [.40,.60,.80,1,1.20].map((m,k)=>c.map((v,i)=>Math.max(0,Math.min(255,Math.round(v*m+[[-4,-4,10],[-2,-2,8],[0,0,3],[0,0,0],[8,6,-2]][k][i]+(m>1?14:0)))))); };
// her locks carry a brighter, drawn-on shine
const hairRamp = c => { const r=ramp(c[2]||c[0]); if(c[3]==='c'){r[4]=r[3].map((v,i)=>Math.round(v+([255,238,222][i]-v)*.42));r[1]=r[1].map(v=>Math.round(v*.86))} return r; };
const bytes = (b,T) => { const s=atob(b),u=new Uint8Array(s.length); for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i); return new T(u.buffer); };
const D = window.DRESS, MESH = {};
for (const k in D.mesh) { const m=D.mesh[k]; MESH[k]={w:m.w,h:m.h,pal:m.pal,p:bytes(m.p,Int16Array),u:bytes(m.u,Uint16Array),b:bytes(m.b,Uint8Array),s:bytes(m.s,Uint8Array),i:bytes(m.i,Uint16Array),t:m.t[0]==='@'?null:bytes(m.t,Uint8Array),ref:m.t.slice(1)}; }
for (const k in MESH) if(!MESH[k].t) MESH[k].t=MESH[MESH[k].ref].t;
const own = (k,w) => MESH[w+'.'+k]?w+'.'+k:k;
const NB = D.bones.length;
// the other rooms: mint wall with orange curtains, lilac wall with leaf-green curtains
const REPAINT = {b:{ffe9b8:'c9e8df',ffdf9f:'b2dcd2',ffd0d8:'f7b27a','8c3a58':'8e3614','b9587a':'b8501a',e0809c:'e0702a',f5a8bb:'f29048','8a1e2c':'0c5a62',ba2c38:'14787e',dc4a4c:'1f9294',f07c72:'5cbcb8'},c:{ffe9b8:'ebe3f8',ffdf9f:'dccff2',ffd0d8:'fff0a8','8c3a58':'3f6b3a','b9587a':'5f9450',e0809c:'86bd6c',f5a8bb:'b8de92','8a1e2c':'5a3f92',ba2c38:'7a5cb8',dc4a4c:'9c7fd6',f07c72:'c3aef0'}};
const BUILD = {a:[1.045,1,.985],b:[.955,.97,1.02],c:[.84,.88,.86]};   // broad / slim / small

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
const FS=`precision highp float;uniform sampler2D T;uniform float A,F;varying vec2 v;varying float l;
float d2(vec2 a){a=floor(a);return fract(a.x*.5+a.y*a.y*.75);}
void main(){vec3 c=texture2D(T,v).rgb*l*A;float g=dot(c,vec3(.3,.59,.11));
if(F>.5){if(F<1.5)c=vec3(g*1.08);else if(F<2.5)c=pow(c,vec3(.9))*vec3(1.1,1.,.82)+vec3(.04,.02,.03);else if(F<3.5)c=mix(c,vec3(1.,.74,.82),.24)*1.06;else if(F<4.5)c=c*vec3(.84,.98,1.14)+vec3(.0,.01,.04);else c=mix(vec3(.10,.22,.12),vec3(.72,.84,.36),floor(clamp(g,0.,.999)*4.)/3.);}
float d=d2(gl_FragCoord.xy*.5)*.25+d2(gl_FragCoord.xy);c=floor(c*31.+d*.9+.05)/31.;gl_FragColor=vec4(c,1.);}`;
function Painter(cv){
  const gl=cv.getContext('webgl',{antialias:false,alpha:true,preserveDrawingBuffer:true}); if(!gl) return null;
  const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));return o};
  const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);gl.useProgram(pr);
  const A={},U={};for(const n of 'pubs')A[n]=gl.getAttribLocation(pr,n);for(const n of ['B','V','M','R','T','A','K','F'])U[n]=gl.getUniformLocation(pr,n);
  for(const n in A)gl.enableVertexAttribArray(A[n]);gl.enable(gl.DEPTH_TEST);
  const buf={},tex={};
  const vb=(d,t)=>{const o=gl.createBuffer();gl.bindBuffer(t||gl.ARRAY_BUFFER,o);gl.bufferData(t||gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);return o};
  const HIDE={arms:[4,5,6,10,11,12,20],upper:[4,10],legs:[7,8,13,14],both:[4,10,7,8,13,14]};   // 7,8,13,14: bare legs, under trousers   // bones whose triangles are left out under outerwear
  const mesh=(k,v)=>buf[k+(v||'')]||(m=>{let ix=m.i;if(v){const o=[];for(let i=0;i<ix.length;i+=3)if(!HIDE[v].includes(m.b[ix[i]])&&!HIDE[v].includes(m.b[ix[i+1]])&&!HIDE[v].includes(m.b[ix[i+2]]))o.push(ix[i],ix[i+1],ix[i+2]);ix=new Uint16Array(o)}return buf[k+(v||'')]={p:vb(m.p),u:vb(m.u),b:vb(m.b),s:vb(m.s),i:vb(ix,gl.ELEMENT_ARRAY_BUFFER),n:ix.length}})(MESH[k]);
  const texture=(k,cols)=>{const face=cols[4]&&k.endsWith('head.skin')?D.face[cols[3]||'a'][cols[4]]:null,id=k+'|'+cols.slice(0,4).join()+(face?cols[4]:'');if(tex[id])return tex[id];const m=MESH[k],R=[0,ramp(cols[0]),ramp(cols[1]),hairRamp(cols),D.skin[cols[3]||'a']],pal=m.pal.map(c=>c[1]===0&&c[0]>0&&c[0]<5&&c[2]<5?R[c[0]][c[2]]:c),o=new Uint8Array(m.w*m.h*4);
    if(k==='room'&&REPAINT[SOLO])for(let i=0;i<pal.length;i++){const q=REPAINT[SOLO][pal[i].map(v=>v.toString(16).padStart(2,'0')).join('')];if(q)pal[i]=rgb('#'+q)}
    for(let i=0;i<m.t.length;i++){const c=pal[m.t[i]];o[i*4]=c[0];o[i*4+1]=c[1];o[i*4+2]=c[2];o[i*4+3]=255}
    if(face){face.b??=bytes(face.t,Uint8Array);const fp=face.pal.map(c=>c[1]===0&&c[0]>0&&c[0]<5&&c[2]<5?R[c[0]][c[2]]:c);for(let y=0;y<face.h;y++)for(let x=0;x<face.w;x++){const c=fp[face.b[y*face.w+x]],q=(y*m.w+x)*4;o[q]=c[0];o[q+1]=c[1];o[q+2]=c[2]}}
    const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,m.w,m.h,0,gl.RGBA,gl.UNSIGNED_BYTE,o);for(const [a,b] of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);return tex[id]=t};
  return {gl,pose(b){gl.uniformMatrix4fv(U.B,false,b)},begin(w,h,view,bones,bg){if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}gl.viewport(0,0,w,h);gl.clearColor(...bg);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniformMatrix4fv(U.V,false,view);gl.uniformMatrix4fv(U.B,false,bones);gl.uniform2f(U.R,w,h);gl.uniform1i(U.T,0);gl.uniform1f(U.F,0)},filter(n){gl.uniform1f(U.F,n)},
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
  const push=BULK[s.outer]||0; if(push&&!P.pin){P={...P};for(const [n,d] of [['aL',-1],['aR',1]]){const v=P[n]||[0,0,0];if(Math.abs(v[1])<30)P[n]=[v[0],v[1]+d*Math.max(0,push-Math.abs(v[1])*.4),v[2]]}}
  const out=new Float32Array(NB*16),W=[]; if(holding(s)&&P.aR&&pose!=='cheer'&&pose!=='dance'){P={...P,aR:[4,9,0],fR:[s.prop.includes('coffee')?-72:-18,0,0],hR:[s.prop.includes('coffee')?66:14,0,0]}}
const cur={},L=last[w]; for(const n of BN){const v0=P[n]||[0,0,0],l=smooth&&L?L[n]:v0;cur[n]=v0.map((v,i)=>l[i]+(v-l[i])*(smooth||1))} if(smooth)last[w]=cur;
  cur.kL=cur.tL.map(v=>v*.96); cur.kR=cur.tR.map(v=>v*.96);      // coat tails follow the thighs
  D.bones.forEach(([x,y,z,p],i)=>{let r=cur[BN[i]];if(BN[i]==='dL')r=[0,0,-door*112];if(BN[i]==='dR')r=[0,0,door*112];
    const m=mul(mv(x,y,z),mul(rz(r[2]*RAD),mul(ry(r[1]*RAD),mul(rx(r[0]*RAD),mv(-x,-y,-z)))));W[i]=p<0?m:mul(W[p],m);out.set(W[i],i*16)});
  return out;
}
const REST=(()=>{const o=new Float32Array(NB*16);for(let i=0;i<NB;i++)o.set(I4(),i*16);return o})();

// ---------- what to draw for an outfit ----------
const BARE=['shorts','pleats','denimskirt','tennis','mini','frill'];
function wear(s,o=who,face=''){
  const L=[],h=HAIRS[s.hair],w=C.white,add=(k,sq,hide)=>{const c=colorOf(k,s);L.push([own(k,o),[C[c[0]],C[c[1]],h,o],sq||1,hide])};
  for(const k of ['head.skin','head.neck','head.hair','body'])L.push([own(k,o),[w,w,h,o,face],1,k==='body'?(BARE.includes(s.bottom)?(s.outer?'upper':''):s.outer?'both':'legs'):'']);
  if(!s.hat||s.hat==='party'||s.hat==='crown')L.push([own('head.tuft',o),[w,w,h,o],1]);
  add('bottom.'+s.bottom,s.bottom==='overall'&&s.outer?.95:1);add('top.'+s.top,s.outer?.93:s.bottom==='overall'?.95:1,s.outer?'arms':'');add('shoes.'+s.shoes);
  if(s.outer)add('outer.'+s.outer);if(s.hat)add('hat.'+s.hat);if(s.eyes)add('eyes.'+s.eyes);for(const p of s.prop)add('prop.'+p,s.outer&&['cross','pack','knitscarf','digi','bagh'].includes(p)?(BULK[s.outer]>10?1.24:1.13):1);
  return L;
}
// the town game (town/) borrows everything above: catalogue, renderer, skeleton, outfits
if(window.TOWN){window.TOWN({C,CAT,HAIRS,ALL_LOOKS,CLOSETS,HOME,BUILD,WHO,mul,I4,mv,grow,rx,rz,Painter,POSES,skeleton,wear,base})}else{
const view=$('view'), P1=Painter(view), tcv=document.createElement('canvas'), P2=Painter(tcv);
if(!P1){$('msg').textContent='이 브라우저에서는 3D 화면(WebGL)을 열 수 없어요';$('msg').className='on'}

let spin=-.42, vel=0, hop=0, drag=null, t0=performance.now();
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const touch=matchMedia('(pointer:coarse)').matches, compact=matchMedia('(max-width:800px),(max-height:520px)');
let lastDraw=0;
function frame(now){
  requestAnimationFrame(frame); if(touch&&now-lastDraw<30)return; // phones run at 30 fps: cooler hands, same look
  lastDraw=now; const t=(now-t0)/1000, r=view.getBoundingClientRect(), ease=touch?.38:.22; if(!P1||r.width<2||document.hidden)return;
  const asp=r.width/r.height, small=compact.matches&&!cam.on;
  if(!drag){spin+=vel;vel*=touch?.87:.93} if(hop>0)hop=Math.max(0,hop-(touch?.09:.045)); door+=(1-door)*(still?1:touch?.07:.035);
  if(cam.on)return selfie(t,r,asp,ease);
  const h=Math.min(400,Math.round(r.height/(r.height>700?2.2:small?1.5:1.7))), w=Math.round(h*asp);
  const turn=still?0:(1-(1-hop)**2)*Math.PI*2*(hop>0?1:0);
  const kid=who==='c'&&!duo, dist=(asp<.9?5.4:small?5.0:4.7)*(duo?asp<1.2&&small?1.55:asp<1?1.42:1.1:kid?.92:1), vm=mul(persp(.50,asp,.3,30),camera(asp>1.15&&!small?-.18:duo&&small?-.03:0,small?(kid?.72:.80):kid?.88:.99,dist*(asp<.62?1.25:1),.55));
  const cast=duo?[['a',-.66],['c',0],['b',.66]]:[[who,0]], pack=cast.map(([o,x],n)=>{const f=POSES[pose][1](still?0:t+n*.3),me=o===who;return{o,B:skeleton(f,ease,o,ALL[o]),M:mul(mv(x,duo&&o==='c'?-.22:-.05,(f.z||0)+(me?Math.sin(hop*Math.PI)*.10:0)),mul(rz(spin+(me?turn:0)),grow(BUILD[o])))}});
  P1.begin(w,h,vm,skeleton({},0,'room',{prop:[],outer:null}),[1,.87,.62,1]);   // the room stays still while people move
  P1.draw('room',[C.white,C.white],I4(),1.04);
  for(const {o,B,M} of pack){P1.pose(B);for(const [k,c,q,v] of wear(ALL[o],o))P1.draw(k,c,M,1,q,v)}
}

// ---------- selfie camera ----------
const cam={on:false,mode:'one',face:'',shot:'front',bg:'room',fil:0,deco:'none',menu:'face',busy:false};
const FACE={'':'기본',happy:'활짝',wink:'윙크',kiss:'뽀뽀',wow:'깜짝',love:'반함'};
const FIL=['원본','흑백','필름','분홍','시원','게임기'];
const DECO={none:'없음',snow:'눈',heart:'하트',star:'반짝',petal:'꽃잎',ears:'토끼 귀',date:'날짜'};
const BGS={room:'내 방',sunset:'노을',night:'별밤',dots:'땡땡이',check:'체크',mint:'민트',snow:'눈 오는 날'};
// name, camera [height, distance, lift, field of view], pose
const SHOTS={
 front:['정면',[1.565,1.12,.06,.78],t=>({head:[-1,5+sin(t*1.1)*1.5,-4],spine:[0,3,0],aL:[-86,-16,0],fL:[-10,0,0],aR:[0,8,0],fR:[-14,0,0]})],
 high:['위에서',[1.53,1.02,.50,.78],t=>({head:[-20,8+sin(t*1.1)*1.5,-5],spine:[-3,3,0],aL:[-112,36,0],fL:[-6,8,0],aR:[0,8,0],fR:[-14,0,0]})],
 low:['아래서',[1.60,1.05,-.34,.78],t=>({head:[9,-5+sin(t*1.1)*1.5,3],spine:[2,-2,0],aL:[-58,-18,0],fL:[-10,0,0],aR:[0,8,0],fR:[-14,0,0]})],
 hi:['손인사',[1.55,1.55,.06,.70],t=>({head:[0,8,6],spine:[0,2,0],aL:[0,-9,0],fL:[-14,0,0],pin:1,aR:[-38,20,3],fR:[-98,3+sin(t*7)*7,5],hR:[-19,15,-2]})],
 flower:['꽃받침',[1.54,1.10,.10,.74],t=>({head:[-4,sin(t*1.6)*6,0],pin:1,aR:[-32,15,14],fR:[-116,15,15],hR:[-34,6,2],aL:[-32,-15,-14],fL:[-116,-15,-15],hL:[-34,-6,-2]})],
 mirror:['거울샷',[1.18,2.75,.10,.62],t=>({head:[6,4+sin(t*1.1),6],hips:[0,3,0],spine:[0,-5,0],aR:[-34,20,0],fR:[-108,-26,0],hR:[-8,0,0],aL:[6,-18,0],fL:[-10,42,0],tL:[-6,-4,0],sL:[8,0,0]})]};
const filt=c=>{let [r,g,b]=c.map(v=>v/255);const y=r*.3+g*.59+b*.11,f=cam.fil;
  if(f===1)r=g=b=y*1.08;else if(f===2){r=r**.9*1.1+.04;g=g**.9+.02;b=b**.9*.82+.03}else if(f===3){r=(r*.76+.24)*1.06;g=(g*.76+.178)*1.06;b=(b*.76+.197)*1.06}else if(f===4){r*=.84;g=g*.98+.01;b=b*1.14+.04}else if(f===5){const q=Math.floor(Math.min(y,.999)*4)/3;r=.10+.62*q;g=.22+.62*q;b=.12+.24*q}
  return [r,g,b].map(v=>Math.max(0,Math.min(255,Math.round(v*255))))};
const BAY=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
function backdrop(g,w,h){ // painted behind the figure when the room is off
  const im=g.createImageData(w,h),u=Math.round(h/20),hash=(x,y)=>{const s=sin(x*127.1+y*311.7)*43758.5;return s-Math.floor(s)};
  const mix=(L,p)=>{const i=Math.min(L.length-2,Math.floor(p*(L.length-1))),f=p*(L.length-1)-i;return L[i].map((v,k)=>v+(L[i+1][k]-v)*f)};
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){let c;const d=(BAY[(y%4)*4+x%4]/16-.5)/9,p=Math.max(0,Math.min(1,y/h+d));
    if(cam.bg==='sunset'){c=mix([[92,70,150],[232,110,132],[255,176,104],[255,222,146]],Math.floor(p*9)/9);if(Math.hypot(x-w*.74,y-h*.52)<h*.13&&!(y>h*.52&&y%6<2))c=[255,240,190];if(y>h*.80+sin(x*.09)*5+sin(x*.031)*7)c=[70,52,104]}
    else if(cam.bg==='night'){c=mix([[18,20,58],[38,40,102],[84,70,150]],Math.floor(p*8)/8);const a=Math.floor(x/9),b=Math.floor(y/9);if(hash(a,b)>.80){const q=Math.floor(hash(b,a)*7)+1;if(x%9===q&&y%9===4||hash(a+3,b)>.75&&(x%9===q&&Math.abs(y%9-4)<2||y%9===4&&Math.abs(x%9-q)<2))c=[255,244,196]}const m=Math.hypot(x-w*.2,y-h*.17);if(m<h*.085&&Math.hypot(x-w*.2-h*.04,y-h*.155)>h*.072)c=[255,236,160]}
    else if(cam.bg==='snow'){c=mix([[64,96,160],[104,142,200],[168,196,232],[214,226,242]],Math.floor(p*9)/9);const hill=h*.70+sin(x*.03+1)*9+sin(x*.011)*12;
      for(let q=0;q<7;q++){const X=w*(q*.17-.02),H=h*(.20+.07*(q*5%3)),y0=h*.74-H,f=(y-y0)/H;if(f>0&&f<1){const s=f*3%1,hw=H*.30*(f*.55+s*.42);if(Math.abs(x-X)<hw)c=s<.34||hash(x>>2,y>>2)>.9?[236,242,250]:x<X?[52,92,98]:[36,70,84]}}
      if(y>hill)c=y<hill+5?[250,252,255]:mix([[232,240,250],[198,214,238]],Math.min(1,(y-hill)/(h*.3)));if(hash(x>>1,y>>1)>.988)c=[255,255,255]}
    else if(cam.bg==='dots'){const q=u*2.4,o=Math.floor(y/q)%2*q/2,X=(x+o)%q-q/2,Y=y%q-q/2;c=Math.hypot(X,Y)<u*.52?[255,246,223]:[255,150,176]}
    else if(cam.bg==='check'){const q=u*1.5;c=(Math.floor(x/q)+Math.floor(y/q))%2?[255,217,120]:[255,246,223]}
    else c=mix([[176,226,214],[214,242,232]],Math.floor(p*6)/6);
    c=filt(c);const i=(y*w+x)*4;im.data[i]=c[0];im.data[i+1]=c[1];im.data[i+2]=c[2];im.data[i+3]=255}
  g.putImageData(im,0,0);
}
const SPR={heart:['.XX.XX.','XXXXXXX','XXXXXXX','.XXXXX.','..XXX..','...X...'],star:['...X...','...X...','..XXX..','XXXXXXX','..XXX..','...X...','...X...'],petal:['.XX.','XXXX','XXX.','.X..']};
const DIG={0:'111101101101111',1:'010110010010111',2:'111001111100111',3:'111001111001111',4:'101101111001001',5:'111100111001111',6:'111100111101111',7:'111001001001001',8:'111101111101111',9:'111101111001111',"'":'010010000000000',' ':'000000000000000'};
function stickers(g,w,h,t){
  const put=(m,x,y,k,c)=>{g.fillStyle=c;m.forEach((r,j)=>[...r].forEach((q,i)=>q==='X'&&g.fillRect(Math.round(x+i*k),Math.round(y+j*k),k,k)))},k=Math.max(1,Math.round(h/150));
  const spot=[[.10,.13,2],[.84,.10,1],[.90,.34,2],[.05,.40,1],[.80,.72,1],[.08,.70,2],[.24,.06,1],[.67,.05,2]];
  if(cam.deco==='heart')spot.forEach(([x,y,s],i)=>{put(SPR.heart,w*x+k,h*y+sin(t*2+i)*3+k,k*s,'#7a1830');put(SPR.heart,w*x,h*y+sin(t*2+i)*3,k*s,i%2?'#ff8fab':'#e8334f')});
  if(cam.deco==='star')spot.forEach(([x,y,s],i)=>{if(sin(t*3+i*1.9)>-.5)put(SPR.star,w*x,h*y,k*s,i%2?'#fff8dc':'#ffd23c')});
  if(cam.deco==='snow')for(let i=0;i<46;i++){const p=(i*.173+t*.05*(1+i%4*.35))%1,q=k,x=((i*.618)%1)*w+sin(t*.8+i)*7,y=p*h*1.05-6;g.fillStyle='#fff';if(i%4)g.fillRect(Math.round(x),Math.round(y),k*(1+i%2),k*(1+i%2));else put(['.X.','XXX','.X.'],x,y,q,'#fff')}
  if(cam.deco==='petal')for(let i=0;i<18;i++){const p=(i*.137+t*.06*(1+i%3*.3))%1;put(SPR.petal,((i*.618)%1)*w+sin(t+i)*8,p*h*1.05-6,k*(i%3?1:2),i%2?'#ffb7cb':'#ff8fae')}
  if(cam.deco==='date'){const d=new Date(),s="'"+[d.getFullYear()%100,d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,'0')).join(' ');let x=w-(s.length*4)*k*1-6*k;const y=h-12*k;for(const c of s){[...DIG[c]].forEach((b,i)=>{if(b==='1'){g.fillStyle='#ff7a2a';g.fillRect(x+(i%3)*k,y+Math.floor(i/3)*k,k,k)}});x+=4*k}}
}
let bgKey='';
function selfie(t,r,asp,ease){
  const h=Math.min(420,Math.round(r.height/(r.height>620?2:1.6))),w=Math.round(h*asp),S0=SHOTS[cam.shot],[tz,dist,lift,fov]=S0[1],two=duo&&!SOLO,wide=asp<.62?1.12:1,sway=still?0:1,kid=who==='c'&&!two,low=kid?.875:two?.95:1;
  const vm=mul(persp(fov*wide,asp,.12,30),camera(sin(t*.7)*.006*sway,tz*low+sin(t*.9)*.004*sway,dist*(two?asp<1?1.9:1.6:kid?.95:1),lift));
  const cast=two?[['a',-.33],['c',0],['b',.33]]:[[who,0]],mir=cam.shot==='mirror';
  const pack=cast.map(([o,x],n)=>{let P=S0[2](still?0:t+n*.4);if(two&&n<2&&!mir&&cam.shot!=='flower')P={...P,aL:[0,-6,0],fL:[-10,0,0],head:[P.head[0],-P.head[1],P.head[2]]};const s={...ALL[o],prop:ALL[o].prop.filter(p=>p!=='coffee'&&p!=='balloon')};
    return{o,s,B:skeleton(P,ease,o,s),M:mul(mv(x*(mir?1.7:1),two&&o==='c'?-.16:0,0),mul(rz(spin),grow(BUILD[o])))}});
  const room=cam.bg==='room';
  P1.begin(w,h,vm,skeleton({},0,'room',{prop:[],outer:null}),[0,0,0,0]);P1.filter(cam.fil);
  if(room)P1.draw('room',[C.white,C.white],I4(),1.04);
  for(const {o,s,B,M} of pack){P1.pose(B);const L=wear(s,o,cam.face);
    if(mir)L.push(['prop.phone',[C.black,C.black,C.black,o],1,'']);
    for(const [k,c,q,v] of L)P1.draw(k,c,M,1.03,q,v)}
  const bg=$('bg'),fx=$('fx'),key=[w,h,cam.bg,cam.fil].join();
  if(bgKey!==key){bg.width=w;bg.height=h;if(!room)backdrop(bg.getContext('2d'),w,h);else{const g=bg.getContext('2d');g.fillStyle=`rgb(${filt([255,222,158])})`;g.fillRect(0,0,w,h)}bgKey=key}
  if(fx.width!==w||fx.height!==h){fx.width=w;fx.height=h} const g=fx.getContext('2d');g.clearRect(0,0,w,h);
  if(cam.deco==='ears')for(const {o,B,M} of pack)bunny(g,w,h,mul(vm,mul(M,B.subarray(3*16,4*16))),o);
  stickers(g,w,h,still?1:t);
}
function bunny(g,w,h,m,o){ // two pixel ears pinned to the top of the head
  const at=(x,y,z)=>{const c=[0,1,2,3].map(r=>m[r]*x+m[4+r]*y+m[8+r]*z+m[12+r]);return[(c[0]/c[3]+1)*w/2,(1-c[1]/c[3])*h/2]};
  for(const s of [-1,1]){const up=o==='c'?.055:0,a=at(s*.045,-.02,1.755+up),b=at(s*.085,-.02,1.93+up),n=Math.max(5,Math.hypot(b[0]-a[0],b[1]-a[1])),wd=n*.20;
    for(const [k,c] of [[1.25,'#4a2a1c'],[1,'#fff6f2'],[.5,'#ff9fb6']]){g.fillStyle=c;for(let i=0;i<=n;i++){const p=i/n,q=wd*k*Math.sqrt(Math.max(0,1-(p*1.55-.62)**2/(.93)))*(k<1&&(p<.2||p>.86)?0:1);if(q>0)g.fillRect(Math.round(a[0]+(b[0]-a[0])*p-q),Math.round(a[1]+(b[1]-a[1])*p-(k>1&&p>.95?2:0)),Math.round(q*2),2)}}}
}
requestAnimationFrame(frame);
view.onpointerdown=e=>{drag=e.clientX;vel=0;view.setPointerCapture(e.pointerId)};
view.onpointermove=e=>{if(drag===null)return;const d=(e.clientX-drag)*.012;spin+=d;vel=d;drag=e.clientX;if(cam.on)spin=Math.max(-1.1,Math.min(1.1,spin))};
view.onpointerup=view.onpointercancel=()=>drag=null;
view.onkeydown=e=>{if(e.key==='ArrowLeft')vel=-.09;else if(e.key==='ArrowRight')vel=.09};

// ---------- thumbnails ----------
const SHOT={top:[0,1.24,.80,-.35],outer:[0,1.16,1.02,-.35],bottom:[0,.54,1.22,-.35],shoes:[0,.10,.52,-.7],hat:[0,1.70,.36,-.4],eyes:[0,1.612,.27,-.35],prop:[0,1.3,1.0,-.35]};
const FIT={'outer.coat':[0,.99,1.2],'prop.phones':[0,1.64,.52],'prop.scarf':[0,1.33,.60],'prop.tie':[0,1.26,.50],'prop.cross':[.06,1.20,.72,-.5],'prop.pack':[0,1.26,.52,2.6],'prop.coffee':[-.245,.83,.24],'prop.balloon':[-.27,1.50,1.35],'hat.party':[0,1.80,.36],'hat.crown':[0,1.755,.27],'bottom.shorts':[0,.80,.72],'shoes.boots':[0,.14,.56],'outer.rain':[0,1.08,1.1],'outer.longpuff':[0,.94,1.3],'shoes.hitop':[0,.12,.54],'shoes.mary':[0,.15,.58],'shoes.ugg':[0,.14,.56],'bottom.pleats':[0,.81,.72],'bottom.denimskirt':[0,.80,.62],'bottom.tennis':[0,.86,.62],'bottom.mini':[0,.87,.54],'bottom.frill':[0,.86,.62],'prop.socks':[0,.32,.78],'bottom.overall':[0,.74,1.62],'hat.wrap':[0,1.60,.56,-.55],'hat.catb':[0,1.72,.42],'hat.beret':[0,1.75,.44],'hat.muffs':[0,1.66,.52],'prop.knitscarf':[0,1.27,.66],'prop.digi':[0,1.31,.44],'prop.clip':[.05,1.66,.22,-.55],'prop.bagh':[.06,1.18,.74,-.8]};
function snap(ctx,key,s,o){ // draws one garment, or a whole outfit, into a 2D canvas
  const cv=ctx.canvas,w=o||who; if(!P2)return; const a=cv.width/cv.height;
  if(key){const q=[...(FIT[key]||SHOT[key.split('.')[0]])],yaw=q[3]??SHOT[key.split('.')[0]][3];const v=mul(persp(.30,a,.1,40),camera(0,q[1],q[2]/.27,.12)),c=colorOf(key);P2.begin(cv.width,cv.height,v,REST,[0,0,0,0]);P2.draw(own(key,w),[C[c[0]],C[c[1]],C.black,w],mul(rz(yaw),mv(-q[0],key==='prop.coffee'?.11:0,0)))}
  else{const v=mul(persp(.30,a,.1,40),camera(0,w==='c'?.82:.93,w==='c'?6.5:7.2,.3));P2.begin(cv.width,cv.height,v,REST,[1,.91,.72,1]);for(const [k,c,q,v] of wear(s,w))P2.draw(k,c,mul(rz(-.4),grow(BUILD[w])),1,q,v)}
  ctx.clearRect(0,0,cv.width,cv.height);ctx.drawImage(tcv,0,0);
}

const shelf=new Map();
function thumb(id,w,h,paint){let c=shelf.get(id);if(!c){c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'));if(shelf.size>400)shelf.clear();shelf.set(id,c)}const o=el('canvas',{width:w,height:h});o.getContext('2d').drawImage(c,0,0);return o}

// ---------- closet ----------
const el=(tag,o={},...kids)=>{const n=Object.assign(document.createElement(tag),o);n.append(...kids);return n};
const press=(n,v)=>(n.setAttribute('aria-pressed',v),n);
const on=(c,i)=>c==='prop'?S.prop.includes(i):S[c]===i;
let mt; const say=m=>{$('msg').textContent=m;$('msg').className='on';clearTimeout(mt);mt=setTimeout(()=>$('msg').className='',1800)};
function changed(big){ if(big&&!still)hop=1; draw(); keep(); }
function pick(c,i){
  const cat=CAT.find(k=>k.id===c);
  if(c==='prop'){const had=S.prop.includes(i);S.prop=had?S.prop.filter(x=>x!==i):[...S.prop.filter(x=>!(['coffee','balloon'].includes(i)&&['coffee','balloon'].includes(x))&&![['scarf','tie','knitscarf'],['pack','cross','bagh']].some(g=>g.includes(i)&&g.includes(x))),i];if(!had)dyeFor=c+'.'+i;else dyeFor=S.prop.length?c+'.'+S.prop.at(-1):null}
  else if(S[c]===i&&cat.none){S[c]=null;dyeFor=null}
  else{S[c]=i;dyeFor=i?c+'.'+i:null}
  changed(true);
}
function firstDye(){ if(tab==='hair'||tab==='look')return null; if(tab==='prop')return S.prop.length?'prop.'+S.prop.at(-1):null; return S[tab]?tab+'.'+S[tab]:null }
function draw(){
  $('tabs').replaceChildren(...CAT.map(c=>{const b=el('button',{textContent:c.name,id:'tab-'+c.id,onclick(){tab=c.id;dyeFor=firstDye();draw();$('rack').scrollTop=0;$('tab-'+c.id).focus()}});b.setAttribute('role','tab');b.setAttribute('aria-selected',c.id===tab);return b}));
  $('tab-'+tab)?.scrollIntoView?.({block:'nearest',inline:'center'});
  const cat=CAT.find(c=>c.id===tab), R=[];
  if(tab==='look'){ // phones keep the ready-made and saved outfits here
    const tile=(s,w,name,go)=>R.push(el('button',{className:'it look-it',onclick:go},thumb('L'+w+JSON.stringify(s),96,116,g=>snap(g,null,s,w)),el('span',{textContent:name})));
    slots.forEach(({w,s},n)=>tile(s,w,'저장 '+(n+1),()=>wearSlot(w,s)));
    LOOKS.forEach(([n,l])=>tile(lookOf(l),who,n,()=>{put(lookOf(l));dyeFor=null;changed(true)}));
  } else
  if(tab==='hair'){
    for(const k in HAIRS){const cv=el('canvas',{width:96,height:96});const b=press(el('button',{className:'it',onclick(){S.hair=k;changed(true)}},cv,el('span',{textContent:HNAME[k]})),S.hair===k);R.push(b);
      if(P2){const s={...S,hair:k,hat:null,prop:[]};P2.begin(96,96,mul(persp(.30,1,.1,40),camera(0,1.62,who==='c'?2.05:1.75,.05)),REST,[0,0,0,0]);for(const [m,c,q,v] of wear(s))P2.draw(m,c,rz(-.4),1,q,v);cv.getContext('2d').drawImage(tcv,0,0)}}
  } else {
    if(cat.none)R.push(press(el('button',{className:'it',onclick(){S[tab]=null;dyeFor=null;changed(true)}},el('span',{className:'none'}),el('span',{textContent:'안 입기'})),!S[tab]));
    if(cat.none&&(tab==='hat'||tab==='eyes'))R[0].lastChild.textContent='안 쓰기';
    for(const [i,name] of cat.items){const key=tab+'.'+i,cv=thumb(who+key+colorOf(key),96,96,g=>snap(g,key));R.push(press(el('button',{className:'it',id:'it-'+tab+'-'+i,onclick(){pick(tab,i)}},cv,el('span',{textContent:name})),on(tab,i)))}
  }
  const foc=document.activeElement?.id, y=$('rack').scrollTop; $('rack').replaceChildren(...R); $('rack').scrollTop=y; if(foc&&foc.startsWith('it-'))$(foc)?.focus();
  const rows=[]; if(dyeFor){const [c,i]=dyeFor.split('.'),now=colorOf(dyeFor);
    const two=MESH[dyeFor].pal.some(p=>p[0]===2&&p[1]===0&&p[2]<5);
    ['색상',two?'포인트':null].forEach((lab,n)=>lab&&rows.push(el('div',{},el('span',{textContent:lab}),...[...(n===0&&['denim','wine'].includes(item(c,i)[2])?[item(c,i)[2]]:[]),...DYE].map(k=>{const b=press(el('button',{className:'sw',title:NAMES[k],onclick(){const v=[...colorOf(dyeFor)];v[n]=k;S.c={...S.c,[dyeFor]:v};changed(false)}}),now[n]===k);b.style.background=C[k];b.setAttribute('aria-label',`${item(c,i)[1]} ${lab} ${NAMES[k]}`);return b}))));
  } else rows.push(el('div',{},tab==='look'?'':tab==='hair'?'머리색을 골라 보세요':'옷을 고르면 여기서 색을 바꿀 수 있어요'));
  if(tab==='look')rows.splice(0,9,el('div',{},el('button',{className:'b go',textContent:'지금 코디 저장',onclick:saveSlot}),...(slots.length?[el('button',{className:'b',textContent:'저장 비우기',onclick(){slots=[];keep();draw()}})]:[])));
  $('dye').replaceChildren(...rows); drawSlots();
}
const lookOf=l=>({...base(),...(l?{outer:null,hair:S.hair,...JSON.parse(JSON.stringify(l))}:{})});
function wearSlot(w,s){who=w;put(JSON.parse(JSON.stringify(s)));drawWho();dyeFor=firstDye();changed(true)}
function saveSlot(){if(slots.length>=8)slots.shift();slots.push({w:who,s:JSON.parse(JSON.stringify(S))});say('코디를 저장했어요');keep();draw();$('save').scrollLeft=9999}
function drawSlots(){
  $('save').replaceChildren(el('button',{className:'b',textContent:'코디 저장',onclick:saveSlot}),...slots.map(({w,s},n)=>{const b=el('button',{className:'slot',onclick(){wearSlot(w,s)}},thumb('S'+w+JSON.stringify(s),58,70,g=>snap(g,null,s,w)));b.setAttribute('aria-label',`저장한 코디 ${n+1} 입기`);return b}),...(slots.length?[el('button',{className:'b',textContent:'비우기',onclick(){slots=[];keep();draw()}})]:[]));
}
const rnd=a=>a[Math.floor(Math.random()*a.length)];
function randomLook(){
  const s=base(); s.hair=Math.random()<.6?S.hair:rnd(Object.keys(HAIRS));
  for(const c of CAT){if(!c.items||c.id==='prop')continue;s[c.id]=c.none&&Math.random()<(c.id==='eyes'?.15:.45)?null:rnd(c.items)[0]}
  if(Math.random()<.6)s.prop=[rnd(CAT.find(c=>c.id==='prop').items)[0]];
  for(const c of ['top','outer','bottom','shoes','hat'])if(s[c]&&Math.random()<.6){const k=c+'.'+s[c];s.c[k]=[rnd(DYE),colorOf(k,s)[1]]}
  put(s);dyeFor=firstDye();changed(true);
}
$('sets').append(...(window.claude?[]:[el('button',{className:'b go',textContent:'동네',onclick(){keep();location.href=(SOLO?'../':'')+'town/'}})]),el('button',{className:'b go',textContent:'셀카',id:'open-cam',onclick:()=>camera_(true)}),el('button',{className:'b go',textContent:'랜덤',onclick:randomLook}),...LOOKS.map(([n,l])=>el('button',{className:'b look',textContent:n,onclick(){put(lookOf(l));dyeFor=firstDye();changed(true)}})));
const drawPoses=()=>{$('poses').replaceChildren(...Object.entries(POSES).map(([k,[n]])=>press(el('button',{className:'b',id:'pose-'+k,textContent:n,onclick(){pose=k;drawPoses();$('pose-'+k).focus();keep()}}),pose===k)))};
const drawWho=()=>SOLO?($('who').hidden=true):$('who').replaceChildren(...Object.entries(WHO).map(([k,n])=>press(el('button',{className:'b',id:'who-'+k,textContent:n,onclick(){who=k;S=ALL[k];dyeFor=firstDye();drawWho();$('who-'+k).focus();changed(true)}}),who===k)),press(el('button',{className:'b',id:'who-duo',textContent:'다 같이',onclick(){duo=!duo;drawWho();$('who-duo').focus();keep()}}),duo));

// ---------- camera screen ----------
let saver=null; window.claude?.use?.('downloads').then(d=>{saver=d||null}).catch(()=>{});
let home=0;
function camera_(on){cam.on=on;document.querySelector('.game').classList.toggle('selfie',on);$('cam').hidden=!on;bgKey='';if(on){home=spin;spin=-.10;vel=0;hop=0;drawCam();$('shutter').focus()}else{spin=home;cam.busy=false;$('open-cam').focus()} keep()}
const MENU={face:['표정',FACE,v=>cam.face=v],shot:['구도',SHOTS,v=>{cam.shot=v;spin=v==='mirror'?-.28:-.10}],bg:['배경',BGS,v=>cam.bg=v],fil:['필터',FIL,v=>cam.fil=+v],deco:['스티커',DECO,v=>cam.deco=v]};
function drawCam(){
  $('cam-mode').replaceChildren(...[['one','한 장'],['four','네컷']].map(([k,n])=>press(el('button',{className:'b',textContent:n,onclick(){if(cam.busy)return;cam.mode=k;drawCam();keep()}}),cam.mode===k)));
  $('cam-menu').replaceChildren(...Object.entries(MENU).map(([k,[n]])=>press(el('button',{textContent:n,onclick(){cam.menu=k;drawCam()}}),cam.menu===k)));
  const [,opts,set]=MENU[cam.menu],pos=$('cam-opts').scrollLeft;
  $('cam-opts').replaceChildren(...Object.entries(opts).map(([k,v])=>press(el('button',{className:'b',textContent:Array.isArray(v)?v[0]:v,onclick(){set(k);drawCam();keep()}}),String(cam[cam.menu])===k)));$('cam-opts').scrollLeft=pos;
  $('guide').hidden=cam.mode!=='four';$('guide').style.top=focus()*100+'%';
}
$('cam-close').onclick=()=>camera_(false);
addEventListener('keydown',e=>{if(e.key==='Escape'&&cam.on&&!$('shot').open)camera_(false)});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function grab(ratio){ // the live picture, backdrop to stickers, cropped to a ratio around the middle
  const w=view.width,h=view.height,cw=Math.min(w,Math.round(h*ratio)),ch=Math.min(h,Math.round(w/ratio)),x=(w-cw)>>1,y=ratio>1?Math.min(h-ch,Math.max(0,Math.round(h*focus()-ch/2))):(h-ch)>>1;
  const c=el('canvas',{width:cw,height:ch}),g=c.getContext('2d');for(const s of [$('bg'),view,$('fx')])g.drawImage(s,x,y,cw,ch,0,0,cw,ch);return c}
const focus=()=>cam.deco==='ears'?.37:.45;
const blink=()=>{if(still)return;$('flash').className='';void $('flash').offsetWidth;$('flash').className='on'};
const today=()=>{const d=new Date();return `${d.getFullYear()}. ${d.getMonth()+1}. ${d.getDate()}`};
$('shutter').onclick=async()=>{
  if(cam.busy)return; cam.busy=true; const cut=[],was=cam.face;
  try{
    if(cam.mode==='one'){await new Promise(requestAnimationFrame);blink();const c=grab(view.width/view.height),k=Math.max(2,Math.ceil(1080/c.width)),o=el('canvas',{width:c.width*k,height:c.height*k}),g=o.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(c,0,0,o.width,o.height);await show(o)}
    else{
      const faces=Object.keys(FACE).filter(f=>f!==was).sort(()=>Math.random()-.5);
      for(let n=0;n<4&&cam.on;n++){if(n){cam.face=faces[n-1];drawCam()} $('left').textContent=`${n+1} / 4`;for(let s=3;s&&cam.on;s--){$('count').textContent=s;await wait(700)}$('count').textContent='';if(!cam.on)break;blink();cut.push(grab(4/3));await wait(260)}
      $('left').textContent='';$('count').textContent='';cam.face=was;if(cut.length===4){drawCam();await show(strip(cut))}
    }
  }catch(e){say('사진을 만들지 못했어요')} cam.busy=false;$('left').textContent=$('count').textContent='';
};
function strip(cut){
  const css=getComputedStyle(document.documentElement),v=n=>css.getPropertyValue(n).trim(),k=Math.max(2,Math.round(960/cut[0].width)),W=cut[0].width*k,H=cut[0].height*k,p=60,o=el('canvas',{width:W+p*2,height:p+(H+28)*4+150}),g=o.getContext('2d');
  g.imageSmoothingEnabled=false;g.fillStyle=v('--pink');g.fillRect(0,0,o.width,o.height);
  cut.forEach((c,i)=>{const y=p+i*(H+28);g.fillStyle=v('--ink');g.fillRect(p-8,y-8,W+16,H+16);g.drawImage(c,p,y,W,H)});
  const y=p+(H+28)*4+62;g.fillStyle=v('--ink');g.textBaseline='middle';g.font='700 56px Galmuri14,Galmuri11,sans-serif';g.fillText(document.querySelector('.sign').textContent,p,y);g.font='40px Galmuri11,sans-serif';g.textAlign='right';g.fillText(today(),o.width-p,y);return o}
let shotBlob=null,shotUrl='';
const inApp=/KAKAOTALK|Instagram|NAVER|FBAN|FBAV|Line\//i.test(navigator.userAgent);
async function show(c){
  shotBlob=await new Promise(r=>c.toBlob(r,'image/png'));if(shotUrl)URL.revokeObjectURL(shotUrl);
  shotUrl=touch?c.toDataURL('image/png'):URL.createObjectURL(shotBlob); // a data URL is what phones let you long-press and save
  $('shot-img').src=shotUrl;$('shot').classList.toggle('tall',c.height>c.width*2);
  const file=new File([shotBlob],'today-selfie.png',{type:'image/png'});let can=false;try{can=!window.claude&&!!navigator.canShare?.({files:[file]})}catch(e){}
  $('shot-share').hidden=!can;$('shot-share').onclick=()=>navigator.share({files:[file]}).catch(()=>{});
  $('shot-save').hidden=window.claude?!saver:inApp;$('shot-tip').hidden=!touch;$('shot').showModal();
}
$('shot-save').onclick=async()=>{try{if(saver)await saver.save({filename:'today-selfie.png',data:shotBlob});else{const a=el('a',{href:URL.createObjectURL(shotBlob),download:'today-selfie.png'});document.body.append(a);a.click();a.remove()}$('shot-note').textContent='저장했어요'}catch(e){$('shot-note').textContent='저장하지 못했어요'}setTimeout(()=>$('shot-note').textContent='',2200)};
$('shot-again').onclick=()=>$('shot').close();
view.addEventListener('webglcontextlost',e=>e.preventDefault()); view.addEventListener('webglcontextrestored',()=>location.reload());   // phones drop the 3D context in the background

// ---------- remember, in this browser only ----------
const KEY=SOLO?'closet-'+SOLO:'closet-v1';
const state=()=>({ALL,who,duo,slots,pose,tab,cam:{mode:cam.mode,face:cam.face,shot:cam.shot,bg:cam.bg,fil:cam.fil,deco:cam.deco}});
function keep(){try{localStorage.setItem(KEY,JSON.stringify(state()))}catch(e){} try{window.claude?.hot?.snapshot?.(state)}catch(e){}}
function start(d){
  let q=d&&(d.ALL||d.S)?d:null; if(!q)try{q=JSON.parse(localStorage.getItem(KEY))}catch(e){}
  const ok=s=>s&&item('top',s.top)&&item('bottom',s.bottom)&&item('shoes',s.shoes);
  try{if(q){const from=q.ALL||{a:q.S}; for(const k in WHO)if(ok(from[k]))ALL[k]={...base(k),...from[k]}; // q.S: saves from before there were two wearers
    who=SOLO||(WHO[q.who]?q.who:q.ALL?'b':'a');duo=!SOLO&&!!q.duo;slots=(q.slots||[]).map(x=>x.s?x:{w:'a',s:x}).filter(x=>ok(x.s));pose=POSES[q.pose]?q.pose:'idle';tab=CAT.some(c=>c.id===q.tab)?q.tab:'top';
    const k=q.cam||{};if(k.face in FACE)cam.face=k.face;if(SHOTS[k.shot])cam.shot=k.shot;if(BGS[k.bg])cam.bg=k.bg;if(FIL[k.fil])cam.fil=k.fil;if(DECO[k.deco])cam.deco=k.deco;if(k.mode==='four')cam.mode='four'}}catch(e){}
  if(tab==='look'&&!compact.matches)tab='top';
  S=ALL[who];drawWho();
  dyeFor=firstDye();drawPoses();draw();
}
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});
}
}
