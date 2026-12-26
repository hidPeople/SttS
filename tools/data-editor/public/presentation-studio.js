import {dragTime,snappedStart} from './timeline.js';
import { bindVisualRange, syncVisualRange } from './visual-range.js';
import { paletteValue } from './field-policy.js';
import {child,lineText,patchFields} from './conversation-fields.js';
import {literal} from './sprite-values.js';
import {numericPolicy} from './field-policy.js';
import {hex,pct,rarityLabels,rewardShares,reorder,pulseBounds,studioTitles} from './presentation-values.js';
import {frameSetting,drawBackground} from '../../../src/models/backgroundFrame.mjs';

const el=(tag,text='',cls='')=>{const e=document.createElement(tag);e.textContent=text;e.className=cls;return e;};
const row=()=>el('div','','studio-fields');
const groupNode=(model,key)=>model.declarations.find(d=>d.name===key)?.node;
const entranceState={count:3};
const labels={
    CRAYON_ANIMATION:'redrawDuration 描き替え時間（秒）',
    ENCOUNTER_RULES:'threatPower 危険度の指数（0～8）|maxEnemies 最大出現数（1～3）',
    EP_HEART_EFFECT:'singlePartMaxCount 1部位時の上限|multiPartMaxCount 複数部位時の各上限|size 幅(px);burstRadius 広がる距離(px)|fanAngle 放射角度(度)|curveHeight 吸収時の弧(px);travelDuration 到着まで(ms)|burstEnd 放射終了の割合|burstEndVariation 終了のばらつき',
    PORTRAIT_SIGIL_EFFECT:'widthRatio 立ち絵幅に対する割合|duration 表示時間(ms)|expansion 最終倍率|alpha 最大の濃さ',
    ICON_APPEARANCE:'relicActivation.scale 拡大倍率|relicActivation.growDuration 拡大(ms)|relicActivation.glowRiseDuration 点灯(ms)|relicActivation.glowHoldDuration 維持(ms)|relicActivation.glowFadeDuration 減光(ms)|relicActivation.shrinkDuration 縮小(ms);relicGlow.color 発光色|relicGlow.spread 光の幅(px)|relicGlow.angularSamples 光の方向数|relicGlow.idleStrength 通常の強さ|relicGlow.activeStrength 発動時の強さ;statusCounter.offsetX 横補正(px)|statusCounter.offsetY 縦補正(px)|statusCounter.fontSize 文字(px)|statusCounter.stackPrefix 個数の接頭辞|statusCounter.turnPrefix ターンの接頭辞|maxDisplayedStacks スタック上限|imageCountStrokeColor 数字の縁の色|imageCountStrokeWidth 縁の幅;relicCounter.offsetX 横補正(px)|relicCounter.offsetY 縦補正(px)|relicCounter.fontSize 文字(px)|relicCounter.textColor 文字色|relicCounter.backgroundColor 背景色|relicRewardSize 報酬サイズ(px)|relicRewardFontSize 報酬文字(px);Status.fallbackColor 状態の色|Status.borderColor 枠色|Status.borderAlpha 枠の濃さ|Status.fontSize 文字(px)|Status.compactFontSize 小文字(px);Relic.fallbackColor レリックの色|Relic.borderColor 枠色|Relic.borderAlpha 枠の濃さ|Relic.fontSize 文字(px)|Relic.compactFontSize 小文字(px);borderWidth 枠の幅|textColor 文字色|fallbackTextLength 代替文字数|compactCountThreshold 小文字の境界',
    PORTRAIT_IDLE_MOTION:'breathPeriodMs 呼吸周期(ms)|breathHeight 上下幅(px);accentMinIntervalMs 最短間隔(ms)|accentMaxIntervalMs 最長間隔(ms);enemyConnectionDistance 敵の移動(px)|connectionLeadMs 敵が先に動く時間(ms)|connectionDistance 味方の移動(px);aftershockDistance 上下幅(px)|aftershockMaxRateStacks 最速になるスタック数|aftershockMaxRate 最大頻度(倍)|heldMaxRatePercent 我慢値で最速になる最大EP比(%)',
    PLAYER_PORTRAIT_RENDERING:'transitionDuration 切り替え全体(ms)|smoothingPixels 平滑化幅(px)',
    PLAYER_PORTRAIT_HOVER:'delayMs マウスを重ねる・外す待ち時間(ms)',
    NOVEL_AUTO:'baseMs 固定の待ち時間(ms)|perCharacterMs 1単位あたり(ms);japaneseWeight 日本語の重み|latinWeight その他の重み',
    CARD_TACTICS_UI:'shadeAlpha 暗転の濃さ|revealDuration 移動時間(ms)|revealStagger 1枚ずつの遅れ(ms)|inspectScale 候補の倍率|slotScale 枠の倍率|inspectGroupGap グループの間隔(px)|takeColor 手札へ|discardColor 捨て札へ;selectedColor 選択色|selectedAlpha 選択の濃さ|queuedColor 予約色;returnFromDiscard.x 開始X|returnFromDiscard.y 開始Y|returnFromDiscard.duration 移動時間(ms)|returnFromDiscard.stagger 1枚ずつの遅れ(ms)|returnFromDiscard.arc 弧の高さ(px)|returnFromDiscard.angle 傾き(度);transformOutDuration 裏返す(ms)|transformInDuration 戻す(ms)',
    ENEMY_INTENT_COLORS:'hpDamage ダメージ|epDamage 快感値',
    ENEMY_INTENT_TEXT:'fontSize 行動名|separatorFontSize 区切り /|bracketFontSize 括弧 ( );numberFontSize ダメージ|epFontSize 快感値 (+);selfLabelFontSize self|selfHpFontSize ダメージ|selfEpFontSize 快感値 (+)',
    END_TURN_PROMPT:'cycleDuration 1周期（ms）|minBrightness 最暗時の明るさ',
    CARD_HOVER:'scales.0 小（倍）|scales.1 中（倍）|scales.2 大（倍）;bottomY 小の下端Y|bottomYStep 1段階の加算（px）|resizeDuration 切替（ms）|overshoot 行き過ぎの強さ;crowdingStartCount 左寄せ開始の基準枚数|leftShiftPerCard 超過1枚の移動（px）|nonTargetAlpha 対象外の敵の不透明度',
    CARD_INSPECTION:'progressStartMs 進捗開始（ms）|openMs 拡大まで（ms）|holdScale 長押し倍率|shadeAlpha 背面の暗さ;progressRadius 半径（px）|progressWidth 線幅（px）|progressColor 進捗色|progressAlpha 不透明度;progressShadow.color 影色|progressShadow.alpha 影の濃さ|progressShadow.spread 広がり|progressShadow.blur ぼかし|progressShadow.offsetX 影の横位置|progressShadow.offsetY 影の縦位置;detailScale 一覧詳細の倍率|detailX 中心X|detailY 中心Y',
    PLAYER_PORTRAIT_FLASH:'damageColor 被ダメージ色|damageCycleDuration 周期（ms）|damageFlashCount 点滅回数;orgasmColor 絶頂時の色|tintRatio 着色時間の割合|maxTintDuration 着色上限（ms）',
    TUTORIAL_TIP_PRESENTATION:'fadeInDuration 暗転（ms）|inputLockDuration 入力禁止（実時間ms）',
    ICON_HUD_LAYOUT:'gap 横の間隔（px）|statusColumns 状態の列数|statusRowGap 行間（px）|enemyStatusSize 敵アイコン（px）',
    RELIC_HUD_LAYOUT:'x 先頭の中心X|y 先頭の中心Y|iconSize サイズ（px）',
    PLAYER_STATUS_HUD_LAYOUT:'x 先頭の中心X|y 先頭の中心Y|iconSize サイズ（px）',
    BATTLE_ENTRANCE:'playerDuration プレイヤー登場（ms）|enemyDuration 敵1体の登場（ms）|nextEnemyProgress 次の敵を出す進捗（0～1）',
    BATTLE_ACTION_TIMING:'minStartIntervalMs 行動開始から次の開始までの最短時間（ms）',
    BLOCK_PRESENTATION:'gainDuration 獲得（ms）|gainSilver 獲得時の銀色|riseCount 上昇光の本数|riseDistance 上昇距離（px）;guardDuration 反射（ms）|guardSilver 防御時の銀色|guardShieldDuration 盾の消失（ms）;breakLeadDuration 破壊まで（ms）|fragmentDuration 破片の飛散（ms）;reflectionStrength 反射の強さ|reflectionWidth 反射帯の幅|reflectionSlant 傾き;shieldFill 盾の色|shieldEdge 縁の色|highlight ハイライト|shieldFillAlpha 盾の不透明度|edgeWidth 線幅（px）|shieldSize 半幅（px）|depth 描画順',
    RIBBON_HUD:'blockTextColor 数値|retainedBlockTextColor 維持時の数値|blockRowHeight 段の高さ|blockRowGap 段間|blockTopOffset 上端補正|shieldOffsetX 盾の横補正;epFlex.frame 外枠の膨張|epFlex.frameContraction 外枠の収縮|epFlex.liquid 内側の変位|epFlex.idleMin 最小振幅|epFlex.idleMax 最大振幅|epFlex.idleSpread 横への伸び|epFlex.idleTempo.slow 低速係数|epFlex.idleTempo.fast 高速係数|epFlex.idleTempo.fastBpm 高速の基準BPM;enemyReleaseDuration 放出の基準（ms）|enemyEjection.streamCount 本数|enemyEjection.streamWidth 太さ|enemyEjection.dropletCount 雫の数|enemyEjection.dropletRadius 雫の半径|enemyEjection.reach 飛距離|enemyEjection.spread 広がり;epResidue.fresh 直後の濃さ|epResidue.faded 2段階目|epResidue.faint 最も薄い濃さ|epResidue.fadeMs 変化時間（ms）|epResidue.dropSpacing 雫の間隔（px）|epResidue.dropFollow 追従率|epResidue.flareChance 裾の広がる割合;epRim.appearMs 出現（ms）|epRim.fallMs 落下（ms）|epRim.outward 外向きの変位（px）|epRim.travel.0 最小移動率|epRim.travel.1 最大移動率|epRim.height.0 最小の高さ|epRim.height.1 最大の高さ;playerDrain.minDuration 最短時間（ms）|playerDrain.fallDistance 落下距離（px）|playerDrain.outletCount 本数|playerDrain.rightBias 右寄りの強さ|playerDrain.delay.0 開始比率・最小|playerDrain.delay.1 開始比率・最大|playerDrain.cycle.0 周期比率・最小|playerDrain.cycle.1 周期比率・最大|playerDrain.radius.0 半径・最小|playerDrain.radius.1 半径・最大|playerDrain.drift.0 横ずれ・最小|playerDrain.drift.1 横ずれ・最大'
};
const captions={
    RIBBON_HUD:['ブロック','快感値バーの動き','敵の放出','液跡と内側の雫','黒枠に残る雫','快感値が溢れるとき'],
    ENEMY_INTENT_TEXT:['見出しと記号（px）','プレイヤーが受ける値（px）','敵自身が受ける値（px）'],
    ENCOUNTER_RULES:['危険度が高い敵ほど選ばれやすくする'],
    ICON_APPEARANCE:['レリックが発動するとき','光の広がり','状態異常の右上表示','レリックのカウンターと報酬','画像がない状態異常','画像がないレリック','代替表示の共通設定'],
    EP_HEART_EFFECT:['1回で飛ぶハート','飛び出す方向と軌道','演出の長さとタイミング'],
    PORTRAIT_IDLE_MOTION:['呼吸','接続・余韻の発生間隔','接続中の動き','絶頂余韻・我慢値'],
    NOVEL_AUTO:['ページを送るまで','文字ごとの換算'],
    CARD_TACTICS_UI:['カードの選択画面','選択・予約の発光','捨て札から手札へ','カード変換'],
    CARD_HOVER:['拡大率 · 小さい順','位置と切り替え','手札が多いとき・自動対象'],
    CARD_INSPECTION:['長押し','進捗リング','影（位置と幅はpx）','山札・捨て札の詳細'],
    PLAYER_PORTRAIT_FLASH:['ダメージ','絶頂の色と共通の点滅設定'],
    BLOCK_PRESENTATION:['獲得','完全防御','破壊','立ち絵の反射','盾と縁取り'],
};
function inputField(o,container,node,key,title,changed,assetNames){
    const wrap=el('label',title,'cv-field'),input=el(assetNames?'select':'input');
    const value=node.value, numeric=typeof value==='number';
    const color=paletteValue(node,key,o.group);
    const output=el('output');
    wrap.append(input);container.append(wrap);
    if(color){
        input.type='color';input.value=color;output.textContent=input.value;wrap.append(output);
    }else if(assetNames){
        for(const item of new Set([value,...assetNames]))input.add(new Option(item,item));
        input.value=value;
    }else{
        if(numeric){
            input.type='number';
            const policy=numericPolicy(key,{declaration:o.group});
            if(o.group==='ENEMY_INTENT_TEXT')input.min=policy.min;
            if(o.group==='ENCOUNTER_RULES'){input.min=policy.min;input.max=policy.max;}
            input.step=policy.integer?1:Math.min(Number(policy.step)||1,10**-(String(value).split('.')[1]?.length??0));
        }
        input.value=value;
    }
    let last=value;
    const read=()=>color&&numeric?parseInt(input.value.slice(1),16):numeric?input.valueAsNumber:input.value;
    const update=()=>{
        const current=read();
        if(numeric&&(!Number.isFinite(current)||(o.group==='ENEMY_INTENT_TEXT'&&current<1)))return false;
        if(o.group==='ENCOUNTER_RULES'&&(current<Number(input.min)||current>Number(input.max)||(key==='maxEnemies'&&!Number.isInteger(current))))return false;
        if(color)output.textContent=input.value;
        if(current!==last){changed(current);o.update();last=current;}return true;
    };
    input.oninput=event=>{if(!event)syncVisualRange(input);return update();};
    if(numeric&&!color&&o.group!=='ENCOUNTER_RULES')bindVisualRange(input,wrap,key,{title,group:o.group});
    input.onchange=()=>{
        if(!update()){input.value=node.value;update();return;}
        o.save(node,read(),wrap,key);
    };
    return wrap;
}
function section(o,title,key){
    const block=el('section'),fields=row();
    if(title)block.append(el('strong',title));
    block.append(fields);o.edit.append(block);
    if(key&&o.entry===key)block.classList.add('studio-attention');
    return fields;
}
function controls(o,title,items){
    const index=o.edit.children.length,fields=section(o,title);
    fields.onfocusin=()=>o.followSection?.(index);
    for(const spec of items.split('|')){
        const [path,...words]=spec.split(' '),name=words.join(' ');
        const keys=path.split('.');let node=o.root,obj=o.config;
        for(const k of keys.slice(0,-1)){node=node.items?.[Number(k)]??child(node,k);obj=obj[k];}
        const key=keys.at(-1),target=node.items?.[Number(key)]??child(node,key);
        if(!target||target.value==null)throw Error(name+' の値を読み取れません。');
        const field=inputField(o,fields,target,node.items?keys.at(-2):key,name,v=>obj[key]=v);
        if(o.entry===keys[0])field.classList.add('studio-attention');
        if(o.group==='RIBBON_HUD')field.addEventListener('focusin',()=>o.showGauge?.(key in o.config.epFlex?key:keys[0]));
    }
}
function appearance(o){
    const c=o.config;
    if(o.group==='CONVERSATION_THEMES'){
        for(const key of Object.keys(c)){
            const node=child(o.root,key);
            const name=child(node,'name')?.args?.[1]?.value??key;
            controls(o,name,['surface 背景','accent アクセント','progressColor 自動送り','ink.quote 台詞','ink.narration 地の文','ink.user あなたの発言','outline 文字の縁'].map(s=>key+'.'+s).join('|'));
        }
    }else{
        const fields=section(o,'初期設定');
        const themes=groupNode(o.model,'CONVERSATION_THEMES');
        inputField(o,fields,child(o.root,'design'),'design','標準の配色',v=>c.design=v,Object.keys(literal(themes)));
        inputField(o,fields,child(o.root,'backgroundOpacity'),'backgroundOpacity','背景の不透明度（0～1）',v=>c.backgroundOpacity=v);
        const check=el('input'),wrap=el('label','デザイン選択ボタンを表示','cv-line');
        check.type='checkbox';check.checked=c.showDesignSelector;
        check.onchange=()=>{c.showDesignSelector=check.checked;o.update();o.write(child(o.root,'showDesignSelector'),()=>String(check.checked));};
        wrap.append(check);fields.append(wrap);
    }
}
function categories(o){
    const names=groupNode(o.model,'CARD_CATEGORY_NAMES'),colors=groupNode(o.model,'CARD_CATEGORY_COLORS');
    const cards=[];
    o.view.append(el('strong','属性ごとの配色と日英名'),el('small','属性の背景色の見本です。不動は補助属性で、固有の背景色を持ちません。'));
    for(const key of new Set([...names.entries,...colors.entries].map(e=>e.key).filter(Boolean))){
        const pair=lineText(child(names,key)),tone=child(colors,key),fields=section(o,key,key);
        const data={ja:pair.ja?.value,en:pair.en?.value,color:tone?.value};
        if(o.group==='CARD_CATEGORY_COLORS'){
            if(tone)inputField(o,fields,tone,key,data.ja||key,v=>data.color=v);
            else fields.append(el('small','専用色なし'));
        }else for(const [lang,label] of [['ja','日本語'],['en','英語']])
            if(pair[lang])inputField(o,fields,pair[lang],lang,label,v=>data[lang]=v);
        const card=el('div','','studio-card');
        o.view.append(card);
        cards.push(()=>{
            card.style.background=data.color==null?'#cad2dc':hex(data.color);
            const c=data.color??0xcad2dc;
            card.style.color=(((c>>16)*299+((c>>8)&255)*587+(c&255)*114)>145000)?'#151d26':'white';
            card.replaceChildren(el('strong',data.ja),el('span',data.en),el('small',key));
        });
    }
    o.handlers.push(()=>cards.forEach(draw=>draw()));
}
function rarities(o){
    const colors=['#ade2ce','#8fbafa','#edbd63'];
    const track=el('div','','studio-track'),list=el('div'),note=el('p');
    o.view.append(el('strong','抽選時の実効割合'),track,list,note,el('small','コモン → アンコモン → レアの順で抽選し、余りはコモンに入ります。報酬候補の不足による代替は含みません。'));
    for(const [key,title] of Object.entries(rarityLabels)){
        const n=child(o.root,key),fields=section(o,title,key);
        if(!n){fields.append(el('small','未設定（0%） · 追加は詳細フォームから'));continue;}
        const label=el('label','抽選値（%）','cv-field'),input=el('input'),bar=el('input');
        input.type='number';bar.type='range';bar.setAttribute('aria-label',title+'（%）');
        for(const el of [input,bar]){el.min=0;el.max=100;el.step=.1;el.value=Number((n.value*100).toFixed(8));
            el.oninput=()=>{if(!Number.isFinite(el.valueAsNumber))return;
                (el===bar?input:bar).value=el.value;o.config[key]=Number((el.valueAsNumber/100).toFixed(12));o.update();};
            el.onchange=()=>{if(!Number.isFinite(el.valueAsNumber)||el.valueAsNumber<0||el.valueAsNumber>100){
                input.value=bar.value=n.value*100;o.config[key]=n.value;o.update();return;}
                o.save(n,o.config[key],label,key);};
        }
        label.append(input);fields.append(label,bar);
    }
    o.handlers.push(()=>{
        const {shares,total}=rewardShares(o.config);
        track.replaceChildren();list.replaceChildren();
        Object.entries(shares).forEach(([key,value],i)=>{
            const segment=el('span'),dot=el('span'),row=el('p','','studio-key');
            segment.style.width=pct(value);dot.style.background=segment.style.background=colors[i];
            track.append(segment);row.append(dot,el('strong',rarityLabels[key]),el('output',pct(value)));list.append(row);
        });
        note.className=Math.abs(total-1)>1e-8?'warning':'';
        note.textContent='入力合計 '+pct(total)+(total<1-1e-8?' ／ 余り '+pct(1-total)+' はコモンへ':total>1+1e-8?' ／ 100%を超えた分は抽選されません':'');
    });
}
async function backgrounds(o){
    const {groups,settings}=await o.api('background-frames');
    if(!o.alive())return;
    const files=groups[0].files.filter(f=>f.startsWith('background/')).map(f=>f.slice(11));
    const canvas=el('canvas','','studio-canvas'),ctx=canvas.getContext('2d'),info=el('output');
    canvas.width=1280;canvas.height=720;
    o.view.append(el('strong','表示範囲の確認'),canvas,info,el('small','イベント戦闘 → ステージ → 標準の順に優先。切り取り位置は「背景・スチル」で調整できます。'));
    let selected,version=0;
    function slot(node,key,label,scope){
        let file=node.value;
        const preview=()=>{
            const token=++version,image=new Image(),path='background/'+file,setting=frameSetting(settings,path,scope);
            info.textContent=label+' · '+file+' · '+(setting.mode==='crop'?'切り取り '+setting.position+'%':'変形合わせ');
            ctx.clearRect(0,0,1280,720);
            image.onload=()=>{if(o.alive()&&token===version)drawBackground(ctx,image,setting,0,0,1280,720);};
            image.onerror=()=>{if(token===version)info.textContent='読み込めません · '+file;};
            image.src='/asset?name='+encodeURIComponent(path);
        };
        const fields=section(o,label,key);
        const field=inputField(o,fields,node,key,'背景画像',v=>{file=v;preview();},files);
        field.querySelector('select').onfocus=preview;
        const button=el('button','表示');button.onclick=preview;fields.append(button);
        if(!selected||o.entry===(scope.startsWith('stage:')?'stages':scope?'events':'fallback'))selected=preview;
    }
    slot(child(o.root,'fallback'),'fallback','標準','');
    for(const [key,title,scope] of [['stages','ステージ','stage:'],['events','イベント戦闘','battle:']])
        for(const e of child(o.root,key).entries)slot(e.node,e.key,title+' · '+e.key,scope+e.key);
    selected();
}
function orders(o){
    for(const e of child(o.root,'enemyOrder').entries){
        const fields=section(o,e.key+'体の登場順 · 左端が1番','enemyOrder');
        const order=literal(e.node);let from;
        const move=(a,b)=>{
            if(!Number.isInteger(a))return;
            if(a===b){from=undefined;fields.children[a].classList.remove('primary');return;}
            entranceState.count=order.length;
            const values=reorder(order,a,b);
            o.write(e.node,()=>{let s=e.node.source;
                for(let i=values.length-1;i>=0;i--){
                    const n=e.node.items[i];s=s.slice(0,n.start-e.node.start)+values[i]+s.slice(n.end-e.node.start);
                }
                return s;
            });
        };
        fields.classList.add('studio-order');
        order.forEach((id,i)=>{
            const b=el('button',String(id+1)+'番');b.draggable=true;
            b.ondragstart=ev=>{from=i;ev.dataTransfer.setData('text/plain',String(i));};
            b.ondragend=()=>{from=undefined;};b.ondragover=ev=>ev.preventDefault();
            b.ondrop=ev=>{ev.preventDefault();move(from,i);};
            b.onclick=()=>{if(from===undefined){from=i;b.classList.add('primary');}else move(from,i);};
            fields.append(b);
        });
    }
}
export async function presentationStudio(o){
    const {group,edit,view}=o;
    view.append(el('strong',studioTitles[group]));
    if(group==='REWARD_RARITY_DROP_RATES')rarities(o);
    else if(group.startsWith('CARD_CATEGORY_'))categories(o);
    else if(group==='BATTLE_BACKGROUNDS')await backgrounds(o);
    else{
        if(group==='RIBBON_HUD'){
            for(const [key,label] of Object.entries({hpColors:'HP',lowHpColors:'HPが1/3未満',epColors:'快感値',reserveColors:'快感値下限',blockColors:'ブロック',retainedBlockColors:'維持するブロック'})){
                controls(o,label,o.config[key].map((_,i)=>key+'.'+i+' '+(['暗部','基色','光沢'][i]??(i+1))).join('|'));
            }
        }
        if(group.startsWith("CONVERSATION_"))appearance(o);
        else labels[group].split(';').forEach((items,i)=>controls(o,captions[group]?.[i]||'',items));
        if(group==='RIBBON_HUD'){
            controls(o,'描画と名前の位置','resolution 内部解像度（倍）|fps 更新頻度（fps）|nameGap 名前の下（px）');
            controls(o,'ブロックが壊れるとき','blockDuration 残量の変化（ms）|blockBreakDuration 盾の破片（ms）');
            controls(o,'待機と上限到達','epFlex.idleVariation 拍ごとの減衰率|epFlex.rise 上昇時の収縮|epFlex.tremor 震えの強さ|epFlex.tremorPeriod 震えの周期（ms）|epFlex.flashDip 点滅時の収縮|epFlex.resetDuration 戻る時間（ms）');
            controls(o,'敵の放出時の収縮','epFlex.firstEjection 1回目|epFlex.betweenEjections 合間');
            pulseEditor(o);
            const relics=section(o,'ブロック維持色に切り替えるレリック','retainedBlockRelicIds');
            relics.append(o.detail(child(o.root,'retainedBlockRelicIds'),'retainedBlockRelicIds'));
        }
        if(group==='BATTLE_ENTRANCE'){
            edit.append(el('small','番号をドラッグ、または移動元・移動先の順にクリック。未指定の人数は左から登場します。'));
            orders(o);
        }
        const {stage}=await import('./presentation-stage.js');
        if(o.alive())await stage(o,entranceState);
    }
    if(!o.alive())return;
    edit.append(el('small','項目の追加や一覧にない詳細設定は上の「詳細フォーム」から編集できます。'));
    edit.querySelector('.studio-attention')?.scrollIntoView({block:'nearest'});
    o.update();
}

