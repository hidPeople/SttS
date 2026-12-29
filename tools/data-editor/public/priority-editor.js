import { literal } from './sprite-values.js';
import { child,patchFields } from './conversation-fields.js';
import { arraySource, sourceValue } from './source-format.js';

export const factorNames={Death:'死亡',hasInserted:'挿入中',hasIntruded:'侵入中',hover:'ホバー',HPdamage:'ダメージ',EPdamage:'快感値上昇',
    AftershockBreath:'余韻消費',orgasm:'絶頂',EPReserve:'快感値下限',Desire:'欲求',Battered:'満身創痍',Invasion:'侵襲',Infestation:'寄生'};
const schemaNames={states:'PortraitState',connections:'PortraitConnection',events:'PortraitEvent',percentComparisons:'PortraitPercentStat',interactions:'PortraitInteraction'};

// A position is the gap BEFORE an item. Group moves retain the entire original source block.
export function movePriority(groups,from,to) {
    const copy=groups.map(g=>({...g,factors:[...g.factors]}));
    const isGroup=from.item===undefined;
    if(isGroup!==(to.item===undefined) || (!isGroup && copy[from.row].type!==copy[to.row].type))return groups;
    const a=isGroup?copy:copy[from.row].factors, b=isGroup?copy:copy[to.row].factors;
    const start=isGroup?from.row:from.item, target=isGroup?to.row:to.item;
    const [item]=a.splice(start,1);
    b.splice(target-(a===b && start<target?1:0),0,item);
    return copy;
}

export function prioritySource(list,source,groups) {
    const items=groups.map(({node,type,factors})=>{
        if(!node)return {source:sourceValue({type,factors})};
        if(JSON.stringify(literal(child(node,'factors')))===JSON.stringify(factors))return node;
        return {...node,source:patchFields(node,{factors})};
    });
    return arraySource(items,list,source);
}
export function priorityEditor(host,model,root,refs,groupNames,write) {
    const list=child(root,'priority');
    const groups=list.items.map(node=>({...literal(node),node}));
    const commit=next=>write(list,()=>prioritySource(list,model.source,next));
    const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;};
    const select=(label,options)=>{
        const s=el('select');s.setAttribute('aria-label',label);
        for(const [id,name] of options)s.append(new Option(name,id));
        return s;
    };
    const button=(name,fn)=>{const b=el('button',name);b.onclick=fn;return b;};
    const panel=el('div',null,'priority-panel');
    host.append(panel);
    const add=select('追加する分類',Object.entries(groupNames));
    const tools=el('div',null,'cv-line');
    tools.append(add,button('＋ 分類を追加',()=>commit([...groups,{type:add.value,factors:[]}])));
    const order=select('同じ条件の閾値が競合したとき',[['stricter','厳しい条件が優先'],['looser','緩い条件が優先']]);
    order.value=literal(child(root,'ThresholdOrder'));
    order.onchange=()=>write(root,()=>patchFields(root,{ThresholdOrder:order.value}));
    tools.append('閾値が重なる場合',order);
    panel.append(el('strong','上の段ほど優先。同じ段では左から順に判定します。'),
        el('p','⠿ をドラッグして段を移動。各要因は同じ分類の別の段にも移せます。分類を追加すると、間に別の条件を挟めます。'),tools);
    let origin;
    function drag(e,where) {
        e.draggable=true;
        e.ondragstart=ev=>{origin=where;ev.dataTransfer.effectAllowed='move';ev.dataTransfer.setData('text/plain',e.textContent);};
        e.ondragend=()=>{origin=null;clear();};
    }
    function clear(){panel.querySelectorAll('[data-insert]').forEach(n=>delete n.dataset.insert);}
    function zone(el,row,item,tail=false) {
        function destination(ev) {
            if(!origin || (origin.item===undefined)!==(item===undefined))return;
            if(item!==undefined && groups[origin.row].type!==groups[row].type)return;
            const r=el.getBoundingClientRect();
            const after=!tail&&(item===undefined?ev.clientY>r.y+r.height/2:ev.clientX>r.x+r.width/2);
            return {after,where:item===undefined?{row:row+Number(after)}:{row,item:item+Number(after)}};
        }
        el.ondragover=ev=>{
            const d=destination(ev);if(!d)return;
            ev.preventDefault();ev.stopPropagation();clear();
            el.dataset.insert=item===undefined?(d.after?'bottom':'top'):(d.after?'right':'left');
        };
        el.ondrop=ev=>{
            const d=destination(ev);if(!d)return;
            ev.preventDefault();ev.stopPropagation();clear();
            commit(movePriority(groups,origin,d.where));origin=null;
        };
    }
    const taken=new Set(groups.flatMap(g=>g.factors));
    groups.forEach(({type,factors},row)=>{
        const choices=refs[type]??refs[type==='states'?'playerStates':'']??[];
        const name=id=>factorNames[id]??choices.find(c=>c.key===id)?.label??id;
        const def=Object.values(model.schemas).find(s=>s.name===schemaNames[type]);
        const options=(def?.values??(type==='interactions'?['hover']:choices.map(c=>c.key))).filter(id=>!taken.has(id));
        const line=el('div',null,'priority-row');
        const grip=el('strong','⠿ '+(row+1)+'  '+(groupNames[type]??type));drag(grip,{row});zone(line,row);
        const tags=el('div',null,'cv-line');
        const setFactors=next=>commit(groups.map((g,i)=>i===row?{...g,factors:next}:g));
        factors.forEach((id,item)=>{
            const tag=el('span',name(id),'priority-tag');tag.title=id;
            const remove=button('×',()=>setFactors(factors.filter((_,i)=>i!==item)));
            remove.title=name(id)+'を優先順から外す';tag.append(remove);tags.append(tag);
            drag(tag,{row,item});zone(tag,row,item);
        });
        const end=el('span',factors.length?'›':'ここへ移動','priority-end');zone(end,row,factors.length,true);tags.append(end);
        const menu=select('要因の追加',[['','＋ 要因を追加'],...options.map(id=>[id,name(id)===id?id:name(id)+' · '+id])]);
        menu.disabled=!options.length;menu.onchange=()=>{if(menu.value)setFactors([...factors,menu.value]);};
        const remove=button('×',()=>{if(!factors.length||confirm('この段と含まれる要因を優先順から外しますか？'))commit(groups.filter((_,i)=>i!==row));});
        remove.title='この段を削除';
        line.append(grip,tags,menu,remove);panel.append(line);
    });
}
