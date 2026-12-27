import {IdleDraw} from '../../../src/models/idleDraw.mjs';
import {reactionGroups,reactionStyles,reactionTables,flags,cryNames,touchEvents} from './reaction-labels.js';

function node(tag,text='',cls=''){
    const n=document.createElement(tag);n.className=cls;n.textContent=text;return n;
}
function button(text,click){
    const b=node('button',text);b.type='button';b.onclick=click;return b;
}
const triggers={card:'カードホバー',portrait:'立ち絵ホバー',idle:'待機（放置）',...Object.fromEntries(Object.entries(touchEvents).map(([k,v])=>[k,v.label]))};
const rows=obj=>Object.entries(obj).map(([id,label])=>({id,label}));
const label=(items,id)=>items.find(item=>item.id===id)?.label??id;
const sourceName=r=>r.group==='GLOBAL_FLAVORS'?'共通フレーバー · 条件 '+(r.row+1):r.group==='CARD_DEFINITIONS'?'カード固有':r.group==='REACTION_TABLES'?
    (reactionTables[r.entry]??r.entry)+' · '+(r.row+1)+'行目':reactionGroups[r.group];

// All inputs here describe an imaginary battle. They never write to a game data file.
export function simulation(panel,edit,view,o,show){
    const initial=()=>({event:'card',battle:'normal',part:'B',target:'grunt',player:{},enemy:{},second:{},relic:{},levels:{}});
    let s=structuredClone(o.position?.scenario??initial()),selected=o.position?.selected??0,catalog,ticket=0,timer;
    let draw=new IdleDraw();
    const inputs=node('div'),result=node('div','','rx-results'),summary=node('div','','rx-summary');
    const reset=button('条件をリセット',()=>{s=initial();draw=new IdleDraw();controls();change();});
    edit.append(inputs);view.prepend(summary);view.append(result);
    panel.location=()=>({simulate:true,scenario:structuredClone(s),selected});
    function change(){
        selected=0;o.rememberPreview();clearTimeout(timer);
        const id=++ticket;
        result.inert=true;result.setAttribute('aria-busy','true');
        timer=setTimeout(()=>request(id),55);
    }
    function controls(){
        inputs.replaceChildren();
        s.card??=catalog.cards[0]?.id;
        const updates=[];
        function section(title,fold=false){
            const box=node(fold?'details':'section');
            box.append(node(fold?'summary':'strong',title));inputs.append(box);return box;
        }
        function choices(box,key,items,search=false){
            const strip=node('div','','cv-line rx-chips');
            if(search){
                const q=node('input');q.type='search';q.placeholder='カード名・IDで絞り込み';
                q.oninput=()=>{for(const b of strip.children)b.hidden=!b.title.toLowerCase().includes(q.value.toLowerCase().trim());};
                box.append(q);
            }
            for(const {id,label} of items){
                const b=button(label,()=>{s[key]=id;sync();change();});
                b.title=label+' '+id;strip.append(b);
                updates.push(()=>{b.classList.toggle('primary',s[key]===id);b.setAttribute('aria-pressed',String(s[key]===id));});
            }
            box.append(strip);
        }
        function number(box,key,name,def=0,obj=s,min=0,max=9999){
            const field=node('label',name),input=node('input');
            input.type='number';input.min=min;input.max=max;input.value=obj[key]??def;
            input.oninput=()=>{if(input.value!==''&&input.validity.valid){obj[key]=Number(input.value);if(key==='turn')sync();change();}};
            input.onchange=()=>{input.value=obj[key]??def;};
            field.append(input);box.append(field);
        }
        function toggle(box,key,name){
            const field=node('label'),input=node('input');input.type='checkbox';input.checked=!!s[key];
            input.onchange=()=>{s[key]=input.checked;change();};field.append(input,name);box.append(field);
        }
        function statuses(box,key,items){
            const strip=node('div','','cv-line rx-chips'),counts=node('div','','rx-numbers');
            const update=()=>{
                counts.replaceChildren();
                if(key!=='relic')for(const {id,label} of items)if(s[key][id])number(counts,id,label,1,s[key],1);
            };
            for(const item of items){
                const {id,label,group}=item;
                const b=button(label,()=>{
                    if(s[key][id])delete s[key][id];
                    else{
                        if(group)for(const other of items)if(other.group===group)delete s[key][other.id];
                        s[key][id]=1;
                    }
                    update();sync();change();
                });
                b.title=label+' · '+id;strip.append(b);
                updates.push(()=>{b.classList.toggle('primary',!!s[key][id]);b.setAttribute('aria-pressed',String(!!s[key][id]));});
            }
            box.append(strip,counts);update();
        }
        const header=node('div','','cv-line');header.append(node('strong','反応を試す'),reset);inputs.append(header);
        choices(inputs,'event',rows(triggers));
        const touch=section('タッチ条件'),counts=node('div','','rx-numbers');
        number(counts,'touchCount','今回の回数',1,s,1);
        touch.append(counts);
        s.battle??='normal';s.part??='B';
        const battle=section('戦闘区分');
        choices(battle,'battle',rows({normal:'通常',prologue:'プロローグ'}));
        const prologue=node('div','','rx-numbers');
        number(prologue,'turn','ターン',1,s,1);
        battle.append(prologue);
        const tips=node('div');prologue.append(tips);
        toggle(tips,'tipsPending','未表示のタッチTipsあり');
        const part=node('div'),sigil=node('div'),otherCounts=node('div','','rx-numbers');
        choices(part,'part',catalog.parts.map(id=>({id,label:id})));
        part.append(node('small','部位間で回数を共有します。3回目からは通常の被快感処理です。'));
        number(otherCounts,'otherTouches','もう一方の累計',0);
        sigil.append(node('small','発情状態の有無で回数を別に数えます。今回と反対の状態で触れた回数も既定枠の切り替えに使います。'),otherCounts);
        touch.append(part,sigil);
        const go=button('共通フレーバーの条件を編集 ↗',()=>o.goFlavor(touchEvents[s.event].entry));
        touch.append(go);
        const cards=section('手札');choices(cards,'card',catalog.cards,true);
        const previous=section('直前に使ったカード',true);
        previous.open=!!s.previousCard;
        s.previousCard??='';choices(previous,'previousCard',[{id:'',label:'なし'},...catalog.cards],true);
        const idle=section('放置条件'),idleFields=node('div','','rx-numbers');
        number(idleFields,'intensity','ベースボイス指標');
        const before=node('div');
        toggle(before,'beforeConversation','3ターン目の会話終了前');
        idle.append(before,idleFields,node('small','ターン開始時の連続絶頂系（解除済みも含む）。現在の状態とのうち強い方を使います。'));
        s.continuous??='';
        choices(idle,'continuous',rows({'':'なし',MultipleOrgasms:'連続絶頂',OrgasmsHell:'イキ地獄',MultipleOrgasmsTorture:'連続アクメ拷問'}));
        idle.append(node('small','指標 '+catalog.ui.idleIntensityBelow+' 以上では通常枠を休み、専用枠は思考のみ。口が塞がっている時も思考のみです。'));
        const enemy=section('選択中の敵');choices(enemy,'target',catalog.enemies);
        const enemyStatuses=catalog.statuses.filter(i=>i.owners?.includes('enemy'));
        statuses(enemy,'enemy',enemyStatuses);
        const player=section('プレイヤー'),stats=node('div','','rx-numbers');
        number(stats,'energy','エナジー',catalog.player.maxEnergy);number(stats,'block','ブロック');
        number(stats,'hp','HP',catalog.player.maxHp);number(stats,'ep','快感値');
        number(stats,'maxEp','最大EP',catalog.player.maxEp,s,1);number(stats,'reserve','快感値下限');number(stats,'heldAmount','我慢値',s.held?1:0);
        player.append(stats,node('small','状態異常を選ぶと、下に残りターン・スタック数の入力欄が表示されます。'));
        statuses(player,'player',catalog.statuses.filter(i=>i.owners?.includes('player')));
        const extra=section('もう1体の敵・接続状態',true),other=node('div');
        extra.open=!!s.other;
        s.other??='';choices(extra,'other',[{id:'',label:'なし'},...catalog.enemies]);
        extra.append(other);statuses(other,'second',enemyStatuses);
        const more=section('イキ我慢・消費元・手札・感度',true),nums=node('div','','rx-numbers');
        for(const [key,name] of Object.entries({armed:'イキ我慢待機中',peakedThisTurn:'このターンに絶頂',paidAftershocks:'直前の消費は絶頂余韻',empty:'山札が空',generated:'生成カードが手札にある'}))toggle(nums,key,name);
        number(nums,'played','使用枚数');
        for(const part of catalog.parts)number(nums,part,part+'感度',0,s.levels,0,6);
        more.append(nums);
        const relics=section('レリック',true);relics.open=Object.keys(s.relic).length>0;
        statuses(relics,'relic',catalog.relics);
        function sync(){
            touch.hidden=!Object.hasOwn(touchEvents,s.event);
            battle.hidden=touch.hidden&&s.event!=='idle';tips.hidden=touch.hidden;
            before.hidden=s.battle!=='prologue'||s.turn!==3;
            prologue.hidden=s.battle!=='prologue';part.hidden=s.event!=='body';sigil.hidden=s.event!=='sigil';
            cards.hidden=previous.hidden=more.hidden=s.event!=='card';idle.hidden=s.event!=='idle';other.hidden=!s.other;
            updates.forEach(fn=>fn());
        }
        sync();
    }
    function display(data){
        const {options,target,redirected,blocked}=data;
        const header=node('strong',triggers[s.event]+'　抽選候補 '+options.length+'件');
        const card=s.event==='card'?label(catalog.cards,s.card)+'（'+(blocked?'使用不可':'使用可')+'） / ':'';
        summary.replaceChildren(header,node('div',data.idle?'基本グループ　'+(data.idle.group||'なし'):card+(redirected?'自動対象 → ':'対象 ')+target),
            node('small',data.flags.map(key=>flags[key]??key).join(' · ')));
        result.replaceChildren();
        if(data.idle){
            const {rest,excluded}=data.idle,seconds=catalog.ui.idleMs/1000;
            const extras=options.filter(r=>r.idleFor).length;
            if(options.length)result.append(node('strong','基本 '+(options.length-extras)+'件 ＋ 追加 '+extras+'件'),
                node('small',seconds+'秒後に表示。'+(rest?seconds+'秒で消え、再び待ちます。':'同じ間隔で次の台詞へ。')+' 一巡まで重複しません。'));
            if(data.message)result.append(node('p',data.message));
            if(excluded.length){
                const list=node('details');list.append(node('summary','発話制限・指標で除外　'+excluded.length+'件'));
                for(const r of excluded)list.append(button(r.quote?.ja??r.text,()=>o.goGroup(r.group,r.entry,{row:r.row,slot:r.slot})));
                result.append(list);
            }
        }
        if(!options.length){if(!data.message||!data.idle)result.append(node('p',data.message||'候補がありません。'));show(null);return;}
        const buttons=[];
        function select(i,animate){
            selected=i;
            buttons.forEach((b,j)=>b.classList.toggle('primary',j===i));
            show(options[i],animate);
            if(animate)o.rememberPreview();
        }
        const bar=node('div','','cv-line');
        bar.append(button('▶ 抽選する',()=>{
            select(data.idle?options.indexOf(draw.next(options)):Math.floor(Math.random()*options.length),true);
        }),node('small','本文を押すと個別に再生できます。'));
        result.append(bar);
        options.forEach((r,i)=>{
            if(data.idle&&(i===0||!!options[i-1].idleFor!==!!r.idleFor))
                result.append(node('strong',r.idleFor?'追加候補':'基本候補'));
            const item=node('div','','rx-result');
            const b=button('',()=>select(i,true));
            b.append(node('small',(r.when?.length?r.when.map(k=>flags[k]??k).join(' ＋ ')+' · ':'')+sourceName(r)+'　'+reactionStyles[r.bubble]+' / '+(r.speech?'台詞':'思考')+(r.cry?' / '+cryNames[r.cry]:'')),node('span',r.quote?.ja??r.text));
            buttons.push(b);
            item.append(b);
            if(r.group)item.append(button('編集 ↗',()=>{
                if(r.group==='GLOBAL_FLAVORS')o.goFlavor(r.entry,r.row,r.slot);
                else if(r.group==='CARD_DEFINITIONS')o.goCard(r.entry,label(catalog.cards,r.entry),r.start);
                else o.goGroup(r.group,r.entry,{row:r.row,slot:r.slot});
            }));
            result.append(item);
        });
        select(Math.min(selected,options.length-1),false);
    }
    async function request(id){
        if(!catalog)summary.textContent='抽選条件を読み込んでいます…';
        try{
            const data=await o.api('reaction-preview',{initial:!catalog,scenario:s});
            if(ticket!==id||!panel.isConnected)return;
            if(!catalog){catalog=data.catalog;controls();}
            display(data);
        }catch(error){
            if(ticket!==id||!panel.isConnected)return;
            summary.textContent='候補の確認に失敗しました。'+error.message;
            result.replaceChildren(button('再試行',()=>request(++ticket)));show(null);
        }finally{
            if(ticket===id){result.inert=false;result.removeAttribute('aria-busy');}
        }
    }
    request(++ticket);
    return ()=>{ticket++;clearTimeout(timer);};
}
