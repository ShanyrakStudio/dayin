const $=id=>document.getElementById(id), L='АБВГД';
const CATS={0:'Все вопросы',1:'Проектирование и разработка ПО',2:'Дизайн и прототипы (Figma)',fav:'Избранное'};
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem('exam3po:'+k))??d}catch{return d}};
const save=(k,v)=>{try{localStorage.setItem('exam3po:'+k,JSON.stringify(v))}catch{}};
const st={cat:0,topic:'',q:'',limit:20};
const favs=new Set(load('fav',[]));
const open_=new Set();
const esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// Казахские буквы приравниваются к похожим русским: можно искать с русской клавиатуры
const FOLD={ә:'а',ғ:'г',қ:'к',ң:'н',ө:'о',ұ:'у',ү:'у',һ:'х',і:'и',ё:'е'};
const norm=s=>s.toLowerCase().replace(/[әғқңөұүһіё]/g,c=>FOLD[c]).replace(/[^a-zа-я0-9#]+/g,' ').trim();
// Начало русского слова -> основы казахских слов из документа
const SYN={тестир:'тестиле',отладк:'жонде',жизнен:'омирлик',цикл:'цикл',алгоритм:'алгоритм',услов:'шарт тармакт',язык:'тил',компилят:'компилят машиналык',стил:'стил',модул:'модул',объект:'объект',класс:'класс кластар',наслед:'мурагерлик',полимор:'полиморфизм',инкапс:'инкапсуляция',абстракц:'абстракция',декомпоз:'декомпозиция',шаблон:'улгиси singleton observer паттерн',паттерн:'паттерн singleton observer',интерфейс:'интерфейс',пакет:'пакет package',проектир:'жобала',требован:'талап',компонент:'компонент',анимац:'анимац',прототип:'прототип',слой:'кабат',слои:'кабат',цвет:'тус градиент color',шрифт:'карип typography',текст:'матин text',экран:'экран',кнопк:'батырма',сетк:'grid тор',тень:'коленке shadow',отступ:'аракашыктык padding margin',выравн:'туралау alignment',значк:'белгише иконка',икон:'белгише иконка',ошибк:'кате',прозрач:'молдирлик opacity',фигур:'фигура пишин',круг:'шенбер ellipse',копир:'кошир',групп:'топтастыр',клавиш:'перне'};
const items=DATA.map(d=>({d,q:norm(d.q),a:norm(d.o[d.a]),all:norm([d.q,...d.o,d.t,CATS[d.s]].join(' '))}));
const vocab=[...new Set(items.flatMap(i=>i.all.split(' ')).concat(Object.keys(SYN)))].filter(w=>w.length>3);
const variants=w=>{const v=[w];for(const [k,s] of Object.entries(SYN))if(w.length>2&&(w.startsWith(norm(k))||norm(k).startsWith(w)))v.push(...norm(s).split(' '));return v};
const has=(text,w)=>w.length<3?(' '+text+' ').includes(' '+w+' '):text.includes(w);
const grams=s=>{const g=new Set(),t=' '+s+' ';for(let i=0;i<t.length-1;i++)g.add(t.slice(i,i+2));return g};
const sim=(a,b)=>{const x=grams(a),y=grams(b);let n=0;x.forEach(g=>y.has(g)&&n++);return 2*n/(x.size+y.size)};
function search(pool){
  const phrase=norm(st.q);if(!phrase)return {res:pool,similar:false,hl:[]};
  const words=phrase.split(' '),vs=words.map(variants);
  const score=i=>{let s=0,found=0;for(const v of vs){let best=0;for(const w of v)best=Math.max(best,has(i.q,w)?5:has(i.a,w)?3:has(i.all,w)?1:0);if(best)found++;s+=best}return {i,found,s:s+(i.q.includes(phrase)?20:0)}};
  const ranked=pool.map(score).filter(x=>x.found).sort((a,b)=>b.found-a.found||b.s-a.s);
  const exact=ranked.filter(x=>x.found===words.length);
  if(exact.length)return {res:exact.map(x=>x.i),similar:false,hl:vs.flat()};
  // похожие: частичное совпадение или слова с опечатками
  const near=words.flatMap(w=>vocab.map(v=>[v,sim(w,v)]).filter(x=>x[1]>=.55).sort((a,b)=>b[1]-a[1]).slice(0,4).map(x=>x[0]));
  const nv=near.flatMap(variants);
  const res=[...new Set(ranked.map(x=>x.i).concat(pool.filter(i=>nv.some(w=>has(i.all,w)))))].slice(0,15);
  return {res,similar:true,hl:nv.concat(vs.flat())};
}
function mark(text,hl){
  const flat=text.toLowerCase().replace(/[әғқңөұүһіё]/g,c=>FOLD[c]),on=Array(text.length).fill(false);
  for(const w of hl)if(w.length>2)for(let p=flat.indexOf(w);p>-1;p=flat.indexOf(w,p+1))on.fill(true,p,p+w.length);
  let out='',inside=false;
  [...text].forEach((c,k)=>{if(on[k]!==inside){out+=on[k]?'<mark>':'</mark>';inside=on[k]}out+=esc(c)});
  return out+(inside?'</mark>':'');
}
const row=(d,k,hl,right)=>`<div class="ans ${right?'right':''}"><span class="dot">${L[k]}</span><span>${right?'<span class="label">Подсказка ИИ, в документе не отмечено</span>':''}${mark(d.o[k],hl)}</span></div>`;
function card(d,hl){
  const show=$('hints').checked,full=open_.has(d.id),f=favs.has(d.id);
  return `<article data-id="${d.id}"><div class="head"><span>Вопрос ${d.n}. ${esc(d.t)}</span><button class="fav" aria-pressed="${f}">${f?'★ В избранном':'☆ В избранное'}</button></div>
<h2>${mark(d.q,hl)}</h2>
${full?'':show?row(d,d.a,hl,true):'<p class="label">В документе правильный ответ не отмечен.</p>'}
${show&&d.note?`<p class="warn">${esc(d.note)}</p>`:''}
<button class="exp" aria-expanded="${full}">${full?'Свернуть':'Развернуть полный ответ'}</button>
${full?`<div class="full">${d.o.map((_,k)=>row(d,k,hl,show&&k===d.a)).join('')}<p class="label">Раздел: ${CATS[d.s]}. Пояснений к вариантам в документе нет.</p></div>`:''}</article>`;
}
const inCat=d=>st.cat==='fav'?favs.has(d.id):!st.cat||d.s===st.cat;
function render(){
  $('cats').innerHTML=Object.keys(CATS).sort((a,b)=>(a==='fav')-(b==='fav')).map(k=>`<button data-c="${k}" aria-pressed="${String(st.cat)===k}">${CATS[k]} (${k==='fav'?favs.size:DATA.filter(d=>k==='0'||d.s==k).length})</button>`).join('');
  const counts={};DATA.filter(inCat).forEach(d=>counts[d.t]=(counts[d.t]||0)+1);
  $('topics').innerHTML=Object.entries(counts).map(([t,n])=>`<button data-t="${esc(t)}" aria-pressed="${st.topic===t}"><span>${esc(t)}</span><span>${n}</span></button>`).join('')||'<p>Тем пока нет.</p>';
  const {res,similar,hl}=search(items.filter(i=>inCat(i.d)&&(!st.topic||i.d.t===st.topic)));
  const where=[st.cat?CATS[st.cat]:'',st.topic].filter(Boolean).join(', ');
  $('status').textContent=(!res.length?(st.cat==='fav'&&!favs.size?'Избранное пусто. Нажмите «☆ В избранное» у нужного вопроса.':'Ничего не найдено. Попробуйте другое слово или выберите «Все вопросы».'):similar?`Точного совпадения нет. Похожие вопросы: ${res.length}`:`Вопросов: ${res.length}`)+(where?` (${where})`:'');
  $('list').innerHTML=res.slice(0,st.limit).map(i=>card(i.d,hl)).join('');
  $('more').hidden=res.length<=st.limit;
}
const reset=()=>{st.limit=20;render()};
$('search').oninput=e=>{st.q=e.target.value;reset()};
$('cats').onclick=e=>{const b=e.target.closest('button');if(!b)return;const c=b.dataset.c;st.cat=c==='fav'?c:+c;st.topic='';reset()};
$('topics').onclick=e=>{const b=e.target.closest('button');if(!b)return;st.topic=st.topic===b.dataset.t?'':b.dataset.t;reset();if(innerWidth<=760){$('topicsBox').open=false;$('status').scrollIntoView()}};
$('list').onclick=e=>{const b=e.target.closest('button');if(!b)return;const id=b.closest('article').dataset.id,set=b.classList.contains('fav')?favs:open_;set.has(id)?set.delete(id):set.add(id);save('fav',[...favs]);render()};
$('more').onclick=()=>{st.limit+=20;render()};
$('hints').checked=load('hints',true);$('hints').onchange=e=>{save('hints',e.target.checked);render()};
let size=load('size',17);
const setSize=n=>{size=Math.min(25,Math.max(15,n));document.documentElement.style.setProperty('--size',size+'px');save('size',size)};
$('plus').onclick=()=>setSize(size+2);$('minus').onclick=()=>setSize(size-2);setSize(size);
const setTheme=t=>{document.documentElement.dataset.theme=t;$('theme').textContent=t==='dark'?'Светлая тема':'Тёмная тема';save('theme',t)};
$('theme').onclick=()=>setTheme(document.documentElement.dataset.theme==='dark'?'light':'dark');
setTheme(load('theme',matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'));
if(innerWidth<=760)$('topicsBox').open=false;
render();
