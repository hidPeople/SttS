import { CARD_DEFINITIONS } from '../data/cards';
import { MAP_REST, type MapEffect } from '../data/map';
import { PLAYER_DEFINITION } from '../data/player';
import { STATUS_DESCRIPTIONS, statusTriggersForTiming } from '../data/statuses';
import { RELIC_DEFINITIONS } from '../data/relics';
import { Player } from '../models/Combatants';
import { evaluateConditions, playerStateValues, statusGroupLevel } from '../models/conditions';
import { chainStatusToApply } from '../models/orgasmPresentation';
import { isOrgasmIntervalDue } from '../models/relicRules';
import { sensitivityLevelForProgress, type RunState } from '../models/RunState';
import { EFFECT_TIMINGS as T, EP_DAMAGE_PARTS, type BattleEventContext, type EffectDefinition, type EffectTiming, type EpDamagePart, type StatusEffect } from '../models/types';

export function restoredPlayer(run:RunState) {
  const p=new Player({...PLAYER_DEFINITION,relics:[...run.relicIds]});
  p.hp=Math.min(p.maxHp,Math.max(0,run.playerHp));
  p.orgasmCount=run.playerOrgasmCount;
  p.epDamageByPart={...run.playerEpDamageByPart};
  p.orgasmByPart={...run.playerOrgasmByPart};
  p.recentOrgasmByPart={...run.playerRecentOrgasmByPart};
  p.arousalMark=run.playerArousalMark;
  p.statusActiveTurns={...run.playerStatusActiveTurns};
  for(const {effect,stacks} of run.playerStatuses)if(stacks>0)p.statuses.set(effect,stacks);
  p.restoreGroupDefaults();
  p.ep=Math.min(p.effectiveMaxEp,Math.max(0,run.playerEp));
  return p;
}

