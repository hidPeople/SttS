import {child,patchFields,lineText} from './conversation-fields.js';
import {arraySource,objectSource,propertyKey,sourceLiteral,sourceValue} from './source-format.js';

const moments={Passive:'常時',BattleStart:'戦闘開始時',TurnStart:'ターン開始時',PlayerActionStart:'プレイヤー行動開始時',PlayerOrgasm:'プレイヤーの絶頂時',EnemyOrgasm:'敵の絶頂時',PlayerOrgasmRecovered:'絶頂からの復帰時',DamageCalculation:'ダメージ計算時',EnemyDamaged:'敵の被ダメージ時',CardDrawn:'カードを引いた時',BlockGained:'ブロック獲得時',PurgePlayed:'解除カードの使用時',StatusApplied:'状態異常の付与時'};
const labels={
    hpDamage:'ダメージ',epDamage:'快感値を与える',hpHeal:'HP回復',epHeal:'快感値を減らす',hpDrain:'HPドレイン',epReserveGain:'快感値下限を上げる',epReserveHeal:'快感値下限を下げる',
    block:'ブロック',drawCards:'カードを引く',energyGain:'エナジー獲得',addCardToHand:'手札に追加',status:'状態異常',removeStatus:'状態異常の解除',epHold:'イキ我慢',
    discardHand:'手札を捨てる',retainBlock:'ブロック維持',setEp:'快感値を指定',setEpRatio:'快感値を割合で指定',setEpReserve:'快感値下限を指定',setEpReserveRatio:'下限を割合で指定',
    clearConnections:'接続解除',chooseEffect:'効果を選択',inspectDeck:'山札から選ぶ',removeGeneratedCards:'生成カードを除外',transformGeneratedCards:'生成カード変化',
    repeatSequence:'一連の効果を反復',exhaustHandDraw:'手札を消滅させドロー',blockToHpDamage:'ブロックをダメージに変換',
    player:'プレイヤー',self:'発動者自身',actor:'行動者',selectedEnemy:'対象の敵',triggerEnemy:'きっかけになった敵',allEnemies:'敵全体',statusOwner:'状態の所持者',
    has:'あり',notHas:'なし',eq:'＝',notEq:'≠',gt:'＞',gte:'以上',lt:'＜',lte:'以下',
    enemyTrait:'敵の性質',relic:'レリック',hp:'HP',ep:'快感値',hpPercent:'HP割合',epPercent:'快感値割合',playerState:'プレイヤーの状態',
    cardsPlayedThisTurn:'このターンの使用枚数',aliveEnemyCount:'生存中の敵数',intentUsageCount:'敵の行動回数',playerOrgasmsThisBattle:'この戦闘の絶頂数',
    isPlayerTurn:'プレイヤーターン',enemyHasBindingAction:'拘束行動の有無',enemyHasEIntents:'誘惑時行動の有無',hasEp:'EPの有無',enemyOrgasmAftershocks:'敵の絶頂余韻',
    activeCardSelfEpPart:'カードで自身が受ける刺激部位',bodyPartStatus:'部位の状態',purgeCausedOrgasm:'解除で絶頂した',purgeWillCauseOrgasm:'解除で絶頂予定',flavorValue:'会話用の値',
    male:'男性型',softBody:'軟体',sexToy:'玩具',playerMaxHp:'最大HP',playerMaxEp:'最大EP',playerBaseMaxEp:'元の最大EP',selfCurrentHp:'自身の現在HP',selfMaxEp:'自身の最大EP',targetMaxEp:'対象の最大EP',
    epDamageTakenMultiplier:'受ける快感値',hpDamageTakenMultiplier:'受けるダメージ',epMaxMultiplier:'最大EP',
    starter:'初期',common:'コモン',uncommon:'アンコモン',rare:'レア',event:'イベント',none:'消費なし',one:'1つ消費',allWhileEnergy:'エナジーの限り消費'
};
export const damagePositions=[['','指定なし（中央）'],['M','M · 口'],['B','B · 胸'],['C','C'],['V','V'],['A','A']];
export const label=k=>labels[k]??k;
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
const row=()=>el('div',null,'cv-line');
const btn=(name,fn)=>{const b=el('button',name);b.onclick=fn;return b;};
const named=(name,item)=>{const l=el('label',name,'cv-field');l.append(item);return l;};
function select(title,choices,current,change) {
    const s=el('select');s.setAttribute('aria-label',title);
    for(const v of choices){
        const [id,text]=Array.isArray(v)?v:[v,label(v)];
        s.append(new Option(text,id));
    }
    if(current!=null&&![...s.options].some(o=>o.value===String(current)))s.append(new Option(current,current));
    s.value=current??'';s.onchange=()=>{if(change(s.value)===false)s.value=current??'';};return s;
}
const choiceKinds=['drawCards','block','energyGain'];
const noChance=['addCardToHand','drawCards','repeatSequence','blockToHpDamage','inspectDeck','exhaustHandDraw','removeGeneratedCards','transformGeneratedCards','chooseEffect','clearConnections'];
const fixedAmount=['retainBlock','discardHand','removeStatus','chooseEffect','exhaustHandDraw','removeGeneratedCards','transformGeneratedCards','clearConnections'];
export function ruleSeed(type,kind,status,card,textId='choice',enemy=false){
    if(type==='triggers')return '{ timing: EFFECT_TIMINGS.'+kind+', effects: [] }';
    if(type==='modifiers')return sourceValue({kind,target:'player',amount:1.5});
    if(type==='condition'){
        const option=({status:{status},relic:{relicId:card},enemyTrait:{enemyTrait:'male'},bodyPartStatus:{parts:['V'],bodyPartStatusKinds:['insert']},activeCardSelfEpPart:{parts:['M']},playerState:{playerState:'Gagged'}})[kind];
        const test=['hp','ep','hpPercent','epPercent','cardsPlayedThisTurn','aliveEnemyCount','intentUsageCount','playerOrgasmsThisBattle','block'].includes(kind);
        const target=enemy&&kind==='status'?'self':kind.startsWith('enemy')||kind==='hasEp'?'selectedEnemy':'player';
        return "condition("+sourceLiteral(kind)+", "+sourceLiteral(test?'gte':option?'has':'eq')+", "+sourceValue({target,...(option??{value:test?1:true})})+")";
    }
    if(kind==='chooseEffect')return "effect('chooseEffect', 'player', 0, { textId: "+sourceLiteral(textId)+", choices: [effect('drawCards', 'player', 1), effect('block', 'player', 1)] })";
    if(kind==='repeatSequence')return "effect('repeatSequence', 'player', 1, { hpCost: 1, sequence: [effect('hpDamage', 'selectedEnemy', 1)] })";
    const amount=fixedAmount.includes(kind)?0:1;
    const target=enemy?(['hpHeal','block'].includes(kind)?'self':'player'):['clearConnections','epDamage','hpDamage','hpDrain','blockToHpDamage'].includes(kind)?'selectedEnemy':'player';
    const opt=({status:{status},removeStatus:{status},addCardToHand:{cardId:card},epDamage:{epDamageParts:['V']},clearConnections:{connectionParts:['V','A']},inspectDeck:{takeCount:1},transformGeneratedCards:{cardId:card}})[kind];
    return "effect("+sourceLiteral(kind)+", "+sourceLiteral(target)+", "+amount+(opt?', '+sourceValue(opt):'')+")";
}
// Send only data needed by the rule renderer, even for cards with long dialogue scripts.
export function ruleSnapshot(node,pending=new Map()) {
    const {kind,callee,value}=node;
    if(pending.has(node))return {kind,value:pending.get(node)};
    if(kind==='object')return {kind,entries:node.entries.filter(e=>e.key&&!['flavors','visuals','iconImage'].includes(e.key)).map(e=>({key:e.key,node:ruleSnapshot(e.node,pending)}))};
    if(kind==='array')return {kind,items:node.items.map(e=>ruleSnapshot(e,pending))};
    if(kind==='call')return {kind,callee,args:node.args.map(e=>ruleSnapshot(e,pending))};
    if(kind==='wrap')return {kind,inner:ruleSnapshot(node.inner,pending)};
    return {kind,value,source:node.source};
}
export function addRuleList(parent,key,seed) {
    const entries=parent.entries.map(e=>({...e,raw:parent.source.slice(e.start-parent.start,e.end-parent.start)}));
    entries.push({key,keySource:propertyKey(key),node:{source:'['+seed+']'}});
    return objectSource(parent,entries);
}
const saved=new Map();
export function ruleEditor(host,{model,node,group,entry,catalog,api,write,save,detail,artwork,chooseAddition}){
    const def=node.args?.[0]??node,card=group==='CARD_DEFINITIONS',status=group==='STATUS_DESCRIPTIONS';
    const cacheKey=group+'/'+entry;
    const state=saved.get(cacheKey)??{lang:'ja',variant:0,count:0,scroll:0};
    saved.set(cacheKey,state);
    const panel=el('div',null,'rule-panel'), left=el('div',null,'rule-inputs'),right=el('div',null,'rule-output');
    panel.append(left,right);host.append(panel);
    const language=select('表示言語',[['ja','日本語'],['en','English']],state.lang,v=>{state.lang=v;paint();});
    const toolbar=row(),output=el('div',null,'rule-paper'),note=el('small'),variant=row();
    toolbar.append(el('strong',card?'カード説明':'Tips'),language);
    right.append(toolbar,variant,output,note);
    if(card)right.append(el('small','山札での基本値。戦闘中の補正と実際の折り返しは含みません。'),btn('カード画像の配置へ',artwork));
    if(!status&&!card&&child(def,'tipValue')){
        const n=el('input');n.type='number';n.min=0;n.value=state.count;
        n.oninput=()=>{state.count=Math.max(0,Math.floor(+n.value));schedule();};right.append(named('試算する累計絶頂回数',n));
    }
    const pending=new Map();
    let result,initial=true,dead=false,version=0,timer;
    function paint(){
        if(!result)return;
        const lang=state.lang;
        variant.replaceChildren();output.replaceChildren();
        if(card){
            const title=lineText(child(def,'name'))[lang];
            output.append(el('strong',pending.get(title)??title?.value??entry));
            for(const line of result[lang]){
                const p=el('div');for(const s of line){
                    const t=el(s.bold?'b':'span',s.text);if(s.color)t.style.color=s.color;
                    if(s.term)t.className='rule-term';if(s.tip)t.title=s.tip;p.append(t);
                }output.append(p);
            }
        }else{
            const variants=result.variants;
            if(!variants[state.variant])state.variant=0;
            if(variants.length>1)variant.append(select('付与先・イベント',variants.map(({owner,battle},i)=>[String(i),(owner==='enemy'?'敵':'プレイヤー')+(battle?' · '+battle:'')]),String(state.variant),v=>{state.variant=+v;paint();}));
            const [heading,...lines]=variants[state.variant][lang].split('\n');
            output.append(el('strong',heading),el('div',lines.join('\n')));
        }
        note.textContent=result.issues?.join(' / ')||'編集中の設定から生成';
    }
    function schedule(){
        const current=++version;
        clearTimeout(timer);note.textContent='説明を更新中…';
        timer=setTimeout(async()=>{
            try{
                const response=await api('definition-preview',{entry,group,initial,node:ruleSnapshot(node,pending),count:state.count});
                if(dead||current!==version)return;
                initial=false;result=response;paint();
            }catch(e){if(!dead&&current===version){result=null;output.replaceChildren();note.textContent='設定を確認してください。'+e.message;}}
        },140);
    }
    const {sequence,control,advanced}=ruleControls({model,def,catalog,write,save,detail,pending,schedule,status,chooseAddition});
    const patch=(n,key,value)=>write(n,()=>patchFields(n,{[key]:value}));
    const basic=el('section'),fields=row();
    for(const [k,title] of [['cost','コスト'],['durationTurns','持続ターン'],['consumeEachTurn','毎ターン消費'],['remain','残存数']]){
        const n=child(def,k);if(n?.kind==='number')fields.append(control(n,title));
    }
    const rarity=child(def,'rarity');
    if(rarity)fields.append(named('レアリティ',select('レアリティ',model.schemas[rarity.schema]?.values??['starter','common','uncommon','rare','event'],rarity.value,v=>patch(def,'rarity',v))));
    basic.append(fields);left.append(basic);
    if(card){
        sequence(left,def,'conditions','使用条件（すべて）','condition');
        sequence(left,def,'effects','使用時の効果','effect');
        const availability=child(def,'availability');
        if(availability){
            const gate=el('section');
            for(const [key,title] of [['drawPileNotEmpty','山札がある'],['generatedHandCard','生成された手札がある'],['epHoldNotArmed','イキ我慢が待機していない']]){
                const n=child(availability,key);
                if(n?.kind==='boolean')gate.append(named(title,select(title,[['true','必要'],['false','不要']],String(n.value),v=>patch(availability,key,v==='true'))));
            }
            if(child(availability,'reserveRoomRatio'))gate.append(control(child(availability,'reserveRoomRatio'),'快感値下限の空き（%）',100));
            sequence(gate,availability,'conditions','使用前の追加判定','condition');
            left.append(gate);
        }
    }else{
        if(status)sequence(left,def,'applyConditions','付与できる条件（すべて）','condition');
        sequence(left,def,'triggers','発動のタイミング','triggers');
    }
    const text=el('section');text.append(el('strong','名前・表示文'));
    for(const [k,title] of [['name','名前'],['tipFlavor','フレーバー'],['description','補足説明'],['tipValue','末尾の数値']]){
        const v=child(def,k);if(!v)continue;
        const pair=lineText(v);
        for(const lang of ['ja','en'])if(pair[lang]?.kind==='string')text.append(control(pair[lang],title+(lang==='ja'?' · 日本語':' · English')));
    }
    left.append(text);
    left.append(el('small','固有ルールや台詞の追加・編集は「詳細フォーム」から行えます。'));
    left.scrollTop=state.scroll;
    schedule();
    return {update(n){if(n&&pending.get(n)===n.value)pending.delete(n);schedule();},dispose(){dead=true;clearTimeout(timer);state.scroll=left.scrollTop;}};
}

