import {stageMaps} from '/shared/graph.mjs';
import {snapshot} from '/shared/projection.mjs';
import {encounters} from '/shared/forecast.mjs';
import {layout,landscape,setFocus,transition} from '/shared/stage.mjs';
import {mapData,encounterData} from './map-fields.js';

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
  function reset(){
    if(!root.isConnected)return;
    if(svg)svg.cancelled=true;
    nav.replaceChildren();canvas.replaceChildren();
    try{
      data=mapData(model);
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
      canvas.append(svg);
      show();
    }catch(error){info.textContent=error.message;}
  }
  function show(preserve=false){
    const n=here(),g=maps[s.key];
    run.refresh();
    plan=take();
    if(!preserve){
      svg.innerHTML=landscape(plan);
      svg.querySelector('#walker-sheet').setAttribute('href','/map-steps.webp');
    }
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
}
