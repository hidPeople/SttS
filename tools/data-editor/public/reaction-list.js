import {child,lineText,patchFields} from './conversation-fields.js';
import {literal} from './sprite-values.js';
import {arraySource,sourceValue} from './source-format.js';
import {touchEvents,flags,reactionGroups,reactionTables,reactionWhen,reactionStyles,cryNames,idleHelp} from './reaction-labels.js';
import {previewDraft} from './editor-session.js';

const unwrap=n=>n?.kind==='wrap'?unwrap(n.inner):n;
const root=(model,name)=>unwrap(model.declarations.find(d=>d.name===name)?.node);
const read=(n,k)=>literal(unwrap(child(n,k)));
const localized=n=>({ja:lineText(n).ja?.value??n.value,en:lineText(n).en?.value??n.value});
const keys={prologueTouch:'プロローグ',prologueBeforeTurn3:'プロローグ2ターン目まで',prologueTouchDebilitated:'プロローグ衰弱時',
    sigilAroused:'淫紋覚醒',touchPartIsM:'M部位',touchHeld:'我慢値あり',touchHeldOrBreathless:'（我慢値あり または 息も絶え絶え）'};
function describe(n){
    const [kind,op,args]=n.args??[];
    const c=args?{kind:kind.value,operator:op.value,...literal(args)}:literal(n);
    if(!c)return n.source;
    const suffix=c.operator==='notHas'?' 以外':'';
    if(c.kind==='flavorValue'){
        if(c.valueKey==='touchCount')return c.value+'回目'+({gte:'以降',lte:'まで',eq:''}[c.operator]??c.operator);
        if(keys[c.valueKey])return keys[c.valueKey]+(c.value?'':' 以外');
    }
    if(c.kind==='status'||c.kind==='playerState')return (flags[c.status??c.playerState]??c.status??c.playerState)+suffix;
    if(c.kind==='bodyPartStatus')return c.parts.join('・')+' '+c.bodyPartStatusKinds.map(k=>({insert:'挿入中',intruded:'侵入中'}[k]??k)).join(' または ')+suffix;
    if(c.kind==='relic')return (c.relicId==='livingClothes'?'生きた衣服':c.relicId)+suffix;
    if(c.kind==='block'&&c.operator==='gt')return 'ブロック > '+c.value;
    return n.source;
}
const conditions=n=>(child(n,'conditions')?.items??[]).map(describe).join(' ＋ ');

// Keep source locations per occurrence. Identical lines may have different conditions and artwork.
export function reactionSections(model,flavors,cards){
    const list=[],ui=root(model,'REACTION_UI');
    function add(target,key,title,array,kind='table',entry=key){
        const fixed=kind==='fixed',flavor=kind==='touch'||kind==='card';
        const section={target,key,title,array,kind,entry,rows:[]};
        for(const [index,node] of (fixed?[array]:array.items).entries()){
            const when=key==='idle'?reactionWhen(node,true):child(node,'when')?reactionWhen(node):'';
            const label=[when,conditions(node)].filter(Boolean).join(' ＋ ')||'指定なし';
            const row={index,node,label,pool:read(node,'pool'),lines:[]};
            function line(origin,slot,gagged=false){
                if(flavor&&read(origin,'kind')!=='quote')return;
                const quote=localized(flavor?child(origin,'text'):origin);
                const edit=fixed?node:origin;
                const extra=[gagged?'Gagged':null,flavor&&node!==origin?conditions(origin):null].filter(Boolean).join(' ＋ ');
                const tests=(child(node,'conditions')?.items??[]).map(test=>literal(test.args?.[2])??literal(test));
                const headHot=tests.some(c=>['Aroused','Breathless'].includes(c?.playerState));
                const repeated=tests.some(c=>c?.valueKey==='touchCount'&&c.value>=read(ui,'touchHeartFrom'));
                const defaultKey=key==='head'?(headHot?'headExcited':'head'):(repeated?'repeated':'body');
                const fallback=kind==='touch'?read(ui,defaultKey):kind==='card'?'cloud':read(node,'bubble');
                const link=child(node,'link');
                const initial={bubble:read(edit,'bubble'),cry:read(edit,'cry')};
                row.lines.push({id:key+'-'+index+'-'+slot,quote,extra,edit,slot,initial,values:{...initial},fallback,
                    inherited:!fixed&&!flavor?read(node,'cry'):undefined,linkQuote:link?localized(link):undefined});
            }
            if(flavor)(child(node,'lines')?.items??[node]).forEach((n,i)=>line(n,i));
            else for(const key of ['quotes','gagged'])for(const n of child(node,key)?.items??[])line(n,row.lines.length,key==='gagged');
            section.rows.push(row);
        }
        if(section.rows.some(r=>r.lines.length))list.push(section);
    }
    for(const key of ['SILENT_REACTION','NO_SPEECH'])add(model,key,reactionGroups[key],root(model,key),'fixed');
    const tables=root(model,'REACTION_TABLES');
    for(const key of ['idle','portrait'])add(model,key,reactionTables[key],child(tables,key));
    for(const [key,{entry,label}] of Object.entries(touchEvents))add(flavors,key,label,child(root(flavors,'GLOBAL_FLAVORS'),entry),'touch',entry);
    for(const {key,node} of (root(cards,'CARD_DEFINITIONS').args?.[0]??root(cards,'CARD_DEFINITIONS')).entries){
        const card=unwrap(node.args?.[0]??node),array=child(child(card,'flavors'),'card.hover');
        if(array)add(cards,'card-'+key,'カード固有・'+localized(child(card,'name')).ja,array,'card',key);
    }
    for(const {key,node} of tables.entries)if(!['idle','portrait'].includes(key))add(model,key,reactionTables[key]??key,node);
    return list;
}

