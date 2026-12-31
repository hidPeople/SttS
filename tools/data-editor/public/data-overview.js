import {enemyTables} from './enemy-tables.js';
import { child, lineText, transitions } from './conversation-fields.js';
import { literal } from './sprite-values.js';

const groups={
    CONVERSATIONS:['会話を編集','ページ','演出指定','冒頭の文章'],
    CONVERSATION_EVENTS:['イベント情報','分類','Extra掲載','表紙'],
    ENEMY_DEFINITIONS:['敵の能力と行動','HP / EP','危険度','通常 / 誘惑 / 拘束 の行動数'],
    CARD_DEFINITIONS:['カード','コスト','レアリティ','カテゴリ'],
    STATUS_DESCRIPTIONS:['状態異常','付与対象','持続ターン','発動タイミング'],
    RELIC_DEFINITIONS:['レリック','レアリティ','発動定義数','発動タイミング']
};
export const groupTitle=name=>groups[name]?.[0];
const el=(tag,text,cls)=>{const e=document.createElement(tag);e.textContent=text??'';if(cls)e.className=cls;return e;};
const obj=n=>n?.args?.length===1?n.args[0]:n;
const jp=(n,key)=>lineText(child(obj(n),key)).ja?.value;
export function displayName(decl,key,n,model) {
    if(decl==='TUTORIAL_TIPS')return child(n,'id')?.value??key;
    if(decl==='CARD_SYSTEM_TERMS')return jp(n,'name')??key;
    if(!groups[decl])return key;
    if(decl==='ENEMY_DEFINITIONS'&&n.kind==='expression')n=model.declarations.find(d=>d.name===n.source)?.node??n;
    const meta=decl==='CONVERSATIONS'?child(model.declarations.find(d=>d.name==='CONVERSATION_EVENTS')?.node,key):n;
    return jp(meta,'name')||jp(meta,'title')||key;
}
const terms={
    player:'プレイヤー',enemy:'敵',stacks:'スタック数に連動',
    starter:'スターター',event:'イベント',common:'コモン',uncommon:'アンコモン',rare:'レア',
    attack:'攻撃',utility:'スキル',caress:'愛撫',lust:'欲望',physiology:'生理',remedy:'回復',noMotion:'不動',
    MapMove:'マップ移動',MapEventEnd:'イベント終了',MapBattle:'マップ戦闘突入',MapStageStart:'ステージ開始',MapRest:'休憩終了',MapSideEnter:'脇道進入',MapSideExit:'脇道帰還',Passive:'常時',BattleStart:'戦闘開始',TurnStart:'ターン開始',PlayerActionStart:'行動開始',
    EnemyOrgasm:'敵の絶頂時',PlayerOrgasm:'自身の絶頂時',PlayerOrgasmRecovered:'絶頂からの復帰時',
    DamageCalculation:'ダメージ計算時',StatusApplied:'状態付与時',PurgePlayed:'解除カード使用時'
};
const term=v=>Object.hasOwn(terms,v)?terms[v]:v;
export function summary(decl,node) {
    const n=obj(node);
    const get=k=>{
        const v=literal(child(n,k))??child(n,k)?.source??'—';
        return Array.isArray(v)?v.map(term):term(v);
    };
    const count=k=>child(n,k)?.items?.length??0;
    const times=()=>[...new Set((child(n,'triggers')?.items??[]).map(t=>child(t,'timing')?.source?.split('.').at(-1)).filter(Boolean))].map(term).join(' / ')||'—';
    if(decl==='CONVERSATIONS')return [n.items?.length,n.items?.filter(p=>child(p,'backgroundTransition')).length,jp(n.items?.[0],'text')];
    if(decl==='CONVERSATION_EVENTS')return [get('category')==='prologue'?'プロローグ':'通常',get('gallery')===true?'掲載':'非掲載',child(n,'thumbnail')?.value||'先頭の背景'];
    if(decl==='ENEMY_DEFINITIONS')return [get('maxHp')+' / '+get('maxEp'),get('threat'),['intents','intents_E','intents_B'].map(k=>child(n,k)&&!child(n,k).items?'参照':count(k)).join(' / ')];
    if(decl==='CARD_DEFINITIONS')return [get('cost'),get('rarity'),get('categories')];
    if(decl==='STATUS_DESCRIPTIONS')return [get('allowedOwners'),get('durationTurns'),times()];
    return [get('rarity'),count('triggers'),times()];
}
export function overview(host,name,node,model,open) {
    const labels=groups[name];
    if(!labels || !node?.entries)return false;
    const rows=node.entries.filter(e=>e.key && (name==='ENEMY_DEFINITIONS'||e.node.entries||e.node.items||e.node.args));
    const head=el('div',null,'cv-line');
    const search=el('input');search.type='search';search.placeholder='名称・ID・表示内容で絞り込み';
    const count=el('strong');head.append(count,search);host.append(head);
    if(name==='STATUS_DESCRIPTIONS')host.append(el('p','直接編集できる定義を表示しています。部位感度など自動生成される状態は含みません。','hint'));
    const table=el('table',null,'data-overview'), title=table.createTHead().insertRow();
    for(const text of labels)title.append(el('th',text));
    const body=table.createTBody();
    for(const {key,node:n} of rows) {
        const row=body.insertRow();
        const label=displayName(name,key,n,model);
        const button=el('button',label);button.onclick=()=>open(key);
        if(label!==key)button.append(el('small',key));
        row.insertCell().append(button);
        let values=summary(name,n);
        if(name==='ENEMY_DEFINITIONS'){
            try{
                const enemy=enemyTables(model,key);
                values=[[enemy.get('maxHp')?.value,enemy.get('maxEp')?.value],enemy.get('threat')?.value,enemy.pools.slice(0,3).map(p=>p.items.length)];
            }catch{values=['—','—','参照を確認'];}
        }
        for(const value of values)row.insertCell().textContent=Array.isArray(value)?value.join(' / '):value??'—';
        row.onclick=e=>{if(!button.contains(e.target))button.click();};
    }
    search.oninput=()=>{
        let visible=0;
        for(const row of body.rows){
            row.hidden=!row.textContent.toLowerCase().includes(search.value.toLowerCase());
            if(!row.hidden)visible++;
        }
        count.textContent=visible+' / '+rows.length+' 件';
    };
    search.oninput();host.append(table);return true;
}

