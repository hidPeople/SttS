// The main view projects three rows. The survey projects every visible row.
import { sides, traps, visible } from './graph.mjs';
import { names } from './simulation.mjs';
import { themes } from './prison-art.mjs';
import { chooseCues } from './encounter-cues.mjs';

function describe(n,vis,c,inspect,weights,g,opponents){
  const type=n.dedicated?(vis.gate?'gate':'hidden'):vis.type?n.kind:'hidden';
  const risk=vis.risk?n.threat:null;
  const side=vis.gate?sides[n.gate].name:null;
  const trap=n.trap && vis.type && (inspect||c.revealTrap)?traps[n.trap].name:null;
  const name=(names[type]||'未判明')+(risk?' '+risk:'');
  const enemies=type==='battle'&&risk&&vis.cues&&opponents?opponents():[];
  const cueSeed=g.seed+'/node/'+n.id;
  const cues=chooseCues(enemies,cueSeed,weights);
  return {id:n.id,name,type,risk,side,trap,enemies,cueSeed,cues,feeds:[]};
}
const roadName=(e,vis,c,inspect)=>vis.road&&e.trap?(inspect||c.revealTrap?traps[e.trap].name:'道中の罠'):null;

export function snapshot(run,c,inspect=false,weights,limit=3) {
  const s=run.s, current=run.here(), g=run.maps[s.key];
  const layers=[], paths=[];
  let row=[current];
  for(let layer=0;row.length && layer<=limit;layer++){
    const children=new Set();
    const tiles=row.map((n,i)=>{
      const vis=visible(n,current.d,c,inspect);
      if(layer<limit) for(const e of n.edges){
        const next=g.nodes[e.to], view=visible(next,current.d,c,inspect);
        if(!view.layout)continue;
        children.add(e.to);
        const road=roadName(e,view,c,inspect);
        paths.push({from:n.id,to:e.to,layer,road});
      }
      return {...describe(n,vis,c,inspect,weights,g,layer?()=>run.guaranteed(n):null),i,layer,total:row.length};
    });
    layers.push(tiles);
    row=[...children].map(id=>g.nodes[id]).sort((a,b)=>a.i-b.i);
  }
  const tiles=layers.flat(), byId=Object.fromEntries(tiles.map(t=>[t.id,t]));
  for(const edge of paths) if(edge.layer===0)byId[edge.to].road=edge.road;
  for(const tile of layers[1]??[]){
    const route=new Set([tile.id]);
    for(const edge of paths) if(route.has(edge.from))route.add(edge.to);
    tile.route=[...route];
  }
  for(const tile of tiles){
    const n=g.nodes[tile.id];
    const known=n.parents.filter(id=>byId[id]||id===s.path.at(-2));
    for(const id of n.parents){
      if(known.includes(id))continue;
      const i=g.nodes[id].i;
      const delta=known.map(k=>i-g.nodes[k].i).sort((a,b)=>Math.abs(a)-Math.abs(b))[0];
      tile.feeds.push({from:id,delta});
    }
  }
  const place=g.side?sides[g.side].name:'監獄';
  const arrival=s.path.length>1?g.nodes[s.path.at(-2)].edges.find(e=>e.to===current.id):null;
  const triggered=arrival?.trap?traps[arrival.trap]:null;
  return {tiles,byId,paths,options:layers[1]??[],place,depth:g.depth,now:current.d,origin:current.id,
    phase:s.phase,summary:{hp:s.hp,loot:s.loot,wounds:s.wounds,tired:s.tired},side:g.side,
    effect:g.side&&c.stageEffects?sides[g.side].effect:null,log:s.log[0],
    notice:triggered&&!s.visited[current.id]?'道中の罠・'+triggered.name+'　'+triggered.result:null};
}

// Reconstruct the route from actual departures. A discarded branch only
// retains information visible at its last reachable fork, even with fog.
export function surveyView(run,c,inspect=false,weights){
  const view=snapshot(run,c,inspect,weights,Infinity);
  if(!view.now)return view;
  const {s,history}=run,g=run.maps[s.key],departures=[],seenFrom={};
  for(const state of history){
    if(state.key===s.key&&state.phase==='move')departures[state.path.length-1]=state;
  }
  const past=[];
  for(let d=0;d<=view.now;d++){
    const row=[];
    for(const n of g.rows[d]){
      const taken=n.id===s.path[d];
      const fork=taken?Math.max(0,d-1):Math.max(...n.parents.map(id=>seenFrom[id]));
      seenFrom[n.id]=taken?d:fork;
      const vis=visible(n,taken?d:fork,c,inspect);
      if(!vis.layout)continue;
      if(n.id===view.origin)row.push(view.byId[n.id]);
      else{
        const tile=describe(n,vis,c,inspect,weights,g,()=>run.guaranteed(n,departures[fork]));
        tile.layer=d-view.now;
        tile.history=taken?'taken':'skipped';
        row.push(tile);
        past.push(tile);
        view.byId[n.id]=tile;
      }
    }
    row.forEach((t,i)=>{t.i=i;t.total=row.length;});
  }
  for(const t of past){
    const n=g.nodes[t.id];
    for(const e of n.edges){
      if(!view.byId[e.to])continue;
      const taken=t.history==='taken'&&e.to===s.path[n.d+1];
      const next=g.nodes[e.to],vis=visible(next,taken?next.d:seenFrom[n.id],c,inspect);
      if(!vis.layout)continue;
      view.paths.push({from:n.id,to:e.to,layer:t.layer,road:roadName(e,vis,c,inspect),
        history:taken?'taken':'skipped'});
    }
  }
  view.tiles.unshift(...past);
  return view;
}

export function position(mode,{layer:l,i,total}) {
  const q=i-(total-1)/2;
  if(mode!=='hall' && mode!=='book'){
    if(l===0)return {x:210,y:466,s:1};
    const span=Math.min([0,184,140,112][l],360/Math.max(1,total-1));
    const dy=span*q;
    return {x:[0,628,994,1184][l]-dy*[0,.32,.23,.15][l],y:[0,405,375,336][l]+dy,
      s:[0,1,.61,.38][l]+dy*.00048};
  }
  if(mode==='hall'){
    const step=Math.min([0,382,206,132][l], [0,850,824,628][l]/Math.max(1,total-1));
    return {x:640+q*step,y:[625,457,264,153][l]+Math.abs(q)*[0,19,10,3][l],
      s:[1.06,1.16,.68,.41][l]};
  }
  const dy=q*Math.min([0,154,105,76][l],318/Math.max(1,total-1));
  return {x:[211,493,822,1062][l]+dy*[0,-.12,.14,.25][l],y:[452,410,370,343][l]+dy,
    s:[.91,.86,.6,.45][l]+dy*.00039};
}

export function curve(mode,a,b){
  const t=mode==='hall'?.25:.43;
  const dx=mode==='hall'?0:(b.x-a.x)*t,dy=mode==='hall'?(b.y-a.y)*.68:0;
  return [a,{x:a.x+dx,y:a.y+dy},{x:b.x-dx,y:b.y-dy*.5},b];
}
export function along([a,b,c,d],t){
  const s=1-t, value=k=>a[k]*s**3+3*b[k]*s*s*t+3*c[k]*s*t*t+d[k]*t**3;
  return {x:value('x'),y:value('y')};
}
export function segment([a,b,c,d]){
  return 'M'+a.x+' '+a.y+' C'+b.x+' '+b.y+' '+c.x+' '+c.y+' '+d.x+' '+d.y;
}
export const modes=[...Object.keys(themes),'side','hall','book'];
