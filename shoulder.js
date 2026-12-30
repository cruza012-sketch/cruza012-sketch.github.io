// The 3D shoulder. Units are millimetres, and the origin is the centre of the humeral head.
import * as T from './three.min.js';

// Which part opens which page, and how the camera looks at it.
// yaw and pitch are in degrees (0 is the front, 180 is the back); r is the radius to fit on screen.
export const PARTS={
  scapula:{page:'education',title:'Education',name:'Scapula',yaw:196,pitch:8,r:92,at:[48,-40,-28],pin:[66,-114,-60],out:[1,-.1]},
  humerus:{page:'experience',title:'Experience',name:'Humerus',yaw:-28,pitch:4,r:165,at:[-20,-125,0],pin:[-36,-72,-2],out:[-1,0]},
  biceps:{page:'certifications',title:'Certifications',name:'Biceps',yaw:22,pitch:2,r:165,at:[-18,-130,10],pin:[-14,-150,26],out:[1,-.35]},
  cuff:{page:'skills',title:'Skills',name:'Rotator cuff',yaw:214,pitch:20,r:88,at:[36,-28,-28],pin:[-12,17,2],out:[-1,.35]},
  clavicle:{page:'contact',title:'Contact',name:'Clavicle',yaw:6,pitch:30,r:92,at:[80,26,18],pin:[85,33,28],out:[.35,1]},
};
const HOME={yaw:-24,pitch:7,r:182,at:[14,-62,0]};
const LOOK={ // base colour, end (tendon) colour, fibre strength
  humerus:['#cfe3dc','#cfe3dc',0],scapula:['#cfe3dc','#cfe3dc',0],clavicle:['#cfe3dc','#cfe3dc',0],
  biceps:['#0f8f8a','#b9d8d0',1],cuff:['#0c7f86','#b9d8d0',1],
  ribs:['#1d5a5e','#1d5a5e',0],forearm:['#cfe3dc','#cfe3dc',0],
};
const rad=Math.PI/180,clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};

async function load(){
  const res=await fetch('shoulder.bin?v=8');if(!res.ok)throw new Error('model '+res.status);
  const buf=await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const n=new DataView(buf).getUint32(0,true),head=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,n)));
  let o=4+n;
  for(const p of head.parts){
    const q=new Int16Array(buf.slice(o,o+=p.v*6)),pos=new Float32Array(p.v*3);
    for(let k=0;k<3;k++)for(let i=0,s=0;i<p.v;i++){s+=q[k*p.v+i];pos[i*3+k]=s/50}
    const d=new Int32Array(buf.slice(o,o+=p.f*12)),idx=new Uint16Array(p.f*3);
    for(let i=0,s=0;i<idx.length;i++)idx[i]=s+=d[i];
    p.geo=new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(pos,3)).setIndex(new T.BufferAttribute(idx,1));
    p.geo.computeVertexNormals();
  }
  return head;
}

