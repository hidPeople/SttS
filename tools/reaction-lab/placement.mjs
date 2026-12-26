// Logical pixels. Default expanded battle log in BattleScene.createBattleLogPanel.
export const logBox={left:300,top:150,right:580,bottom:498};
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));

// Logical pixels at 100%. Apply the writing direction's scale afterwards,
// including 0% (no body protection).
const minBodyRadius=12;
export function enclosingEllipse(input){
  const points=input.filter((p,i)=>input.findIndex(q=>q.x===p.x&&q.y===p.y)===i);
  if(points.length<=2){
    const [a,b=a]=points;
    const dx=b.x-a.x,dy=b.y-a.y,angle=Math.atan2(dy,dx);
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,angle,cos:Math.cos(angle),sin:Math.sin(angle),
      rx:Math.hypot(dx,dy)/2+minBodyRadius,ry:minBodyRadius};
  }
  // Khachiyan iteration for larger sets. The small diagonal term stabilizes
  // collinear data but is too small to serve as a visible margin.
  const weights=points.map(()=>1/points.length);
  const sum=fn=>points.reduce((n,p,i)=>n+weights[i]*fn(p),0);
  for(let k=0;;k++){
    const x=sum(p=>p.x),y=sum(p=>p.y);
    const a=sum(p=>(p.x-x)**2)+.01,b=sum(p=>(p.x-x)*(p.y-y)),d=sum(p=>(p.y-y)**2)+.01;
    const angle=Math.atan2(2*b,a-d)/2,cos=Math.cos(angle),sin=Math.sin(angle);
    const delta=Math.hypot(a-d,2*b),u=(a+d+delta)/2,v=(a+d-delta)/2;
    const distances=points.map(p=>((p.x-x)*cos+(p.y-y)*sin)**2/u+((p.y-y)*cos-(p.x-x)*sin)**2/v);
    const max=Math.max(...distances);
    if(max<2.001||k>=240){
      const rx=Math.sqrt(u*Math.max(2,max)),ry=Math.sqrt(v*Math.max(2,max));
      const margin=Math.max(0,minBodyRadius-ry);
      return {x,y,angle,cos,sin,rx:rx+margin,ry:ry+margin};
    }
    const step=(max-2)/(3*max),index=distances.indexOf(max);
    for(let i=0;i<weights.length;i++)weights[i]=weights[i]*(1-step)+(i===index?step:0);
  }
}

export function ellipseDistance({x,y},e){
  const dx=x-e.x,dy=y-e.y;
  return Math.hypot((dx*e.cos+dy*e.sin)/e.rx,(dy*e.cos-dx*e.sin)/e.ry);
}

