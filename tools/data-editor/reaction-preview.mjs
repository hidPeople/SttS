import {renderer,value} from './card-text-preview.mjs';
import {scene} from './enemy-preview.mjs';
import {analyze} from './schema.mjs';
import {touchEvents} from './public/reaction-labels.js';

const methods=['cardPlayerEpDamagePreview','cardWillCausePlayerOrgasm','modifiedPlayerEpDamageForCard',
  'cardEffectsInExecutionOrder','effectTargets','cardPlayBlockReason','cardPrimaryTargetEnemy',
  'resolveFlavorLines','cardPreviewEffectAmount','effectRepeatContext','isEnemyTargetEffect',
  'bindingEnemyForContext','counterCardTargetEnemy','cardPreviewEffectTimes','cardEffectDisplay','indexPlayerRelics','relicTriggersForTiming'];
const cache=new WeakMap();
const member=(node,key)=>node?.entries?.find(e=>e.key===key)?.node;
const labels=map=>Object.entries(map).filter(([,d])=>d?.name).map(([id,d])=>({id,label:d.name.ja??id}));

// Resolve inert data once per draft revision. Object identity distinguishes repeated
// quotes in different branches, even when their text and style are identical.
function prepare(program,root){
  const read=file=>analyze(program,root,'src/data/'+file+'.ts').declarations;
  const {cards,relics,statuses,sources,load}=renderer(program,root,'REACTION_TABLES',null,{});
  const refs=new WeakMap();
  const reactions=sources.reactions=Object.fromEntries(read('reactions').filter(d=>d.exported).map(d=>[d.name,value(d.node)]));
  const overrides=load('reactionOverrides');
  overrides.configureFixed({SILENT_REACTION:[reactions.SILENT_REACTION],NO_SPEECH:[reactions.NO_SPEECH],...reactions.REACTION_TABLES});
  function register(rule,group,entry=null,row=0){
    const idle=entry==='idle'?{idleFor:rule.idleFor,when:rule.when}:{};
    [...rule.quotes,...rule.gagged??[]].forEach((q,slot)=>refs.set(q,{group,entry,row,slot,...idle}));
  }
  for(const [key,rows] of Object.entries(reactions.REACTION_TABLES))rows.forEach((r,i)=>register(r,'REACTION_TABLES',key,i));
  for(const id of ['SILENT_REACTION','NO_SPEECH'])register(reactions[id],id);
  const cardNodes=read('cards').find(d=>d.name==='CARD_DEFINITIONS').node;
  const {defineCard}=load('effectBuilders');
  for(const {key,node} of (cardNodes.args?.[0]??cardNodes).entries){
    const hover=member(member(node.args?.[0],'flavors'),'card.hover');
    const pool=value(hover);
    pool?.forEach((entry,i)=>{
      const n=hover.items[i];
      (entry.lines??[entry]).forEach((line,j)=>{
        if(line.kind==='quote')refs.set(line.text,{group:'CARD_DEFINITIONS',entry:key,start:(member(n,'lines')?.items[j]??n).start});
      });
    });
    cards[key]={...defineCard(cards[key]),id:key,flavors:{'card.hover':pool}};
  }
  overrides.configureFlavors(undefined,cards);
  const {FLAVOR_EVENTS,EFFECT_TIMINGS,EP_DAMAGE_PARTS}=load('types');
  const statusNodes=read('statuses').find(d=>d.name==='STATUS_DESCRIPTIONS').node;
  for(const [id,status] of Object.entries(statuses)){
    if(!status?.cardRestriction)continue;
    const n=member(statusNodes,id);
    const ref=member(member(n?.args?.[0]??n,'cardRestriction'),'rejectEvent')?.source;
    if(ref?.startsWith('FLAVOR_EVENTS.Card.'))statuses[id]={...status,cardRestriction:{...status.cardRestriction,rejectEvent:FLAVOR_EVENTS.Card[ref.split('.').at(-1)]}};
  }
  const defs=read('enemies'),get=id=>defs.find(d=>d.name===id)?.node;
  const grunt=value(get('GRUNT_DEFINITION'));
  const enemies=Object.fromEntries(get('ENEMY_DEFINITIONS').entries.map(({key,node})=>
    [key,{...(node.source.includes('GRUNT_DEFINITION')?grunt:{}),...value(node),id:key,intents:[]}]));
  const cardLabels=labels(cards);
  const names=new Set(),duplicates=new Set();
  for(const {label} of cardLabels){
    if(names.has(label))duplicates.add(label);
    names.add(label);
  }
  for(const item of cardLabels)if(duplicates.has(item.label))item.label+=' · '+item.id;
  const catalog={cards:cardLabels,enemies:labels(enemies),relics:labels(relics),
    statuses:labels(statuses).map(row=>({...row,owners:statuses[row.id].allowedOwners,group:statuses[row.id].exclusiveGroup})),
    parts:EP_DAMAGE_PARTS,
    player:sources.player.PLAYER_DEFINITION,ui:reactions.REACTION_UI};
  // Damage traces used while resolving automatic targets look up generated sensitivity labels.
  for(const part of EP_DAMAGE_PARTS)for(let level=1;level<=6;level++){
    const id=sources.statuses.sensitivityStatusId(part,level);
    statuses[id]={name:{ja:id,en:id},triggers:[]};
  }
  for(const {id} of catalog.relics)relics[id]={...relics[id],id};
  const {Player,Enemy}=load('Combatants');
  const {statusTriggersForTiming,sensitivityMultiplier,sensitivityStatusId,raisedGroupStatus}=sources.statuses;
  const bindings={EP_DAMAGE_PARTS,RELIC_DEFINITIONS:relics,STATUS_DESCRIPTIONS:statuses,
    statusTriggersForTiming,sensitivityMultiplier,sensitivityStatusId,raisedGroupStatus,
    ...load('passiveEffects'),...load('statusRuntime'),...load('comboRules'),...load('statusRestrictions'),
    ...load('cardTactics'),...load('relicRules'),...load('conditions'),Enemy,Player,EFFECT_TIMINGS,SETTINGS_STATE:{language:'ja'},
    localize:t=>t?.ja,Phaser:{Math:{Clamp:(v,a,b)=>Math.max(a,Math.min(b,v))}},
    cardDescriptionLines:load('cardDescription').cardDescriptionLines};
  // The common flavor file is large. Only read it when a touch is actually tried.
  let touches;
  function touchData(){
    if(touches)return touches;
    const source=read('flavorCatalog').find(d=>d.name==='GLOBAL_FLAVORS').node;
    const flavors={};
    for(const {entry} of Object.values(touchEvents)){
      const event=member(source,entry);
      flavors[entry]=value(event)??[];
      flavors[entry].forEach((block,row)=>{
        const n=event.items[row];
        (block.lines??[block]).forEach((line,slot)=>{
          const item=member(n,'lines')?.items[slot]??n;
          refs.set(line.text,{group:'GLOBAL_FLAVORS',entry,row,slot,start:item.start});
        });
      });
    }
    overrides.configureFlavors(flavors);
    const tips=value(read('tutorialTips').find(d=>d.name==='TUTORIAL_TIPS').node)
      .filter(t=>t.event==='portraitTouch'&&t.battleId==='prologue');
    return touches={flavors,tips};
  }
  return {cards,statuses,refs,enemies,catalog,bindings,load,touchData};
}

