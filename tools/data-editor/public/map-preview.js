import {stageMaps} from '/shared/graph.mjs';
import {snapshot} from '/shared/projection.mjs';
import {encounters} from '/shared/forecast.mjs';
import {layout,mountLandscape,setFocus,transition} from '/shared/stage.mjs';
import {mapData,encounterData} from './map-fields.js';

let lastKind='card';
function installFeedback(root,canvas,nav,hint,read,element,button){
  const controls=element('div'),bar=element('div'),msg=element('span');
  const stageControls=root.firstElementChild;
  const frame=element('iframe'),count=element('select'),amount=element('label','削除枚数 ');
  const choices={card:'カード獲得',relic:'レリック獲得',remove:'カード削除',heal:'HP回復',full:'HP満タン',
    sleep:'休む',status:'状態付与',peak:'快感値・点滅',fade:'戦闘へ暗転',walk:'移動・ぼかし'};
  const buttons={};
  const reset=root.refresh;
  let ready=false,timer,previous=read().MAP_DISPLAY;
  const loading=setTimeout(()=>{
    if(!ready)msg.textContent='読み込めません。編集ツールを再起動し、このページを開き直してください。';
  },30000);
  canvas.classList.add('motion-stage');
  frame.title='マップ演出の再生';
  controls.className='motion-options';
  function play(){
    clearTimeout(timer);
    const walk=lastKind==='walk';
    const display=previous;
    for(const [key,b] of Object.entries(buttons))b.setAttribute('aria-pressed',String(key===lastKind));
    amount.hidden=lastKind!=='remove';
    stageControls.style.display=nav.style.display=walk?'':'none';
    frame.hidden=walk;
    hint.textContent=walk?'行き先にカーソルを合わせてぼかしを確認し、クリックで移動します。':
      '本体の描画処理を使用。数値の変更で自動再生します。音声とボイス待ちは省略します。';
    if(walk){reset(previous);msg.textContent='';return;}
    if(!ready){msg.textContent='演出を読み込み中…';return;}
    frame.contentWindow.postMessage({type:'play',kind:lastKind,display,count:Number(count.value)},location.origin);
    const duration=({card:display.rewardHoldMs+display.rewardFlightMs,relic:display.rewardHoldMs+display.rewardFlightMs,
      remove:display.removeHoldMs+display.removeVanishMs,peak:display.epRiseMs+8*display.flashMs,fade:display.fadeMs})[lastKind]??display.changeMs;
    msg.textContent=(lastKind==='remove'?'1枚目 ':'')+(duration/1000).toFixed(2)+' 秒'+(lastKind==='remove'&&display.removeVanishMs?' ＋ 残光':'');
  }
  for(const [key,name] of Object.entries(choices)){
    const b=buttons[key]=button(name,()=>{lastKind=key;play();});
    controls.append(b);
  }
  const max=Math.min(24,Math.max(1,read().MAP_REST.removeCards));
  for(let i=1;i<=max;i++)count.add(new Option(i+' 枚',i));
  count.value=String(Math.min(2,max));count.onchange=play;
  amount.append(count);
  bar.append(button('↻ 再生',play),amount,msg);
  root.prepend(controls);canvas.after(bar);
  const receive=e=>{
    if(e.source!==frame.contentWindow||e.origin!==location.origin)return;
    if(e.data?.type==='ready'){clearTimeout(loading);ready=true;play();}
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
    const group=key.startsWith('reward')?['card','relic']:key.startsWith('remove')?['remove']:
      key==='changeMs'?['heal','sleep','status','full']:key==='flashMs'||key==='epRiseMs'?['peak']:
      key==='fadeMs'?['fade']:['walk'];
    if(!group.includes(lastKind))lastKind=group[0];
    clearTimeout(timer);timer=setTimeout(play,130);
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
  root.append(controls,canvas,info,nav,hint);
  const game=encounterData(await readEnemies());
  let maps,s,c,run,plan,data,svg,parents=[];
  if(group==='MAP_STAGES'&&entry)stage=entry;
  const here=()=>maps[s.key].nodes[s.path.at(-1)];
  const take=()=>layout(c.theme,snapshot(run,c,false,data.MAP_CUES));
  select.onchange=()=>{stage=select.value;reset();};
  function reset(preview){
    if(!root.isConnected)return;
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
      maps=stageMaps(c,seed,data.MAP_EVENTS);
      s={key:'main',path:['0-0'],phase:'move',visited:{},log:[]};
      run={maps,s,here,guaranteed:(n)=>roll.guaranteed(n)};
      let roll;
      const refresh=()=>roll=encounters(maps,s,{...game,stage:Number(stage),boss:c.boss,sideBoss:c.sideBoss});
      run.refresh=refresh;run.roll=n=>roll.opponents(n);
      refresh();
      svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      svg.setAttribute('viewBox','0 0 1280 720');
      svg.style.setProperty('--route-blur',data.MAP_DISPLAY.defocus+'px');
      svg.mapImages={walker:'/map-steps.webp',atlas:'/map-cave.png'};
      canvas.append(svg);
      show();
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
