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

// Home: two neurons meet at a junction. Synapses in use get stronger; microglia prune the idle ones.
const cv=$('#synapse');
if(cv){
  const g=cv.getContext('2d'),N=13,TAU=Math.PI*2,rand=(a,b)=>a+Math.random()*(b-a);
  const soma=[{f:0,s:1},{f:0,s:5}],glia={x:9999,y:0,t:null,eat:0},syn=Array.from({length:N},()=>({n:0,w:0,hit:0,wait:0,seed:rand(0,9),jx:rand(-6,6),jy:rand(-1,1)}));
  let W=0,H=0,dots=[],sparks=[],mouse=null,phase,clock,volley=0,last=0,on=false,time=0;
  const wire=(p,q,seed)=>Array.from({length:31},(_,i)=>{ // a slightly wavy branch from cell body to synapse
    const t=i/30,u=1-t,dy=(q.y-p.y)*.5,k=Math.sin(t*Math.PI)*5;
    return{x:p.x*(u*u*u+3*u*u*t)+q.x*(3*u*t*t+t*t*t)+Math.sin(t*10+seed)*k,y:p.y*u*u*u+3*u*u*t*(p.y+dy*.5)+3*u*t*t*(q.y-dy)+q.y*t*t*t};
  });
  const cycle=()=>{ // regrow everything, and pick which synapses will be busy this time
    phase='grow';clock=0;const side=syn.map(()=>Math.random()<.5);
    syn.forEach((s,i)=>{s.busy=i<N-1&&(i%2===1)===side[i>>1];s.dead=false;s.w=.35;s.wait=s.n>0?0:rand(0,1.2)});
  };
  const size=()=>{
    const q=Math.min(devicePixelRatio||1,2);W=cv.clientWidth;H=cv.clientHeight;cv.width=W*q;cv.height=H*q;g.setTransform(q,0,0,q,0,0);
    Object.assign(soma[0],{x:W*.47,y:H*.15});Object.assign(soma[1],{x:W*.53,y:H*.85});
    syn.forEach((s,i)=>{s.x=W*(.05+.9*i/(N-1))+s.jx;s.y=H*(.5+.07*Math.sin(i*1.7)+.015*s.jy);
      s.up=wire(soma[0],{x:s.x,y:s.y-10},s.seed);s.down=wire(soma[1],{x:s.x,y:s.y+10},s.seed+3)});
    if(still)draw();
  };
  const near=s=>mouse&&Math.hypot(mouse.x-s.x,mouse.y-s.y)<30;
  const release=s=>{s.hit=1;s.w=Math.min(1,s.w+.17);for(let i=0;i<8;i++)dots.push({x:s.x+rand(-5,5),y:s.y-6,vx:rand(-9,9),vy:rand(22,42),life:.5})};
  function step(d){
    time+=d;clock+=d;volley-=d;
    for(const s of syn){
      if(s.dead)s.n=Math.max(0,s.n-d*.9);else if((s.wait-=d)<0)s.n=Math.min(1,s.n+d*.6);
      s.w=Math.max(.12,s.w-d*.04);s.hit=Math.max(0,s.hit-d*2);
      if(near(s)&&!s.dead&&s.n===1){s.busy=true;s.w=Math.min(1,s.w+d*.9);if(s.hit<.1)release(s)}
    }
    if(volley<0){volley=1.15;soma[0].f=1;for(const s of syn)if(s.n===1&&!s.dead&&(s.busy||Math.random()<.07))sparks.push({s,t:-rand(0,.25),up:true})}
    sparks=sparks.filter(p=>{p.t+=d*1.25;if(p.s.dead)return false;if(p.t<1)return true;if(p.up){release(p.s);p.up=false;p.t=-.12;return true}soma[1].f=1;return false});
    dots=dots.filter(p=>{p.x+=p.vx*d;p.y+=p.vy*d;return(p.life-=d)>0});
    for(const c of soma)c.f=Math.max(0,c.f-d*1.8);
    if(phase==='grow'&&clock>5){phase='prune';glia.x=-30;glia.y=H*.5;glia.t=null}
    if(phase==='prune'){
      if(!glia.t||glia.t.busy){glia.eat=0;glia.t=syn.filter(s=>!s.dead&&!s.busy).sort((a,b)=>Math.hypot(a.x-glia.x,a.y-glia.y)-Math.hypot(b.x-glia.x,b.y-glia.y))[0]}
      if(!glia.t){phase='rest';clock=0}
    }
    const to=phase==='prune'?glia.t:{x:W+60,y:H*.45},dx=to.x-glia.x,dy=to.y-glia.y,r=Math.hypot(dx,dy);
    if(r>4){const v=Math.min(r,110*d);glia.x+=dx/r*v;glia.y+=dy/r*v+Math.sin(time*4)*.3}
    else if(phase==='prune'&&(glia.eat+=d)>.5){glia.t.dead=true;for(let i=0;i<12;i++){const a=rand(0,TAU);dots.push({x:glia.t.x,y:glia.t.y,vx:Math.cos(a)*30,vy:Math.sin(a)*30,life:.6})}glia.t=null}
    if(phase==='rest'&&clock>6)cycle();
  }
  const line=(p,n,thick,thin,a)=>{g.globalAlpha=1;g.strokeStyle='rgb('+[165,28,48].map(c=>Math.round(c+(255-c)*a))+')';const e=n*30;for(let i=0;i<e;i++){const f=Math.min(1,e-i),A=p[i],B=p[i+1];g.lineWidth=thick+(thin-thick)*i/30;g.beginPath();g.moveTo(A.x,A.y);g.lineTo(A.x+(B.x-A.x)*f,A.y+(B.y-A.y)*f);g.stroke()}};
  const disc=(x,y,r)=>{g.beginPath();g.arc(x,y,Math.max(0,r),0,TAU);g.fill()};
  function cell(c){
    const r=Math.min(W,H)*.052;g.globalAlpha=1;g.fillStyle='#fff';
    if(c.f){g.globalAlpha=c.f*.25;disc(c.x,c.y,r*(1.4+(1-c.f)*1.2));g.globalAlpha=1}
    g.beginPath();for(let a=0;a<=TAU+.01;a+=.15){const k=r*(1+.16*Math.sin(a*3+c.s)+.07*Math.sin(a*5+time));g.lineTo(c.x+Math.cos(a)*k*1.12,c.y+Math.sin(a)*k)}g.fill();
    g.fillStyle='#a51c30';disc(c.x,c.y,r*.38);
  }
  function draw(){
    g.clearRect(0,0,W,H);g.strokeStyle=g.fillStyle='#fff';g.lineCap='round';
    soma.forEach((c,j)=>{ // short dendrites on the far side of each cell body
      for(let i=0;i<5;i++){const a=(j?.5:-.5)*Math.PI+(i-2)*.62,l=H*(.105+.03*Math.sin(i*2.3+c.s)),m=a+.25*Math.sin(i*4+time*.6),p={x:c.x+Math.cos(a)*l,y:c.y+Math.sin(a)*l};
        g.strokeStyle='#fff';g.lineWidth=3.4;g.beginPath();g.moveTo(c.x,c.y);g.quadraticCurveTo(c.x+Math.cos(m)*l*.55,c.y+Math.sin(m)*l*.55,p.x,p.y);g.stroke();
        g.lineWidth=1.6;for(const e of[-.45,.4]){g.beginPath();g.moveTo(p.x,p.y);g.lineTo(p.x+Math.cos(a+e)*l*.3,p.y+Math.sin(a+e)*l*.3);g.stroke()}}
    });
    for(const s of syn){
      if(!s.n)continue;const a=.3+.65*s.w,b=s.n===1?1:0;
      line(s.up,s.n,2.6,.9+s.w*1.3,a);line(s.down,s.n,2.6,.9+s.w*1.3,a);
      const u=s.up[Math.round(s.n*30)],d=s.down[Math.round(s.n*30)],r=(2.4+4.6*s.w+s.hit*1.6)*(.5+.5*b);
      g.globalAlpha=Math.min(1,a+.15);disc(u.x,u.y,r);
      if(b){g.strokeStyle='#fff';g.lineWidth=2+s.w*1.5;g.beginPath();g.arc(d.x,d.y-3,r+1.5,.12*Math.PI,.88*Math.PI);g.stroke();if(s.hit){g.globalAlpha=s.hit*.28;disc(s.x,s.y,20)}}
    }
    for(const p of sparks)if(p.t>0){const k=p.up?p.s.up:p.s.down,q=k[Math.round((p.up?p.t:1-p.t)*30)];g.globalAlpha=.3;disc(q.x,q.y,7);g.globalAlpha=1;disc(q.x,q.y,3.2)}
    for(const p of dots){g.globalAlpha=Math.min(1,p.life*3);disc(p.x,p.y,1.7)}
    soma.forEach(cell);
    if(glia.x>-28&&glia.x<W+28){ // the microglial cell
      g.globalAlpha=1;g.strokeStyle='#ffc9a8';g.fillStyle='#ffc9a8';
      for(let i=0;i<8;i++){const a=i*TAU/8+Math.sin(time*2+i)*.3,l=17+6*Math.sin(time*3+i*2)-glia.eat*12,b=a+Math.sin(time*3+i)*.5,x=glia.x+Math.cos(a)*l,y=glia.y+Math.sin(a)*l;
        g.lineWidth=2.4;g.beginPath();g.moveTo(glia.x,glia.y);g.quadraticCurveTo(glia.x+Math.cos(b)*l*.6,glia.y+Math.sin(b)*l*.6,x,y);g.stroke();
        g.lineWidth=1.4;for(const e of[-.5,.5]){g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a+e)*6,y+Math.sin(a+e)*6);g.stroke()}}
      disc(glia.x,glia.y,8+glia.eat*6);g.fillStyle='#7d1222';disc(glia.x,glia.y,3);
    }
    g.globalAlpha=1;
  }
  const loop=t=>{if(!on)return;step(Math.min(.05,(t-last)/1000));last=t;draw();requestAnimationFrame(loop)};
  const point=e=>{const b=cv.getBoundingClientRect();mouse={x:e.clientX-b.left,y:e.clientY-b.top}};
  cv.addEventListener('pointermove',point);cv.addEventListener('pointerdown',point);cv.addEventListener('pointerleave',()=>mouse=null);
  cycle();if(still)syn.forEach(s=>{s.n=s.busy?1:0;s.w=.9});
  new ResizeObserver(size).observe(cv);size();
  if(!still)new IntersectionObserver(([e])=>{const go=e.isIntersecting&&!on;on=e.isIntersecting;if(go){last=performance.now();requestAnimationFrame(loop)}}).observe(cv);
}

