import {libraryBody} from './library.mjs';
import {readFileSync,writeFileSync,readdirSync,mkdirSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const read=p=>readFileSync(path.join(root,p),'utf8');
const write=(p,s)=>{mkdirSync(path.dirname(path.join(root,p)),{recursive:true});writeFileSync(path.join(root,p),s)};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const posts=readdirSync(path.join(root,'posts')).filter(n=>n.endsWith('.json')).map(n=>{
 const p=JSON.parse(read('posts/'+n));
 if(!/^\d{4}-\d{2}-\d{2}$/.test(p.date)||!/^\d{4}-\d{2}-\d{2}(?:-[a-z0-9-]+)?$/.test(p.slug)||n!==p.slug+'.json'||new Date(p.date).toISOString().slice(0,10)!==p.date)throw Error('Invalid date/slug: '+n);
 for(const k of ['title','subtitle','image','imageAlt','caption','verified'])if(typeof p[k]!=='string'||!p[k])throw Error('Missing '+k+' in '+n);
 if(!p.categories?.length||!p.sections?.length||!p.sources?.length||!Number.isInteger(p.minutes)||p.minutes<1)throw Error('Incomplete post: '+n);
 if(!/^assets\/images\/[a-z0-9.-]+$/.test(p.image)||!existsSync(path.join(root,p.image)))throw Error('Missing image');
 for(const s of p.sections)if(!s.heading||!s.paragraphs?.every(x=>typeof x==='string'))throw Error('Invalid section');
 for(const s of p.sources)if(!s.label||!s.url.startsWith('https://'))throw Error('Invalid source');
 return p;
}).sort((a,b)=>b.date.localeCompare(a.date)||a.slug.localeCompare(b.slug));
if(!posts.length)throw Error('At least one post required');
const nav=[['ARCHIVE','index.html'],['TODAY','today.html'],['MISSION','mission.html'],['ABOUT','about.html']];
function shell(title,active,body,prefix=''){
 return '<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="INOUT — 예술, 영화, 철학에서 시작하는 창작자의 인풋과 아웃풋."><title>'+esc(title)+' — INOUT</title><link rel="stylesheet" href="'+prefix+'styles/main.css?v=210"></head><body><a class="skip" href="#main">본문으로 건너뛰기</a><div class="wrap"><div class="terminal-bar"><span>▣ Command Prompt — IN &amp; OUT</span><span aria-hidden="true">─　□　×</span></div><header><div class="system"><span>C:\\IN-OUT&gt; run magazine.exe</span><span>INOUT [Version 2.1.0]</span></div><div class="mast"><a class="brand" href="'+prefix+'index.html">IN <span>&amp;</span> OUT<span class="terminal-cursor" aria-hidden="true"></span></a><p>좋은 아웃풋은 좋은 인풋에서 시작된다.</p></div><nav aria-label="주 메뉴">'+nav.map(([label,url])=>'<a href="'+prefix+url+'"'+(label===active?' aria-current="page"':'')+'>'+label+'</a>').join('')+'</nav></header><main id="main">'+body+'</main><footer><span>INOUT · Creative Inspiration & Experiment Club</span><span>END OF TRANSMISSION. ▋</span></footer></div></body></html>';
}
const meta=p=>'<span class="meta">'+esc(p.categories.join(' / '))+' · '+p.minutes+' MIN READ</span>';
const figure=(p,prefix='')=>'<figure><img src="'+prefix+p.image+'" alt="'+esc(p.imageAlt)+'" width="1200" height="800"><figcaption>'+esc(p.caption)+'</figcaption></figure>';
const latest=posts[0];
write('today.html',shell('TODAY','TODAY','<p class="eyebrow">DAILY SIGNAL / 최신 발행 '+latest.date+'</p><section class="hero"><div>'+meta(latest)+'<h1>'+esc(latest.title)+'</h1><p class="deck">'+esc(latest.subtitle)+'</p><a class="button" href="posts/'+latest.slug+'.html">이야기 읽기</a></div>'+figure(latest)+'</section><div class="band"><section><p class="eyebrow">INPUT BECOMES OUTPUT</p><h2>읽고, 생각하고, 만들어 보는 사이.</h2><p>예술과 철학, 영화와 기술. 서로 다른 세계에서 발견한 이야기를 우리만의 실험으로 이어갑니다.</p><a href="archive.html">모든 이야기 보기 ('+posts.length+')</a></section><section><p class="eyebrow">MONTHLY MISSION / 2026.12</p><h2>영화 한 편에서 시작하는 한 달</h2><p>오래 남은 장면 하나. 짧은 기록 하나. 완성도보다 호기심으로 함께하는 12월의 인풋.</p><a href="mission.html">이번 달 미션 보기</a></section></div>'));
const curated=JSON.parse(read('data/curated.json'));
const library=libraryBody(posts,curated);
write('index.html',shell('ARCHIVE','ARCHIVE',library));
write('archive.html',shell('ARCHIVE','ARCHIVE',library));
write('mission.html',shell('MISSION','MISSION','<p class="eyebrow">MONTHLY MISSION / 2026.12</p><h1 class="page-title">영화 한 편.<br>당신만의 다음 장면.</h1><p class="deck">이번 달의 인풋은 영화입니다. 한 편을 자유롭게 고르고, 마음에 남은 장면을 각자의 방식으로 이어가요.</p><div class="steps">'+[['01 / INPUT','영화 한 편 보기','장르도 시대도 자유롭게. 한 달 동안 보고 싶었던 영화 한 편을 감상해 주세요.'],['02 / THINK','장면 하나 붙잡기','인상 깊었던 장면과 그 이유를 짧게 기록해 보세요.'],['03 / OUTPUT','내 방식으로 실험하기','영상, 이미지, 게임, 웹사이트, 앱, 사운드, 글. 어떤 형식이든 좋습니다.'],['04 / SHARE','과정도 함께 나누기','감상, 생각, 실험 과정을 오픈채팅에서 공유해 주세요. 만나고 싶다면 시간이 맞는 사람끼리 자유롭게!']].map(([n,t,p])=>'<section class="step"><h2>'+n+'</h2><h3>'+t+'</h3><p>'+p+'</p></section>').join('')+'</div><p class="note">영화 선정, 참여 빈도, 공유 형식 모두 자유. 완성작이나 오프라인 참석은 필수가 아닙니다. 스포일러는 미리 표시해 주세요.</p><a class="button" href="invitation.html">Alien 닉네임 받고 참여하기</a>'));
write('about.html',shell('ABOUT','ABOUT','<p class="eyebrow">CREATIVE INSPIRATION & EXPERIMENT CLUB</p><h1 class="page-title">좋은 인풋이<br>다음 아웃풋으로.</h1><div class="prose"><p>AI 시대, 무엇을 만들 수 있는가만큼 무엇을 보고 느끼고 생각하는가도 중요하니까.</p><p>INOUT은 서로의 영감을 나누고 새로운 기술로 재미있게 실험하는 창작 모임입니다. 책, 영화, 전시, 음악, 낯선 경험에서 출발해 나만의 관점으로 해석하고, 각자의 작업으로 이어갑니다.</p><h2>완성도보다 호기심.</h2><p>소속과 직군에 제한은 없습니다. 정해진 시간 없이, 각자의 방식과 속도로 함께합니다. 정기 모임은 필수가 아니며 참여와 공유도 부담 없이.</p><a class="button" href="invitation.html">초대장 · Alien 닉네임 · 오픈채팅</a><p class="meta">기존 초대장의 닉네임 발급·복사·재발급, 명령어와 로컬 댓글을 그대로 이용할 수 있습니다.</p><h2>이 매거진에 관하여</h2><p>확인 가능한 자료에서 출발해 INOUT의 언어로 새롭게 쓰는 이야기입니다. 작품 정보와 글쓴이의 해석을 구분하고, 사용 이미지의 출처나 제작 방식을 밝힙니다.</p><p>글은 편집 후 발행합니다. TODAY에는 가장 최근 발행한 글이 표시됩니다. 댓글은 초대장의 이 브라우저에만 저장되며 다른 사람에게 공유되지 않습니다.</p></div>'));
posts.forEach((p,i)=>{
 const body='<header class="article-head"><p class="eyebrow">DAILY SIGNAL / <time datetime="'+p.date+'">'+p.date+'</time></p>'+meta(p)+'<h1>'+esc(p.title)+'</h1><p class="deck">'+esc(p.subtitle)+'</p><p class="meta">INOUT · AI 도움으로 작성한 오리지널 에세이</p></header><div class="cover">'+figure(p,'../')+'</div><article class="prose" aria-label="기사 본문">'+p.sections.map(s=>'<section><h2>'+esc(s.heading)+'</h2>'+s.paragraphs.map(t=>'<p>'+esc(t)+'</p>').join('')+'</section>').join('')+'<details><summary>작품 정보와 편집 노트</summary><p>작품명·제작 연도·작품 설명 확인: '+esc(p.verified)+'. 일상의 이미지와 영화로 이어지는 부분은 INOUT의 해석입니다.</p><ul>'+p.sources.map(s=>'<li><a href="'+esc(s.url)+'" target="_blank" rel="noopener noreferrer">'+esc(s.label)+'</a></li>').join('')+'</ul><p>'+esc(p.caption)+'</p></details><nav class="post-nav" aria-label="기사 이동">'+(posts[i+1]?'<a href="'+posts[i+1].slug+'.html">이전 이야기</a>':'<span>첫 번째 이야기입니다.</span>')+'<a href="../archive.html">전체 아카이브</a>'+(posts[i-1]?'<a href="'+posts[i-1].slug+'.html">다음 이야기</a>':'')+'</nav><p class="meta">감상을 남기려면 <a href="../invitation.html#comments">초대장 로컬 댓글</a>을 이용하세요. 이 브라우저에만 저장됩니다.</p></article>';
 write('posts/'+p.slug+'.html',shell(p.title,'',body,'../'));
});
write('data/posts.json',JSON.stringify(posts.map(({sections,...p})=>({...p,url:'posts/'+p.slug+'.html'})),null,2)+'\n');
console.log('Built '+posts.length+' articles, TODAY, ARCHIVE, MISSION, ABOUT and data/posts.json');