function material(group,axis,geo){
  const [a,b,fibre]=LOOK[group],ghost=group==='ribs'?1:0;
  const p=geo.attributes.position,ax=new T.Vector3(...axis),v=new T.Vector3();let lo=1e9,hi=-1e9;
  for(let i=0;i<p.count;i++){const s=v.fromBufferAttribute(p,i).dot(ax);lo=Math.min(lo,s);hi=Math.max(hi,s)}
  geo.setAttribute('rest',p.clone());
  const u={uEnd:{value:new T.Color(b)},uAxis:{value:ax},uSpan:{value:new T.Vector2(lo,hi)},uFibre:{value:fibre},
    uGhost:{value:ghost},uHot:{value:0}};
  const m=new T.MeshStandardMaterial({color:a,roughness:fibre?.5:.62,transparent:true,depthWrite:!ghost});
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,u);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 rest;varying vec3 vRest;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvRest=rest;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vRest;uniform vec3 uEnd,uAxis;uniform vec2 uSpan;uniform float uFibre,uGhost,uHot;
float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
    .replace('#include <color_fragment>',`#include <color_fragment>
float along=dot(vRest,uAxis);vec3 across=vRest-uAxis*along;
float strand=vn(across*1.1+uAxis*along*.035)*.6+vn(across*2.3+uAxis*along*.06)*.4;
float t=(along-uSpan.x)/(uSpan.y-uSpan.x);
float tendon=uFibre*smoothstep(.3,.5,abs(t-.5)+(strand-.5)*.12);
diffuseColor.rgb=mix(diffuseColor.rgb*mix(1.,.45+strand*1.05,uFibre),uEnd*(.75+.4*strand),tendon);
diffuseColor.rgb*=mix(.92+.13*vn(vRest*.22),1.,uFibre);`)
    .replace('#include <opaque_fragment>',`
float rim=pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),2.6);
outgoingLight+=vec3(.10,.72,.68)*rim*(.5+uHot*.9)+diffuseColor.rgb*vec3(.12,.75,.70)*uHot*.55;
vec3 glass=vec3(.10,.55,.54);
outgoingLight=mix(outgoingLight,glass,uGhost);
diffuseColor.a=mix(1.,.025+rim*.42,uGhost);
#include <opaque_fragment>`);
  };
  m.userData.u=u;return m;
}

