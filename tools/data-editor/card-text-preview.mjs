// Base card text preview uses the SAME model renderer, with inert draft values.
// Draft expressions are never evaluated as JavaScript.
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { analyze } from './schema.mjs';

function number(node) {
  if(ts.isNumericLiteral(node)) return Number(node.text);
  if(ts.isParenthesizedExpression(node)) return number(node.expression);
  if(ts.isPrefixUnaryExpression(node)) return node.operator === ts.SyntaxKind.MinusToken ? -number(node.operand) : number(node.operand);
  if(ts.isBinaryExpression(node)) {
    const a = number(node.left), b = number(node.right);
    switch(node.operatorToken.kind) { case ts.SyntaxKind.PlusToken: return a + b; case ts.SyntaxKind.MinusToken: return a - b; case ts.SyntaxKind.AsteriskToken: return a * b; case ts.SyntaxKind.SlashToken: return a / b; }
  }
  return NaN;
}
export function value(node) {
  if(!node) return undefined;
  if(node.kind === 'wrap') return value(node.inner);
  if(['string', 'number', 'boolean'].includes(node.kind)) return node.value;
  if(node.kind === 'array') return node.items.map(value);
  if(node.kind === 'object') return Object.fromEntries(node.entries.filter(e => e.key && !['flavors','visuals','iconImage'].includes(e.key)).map(e => [e.key, value(e.node)]));
  if(node.source?.startsWith('EFFECT_TIMINGS.')) {
    const key=node.source.split('.')[1];
    return key[0].toLowerCase()+key.slice(1);
  }
  if(node.kind === 'call') {
    if(['epDamageTakenMultiplier','hpDamageTakenMultiplier','epMaxMultiplier'].includes(node.callee))
      return {kind:node.callee,amount:value(node.args[0]),target:'player'};
    if(node.callee === 'l' || node.callee === 'text') return { en: value(node.args[0]), ja: value(node.args[1]) };
    if(node.callee === 'defineCard') {
      const card = value(node.args[0]); return { ...card, conditions: card.conditions ?? (card.playCondition === 'noCardsPlayedThisTurn' ? [{ kind: 'cardsPlayedThisTurn', operator: 'eq', value: 0 }] : []), textOrder: card.textOrder ?? Object.keys(card).map(k => k === 'playCondition' ? 'conditions' : k).filter(k => ['description', 'conditions', 'effects', 'categories', 'vanish', 'temporary'].includes(k)) };
    }
    if(node.callee === 'effect') return { kind: value(node.args[0]), target: value(node.args[1]), amount: value(node.args[2]), times: 1, ...value(node.args[3]) };
    if(node.callee === 'condition') return { kind: value(node.args[0]), operator: value(node.args[1]), ...value(node.args[2]) };
    if(['defineEnemyIntent','defineStatus', 'defineRelic'].includes(node.callee)) return value(node.args[0]);
  }
  if(!node.source || !/^[0-9.\s+*/()\-]+$/.test(node.source))return undefined;
  const source = ts.createSourceFile('number.ts', '(' + node.source + ')', ts.ScriptTarget.Latest, true);
  const numeric = number(source.statements[0]?.expression);
  if(Number.isFinite(numeric)) return numeric;
  return undefined;
}

// Only these trusted implementations on disk are compiled. Neither the editor
// input nor the draft program's TypeScript is ever passed to the compiler here.
const compiled=new Map(), catalogs=new WeakMap();
const permitted=new Set(['types','localization','descriptionValues','descriptionReferences','passiveEffects',
  'triggerTips','statusConsumption','statusCountUnit','effectValue','damageTrace','epHold','relicRules',
  'cardTactics','reactions','reactionOverrides','reactionLayout','gameText','tipTerms','cardDescription','Combatants','enemySprites','statusRuntime','conditions','comboRules','statusRestrictions','intentTips','intentPools','soundEffects','effectBuilders']);
