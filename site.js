const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];

// Menu
const menu=$('#menu'), nav=$('#nav');
const setMenu=open=>{menu.setAttribute('aria-expanded',open);nav.classList.toggle('open',open)};
menu.onclick=()=>setMenu(!nav.classList.contains('open'));
document.addEventListener('click',e=>{if(!menu.contains(e.target))setMenu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){setMenu(false);menu.focus()}});

// If a logo can't load, show the organization's name in its place.
for(const img of $$('.logo img')){
  const swap=()=>{const b=img.parentElement;b.classList.remove('fill');b.textContent=img.dataset.name};
  if(img.complete&&!img.naturalWidth)swap();else img.addEventListener('error',swap);
}

// Experience: a nerve signal travels down the axon as you read, and the filters.
const trail=$('.trail');
if(trail){
  const svg=$('svg',trail),live=$('.live',svg),myelin=$('.myelin',svg),signal=$('.signal',svg);let h=0;
  const move=()=>{
    const b=trail.getBoundingClientRect(),y=9+(h-18)*(still?1:Math.min(1,Math.max(0,(innerHeight*.6-b.top)/b.height)));
    live.setAttribute('d','M32 0V'+y);signal.setAttribute('cy',y);
    for(const r of myelin.children)r.classList.toggle('on',+r.getAttribute('y')+20<=y);
  };
  const build=()=>{
    h=trail.offsetHeight;let out='';
    for(let y=24;y+44<h;y+=54)out+='<rect x="25" y="'+y+'" width="14" height="42" rx="7"/>';
    myelin.innerHTML=out;$('.axon',svg).setAttribute('d','M32 0V'+h);move();
  };
  new ResizeObserver(build).observe(trail);build();
  addEventListener('scroll',move,{passive:true});addEventListener('resize',move);
  const buttons=$$('.filters button'),items=$$('.item',trail);
  items.forEach((e,i)=>e.style.viewTransitionName='job'+i);
  for(const b of buttons)b.onclick=()=>{
    const go=()=>{buttons.forEach(o=>o.setAttribute('aria-pressed',o===b));
      items.forEach(e=>e.hidden=b.textContent!=='All'&&b.textContent!==e.dataset.group)};
    document.startViewTransition&&!still?document.startViewTransition(go):go();
  };
}

const copy=$('#copy');
if(copy)copy.onclick=async()=>{
  try{await navigator.clipboard.writeText('cruza012@umn.edu');copy.textContent='Email address copied'}
  catch{copy.textContent='Copying is blocked. Select the address instead.'}
};
const pr=$('#print');if(pr)pr.onclick=()=>print();
