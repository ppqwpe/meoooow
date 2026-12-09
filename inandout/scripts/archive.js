(()=>{
let category='ALL';
const buttons=[...document.querySelectorAll('[data-category]')],entries=[...document.querySelectorAll('.entry')],search=document.querySelector('#search'),month=document.querySelector('#month');
function filter(){
 const query=search.value.trim().toLocaleLowerCase();
 let count=0;
 for(const e of entries){e.hidden=!(category==='ALL'||e.dataset.categories.split(' ').includes(category))||!!(month.value&&month.value!==e.dataset.month)||!e.textContent.toLocaleLowerCase().includes(query);if(!e.hidden)count++}
 document.querySelector('#count').textContent=count+'개의 이야기';
 document.querySelector('#empty').hidden=count>0;
}
for(const b of buttons)b.addEventListener('click',()=>{category=b.dataset.category;buttons.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));filter()});
search.addEventListener('input',filter);month.addEventListener('change',filter);
})();
