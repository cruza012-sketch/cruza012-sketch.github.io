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

// Constellations: name, right ascension (hours), declination (degrees). "a-b" pairs are the lines.
// Julius Schiller's star atlas of 1627 gave these constellations Christian names.
const SKY={
cygnus:['Deneb 20.69 45.28,Sadr 20.37 40.26,Albireo 19.51 27.96,Aljanah 20.77 33.97,Fawaris 19.75 45.13,h 19.94 35.08','Deneb-Sadr Sadr-h h-Albireo Fawaris-Sadr Sadr-Aljanah'],
auriga:['Capella 5.28 46,Menkalinan 5.99 44.95,Mahasim 6 37.21,Elnath 5.44 28.61,Hassaleh 4.95 33.17,h 5.11 41.23,Almaaz 5.03 43.82','Capella-Menkalinan Menkalinan-Mahasim Mahasim-Elnath Elnath-Hassaleh Hassaleh-h h-Almaaz Almaaz-Capella'],
perseus:['Mirfak 3.41 49.86,g 3.08 53.51,Miram 2.85 55.9,d 3.72 47.79,e 3.96 40.01,Menkib 3.98 35.79,z 3.9 31.88,Misam 3.16 44.86,Algol 3.14 40.96,r 3.09 38.84','Miram-g g-Mirfak Mirfak-d d-e e-Menkib Menkib-z Mirfak-Misam Misam-Algol Algol-r'],
pegasus:['Markab 23.08 15.21,Scheat 23.06 28.08,Algenib 24.22 15.18,Alpheratz 24.14 29.09,Homam 22.69 10.83,Biham 22.17 6.2,Enif 21.74 9.88,Matar 22.72 30.22,Sadalbari 22.83 24.6,i 22.12 25.35','Markab-Scheat Scheat-Alpheratz Alpheratz-Algenib Algenib-Markab Markab-Homam Homam-Biham Biham-Enif Scheat-Matar Scheat-Sadalbari Sadalbari-i'],
corona:['t 15.55 31.36,Nusakan 15.46 29.11,Alphecca 15.58 26.71,g 15.71 26.3,d 15.83 26.07,e 15.96 26.88,i 16.02 29.85','t-Nusakan Nusakan-Alphecca Alphecca-g g-d d-e e-i'],
hercules:['Rasalgethi 17.24 14.39,Kornephoros 16.5 21.49,Sarin 17.25 24.84,e 17.01 30.93,z 16.69 31.6,h 16.72 38.92,p 17.25 36.81,g 16.37 19.15,t 17.94 37.25,i 17.66 46.01,u 16.33 46.31,s 16.57 42.44,m 17.77 27.72,x 17.96 29.25','Rasalgethi-Kornephoros Rasalgethi-Sarin Kornephoros-g Kornephoros-z Sarin-e z-e z-h e-p p-h p-t t-i h-s s-u Sarin-m m-x']};
const cv=$('.hero canvas');
if(cv){
  const [st,ln]=SKY[cv.dataset.sky], raw=st.split(',').map(s=>{const [n,r,d]=s.split(' ');return{n,r:+r,d:+d}});
  const md=raw.reduce((a,s)=>a+s.d,0)/raw.length, mr=raw.reduce((a,s)=>a+s.r,0)/raw.length, R=Math.PI/180;
  for(const s of raw){ // tangent-plane projection, east to the left as seen from Earth
    const a=(s.r-mr)*15*R,d=s.d*R,d0=md*R,c=Math.sin(d0)*Math.sin(d)+Math.cos(d0)*Math.cos(d)*Math.cos(a);
    s.x=-Math.cos(d)*Math.sin(a)/c; s.y=-(Math.cos(d0)*Math.sin(d)-Math.sin(d0)*Math.cos(d)*Math.cos(a))/c;
  }
  const by=Object.fromEntries(raw.map(s=>[s.n,s])), lines=ln.split(' ').map(p=>p.split('-').map(n=>by[n]));
  if(by.Deneb){ // turn the Northern Cross upright, as it sets on December evenings
    const r=Math.atan2(by.Albireo.x-by.Deneb.x,by.Albireo.y-by.Deneb.y),c=Math.cos(r),n=Math.sin(r);
    for(const s of raw)[s.x,s.y]=[s.x*c-s.y*n,s.x*n+s.y*c];
  }
  let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
  const dust=Array.from({length:150},()=>({x:rnd(),y:rnd(),r:.4+rnd()*.9,p:rnd()*6.3,z:.3+rnd()}));
  const g=cv.getContext('2d'), hero=cv.parentElement;
  let W,H,px=0,py=0,tx=0,ty=0,mx=-999,my=-999,on=true,t0=performance.now();
  function size(){
    const q=Math.min(devicePixelRatio||1,2), h=cv.getBoundingClientRect(), b=$('.sky').getBoundingClientRect();
    W=h.width;H=h.height;cv.width=W*q;cv.height=H*q;g.setTransform(q,0,0,q,0,0);
    const X=raw.map(s=>s.x),Y=raw.map(s=>s.y),x0=Math.min(...X),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y);
    const bw=b.width-44,bh=b.height-112,k=Math.min(bw/(x1-x0),bh/(y1-y0));
    for(const s of raw){s.X=b.left-h.left+b.width/2+(s.x-(x0+x1)/2)*k;s.Y=b.top-h.top+20+bh/2+(s.y-(y0+y1)/2)*k}
    if(still)draw(1e9);
  }
  function draw(now){
    const t=(now-t0)/1000;px+=(tx-px)*.06;py+=(ty-py)*.06;
    g.clearRect(0,0,W,H);g.fillStyle='#fff';
    for(const d of dust){g.globalAlpha=.22+.2*Math.sin(t*1.3+d.p);g.beginPath();g.arc(d.x*W+px*10*d.z,d.y*H+py*10*d.z,d.r,0,7);g.fill()}
    const ox=px*16,oy=py*16;g.strokeStyle='#fff';g.lineWidth=1.2;g.globalAlpha=.6;
    lines.forEach(([a,b],i)=>{const f=Math.min(1,Math.max(0,(t-.35-i*.13)/.45));if(!f)return;
      g.beginPath();g.moveTo(a.X+ox,a.Y+oy);g.lineTo(a.X+(b.X-a.X)*f+ox,a.Y+(b.Y-a.Y)*f+oy);g.stroke()});
    g.font='500 13px "Libre Franklin",Arial,sans-serif';g.textAlign='center';
    for(const s of raw){
      const named=s.n.length>2,x=s.X+ox,y=s.Y+oy,near=Math.hypot(mx-x,my-y)<46;
      g.globalAlpha=1;g.beginPath();g.arc(x,y,(named?3.4:2.2)+(near?2:0)+.5*Math.sin(t*2+s.r*9),0,7);g.fill();
      if(near&&named)g.fillText(s.n.replace('_',' '),x,y-13);
    }
    g.globalAlpha=1;
  }
  const loop=n=>{if(on){draw(n);requestAnimationFrame(loop)}};
  hero.addEventListener('pointermove',e=>{const b=cv.getBoundingClientRect();mx=e.clientX-b.left;my=e.clientY-b.top;tx=mx/W-.5;ty=my/H-.5;if(still)draw(1e9)});
  hero.addEventListener('pointerleave',()=>{mx=my=-999;tx=ty=0});
  new ResizeObserver(size).observe(hero);size();
  if(!still)new IntersectionObserver(([e])=>{const was=on&&loop.go;on=e.isIntersecting;loop.go=1;if(on&&!was)requestAnimationFrame(loop)}).observe(hero);
}

