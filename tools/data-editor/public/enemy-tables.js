import {child,lineText} from './conversation-fields.js';
import {ruleSnapshot} from './rule-editor.js';
import {sourceLiteral} from './source-format.js';

const fields={normal:'intents',e:'intents_E',b:'intents_B'};
export const intentLabel=n=>lineText(child(n?.args?.[0]??n,'label')).ja?.value??'名称未設定';
export function enemyTables(model,id){
    const defs=new Map(model.declarations.map(d=>[d.name,d.node]));
    const raw=child(defs.get('ENEMY_DEFINITIONS'),id);
    const baseId=raw.kind==='expression'?raw.source:raw.entries?.find(e=>!e.key)?.node.source;
    const base=defs.get(baseId),root=raw.kind==='expression'?base:raw;
    if(!root?.entries)throw Error('敵の参照先が見つかりません。詳細フォームで確認してください。');
    const get=k=>child(root,k)??child(base,k);
    const extra=get('additionalIntentPools');
    function actions(array){
        if(!array)return [];
        if(array.items)return array.items.flatMap((n,i)=>n.kind==='wrap'?actions(n.inner):[{node:n,array,i}]);
        const match=array.source.match(/^(\w+)\.(\w+)\.filter\(\s*(\w+)\s*=>\s*\3\.id\s*(===|!==)\s*['"]([^'"]+)['"]\s*\)$/);
        if(!match)throw Error('参照先を解釈できない行動です。'+array.source);
        const [,ref,key,,op,test]=match;
        return actions(child(defs.get(ref),key)).filter(({node})=>(child(node.args[0],'id')?.value===test)===(op==='==='));
    }
    const pools=Object.entries(fields).map(([key,prop])=>({key,prop,array:get(prop)}));
    for(const e of extra?.entries??[])if(e.key)pools.push({key:e.key,prop:e.key,array:e.node});
    for(const pool of pools){
        pool.items=actions(pool.array);
        for(const a of pool.items)a.shared=a.array!==pool.array||!!base&&a.array===child(base,pool.prop)||raw!==root;
    }
    const forced=defs.get('ENEMY_ORGASM_AFTERSHOCKS_INTENT');
    pools.push({key:'forced',items:[{node:forced,shared:true}]});

    // Expand only declarative condition lists, never execute functions or filters from a draft.
    function expand(n,part,depth=0){
        if(!n)return n;
        if(depth>22)throw Error('条件の参照が深すぎます。');
        const next=x=>expand(x,part,depth+1);
        if(n.kind==='wrap')return next(n.inner);
        if(n.kind==='expression'){
            if(n.source==='part'&&part)return part;
            if(defs.has(n.source))return next(defs.get(n.source));
            throw Error('条件の参照先を確認してください。'+n.source);
        }
        if(n.kind==='array')return {kind:'array',items:n.items.flatMap(i=>{
            const v=next(i);return i.kind==='wrap'?v.items:[v];
        })};
        if(n.kind==='call'){
            const template=defs.get(n.callee+' / 生成テンプレート 1');
            if(template)return expand(template,n.args[0],depth+1);
            return {kind:'call',callee:n.callee,args:n.args.map(next)};
        }
        if(n.kind==='object')return {kind:'object',entries:n.entries.map(e=>({key:e.key,node:next(e.node)}))};
        return n;
    }
    function snapshot(pending){
        function action({node}){
            const def=node.args?.[0]??node;
            const snap=ruleSnapshot(def,pending);
            const c=snap.entries.find(e=>e.key==='conditions');
            if(c)c.node=ruleSnapshot(expand(child(def,'conditions')),pending);
            return snap;
        }
        const props=['id','name','maxHp','maxEp','traits','sprite'].flatMap(key=>get(key)?[{key,node:ruleSnapshot(get(key),pending)}]:[]);
        return {definition:{kind:'object',entries:props},
            sprites:ruleSnapshot(expand(get('spriteRules')??{kind:'array',items:[]})),
            pools:pools.map(p=>({key:p.key,items:p.items.map(action)})),
            overload:ruleSnapshot(defs.get('ENEMY_AFTERSHOCKS_OVERLOAD'))};
    }
    return {root,get,pools,snapshot,expand,extra};
}
export function conditionSource(n){
    if(n.kind==='call')return n.callee+'('+n.args.map(conditionSource).join(', ')+')';
    if(n.kind==='array')return '['+n.items.map(conditionSource).join(', ')+']';
    if(n.kind==='object')return '{ '+n.entries.map(e=>e.key+': '+conditionSource(e.node)).join(', ')+' }';
    return sourceLiteral(n.value);
}
