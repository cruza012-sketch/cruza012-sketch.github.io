// Pages work as plain HTML. This script adds the shoulder and swaps page content without a reload.
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
const PAGES=['education','experience','certifications','skills','contact'];
const pageOf=url=>{const n=new URL(url,location).pathname.split('/').pop().replace(/\.html$/,'');return n===''||n==='index'?'home':n};

const menu=$('#menu'), nav=$('#nav');
const setMenu=open=>{menu.setAttribute('aria-expanded',open);nav.classList.toggle('open',open)};
menu.onclick=()=>setMenu(!nav.classList.contains('open'));
document.addEventListener('click',e=>{if(!menu.contains(e.target))setMenu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){setMenu(false);menu.focus()}});

// Controls inside a page's content. Runs again whenever the content is swapped.
function wire(){
  const buttons=$$('.filters button'),items=$$('.item[data-group]');
  for(const b of buttons)b.onclick=()=>{
    buttons.forEach(o=>o.setAttribute('aria-pressed',o===b));
    items.forEach(e=>e.hidden=b.textContent!=='All'&&b.textContent!==e.dataset.group);
  };
  const copy=$('#copy');
  if(copy)copy.onclick=async()=>{
    try{await navigator.clipboard.writeText('cruza012@umn.edu');copy.textContent='Email address copied'}
    catch{copy.textContent='Copying is blocked. Select the address instead.'}
  };
  const pr=$('#print');if(pr)pr.onclick=()=>print();
}
wire();

let stage=null,turn=0;
const cache=new Map();
const get=url=>{const k=new URL(url,location).pathname;
  if(!cache.has(k))cache.set(k,fetch(k).then(r=>{if(!r.ok)throw r.status;return r.text()}).catch(e=>{cache.delete(k);throw e}));
  return cache.get(k)};
async function go(url,push=true){
  const t=++turn,page=pageOf(url);
  stage.focus(page);
  document.body.classList.add('leaving');
  try{
    const [html]=await Promise.all([get(url),new Promise(r=>setTimeout(r,still?0:180))]);
    if(t!==turn)return;
    const doc=new DOMParser().parseFromString(html,'text/html');
    $('#main').innerHTML=$('#main',doc).innerHTML;
    document.title=doc.title;
    document.body.className=doc.body.className;document.body.classList.add('live');
    document.body.dataset.page=page;
    if(push)history.pushState(null,'',url);
    $$('#nav a').forEach(a=>pageOf(a.href)===page?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
    scrollTo(0,0);wire();
    const h=$('#main h1');if(h){h.tabIndex=-1;h.focus({preventScroll:true})}
  }catch{if(t===turn)location.href=url}
}

if($('#stage')&&location.protocol!=='file:'){
  import('./shoulder.js?v=8').then(m=>m.start({page:pageOf(location),still,open:p=>go(p+'.html')})).then(s=>{
    stage=s;document.body.classList.add('live');
    document.addEventListener('click',e=>{
      const a=e.target.closest('a[href]');
      if(!a||a.target||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||a.origin!==location.origin)return;
      const p=pageOf(a.href);
      if(a.hash||!(p==='home'||PAGES.includes(p)))return;
      e.preventDefault();if(p!==document.body.dataset.page)go(a.href);
    });
    addEventListener('popstate',()=>go(location.href,false));
  }).catch(e=>{console.warn('The 3D shoulder could not start.',e);document.body.classList.add('flat')});
}else document.body.classList.add('flat');
