import {mapData,mapRange,encounterData} from './public/map-fields.js';
import {stageMaps} from '../../src/map/graph.mjs';
import {cueTypes,cueWeights} from '../../src/map/encounter-cues.mjs';
export function validateMap(model,refs,enemyModel){
  const issues=[];
  const add=(name,message)=>{
    const node=model.declarations.find(d=>d.name===name)?.node;
    issues.push({file:model.file,line:model.source.slice(0,node?.start??0).split('\n').length,code:'CONFIG',message});
  };
  const data=mapData(model);
  const {MAP_STAGES:stages,MAP_SIDES:sides,MAP_EVENTS:events,MAP_TRAPS:traps,MAP_CUES:cues}=data;
  const {enemies}=encounterData(enemyModel);
  const visit=(obj,group)=>{
    for(const [key,v] of Object.entries(obj)){
      if(v&&typeof v==='object')visit(v,group);
      if(typeof v==='number'){
        const {min,max,step}=mapRange(key,group);
        if(!Number.isFinite(v)||v<min||v>max||step===1&&!Number.isInteger(v))add(group,key+' は '+min+'～'+max+(step===1?' の整数':'')+'で指定してください。');
      }
      if(key==='epDamageParts'&&(!Array.isArray(v)||!v.length||new Set(v).size!==v.length||v.some(part=>!['M','B','C','V','A'].includes(part))))
        add(group,'記録部位は M・B・C・V・A から重複しないように選択してください。省略すると C です。');
      const table=({conversation:'conversations',card:'cards',relic:'relics',status:'statuses'})[key];
      if(table&&refs[table]&&!refs[table].some(r=>r.key===v))add(group,'未登録の参照先 '+key+' '+v);
    }
  };
  for(const [name,v] of Object.entries(data))if(v)visit(v,name);
  for(const [id,trap] of Object.entries(traps??{})){
    if(!['none','mist','pool','vine'].includes(trap.animation)||!Number.isFinite(trap.holdMs))
      add('MAP_TRAPS',id+' の演出と反応時間を指定してください。');
  }
  if(!stages?.[1])add('MAP_STAGES','最初の階層 1 が必要です。');
  for(const [id,e] of Object.entries(events??{}))if(!e.choices?.length)add('MAP_EVENTS',id+' の選択肢が必要です。');
  const teamOk=team=>Array.isArray(team)&&team.length>0&&team.length<=3&&team.every(k=>enemies.some(e=>e.id===k));
  for(const [id,event] of Object.entries(events??{}))for(const option of event.choices??[]){
    if(option.team&&(!option.battle||!teamOk(option.team)))add('MAP_EVENTS',id+' の戦闘を有効にし、登録済みの敵を1〜3体指定してください。');
    if(option.chooseCard&&(!['attack','caress'].includes(option.chooseCard.category)||!option.chooseCard.count||option.battle))
      add('MAP_EVENTS',id+' のカード選択には愛撫か攻撃、候補数1〜3を設定し、同時に戦闘は指定しないでください。');
  }
  for(const [id,z] of Object.entries(sides??{})){
    const rates=z.rewardRates;
    if(rates&&rates.common+rates.uncommon+rates.rare!==100)add('MAP_SIDES',id+' の報酬率の合計を100%にしてください。');
    if(z.finalTeam&&(!teamOk(z.finalTeam)||z.camp))add('MAP_SIDES',id+' の固定戦には登録済みの敵を1～3体指定し、テントは外してください。');
    if(z.excludeEnemies?.some(k=>!enemies.some(e=>e.id===k)))add('MAP_SIDES',id+' の除外対象の敵が未登録です。');
    if(z.everyRoad&&(!z.everyRoad.length||z.everyRoad.some(t=>!traps[t])))add('MAP_SIDES',id+' の全ての道に置く罠候補を確認してください。');
    if(!['pink','timber','water'].includes(z.entrance))add('MAP_SIDES',id+' の入口を選択してください。');
  }
  for(const [id,row] of Object.entries(cues??{})){
    if(!enemies.some(e=>e.id===id))add('MAP_CUES','未登録の敵 '+id);
    for(const key of Object.keys(row))if(!Object.hasOwn(cueTypes,key)||cueWeights[id]&&!Object.hasOwn(cueWeights[id],key))add('MAP_CUES','未登録の痕跡 '+key);
  }
  if(issues.length)return issues;
  for(const [id,c] of Object.entries(stages??{})){
    try{
      if(!/^[1-9]\d*$/.test(id)||c.next!==undefined&&!stages[c.next])throw Error('階層番号または進行先が不正です。');
      const seen=new Set();
      for(let i=+id;i;i=stages[i]?.next){if(seen.has(i))throw Error('階層が循環します。');seen.add(i);}
      for(const team of [c.boss,...(c.subBoss?[c.sideBoss]:[])])
        if(!team.length||team.length>3||team.some(k=>!enemies.some(e=>e.id===k)))throw Error('ボス編成には登録済みの敵を1～3体指定してください。');
      if(!enemies.some(e=>e.stages.includes(+id)&&e.threat>0&&e.threat<=c.low))throw Error('最低危険度で出現できる敵がいません。');
      if(c.event&&!c.eventPool.length||!c.trapPool.length&&(c.trap||c.road||c.sidePool.some(k=>sides[k]?.trap)))throw Error('有効なイベント・罠には候補が必要です。');
      if(new Set(c.sidePool).size!==c.sidePool.length||c.sidePool.includes('main'))throw Error('脇道の重複・予約名 main は使用できません。');
      for(const [pool,defs] of [[c.sidePool,sides],[c.eventPool,events],[c.trapPool,traps]])for(const k of pool)if(!Object.hasOwn(defs,k))throw Error('参照先がありません '+k);
      if(c.rareSide&&(!c.sidePool.includes(c.rareSide)||c.rareSideChance===undefined))throw Error('希少な脇道は候補内から指定し、出現割合も設定してください。');
      for(const key of c.sidePool){
        const zone=sides[key];
        if(zone.everyRoad?.some(k=>!c.trapPool.includes(k)))throw Error(key+' の固定罠候補を階層の罠候補に含めてください。');
        if(!zone.noBattleTiles&&!enemies.some(e=>e.stages.includes(zone.enemyStage??+id)&&!zone.excludeEnemies?.includes(e.id)&&e.threat>0&&e.threat<=c.low))
          throw Error(key+' の最低危険度で出現できる敵がいません。');
      }
      const config={...c,sides,traps:Object.fromEntries(c.trapPool.map(k=>[k,traps[k]]))};
      for(let i=0;i<12;i++)stageMaps(config,String(i),events);
    }catch(e){add('MAP_STAGES','階層 '+id+'  '+e.message);}
  }
  return issues;
}
