import {encounterPool,formationKey} from '/shared/encounter.js';
import {child,lineText} from './conversation-fields.js';
import {literal,spriteValues} from './sprite-values.js';
import {el,button,picture,text,box} from './presentation-canvas.js';
import {drawFrame} from './enemy-stage.js';

export async function encounterStage({o,ctx,controls,background,restart}){
    const actors=await o.readModel('enemySprites');
    const sprites=actors.declarations.find(d=>d.name==='ENEMY_SPRITES').node;
    const definitions=new Map(o.model.declarations.map(d=>[d.name,d.node]));
    const enemies=definitions.get('ENEMY_DEFINITIONS').entries.filter(e=>e.key).map(({key:id,node})=>{
        const base=definitions.get(node.kind==='expression'?node.source:node.entries?.find(e=>!e.key)?.node.source);
        const get=key=>child(node,key)??child(base,key);
        const sprite=spriteValues(child(sprites,get('sprite')?.value??id),actors);
        return {id,name:lineText(get('name')).ja?.value??id,sprite,threat:get('threat')?.value,
            isGiant:get('isGiant')?.value,stages:literal(get('stages'))??[]};
    });
    const stages=[...new Set(enemies.flatMap(e=>e.stages))].sort((a,b)=>a-b);
    const state=el('div','','encounter-stats'),log=el('small');
    const stage=el('select'),threat=el('input');
    for(const value of stages)stage.add(new Option('ステージ '+value,value));
    stage.value=stages[0];stage.setAttribute('aria-label','ステージ');
    threat.type='number';threat.min=1;threat.step=1;threat.value=5;
    threat.style.width='78px';
    const label=el('label','危険度 ','cv-line');label.append(threat);
    const reroll=button('再抽選',roll);reroll.className='primary';
    controls.append(stage,label,reroll,button('履歴をリセット',reset));
    o.view.append(log);
    o.edit.append(el('small','敵別の危険度・出現ステージは敵の基本設定で変更します。指数0で均等、1で比例、2で2乗。巨大な敵は単独で出現します。'),state);
    let current=[],lastKey,history=[],n=0;
    function teamName(team){
        const names=new Map();
        for(const e of team)names.set(e.name,(names.get(e.name)??0)+1);
        return Array.from(names,([name,count])=>name+(count>1?' ×'+count:'')).join(' ＋ ');
    }
    const pool=()=>encounterPool(enemies,Number(stage.value),Number(threat.value),o.config,
        current.length?{ids:current.map(e=>e.id),threat:Number(threat.value)}:undefined);
    function report(){
        const {outcomes,candidates}=pool(),groups=new Map();
        for(const {team,key,chance} of outcomes()){
            if(!groups.has(key))groups.set(key,{name:teamName(team),chance:0});
            groups.get(key).chance+=chance;
        }
        const only=groups.has(formationKey(current.map(e=>e.id)));
        state.replaceChildren(el('strong','1体目の抽選に使う重み'));
        for(const {enemy,weight} of candidates){
            const row=el('div','','cv-line');
            row.append(el('strong',enemy.name),el('small','危険度 '+enemy.threat),el('output','重み '+Number(weight.toFixed(2))));
            state.append(row);
        }
        state.append(el('strong','次の編成の確率（順不同）'));
        if(only)state.append(el('small','他の編成がないため同じ組み合わせを許可します。'));
        else if(n)state.append(el('small','直前の組み合わせを除いて計算しています。'));
        for(const {name,chance} of [...groups.values()].sort((a,b)=>b.chance-a.chance)){
            const row=el('div','','cv-line'),bar=el('progress');
            bar.max=1;bar.value=chance;
            row.append(el('strong',name),el('output',(chance*100).toFixed(2)+'%'),bar);state.append(row);
        }
        if(!groups.size)state.append(el('p','候補なし。本体は下級兵1体で代替します。'));
        reroll.disabled=!groups.size;
        log.textContent='抽選 '+n+' 回　'+history.join(' ← ');
    }
    function roll(){
        current=pool().roll(Math.random);
        if(current.length){
            n++;history.unshift(teamName(current));history.length=Math.min(5,n);
            for(const e of current)if(e.sprite.source&&!e.loaded){
                e.loaded=true;
                picture(e.sprite.source).then(img=>{if(o.alive()){e.image=img;o.update();}});
            }
        }
        report();restart();
    }
    function reset(){
        current=[];n=0;history=[];lastKey=JSON.stringify(o.config);roll();
    }
    stage.onchange=()=>{
        threat.value=Math.max(1,...enemies.filter(e=>e.stages.includes(Number(stage.value))).map(e=>e.threat));reset();
    };
    threat.onchange=()=>{threat.value=Math.max(1,Math.floor(Number(threat.value)||1));reset();};
    o.handlers.push(()=>{if(lastKey!==JSON.stringify(o.config))reset();});
    reset();
    return {duration:()=>1920,draw(t){
        background();
        text(ctx,'危険度 '+threat.value+'   ／   '+current.length+'体',640,84,32);
        if(!current.length)text(ctx,'この危険度の候補がありません',640,350,30);
        current.forEach((e,i)=>{
            const x=910+(i-(current.length-1)/2)*220,y=e.isGiant?446:395+i%2*44;
            const h=e.sprite.displayHeight??160;
            if(e.image)drawFrame(ctx,e.sprite,e.image,x,y-h/2,t,1);
            else box(ctx,x-55,y-110,110,110,'#59758a');
            text(ctx,e.name,x,y+31,21);
            text(ctx,'危険度 '+e.threat,x,y+64,20,'#aedbed');
        });
        return '再抽選で次の戦闘へ。設定変更時は抽選履歴をリセットします。再生ボタンでは編成を固定して動きだけを確認できます。';
    }};
}