export async function start({page,still,open}){
  const box=document.querySelector('#stage');
  const gl=new T.WebGLRenderer({antialias:true,alpha:true});
  const model=await load();
  gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFSoftShadowMap;
  box.append(gl.domElement);
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(24,1,50,6000);
  scene.add(new T.HemisphereLight('#bff3ee','#06282b',1.25));
  const key=new T.DirectionalLight('#fff6e8',2.7),back=new T.DirectionalLight('#35e0d2',1.6);
  key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.0006;key.shadow.normalBias=1.2;key.shadow.radius=4;
  Object.assign(key.shadow.camera,{left:-330,right:330,top:330,bottom:-330,near:100,far:1600});
  scene.add(key,key.target,back,back.target);

  // Every part is a mesh. Muscles carry a weight per vertex: 0 stays with the trunk, 1 moves with the arm.
  const rest=new T.Vector3(...model.arm),meshes=[],groups={};
  for(const p of model.parts){
    const mesh=new T.Mesh(p.geo,material(p.g,p.axis,p.geo)),pos=p.geo.attributes.position;
    mesh.userData={g:p.g,ghost:p.g==='ribs'?1:0,hot:0};
    mesh.castShadow=mesh.receiveShadow=p.g!=='ribs';
    if(p.g==='biceps'||p.g==='cuff'){
      const w=new Float32Array(pos.count),v=new T.Vector3();
      for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i);
        w[i]=p.g==='biceps'?smooth(-12,85,v.dot(rest)):1-smooth(-6,48,v.x)}
      mesh.userData.w=w;mesh.frustumCulled=false;pos.setUsage(T.DynamicDrawUsage);
    }
    if(p.g==='ribs')mesh.renderOrder=3;
    scene.add(mesh);meshes.push(mesh);(groups[p.g]??=[]).push(mesh);
  }
  const solid=meshes.filter(m=>PARTS[m.userData.g]);

  // The arm
  const I=new T.Quaternion(),armQ=new T.Quaternion(),aim=rest.clone(),arm=rest.clone();
  const limit=d=>{ // keep the arm inside a believable range: wide out to the side and front, narrow toward the ribs and back
    const ang=rest.angleTo(d);if(ang<1e-4)return d;
    const s=d.clone().addScaledVector(rest,-d.dot(rest)).normalize();
    const max=(s.x<0?(s.z<0?52+s.z*18:62):s.z>0?14+44*s.z*s.z:12)*rad;
    if(ang>max)d.copy(rest).multiplyScalar(Math.cos(max)).addScaledVector(s,Math.sin(max));
    return d};
  const pose=()=>{
    armQ.setFromUnitVectors(rest,arm);
    const q=new T.Quaternion(),v=new T.Vector3();
    for(const m of meshes){
      const {g,w}=m.userData;
      if(g==='humerus'||g==='forearm')m.quaternion.copy(armQ);
      else if(w){
        const p=m.geometry.attributes.position,r=m.geometry.attributes.rest;
        for(let i=0;i<w.length;i++){v.fromBufferAttribute(r,i);if(w[i])v.applyQuaternion(q.slerpQuaternions(I,armQ,w[i]));p.setXYZ(i,v.x,v.y,v.z)}
        p.needsUpdate=true;m.geometry.computeVertexNormals();m.geometry.boundingSphere=null;m.geometry.boundingBox=null;
      }
    }
  };

  // Camera: `want` is the goal, `now` eases toward it.
  let W=1,H=1,view=page,hover=null,labelHover=null,dirty=true,armDirty=true,moving=false;
  const want={},now={};
  const frame=()=>{
    const narrow=W<=820,home=view==='home'||!Object.values(PARTS).some(p=>p.page===view);
    return narrow?{x:W/2,y:home?H*.36:56+(H-90)/2,w:W*(home?.86:.9),h:home?H*.56:H-100}
      :home?{x:W*.33,y:H*.53,w:W*.56,h:H*.86}:{x:W*.235,y:H*.53,w:W*.42,h:H*.8}};
  const settle=(reset)=>{
    const p=Object.values(PARTS).find(p=>p.page===view)||HOME,f=frame();
    if(reset){let y=p.yaw;const c=now.yaw??y;y+=Math.round((c-y)/360)*360;want.yaw=y;want.pitch=p.pitch}
    want.x=p.at[0];want.y=p.at[1];want.z=p.at[2];want.cx=f.x;want.cy=f.y;
    want.d=p.r/Math.sin(12*rad)*Math.max(H/f.h,H/f.w);
  };
  const active=()=>Object.keys(PARTS).find(k=>PARTS[k].page===view);

  // Pins stick to the nearest point on the part's surface, so they follow it when it moves.
  const nearest=(g,p)=>{let best={d:1e9};const q=new T.Vector3();
    for(const mesh of groups[g]){const r=mesh.geometry.attributes.rest;
      for(let i=0;i<r.count;i++){const d=q.fromBufferAttribute(r,i).distanceToSquared(p);if(d<best.d)best={d,i,mesh}}}
    return best};

  // Labels are real links, so the keyboard and screen readers can use them too.
  const lines=document.createElementNS('http://www.w3.org/2000/svg','svg');lines.setAttribute('aria-hidden','true');
  const tags=document.createElement('div');tags.className='tags';tags.append(lines);
  const labels=Object.entries(PARTS).map(([g,p])=>{
    const a=document.createElement('a'),line=document.createElementNS(lines.namespaceURI,'path'),dot=document.createElementNS(lines.namespaceURI,'circle');
    a.href=p.page+'.html';a.innerHTML=`${p.title}<small>${p.name}</small>`;dot.setAttribute('r',3.5);
    a.onpointerenter=a.onfocus=()=>{labelHover=g;wake()};a.onpointerleave=a.onblur=()=>{labelHover=null;wake()};
    lines.append(line,dot);tags.append(a);
    return {g,a,line,dot,pin:nearest(g,new T.Vector3(...p.pin)),out:p.out,at:[0,0]}});
  box.append(tags);

  const v=new T.Vector3(),ray=new T.Raycaster(),mouse=new T.Vector2(),c0=new T.Vector3();
  const project=(p,o)=>{o.copy(p).project(cam);return o.set((o.x+1)/2*W,(1-o.y)/2*H,o.z)};
  function place(){
    const pts=labels.map(l=>{
      v.fromBufferAttribute(l.pin.mesh.geometry.attributes.position,l.pin.i).applyQuaternion(l.pin.mesh.quaternion);project(v,c0);l.at=[c0.x,c0.y];
      const narrow=W<=820,k=narrow?34:Math.min(W*.075,110),side=Math.cos((now.yaw-0)*rad)>=0?1:-1;
      const tw=l.a.offsetWidth,th=l.a.offsetHeight,ox=l.out[0]*side;
      let x=c0.x+ox*k+(ox<0?-tw:0),y=c0.y-l.out[1]*k-th/2;
      x=clamp(x,12,(narrow?W-12:W*.565)-tw);y=clamp(y,narrow?70:88,H-th-12);
      return {l,px:c0.x,py:c0.y,x,y,tw,th};
    }).sort((a,b)=>a.y-b.y);
    for(let n=0;n<3;n++)for(let i=0;i<pts.length;i++)for(let j=i+1;j<pts.length;j++){
      const a=pts[i],b=pts[j];
      if(a.x<b.x+b.tw+8&&b.x<a.x+a.tw+8&&a.y<b.y+b.th+6&&b.y<a.y+a.th+6)b.y=a.y+a.th+6;
    }
    for(const {l,px,py,x,y,tw,th} of pts){
      l.a.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
      const left=x+tw/2<px,ex=left?x+tw+6:x-6,ey=y+th/2;
      const inside=px>x-6&&px<x+tw+6;
      l.line.setAttribute('d',inside?`M${px} ${py}V${y>py?y-3:y+th+3}`:`M${px} ${py}L${ex} ${ey}`);
      l.dot.setAttribute('cx',px);l.dot.setAttribute('cy',py);
      const on=(labelHover||hover)===l.g;
      for(const e of [l.a,l.line,l.dot])e.classList.toggle('on',on);
    }
  }

  let raf=0,last=0;
  const wake=()=>{dirty=true;if(!raf){last=0;raf=requestAnimationFrame(tick)}};
  function tick(t){
    raf=0;const dt=last?Math.min(.05,(t-last)/1000):.016;last=t;
    const k=still?1:1-Math.exp(-dt*5.2),fast=still?1:1-Math.exp(-dt*12);let busy=false;
    for(const n in want){
      const s=n==='yaw'||n==='pitch'?(moving==='orbit'?1:k):k,d=want[n]-now[n];
      now[n]+=d*s;if(Math.abs(d)>.02)busy=true;else now[n]=want[n];
    }
    if(arm.angleTo(aim)>.0008){
      arm.lerp(aim,still?1:moving==='arm'?fast:1-Math.exp(-dt*3)).normalize();armDirty=busy=true}
    if(armDirty){pose();armDirty=false}
    const sel=active(),hot=labelHover||hover;
    for(const m of meshes){
      const d=m.userData,g=d.g,u=m.material.userData.u;
      const ghost=g==='ribs'?1:sel?(g===sel||(sel==='humerus'&&g==='forearm')?0:(hot===g?.55:1)):0,hh=hot===g?1:0;
      for(const [n,x] of [['uGhost',ghost],['uHot',hh]]){const e=x-u[n].value;if(Math.abs(e)>.004){u[n].value+=e*fast;busy=true}else u[n].value=x}
      const see=u.uGhost.value<.5;m.material.depthWrite=see;m.castShadow=see;m.renderOrder=see?0:3;
    }
    const y=now.yaw*rad,p=now.pitch*rad;
    c0.set(now.x,now.y,now.z);
    cam.position.set(Math.sin(y)*Math.cos(p),Math.sin(p),Math.cos(y)*Math.cos(p)).multiplyScalar(now.d).add(c0);
    cam.lookAt(c0);cam.setViewOffset(W,H,W/2-now.cx,H/2-now.cy,W,H);cam.updateMatrixWorld();
    // The lights follow the camera so the part you are facing is always lit from the upper left.
    v.set(-.55,.75,.8).applyQuaternion(cam.quaternion).multiplyScalar(800);key.position.copy(c0).add(v);key.target.position.copy(c0);
    v.set(.9,.25,-.8).applyQuaternion(cam.quaternion).multiplyScalar(800);back.position.copy(c0).add(v);back.target.position.copy(c0);
    gl.render(scene,cam);place();
    if(busy)raf=requestAnimationFrame(tick);else{last=0;dirty=false}
  }

  const pick=e=>{
    const b=gl.domElement.getBoundingClientRect();
    mouse.set((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2);ray.setFromCamera(mouse,cam);
    if(view==='home')for(const l of labels)if(Math.hypot(e.clientX-b.left-l.at[0],e.clientY-b.top-l.at[1])<13)return l.g;
    const hits=ray.intersectObjects(solid,false);if(!hits.length)return null;
    const sel=active();if(sel&&hits.some(h=>h.object.userData.g===sel))return sel;
    return hits[0].object.userData.g};

  // Pointer: press the arm to move it, press anything else to turn the view, tap a part to open its page.
  let down=null,queued=null;
  const el=gl.domElement;
  el.addEventListener('pointerdown',e=>{
    if(e.button||down)return;
    const g=pick(e);down={id:e.pointerId,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,g,far:false};
    el.setPointerCapture(e.pointerId)});
  el.addEventListener('pointermove',e=>{
    if(!down){
      if(e.pointerType!=='mouse')return;
      if(!queued)requestAnimationFrame(()=>{const q=queued;queued=null;if(down)return;const g=pick(q);
        if(g!==hover){hover=g;el.style.cursor=g?'pointer':'grab';wake()}});
      queued=e;return}
    if(e.pointerId!==down.id)return;
    if(!down.far&&Math.hypot(e.clientX-down.sx,e.clientY-down.sy)<6)return;
    if(!down.far){down.far=true;moving=(down.g==='humerus'||down.g==='biceps')&&(!active()||active()===down.g)?'arm':'orbit';box.classList.add('used');el.style.cursor='grabbing'}
    const dx=e.clientX-down.x,dy=e.clientY-down.y;down.x=e.clientX;down.y=e.clientY;
    if(moving==='arm'){
      const s=2*now.d*Math.tan(12*rad)/H/210;
      v.set(dx*s,-dy*s,0).applyQuaternion(cam.quaternion);aim.add(v).normalize();limit(aim);
    }else{want.yaw=now.yaw-dx*.35;want.pitch=clamp(now.pitch+dy*.3,-50,80)}
    wake()});
  const up=e=>{
    if(!down||e.pointerId!==down.id)return;
    const d=down;down=null;moving=false;el.style.cursor=hover?'pointer':'grab';
    if(e.type==='pointerup'&&!d.far&&d.g&&PARTS[d.g].page!==view)open(PARTS[d.g].page);
    if(e.pointerType!=='mouse')hover=null;wake()};
  el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
  el.addEventListener('pointerleave',()=>{if(!down&&hover){hover=null;wake()}});

  const size=()=>{
    W=box.clientWidth;H=box.clientHeight;gl.setPixelRatio(Math.min(devicePixelRatio,2));gl.setSize(W,H,false);
    cam.aspect=W/H;cam.updateProjectionMatrix();lines.setAttribute('viewBox',`0 0 ${W} ${H}`);
    const first=now.x===undefined;settle(first);
    for(const n in want)if(first||n==='cx'||n==='cy'||n==='d')now[n]=want[n];
    wake()};
  new ResizeObserver(size).observe(box);size();
  document.fonts?.ready.then(wake);

  // On arrival the arm lifts slightly, to show that the joint moves.
  if(!still){aim.set(-.52,-.84,.16).normalize();limit(aim)}
  wake();requestAnimationFrame(()=>box.classList.add('ready'));
  return {focus(p){view=p;hover=labelHover=null;settle(true);wake()},
    debug:{want,now,aim,wake,arm,limit}};
}
