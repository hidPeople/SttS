import { random } from './graph.mjs';
import { encounterPool, formationKey } from '../models/encounter.ts';

export function encounters(maps,s,game) {
  const main=maps.main;
  function rollAt(g,n,prev) {
    const zone=game.sides?.[g.side];
    if(n.team)return n.team;
    if(n.kind==='boss'&&zone?.finalTeam)return zone.finalTeam;
    if(n.kind==='boss')return g.side ? game.sideBoss??game.boss : game.boss;
    if(!n.threat)return [];
    const rng=random(g.seed+'/arrive/'+n.id);
    const pool=zone?.excludeEnemies?game.enemies.filter(e=>!zone.excludeEnemies.includes(e.id)):game.enemies;
    return encounterPool(pool,zone?.enemyStage??game.stage,n.threat,game.rules,zone?.allowRepeat?undefined:prev).roll(rng).map(enemy=>enemy.id);
  }
  const preceding=(state=s)=>state.fight&&!state.fight.boss?
    {ids:state.fight.ids,threat:maps[state.key].nodes[state.path.at(-1)].threat}:state.previous;
  const opponents=n=>rollAt(maps[s.key],n,preceding());
  // Forward propagation over the DAG. Merge histories by the only state that
  // can affect the next roll: previous threat and unordered team. Visiting a
  // gate is optional; losing any side battle can return to that same gate.
  const hints=new Map();
  const forecasts=new WeakMap();
  function forecast(g,initial,output,start,visited){
    const outgoing={},returns=new Map();
    for(const row of g.rows)for(const n of row){
      const current=n===start;
      let states=new Map(current||(!start&&!n.d)?initial:n.parents.flatMap(id=>[...(outgoing[id]??[])]));
      if(!states.size)continue;
      if(!current&&(n.kind==='battle'||n.mayFight)){
        const teams=new Map();
        for(const prev of states.values()){
          const ids=rollAt(g,n,prev);
          teams.set(n.threat+'/'+formationKey(ids),{ids,threat:n.threat});
        }
        const options=[...teams.values()];
        if(output===hints||teams.size===1){
          output.set(n,[...new Set(options[0].ids)].filter(id=>options.every(o=>o.ids.includes(id))));
        }
        states=n.mayFight?new Map([...states,...teams]):teams;
        if(g.side)for(const [k,v] of teams)returns.set(k,v);
      }
      if(n.gate && maps[n.gate] &&!(current&&visited)){
        for(const [k,v] of forecast(maps[n.gate],states,output))states.set(k,v);
      }
      outgoing[n.id]=states;
    }
    return returns;
  }
  function guaranteed(n,state=s){
    if(!hints.size)forecast(main,[['start',s.initialPrevious]],hints);
    // Preserve shared traces until the entire team is known. Historical
    // branches use what was known at the fork, never a later opponent.
    let resolved=forecasts.get(state);
    if(!resolved){
      resolved=new Map();
      const g=maps[state.key],start=g.nodes[state.path.at(-1)];
      forecast(g,[['current',preceding(state)]],resolved,start,state.visited[start.id]);
      forecasts.set(state,resolved);
    }
    return resolved.get(n)??hints.get(n)??[];
  }
  return {opponents,guaranteed,forecasts};
}