const changed=l=>l.values.bubble!==l.initial.bubble||l.values.cry!==l.initial.cry;
const moved=s=>s.rows.some((r,i)=>i!==r.index);
function rowSource(row){
    let source=row.node.source;
    for(const line of row.lines.filter(changed).sort((a,b)=>b.edit.start-a.edit.start)){
        const n=line.edit;
        const patch=n.kind==='object'?patchFields(n,line.values):sourceValue({en:line.quote.en,ja:line.quote.ja,...Object.fromEntries(Object.entries(line.values).filter(([,v])=>v))});
        source=source.slice(0,n.start-row.node.start)+patch+source.slice(n.end-row.node.start);
    }
    return {...row.node,source};
}
export function reactionChanges(sections){
    const changes=new Map();
    for(const s of [...sections].sort((a,b)=>b.array.start-a.array.start)){
        if(!moved(s)&&!s.rows.some(r=>r.lines.some(changed)))continue;
        const {target,array}=s,base=changes.get(target)??target.source;
        const rows=s.rows.map(rowSource);
        const value=s.kind==='fixed'?rows[0].source:arraySource(rows,array);
        changes.set(target,base.slice(0,array.start)+value+base.slice(array.end));
    }
    return [...changes].map(([target,source])=>({target,source}));
}

const el=(tag,text='',cls='')=>Object.assign(document.createElement(tag),{textContent:text,className:cls});
const btn=(name,action)=>Object.assign(el('button',name),{type:'button',onclick:action});
function menu(title,items){
    const select=el('select');
    select.setAttribute('aria-label',title);
    for(const [key,text] of Object.entries(items))select.add(new Option(text,key));
    return select;
}
const style=l=>l.values.bubble??l.fallback;
const caption=(s,l)=>(changed(l)?'＊ ':'')+(s.kind==='touch'&&!l.values.bubble?'自動・':'')+reactionStyles[style(l)]+' / '+shapeName(l);
const shape=l=>l.values.cry==='normal'?undefined:l.values.cry??l.inherited;
const shapeName=l=>cryNames[shape(l)]??(l.quote.ja?.startsWith('（')?'思考':'台詞');