export function reactionPreview(program,root,{scenario:s={},initial=false}={}){
  if(!cache.has(program))cache.set(program,prepare(program,root));
  const {cards,statuses,refs,enemies:defs,catalog,bindings,load,touchData}=cache.get(program);
  const {Player,Enemy}=bindings;
  const player=new Player({...catalog.player,relics:catalog.relics.filter(r=>s.relic?.[r.id]).map(r=>r.id),maxEp:s.maxEp??catalog.player.maxEp});
  const makeEnemy=id=>new Enemy(defs[catalog.enemies.find(d=>d.id===id)?.id??catalog.enemies[0].id],()=>0);
  const enemy=makeEnemy(s.target),enemies=[enemy];
  if(s.other)enemies.push(makeEnemy(s.other));
  for(const [key,unit] of [['player',player],['enemy',enemy],['second',enemies[1]]]){
    if(!unit)continue;
    for(const {id} of catalog.statuses){
      if(statuses[id].allowedOwners?.includes(key==='player'?'player':'enemy')&&s[key]?.[id]>0)unit.statuses.set(id,s[key][id]);
    }
  }
  player.energy=s.energy??player.maxEnergy;
  player.ep=s.ep??0;player.hp=s.hp??player.maxHp;player.block=s.block??0;
  const event=s.event??'card',card=event==='card'?cards[catalog.cards.find(c=>c.id===s.card)?.id??catalog.cards[0].id]:undefined;
  const ctx={source:card?'card':'system',player,actor:player,enemies,selectedEnemy:enemy,triggerEnemy:enemy,
    card,sourceId:card?.id,status:card?.purgeStatus,cardsPlayedThisTurn:s.played??0};
  const h=scene(root,bindings,methods);
  Object.assign(h,{player,enemy,enemies,statusRuntime:new (load('statusRuntime').StatusRuntime)(),
    currentPlayerSensitivityLevel:part=>s.levels?.[part]??0,battleEventContext:input=>({...ctx,...input}),
    isPlayerTurn:true,relicsByTiming:new Map(),enemyLinkedCards:new Map(),enemyViews:[],playerEpReserveValue:s.reserve??0,
    deck:{drawPile:s.empty?[]:[{}],hand:s.generated?[{generated:true,definition:{id:'generated'}}]:[]},
    exitingCardUids:new Set(),epHold:{armed:s.armed},cardsPlayedThisTurn:ctx.cardsPlayedThisTurn});
  h.indexPlayerRelics();
  const blocked=card&&h.cardPlayBlockReason(card);
  if(card&&!blocked&&enemies.length>1){
    const preview=h.cardEffectDisplay(card);
    if(preview.automaticTargeting&&!preview.previewTargets.has(enemy))
      ctx.selectedEnemy=ctx.triggerEnemy=preview.previewTargets.values().next().value??enemy;
  }
  const {reactionOptions,reactionLine,reactionFlags,idleReactionPool}=load('reactions');
  const request={event,blocked,previousCardName:cards[s.previousCard]?.name,peakedThisTurn:s.peakedThisTurn,paidAftershocks:s.paidAftershocks,heldAmount:s.heldAmount??(s.held?1:0),
    prologue:s.battle==='prologue',turn:s.turn??1,beforeConversation:s.beforeConversation,
    continuous:s.continuous,intensity:s.intensity,
    willPeak:()=>!s.armed&&h.cardWillCausePlayerOrgasm(card,ctx),
    hover:()=>h.resolveFlavorLines(card.flavors['card.hover'],ctx),
    display:q=>typeof q==='string'?q:q.ja,renderLine:(bubble,q)=>({...reactionLine(bubble,q.ja),quote:q,...refs.get(q)})};
  let options,message,idle;
  if(Object.hasOwn(touchEvents,event)){
    const {entry}=touchEvents[event],{flavors,tips}=touchData();
    const {portraitTouchValues,headTouchBubble}=load('reactions');
    const count=Math.max(1,Math.floor(s.touchCount||1)),turn=s.turn||1,prologue=s.battle==='prologue';
    const target=event==='body'?s.part||'B':event;
    const flavorValues=portraitTouchValues(ctx,target,count,prologue,turn,request.heldAmount);
    if(prologue && s.tipsPending && tips.some(t=>t.untilTurn==null||turn<=t.untilTurn)){
      options=[];message='チュートリアルTipsを優先します。タッチ回数は進みません。';
    }else if(event==='body'&&count>2){
      options=[];message='3回目以降は通常の被快感処理です。今回の補正前の快感値は +'+(count-2)+'。タッチ専用の台詞はありません。';
    }else if(player.hp<=0||player.hasStatus('Fainted')){
      options=reactionOptions(ctx,{...request,event:'portrait'});
    }else{
      const total=count+(event==='sigil'?s.otherTouches??0:0);
      const frame=event==='head'?headTouchBubble(ctx):total>=catalog.ui.touchHeartFrom?catalog.ui.repeated:catalog.ui.body;
      options=h.resolveFlavorLines(flavors[entry],{...ctx,flavorValues}).filter(l=>l.kind==='quote').map(l=>({
        ...request.renderLine(l.bubble??frame,l.text),cry:l.cry
      }));
      if(!options.length)message='条件に一致する台詞はありません。';
    }
    options.forEach(r=>{r.touch=true;});
  }else if(event==='idle'){
    const pool=idleReactionPool(ctx,request);
    ({options,message}=pool);
    idle={group:pool.group,excluded:pool.excluded,rest:pool.rest};
  }else options=reactionOptions(ctx,request);
  if(options.some(r=>r.link)){
    const en=reactionOptions(ctx,{...request,display:q=>typeof q==='string'?q:q.en});
    options.forEach((r,i)=>{if(r.link)r.linkQuote={ja:r.link,en:en[i]?.link};});
  }
  const {maxHp,maxEp,maxEnergy}=catalog.player;
  return {message,idle,catalog:initial?{...catalog,player:{maxHp,maxEp,maxEnergy}}:undefined,options,flags:[...reactionFlags(ctx,request)],
    blocked:!!card&&(!!request.blocked||player.energy<card.cost),target:ctx.selectedEnemy.definition.name.ja,
    redirected:enemy!==ctx.selectedEnemy};
}
