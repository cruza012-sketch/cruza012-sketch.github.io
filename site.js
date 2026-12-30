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
const SKY={
ophiuchus:['Rasalhague 17.58 12.56,k 16.96 9.38,Yed_Prior 16.24 -3.69,e 16.3 -4.69,z 16.62 -10.57,Sabik 17.17 -15.72,n 17.98 -9.77,Cebalrai 17.72 4.57,Unukalhai 15.74 6.43,sb 15.77 15.42,sg 15.94 15.66,sk 15.81 18.14,sd 15.58 10.54,se 15.85 4.48,sm 15.83 -3.43,sx 17.63 -15.4,sh 18.36 -2.9,Alya 18.94 4.2','Rasalhague-k k-Yed_Prior Yed_Prior-e e-z z-Sabik Sabik-Cebalrai Cebalrai-Rasalhague Yed_Prior-sm sm-se se-Unukalhai Unukalhai-sd sd-sb sb-sk sk-sg sg-sb Sabik-sx sx-n n-sh sh-Alya'],
draco:['Eltanin 17.94 51.49,Rastaban 17.51 52.3,n 17.54 55.18,x 17.89 56.87,Altais 19.21 67.66,e 19.8 70.27,c 18.35 72.73,z 17.15 65.71,h 16.4 61.51,t 16.03 58.57,Edasich 15.42 58.97,Thuban 14.07 64.38,k 12.56 69.79,l 11.52 69.33','Eltanin-Rastaban Rastaban-n n-x x-Eltanin x-Altais Altais-e e-c c-z z-h h-t t-Edasich Edasich-Thuban Thuban-k k-l'],
centaurus:['Rigil_Kentaurus 14.66 -60.83,Hadar 14.06 -60.37,e 13.66 -53.47,z 13.93 -47.29,h 14.59 -42.16,Menkent 14.11 -36.37,n 13.83 -41.69,i 13.34 -36.71,Muhlifain 12.69 -48.96,d 12.14 -50.72,l 11.6 -63.02','Rigil_Kentaurus-Hadar Hadar-e e-z z-n n-h n-Menkent n-i e-Muhlifain Muhlifain-d d-l'],
corona:['t 15.55 31.36,Nusakan 15.46 29.11,Alphecca 15.58 26.71,g 15.71 26.3,d 15.83 26.07,e 15.96 26.88,i 16.02 29.85','t-Nusakan Nusakan-Alphecca Alphecca-g g-d d-e e-i'],
hercules:['Rasalgethi 17.24 14.39,Kornephoros 16.5 21.49,Sarin 17.25 24.84,e 17.01 30.93,z 16.69 31.6,h 16.72 38.92,p 17.25 36.81,g 16.37 19.15,t 17.94 37.25,i 17.66 46.01,u 16.33 46.31,s 16.57 42.44,m 17.77 27.72,x 17.96 29.25','Rasalgethi-Kornephoros Rasalgethi-Sarin Kornephoros-g Kornephoros-z Sarin-e z-e z-h e-p p-h p-t t-i h-s s-u Sarin-m m-x'],
lyra:['Vega 18.62 38.78,e 18.74 39.67,z 18.75 37.61,d 18.91 36.9,Sulafat 18.98 32.69,Sheliak 18.83 33.36','Vega-e e-z z-Vega z-d d-Sulafat Sulafat-Sheliak Sheliak-z']};
const cv=$('.hero canvas');
if(cv){
  const [st,ln]=SKY[cv.dataset.sky], raw=st.split(',').map(s=>{const [n,r,d]=s.split(' ');return{n,r:+r,d:+d}});
  const md=raw.reduce((a,s)=>a+s.d,0)/raw.length, mr=raw.reduce((a,s)=>a+s.r,0)/raw.length, R=Math.PI/180;
  for(const s of raw){ // tangent-plane projection, east to the left as seen from Earth
    const a=(s.r-mr)*15*R,d=s.d*R,d0=md*R,c=Math.sin(d0)*Math.sin(d)+Math.cos(d0)*Math.cos(d)*Math.cos(a);
    s.x=-Math.cos(d)*Math.sin(a)/c; s.y=-(Math.cos(d0)*Math.sin(d)-Math.sin(d0)*Math.cos(d)*Math.cos(a))/c;
  }
  const by=Object.fromEntries(raw.map(s=>[s.n,s])), lines=ln.split(' ').map(p=>p.split('-').map(n=>by[n]));
  let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
  const dust=Array.from({length:150},()=>({x:rnd(),y:rnd(),r:.4+rnd()*.9,p:rnd()*6.3,z:.3+rnd()}));
  const g=cv.getContext('2d'), hero=cv.parentElement;
  let W,H,px=0,py=0,tx=0,ty=0,mx=-999,my=-999,on=true,t0=performance.now();
  function size(){
    const q=Math.min(devicePixelRatio||1,2), h=cv.getBoundingClientRect(), b=$('.sky').getBoundingClientRect();
    W=h.width;H=h.height;cv.width=W*q;cv.height=H*q;g.setTransform(q,0,0,q,0,0);
    const X=raw.map(s=>s.x),Y=raw.map(s=>s.y),x0=Math.min(...X),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y);
    const bw=b.width-44,bh=b.height-84,k=Math.min(bw/(x1-x0),bh/(y1-y0));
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

// Experience: a serpent climbs down the staff as you read, and the filters.
const trail=$('.trail');
if(trail){
  const svg=$('svg',trail),snake=$('.snake',svg),head=$('.head',svg);let len=0;
  const move=()=>{
    const b=trail.getBoundingClientRect(),p=still?1:Math.min(1,Math.max(.03,(innerHeight*.62-b.top)/b.height)),l=len*p;
    snake.style.strokeDasharray=l+' '+(len+20);
    const a=snake.getPointAtLength(l),c=snake.getPointAtLength(Math.max(0,l-3));
    head.setAttribute('transform','translate('+a.x+' '+a.y+') rotate('+Math.atan2(a.y-c.y,a.x-c.x)*180/Math.PI+')');
  };
  const build=()=>{
    const h=trail.offsetHeight-14;let d='M32 0';
    for(let y=2;y<=h;y+=2)d+='L'+(32+19*Math.min(1,y/40)*Math.sin(y*Math.PI/60)).toFixed(1)+' '+y;
    snake.setAttribute('d',d);len=snake.getTotalLength();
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
