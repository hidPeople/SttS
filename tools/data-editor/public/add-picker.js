import { paletteValue } from './field-policy.js';
import {label,ruleSeed,damagePositions} from './rule-editor.js';
import {sourceLiteral,propertyKey,arraySource,objectSource} from './source-format.js';
import {explain} from './help.js';

const el=(tag,text,cls)=>{const n=document.createElement(tag);if(cls)n.className=cls;n.textContent=text??'';return n;};
const names={kind:'種類',target:'対象',amount:'数値',options:'追加設定',chance:'確率（0～1）',attackAttribute:'攻撃演出',
    damageEffectPart:'ダメージ演出の位置',epDamageParts:'刺激部位（快感値）',status:'状態異常',stacks:'個数',times:'回数',
    label:'行動名',effects:'効果',conditions:'条件',timing:'発動時点',ja:'日本語',en:'英語',cardId:'カード',value:'値',operator:'比較方法'};
const caption=k=>names[k]?names[k]+' · '+k:k;
export function propertyChoices(shape,node,{model,defaultSource,declaration}){
    const unused=(shape.properties??[]).filter(p=>!node.entries.some(e=>e.key===p.name));
    const choices=unused.map(p=>({property:true,key:p.name,id:p.name,title:caption(p.name)+(p.optional?'':'（必須）'),
        schema:p.schema,get source(){return defaultSource(p.schema);},description:explain(p.name,model.schemas[p.schema],p,declaration)}));
    if(shape.index)choices.push({custom:true,title:'自由な登録キー',schema:shape.index,get source(){return defaultSource(shape.index);},
        description:'重複しないキーと、登録する内容を入力してください。',taken:node.entries.map(e=>e.key)});
    return choices;
}

// Edits are relative to the parsed candidate, never to the open file.
export function editedSource(source,updates,range){
    const start=range?.start??0,end=range?.end??source.length;
    let text=source.slice(start,end);
    for(const [n,value] of [...updates].sort(([a],[b])=>b.start-a.start)){
        if(n.start>=start&&n.end<=end)text=text.slice(0,n.start-start)+value+text.slice(n.end-start);
    }
    return text;
}