function implementation(root,name) {
  const file=path.join(root,'src',['cardCategories','intentPools','soundEffects','effectBuilders','statuses'].includes(name)?'data':'models',name+'.ts');
  const stamp=fs.statSync(file).mtimeMs;
  if(compiled.get(file)?.stamp===stamp)return compiled.get(file).fn;
  let source=fs.readFileSync(file,'utf8');
  if(name==='statuses'){
    const tree=ts.createSourceFile(file,source,ts.ScriptTarget.Latest);
    source="const {STATUS_DESCRIPTIONS,PART_SENSITIVITY_LEVELS,MARKED_SENSITIVITY_MULTIPLIER}=require('../data/statuses');\n"+
      tree.statements.filter(n=>ts.isFunctionDeclaration(n)&&['raisedGroupStatus','sensitivityMultiplier','sensitivityStatusId'].includes(n.name.text)).map(n=>n.getText(tree)).join('\n');
  }
  if(name==='cardCategories') {
    const tree=ts.createSourceFile(file,source,ts.ScriptTarget.Latest);
    const fn=tree.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name.text==='restrictionText');
    source="import {localize,text as l} from './localization'; const CARD_CATEGORY_NAMES=require('../data/cardCategories').CARD_CATEGORY_NAMES;\n"+fn.getText(tree);
  }
  const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  const fn=new Function('exports','require',js);
  compiled.set(file,{stamp,fn});
  return fn;
}
function catalog(program,root) {
  if(catalogs.has(program))return catalogs.get(program);
  const result={};
  for(const file of ['cards','relics','statuses','ruleTipText','intentPools','playerStates','bodyParts','cardText','cardCategories','player']){
    const defs=analyze(program,root,'src/data/'+file+'.ts').declarations;
    result[file]=Object.fromEntries(defs.filter(d=>d.exported&& !d.typeDefinition && !d.template).map(d=>[d.name,value(d.node)]));
  }
  catalogs.set(program,result);
  return result;
}
export function renderer(program,root,group,entry,node) {
  const data=catalog(program,root);
  const definitions=(name,key)=>({...data[name][key],...(group===key&&node?{[entry]:value(node)}:{})});
  const cards=definitions('cards','CARD_DEFINITIONS'),statuses=definitions('statuses','STATUS_DESCRIPTIONS'),relics=definitions('relics','RELIC_DEFINITIONS');
  const names=Object.fromEntries(data.bodyParts.BODY_PART_DEFAULT_NAMES.map(p=>[p.part,p.name]));
  const modules=new Map([['userSettings',{USER_SETTINGS:{value:{language:'ja'}}}]]);
  const sources={...data,cards:{CARD_DEFINITIONS:cards},relics:{RELIC_DEFINITIONS:relics},
    statuses:{STATUS_DESCRIPTIONS:statuses,TIP_CATALOG:{statuses,cards}},
    cardCategories:{...data.cardCategories},bodyParts:{BODY_PART_TOKENS:Object.keys(names),bodyPartDefaultName:id=>names[id]}};
  if(group==='ENEMY_DEFINITIONS'||group==='REACTION_TABLES'){
    sources.enemies={ENEMY_TRAIT_REACTIONS:{},ENEMY_AFTERSHOCKS_OVERLOAD:node.overload,ENEMY_ORGASM_AFTERSHOCKS_INTENT:node.aftershocks};
    sources.statuses.statusTriggersForTiming=(id,timing)=>(statuses[id]?.triggers??[]).filter(t=>t.timing===timing);
  }
  function load(id){
    const name=path.basename(id);
    if(id.startsWith('../data/')&&Object.hasOwn(sources,name))return sources[name];
    if(modules.has(name))return modules.get(name);
    if(id==='../data/reactionPlacement.json'||id==='../data/reactionRules.json'){
      const file=path.join(root,'src/data',name);
      return {default:JSON.parse(program.getSourceFile(file)?.text??fs.readFileSync(file,'utf8'))};
    }
    if(!permitted.has(name))throw Error('未対応のプレビュー依存先 '+name);
    const mod={};modules.set(name,mod);
    implementation(root,name)(mod,load);
    return mod;
  }
  if(group==='ENEMY_DEFINITIONS')implementation(root,'intentPools')(sources.intentPools,load);
  implementation(root,'cardCategories')(sources.cardCategories,load);
  if(group==='REACTION_TABLES'){
    Object.assign(sources.statuses,data.statuses,{STATUS_DESCRIPTIONS:statuses});
    implementation(root,'statuses')(sources.statuses,load);
  }
  return {cards,statuses,relics,load,sources,tipCatalog:sources.statuses.TIP_CATALOG};
}