export function reactionList(panel,edit,view,o,show){
    let disposed=false;
    panel.classList.add('rx-all');
    const message=el('small','共通フレーバーとカードを読み込み中…');
    edit.append(message);
    const state={allLines:true,query:'',section:'',sort:'',...o.position};
    panel.location=()=>({...state});
    const ready=Promise.all([o.readModel('flavorCatalog'),o.readModel('cards')]);
    ready.then(([flavors,cards])=>{
        if(disposed)return;
        const sections=reactionSections(o.model,flavors,cards);
        const total=sections.flatMap(s=>s.rows).flatMap(r=>r.lines).length;
        const save=btn('下書きに反映'),reset=btn('調整を戻す',()=>{
            for(const s of sections){
                s.rows.sort((a,b)=>a.index-b.index);
                for(const r of s.rows)for(const l of r.lines)l.values={...l.initial};
            }
            draw();
        });
        const saveChanges=async data=>{
            // New row indexes become the navigation addresses after saving reordered groups.
            const old=state.line;
            for(const s of sections)for(const [i,r] of s.rows.entries()){
                const l=r.lines.find(l=>l.id===old);
                if(l)state.line=s.key+'-'+i+'-'+l.slot;
            }
            try{await o.saveList(data);}catch(error){state.line=old;throw error;}
        };
        const pending=()=>sections.reduce((sum,s)=>sum+Number(moved(s))+s.rows.reduce((n,r)=>n+r.lines.filter(changed).length,0),0);
        const sync=o.registerPreview(previewDraft('全特殊吹き出し台詞一覧',pending,()=>({changes:reactionChanges(sections)}),saveChanges),save);
        const filters=el('div','','rx-index-bar'),body=el('div','','rx-index'),count=el('small'),controls=el('div','','rx-detail');
        const section=menu('場面',{'':'全場面',...Object.fromEntries(sections.map(s=>[s.key,s.title]))});
        const query=el('input');query.type='search';query.placeholder='台詞・条件・枠・輪郭を検索';
        const sort=menu('表示順',{'':'判定順','frame':'場面内で枠順','cry':'場面内で輪郭順'});
        section.value=state.section;sort.value=state.sort;query.value=state.query;
        section.onchange=sort.onchange=query.oninput=()=>{
            Object.assign(state,{section:section.value,sort:sort.value,query:query.value});
            body.scrollTop=0;draw();
        };
        const routes=el('details');routes.append(el('summary','カードの判定順'));
        for(const [i,row] of root(o.model,'REACTION_ROUTES').items.entries()){
            routes.append(el('div',(i+1)+'. '+reactionWhen(row)+' → '+read(row,'tables').map(k=>reactionTables[k]??k).join(' → ')));
        }
        routes.append(btn('経路を編集 ↗',()=>o.goGroup('REACTION_ROUTES')));
        filters.append(section,query,sort,count);
        edit.append(filters,routes,body);message.remove();
        const actions=el('div','','cv-line');actions.append(save,reset);
        view.prepend(controls,actions);
        view.append(el('small','枠順・輪郭順は表示専用。判定順で検索を空にすると、同じ場面の条件をドラッグか矢印で移動できます。下書きに反映すると判定順も変わります。'));
        let active;
        function select({s,r,l,b},animate){
            active?.classList.remove('primary');active=b;b.classList.add('primary');state.line=l.id;
            const frame=menu('吹き出し枠',{...s.kind==='fixed'?{}:{'':'既定・'+reactionStyles[l.fallback]},...reactionStyles});
            const cry=menu('輪郭',{'':l.inherited?'既定・'+cryNames[l.inherited]:'通常（台詞・思考）',...l.inherited?{normal:'通常（台詞・思考）'}:{},...cryNames});
            frame.value=l.values.bubble??'';cry.value=l.values.cry??'';
            const jump=btn('台詞・条件を編集 ↗',()=>{
                if(s.kind==='touch')o.goFlavor(s.entry,r.index,l.slot);
                else if(s.kind==='card')o.goCard(s.entry,s.title.replace('カード固有・',''),l.edit.start);
                else o.goGroup(s.kind==='fixed'?s.key:'REACTION_TABLES',s.kind==='fixed'?null:s.key,{row:r.index,slot:l.slot});
            });
            const refresh=animate=>{
                b.firstChild.textContent=caption(s,l);
                show({bubble:style(l),cry:shape(l),quote:l.quote,linkQuote:l.linkQuote,touch:s.kind==='touch'},animate);
                sync();reset.disabled=!pending();o.rememberPreview();
            };
            frame.onchange=cry.onchange=()=>{
                l.values={bubble:frame.value||undefined,cry:cry.value||undefined};refresh(true);
            };
            controls.replaceChildren(el('strong',s.title+' ・ '+r.label),el('span',l.quote.ja),frame,cry,jump);
            if(s.kind==='touch')controls.append(el('small',s.key==='head'?'既定枠は興奮状態・息も絶え絶えで切り替わります。状態別の確認は「条件から抽選」で。':'既定枠はタッチ回数で切り替わります。実際の枠は「条件から抽選」で確認できます。'));
            refresh(animate);
        }
        let dragging;
        function draw(keepInView=false){
            const search=state.query.toLowerCase().trim();
            const fragment=document.createDocumentFragment(),visible=[];
            for(const s of sections){
                if(state.section&&s.key!==state.section)continue;
                const rows=s.rows.map((r,i)=>({r,i,lines:r.lines.filter(l=>
                    [s.title,r.label,l.extra,l.quote.ja,l.quote.en,reactionStyles[style(l)],shapeName(l)].join(' ').toLowerCase().includes(search))})).filter(v=>v.lines.length);
                if(!rows.length)continue;
                const sortKey=state.sort==='frame'?l=>reactionStyles[style(l)]:shapeName;
                if(state.sort)for(const v of rows)v.lines.sort((a,b)=>sortKey(a).localeCompare(sortKey(b),'ja'));
                if(state.sort)rows.sort((a,b)=>sortKey(a.lines[0]).localeCompare(sortKey(b.lines[0]),'ja'));
                fragment.append(el('h4',s.title+'　'+rows.reduce((n,v)=>n+v.lines.length,0)+'件'));
                if(s.kind==='card'&&s.array.items.every(n=>!child(n,'lines')))fragment.append(el('small','条件を満たした全候補から抽選します。'));
                if(s.key==='idle')fragment.append(el('small',idleHelp));
                if(s.key==='portrait')fragment.append(el('small','先頭で一致した条件と同じ条件の行、または同じ抽選グループをまとめて抽選します。'));
                if(s.key==='body')fragment.append(el('small','3回目以降は被快感側に移ります。'));
                for(const {r,i,lines} of rows){
                    const group=el('div','','rx-block'),heading=el('div','','rx-priority');
                    heading.append(el('strong',(i+1)+'. '+r.label+(s.key!=='idle'&&r.pool?' ・ 同時抽選 '+r.pool:'')));
                    if(!search&&!state.sort&&s.rows.length>1){
                        const move=(from,to)=>{
                            if(from===to)return;
                            const [row]=s.rows.splice(from,1);s.rows.splice(to,0,row);
                            state.line=row.lines[0].id;draw(true);
                        };
                        heading.draggable=true;
                        heading.ondragstart=e=>{dragging={s,i};e.dataTransfer.setData('text/plain',s.key);};
                        heading.ondragend=()=>{dragging=null;};
                        group.ondragover=e=>{if(dragging?.s===s){e.preventDefault();group.classList.add('over');}};
                        group.ondragleave=()=>group.classList.remove('over');
                        group.ondrop=e=>{if(dragging?.s===s){e.preventDefault();group.classList.remove('over');move(dragging.i,i);dragging=null;}};
                        for(const d of [-1,1]){
                            const step=btn(d<0?'↑':'↓',()=>move(i,i+d));
                            step.disabled=!s.rows[i+d];step.title='条件を一つ'+(d<0?'上':'下')+'へ';heading.append(step);
                        }
                    }
                    group.append(heading);
                    for(const l of lines){
                        const item={s,r,l},b=item.b=btn('',()=>select(item,true));
                        b.title=l.quote.en??'';b.append(el('small'),el('span',(l.extra?l.extra+'　':'')+l.quote.ja));
                        b.firstChild.textContent=caption(s,l);
                        group.append(b);visible.push(item);
                    }
                    fragment.append(group);
                }
            }
            body.replaceChildren(fragment);count.textContent=visible.length+' / '+total+'件';
            const item=visible.find(v=>v.l.id===state.line)??visible[0];
            if(item){
                select(item,false);
                if(keepInView)body.scrollTop+=item.b.getBoundingClientRect().top-body.getBoundingClientRect().top-body.clientHeight/3;
            }else{
                controls.replaceChildren();show(null);body.append(el('p','該当する台詞はありません。'));
                sync();reset.disabled=!pending();o.rememberPreview();
            }
        }
        draw(!!state.line);
    }).catch(e=>{if(!disposed){message.textContent='一覧を読み込めませんでした。'+e.message;edit.append(message);}});
    return ()=>{disposed=true;};
}