export function chooseAddition(title,choices,commit,env,local=false){
    const {api,model,resolveSchema,defaultSource,optionLabel,refs,declaration}=env;
    const d=el('dialog',null,'add-picker'),top=el('div',null,'cv-line'),search=el('input'),list=el('div'),info=el('div'),grid=el('div',null,'add-grid');
    const cancel=el('button','キャンセル'),ok=el('button',local?'設定に追加':'下書きに追加','primary'),actions=el('div',null,'cv-line');
    search.placeholder='候補名・IDで検索';search.type='search';
    top.append(el('h2',title),search);grid.append(list,info);actions.append(el('small',local?'親画面で確定するまで下書きには保存されません。':'確定するまで下書きは変わりません。'),cancel,ok);
    d.append(top,grid,actions);document.body.append(d);
    let selected,revision=0;
    const states=new Map();
    async function select(c,b,scroll=0){
        const version=++revision;
        list.querySelector('.primary')?.classList.remove('primary');b.classList.add('primary');
        selected=c;ok.disabled=true;
        if(!states.has(c))states.set(c,{key:c.key,source:c.source});
        const state=states.get(c);
        info.replaceChildren(el('strong',c.title),el('p',c.description));
        const form=el('div',null,'addition-fields'),preview=el('pre'),updates=new Map();
        const valid=()=>!form.querySelector(':invalid');
        function refresh(){
            const text=editedSource(state.original,updates);
            if(!form.querySelector('input[type=number]:invalid'))state.source=text;
            preview.textContent=(c.custom||c.property?propertyKey(state.key??'')+': ':'')+text;
            ok.disabled=!valid();
        }
        function rebuild(node,replacement){
            if(!valid()){form.querySelector(':invalid')?.reportValidity();return;}
            for(const n of updates.keys())if(n.start>=node.start&&n.end<=node.end)updates.delete(n);
            updates.set(node,replacement);
            state.original=state.source=editedSource(state.original,updates);
            select(c,b,info.scrollTop);
        }
        const action=(name,fn)=>{const button=el('button',name,'small');button.onclick=fn;return button;};
        const current=n=>editedSource(state.original,updates,n);
        function render(host,n,id,key){
            const schema=resolveSchema(id,n),line=el('div',null,'addition-field');
            const labelBox=el('span',caption(key));
            labelBox.title=explain(key,schema,undefined,declaration);
            line.append(labelBox);host.append(line);
            const update=v=>{updates.set(n,v);refresh();};
            const variants=model.schemas[id]?.variants;
            if(variants?.length>1){
                const switcher=el('select');
                switcher.setAttribute('aria-label',caption(key)+' の形式');
                for(const variant of variants){
                    const shape=model.schemas[variant];
                    switcher.append(new Option(({number:'数値',string:'文字列',array:'リスト',boolean:'真偽値'})[shape.kind]??shape.name,variant));
                }
                switcher.value=schema.id;
                switcher.onchange=()=>rebuild(n,defaultSource(switcher.value));
                line.append(switcher);
            }
            if(n.kind==='call'){
                const fn=model.constructors.find(f=>f.name===n.callee);
                labelBox.textContent=n.callee;
                const params=fn?.parameters??[];
                n.args.forEach((a,i)=>render(line,a,params[i]?.schema,params[i]?.name??'引数 '+(i+1)));
                const opt=n.args[3];
                if(n.callee==='effect'&&n.args[0]?.value==='hpDamage'&&n.args[1]?.value==='player'&&
                    (!opt||opt.kind==='object'&&!opt.entries.some(e=>e.key==='damageEffectPart'))){
                    const field=el('label','ダメージ演出の位置 ','addition-field'),position=el('select');
                    for(const [id,title] of damagePositions)position.append(new Option(title,id));
                    position.onchange=()=>{
                        if(!position.value)return;
                        const value=sourceLiteral(position.value);
                        if(opt){
                            const entries=opt.entries.map(e=>({...e,raw:current(e)}));
                            entries.push({key:'damageEffectPart',keySource:'damageEffectPart',node:{source:value}});
                            rebuild(opt,objectSource(opt,entries));
                        }else rebuild(n,current(n).slice(0,-1).trimEnd().replace(/,$/,'')+', { damageEffectPart: '+value+' })');
                    };
                    field.append(position);line.append(field);
                }
                const next=params[n.args.length];
                if(next)line.append(action('＋ '+caption(next.name),()=>rebuild(n,current(n).slice(0,-1).trimEnd().replace(/,$/,'')+(n.args.length?', ':'')+defaultSource(next.schema)+')')));
            }else if(n.kind==='object'){
                const entries=()=>n.entries.map(e=>({...e,raw:current(e)}));
                n.entries.forEach((e,i)=>{
                    const p=schema.properties?.find(p=>p.name===e.key);
                    render(line,e.node,p?.schema??schema.index,e.key??e.keySource??'参照');
                    if(p?.optional||schema.index)line.lastChild.append(action('外す',()=>rebuild(n,objectSource(n,entries().filter((_,j)=>i!==j)))));
                });
                const options=propertyChoices(schema,n,env);
                if(options.length)line.append(action('＋ 項目を追加…',()=>chooseAddition('項目を追加',options,choice=>{
                    rebuild(n,objectSource(n,[...entries(),{key:choice.key,keySource:propertyKey(choice.key),node:choice}]));
                },env,true)));
            }else if(n.kind==='array'){
                const array=items=>rebuild(n,arraySource(items,n,state.original));
                const items=()=>n.items.map(item=>({...item,source:current(item)}));
                n.items.forEach((item,i)=>{
                    render(line,item,schema.items?.[i]??schema.element,key);
                    if(n.items.length>(schema.minLength??0))line.lastChild.append(action('外す',()=>array(items().filter((_,j)=>j!==i))));
                });
                const itemSchema=schema.items?.[n.items.length]??schema.element;
                if(itemSchema&&(!schema.items||schema.rest||n.items.length<schema.items.length))line.append(action('＋ 要素を追加…',()=>
                    chooseAddition(caption(key)+' に追加',arrayChoices({...env,key,itemSchema}),choice=>array([...items(),choice]),env,true)));
            }else if(n.kind==='expression'){
                line.append(el('code',n.source));
            }else{
                const palette=paletteValue(n,key,declaration);
                const options=palette?[]:schema.values??(n.kind==='boolean'?[true,false]:n.kind==='string'?refs(key):[]);
                let input;
                if(options.length===1 && options[0]===n.value){
                    input=el('span',optionLabel(n.value,key)+(schema.kind==='enum'?'（固定）':'（登録候補は1件）'));
                }else if(options.length){
                    input=el('select');
                    const index=options.indexOf(n.value);
                    if(index<0)input.append(new Option(n.value||'選択してください',''));
                    options.forEach((v,i)=>{const option=new Option(typeof v==='boolean'?(v?'有効':'無効'):optionLabel(v,key),String(i));option.dataset.key=String(v);input.append(option);});
                    input.value=index<0?'':String(index);input.required=index<0&&!n.value;
                    input.onchange=()=>update(input.value===''?n.source:sourceLiteral(options[Number(input.value)],n.source));
                }else{
                    input=el(n.kind==='string'&&['en','ja','text','description'].includes(key)?'textarea':'input');
                    if(n.kind==='number'){input.type='number';input.step='any';input.required=true;if(key==='chance'){input.min=0;input.max=1;}}
                    input.value=n.value;
                    input.oninput=()=>update(n.kind==='number'?input.value:sourceLiteral(input.value,n.source));
                }
                if(palette){
                    const picker=el('input');
                    picker.type='color';picker.value=palette;
                    picker.setAttribute('aria-label',caption(key)+' の色');
                    const numeric=n.kind==='number';
                    picker.oninput=()=>{
                        input.value=numeric?parseInt(picker.value.slice(1),16):picker.value;
                        update(numeric?'0x'+picker.value.slice(1):sourceLiteral(input.value,n.source));
                    };
                    input.addEventListener('input',()=>{
                        const value=numeric?input.valueAsNumber:input.value;
                        picker.value=paletteValue({...n,value},key,declaration)??picker.value;
                    });
                    line.append(picker);
                }
                input.setAttribute('aria-label',caption(key));line.append(input);
            }
        }
        try{
            const tree=await api('add-preview',{source:state.source});
            if(version!==revision||!d.isConnected)return;
            state.original=state.source;
            if(c.custom){
                const key=el('input');key.placeholder='登録キー';key.required=true;key.value=state.key??'';
                const error=el('small');form.append(el('b','登録キー'),key,error);
                key.oninput=()=>{
                    state.key=key.value.trim();
                    const message=!state.key?'登録キーを入力してください。':c.taken.includes(state.key)?'このキーは登録済みです。':'';
                    key.setCustomValidity(message);error.textContent=message;refresh();
                };
                key.oninput();
            }
            render(form,tree,c.schema,c.key??'値');
            info.append(form);
            if(c.fields?.length){
                const help=el('details');
                help.append(el('summary','設定できる項目と説明'));
                for(const [name,description] of c.fields)help.append(el('b',name),el('small',description));
                info.append(help);
            }
            info.append(el('h4','追加される内容'),preview);
            refresh();info.scrollTop=scroll;
        }catch(e){if(version===revision)info.append(el('p',e.message,'warning'));}
    }
    function filter(){
        revision++;selected=null;ok.disabled=true;list.replaceChildren();info.replaceChildren();
        const query=search.value.toLowerCase().trim();
        for(const c of choices){
            if(![c.title,c.id].join(' ').toLowerCase().includes(query))continue;
            const b=el('button',c.title);b.onclick=()=>select(c,b);list.append(b);
            if(!selected)select(c,b);
        }
        if(!selected)list.append(el('p','該当する候補がありません。'));
    }
    search.oninput=filter;cancel.onclick=()=>d.close();
    ok.onclick=()=>{if(selected&&!ok.disabled){const {source,key}=states.get(selected);d.close();commit({...selected,source,key});}};
    d.onclose=()=>{revision++;d.remove();};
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
    return choices.map(c=>({...c,key,schema:itemSchema}));
}
