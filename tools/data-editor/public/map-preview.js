import {stageMaps} from '/shared/graph.mjs';
import {snapshot} from '/shared/projection.mjs';
import {encounters} from '/shared/forecast.mjs';
import {idlePlayer} from '/shared/walker.mjs';
import {layout,mountLandscape,setFocus,transition} from '/shared/stage.mjs';
import {mapData,encounterData} from './map-fields.js';

let lastKind='card';
function installFeedback(root,canvas,nav,hint,read,element,button,trapId){
  let mode=lastKind;
  const ep=element('input'),epLabel=element('label','開始時のEP '),epValue=element('span');
  const tired=element('input'),tiredLabel=element('label','絶頂余韻中 ');
  tired.type='checkbox';tiredLabel.append(tired);tired.onchange=()=>play();
  const sound=element('input'),soundLabel=element('label','頭タッチの声 ');
  sound.type='checkbox';soundLabel.append(sound);sound.onchange=()=>play();
  const tile=element('input'),zoom=element('input');
  tile.type=zoom.type='checkbox';
  ep.type='range';ep.min='0';ep.max='100';ep.value='90';
  const tileLabel=element('label','罠マス '),zoomLabel=element('label','拡大 ');
  tileLabel.append(tile);zoomLabel.append(zoom);
  epLabel.append(ep,epValue);
  ep.oninput=()=>epValue.textContent=ep.value+'%';
  ep.oninput();
  tile.onchange=zoom.onchange=ep.onchange=()=>play();
  const controls=element('div'),bar=element('div'),msg=element('span');
  const depart=button('次のマスへ',()=>{
    depart.disabled=true;
    frame.contentWindow.postMessage({type:'depart'},location.origin);
  });
  depart.hidden=true;
  const stageControls=root.firstElementChild;
  const frame=element('iframe'),count=element('select'),amount=element('label','削除枚数 ');
  const choices={card:'カード獲得',relic:'レリック獲得',remove:'カード削除',heal:'HP回復',full:'HP満タン',
    sleep:'休む',calm:'鎮める・3姿勢',purge:'掻き出す → 座る',pant:'余韻待機',
    poke:'つつき抽選',step:'踏みとどまる',balance:'片足でバランス',weak:'解放後の歩き',status:'状態付与',peak:'快感値・点滅',fade:'戦闘へ暗転',walk:'移動・ぼかし'};
  const buttons={};
  const reset=root.refresh;
  let ready=false,timer,previous=read().MAP_DISPLAY;
  let trap=trapId?read().MAP_TRAPS[trapId]:undefined;
  const loading=setTimeout(()=>{
    if(!ready)msg.textContent='読み込めません。編集ツールを再起動し、このページを開き直してください。';
  },30000);
  canvas.classList.add('motion-stage');
  frame.title='マップ演出の再生';
  controls.className='motion-options';
  function play(){
    clearTimeout(timer);
    const walk=mode==='walk';
    const display=previous;
    for(const [key,b] of Object.entries(buttons))b.setAttribute('aria-pressed',String(key===mode));
    if(trapId){
      depart.hidden=!tile.checked||trap?.animation==='none';
      depart.disabled=true;
      epLabel.hidden=!trap?.effect?.ep;
      if(!ready){msg.textContent='演出を読み込み中…';return;}
      if(!trap?.effect){msg.textContent='罠の効果を設定してください。';return;}
      const type=({mist:'咳き込んでから腕を下ろします。',pool:'中央で媚薬状態を付与します。',
        vine:'磔の間に快感値を受けます。絶頂が続く間は落下を待ちます。',none:'効果だけを適用します。'})[trap.animation];
      hint.textContent=type+(depart.hidden?' 「罠マス」を外すと道中で発動します。':' 到着後「次のマスへ」で待機姿勢から出発します。')+'開始時のEPと拡大はプレビュー専用で、ボイスは省略します。';
      msg.textContent=trap.name?.ja??trapId;
      frame.contentWindow.postMessage({type:'play',kind:'trap',display,trap,tile:tile.checked,zoom:zoom.checked,
        startEp:Number(ep.value),cellBedX:read().MAP_STAGES[stage]?.cellBedX,theme:read().MAP_STAGES[stage]?.theme??'cave'},location.origin);
      return;
    }
    const pose=['sleep','calm','purge','pant','poke','step','balance','weak'].includes(mode);
    amount.hidden=mode!=='remove';
    zoomLabel.hidden=!pose;
    epLabel.hidden=!['calm','purge','weak'].includes(mode);
    tiredLabel.hidden=soundLabel.hidden=!['poke','step','balance'].includes(mode);
    stageControls.style.display=nav.style.display=walk?'':'none';
    frame.hidden=walk;
    hint.textContent=walk?'行き先にカーソルを合わせてぼかしを確認し、クリックで移動します。':
      '本体の描画処理を使用。数値の変更で自動再生します。音声とボイス待ちは省略します。';
    if(walk){reset(previous);msg.textContent='';return;}
    if(!ready){msg.textContent='演出を読み込み中…';return;}
    const trapData=mode==='weak'?Object.values(read().MAP_TRAPS).find(t=>t.animation==='vine'):undefined;
    if(mode==='weak'&&!trapData){msg.textContent='触手の罠が未登録です。';return;}
    frame.contentWindow.postMessage({type:'play',kind:mode,display,count:Number(count.value),trap:trapData,
      zoom:zoom.checked,voice:sound.checked,tired:tired.checked,startEp:Number(ep.value),cellBedX:read().MAP_STAGES[stage]?.cellBedX,theme:read().MAP_STAGES[stage]?.theme??'cave'},location.origin);
    if(pose){
      msg.textContent=choices[mode];
      hint.textContent=({calm:'膝立ち → 座り込み → 深くしゃがむ。実際の再選択には状態条件があります。',
        purge:'深くしゃがんだまま快感値を受け、引き抜きの選択までに座ります。',
        pant:'絶頂余韻がある時の通常マスでの待機です。',weak:'触手の道を通り、立ち上がった後の歩きまで再生します。',
        sleep:'丸まって眠り、回復後に立ち上がります。'})[mode]??
        '抽選は設定した確率、個別のボタンは動きを固定して再生します。「絶頂余韻中」では反応後に両手を膝に戻します。声も選んだ状態で試聴できます。';
      if(!epLabel.hidden)hint.textContent+=' 開始時のEPはプレビュー専用。ボイス待ちは省略します。';
      return;
    }
    const duration=({card:display.rewardHoldMs+display.rewardFlightMs,relic:display.rewardHoldMs+display.rewardFlightMs,
      remove:display.removeHoldMs+display.removeVanishMs,peak:display.epRiseMs+8*display.flashMs,fade:display.fadeMs})[mode]??display.changeMs;
    msg.textContent=(mode==='remove'?'1枚目 ':'')+(duration/1000).toFixed(2)+' 秒'+(mode==='remove'&&display.removeVanishMs?' ＋ 残光':'');
  }
  if(trapId){
    stageControls.style.display=nav.style.display='none';
    controls.append(tileLabel,zoomLabel,epLabel);
  }else for(const [key,name] of Object.entries(choices)){
    const b=buttons[key]=button(name,()=>{mode=lastKind=key;play();});
    controls.append(b);
  }
  const max=Math.min(24,Math.max(1,read().MAP_REST.removeCards));
  for(let i=1;i<=max;i++)count.add(new Option(i+' 枚',i));
  count.value=String(Math.min(2,max));count.onchange=play;
  amount.append(count);
  amount.hidden=!!trapId;
  if(!trapId){zoom.checked=true;ep.value='30';ep.oninput();controls.append(zoomLabel,epLabel,tiredLabel,soundLabel);}
  bar.append(button('↻ 再生',play),depart,amount,msg);
  root.prepend(controls);canvas.after(bar);
  const receive=e=>{
    if(e.source!==frame.contentWindow||e.origin!==location.origin)return;
    if(e.data?.type==='ready'){clearTimeout(loading);ready=true;play();}
    if(e.data?.type==='waiting')depart.disabled=false;
    if(e.data?.type==='failed')msg.textContent='再生エラー　'+e.data.message;
  };
  window.addEventListener('message',receive);
  const observer=new MutationObserver(()=>{
    if(!root.isConnected){
      clearTimeout(loading);clearTimeout(timer);window.removeEventListener('message',receive);observer.disconnect();
    }
  });
  observer.observe(document.querySelector('#form'),{childList:true,subtree:true});
  frame.src='/map-motion/';canvas.append(frame);
  function update(next){
    const key=Object.keys(next).find(k=>next[k]!==previous[k]);
    previous=next;
    if(!key)return;
    const group=key==='weakWalkPercent'?['weak']:key==='pokeStepPercent'?['poke']:
      key==='pokeSpeed'?['poke','step','balance']:key.startsWith('rest')?
      ['calm','purge',...(['restEnterMs','restExitMs'].includes(key)?['sleep','pant']:[])]:key.startsWith('reward')?['card','relic']:key.startsWith('remove')?['remove']:
      key==='changeMs'?['heal','sleep','status','full']:key==='flashMs'||key==='epRiseMs'?['peak','calm','purge','weak']:
      key==='fadeMs'?['fade']:['walk'];
    if(!group.includes(mode))mode=lastKind=group[0];
    clearTimeout(timer);timer=setTimeout(play,130);
  }
  if(trapId){
    const preview=next=>{
      if(JSON.stringify(trap)===JSON.stringify(next))return;
      trap=next;
      clearTimeout(timer);timer=setTimeout(play,140);
    };
    root.refresh=()=>preview(read().MAP_TRAPS[trapId]);
    root.parentElement.addEventListener('input',e=>{
      if(root.contains(e.target)||e.target.type!=='number')return;
      const key=e.target.getAttribute('aria-label'),value=e.target.valueAsNumber;
      if(!Number.isFinite(value)||value<0||value>5000)return;
      if(Object.hasOwn(trap,key))preview({...trap,[key]:value});
      else if(Object.hasOwn(trap.effect,key)&&value<=100)preview({...trap,effect:{...trap.effect,[key]:value}});
    });
    play();
    return;
  }
  root.refresh=()=>update(read().MAP_DISPLAY);
  root.parentElement.addEventListener('input',e=>{
    const key=e.target.getAttribute('aria-label');
    if(e.target.type==='number'&&Object.hasOwn(previous,key)){
      const value=e.target.valueAsNumber;
      update({...previous,[key]:Number.isFinite(value)?value:read().MAP_DISPLAY[key]});
    }
  });
  play();
}
let seed='140',stage='1';
export async function mapPreview(root,model,group,entry,readEnemies){
  const element=(tag,text='')=>{const el=document.createElement(tag);el.textContent=text;return el;};
  const button=(text,action)=>{const el=element('button',text);el.type='button';el.onclick=action;return el;};
  root.className='map-lab';
  const controls=element('div'),info=element('p'),nav=element('div'),canvas=element('div');
  const select=element('select'),input=element('input');
  input.value=seed;input.style.width='95px';input.onchange=()=>{seed=input.value;reset();};
  const hint=element('p','行き先で移動。戦闘は勝利扱いで、イベント・罠・休憩の効果は省略します。表示距離は −1 で無制限、0 で現在地のみ。隣の道は常に表示します。');
  controls.append(select,element('span','シード'),input,button('再生成',()=>{seed=input.value=String(Math.floor(Math.random()*1e6));reset();}),button('出発点へ',()=>reset()));
  const shortcuts=element('div');
  root.append(controls,shortcuts,canvas,info,nav,hint);
  if(group==='MAP_TRAPS'&&entry){
    installFeedback(root,canvas,nav,hint,()=>mapData(model),element,button,entry);
    return;
  }
  const game=encounterData(await readEnemies());
  let maps,s,c,run,plan,data,svg,stopIdle,parents=[];
  const cleanup=new MutationObserver(()=>{
    if(!root.isConnected||!canvas.isConnected){
      stopIdle?.();cleanup.disconnect();
    }
  });
  cleanup.observe(document.querySelector('#form'),{childList:true,subtree:true});
  if(group==='MAP_STAGES'&&entry)stage=entry;
  const here=()=>maps[s.key].nodes[s.path.at(-1)];
  const take=()=>layout(c.sides[s.key]?.theme??c.theme,snapshot(run,c,false,data.MAP_CUES));
  select.onchange=()=>{stage=select.value;reset();};
  function reset(preview,focusSide){
    if(!root.isConnected)return;
    stopIdle?.();
    if(svg)svg.cancelled=true;
    nav.replaceChildren();canvas.querySelector('svg')?.remove();
    try{
      data=mapData(model);
      if(preview)data.MAP_DISPLAY=preview;
      select.replaceChildren();
      for(const [key,st] of Object.entries(data.MAP_STAGES))select.add(new Option(key+'  '+st.name.ja,key));
      if(!data.MAP_STAGES[stage])stage=select.value;
      select.value=stage;
      const st=data.MAP_STAGES[stage];
      if(!(st.depth>=4&&st.depth<=60&&st.length>=2&&st.length<=30&&st.forks>=1&&st.forks<=3&&st.width>=1&&st.width<=8&&st.entrances>=0&&st.entrances<=30))throw Error('深度・幅・分岐数・入口数を確認してください。');
      const labels=table=>Object.fromEntries(Object.entries(table).map(([id,v])=>[id,{...v,name:v.name.ja}]));
      c={...st,sides:labels(data.MAP_SIDES),traps:labels(Object.fromEntries(st.trapPool.map(id=>[id,data.MAP_TRAPS[id]])))};
      shortcuts.replaceChildren();
      if(group!=='MAP_DISPLAY'&&st.entrances){
        shortcuts.append(element('span','入口へ移動（確認用に指定の脇道だけを生成）'));
        for(const key of st.sidePool)shortcuts.append(button(c.sides[key].name,()=>reset(undefined,key)));
      }
      if(focusSide)c={...c,entrances:1,sidePool:[focusSide],rareSide:undefined};
      maps=stageMaps(c,seed,data.MAP_EVENTS);
      s={key:'main',path:['0-0'],phase:'move',visited:{},log:[]};
      if(focusSide){
        let n=Object.values(maps.main.nodes).find(t=>t.gate===focusSide);
        s.path=[n.id];
        while(n.parents.length){n=maps.main.nodes[n.parents[0]];s.path.unshift(n.id);}
      }
      run={maps,s,here,guaranteed:(n)=>roll.guaranteed(n)};
      let roll;
      const refresh=()=>roll=encounters(maps,s,{...game,stage:Number(stage),boss:c.boss,sideBoss:c.sideBoss,sides:c.sides});
      run.refresh=refresh;run.roll=n=>roll.opponents(n);
      refresh();
      svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      svg.setAttribute('viewBox','0 0 1280 720');
      svg.style.setProperty('--route-blur',data.MAP_DISPLAY.defocus+'px');
      svg.mapImages={walker:'/map-steps.webp',atlas:'/map-cave.png'};
      canvas.append(svg);
      show();
      stopIdle=idlePlayer(svg,()=>svg.hidden||!nav.childElementCount);
    }catch(error){info.textContent=error.message;}
  }
  function show(preserve=false){
    const n=here(),g=maps[s.key];
    run.refresh();
    plan=take();
    if(!preserve)mountLandscape(svg,plan);
    svg.displayed=plan.view;
    setFocus(svg.querySelector('.world'),plan,null,data.MAP_DISPLAY.defocus);
    info.textContent=[g.side?c.sides[g.side].name:c.name.ja,'深度 '+n.d+' / '+g.depth,plan.view.byId[n.id].name,
      n.event?data.MAP_EVENTS[n.event].name.ja:'',n.kind==='battle'?s.previous.ids.join(' + '):n.kind==='boss'?run.roll(n).join(' + '):''].filter(Boolean).join(' ・ ');
    const zone=data.MAP_SIDES[n.gate??g.side];
    if(zone){
      const odds=zone.rewardRates;
      info.textContent+='　'+zone.description.ja+'　'+zone.goal.ja+
        (odds?'　コモン '+odds.common+'% ／ アンコモン '+odds.uncommon+'% ／ レア '+odds.rare+'%':'');
    }
    if(n.event){
      const e=data.MAP_EVENTS[n.event];
      info.textContent+='　'+(e.prompt?.ja??'')+'　'+e.choices.map(o=>o.name.ja+
        (o.team?' → '+o.team.join(' + '):o.chooseCard?' → '+o.chooseCard.count+'枚から1枚':'')).join(' ／ ');
    }
    nav.replaceChildren();
    if(n.gate&&!s.visited[n.id]){
      nav.append(button(c.sides[n.gate].name+'に入る',()=>{s.visited[n.id]=true;parents=s.path;s.key=n.gate;s.path=['0-0'];show();}),
        button('見送る',()=>{s.visited[n.id]=true;show();}));
      return;
    }
    if(g.side)nav.append(button(n.edges.length?'敗北帰還':'入口へ戻る',()=>{s.key='main';s.path=parents;show();}));
    for(const t of plan.view.options){
      const b=button([t.name,t.side,t.road,t.trap].filter(Boolean).join(' ・ '),()=>{
        nav.replaceChildren();
        s.path.push(t.id);
        if(here().kind==='battle')s.previous={ids:run.roll(here()),threat:here().threat};
        run.refresh();
        transition(svg,plan,take(),t.id,Math.max(.1,data.MAP_DISPLAY.walkSpeed),data.MAP_DISPLAY.defocus,()=>show(true));
      });
      const focus=id=>setFocus(svg.querySelector('.world'),plan,id,data.MAP_DISPLAY.defocus);
      b.onmouseenter=()=>focus(t.id);b.onmouseleave=()=>focus(null);
      nav.append(b);
    }
  }
  root.refresh=reset;
  reset();
  if(group==='MAP_DISPLAY'&&svg)installFeedback(root,canvas,nav,hint,()=>mapData(model),element,button);
}