function pulseEditor(o){
    const {enemyPulses:pulses}=o.config;
    const node=child(o.root,'enemyPulses');
    const section=el('section');
    section.append(el('strong','敵の放出タイミング'),el('p','横棒で区間を移動し、両端のつまみで長さを調整。前後の端に吸着します（Alt で解除）。数値は全体を1とした位置です。初回の開始前はゲームでも省略されます。','hint'));
    const issue=el('small');
    section.append(issue);
    if(o.entry==='enemyPulses')section.classList.add('studio-attention');
    o.edit.append(section);
    pulses.forEach((p,i)=>{
        const line=el('div','','studio-fields'),title=el('p'),track=el('div','','pulse-track'),bar=el('span');
        track.append(bar);section.append(title,track,line);
        const targets=()=>[0,1,...pulses.flatMap((other,k)=>k===i?[]:[other.start,other.end])].map(at=>({at:Math.round(at*100)}));
        const controls={};
        dragTime(bar,track,()=>{
            const origin=Math.round(p.start*100),end=Math.round(p.end*100),length=end-origin;
            const [min]=pulseBounds(pulses,i,'start'),[,max]=pulseBounds(pulses,i,'end');
            if(length<1||max-min<length/100-1e-8)return;
            const paint=(ms,hit)=>{
                for(const [key,v] of [['start',ms],['end',ms+length]]){
                    controls[key].value=v/100;controls[key].oninput();
                }
                bar.classList.toggle('snapped',!!hit);
            };
            return {origin,offsets:[0,length],scale:100,min:Math.round(min*100),max:Math.round(max*100)-length,
                targets:targets(),preview:paint,reset:()=>paint(origin),
                save:start=>o.write(node.items[i],()=>patchFields(node.items[i],{start:start/100,end:(start+length)/100}))};
        });
        for(const [key,name] of [['start','開始'],['end','終了'],['remaining','放出後の残量']]){
            const input=inputField(o,line,child(node.items[i],key),key,name,v=>p[key]=v).querySelector('input');
            if(key==='remaining')continue;
            controls[key]=input;
            const thumb=el('button',key==='start'?'◀':'▶');
            thumb.setAttribute('aria-label',(i+1)+'回目の'+name);
            track.append(thumb);
            const set=value=>{
                const [a,b]=pulseBounds(pulses,i,key);
                if(a>b)return;
                input.value=Math.max(a,Math.min(b,Math.round(value*100)/100));input.oninput();
            };
            let drag;
            thumb.onpointerdown=e=>{
                if(e.button!==0)return;
                const bounds=track.getBoundingClientRect();
                drag={id:e.pointerId,origin:p[key],width:bounds.width,x:e.clientX};
                thumb.setPointerCapture(e.pointerId);
            };
            thumb.onpointermove=e=>{
                if(drag?.id!==e.pointerId)return;
                const raw=(drag.origin+(e.clientX-drag.x)/drag.width)*100;
                const {start,hit}=snappedStart(raw,[0],targets(),e.altKey?-1:800/drag.width);
                bar.classList.toggle('snapped',!!hit);set(start/100);
            };
            thumb.onpointercancel=()=>{bar.classList.remove('snapped');if(drag){input.value=drag.origin;drag=undefined;input.oninput();}};
            thumb.onpointerup=e=>{
                if(drag?.id!==e.pointerId)return;
                bar.classList.remove('snapped');if(drag.origin!==p[key])input.onchange();
                drag=undefined;
            };
            thumb.onlostpointercapture=thumb.onpointercancel;
            thumb.onkeydown=e=>{
                if(!['ArrowRight','ArrowLeft'].includes(e.key))return;
                e.preventDefault();set(p[key]+(e.key==='ArrowLeft'?-.01:.01));input.onchange();
            };
            o.handlers.push(()=>thumb.style.left=pct(p[key]));
        }
        o.handlers.push(()=>{
            const ms=n=>Math.round((n-pulses[0].start)*o.config.enemyReleaseDuration);
            title.textContent=(i+1)+'回目　'+ms(p.start)+' ～ '+ms(p.end)+' ms　残量 '+pct(p.remaining);
            bar.style.left=pct(p.start);bar.style.width=pct(Math.max(0,p.end-p.start));
        });
    });
    o.handlers.push(()=>{
        const bad=pulses.some((p,i)=>p.start<(pulses[i-1]?.end??0)||p.start>=p.end||p.end>1||p.remaining<0||p.remaining>=(pulses[i-1]?.remaining??1));
        issue.textContent=bad||pulses.at(-1)?.remaining!==0?'前後が重ならない順で残量を減らし、最後を0にしてください。':'';
        issue.className=issue.textContent?'warning':'';
    });
}