export function definitionPreview(program,root,{group,entry,node,count=0}) {
  if(group==='CARD_SYSTEM_TERMS'){
    const {load,sources}=renderer(program,root);
    if(!Object.hasOwn(sources.cardText.CARD_SYSTEM_TERMS,entry))throw Error('用語を選択してください。');
    const {cardTermDescription}=load('cardDescription');
    const data={};
    for(const lang of ['ja','en'])data[lang]=cardTermDescription(entry,false,lang);
    return data;
  }
  if(!['CARD_DEFINITIONS','RELIC_DEFINITIONS','STATUS_DESCRIPTIONS'].includes(group))throw Error('対象の定義を選択してください。');
  const {cards,statuses,relics,load,tipCatalog}=renderer(program,root,group,entry,node);
  const cardView=load('cardDescription');
  if(group==='CARD_DEFINITIONS'){
    if(!Object.hasOwn(cards,entry))throw Error('カードを選択してください。');
    const card={...cards[entry],id:entry};
    if(!card.effects || card.effects.some(e=>!e || typeof e.amount!=='number'))throw Error('プレビューで解釈できない効果の式があります。リテラル値・四則演算・effect()が対応対象です。');
    const result={ja:cardView.cardDescriptionLines(card,'ja'),en:cardView.cardDescriptionLines(card,'en'),issues:cardView.cardTextIssues(card)};
    for(const lang of ['ja','en']){
      for(const segment of result[lang].flat()){
        if(segment.term==='Aroused')segment.tip=cardView.cardTermDescription(segment.term,false,lang);
      }
    }
    return result;
  }
  const status=group==='STATUS_DESCRIPTIONS',registry=status?statuses:relics;
  if(!Object.hasOwn(registry,entry))throw Error('対象データを選択してください。');
  const def=registry[entry]={...registry[entry],id:entry};
  const {ruleDescription,descriptionValues}=load('descriptionValues');
  const {localizeGameText}=load('gameText');
  const authored=def.description,byOwner=def.descriptionsByOwner??{};
  if(def.tipFlavor)def.tipFlavor=descriptionValues(def.tipFlavor,def);
  if(def.tipValue)def.tipValue=descriptionValues(def.tipValue,def);
  def.tipFlavorByBattle=def.tipFlavorByBattle?.map(e=>({...e,text:descriptionValues(e.text,def)}));
  const variants=[];
  for(const owner of status?def.allowedOwners:[undefined]){
    def.description=ruleDescription(byOwner[owner]??authored,def,owner,tipCatalog,status?entry:undefined);
    def.descriptionsByOwner={};
    for(const battle of [undefined,...(def.tipFlavorByBattle??[]).map(e=>e.battleId)]){
      const render=lang=>status?cardView.statusTipDescription(entry,lang,text=>localizeGameText(text,lang),owner,undefined,[],battle):
        load('tipTerms').relicTipDescription(def,Number(count),lang);
      variants.push({owner,battle,ja:render('ja'),en:render('en')});
    }
  }
  return {variants};
}
export function cardTextPreview(program,root,entry){
  return definitionPreview(program,root,{group:'CARD_DEFINITIONS',entry});
}
