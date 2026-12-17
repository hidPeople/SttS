import {label,ruleSeed} from './rule-editor.js';
import {sourceLiteral} from './source-format.js';
import {explain} from './help.js';

const el=(tag,text,cls)=>{const n=document.createElement(tag);if(cls)n.className=cls;n.textContent=text??'';return n;};
export function chooseAddition(title,choices,commit){
    const d=el('dialog',null,'add-picker'),top=el('div',null,'cv-line'),search=el('input'),list=el('div'),info=el('div'),grid=el('div',null,'add-grid');
    const cancel=el('button','キャンセル'),ok=el('button','下書きに追加','primary'),actions=el('div',null,'cv-line');
    search.placeholder='候補名・IDで検索';search.type='search';
    top.append(el('h2',title),search);grid.append(list,info);actions.append(el('small','確定するまで下書きは変わりません。'),cancel,ok);
    d.append(top,grid,actions);document.body.append(d);
    let selected;
    function select(c,b){
        list.querySelector('.primary')?.classList.remove('primary');b.classList.add('primary');
        selected=c;info.replaceChildren(el('strong',c.title),el('p',c.description));
        if(c.fields?.length){
            for(const [name,description] of c.fields){
                const field=el('div');field.append(el('b',name),el('small',description));info.append(field);
            }
        }
        info.append(el('h4','追加される内容'),el('pre',c.source));info.scrollTop=0;ok.disabled=false;
    }
    function filter(){
        selected=null;ok.disabled=true;list.replaceChildren();info.replaceChildren();
        const query=search.value.toLowerCase().trim();
        for(const c of choices){
            if(![c.title,c.id].join(' ').toLowerCase().includes(query))continue;
            const b=el('button',c.title);b.onclick=()=>select(c,b);list.append(b);
            if(!selected)select(c,b);
        }
        if(!selected)list.append(el('p','該当する候補がありません。'));
    }
    search.oninput=filter;cancel.onclick=()=>d.close();
    ok.onclick=()=>{if(selected){d.close();commit(selected);}};
    d.onclose=()=>d.remove();
    d.onclick=e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}};
    d.oncontextmenu=e=>{e.preventDefault();d.close();};
    filter();d.showModal();search.focus();
}

export function arrayChoices({model,key,declaration,itemSchema,refs,defaultSource,optionLabel,catalog}){
    const schema=id=>model.schemas[id]??{};
    const choices=[];
    function add(id){
        const s=schema(id);
        if(s.kind==='union'){s.variants.forEach(add);return;}
        const fn=model.constructors.find(c=>['effect','condition','defineEnemyIntent','defineStatus','defineRelic','defineCard'].includes(c.name)&&schema(c.result).name===s.name);
        const description=explain(key,s,undefined,declaration);
        if(fn&&['effect','condition'].includes(fn.name)){
            for(const kind of schema(fn.parameters[0].schema).values??[]){
                const names=catalog.refs;
                const source=ruleSeed(fn.name,kind,names.statuses[0]?.key,(kind==='relic'?names.relics:names.cards)[0]?.key,'choice',declaration==='ENEMY_DEFINITIONS');
                choices.push({id:kind,title:label(kind)+' · '+kind,source,description,fields:fn.parameters.map(p=>[p.name,explain(p.name,schema(p.schema),p,declaration)])});
            }
            return;
        }
        const values=s.kind==='enum'?s.values:s.kind==='string'?refs(key):s.kind==='boolean'?[true,false]:[];
        if(values?.length){
            for(const value of values)choices.push({id:value,title:typeof value==='boolean'?(value?'有効':'無効'):optionLabel(value,key),source:sourceLiteral(value),description});
            return;
        }
        const shape=fn?schema(fn.parameters[0].schema):s;
        const properties=shape.properties??[];
        const discriminator=properties.find(p=>['type','kind','timing'].includes(p.name)&&schema(p.schema).values?.length===1);
        const name=discriminator?optionLabel(schema(discriminator.schema).values[0],discriminator.name):s.name;
        const title=({string:'文字列',number:'数値',array:'リスト'})[s.kind]??name??key;
        choices.push({id,title,description,source:defaultSource(id),fields:properties.map(p=>[(p.optional?'任意　':'必須　')+p.name,explain(p.name,schema(p.schema),p,declaration)])});
    }
    add(itemSchema);
    return choices;
}
