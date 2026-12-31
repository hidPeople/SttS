import {generate, random, pick, sides, traps, riskAt} from './graph.mjs';
import {encounterPool,formationKey} from '../../src/models/encounter.ts';

export const names={start:'出発点', battle:'戦闘', event:'イベント', trap:'トラップ', rest:'休憩', boss:'ボス', gate:'脇道入口', exit:'出口'};
export const battleSample={seed:'140',settings:{spread:2}};
export const mixedSample={seed:'1001',settings:{low:3,high:6,spread:3}};
export const mergeSample={seed:'41',settings:{}};
export const partialSample={seed:'7',settings:{low:3,high:4}};
const events=[
  {title:'旅商人', text:'小さな取引。報酬を2消費して負傷と疲労を治すか、物資を受け取る。', price:2, effect:'cure', prize:1},
  {title:'封じられた宝箱', text:'HPを6使って報酬を3得るか、そのまま通り過ぎる。', price:6, effect:'trade', prize:0},
  {title:'古い祭壇', text:'HPを8回復するか、報酬を1得る。', price:8, effect:'heal', prize:1}
];
export function createRun(c,seed,game) {
  const main=generate(c,seed), maps={main};
  for(const n of Object.values(main.nodes)) if(n.gate) {
    maps[n.gate]=generate(c,seed+'/'+n.gate,n.gate,riskAt(c,n.d));
  }
  const {maxHp}=game;
  const s={key:'main',path:['0-0'],phase:'move',hp:maxHp,loot:0,wounds:0,tired:0,
    visited:{},log:['監獄に到着。光っているマスを選んで出発。'],victories:0,defeats:0};
  const here=()=>maps[s.key].nodes[s.path.at(-1)];
  const log=text=>{s.log.unshift(text);};
  const percent=rate=>Math.ceil(maxHp*rate/100);
  function hp(delta) {
    const before=s.hp;
    s.hp=Math.max(1,Math.min(maxHp,s.hp+delta));
    return s.hp-before;
  }
  function trigger(id,label) {
    const t=traps[id];
    if(t.harm) hp(-t.harm);
    if(t.status==='疲労') s.tired++;
    if(t.status==='負傷') s.wounds++;
    log(label+'・'+t.name+'　'+t.result);
  }
  const resolve=()=>{
    s.phase=here().gate && !s.visited[here().id]?'gate':'move';
  };
  function leave(won) {
    const side=sides[s.key];
    if(won) s.loot+=side.reward;
    const id=s.parent.at(-1);
    s.visited[id]=won?'踏破':'敗北帰還';
    s.key='main'; s.path=s.parent; delete s.parent;
    s.phase='move';
    log((won?'踏破報酬 ＋'+side.reward+'。':'敗北。負傷を残して入口で目覚めた。')+side.name+'から同じマスに帰還。');
  }
  function rollAt(g,n,prev) {
    if(!n.threat)return [];
    if(n.kind==='boss')return game.boss;
    const rng=random(g.seed+'/arrive/'+n.id);
    return encounterPool(game.enemies,game.stage,n.threat,game.rules,prev).roll(rng).map(enemy=>enemy.id);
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
      if(!current&&n.kind==='battle'){
        const teams=new Map();
        for(const prev of states.values()){
          const ids=rollAt(g,n,prev);
          teams.set(n.threat+'/'+formationKey(ids),{ids,threat:n.threat});
        }
        const options=[...teams.values()];
        if(output===hints||teams.size===1){
          output.set(n,[...new Set(options[0].ids)].filter(id=>options.every(o=>o.ids.includes(id))));
        }
        states=teams;
        if(g.side)for(const [k,v] of teams)returns.set(k,v);
      }
      if(n.gate&&!(current&&visited)){
        for(const [k,v] of forecast(maps[n.gate],states,output))states.set(k,v);
      }
      outgoing[n.id]=states;
    }
    return returns;
  }
  function guaranteed(n,state=s){
    if(!hints.size)forecast(main,[['start',undefined]],hints);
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
  function arrival(edge) {
    s.path.push(edge.to);
    const n=here(), g=maps[s.key], side=c.stageEffects?sides[s.key]:null, rng=random(g.seed+'/arrive/'+n.id);
    log('深度 '+n.d+'　'+names[n.kind]+'へ移動');
    if(side?.drain) {
      const delta=hp(-side.drain);
      if(delta) log(side.name+'　HP '+(delta>0?'+':'')+delta);
    }
    if(edge.trap) trigger(edge.trap,'道中の罠');
    s.phase=n.kind;
    if(n.threat) {
      const boss=n.kind==='boss';
      const ids=opponents(n);
      if(!ids.length) throw new Error('この危険度で出現する敵がいません。');
      s.fight={ids,boss,energy:Math.max(0,game.energy-s.tired),
        cost:n.threat*c.loss+2*s.wounds, gain:(boss?3:1)+(side?.bonus||0)};
      log('危険度 '+n.threat+'　'+ids.map(nameOf).join('・')+' と遭遇');
      s.phase='fight';
    } else if(n.trap) trigger(n.trap,'マスの罠');
    else if(n.kind==='event') s.event=pick(rng,events);
  }
  const nameOf=id=>game.enemies.find(enemy=>enemy.id===id)?.name||id;
  function formations() {
    if(!s.fight || s.fight.boss) return [];
    const grouped=new Map();
    const pool=encounterPool(game.enemies,game.stage,here().threat,game.rules,s.previous);
    for(const {team,chance} of pool.outcomes()){
      const key=formationKey(team.map(enemy=>enemy.id));
      const entry=grouped.get(key)??{names:team.map(enemy=>enemy.name),chance:0};
      entry.chance+=chance;
      grouped.set(key,entry);
    }
    return [...grouped.values()].sort((a,b)=>b.chance-a.chance);
  }
  function finishFight(won) {
    const f=s.fight;
    if(!f.boss) s.previous={ids:f.ids,threat:here().threat};
    delete s.fight;
    s.tired=0;
    if(won) {
      s.victories++; s.loot+=f.gain;
      const change=hp(-f.cost);
      log('勝利　報酬 ＋'+f.gain+(change?'　HP '+change:''));
      if(f.boss) {
        if(s.key==='main') s.phase='clear';
        else leave(true);
      } else resolve();
    } else {
      s.defeats++; s.hp=percent(c.recovery); s.wounds++;
      log('脱出　HP '+s.hp+'で復帰、負傷 ＋1。戦闘報酬なし。');
      if(s.key!=='main') leave(false);
      else resolve();
    }
  }
  function actions() {
    const n=here();
    const action=(id,label,run,disabled=false)=>({id,label,run,disabled});
    switch(s.phase) {
      case 'move':return n.edges.map(e=>action(e.to,'移動',()=>arrival(e)));
      case 'fight':return [
        action('win','勝利する',()=>finishFight(true)),
        action('lose','敗北する',()=>{ s.phase='lost'; log('敗北。再挑戦または撤退を選択。'); })
      ];
      case 'lost':return [
        action('retry','同じ戦闘をやりなおす',()=>{s.phase='fight';log('再挑戦。戦闘開始時に復帰。');}),
        action('escape',s.key==='main'?'脱出させて続ける':'脱出して入口で目覚める',()=>finishFight(false),s.key==='main' && s.fight.boss),
        action('end','ランを終了',()=>{s.phase='end';log('ランを終了。');})
      ];
      case 'gate':return [
        action('enter','脇道に入る',()=>{
          s.parent=s.path;s.key=n.gate;s.path=['0-0'];s.phase='move';
          log(sides[s.key].name+'に進入。ステージ効果が有効になった。');
        }),
        action('decline',n.dedicated && c.decline?'物資を拾って見送る　報酬 ＋'+c.decline:'入らずに進む',()=>{
          s.visited[n.id]='見送り';s.phase='move';
          if(n.dedicated) s.loot+=c.decline;
          log('脇道を見送った。'+(n.dedicated && c.decline?'報酬 ＋'+c.decline:''));
        })
      ];
      case 'exit':return [action('return','報酬を受け取り入口に戻る',()=>leave(true))];
      case 'rest':return [
        action('rest','休息　HP ＋'+percent(c.heal),()=>{log('休息　HP ＋'+hp(percent(c.heal)));resolve();}),
        action('treat','治療　負傷・疲労を解除',()=>{s.wounds=s.tired=0;log('負傷・疲労を解除。');resolve();},!s.wounds && !s.tired)
      ];
      case 'event':{
        const {effect,price,prize}=s.event;
        return [
          action('accept',{trade:'宝箱を開ける',heal:'祈って回復',cure:'治療を依頼'}[effect],()=>{
            if(effect==='trade'){hp(-price);s.loot+=3;}
            if(effect==='heal')hp(price);
            if(effect==='cure'){s.loot-=price;s.wounds=s.tired=0;}
            log(s.event.title+'　'+{trade:'HP −6、報酬 ＋3',heal:'回復',cure:'治療'}[effect]);resolve();
          },effect==='cure'?(s.loot<price||(!s.wounds&&!s.tired)):effect==='trade'&&s.hp<=price),
          action('pass',prize?'物資を得る　報酬 ＋'+prize:'通り過ぎる',()=>{
            s.loot+=prize;log(s.event.title+(prize?'　報酬 ＋'+prize:'　通過'));resolve();
          })
        ];
      }
      case 'trap':return [action('ok','進路を選ぶ',resolve)];
      default:return [];
    }
  }
  const history=[];
  return {maps,s,actions,here,nameOf,history,formations,opponents,guaranteed,
    act(id) {
      const choice=actions().find(a=>a.id===id&&!a.disabled);
      if(!choice) return false;
      const before=structuredClone(s);
      if(forecasts.has(s))forecasts.set(before,forecasts.get(s));
      history.push(before);
      choice.run();
      forecasts.delete(s);
      return true;
    },
    undo() {
      if(!history.length) return;
      for(const k of Object.keys(s)) delete s[k];
      Object.assign(s,history.pop());
      forecasts.delete(s);
    }
  };
}