// Experience: a grapevine (John 15:5) grows down its post as you read, and the filters.
const trail=$('.trail');
if(trail){
  const svg=$('svg',trail),vine=$('.vine',svg),leaves=$('.leaves',svg);let len=0;
  const LEAF='<path d="M0 0C3-9 9-13 13-8 18-12 23-6 20-1 25 3 18 10 13 7 9 13 1 9 0 0Z"/>';
  const GRAPES='<path d="M0 0 11 3" stroke="#a51c30" stroke-width="2"/>'+[[4,7],[11,7],[18,7],[7.5,13],[14.5,13],[11,19]].map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="3.7"/>').join('');
  const move=()=>{
    const b=trail.getBoundingClientRect(),p=still?1:Math.min(1,Math.max(.03,(innerHeight*.62-b.top)/b.height)),l=len*p,tip=vine.getPointAtLength(l).y;
    vine.style.strokeDasharray=l+' '+(len+20);
    for(const g of $$('.leaf',leaves))g.classList.toggle('on',g.dataset.y<=tip);
  };
  const build=()=>{
    const h=trail.offsetHeight-14;let d='M32 0',out='';
    for(let y=2;y<=h;y+=2)d+='L'+(32+19*Math.min(1,y/40)*Math.sin(y*Math.PI/60)).toFixed(1)+' '+y;
    for(let y=90,i=1,s=-1;y<h-20;y+=60,i++,s=-s)out+='<g transform="translate('+(32+19*s)+' '+y+') scale('+s+' 1)"><g class="leaf" data-y="'+y+'">'+(i%3?LEAF:GRAPES)+'</g></g>';
    vine.setAttribute('d',d);len=vine.getTotalLength();leaves.innerHTML=out;
    $$('.staff',svg).forEach(s=>s.setAttribute('d','M32 0V'+trail.offsetHeight));move();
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
