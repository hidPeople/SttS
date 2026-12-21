import {draftBadge} from './draft-badge.js';
import { child, lineText } from './conversation-fields.js';
import { literal } from './sprite-values.js';
import { el, button, box, text } from './presentation-canvas.js';

export const textGroups = {
    RULE_TIP_TEXT:'専用ルールの説明文',CARD_TEXT_PHRASES:'カードの定型文',BODY_PART_MENU_NAMES:'設定メニューの部位名',
    CARD_SYSTEM_TERMS:'用語の名前とTips', INTENT_POOL_NAMES:'行動テーブルの表示名',
    CARD_TEXT_TARGETS:'カードの効果対象', CARD_VALUE_BASES:'割合の基準',
    ENEMY_STATUS_TIMINGS:'敵の付与タイミング', ENEMY_STATUS_TARGETS:'敵の効果対象',
    CARD_EFFECT_TEXT:'カードの効果文', CARD_CONDITION_NAMES:'使用条件の名前',
    CARD_CONDITION_OPERATORS:'条件の判定文', TUTORIAL_TIPS:'チュートリアルの文章・表示位置',
};
const anchors={
    endTurn:[1125,565,'ターン終了',true],card:[610,518,'カード',false],enemyIntent:[862,175,'行動予告',true],
    enemy:[956,268,'敵',false],playerEp:[320,205,'プレイヤーEP',false],screen:[0,0,'画面',false],
};
export function tipPlacement(position,width,height){
    const [x,y,,centered]=anchors[position.anchor]??anchors.screen;
    return [Math.max(8,Math.min(x+position.x-(centered?width/2:0),1272-width)),Math.max(8,Math.min(y+position.y-height,712-height))];
}
function drawTip(canvas,position,body) {
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#202838';ctx.fillRect(0,0,1280,720);
    for(const [key,[x,y,label]] of Object.entries(anchors)){
        if(key==='screen')continue;
        const selected=key===position.anchor;
        const left=x-(key==='playerEp'||key==='card'?190:key==='enemy'?162:95);
        box(ctx,left,y,190,key==='card'?175:key==='enemy'?140:55,selected?'#a34b7a':'#374761');
        text(ctx,label,left+95,y+28,24,selected?'white':'#a2b3ce');
    }
    ctx.font='24px sans-serif';
    const lines=[];
    for(const paragraph of body.split('\n')){
        let line='';
        for(const char of paragraph){
            if(ctx.measureText(line+char).width>600){lines.push(line);line='';}
            line+=char;
        }
        lines.push(line);
    }
    const w=Math.max(100,...lines.map(l=>ctx.measureText(l).width))+40,h=lines.length*34+36;
    const [x,y]=tipPlacement(position,w,h);
    box(ctx,x,y,w,h,'#f1e8d7');
    ctx.fillStyle='#242d3a';ctx.textAlign='left';ctx.textBaseline='middle';
    lines.forEach((line,i)=>ctx.fillText(line,x+20,y+35+i*34));
}
export async function textStudio(o) {
    const {group,root,entry,edit,view,save}=o;
    const tutorial=group==='TUTORIAL_TIPS',terms=group==='CARD_SYSTEM_TERMS';
    const rows=group==='CARD_TACTICS_UI'?root.entries.filter(e=>e.node?.callee==='l'):tutorial?root.items.map((node,i)=>({node,key:String(i)})):root.entries.filter(e=>e.key);
    const strip=el('div','','cv-strip'),list=el('div'),language=el('div','','cv-line'),paper=el('article','','rule-paper text-sample');
    const canvas=el('canvas','','studio-canvas');canvas.width=1280;canvas.height=720;
    let lang='ja', paint=()=>{};
    for(const [id,label] of [['ja','日本語'],['en','English']]){
        const b=button(label,()=>{lang=id;for(const other of language.children)other.classList.toggle('primary',other===b);paint();});
        language.append(b);b.classList.toggle('primary',lang===id);
    }
    edit.append(el('strong',textGroups[group]??'カード選択時の説明'),strip,list);
    view.append(language,paper);
    if(tutorial)view.append(canvas,el('small','配置見本。基準になる敵や手札の位置、文字組みは簡略表示です。'));
    view.append(el('small','入力内容はすぐに見本へ反映し、入力欄を離れると下書きに保存します。構造の変更は詳細フォームから行えます。'));
    const buttons=[];
    function select(index){
        const {node,key}=rows[index];
        for(const [i,b] of buttons.entries())b.classList.toggle('primary',index===i);
        buttons[index].scrollIntoView({block:'nearest',inline:'nearest'});
        list.replaceChildren();
        function pair(n,caption,long=false){
            const fields=lineText(n),inputs={};
            for(const [id,label] of [['ja','日本語'],['en','English']]){
                const field=fields[id];
                if(field?.kind!=='string')continue;
                const wrap=el('label',caption+' · '+label,'cv-field'),input=el(long?'textarea':'input');
                if(long)input.rows=4;
                input.value=field.value;
                input.oninput=()=>paint();
                input.onchange=()=>save(field,input.value,wrap,id);
                wrap.append(input);list.append(wrap);inputs[id]=input;
            }
            return ()=>inputs[lang]?.value??'';
        }
        if(tutorial){
            const def=literal(node),pages=child(node,'pages')?.items??[],nav=el('div','','cv-strip');
            const detail=el('details');detail.append(el('summary','表示条件を編集'));
            for(const item of node.entries)if(item.key!=='pages')detail.append(o.detail(item.node,item.key));
            list.append(el('p',[def.id,def.battleId,def.turn?'ターン '+def.turn:'',def.untilTurn?def.untilTurn+'ターン目まで':'',def.event==='portraitTouch'?'立ち絵タッチ':def.event||def.enemyState,def.delayMs?def.delayMs+' ms':''].filter(Boolean).join(' · ')),detail,nav);
            function pageAt(i){
                while(nav.nextSibling)nav.nextSibling.remove();
                [...nav.children].forEach((b,j)=>b.classList.toggle('primary',i===j));
                const page=pages[i],pos=child(page,'position'),settings=literal(pos);
                const body=pair(child(page,'text'),'説明',true);
                const xy=el('div','','cv-line');
                xy.append(el('strong','基準 · '+(anchors[settings.anchor]?.[2]??settings.anchor)),o.number(pos,settings,'x','X（px）',1,-1280),o.number(pos,settings,'y','Y（px）',1,-720));
                const rest=el('details');rest.append(el('summary','基準と強調対象を編集'));
                for(const p of page.entries)if(!['text','position'].includes(p.key))rest.append(o.detail(p.node,p.key));
                for(const p of pos.entries)if(!['x','y'].includes(p.key))rest.append(o.detail(p.node,p.key));
                list.append(xy,rest);
                paint=()=>{paper.textContent=body();drawTip(canvas,{...settings,anchor:child(pos,'anchor')?.value},body());};
                paint();
            }
            pages.forEach((_,i)=>nav.append(draftBadge(button('ページ '+(i+1),()=>pageAt(i)),pages[i])));
            if(pages.length)pageAt(0);
        }else{
            const title=terms?pair(child(node,'name'),'用語名'):()=>key;
            const body=pair(terms?child(node,'description'):node,terms?'Tips本文':'表示文',terms||group==='CARD_EFFECT_TEXT');
            if(!list.childElementCount)list.append(o.detail(node,key));
            let conditions;
            if(terms&&key==='Aroused'){
                o.api('definition-preview',{group,entry:key,initial:true}).then(result=>{
                    conditions=result;paint();
                }).catch(()=>{paper.title='興奮状態の条件を取得できませんでした';});
            }
            paint=()=>{
                const bullets=conditions?.[lang]?.split('\n').filter(s=>/^(・|• )/.test(s)).join('\n');
                const text=body()?.replace('{stateConditions}',()=>bullets||'{stateConditions}');
                paper.replaceChildren(el('strong',title()),el('p',text||'（直接編集できる文章がありません）'));
            };
            paint();
        }
    }
    for(const [i,{key,node}] of rows.entries()){
        const label=tutorial?child(node,'id')?.value:lineText(terms?child(node,'name'):node).ja?.value;
        const b=button(label?.slice(0,20)||key,()=>o.changeEntry(key,()=>select(i)));
        b.title=key;buttons.push(b);strip.append(draftBadge(b,rows[buttons.length-1].node));
    }
    o.handlers.push(()=>paint());
    if(rows.length)select(Math.max(0,rows.findIndex(e=>e.key===entry)));
}