// Experience: signals run down the axon and cross a synapse to each job. Filtering prunes the other branches.
const trail=$('.trail');
if(trail){
  const svg=$('svg',trail),live=$('.live',svg),myelin=$('.myelin',svg),signal=$('.signal',svg),spark=$('.spark',svg),twigs=$('.branches',svg);
  const buttons=$$('.filters button'),items=$$('.item',trail);let h=0,tip=9,links=[],y=0,last=0,turn=0;
  const move=()=>{
    const b=trail.getBoundingClientRect();tip=9+(h-18)*(still?1:Math.min(1,Math.max(0,(innerHeight*.6-b.top)/b.height)));
    live.setAttribute('d','M32 0V'+tip);signal.setAttribute('cy',tip);
    for(const r of myelin.children)r.classList.toggle('on',+r.getAttribute('y')+20<=tip);
    for(const l of links){const on=l.y<=tip;l.el.classList.toggle('on',on);l.item.classList.toggle('lit',on)}
  };
  const build=()=>{
    h=trail.offsetHeight;links=items.filter(e=>!e.hidden).map(item=>{const c=$('.logo',item).offsetTop+46;return{item,c,y:c-26}});
    twigs.innerHTML=links.map(({c,y})=>'<g class="branch"><path pathLength="1" d="M32 '+y+'C34 '+(c+4)+' 60 '+(c-8)+' 88 '+c+'"/><circle class="bulb" cx="91" cy="'+c+'" r="7"/><path class="cup" pathLength="1" d="M104 '+(c-11)+'q7 11 0 22"/>'+[-5,-2,1,4].map((d,i)=>'<circle class="dot" cx="'+(95+i%2)+'" cy="'+(c+d)+'" r="1.8"/>').join('')+'</g>').join('');
    links.forEach((l,i)=>l.el=twigs.children[i]);
    let out='';for(let y=24;y+44<h;y+=54)if(!links.some(l=>l.y>y-6&&l.y<y+48))out+='<rect x="25" y="'+y+'" width="14" height="42" rx="7"/>';
    myelin.innerHTML=out;$('.axon',svg).setAttribute('d','M32 0V'+h);svg.getBoundingClientRect();move();
  };
  const fire=l=>{l.el.classList.remove('fire');l.el.getBoundingClientRect();l.el.classList.add('fire');l.item.classList.add('hit');setTimeout(()=>l.item.classList.remove('hit'),450)};
  const run=t=>{
    const from=y;y+=Math.min(.05,(t-last)/1000)*420;last=t;
    for(const l of links)if(l.y>from&&l.y<=y&&l.y<=tip)fire(l);
    if(y>tip+120)y=Math.max(0,-trail.getBoundingClientRect().top-60);
    spark.setAttribute('cy',Math.min(y,tip));spark.style.opacity=y<tip?1:0;requestAnimationFrame(run);
  };
  new ResizeObserver(build).observe(trail);build();
  addEventListener('scroll',move,{passive:true});addEventListener('resize',move);
  if(!still)requestAnimationFrame(t=>{last=t;run(t)});
  items.forEach((e,i)=>e.style.viewTransitionName='job'+i);
  for(const b of buttons)b.onclick=()=>{
    const me=++turn,hide=e=>b.textContent!=='All'&&b.textContent!==e.dataset.group;
    buttons.forEach(o=>o.setAttribute('aria-pressed',o===b));
    const cut=links.filter(l=>hide(l.item)&&l.el.classList.contains('on'));cut.forEach(l=>l.el.classList.add('pruned'));
    const go=()=>{items.forEach(e=>e.hidden=hide(e));build()};
    setTimeout(()=>{if(me===turn)document.startViewTransition&&!still?document.startViewTransition(go):go()},cut.length&&!still&&svg.clientWidth?520:0);
  };
}

const copy=$('#copy');
if(copy)copy.onclick=async()=>{
  try{await navigator.clipboard.writeText('cruza012@umn.edu');copy.textContent='Email address copied'}
  catch{copy.textContent='Copying is blocked. Select the address instead.'}
};
const pr=$('#print');if(pr)pr.onclick=()=>print();