// Show the draft's actual ink/surface combinations, not only their numeric color keys.
export function resultPreview(host,name,model,entry) {
    host.querySelector('.data-result')?.remove();
    if(!['CONVERSATION_THEMES','CONVERSATION_APPEARANCE','CONVERSATION_TRANSITIONS'].includes(name))return;
    const box=el('div',null,'data-result');
    const data=id=>literal(model.declarations.find(d=>d.name===id)?.node);
    if(name==='CONVERSATION_TRANSITIONS') {
        const config=data(name);
        const labels=el('div',null,'cv-line');
        for(const [k,ms] of Object.entries(config.durations??{}))labels.append(el('small',transitions[k]+' '+ms+' ms'));
        box.append(labels);
        for(const [key,title,axis] of [['flashFrames','白フラッシュの明るさ','alpha'],['shakeFrames','上下振動の位置（下が正）','y']]) {
            const frames=config[key]??[];
            const chart=el('canvas');chart.width=840;chart.height=105;
            const ctx=chart.getContext('2d');
            const extent=Math.max(1,...frames.map(f=>Math.abs(f[axis])));
            const cy=v=>axis==='alpha'?96-86*v:52+43*v/extent;
            ctx.strokeStyle='#384c61';ctx.beginPath();ctx.moveTo(0,cy(0));ctx.lineTo(840,cy(0));ctx.stroke();
            ctx.strokeStyle=axis==='alpha'?'#f4e3a7':'#73dfc5';ctx.lineWidth=2;ctx.beginPath();
            for(const f of frames)ctx.lineTo(6+828*f.at,cy(f[axis]));
            ctx.stroke();
            for(const f of frames){ctx.fillStyle=ctx.strokeStyle;ctx.fillRect(3+828*f.at,cy(f[axis])-3,6,6);}
            box.append(el('strong',title),chart,el('small',frames.map(f=>Math.round(f.at*100)+'% → '+f[axis]).join('　')));
        }
    } else {
        const current=data('CONVERSATION_APPEARANCE');
        for(const [id,theme] of Object.entries(data('CONVERSATION_THEMES')??{})){
            if(entry && name==='CONVERSATION_THEMES' && entry!==id)continue;
            const sample=el('div',null,'theme-sample');
            sample.style.backgroundColor='#'+Number(theme.surface).toString(16).padStart(6,'0')+Math.round(current.backgroundOpacity*255).toString(16).padStart(2,'0');
            sample.append(el('strong',id+(id===current.design?'　使用中':'')));
            for(const [k,text] of [['quote','「台詞の見え方を確認するよ！」'],['narration','廊下に足音が響く。'],['user','≪――力が欲しいか？――≫']]){
                const row=el('div',text);row.style.color=theme.ink?.[k];sample.append(row);
            }
            sample.append(el('div',null,'sample-progress'));sample.lastChild.style.backgroundColor='#'+Number(theme.progressColor).toString(16).padStart(6,'0');
            box.append(sample);
        }
    }
    host.prepend(box);
}