export function nextReserve(max:number, floor:number) {
  return Math.min(Math.floor(max*.9),floor+Math.max(1,Math.floor(max*.1)));
}
export type Rise = (start:number,end:number,max:number,parts:EpDamagePart[],peak:boolean,index:number)=>Promise<void>;
export class MapEffects {
  readonly player:Player;
  constructor(readonly run:RunState, private rise:Rise=async()=>{}) {
    this.player=restoredPlayer(run);
  }
  // Snapshot only the values displayed on the map. Compare actual changes,
  // including capped healing, refreshed durations and duplicate relics.
  beforeChange() {
    const p=this.player;
    return {hp:p.hp,ep:p.ep,floor:this.run.playerEpReserveValue,deck:this.run.deckIds.length,
      relics:p.relicIds.length,statuses:new Map(p.statuses)};
  }
  changesSince(before:ReturnType<MapEffects['beforeChange']>,effect:MapEffect={}) {
    const p=this.player;
    const ids=new Set([...before.statuses.keys(),...p.statuses.keys()]);
    const statuses=[...ids].map(id=>({id,from:before.statuses.get(id)??0,to:p.statuses.get(id)??0}))
      .filter(s=>s.from!==s.to||s.id===effect.status);
    return {
      hp:p.hp-before.hp, full:!!effect.heal&&before.hp===p.maxHp,
      ep:p.ep-before.ep, floor:this.run.playerEpReserveValue-before.floor,
      cards:this.run.deckIds.slice(before.deck),deck:before.deck,
      relics:p.relicIds.slice(before.relics),
      owned:effect.relic&&p.relicIds.slice(0,before.relics).includes(effect.relic)?effect.relic:undefined,
      statuses,
    };
  }
  sync() {
    const p=this.player;
    this.run.playerHp=Math.max(1,p.hp);
    this.run.playerEp=p.ep;
    this.run.playerOrgasmCount=p.orgasmCount;
    this.run.playerEpDamageByPart={...p.epDamageByPart};
    this.run.playerOrgasmByPart={...p.orgasmByPart};
    this.run.playerRecentOrgasmByPart={...p.recentOrgasmByPart};
    this.run.playerStatuses=Array.from(p.statuses,([effect,stacks])=>({effect,stacks})).filter(s=>s.stacks>0);
  }
  private get context():BattleEventContext {
    return {source:'system',sourceName:'Map',player:this.player,actor:this.player,statusOwner:this.player,enemies:[]};
  }
  voiceFacts():Record<string,number> {
    const p=this.player, max=p.effectiveMaxEp;
    const states=playerStateValues(this.context);
    const facts:Record<string,number>={...Object.fromEntries(p.statuses),...states,HP:p.hp*100/p.maxHp,EP:p.ep*100/max,EPReserve:this.run.playerEpReserveValue*100/max,infested:states.Infestation,inserted:0,intruded:0,paid:0,Death:0};
    for (const part of EP_DAMAGE_PARTS)facts['level:'+part]=sensitivityLevelForProgress(p.orgasmByPart[part],p.epDamageByPart[part],this.run.playerSensitivityBonus[part]);
    return facts;
  }
  private grant(id:StatusEffect,n:number) {
    const p=this.player,def=STATUS_DESCRIPTIONS[id];
    if(!def?.allowedOwners.includes('player'))return;
    if(def.exclusiveGroup)for(const status of p.statuses.keys())
      if(status!==id && STATUS_DESCRIPTIONS[status].exclusiveGroup===def.exclusiveGroup)p.statuses.delete(status);
    if(def.singleStack)p.statuses.set(id,1);
    else if(typeof def.durationTurns==='number')p.statuses.set(id,Math.max(n,p.statuses.get(id)??0));
    else p.addStatus(id,n);
  }
  // No turn processing here. Enemy, energy and hand effects have no target on the route.
  timing(timing:EffectTiming) {
    const p=this.player,ctx=this.context;
    const apply=(e:EffectDefinition)=>{
      if(e.target!=='player'||e.onlyDuringPlayerTurn||!evaluateConditions(e.targetConditions,ctx)||Math.random()>=(e.chance??1))return;
      switch(e.kind){
        case 'hpHeal': p.healHp(e.amount);break;
        case 'hpDamage': p.hp=Math.max(1,p.hp-e.amount);break;
        case 'epReserveHeal': this.run.playerEpReserveValue=Math.max(0,this.run.playerEpReserveValue-e.amount);break;
        case 'status': if(e.status)this.grant(e.status,e.stacks??1);break;
        case 'removeStatus': if(e.status)p.consumeStatus(e.status,e.amount||Infinity);break;
      }
    };
    for(const id of [...p.statuses.keys()]){
      if(!p.hasStatus(id))continue;
      for(const t of statusTriggersForTiming(id,timing)){
        if(!evaluateConditions(t.conditions,ctx))continue;
        if(t.chance!==undefined && !(t.guaranteedWhen?.length&&evaluateConditions(t.guaranteedWhen,ctx))&&Math.random()>=t.chance)continue;
        t.effects.forEach(apply);
      }
    }
    for(const id of p.relicIds)for(const t of RELIC_DEFINITIONS[id]?.triggers??[]){
      if(t.timing===timing&&isOrgasmIntervalDue(p.orgasmCount,t.orgasmInterval))t.effects.forEach(apply);
    }
    this.sync();
  }
  async apply(e:MapEffect) {
    const p=this.player;
    if(e.heal)p.healHp(e.heal);
    if(e.status)this.grant(e.status,e.stacks??1);
    if(e.card)this.run.deckIds.push(e.card);
    if(e.relic&&!p.relicIds.includes(e.relic)){p.relicIds.push(e.relic);this.run.relicIds.push(e.relic);}
    if(e.ep)await this.pleasure(e.ep,e.epDamageParts);
    this.sync();
  }
  // Map amounts are final values. Carry overflow through every peak, including the one at full EP.
  async pleasure(amount:number,targets?:EpDamagePart[]) {
    const parts:EpDamagePart[]=targets?.length?[...new Set(targets)]:['C'];
    const p=this.player,j=this.run.map!;
    let index=0;
    while(amount>0){
      const max=p.effectiveMaxEp,add=Math.min(amount,Math.max(0,max-p.ep)),peak=p.ep+add>=max;
      await this.rise(p.ep,p.ep+add,max,parts,peak,index++);
      amount-=add;
      p.ep+=add;
      p.recordEpDamage({amount:add,parts,causedOrgasm:peak,source:'system',sourceName:'Map'});
      if(peak){
        const chain=chainStatusToApply(p,++j.cycle);
        if(chain){
          for(const id of ['MultipleOrgasms','OrgasmsHell','MultipleOrgasmsTorture'] as const)p.statuses.delete(id);
          this.grant(chain,1);
        }
        this.run.playerEpReserveValue=nextReserve(max,this.run.playerEpReserveValue);
        this.timing(T.PlayerOrgasm);
        p.recoverFromOrgasm(this.run.playerEpReserveValue,p.effectiveMaxEp);
        this.timing(T.PlayerOrgasmRecovered);
      }
      this.sync();
    }
  }
  get canCalm(){return this.player.hasStatus('TurnedOn')||statusGroupLevel(this.player.statuses,'arousal')>0;}
  get purgeCost(){return Math.ceil(this.player.effectiveMaxEp*MAP_REST.purgeEpPercent/100);}
  parasites(part:'V'|'A'){
    return [...this.player.statuses.keys()].filter(id=>id.startsWith('Infested'+part+'_')&&this.player.hasStatus(id));
  }
  canPurge(part:'V'|'A'){return !this.run.map?.purgeTarget&&this.parasites(part).length>0;}
  sleep(){
    const p=this.player;
    p.healHp(Math.ceil(p.maxHp*MAP_REST.healPercent/100));
    p.ep=Math.floor(p.ep*MAP_REST.epRetainedPercent/100);
    this.run.playerEpReserveValue=Math.floor(this.run.playerEpReserveValue*MAP_REST.epRetainedPercent/100);
    this.sync();
  }
  async calm(){
    if(!this.canCalm)return false;
    const hit=CARD_DEFINITIONS.rubOneOut.effects.find(e=>e.kind==='epDamage'&&e.target==='player');
    await this.pleasure(Math.max(1,this.player.effectiveMaxEp-this.player.ep),hit?.epDamageParts);
    return true;
  }
  get restClimaxes(){return this.run.map?.restClimaxes??0;}
  get pullChance(){return Math.max(0,100-this.restClimaxes*MAP_REST.purgePenalty);}
  get pullFailureMessage(){
    const chance=this.pullChance;
    return chance>=50?MAP_REST.pullFailure:chance>=20?MAP_REST.pullTooDeep:MAP_REST.pullExhausted;
  }
  async stir(part:'V'|'A',announce:(id:StatusEffect)=>Promise<boolean>,rng=Math.random){
    const j=this.run.map!;
    if(!this.canPurge(part))return false;
    const ids=this.parasites(part),id=ids[Math.floor(rng()*ids.length)];
    if(!await announce(id))return false;
    // Only one activity can be repeated per rest. Road effects at arrival do not count.
    const before=this.player.orgasmCount;
    await this.pleasure(this.purgeCost,[part]);
    j.restClimaxes=this.restClimaxes+(this.player.orgasmCount-before);
    j.purgeTarget=id;
    return true;
  }
  pull(rng=Math.random){
    const j=this.run.map!,id=j.purgeTarget;
    if(!id)return false;
    delete j.purgeTarget;
    const ok=this.player.hasStatus(id)&&rng()*100<this.pullChance;
    if(ok)this.player.consumeStatus(id);
    this.sync();
    return ok;
  }
  remove(indices:number[]){
    const deck=this.run.deckIds;
    if(!indices.length||indices.length>MAP_REST.removeCards||indices.length>=deck.length||new Set(indices).size!==indices.length||indices.some(i=>!Number.isInteger(i)||!deck[i]))return false;
    this.run.deckIds=deck.filter((_,i)=>!indices.includes(i));
    return true;
  }
}
