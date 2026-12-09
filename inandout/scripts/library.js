(()=>{
const grid=document.querySelector('#libraryEntries'),cards=[...grid.querySelectorAll('.library-card')],search=document.querySelector('#librarySearch'),source=document.querySelector('#librarySource'),sort=document.querySelector('#librarySort'),empty=document.querySelector('#libraryEmpty'),count=document.querySelector('#libraryCount');
const kinds=[...document.querySelectorAll('button[data-kind]')],cats=[...document.querySelectorAll('button[data-category]')],views=[...document.querySelectorAll('button[data-view]')];
let kind='all',cat='ALL';
function press(buttons,active){buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===active)))}
function filter(){const terms=search.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);let visible=0;
for(const card of cards){const words=card.textContent.toLocaleLowerCase();const match=(kind==='all'||card.dataset.kind===kind)&&(cat==='ALL'||card.dataset.categories.split(' ').includes(cat))&&(!source.value||card.dataset.source===source.value)&&terms.every(t=>words.includes(t));card.hidden=!match;if(match)visible++}
count.textContent=visible+'개의 이야기';empty.hidden=visible>0}
function reorder(){const old=sort.value==='old';cards.slice().sort((a,b)=>{const d1=a.dataset.date,d2=b.dataset.date;if(!d1||!d2)return d1? -1:d2?1:0;return old?d1.localeCompare(d2):d2.localeCompare(d1)}).forEach(c=>grid.append(c));filter()}
kinds.forEach(b=>b.addEventListener('click',()=>{kind=b.dataset.kind;press(kinds,b);filter()}));cats.forEach(b=>b.addEventListener('click',()=>{cat=b.dataset.category;press(cats,b);filter()}));views.forEach(b=>b.addEventListener('click',()=>{press(views,b);grid.classList.toggle('library-list',b.dataset.view==='list')}));
search.addEventListener('input',filter);source.addEventListener('change',filter);sort.addEventListener('change',reorder);document.querySelector('#libraryReset').addEventListener('click',()=>{kind='all';cat='ALL';search.value='';source.value='';sort.value='new';press(kinds,kinds[0]);press(cats,cats[0]);reorder()});filter()
})();