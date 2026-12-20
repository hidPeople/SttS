import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import {renderer,value} from './card-text-preview.mjs';
import {analyze} from './schema.mjs';

// As in tests/enemy-intent-colors: only extract these methods from the installed scene.
// Neither the scene constructor nor code submitted by the client runs here.
const methods = [
  'enemyIntentDisplay','intentPlayerEpDamagePreview','intentEffectTotal','intentEffectPreview',
  'enemyIntentEffectsInExecutionOrder','effectsByPriority','isIntrudedStatus','effectRepeatCount',
  'effectChance','chanceBonusFromStatus','chanceBonusTarget','effectAmount','playerEffectiveMaxEp',
  'modifiedPlayerHpDamage','playerHpDamageMultiplier','modifiedEnemyEpDamage','modifiedPlayerEpDamage',
  'finalEpDamage','normalizedEpDamageParts','resolvePlayerEpDamageParts','playerEpDamageMultiplier',
  'playerNonArousalEpDamageMultiplier','playerSensitivityEpDamageMultiplier','currentPlayerArousalStatus',
  'isArousalStatus','epDamageMultiplierForArousal','highestStatusInGroup'
];
const factories=new Map(),colors=new WeakMap();
export function scene(root,bindings,extra=[]){
  const key=JSON.stringify([root,extra,Object.keys(bindings)]);
  const file=path.join(root,'src/scenes/BattleScene.ts'),stamp=fs.statSync(file).mtimeMs;
  if(factories.get(key)?.stamp!==stamp){
    const tree=ts.createSourceFile(file,fs.readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true);
    const cls=tree.statements.find(n=>ts.isClassDeclaration(n)&&n.name.text==='BattleScene');
    const code=[...new Set([...methods,...extra])].map(name=>{
      const method=cls.members.find(m=>m.name?.getText(tree)===name);
      if(!method)throw Error('行動予告の生成処理を確認してください。'+name);
      return method.getText(tree);
    }).join('\n');
    const js=ts.transpileModule('class Preview { '+code+' }',{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;
    factories.set(key,{stamp,create:new Function(...Object.keys(bindings),js+';return new Preview();')});
  }
  return factories.get(key).create(...Object.values(bindings));
}

export function enemyPreview(program,root,{data,scenario={},focus,lang='ja'}){
  const pools=new Map(data.pools.map(p=>[p.key,p.items.map(value)]));
  const aftershocks=pools.get('forced')[0];
  const {load,statuses,sources,relics}=renderer(program,root,'ENEMY_DEFINITIONS',null,{aftershocks,overload:value(data.overload)});
  const {defineEnemyIntent}=load('effectBuilders');
  for(const [k,items] of pools)pools.set(k,items.map(defineEnemyIntent));
  const {Enemy,Player}=load('Combatants');
  const definition={...value(data.definition),spriteRules:value(data.sprites),intents:pools.get('normal'),intents_E:pools.get('e'),intents_B:pools.get('b'),additionalIntentPools:Object.fromEntries(pools)};
  const player=new Player({...sources.player.PLAYER_DEFINITION,relics:[]});
  const enemy=new Enemy(definition,()=>0);
  const available=[];
  for(const [id,d] of Object.entries(statuses)){
    for(const owner of d.allowedOwners??[]){
      const rule=d.enemyIntentOverride;
      available.push({id,owner,label:d.name.ja,rule,group:d.exclusiveGroup});
      const count=scenario[owner]?.[id];
      if(count>0)(owner==='player'?player:enemy).statuses.set(id,count);
    }
  }
  for(const [id,d] of Object.entries(relics))if(d.enemyIntentOverride){
    available.push({id,owner:'relic',label:d.name.ja,rule:d.enemyIntentOverride});
    if(scenario.relic?.[id])player.relicIds.push(id);
  }
  for(const [owner,target] of [['player',player],['enemy',enemy]]){
    for(const k of ['hp','ep','block'])if(scenario[owner+'Stats']?.[k]!=null)target[k]=scenario[owner+'Stats'][k];
  }
  if(scenario.forced)enemy.setOrgasmAftershocksIntent(aftershocks);
  enemy.intentIndex=Math.max(0,Math.min(definition.intents.length-1,scenario.cursor??0));
  enemy.intentUsage=new Map(Object.entries(scenario.usage??{}));
  const enemies=[enemy],current=enemy.currentIntent(player,enemies);
  const key=current?.intentKey??(current?'e:0':null);
  const rows=[];
  for(const [pool,items] of pools){
    for(const [i,item] of items.entries()){
      const id=pool==='forced'?'forced:orgasmAftershocks':pool+':'+i;
      const ctx=enemy.intentContext(player,item,id,enemies);
      const checks=(item.conditions??[]).map(c=>load('conditions').evaluateConditions([c],ctx));
      const eligible=pool==='forced'?id===key:checks.every(Boolean);
      rows.push({id,pool,i,eligible,checks,conditions:item.conditions});
    }
  }
  const active=rows.find(r=>r.id===key),selected=rows.find(r=>r.id===focus)??active??rows[0];
  const candidates=rows.filter(r=>r.pool===active?.pool&&r.eligible);
  for(const r of rows)r.rate=active?.pool==='normal'||active?.pool==='forced'||!candidates.length?Number(r===active):candidates.includes(r)?1/candidates.length:0;
  const result={rows,active:active?.pool,key,available,selected:selected?.id,stats:{player:[player.maxHp,player.effectiveMaxEp],enemy:[enemy.maxHp,enemy.maxEp]}};
  if(!selected)return result;
  const item=pools.get(selected.pool)[selected.i];
  const intent={...item,intentKey:selected.id,
    ...(active?.pool===selected.pool?{causedByStatus:current.causedByStatus,causedByRelic:current.causedByRelic}:{})};
  const ctx={...enemy.intentContext(player,intent,intent.intentKey,enemies),triggerEnemy:enemy};
  const {evaluateConditions}=load('conditions');
  const {intentTipDescription}=load('intentTips');
  const {receivedEpDamage}=load('statusRestrictions');
  if(!colors.has(program)){
    const declarations=analyze(program,root,'src/data/ui.ts').declarations;
    const read=name=>value(declarations.find(d=>d.name===name).node);
    colors.set(program,{colors:read('ENEMY_INTENT_COLORS'),sizes:read('ENEMY_INTENT_TEXT')});
  }
  const style=colors.get(program);
  const h=scene(root,{Enemy,Player,evaluateConditions,receivedEpDamage,
    STATUS_DESCRIPTIONS:statuses,statusTriggersForTiming:sources.statuses.statusTriggersForTiming,
    relicEpDamageTakenMultiplier:load('relicRules').relicEpDamageTakenMultiplier,
    EFFECT_TIMINGS:load('types').EFFECT_TIMINGS,ENEMY_INTENT_COLORS:style.colors,
    STATUS_TIP_COLOR:'#ffaace',localize:t=>t[lang],Phaser:{Math:{Clamp:(v,a,b)=>Math.max(a,Math.min(b,v))}}});
  Object.assign(h,{player,enemy,enemies,statusRuntime:new (load('statusRuntime').StatusRuntime)(),
    currentPlayerSensitivityLevel:()=>0,battleEventContext:input=>({...ctx,...input})});
  const effects=h.effectsByPriority(h.enemyIntentEffectsInExecutionOrder(intent.effects),
    e=>e.kind==='status'&&e.target==='self'&&h.isIntrudedStatus(e.status)?0:1);
  const success=intent.chance===undefined?undefined:h.effectChance(intent,ctx);
  const tips=intentTipDescription({...intent,effects},lang,success,e=>h.intentEffectPreview(e,ctx,enemy));
  const forecast=h.enemyIntentDisplay(intent,enemy).segments.map(seg=>({...seg,fontSize:style.sizes[seg.sizeKey??'fontSize']}));
  const sprite=load('enemySprites').resolveEnemySpriteKey(definition,ctx);
  const sound=load('soundEffects');
  const attacks=effects.filter(e=>['hpDamage','epDamage'].includes(e.kind)).map(e=>{
    const type=e.attackAttribute??intent.attackAttribute??'strike';
    const part=e.kind==='hpDamage'&&e.target==='player'?e.damageEffectPart:undefined;
    return {type,part,amount:h.effectAmount(e,e.target==='player'?player:enemy),target:e.target,sound:sound.impactSound(type,ctx)};
  });
  return {...result,success,forecast,tips,sprite,fallback:definition.sprite??definition.id,attacks,
    sound:sound.intentSound(definition.id,intent.id,true),failure:sound.intentSound(definition.id,intent.id,false)};
}
