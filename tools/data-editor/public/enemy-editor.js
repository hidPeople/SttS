import {draftBadge} from './draft-badge.js';
import {child,lineText,patchFields} from './conversation-fields.js';
import {arraySource} from './source-format.js';
import {ruleControls,label,addRuleList} from './rule-editor.js';
import {enemyTables,intentLabel,conditionSource} from './enemy-tables.js';
import {enemyStage} from './enemy-stage.js';

const memory=new Map();
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;};
const row=()=>el('div',null,'cv-line');
const btn=(text,action,cls)=>{const e=el('button',text,cls);e.onclick=action;return e;};
function dropdown(name,items,id,change){
    const e=el('select');e.setAttribute('aria-label',name);
    for(const [v,t] of items)e.append(new Option(t,v));
    e.value=id;e.onchange=()=>change(e.value);return e;
}
const pct=n=>Number((100*n).toFixed(2))+'%';
const emptyScenario=()=>({enemy:{},player:{},relic:{},usage:{},cursor:0});
const rowId=(p,i)=>p.key==='forced'?'forced:orgasmAftershocks':p.key+':'+i;

export function enemyPosition(id){
    const s=memory.get(id);
    return s&&{pool:s.pool,i:s.i};
}
export function enemyEditor(host,o){
    const {entry,model,catalog,write,api,readModel,chooseAddition}=o;
    let data;
    try{data=enemyTables(model,entry);}catch(e){host.append(el('p',e.message));return {dispose(){},update(){}};}
    const state=memory.get(entry)??{scenario:emptyScenario(),pool:'normal',i:0,lang:'ja'};
    if(o.position)Object.assign(state,o.position);
    memory.set(entry,state);
    const {pools}=data,pending=new Map();
    const poolName=k=>({normal:'通常',forced:'絶頂余韻'})[k]??catalog.refs.intentPools.find(r=>r.key===k)?.label??k;
    let active=pools.find(p=>p.key===state.pool)??pools[0],answer,dead=false,timer,rev=0,initial=true,follow=false;
    const panel=el('div',null,'rule-panel enemy-panel'),left=el('div',null,'rule-inputs'),right=el('div',null,'rule-output');
    const tabs=el('div',null,'enemy-tabs'),list=el('div',null,'enemy-list'),edit=el('div'),meta=row(),blurb=el('small');
    const sim=el('section'),factors=row(),extra=el('details'),status=el('output'),summary=row(),preview=el('div',null,'intent-preview'),notice=el('small'),stage=el('div',null,'enemy-stage');
    const forecast=el('button',null,'enemy-forecast'),tips=el('div',null,'rule-paper enemy-tips'),hint=el('div',null,'enemy-detail');
    const stageController=enemyStage(stage,readModel,api);
    tabs.dataset.wheelStrip='';
    left.append(meta,tabs,blurb,list,edit);right.append(sim,summary,notice,preview,stage,el('small','演出は登録素材の試写です。戦闘の進行、状態の付与演出、台詞やボイスは含みません。'));
    sim.append(el('strong','試す状態'),factors,extra,status);
    panel.append(left,right);host.append(panel);
    preview.append(forecast,tips,hint);forecast.title='クリックで詳細を開閉';
    forecast.onclick=()=>{tips.hidden=!tips.hidden;hint.textContent='';};
    summary.append(el('strong','行動予告とTips'),dropdown('表示言語',[['ja','日本語'],['en','English']],state.lang,v=>{state.lang=v;schedule();}));
    const def=data.root;
    const rc=ruleControls({...o,def,pending,schedule,enemy:true});
    const patch=(node,key,v)=>write(node,()=>patchFields(node,{[key]:v}));
    for(const [k,t] of [['maxHp','最大HP'],['maxEp','最大EP'],['threat','危険度']]){
        const n=child(def,k);
        if(n?.kind==='number')meta.append(rc.control(n,t));
    }
    const info=el('details');info.append(el('summary','敵の基本設定・反応・台詞'));
    info.ontoggle=()=>{if(info.open&&info.childElementCount===1)for(const e of def.entries)if(e.key&&!['intents','intents_E','intents_B','additionalIntentPools','maxHp','maxEp','threat'].includes(e.key))info.append(o.detail(e.node,e.key));};
    meta.append(info);
    function simulation(){
        const s=state.scenario,all=answer.available;
        const name=f=>({player:'自分',enemy:'敵',relic:'レリック'})[f.owner]+' · '+f.label;
        function toggle(f){
            const target=s[f.owner];
            if(target[f.id])delete target[f.id];
            else {
                if(f.group)for(const j of all)if(j.owner===f.owner&&j.group===f.group)delete target[j.id];
                target[f.id]=1;
            }
            follow=true;simulation();schedule();
        }
        factors.replaceChildren();
        for(const f of all.filter(x=>x.rule||s[x.owner][x.id])){
            const on=s[f.owner][f.id];
            const b=btn(name(f)+(on?' ×'+on:''),()=>toggle(f),on?'primary':'');
            if(f.rule)b.title=poolName(f.rule.pool)+' / 優先度 '+f.rule.priority;
            factors.append(b);
        }
        factors.append(btn('敵 · 絶頂余韻',()=>{s.forced=!s.forced;follow=true;simulation();schedule();},s.forced?'primary':''),
            btn('リセット',()=>{state.scenario=emptyScenario();follow=true;simulation();schedule();}));
        extra.replaceChildren(el('summary','状態の追加・スタック数・通常行動の開始位置'));
        const line=row();
        line.append(dropdown('状態を追加',[['','＋ 試す状態を追加'],...all.map((f,i)=>[String(i),name(f)]).filter(([i])=>!s[all[i].owner][all[i].id])],'',v=>{if(v!=='')toggle(all[v]);}));
        function count(title,obj,key,val,min=0){
            const l=el('label',title,'cv-field'),n=el('input');n.type='number';n.min=min;n.value=val;
            n.onchange=()=>{n.value=obj[key]=Math.max(min,Math.floor(+n.value));follow=true;schedule();};l.append(n);line.append(l);
        }
        for(const f of all)if(s[f.owner][f.id]&&f.owner!=='relic')count(name(f),s[f.owner],f.id,s[f.owner][f.id],1);
        line.append(dropdown('通常行動の起点',pools[0].items.map((a,i)=>[String(i),'開始 '+(i+1)+' · '+intentLabel(a.node)]),s.cursor,v=>{s.cursor=+v;follow=true;schedule();}));
        for(const [id,title] of [['enemy','敵'],['player','プレイヤー']]){
            const obj=s[id+'Stats']??={};const [max]=answer.stats[id];
            count(title+' HP',obj,'hp',obj.hp??max,1);count(title+' EP',obj,'ep',obj.ep??0);count(title+' ブロック',obj,'block',obj.block??0);
        }
        for(const r of answer.rows.filter(x=>x.conditions.some(c=>c.kind==='intentUsageCount'))){
            const table=pools.find(p=>p.key===r.pool);
            count(poolName(r.pool)+' · '+intentLabel(table.items[r.i].node)+' 使用済み',s.usage,r.id,s.usage[r.id]??0);
        }
        extra.append(line,el('small','試算は敵1体で、部位感度・戦闘中の成長補正は初期倍率です。試す状態は保存されません。'));
    }
    function select(p,i){
        active=p;state.pool=p.key;state.i=Math.min(Math.max(i,0),Math.max(0,p.items.length-1));
        if(active.key==='forced')state.i=0;
        showList();showEditor();schedule();
    }
    function showList(){
        tabs.replaceChildren();list.replaceChildren();
        for(const p of pools){
            const b=btn(poolName(p.key)+' '+p.items.length,()=>{select(p,0);o.changed?.();},active===p?'primary':'');
            if(answer?.active===p.key){
                b.append(' 〈適用中〉');
                b.title='試算中の条件で敵が使うテーブルです。下書きの変更を示す印ではありません。';
            }
            tabs.append(draftBadge(b,p.array,...p.items.map(a=>a.node)));
        }
        blurb.textContent=active.key==='normal'?'上から順に条件を判定。使用できる行動へ進み、末尾で先頭に戻ります。':
            active.key==='forced'?'全敵共通の休み行動です。':'条件を満たす候補から等確率で抽選します。選択済みの行動は条件が有効な間維持されます。';
        for(const [i,a] of active.items.entries()){
            const id=rowId(active,i),r=answer?.rows.find(x=>x.id===id);
            const b=btn('',()=>{select(active,i);o.changed?.();},i===state.i?'current':'');
            const caption=r?(r.rate?'選択 '+pct(r.rate):!r.eligible?'条件外':answer.active===active.key?'順番待ち':'別テーブル'):'判定中';
            b.append(el('strong',(i+1)+'　'+intentLabel(a.node)),el('small',caption));
            if(r?.rate)b.classList.add('eligible');list.append(draftBadge(b,a.node));
        }
        if(active.key==='forced'||active.array&&!active.array.items)return;
        const add=btn('＋ 行動を追加…',()=>{
            const table=active;
            const options=[{title:'新しい行動',source:"defineEnemyIntent({ label: l('New action', '新しい行動'), effects: [] })",description:'名前と効果を編集できる空の行動を末尾に作ります。'}];
            for(const p of pools.filter(p=>p.key!=='forced'))for(const a of p.items)options.push({title:poolName(p.key)+' · '+intentLabel(a.node),source:a.node.source,description:'効果・条件・台詞をコピーします。必要に応じて行動IDを変更してください。'});
            chooseAddition(poolName(table.key)+'に追加',options,choice=>{
                state.i=table.items.length;
                if(!table.array)write(def,()=>addRuleList(def,table.prop,choice.source));
                else write(table.array,()=>arraySource([...table.array.items,{source:choice.source}],table.array,model.source));
            });
        });
        list.append(add);
    }
    function showEditor(){
        edit.replaceChildren();
        const a=active.items[state.i];if(!a){edit.append(el('p','このテーブルには行動がありません。'));return;}
        const node=a.node.args[0],head=row(),fields=row(),name=lineText(child(node,'label'));
        edit.append(head);
        head.append(el('strong',intentLabel(a.node)));
        if(a.shared)edit.append(el('p',active.key==='forced'?'全敵共通の定義です。':'共有行動です。ここでの変更は下級兵・当直の参照元にも反映されます。','enemy-warning'));
        if(a.array===active.array&&a.array?.items.every(x=>x.kind==='call')){
            const reorder=d=>{
                const items=[...a.array.items];items.splice(a.i,1);items.splice(a.i+d,0,a.node);
                state.i+=d;write(a.array,()=>arraySource(items,a.array,model.source));
            };
            if(a.i>0)head.append(btn('↑',()=>reorder(-1)));
            if(a.i+1<a.array.items.length)head.append(btn('↓',()=>reorder(1)));
            if(!a.shared&&!(active.key==='normal'&&active.items.length===1))head.append(btn('削除',()=>{
                if(confirm(intentLabel(a.node)+' をこのテーブルから削除しますか？'))write(a.array,()=>arraySource(a.array.items.filter(i=>i!==a.node),a.array,model.source));
            }));
        }
        const titles=row();
        for(const [k,t] of [['ja','行動名'],['en','English']])if(name[k]?.kind==='string')titles.append(rc.control(name[k],t));
        edit.append(titles,fields);
        const chance=child(node,'chance'),bonus=child(node,'chanceBonusPerStack'),boost=child(node,'chanceBonusStatus');
        if(chance){
            fields.append(rc.control(chance,'行動成功率（%）',100));
            if(bonus){
                fields.append(dropdown('確率の補正元',[['player','自分'],['self','敵自身'],['actor','行動者'],['selectedEnemy','対象の敵']],child(node,'chanceBonusTarget')?.value??'player',v=>patch(node,'chanceBonusTarget',v)),
                    dropdown('確率を上げる状態',catalog.refs.statuses.map(r=>[r.key,r.label]),boost?.value,v=>patch(node,'chanceBonusStatus',v)),rc.control(bonus,'1スタックあたり（%）',100),
                    btn('補正を外す',()=>write(node,()=>patchFields(node,{chanceBonusStatus:undefined,chanceBonusTarget:undefined,chanceBonusPerStack:undefined}))));
            }else fields.append(btn('＋ 状態で補正',()=>write(node,()=>patchFields(node,{chanceBonusStatus:'Aftershocks',chanceBonusTarget:'player',chanceBonusPerStack:.1}))),
                btn('必ず成功',()=>patch(node,'chance',undefined)));
        }else fields.append(btn('成功率を設定（100%）',()=>patch(node,'chance',1)));
        const limit=child(node,'timesLimit');
        if(limit?.kind==='number')fields.append(rc.control(limit,'使用回数の上限（0で無制限）'));
        else if(active.key!=='forced')fields.append(btn('使用回数を制限（1回）',()=>patch(node,'timesLimit',1)));
        const conditions=child(node,'conditions');
        const shared=conditions&&(!conditions.items||conditions.items.some(x=>x.kind==='wrap'));
        const box=el('section');edit.append(box);
        if(shared){
            box.append(el('strong','選択条件 · 共通設定を参照'),el('small',conditions.source));
            const expanded=data.expand(conditions);
            box.append(btn('この行動専用に展開して編集',()=>write(conditions,()=>conditionSource(expanded))));
        }else rc.sequence(box,node,'conditions','選択条件（すべて）','condition');
        box.append(el('div',null,'enemy-checks'));
        rc.sequence(edit,node,'effects','行動の効果','effect');
        rc.advanced(edit,a.node,'行動の詳細');
    }
    function paint(){
        showList();
        const s=state.scenario;
        for(const [b,f] of [...factors.children].map((b,i)=>[b,answer.available.filter(x=>x.rule||s[x.owner][x.id])[i]])){
            if(f&&s[f.owner][f.id])b.textContent=b.textContent.split(' ×')[0]+' ×'+s[f.owner][f.id];
        }
        const rules=answer.available.filter(f=>f.rule&&s[f.owner][f.id]).sort((a,b)=>b.rule.priority-a.rule.priority);
        status.textContent=(rules.map(f=>f.label+'（優先度 '+f.rule.priority+'）').join('・')||'通常')+' → '+(answer.active?poolName(answer.active):'該当なし');
        const row=answer.rows.find(r=>r.id===answer.selected);
        const a=active.items[state.i];
        preview.hidden=stage.hidden=!a;
        if(!a||!row){notice.textContent='';return;}
        const checks=edit.querySelector('.enemy-checks');
        if(checks){
            checks.replaceChildren();
            const named=(id,group)=>catalog.refs[group]?.find(r=>r.key===id)?.label??id;
            for(const [i,c] of row.conditions.entries()){
                const words=[label(c.target??''),label(c.kind),...(c.statuses??[]).map(id=>named(id,'statuses')),named(c.status,'statuses'),
                    ...(c.parts??[]),...(c.bodyPartStatusKinds??[]).map(x=>x==='insert'?'挿入':'侵入'),c.playerState,c.enemyTrait,named(c.relicId,'relics'),label(c.operator),c.value].filter(x=>x!=null&&x!=='');
                checks.append(el('div',(row.checks[i]?'✓ ':'× ')+words.join(' '),row.checks[i]?'pass':'fail'));
            }
        }
        notice.textContent=(row.rate?'選択 '+pct(row.rate):'現在の候補外 · 単独試写')+'　行動成功 '+pct(answer.success??1);
        forecast.replaceChildren();
        for(const seg of answer.forecast){
            const t=el(seg.bold?'b':'span',seg.text);
            t.style.fontSize=seg.fontSize+'px';t.style.fontWeight=seg.bold?'bold':'normal';
            if(seg.color)t.style.color=seg.color;forecast.append(t);
        }
        tips.replaceChildren();hint.textContent='';
        const {text,links}=answer.tips;
        const base=text.indexOf('\n')+1;
        let cursor=0;
        for(const link of links){
            const start=base+link.start,end=base+link.end;
            tips.append(text.slice(cursor,start));
            const part=btn(text.slice(start,end),()=>hint.textContent=link.description,link.kind);
            part.onmouseenter=part.onfocus=part.onclick;
            tips.append(part);cursor=end;
        }
        tips.append(text.slice(cursor));
        stageController.update(answer);
    }
    function schedule(){
        const id=++rev;clearTimeout(timer);
        timer=setTimeout(async()=>{
            try{
                const current=active.items[state.i];
                const payload={data:data.snapshot(pending),scenario:state.scenario,lang:state.lang,initial,focus:follow||!current?undefined:rowId(active,state.i)};
                const r=await api('enemy-preview',payload);
                if(dead||id!==rev)return;
                answer=r;
                if(initial)simulation();
                initial=false;
                if(follow){
                    follow=false;
                    const selected=r.rows.find(x=>x.id===r.selected);
                    if(selected){
                        active=pools.find(p=>p.key===selected.pool);
                        state.pool=active.key;state.i=selected.i;showEditor();
                    }
                }
                paint();
            }catch(e){if(!dead&&id===rev){notice.textContent=e.message;preview.hidden=stage.hidden=true;}}
        },100);
    }
    select(active,state.i);
    left.scrollTop=state.scroll??0;
    return {update(n){if(n&&pending.get(n)===n.value)pending.delete(n);schedule();},
        dispose(){state.scroll=left.scrollTop;dead=true;clearTimeout(timer);stageController.dispose();}};
}
