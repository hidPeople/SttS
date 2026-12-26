import config from '../data/reactionRules.json';
import { FLAVOR_EVENTS, type BattleFlavorSet, type CardDefinition, type ReactionBubble, type ReactionCry, type ReactionRule } from './types';

// The editor resolves the stable rule key to a slot among identical Japanese
// lines in one table/event. Never match by translated text or source line.
type Override = { file:string; scope:string; text:string; slot:number; bubble:ReactionBubble; cry:ReactionCry|'normal' };
const overrides = config.overrides as unknown as Override[];
const key = (file:string,scope:string,text:string) => JSON.stringify([file,scope,text]);
function selector(file:string) {
  const slots=new Map<string,number>();
  const index=new Map<string,Map<number,Override>>();
  for(const o of overrides){
    if(o.file!==file)continue;
    const id=key(file,o.scope,o.text);
    if(!index.has(id))index.set(id,new Map());
    index.get(id)!.set(o.slot??0,o);
  }
  return (scope:string,text:string|{ja:string})=>{
    const id=key(file,scope,typeof text==='string'?text:text.ja);
    const slot=slots.get(id)??0;
    slots.set(id,slot+1);
    return index.get(id)?.get(slot);
  };
}

export function configureFixed(tables:Record<string,ReactionRule[]>) {
  if(!overrides.length)return;
  const find=selector('reactions.ts');
  for(const [scope,rules] of Object.entries(tables)){
    for(const rule of rules)for(const list of [rule.quotes,rule.gagged]){
      list?.forEach((quote,i)=>{
        const o=find(scope,quote);
        if(!o)return;
        if(scope==='SILENT_REACTION'||scope==='NO_SPEECH'){
          rule.bubble=o.bubble;
          rule.cry=o.cry==='normal'?undefined:o.cry;
        }
        const line=typeof quote==='string'?{ja:quote,en:quote}:quote;
        list[i]={...line,bubble:o.bubble,cry:o.cry};
      });
    }
  }
}

export function configureFlavors(global?:BattleFlavorSet,cards?:Record<string,CardDefinition>){
  if(!overrides.length)return;
  const find=selector(global?'flavorCatalog.ts':'cards.ts');
  function visit(scope:string,entries:BattleFlavorSet[keyof BattleFlavorSet]){
    for(const entry of entries??[])for(const line of 'lines' in entry?entry.lines:[entry]){
      if(!line.bubble)continue;
      const o=find(scope,line.text);
      if(!o)continue;
      line.bubble=o.bubble;
      line.cry=o.cry==='normal'?undefined:o.cry;
    }
  }
  if(global)for(const [scope,event] of Object.entries(FLAVOR_EVENTS.Battle))visit(scope,global[event]);
  if(cards)for(const card of Object.values(cards)){
    const name=typeof card.name==='string'?card.name:card.name.ja;
    visit('カード固有・'+name,card.flavors?.[FLAVOR_EVENTS.Card.Hover]);
  }
}
