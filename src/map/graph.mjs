// A stage is a layered directed graph. Its topology, contents and rolls use separate streams.
export function random(seed) {
  let a = 2166136261;
  for (const s of String(seed)) a = Math.imul(a ^ s.charCodeAt(0), 16777619);
  return () => {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const pick = (rng, items) => items[Math.floor(rng() * items.length)];
const int = (rng, a, b) => a + Math.floor(rng() * (b - a + 1));
const clamp = (n,a,b) => Math.min(b,Math.max(a,n));
const fail = message => { throw new Error(message); };

export const sides = {
  vault: { name:'封印書庫', effect:'進むたびに HP −2（最低1）', drain:2, bonus:0, offset:0, reward:5 },
  pit: { name:'地下闘技場', effect:'通常戦の危険度 ＋1、勝利報酬 ＋1', drain:0, bonus:1, offset:1, reward:4 },
  well: { name:'月光の泉', effect:'進むたびに HP ＋3、通常戦の危険度 −1', drain:-3, bonus:0, offset:-1, reward:2 },
  mire: { name:'毒霧の回廊', effect:'道中の罠の発生率 ＋30ポイント', drain:0, bonus:0, offset:0, trap:30, reward:6 }
};
export const traps = {
  wound:{ name:'落石', result:'HP −10（最低1）', harm:10 },
  fatigue:{ name:'疲労の霧', result:'次の戦闘の初期エナジー −1', status:'疲労' },
  venom:{ name:'毒針', result:'負傷 ＋1。治療まで勝利時の消耗が2増加', status:'負傷' }
};
export const defaults = {
  depth:12, width:4, forks:3, branching:47, branchHelp:80, battle:50, event:25, rest:15, trap:10,
  minimum:4, streak:3, low:1, high:5, spread:1, loss:1, recovery:50, heal:40,
  entrances:2, mode:'node', gateFrom:2, gap:3, together:true, length:4, subBoss:false, stageEffects:true,
  decline:1, sidePool:Object.keys(sides), road:15, safe:true, consecutive:false,
  layoutSight:-1, kindSight:-1, gateSight:-1, dangerSight:-1, cueSight:-1, roadSight:-1, revealTrap:false
};
// Walk a grid of source/destination pairs monotonically. A diagonal starts a
// new strand, a horizontal/vertical step splits/joins. No crossings or orphans.
function link(from,to,cap,chance,rng) {
  let i=0,j=0,out=0,into=0;
  for (;;) {
    const a=from[i], b=to[j];
    a.edges.push({to:b.id});
    b.parents.push(a.id);
    out++; into++;
    const x=from.length-1-i, y=to.length-1-j;
    if (!x && !y) break;
    const split=y && out<cap && y<=cap-out+x*cap && x<y*cap;
    const merge=x && into<cap && x<=cap-into+y*cap && y<x*cap;
    const both=x && y && x<=y*cap && y<=x*cap;
    if (both && (!(split||merge) || rng()*100>=chance)) {
      i++; j++; out=into=0;
    } else if (split && (!merge || rng()<0.5)) {
      j++; into=0;
    } else if (merge) {
      i++; out=0;
    } else fail('分岐・合流数の上限内で接続できません。');
  }
}

function topology(c,seed,side) {
  const depth=side?c.length:c.depth, cap=c.forks;
  const nodes={},rows=[], rng=random(seed+'/roads');
  for(let d=0; d<=depth; d++) {
    const last=rows[d-1];
    const fixed=!d || d===depth || (!side && (d===1 || d===depth-1));
    const upper=fixed?1:Math.min(c.width, last.length*cap, cap**(depth-d-(side?0:1)));
    const count=fixed?1:int(rng, Math.min(upper,Math.max(2,Math.ceil(last.length/cap),upper-2)),upper);
    const row=Array.from({length:count},(_,i)=>{
      const id=d+'-'+i;
      return nodes[id]={id,d,i,edges:[],parents:[]};
    });
    if (last) link(last,row,cap,c.branching,rng);
    rows.push(row);
  }
  return {seed,side,depth,rows,nodes};
}

// Fill the diagonal gaps in the non-crossing grid. Give single-exit nodes
// with the longest forced approach first choice of a spare neighbouring exit.
function widen(c,g){
  if(!c.branchHelp||c.forks===1)return;
  const rng=random(g.seed+'/more-choices'),forced={};
  for(const row of g.rows){
    const candidates=[];
    for(const n of row){
      forced[n.id]=Math.max(0,...n.parents.map(id=>forced[id]));
      if(n.edges.length!==1)continue;
      const next=g.nodes[n.edges[0].to];
      for(const j of [next.i-1,next.i+1]){
        const dest=g.rows[n.d+1][j];
        if(dest)candidates.push({n,dest,score:forced[n.id]+rng()});
      }
    }
    for(const {n,dest} of candidates.sort((a,b)=>b.score-a.score)){
      if(n.edges.length!==1||dest.parents.length>=c.forks)continue;
      if(row.some(o=>o.edges.some(e=>(o.i-n.i)*(g.nodes[e.to].i-dest.i)<0)))continue;
      if(100*rng()>=c.branchHelp)continue;
      n.edges.push({to:dest.id});
      n.edges.sort((a,b)=>g.nodes[a.to].i-g.nodes[b.to].i);
      dest.parents.push(n.id);
    }
    for(const n of row)forced[n.id]=n.edges.length===1?forced[n.id]+1:0;
  }
}
function gates(c,graph) {
  const {nodes,rows,seed}=graph;
  const rng=random(seed+'/entrances');
  let path=rows[0][0];
  // One roll per map, then shuffle the entrance slots without replacement.
  const options=c.sidePool.filter(k=>k!==c.rareSide);
  if(c.entrances&&c.rareSide&&c.sidePool.includes(c.rareSide)){
    const extra=random(seed+'/rare-entrance');
    if(options.length<c.entrances||extra()*100<c.rareSideChance*c.entrances){
      while(options.length>=c.entrances)options.splice(int(extra,0,options.length-1),1);
      options.push(c.rareSide);
    }
  }
  let start=c.gateFrom;
  for (let n=0;n<c.entrances;n++) {
    const d=int(rng,start,c.depth-2-(c.entrances-n-1)*c.gap);
    while (path.d<d) path=nodes[pick(rng,path.edges).to];
    const at=c.together?path:pick(rng,rows[d]);
    at.gate=options.splice(int(rng,0,options.length-1),1)[0];
    at.dedicated=c.mode==='node' || (c.mode==='mixed' && rng()<0.5);
    start=d+c.gap;
  }
}

function populate(c,g,attempt) {
  const {nodes,rows,depth,seed,side}=g;
  const rng=random(seed+'/tiles/'+attempt), risk=random(seed+'/danger'), road=random(seed+'/traps');
  const zone=side?c.sides?.[side]:null;
  const min=side?(zone?.noBattleTiles?0:1):c.minimum;
  // Capacity along the tightest remaining route, not just the number of rows.
  const capacity={}, progress={};
  for (const row of [...rows].reverse()) for(const n of row) {
    const can=n.d>0 && n.d<=depth-(side?1:2) && !n.dedicated;
    capacity[n.id]=Number(can)+(n.edges.length?Math.min(...n.edges.map(e=>capacity[e.to])):0);
  }
  for(const row of rows) for(const n of row) {
    const prev=n.parents.map(id=>progress[id]);
    const done=prev.length?Math.min(...prev.map(p=>p.battles)):0;
    const chain=Math.max(0,...prev.map(p=>p.streak));
    let kind;
    if (!n.d) kind='start';
    else if (n.d===depth) {
      if(zone?.camp){kind='rest';n.camp=true;}
      else kind=side&&!zone?.finalTeam&&(zone?.noBattleTiles||!c.subBoss)?'exit':'boss';
    }
    else if (!side && n.d===depth-1) kind='rest';
    else if (n.d===1&&!zone?.noBattleTiles) kind='battle';
    else if (n.dedicated) kind='gate';
    else {
      const possible=['battle','event','rest','trap'].filter(k=> c[k]>0 &&
        (k==='battle'?!zone?.noBattleTiles&&chain<c.streak:done+capacity[n.id]>min) &&
        (k!=='rest' || !c.avoidConsecutiveRest ||
          (!n.parents.some(id=>nodes[id].kind==='rest') && (side ? !zone?.camp||n.d!==depth-1 : n.d!==depth-2))) &&
        (k!=='trap' || !n.parents.some(id=>nodes[id].kind==='trap')));
      let r=rng()*possible.reduce((s,k)=>s+c[k],0);
      kind=possible.find(k=>(r-=c[k])<0);
      if(!kind) return false;
    }
    n.kind=kind;
    progress[n.id]={battles:done+Number(kind==='battle'),streak:kind==='battle'?chain+1:0};
    if(n.d===depth && done<min) return false;
    if(kind==='battle' || kind==='boss') {
      const base=side?g.entryRisk:riskAt(c,n.d);
      const delta=kind==='boss'||(!side && n.d===1)?0:int(risk,-c.spread,c.spread);
      const offset=c.stageEffects?(c.sides??sides)[side]?.offset||0:0;
      if(kind==='boss' && c.boss) delete n.threat;
      else n.threat=kind==='boss'?c.high:clamp(base+delta+offset,c.low,c.high);
    } else delete n.threat;
    n.trap=kind==='trap'?pick(road,Object.keys(c.traps??traps)):undefined;
  }
  for(const row of rows) for(const n of row) {
    const prevTrap=n.parents.some(id=>nodes[id].edges.some(e=>e.to===n.id && e.trap));
    for(const e of n.edges) {
      const end=nodes[e.to];
      if(zone?.everyRoad?.length){
        e.trap=pick(road,zone.everyRoad);
        continue;
      }
      const blocked=(c.safeFirst && !n.d) || (c.safe && end.kind==='boss') || (!c.consecutive && (prevTrap || n.trap || end.trap));
      const bonus=c.stageEffects?(c.sides??sides)[side]?.trap||0:0;
      if (!blocked && road()*100<c.road+bonus) e.trap=pick(road,Object.keys(c.traps??traps));
    }
  }
  return true;
}
export const riskAt=(c,d)=>Math.round(c.low+(c.high-c.low)*clamp((d-1)/(c.depth-3),0,1));
export function generate(c,seed,side=null,entryRisk=c.low) {
  if(c.low>c.high) fail('危険度の下限が上限を超えています。');
  if(c.entrances>c.sidePool.length) fail('入口数以上の種類の脇道を選んでください。重複なしで配置します。');
  if(c.entrances && c.gateFrom+(c.entrances-1)*c.gap>c.depth-2) fail('入口の配置範囲が不足しています。深度を増やすか、入口の開始深度・個数・間隔を調整してください。');
  if(!side && c.minimum>c.depth-2-(c.mode==='node'?c.entrances:0)) fail('最低戦闘数を下げるか、専用入口を減らしてください。');
  if(!side && c.minimum>1 && !c.battle) fail('戦闘の重みが0です。最低戦闘数を1にするか重みを増やしてください。');
  const graph=topology(c,seed,side);
  if(!side) gates(c,graph);
  widen(c,graph);
  graph.entryRisk=entryRisk;
  for(let attempt=0;attempt<80;attempt++) if(populate(c,graph,attempt)) return graph;
  fail('この配置では条件を満たせません。マスの重み、最低戦闘数、連戦上限を調整するか、別のシードを試してください。');
}

// Dynamic programming avoids enumerating exponentially many full routes.
export function routes(g, start='0-0') {
  const cache={};
  function from(id) {
    if(cache[id]) return cache[id];
    const n=g.nodes[id], edges=n.edges;
    const children=edges.map(e=>from(e.to));
    const result={count:edges.length?children.reduce((s,c)=>s+c.count,0):1};
    for(const key of ['battle','rest','event','trap','gate','road','risk']) {
      const values=edges.map(({trap},i)=>children[i][key].map(v=>v+Number(key==='road' && !!trap)));
      const weight=key==='gate'?Number(!!n.gate):key==='risk'?(n.kind==='battle'?n.threat:0):Number(key===n.kind);
      result[key]=values.length?[Math.min(...values.map(v=>v[0]))+weight,Math.max(...values.map(v=>v[1]))+weight]:[weight,weight];
    }
    return cache[id]=result;
  }
  return from(start);
}

export function reachable(g,id) {
  const known=new Set([id]);
  for(const row of g.rows) for(const n of row) if(known.has(n.id)) for(const e of n.edges) known.add(e.to);
  return known;
}
export const inSight=(distance,limit)=>limit<0 || distance<=limit;
export function visible(n,currentDepth,c,inspect=false) {
  const d=n.d-currentDepth;
  const can=limit=>inspect || inSight(d,limit);
  const layout=d<=1 || can(c.layoutSight);
  const type=layout && can(c.kindSight);
  return {layout,type,gate:layout && can(c.gateSight) && !!n.gate,
    risk:type && can(c.dangerSight) && !!n.threat, cues:type && can(c.dangerSight) && can(c.cueSight??-1), road:layout && can(c.roadSight)};
}

// Materialize the whole stage once. Tool and game consume the same graph including optional event fights.
export function stageMaps(c,seed,events){
  const main=generate(c,seed),maps={main};
  for(const n of Object.values(main.nodes))if(n.gate)
    maps[n.gate]=generate(c,seed+'/'+n.gate,n.gate,riskAt(c,n.d));
  for(const g of Object.values(maps))for(const n of Object.values(g.nodes))if(n.kind==='event'){
    n.event=pick(random(g.seed+'/event/'+n.id),c.eventPool);
    const fights=events[n.event].choices.filter(o=>o.battle);
    if(fights.length){
      if(fights.length===1&&fights[0].team)n.team=fights[0].team;
      n.mayFight=true;
      n.threat=g.side?g.entryRisk:riskAt(c,n.d);
    }
  }
  return maps;
}
