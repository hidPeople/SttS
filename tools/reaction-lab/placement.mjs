// Logical pixels. Default expanded battle log in BattleScene.createBattleLogPanel.
export const logBox={left:300,top:150,right:580,bottom:498};
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));

// Khachiyan iteration in 2D. Expand once to enclose every point even when
// stopped early. The small diagonal term handles missing/collinear part data.
export function enclosingEllipse(points){
  const weights=points.map(()=>1/points.length);
  const sum=fn=>points.reduce((n,p,i)=>n+weights[i]*fn(p),0);
  for(let k=0;;k++){
    const x=sum(p=>p.x),y=sum(p=>p.y);
    const a=sum(p=>(p.x-x)**2)+.01,b=sum(p=>(p.x-x)*(p.y-y)),d=sum(p=>(p.y-y)**2)+.01;
    const angle=Math.atan2(2*b,a-d)/2,cos=Math.cos(angle),sin=Math.sin(angle);
    const delta=Math.hypot(a-d,2*b),u=(a+d+delta)/2,v=(a+d-delta)/2;
    const distances=points.map(p=>((p.x-x)*cos+(p.y-y)*sin)**2/u+((p.y-y)*cos-(p.x-x)*sin)**2/v);
    const max=Math.max(...distances);
    if(max<2.001||k>=240)return {x,y,angle,cos,sin,rx:Math.sqrt(u*Math.max(2,max)),ry:Math.sqrt(v*Math.max(2,max))};
    const step=(max-2)/(3*max),index=distances.indexOf(max);
    for(let i=0;i<weights.length;i++)weights[i]=weights[i]*(1-step)+(i===index?step:0);
  }
}

export function ellipseDistance({x,y},e){
  const dx=x-e.x,dy=y-e.y;
  return Math.hypot((dx*e.cos+dy*e.sin)/e.rx,(dy*e.cos-dx*e.sin)/e.ry);
}

export function bounds(s,behind){
  return behind?{...s,right:Math.min(s.right,logBox.left)}:s;
}
export function allowedBounds(s,behind){
  const b=bounds(s,behind);
  return {left:b.left-s.spillLeft,right:b.right+s.spillRight,
    top:b.top-s.spillTop,bottom:b.bottom+s.spillBottom};
}
export function bodyZones(guard,s){
  return s.split&&guard.split?guard.split:[guard.ellipse];
}
function overlap(a,b){
  return Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*
    Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
}
function rect({x,y},w,h){
  return {left:x-w,right:x+w,top:y-h,bottom:y+h};
}

// Use the final fitted position, including the aimed tail or thought dots.
// Reserve the resting frame once, independent of the entrance animation.
export function hoverBounds({geometry:g,placement:p}){
  if(!p.scale)return null;
  const k=g.scale*p.scale;
  const pad=g.cry||g.comic?Math.max(g.w,g.h)*.18:
    g.outline==='puff'||g.outline==='cloud'?g.swell:0;
  const vertical=(g.h+pad+g.strokeWidth)*k;
  const y=p.y+g.y*p.scale;
  let top=y-vertical,bottom=y+vertical;
  if(p.tip){top=Math.min(top,p.tip.y);bottom=Math.max(bottom,p.tip.y)}
  if(!g.speech)for(const dot of g.dots){
    const r=dot.radius*(dot.aspect??1)+g.dotStroke/2;
    top=Math.min(top,y+(dot.y-r)*p.scale);
    bottom=Math.max(bottom,y+(dot.y+r)*p.scale);
  }
  return {left:p.edge-4,right:p.x+g.x*p.scale+(g.w+pad+g.strokeWidth)*k+4,top:top-4,bottom:bottom+4};
}
export function accepts(center,size,guards,s,behind=false,area=allowedBounds(s,behind)){
  const {w,h}=size,box=rect(center,w,h);
  if(center.x<0)return false;
  if(box.left<area.left||box.top<area.top||box.right>area.right||box.bottom>area.bottom)return false;
  if(overlap(box,logBox)>4*w*h*s.log/100)return false;
  if(behind)return true;
  // Check both halves of a linked frame, including before the second half opens.
  return guards.every(guard=>{
    const {face}=guard;
    if(s.face>0)for(const [x,y] of size.lobes??[[0,0]]){
      const lobe=size.lobe??size,r=Math.min(lobe.w,lobe.h)*.5;
      const dx=Math.max(0,Math.abs(face.x-center.x-x)-lobe.w+r);
      const dy=Math.max(0,Math.abs(face.y-s.faceUp-center.y-y)-lobe.h+r);
      if(dx*dx+dy*dy<(s.face+r)**2)return false;
    }
    return !s.body||bodyZones(guard,s).every(ellipse=>size.centers.every(([x,y])=>
      ellipseDistance({x:center.x+x,y:center.y+y},ellipse)>s.body/100+1e-8));
  });
}