export function bounds(s,behind){
  return behind&&!s.behindSameRight?{...s,right:Math.min(s.right,logBox.left)}:s;
}
export function allowedBounds(s,behind){
  const b=bounds(s,behind);
  return {left:b.left-s.spillLeft,right:b.right+s.spillRight,
    top:b.top-s.spillTop,bottom:b.bottom+s.spillBottom};
}
// The guide and the search share the first pass (solid) and optional fallback.
export function placementAreas(s,behind){
  const outer=allowedBounds(s,behind);
  const spill=s.spillLeft||s.spillRight||s.spillTop||s.spillBottom;
  return !spill||(behind&&s.behindUsesSpill)?[outer]:[bounds(s,behind),outer];
}
export function writingPlacement(s,vertical){
  return vertical?s:{...s,body:s.horizontalBodyScale??s.body,split:true,intersectBody:s.horizontalBody==='overlapVac'};
}
export function bodyZones(guard,s){
  if(s.intersectBody&&guard.split&&guard.vac){
    if(!s.body)return [];
    const overlap=sharedZone(guard.split,s.body/100);
    return overlap?[overlap,guard.vac]:[guard.vac];
  }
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
// Round the body guard more than the face guard, keeping the same spans.
// A front-layer pair may span the start of a batch.
export function protectedFrames(size,s,cue){
  if(!s.body)return [];
  const lobe=size.lobe??size;
  const frames=(size.lobes??size.centers).map(([x,y],i)=>{
    const step=i===1&&cue.link?cue.link:cue.step;
    const batch=cue.behind||step?.f?.flash===0;
    const k=clamp(batch?s.batchBodyGuard:s.bodyGuard,0,100)/100;
    const w=lobe.w*k,h=lobe.h*k;
    return {x,y,w,h,r:Math.min(w,h)*.7};
  });
  if(size.lobes?.length>1)frames.push({x:0,y:0,w:0,h:0,r:0});
  return frames;
}

// Precompute separating-axis limits once per search, not per grid point.
// A finite set of axes is conservative: it can reject a near miss, never
// accept a penetration. Test the common horizontal/vertical cases first.
const axes=Array.from({length:24},(_,i)=>{
  const a=(i%2*12+(i>>1))*Math.PI/24;
  return [Math.cos(a),Math.sin(a)];
});

// Intersect the two scaled ellipses BEFORE expanding by a caption's footprint.
// A wide caption can touch both ellipses without touching their shared area.
// Circumscribed polygons keep the error outward (<0.054% of the major radius).
const zoneCache=new WeakMap();
const sides=96,halfStep=Math.PI/sides;
const normals=Array.from({length:sides},(_,i)=>[Math.cos(2*i*halfStep),Math.sin(2*i*halfStep)]);
function sharedZone(pair,k){
  const cached=zoneCache.get(pair);
  if(cached?.k===k)return cached.zone;
  const [a,b]=pair;
  let vertices=normals.map(([u,v])=>{
    const x=(u-v*Math.tan(halfStep))*a.rx*k,y=(v+u*Math.tan(halfStep))*a.ry*k;
    return {x:a.x+x*a.cos-y*a.sin,y:a.y+x*a.sin+y*a.cos};
  });
  for(const [u,v] of normals){
    if(!vertices.length)break;
    const nx=u*b.cos/b.rx-v*b.sin/b.ry,ny=u*b.sin/b.rx+v*b.cos/b.ry;
    const distance=p=>nx*(p.x-b.x)+ny*(p.y-b.y)-k;
    const clipped=[];
    let last=vertices.at(-1),d=distance(last);
    for(const p of vertices){
      const next=distance(p);
      if((next>0)!==(d>0)){
        const t=d/(d-next);
        clipped.push({x:last.x+t*(p.x-last.x),y:last.y+t*(p.y-last.y)});
      }
      if(next<=0)clipped.push(p);
      last=p;d=next;
    }
    vertices=clipped;
  }
  const zone=vertices.length?{vertices,pair,spans:axes.map(([u,v])=>{
    const values=vertices.map(p=>p.x*u+p.y*v);
    return [Math.min(...values),Math.max(...values)];
  })}:null;
  zoneCache.set(pair,{k,zone});
  return zone;
}
function bodyCheck(size,guards,s,cue){
  const checks=[];
  for(const frame of protectedFrames(size,s,cue)){
    const {x,y,w,h,r}=frame;
    for(const guard of guards)for(const e of bodyZones(guard,s)){
      if(!w&&!h){
        const pair=e.pair??[e];
        checks.push(p=>pair.some(zone=>ellipseDistance({x:p.x+x,y:p.y+y},zone)>s.body/100+1e-8));
        continue;
      }
      if(e.spans){
        const spans=axes.map(([a,b],i)=>{
          const pad=Math.abs(a)*(w-r)+Math.abs(b)*(h-r)+r;
          return [e.spans[i][0]-pad,e.spans[i][1]+pad];
        });
        checks.push(p=>{
          for(let i=0;i<axes.length;i++){
            const d=axes[i][0]*(p.x+x)+axes[i][1]*(p.y+y);
            if(d<spans[i][0]-1e-8||d>spans[i][1]+1e-8)return true;
          }
          return false;
        });
        continue;
      }
      const limits=axes.map(([a,b])=>{
        const ellipse=Math.hypot(e.rx*(a*e.cos+b*e.sin),e.ry*(b*e.cos-a*e.sin))*s.body/100;
        return ellipse+Math.abs(a)*(w-r)+Math.abs(b)*(h-r)+r;
      });
      checks.push(p=>{
        const dx=p.x+x-e.x,dy=p.y+y-e.y;
        for(let i=0;i<axes.length;i++){
          if(Math.abs(axes[i][0]*dx+axes[i][1]*dy)>limits[i]+1e-8)return true;
        }
        return false;
      });
    }
  }
  return p=>{
    for(const check of checks)if(!check(p))return false;
    return true;
  };
}
export function accepts(center,size,guards,s,behind=false,area=allowedBounds(s,behind),clear=bodyCheck(size,guards,s,{behind})){
  const {w,h}=size,box=rect(center,w,h);
  if(center.x<0)return false;
  if(box.left<area.left||box.top<area.top||box.right>area.right||box.bottom>area.bottom)return false;
  if(!(behind&&s.behindIgnoreLog)&&overlap(box,logBox)>4*w*h*s.log/100)return false;
  // Check both halves of a linked frame, including before the second half opens.
  if(!clear(center))return false;
  return guards.every(guard=>{
    const {face}=guard;
    if(!behind&&s.face>0)for(const [x,y] of size.lobes??[[0,0]]){
      const lobe=size.lobe??size,r=Math.min(lobe.w,lobe.h)*.5;
      const dx=Math.max(0,Math.abs(face.x-center.x-x)-lobe.w+r);
      const dy=Math.max(0,Math.abs(face.y-s.faceUp-center.y-y)-lobe.h+r);
      if(dx*dx+dy*dy<(s.face+r)**2)return false;
    }
    return true;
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
  const areas=placementAreas(s,cue.behind),first=areas[0],outer=areas.at(-1);
  const clear=bodyCheck(size,guards,s,cue);
  const valid=(p,box)=>!masks.some(mask=>overlap(box,mask)>0)&&accepts(p,size,guards,s,cue.behind,outer,clear);
  if(prior){
    const box=rect(prior,w,h);
    if(valid(prior,box)&&(s.hoverPolicy!=='move'||!exclude||!overlap(box,exclude)))return prior;
  }
  let seed=cue.step.seed;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const edges=[...masks,...others];
  if(exclude)edges.push(exclude);
  let best=null,score=Infinity,least=Infinity;
  for(const area of areas){
    if(area.right-area.left<2*w||area.bottom-area.top<2*h)continue;
    const xs=axisCandidates(area.left+w,area.right-w,w,edges,'left','right');
    const ys=axisCandidates(area.top+h,area.bottom-h,h,edges,'top','bottom');
    for(const x of xs)for(const y of ys){
      const p={x,y},box=rect(p,w,h);
      if(area!==first&&box.left>=first.left&&box.top>=first.top&&box.right<=first.right&&box.bottom<=first.bottom)continue;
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

export function forecastPoses(poses,start,cue){
  const last=Math.min(cue.lookUntil,cue.end);
  return [poses.findLast(p=>p.at<=start),...poses.filter(p=>p.at>start&&p.at<=last)];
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
      const forecast=s.movement==='forecast';
      const remaining=cue.end-start;
      const stay=forecast&&prior&&(remaining<=0||remaining<s.stillMs);
      // Keep an already valid position. Look ahead only when choosing a new
      // position, and fall back to the current pose if no common space exists.
      const now=s.movement==='common'?guards:[pose.guard];
      const find=zones=>pick(cue,size,zones,s,boxes,prior,exclude,masks);
      let point;
      if(stay)point=prior;
      else if(forecast&&cue.lookUntil>start){
        const planned=forecastPoses(poses,start,cue);
        if(prior)point=find(now);
        if(planned.length>1&&(!prior||point!==prior))point=find(planned.map(p=>p.guard))??point;
        if(!prior&&!point)point=find(now);
      }else point=find(now);
      if(point!==prior)path.push({at:start,point});
      if(point)placed.push({...rect(point,size.w,size.h),behind:cue.behind,end:cue.end});
    }
  }
  return paths;
}
export function moveCount(paths){
  return paths.reduce((total,path)=>total+path.filter((step,i)=>step.point&&path[i-1]?.point).length,0);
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

// Work from the planned motion so seeking or skipping a frame cannot bring
// back a tail that has already crossed the speaker.
export function speakerPlan(path,poses,duration,scale,visibleAt){
  const first=path.find(p=>p.point&&p.at>=visibleAt);
  const start=positionAt(path,visibleAt,duration)?visibleAt:first?.at;
  if(start==null)return;
  const mouthAt=t=>{
    const pose=poses.findLast(p=>p.at<=t);
    return pose.target?.mouth??pose.guard.face;
  };
  const origin=positionAt(path,start,duration),mouth=mouthAt(start);
  const right=origin.x<mouth.x;
  const aim={right,x:(mouth.x-origin.x)*100/scale,y:(mouth.y-origin.y)*100/scale};
  const side=right?1:-1;
  let hideAt=Infinity;
  for(const [i,step] of path.entries()){
    if(!step.point||i===0||step.at+duration<start)continue;
    const from=Math.max(start,step.at);
    const before=duration?positionAt(path,from,duration):path[i-1].point;
    const axis=mouthAt(from).x;
    if(!before){
      if((step.point.x-axis)*side>0)hideAt=from;
    }else if((before.x-axis)*side<=0&&(step.point.x-axis)*side>0){
      let lo=from,hi=Math.min(step.at+duration,path[i+1]?.at??Infinity);
      const end=positionAt(path,hi,duration);
      if(!end||(end.x-axis)*side<0)continue;
      while(hi-lo>.01){
        const mid=(lo+hi)/2;
        if((positionAt(path,mid,duration).x-axis)*side>=0)hi=mid;
        else lo=mid;
      }
      hideAt=hi;
    }
    if(Number.isFinite(hideAt))break;
  }
  return {aim,hideAt};
}