export function ruleControls({model,def,catalog,write,save,detail,pending,schedule,status=false,enemy=false,chooseAddition}){
    const choices=key=>(catalog.refs[key]??[]).map(r=>[r.key,r.label&&r.label!==r.key?r.label+' · '+r.key:r.key]);
    const args=(name,i)=>model.schemas[model.constructors.find(c=>c.name===name)?.parameters[i]?.schema]?.values??[];
    const patch=(n,key,value)=>write(n,()=>patchFields(n,{[key]:value}));
    function control(n,key,mult=1){
        const input=el(n.kind==='string'?'textarea':'input');
        const wrap=named(key,input);
        if(n.kind==='number'){input.type='number';input.step='any';if(key==='発動率（%）'||key==='確率（%）'){input.min=0;input.max=100;}input.value=Number((n.value*mult).toFixed(6));}
        else {input.rows=2;input.value=n.value;}
        input.oninput=()=>{
            if(n.kind==='number'&&(!Number.isFinite(input.valueAsNumber)||!input.validity.valid)){pending.delete(n);schedule();return;}
            pending.set(n,n.kind==='number'?input.valueAsNumber/mult:input.value);schedule();
        };
        input.onchange=()=>{
            if(pending.has(n))save(n,pending.get(n),wrap,key);
            else if(n.kind==='number')input.value=n.value*mult;
        };
        return wrap;
    }
    function advanced(area,n,key){
        const d=el('details');d.append(el('summary','詳細設定'));
        d.ontoggle=()=>{if(d.open&&d.childElementCount===1)d.append(detail(n,key));};
        area.append(d);
    }
    function options(area,n,kind,type) {
        const isEffect=type==='effect',opt=n.args?.[isEffect?3:2]??(!n.args?n:null);
        const set=(k,v)=>opt?patch(opt,k,v):write(n,()=>n.source.slice(0,-1).trimEnd().replace(/,$/,'')+', '+sourceValue({[k]:v})+')');
        if(isEffect&&kind==='hpDamage'&&(n.args?.[1]??child(n,'target'))?.value==='player'){
            const position=named('ダメージ演出の位置',select('ダメージ演出の位置',damagePositions,child(opt,'damageEffectPart')?.value??'',v=>set('damageEffectPart',v||undefined)));
            position.append(el('small','数値も指定部位から表示。Mは画像だけ縮小します。'));
            area.append(position);
        }
        if(enemy&&isEffect&&['hpDamage','epDamage'].includes(kind)){
            const attrs=[['','行動の標準'],['strike','打撃'],['slice','斬撃'],['slash','スラッシュ'],['love','ハート'],['blackLove','黒ハート'],['mucus','粘液'],['aphrodisiacMucus','媚毒粘液']];
            area.append(named('攻撃演出',select('攻撃演出',attrs,child(opt,'attackAttribute')?.value??'',v=>set('attackAttribute',v||undefined))));
        }
        if(isEffect&&['hpDamage','epDamage','hpHeal','epHeal','epReserveHeal','epReserveGain'].includes(kind)){
            area.append(named('数値の基準',select('数値の基準',[['','固定値'],'playerMaxHp','playerMaxEp','playerBaseMaxEp','selfCurrentHp','selfMaxEp','targetMaxEp'],child(opt,'percentOf')?.value??'',v=>set('percentOf',v||undefined))));
        }
        if(kind==='bodyPartStatus'){
            const keys=child(opt,'bodyPartStatusKinds')?.items?.map(i=>i.value)??[];
            area.append(named('接続状態',select('接続状態',[['','挿入・侵入'],['insert','挿入のみ'],['intruded','侵入のみ']],keys.length===1?keys[0]:'',v=>set('bodyPartStatusKinds',v?[v]:undefined))));
        }
        const ref=(key,table,title)=>{
            const value=child(opt,key)?.value;
            if(value!=null)area.append(named(title,select(title,choices(table),value,v=>set(key,v))));
        };
        if(isEffect&&['status','removeStatus'].includes(kind)&&opt){
            const groups=[...new Set(catalog.refs.statuses.map(r=>r.exclusiveGroup).filter(Boolean))];
            const group=child(opt,'statusGroup')?.value,individual=child(opt,'status')?.value;
            const list=groups.map(g=>['group:'+g,(g==='arousal'?'欲情Lv':g)+(kind==='status'?' を上げる':' を解除')]);
            const current=group?'group:'+group:individual??'';
            area.append(named('状態異常',select('状態異常',[...(current?[]:[['','発動元の状態']]),...list,...choices('statuses')],current,v=>{
                const update=v.startsWith('group:')?{statusGroup:v.slice(6),status:undefined}:{status:v,statusGroup:undefined};
                write(opt,()=>patchFields(opt,update));
            })));
        }else ref('status','statuses','状態異常');
        ref('cardId','cards','カード');ref('relicId','relics','レリック');ref('playerState','playerStates','状態');
        for(const [k,title,values] of [['target','対象',['player','actor','self','selectedEnemy','triggerEnemy','statusOwner']],['enemyTrait','性質',['male','softBody','sexToy']]]){
            const x=child(opt,k);if(x&&n.args)area.append(named(title,select(title,values,x.value,v=>set(k,v))));
        }
        for(const [k,title] of [['statuses','statuses'],['relicIds','relics'],['epDamageParts',null],['parts',null],['connectionParts',null]]){
            const a=child(opt,k);if(!a?.items)continue;
            const line=row(),items=a.items.map(e=>e.value);
            line.append(el('small',title?(k==='statuses'?'いずれかの状態':'レリック'):k==='epDamageParts'?'刺激部位（快感値）':'部位'));
            for(const id of items)line.append(btn((choices(title).find(c=>c[0]===id)?.[1]??id)+' ×',()=>set(k,items.filter(x=>x!==id))));
            const addable=title?choices(title):(k==='connectionParts'?['V','A','M']:['V','A','B','C','M']).map(v=>[v,v]);
            line.append(select('追加',[['','＋ 追加'],...addable.filter(([id])=>!items.includes(id))],'',v=>v&&set(k,[...items,v])));
            area.append(line);
        }
        for(const [key,title] of [['value','比較値'],['times','回数'],['stacks','個数'],['chance','確率（%）'],['takeCount','取る枚数'],['hpCost','消費HP'],['growthUses','成長回数']]){
            const v=child(opt,key);
            if(v?.kind==='number')area.append(control(v,title,key==='chance'?100:1));
            else if(v?.kind==='boolean')area.append(named(title,select(title,[['true','はい'],['false','いいえ']],String(v.value),x=>set(key,x==='true'))));
        }
        if(isEffect&&child(opt,'chance')&&!child(opt,'chancePerStack')&&!child(opt,'chanceBonusStatus'))area.append(btn('確率を外す',()=>set('chance',undefined)));
        if(isEffect&&['hpDamage','epDamage','hpHeal','block'].includes(kind)&&!child(opt,'times'))area.append(btn('＋ 回数',()=>set('times',2)));
        if(isEffect&&!noChance.includes(kind)&&!child(opt,'chance'))area.append(btn('＋ 確率',()=>set('chance',.5)));

    }
    function sequence(area,parent,key,title,type){
        const arr=child(parent,key);
        const items=arr?.items??[];
        const head=row();
        head.append(el('strong',title));
        const kinds=type==='triggers'?Object.entries(moments):type==='modifiers'?['epDamageTakenMultiplier','hpDamageTakenMultiplier','epMaxMultiplier']:args(type,0).filter(k=>k!=='flavorValue'&&(key!=='choices'||choiceKinds.includes(k))&&(key!=='sequence'||k!=='repeatSequence'));
        const choose=btn('＋ '+({triggers:'発動時点',modifiers:'補正',condition:'条件',effect:'効果'})[type]+'を追加…',()=>{
            let i=1;
            while(def.source.includes('choice'+i))i++;
            const entries=kinds.map(option=>{
                const [kind,caption]=Array.isArray(option)?option:[option,label(option)];
                const source=ruleSeed(type,kind,choices('statuses')[0]?.[0],choices(kind==='relic'?'relics':'cards')[0]?.[0],'choice'+i,enemy);
                const schemaId=arr?.schema??model.schemas[parent.schema]?.properties?.find(p=>p.name===key)?.schema;
                const schema=model.schemas[schemaId];
                const list=schema?.element?schema:schema?.variants?.map(id=>model.schemas[id]).find(s=>s.element);
                return {id:kind,title:caption,key,schema:list?.element,source,description:title+' の内容を設定してください。'};
            });
            chooseAddition(title,entries,({source})=>{
                if(arr)write(arr,()=>arraySource([...items,{source}],arr,model.source));
                else write(parent,()=>addRuleList(parent,key,source));
            });
        });
        if(key==='choices'&&items.length>=3)choose.disabled=true;
        head.append(choose);area.append(head);
        items.forEach((item,index)=>{
            const block=el('div',null,type==='triggers'?'rule-trigger':'rule-step'),top=row();
            const change=next=>write(arr,()=>arraySource(next,arr,model.source));
            const swap=delta=>{const next=[...items];next.splice(index,1);next.splice(index+delta,0,item);change(next);};
            top.append(el('small',String(index+1)));
            if(type==='triggers'){
                const timing=child(item,'timing'),id=timing?.source.split('.').at(-1);
                const resolved=Object.keys(moments).find(k=>k.toLowerCase()===String(timing?.value??id).toLowerCase());
                if(timing)top.append(select('発動時点',Object.entries(moments),resolved??id,v=>write(timing,()=>'EFFECT_TIMINGS.'+v)));
                const chance=child(item,'chance');
                if(chance?.kind==='number')top.append(control(chance,'発動率（%）',100),btn('常に発動',()=>{
                    if(child(item,'guaranteedWhen')&&!confirm('常に発動するため、確率と確定発動の条件を一緒に外しますか？'))return;
                    write(item,()=>patchFields(item,{chance:undefined,guaranteedWhen:undefined}));
                }));
                else top.append(btn('＋ 発動率',()=>patch(item,'chance',.5)));
            } else {
                const kind=item.args?.[0]??child(item,'kind');
                top.append(el('strong',label(type==='modifiers'&&item.args?item.callee:kind?.value??'個別設定')));
            }
            const actions=row();actions.classList.add('rule-actions');
            if(index)actions.append(btn('↑',()=>swap(-1)));
            if(index+1<items.length)actions.append(btn('↓',()=>swap(1)));
            actions.append(btn('複製',()=>change([...items.slice(0,index+1),{source:item.source},...items.slice(index+1)])),
                btn('削除',()=>{if(type==='triggers'&&!confirm('この発動条件と中の効果を下書きから削除しますか？'))return;
                    if(items.length===1&&['conditions','guaranteedWhen','modifiers','applyConditions','targetConditions'].includes(key))patch(parent,key,undefined);
                    else change(items.filter(x=>x!==item));}));
            if(key==='choices'){
                actions.lastElementChild.disabled=items.length<=2;
                actions.lastElementChild.previousElementSibling.disabled=items.length>=3;
            }
            top.append(actions);block.append(top);area.append(block);
            if(type==='triggers'){
                sequence(block,item,'conditions','満たす条件（すべて）','condition');
                if(status&&child(item,'chance'))sequence(block,item,'guaranteedWhen','確率を無視して発動する条件','condition');
                if(status){
                    const cost=row(),rule=child(item,'consumeRule')?.value??'none';
                    cost.append(named('発動時の消費',select('発動時の消費',['none','one','allWhileEnergy'],rule,v=>{
                        if(rule==='allWhileEnergy'&&v!==rule&&['initialVisuals','stacksPerEnergy','initialFreeStacks'].some(k=>child(item,k))){
                            if(!confirm('エナジー消費専用の個数・演出設定も外しますか？'))return false;
                            write(item,()=>patchFields(item,{consumeRule:v,initialVisuals:undefined,stacksPerEnergy:undefined,initialFreeStacks:undefined}));
                        }else patch(item,'consumeRule',v);
                    })));
                    if(rule==='allWhileEnergy')for(const [key,title] of [['stacksPerEnergy','1回の消費数'],['initialFreeStacks','先に無料で消費']]){
                        const amount=child(item,key);
                        cost.append(amount?.kind==='number'?control(amount,title):btn('＋ '+title,()=>patch(item,key,1)));
                    }
                    block.append(cost);
                    sequence(block,item,'modifiers','倍率補正','modifiers');
                }
                sequence(block,item,'effects','起こる効果','effect');
            }else{
                const line=row(),kind=item.args?.[0]?.value??child(item,'kind')?.value;
                if(type==='condition'&&item.args?.[1]){
                    const op=item.args[1];
                    const tests=['has','notHas'].includes(op.value)?['has','notHas']:typeof child(item.args[2],'value')?.value==='boolean'?['eq','notEq']:args(type,1).filter(k=>!['has','notHas'].includes(k));
                    line.append(named('判定',select('判定',tests,op.value,v=>write(op,()=>sourceLiteral(v)))));
                }else{
                    const target=(type==='effect'?item.args?.[1]:null)??child(item,'target');
                    if(target&&key!=='choices')line.append(named('対象',select('対象',type==='effect'?args(type,1):['player','statusOwner','self','selectedEnemy','triggerEnemy','allEnemies'],target.value,v=>write(target,()=>sourceLiteral(v)))));
                    const amount=(type==='effect'?item.args?.[2]:item.args?.[0])??child(item,'amount');
                    const base=child(item.args?.[3]??item,'percentOf')?.value;
                    if(type==='effect'&&fixedAmount.includes(kind))line.append(el('small','数値指定なし'));
                    else if(amount?.kind==='number'){
                        const asRatio=base||['setEpRatio','setEpReserveRatio','blockToHpDamage'].includes(kind);
                        const unit=type==='modifiers'?'倍率':asRatio?(base?label(base):'割合')+'（%）':kind==='status'?(child(item.args?.[3],'statusGroup')?'上げる段階':'付与数'):'数値';
                        line.append(control(amount,unit,asRatio?100:1));
                    }
                    else if(amount)line.append(el('span',amount.source));
                }
                if(type!=='modifiers')options(line,item,kind,type);
                block.append(line);
                if(type==='effect'){
                    const config=item.args?.[3]??(!item.args?item:null);
                    if(kind==='chooseEffect'&&config)sequence(block,config,'choices','選択肢','effect');
                    if(kind==='repeatSequence'&&config)sequence(block,config,'sequence','繰り返す効果','effect');
                    if(child(config,'targetConditions'))sequence(block,config,'targetConditions','対象ごとの条件（すべて）','condition');
                    else if(item.args?.[1]?.value==='allEnemies'||item.args?.[1]?.value==='selectedEnemy'){
                        line.append(btn('＋ 対象の絞り込み',()=>{
                            const seed="condition('status', 'has', { target: 'selectedEnemy', status: 'Charm' })";
                            if(config)write(config,()=>addRuleList(config,'targetConditions',seed));
                            else write(item,()=>item.source.slice(0,-1).trimEnd().replace(/,$/,'')+', { targetConditions: ['+seed+'] })');
                        }));
                    }
                }
            }
            advanced(block,item,key);
        });
    }
    return {sequence,control,advanced,options};
}