export function measure(g,s){
  const k=g.scale*s.scale/100;
  const x=g.joinX*k/2,y=g.joinY*k/2;
  const lobes=x||y?[[-x,-y],[x,y]]:[[0,0]];
  return {w:Math.ceil((g.w+5)*k+Math.abs(x)),h:Math.ceil((g.h+5)*k+Math.abs(y)),
    lobe:{w:(g.w+5)*k,h:(g.h+5)*k},lobes,centers:x||y?[[0,0],...lobes]:lobes};
}

// Build one deterministic path per group, independent of frame rate and seek order.
function axisCandidates(lo,hi,half,edges,a,b){
  if(hi<=lo)return [lo];
  const count=Math.ceil((hi-lo)/6);
  const values=new Set(Array.from({length:count+1},(_,i)=>lo+(hi-lo)*i/count));
  // Retain exact fits beside HUD edges and other frames between grid points.
  for(const edge of edges)for(const v of [edge[a]-half,edge[b]+half]){
    if(v>lo&&v<hi)values.add(v);
  }
  return values;
}
function pick(cue,size,guards,s,others,prior,exclude,masks){
  const {w,h}=size;
  const inner=bounds(s,cue.behind),outer=allowedBounds(s,cue.behind);
  const valid=(p,box)=>!masks.some(mask=>overlap(box,mask)>0)&&accepts(p,size,guards,s,cue.behind,outer);
  if(prior){
    const box=rect(prior,w,h);
    if(valid(prior,box)&&(s.hoverPolicy!=='move'||!exclude||!overlap(box,exclude)))return prior;
  }
  let seed=cue.step.seed;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const edges=[...masks,...others];
  if(exclude)edges.push(exclude);
  let best=null,score=Infinity,least=Infinity;
  const spill=s.spillLeft||s.spillRight||s.spillTop||s.spillBottom;
  for(const area of spill?[inner,outer]:[inner]){
    if(area.right-area.left<2*w||area.bottom-area.top<2*h)continue;
    const xs=axisCandidates(area.left+w,area.right-w,w,edges,'left','right');
    const ys=axisCandidates(area.top+h,area.bottom-h,h,edges,'top','bottom');
    for(const x of xs)for(const y of ys){
      const p={x,y},box=rect(p,w,h);
      if(area===outer&&box.left>=inner.left&&box.top>=inner.top&&box.right<=inner.right&&box.bottom<=inner.bottom)continue;
      const tie=random();
      if((exclude&&overlap(box,exclude))||!valid(p,box))continue;
      let collision=0,near=false;
      for(const other of others){
        collision+=overlap(box,other);
        if(!near&&overlap(rect(p,w+5,h+5),other))near=true;
      }
      const cost=(near?1:0)+(prior?Math.hypot(prior.x-x,prior.y-y)/100:tie);
      if(collision<least||collision===least&&cost<score){
        least=collision;score=cost;best=p;
      }
    }
    if(least===0)return best;
  }
  return best;
}

export function layout(cues,s,poses,sizes,hovers=[],hands=[]){
  const paths=cues.map(()=>[]),guards=[...new Set(poses.map(p=>p.guard))];
  const avoid=s.hoverPolicy==='move'||s.hoverPolicy==='new';
  const times=new Set((s.movement==='common'?[poses[0]]:poses).map(p=>p.at));
  for(const hand of hands)times.add(hand.at);
  // Reconsider blocked groups when the exclusion ends, even for a fixed pose.
  if(avoid)for(const h of hovers){
    if(s.hoverPolicy==='move')times.add(h.start);
    if(Number.isFinite(h.end))times.add(h.end);
  }
  const changes=[...times].sort((a,b)=>a-b);
  for(const [j,at] of changes.entries()){
    const pose=poses.findLast(p=>p.at<=at);
    const masks=hands.findLast(h=>h.at<=at)?.masks??[];
    const placed=[];
    for(const [i,cue] of cues.entries()){
      if(cue.start>=(changes[j+1]??Infinity)||cue.end+235<at)continue;
      const batch=cue.behind||cue.step.f?.flash===0;
      const boxes=!batch&&s.ignorePrevious?[]:placed.filter(o=>o.behind===cue.behind&&o.end+180>cue.start);
      const path=paths[i],prior=path.at(-1)?.point;
      const size=sizes[i],start=Math.max(cue.start,at);
      const exclude=avoid&&!batch?hovers.find(h=>h.start<=start&&start<h.end)?.box:null;
      const point=pick(cue,size,s.movement==='common'?guards:[pose.guard],s,boxes,prior,exclude,masks);
      if(point!==prior)path.push({at:start,point});
      if(point)placed.push({...rect(point,size.w,size.h),behind:cue.behind,end:cue.end});
    }
  }
  return paths;
}
export function positionAt(path,time,duration){
  let p;
  for(const {at,point} of path){
    if(at>time)break;
    if(!p||!point||!duration||time-at>=duration){p=point;continue}
    const t=clamp((time-at)/duration,0,1),k=t*t*(3-2*t);
    p={x:p.x+(point.x-p.x)*k,y:p.y+(point.y-p.y)*k};
  }
  return p;
}
