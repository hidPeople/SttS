import {defaults, sides, traps, routes, visible, reachable, generate} from './graph.mjs';
import {createRun,names,battleSample} from './simulation.mjs';
const game=__GAME__;
const $=id=>document.getElementById(id);
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const storageKey=__THEATRE__?'stts.map-theatre.1':'stts.map-lab.1';
const labels={...names,hidden:'未判明',road:'道中の罠'};
const icons={
  start:['#9be3ce','M6 21V3m0 1c5-4 8 4 14 0v10c-6 4-9-4-14 0'],
  battle:['#ffac93','M3 3l5 1 12 16m-17-17 1 5 16 12M14 19l5-5M21 3l-5 1-5 6m10-7-1 5-6 6m-5-1-6 7 7-5M5 14l5 5'],
  rest:['#88e2b1','M3 20h18M6 17Q2 13 8 7q0 4 2 4-1-6 4-10-1 5 3 8 5 5 1 8M10 17q-1-2 3-5 3 3 1 5'],
  event:['#9bc7ff','M12 2 22 12 12 22 2 12Z M9 9c0-4 7-4 6 0 0 2-3 2-3 4m0 3v.2'],
  trap:['#ffc675','M12 3 22 20H2ZM12 9v5m0 3v.2'],
  road:['#ff986c','M12 2 22 12 12 22 2 12ZM12 7v6m0 3v.2'],
  gate:['#e4b1ff','M4 21V11Q4 4 12 2q8 2 8 9v10H4ZM8 21V11q0-3 4-5 4 2 4 5v10M12 11v5m-2-2.5h4'],
  exit:['#eccaff','M10 4H4v16h6m-1-8h12m-5-5 5 5-5 5'],
  boss:['#ff9cbb','M5 17 2 6l6 4 4-8 4 8 6-4-3 11H5ZM6 21h12M12 12v2'],
  hidden:['#9bafac','M8 8c0-6 10-6 9 0 0 3-5 3-5 7m0 4v.2']
};
const tone=k=>'--tone:'+icons[k][0];
const svg=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[k][1]+'"/></svg>';
const badge=k=>'<span class="badge" style="'+tone(k)+'">'+svg(k)+'</span>';
$('legend').innerHTML=['battle','event','rest','trap','gate','road','boss'].map(k=>'<span class="item" style="'+tone(k)+'">'+svg(k)+labels[k]+'</span>').join('')+'<span>数字＝危険度</span>';
const sight={'-1':'全域',0:'到着時',1:'1マス先',2:'2マス先',3:'3マス先',4:'4マス先',5:'5マス先'};
const panels=[
  ['生成',[
    ['経路の形','初戦・ボス前の休憩・ボスは全経路共通。一本道への追加は、交差や上限超過が起きない道を対象にします。0%で追加なし。',[
      ['depth','ボスの深度',6,20],['width','最大横幅',1,6,'マス'],['forks','分岐・合流上限',1,3],['branching','接続を増やす率',0,100,'%'],
      ['branchHelp','一本道に分岐を足す率',0,100,'%']]],
    ['マスの抽選比率','固定マスを除く相対的な重み。経路の制約を優先します。',[
      ['battle','戦闘',0,100],['event','イベント',0,100],['rest','休憩',0,100],['trap','トラップ',0,100]]],
    ['通常戦の条件','本筋の各経路に最低戦闘数を保証。連戦上限は脇道にも適用します。ボスは除きます。',[
      ['minimum','最低戦闘数',1,16,'回'],['streak','連戦上限',1,8,'回'],['low','危険度の下限',1,5],['high','危険度の上限',1,6],['spread','深度ごとの振れ幅',0,3,'','±']]],
    ['模擬戦の収支','勝利時の消耗は危険度×消耗係数＋負傷の影響。勝敗は自分で選べます。',[
      ['loss','消耗係数',0,5],['recovery','敗北からの復帰',1,100,'%'],['heal','休息の回復量',1,100,'%']]]
  ]],
  ['脇道・罠',[
    ['入口の配置','専用マスは入るか見送るかを選択。併設はそのマスの処理後に選べます。',[
      ['mode','設置方式',{node:'専用マス',attach:'他マスに併設',mixed:'混在'}],['entrances','入口の数',0,4],['gateFrom','配置開始深度',2,18],['gap','最小深度差',1,7],['together','全入口を通れる経路を保証'],['decline','専用マス見送り報酬',0,4]]],
    ['脇道のステージ','有効な候補から重複なしで選びます。いずれも元の入口に一度だけ帰還します。',[
      ['length','出口までの深度',3,8],['subBoss','出口にボスを配置'],['stageEffects','脇道固有のステージ効果'],['sidePool','候補']]],
    ['道中の罠','選択した道の罠は到着前に1回だけ発動。マスの罠とは別抽選です。',[
      ['road','道ごとの確率',0,100,'%'],['consecutive','罠の連続・マスとの重複を許す'],['safe','ボス直前の道は必ず安全']]]
  ]],
  ['視界',[
    ['情報が見える距離','ここは即時反映。現在の深度から数えます。道とマスの位置は最低でも次の1段まで表示します。',[
      ['layoutSight','道とマスの位置',sight],['kindSight','マスの種類',sight],['gateSight','脇道の入口',sight],['dangerSight','戦闘の危険度',sight],['cueSight','戦闘の示唆（演出比較）',sight],['roadSight','道中の罠',sight],['revealTrap','罠の名前と効果も事前に見る']]],
    ['見え方を比較','マスの種類が隠れている間は危険度も非表示。脇道入口は独立して発見できます。中央の「全表示」で一時的に公開できます。',[]]
  ]]
];
const fields=panels.flatMap(([,groups])=>groups.flatMap(([, ,fields])=>fields));
const live=panels[2][1][0][2].map(f=>f[0]);
function validate(values) {
  const config={...defaults};
  for(const [k,label,range,max] of fields) {
    if(!Object.hasOwn(values,k)) continue;
    const v=values[k];
    const ok=k==='sidePool'?Array.isArray(v)&&v.every(t=>Object.hasOwn(sides,t))&&new Set(v).size===v.length:
      range===undefined?typeof v==='boolean':
      typeof range==='object'?typeof v===typeof defaults[k]&&Object.hasOwn(range,v):
      Number.isInteger(v)&&v>=range&&v<=max;
    if(!ok) throw Error(label+' の値が不正です。');
    config[k]=v;
  }
  return config;
}
let c, draft, run, seed, tab=0, inspect=false, timer;
const toast=msg=>{
  $('toast').hidden=false;$('toast').textContent=msg;clearTimeout(timer);
  timer=setTimeout(()=>$('toast').hidden=true,4600);
};
function persist(){
  try{localStorage.setItem(storageKey,JSON.stringify({seed,config:c}));}catch{}
}
function changed(){
  const dirty=JSON.stringify(draft)!==JSON.stringify(c)||seed!==$('seed').value.trim();
  $('draft').textContent=dirty?'未適用の変更あり':'';
  $('same').classList.toggle('primary',dirty);
}
function field([key,label,range,max,suffix='',prefix='']) {
  if(key==='sidePool') return Object.entries(sides).map(([k,v])=>'<label class="check"><input type="checkbox" name="sidePool" value="'+k+'" '+(draft.sidePool.includes(k)?'checked':'')+'>'+v.name+'</label><p class="desc">'+v.effect+' ／ 踏破 ＋'+v.reward+'</p>').join('');
  const v=draft[key], id='v-'+key;
  if(range===undefined) return '<label class="check"><input name="'+key+'" type="checkbox" '+(v?'checked':'')+'>'+label+'</label>';
  const head='<div class="field"><label for="'+id+'">'+label+'</label>';
  if(typeof range==='object') return head+'<select name="'+key+'" id="'+id+'">'+Object.entries(range).map(([k,t])=>'<option value="'+k+'" '+(String(v)===k?'selected':'')+'>'+t+'</option>').join('')+'</select></div>';
  return head+'<input type="range" name="'+key+'" id="'+id+'" min="'+range+'" max="'+max+'" value="'+v+'"><output>'+prefix+v+suffix+'</output></div>';
}
function controls(){
  $('tabs').innerHTML=panels.map(([label],i)=>'<button data-tab="'+i+'" aria-pressed="'+(i===tab)+'">'+label+'</button>').join('');
  $('controls').innerHTML=panels[tab][1].map(([title,help,group])=>'<fieldset><legend>'+title+'</legend><p class="desc">'+help+'</p>'+group.map(field).join('')+'</fieldset>').join('');
  changed();
}
$('tabs').onclick=e=>{
  if(e.target.dataset.tab==null)return;
  tab=Number(e.target.dataset.tab);controls();$('controls').scrollTop=0;
};
$('controls').oninput=e=>{
  const input=e.target,k=input.name;
  const def=fields.find(([id])=>id===k);
  if(!def)return;
  draft[k]=k==='sidePool'?[...$('controls').querySelectorAll('input[name=sidePool]:checked')].map(x=>x.value):
    input.type==='checkbox'?input.checked:typeof defaults[k]==='number'?Number(input.value):input.value;
  if(input.type==='range') input.nextElementSibling.textContent=(def[5]||'')+input.value+(def[4]||'');
  if(live.includes(k)) {
    c[k]=draft[k];inspect=false;persist();draw();panel();
  }
  changed();
};
function apply(config,newSeed) {
  try{
    if(!newSeed)throw Error('シードを入力するか「再生成」を押してください。');
    const next=createRun(config,newSeed,game);
    run=next;seed=newSeed;c=structuredClone(config);draft=structuredClone(config);
    $('seed').value=seed;
    inspect=false;trace=false;persist();controls();refresh(true);
  } catch(e) {toast(e.message);return false;}
  return true;
}
$('seed').oninput=changed;
$('seed').onkeydown=e=>{if(e.key==='Enter')$('same').click();};
$('same').onclick=()=>apply(draft,$('seed').value.trim());
$('roll').onclick=()=>apply(draft,String(crypto.getRandomValues(new Uint32Array(1))[0]%10000000).padStart(7,'0'));
$('reset').onclick=()=>{draft=structuredClone(defaults);for(const k of live)c[k]=draft[k];persist();inspect=false;controls();refresh();toast('設定を初期値に戻しました。「設定を適用」で再生成します。');};
$('load').onclick=()=>$('file').click();
$('file').onchange=async e=>{
  const f=e.target.files[0];if(!f)return;
  e.target.value='';
  try{
    const data=JSON.parse(await f.text());
    if(data.version!==1||!data.config||typeof data.seed!=='string'||data.seed.length>40)throw Error('このシミュレーター用の設定JSONを選択してください。');
    apply(validate(data.config),data.seed.trim());
  } catch(err){toast(err.message);}
};
$('save').onclick=()=>{
  try{
    const key=$('seed').value.trim();
    if(!key)throw Error('シードを入力してください。');
    createRun(draft,key,game);
    const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,seed:key,config:draft},null,2)],{type:'application/json'}));
    const a=document.createElement('a');a.href=url;a.download='探索マップ設定.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
  }catch(err){toast(err.message);}
};

const graph=()=>run.maps[run.s.key];
const view=n=>visible(n,run.here().d,c,inspect);
function info(n) {
  const v=view(n);
  const type=n.dedicated?(v.gate?'gate':'hidden'):v.type?n.kind:'hidden';
  const title=labels[type]+(v.risk?'　危険度 '+n.threat:'')+(n.trap && v.type&&(inspect||c.revealTrap)?'・'+traps[n.trap].name:'');
  const side=v.gate?(type==='gate'?'':'入口あり・')+sides[n.gate].name:'';
  return {type,title,side};
}
function roadName(e){
  if(!e.trap || !view(graph().nodes[e.to]).road)return '';
  return inspect||c.revealTrap?'道中の罠・'+traps[e.trap].name:'道中の罠';
}
function draw(){
  $('hint').hidden=true;
  const {s}=run,g=graph(),here=run.here(),open=s.phase==='move'?here.edges.map(e=>e.to):[];
  const reachableIds=reachable(g,here.id), plan=traceGates(g,here);
  const pane=$('scroll'),width=pane.clientWidth;
  const fit=$('fit').getAttribute('aria-pressed')==='true';
  const height=Math.max((g.depth+1)*(fit?36:65),pane.clientHeight);
  const pitch=height/(g.depth+1);
  const board=$('board');
  board.classList.toggle('compact',pitch<60);
  board.style.setProperty('--size',Math.min(35,pitch-15)+'px');
  board.style.height=height+'px';
  const points={};
  for(const row of g.rows) for(const n of row){
    const span=Math.min(width-116,(row.length-1)*155);
    const x=width/2+(row.length>1?span*(n.i/(row.length-1)-.5):0);
    points[n.id]={x,y:height-(n.d+.5)*pitch};
  }
  let lines='',html='';
  // Subtle contour lines sit behind the graph, independent of node positions.
  for(let k=0;k<12;k++){
    const a=width*.28-k*7, b=width*.78+k*8;
    lines+='<path opacity=".09" stroke="#82b6ac" d="M '+a+' 0 q -105 85 -35 196 t -200 143 M '+b+' '+height+' q 76 -124 30 -212 t 200 -189"/>';
  }
  const pos=(x,y)=>'left:'+x+'px;top:'+y+'px;';
  for(const row of g.rows) {
    if(!view(row[0]).layout)continue;
    html+='<span class="depth '+(here.d===row[0].d?'current':'')+'" style="top:'+points[row[0].id].y+'px">'+String(row[0].d).padStart(2,'0')+'</span>';
    for(const n of row) {
      const {x,y}=points[n.id],v=view(n);
      const current=here.id===n.id, past=s.path.includes(n.id), active=open.includes(n.id);
      const off=!reachableIds.has(n.id)&&!past;
      for(const e of n.edges){
        const next=g.nodes[e.to];
        if(!view(next).layout) continue;
        const p=points[e.to],mx=(x+p.x)/2,my=(y+p.y)/2;
        const used=past && s.path.includes(e.to),available=current && open.length;
        const color=plan.has(e.to)&&(plan.has(n.id)||current)?'#d5a0ff':used?'#deb174':available?'#78e4bd':off||past&&!current?'#30484b':'#577678';
        lines+='<path stroke="'+color+'" stroke-width="'+(available||used?3:2)+'" '+(available||used?'':'stroke-dasharray="5 5"')+' d="M'+x+' '+y+' C'+x+' '+my+' '+p.x+' '+my+' '+p.x+' '+p.y+'"/>';
        const trap=roadName(e);
        if(trap) html+='<span class="road" data-tip="'+trap+((inspect||c.revealTrap)?'　'+traps[e.trap].result:'')+'" style="'+pos(mx,my)+'">!</span>';
      }
      const {type,title,side}=info(n);
      const note=side?(s.visited[n.id]||side):'';
      const tooltip=['深度 '+n.d+'　'+title,note,active?'クリックで移動':current?'現在地':past?'通過済み':off?'この経路からは到達不可':''].filter(Boolean).join(' / ');
      const extra=n.kind==='start'||type==='boss'||type==='exit'?title.split('　')[0]:'';
      const tag=current?'現在地':extra;
      const visitedGate=n.gate && s.visited[n.id];
      html+='<button class="node '+type+(off?' off':'')+(past?' past':'')+(active?' open':'')+(current?' current':'')+'" style="'+tone(type)+';'+pos(x,y)+'" data-tip="'+tooltip+'" aria-label="'+tooltip+'" data-id="'+n.id+'" '+(active?'data-move="'+n.id+'"':'aria-disabled="true" tabindex="-1"')+'>'+svg(type)+
        (v.risk?'<i>'+n.threat+'</i>':'')+
        (v.gate && !n.dedicated?'<i class="aux">'+svg('gate')+'</i>':'')+
        (visitedGate||past&&!current?'<i class="done">✓</i>':'')+
        (tag && x<width-98?'<em>'+tag+'</em>':'')+'</button>';
    }
  }
  const last=g.rows.filter(r=>view(r[0]).layout).at(-1)[0];
  if(last.d<g.depth) html+='<span class="depth" style="left:50%;top:'+(points[last.id].y-pitch)+'px">···　未探索　···</span>';
  board.innerHTML='<svg class="lines" fill="none" stroke-linecap="round">'+lines+'</svg>'+html;
  $('stage').innerHTML='<b>'+(g.side?'脇道 ／ '+sides[g.side].name:'監獄　<span class="muted" style="color:#a7c5c0">本筋</span>')+'</b><br><small>深度 '+here.d+' / '+g.depth+'　 ·　'+esc(seed)+'</small>';
  $('reveal').setAttribute('aria-pressed',String(inspect));
  $('reveal').textContent=inspect?'視界に戻す':'全表示';
}
function focus(){
  const el=$('board').querySelector('.current');
  if(el) $('scroll').scrollTop=el.offsetTop-$('scroll').clientHeight*.73;
}
$('focus').onclick=focus;
$('fit').onclick=()=>{
  const fit=$('fit').getAttribute('aria-pressed')!=='true';
  $('fit').setAttribute('aria-pressed',String(fit));draw();focus();
};
$('reveal').onclick=()=>{inspect=!inspect;if(!inspect)trace=false;draw();panel();};
const types={clear:'踏破成功',end:'探索終了',gate:'脇道を発見',lost:'敗北',fight:'遭遇',move:'次の進路',exit:'出口に到達',rest:'休憩',event:'イベント',trap:'トラップ'};
function panel(){
  const {s,here,nameOf}=run,n=here(),sub=sides[s.key],f=s.fight;
  $('undo').disabled=!run.history.length;
  $('vitals').innerHTML='<div class="row"><b>HP　'+s.hp+' / '+game.maxHp+'</b><b>報酬　'+s.loot+'</b></div><div class="meter"><b style="width:'+s.hp*100/game.maxHp+'%"></b></div>'+
    '<div class="chips"><span>勝利 '+s.victories+'</span><span>敗北帰還 '+s.defeats+'</span>'+
    (s.wounds?'<span class="warn" title="治療まで勝利時の消耗が1段階につき2増加">負傷 ×'+s.wounds+'</span>':'')+
    (s.tired?'<span class="warn" title="次の戦闘の初期エナジー減少">疲労 ×'+s.tired+'</span>':'')+'</div>'+
    (sub?'<div class="effect"><b>滞在中の効果</b>　'+(c.stageEffects?sub.effect:'無効')+'<br>本筋・深度 '+s.parent.at(-1).split('-')[0]+' の入口に帰還</div>':'');
  let title=types[s.phase],body='';
  switch(s.phase){
    case 'move':
      body='光るマスか、下の行き先を選択。';
      if(n.gate&&s.visited[n.id])body='入口は使用済み（'+s.visited[n.id]+'）。先へ進みます。';
      if(n.kind==='start' && !sub)body='最初の戦闘へ。マップ上の光るマスも直接選べます。';
      break;
    case 'fight':
      title=(f.boss?'ボス戦':'戦闘')+'　危険度 '+n.threat;
      body='<b>'+f.ids.map(nameOf).map(esc).join(' ・ ')+'</b>'+(f.boss?'（仮の固定編成）':'')+
        '<br>初期エナジー '+f.energy+'　／　勝利報酬 ＋'+f.gain+'<br>勝利時の消耗 '+f.cost+' HP（最低1）';
      break;
    case 'lost':
      body=f.boss&&!sub?'本筋のボスからは脱出できません。':(sub?'脱出すると脇道は終了。踏破報酬を失い、同じ入口に戻ります。':'脱出すると報酬なしでこのマスを通過します。')+'<br>復帰HP '+Math.ceil(game.maxHp*c.recovery/100)+' ／ 負傷 ＋1';
      break;
    case 'gate':{
      const a=sides[n.gate];
      title='脇道 ／ '+a.name;
      body='出口まで '+c.length+' マス　'+(c.subBoss?'ボスあり':'ボスなし')+'<br>踏破報酬 ＋'+a.reward+'　／　復帰先はこのマス<div class="effect">'+(c.stageEffects?a.effect:'ステージ効果なし')+'</div>見送ると再入場できません。';
      break;
    }
    case 'trap':title=traps[n.trap].name;body=traps[n.trap].result+'（適用済み）';break;
    case 'event':title=s.event.title;body=s.event.text;break;
    case 'rest':body=(n.d===graph().depth-1&&!sub?'全経路の合流地点です。次はボス戦。<br>':'')+'いずれか1つを選んでください。';break;
    case 'exit':body='踏破報酬 ＋'+sub.reward+'。ステージ効果を解除し、元の入口へ帰還します。';break;
    case 'end':case 'clear':body='報酬 '+s.loot+'　／　訪れた脇道 '+Object.values(s.visited).filter(v=>v!=='見送り').length+' 件<br>「最初から」で同じマップを再プレイできます。';break;
  }
  const buttons=run.actions().map(({id,label,disabled},i)=>{
    if(s.phase!=='move')return '<button data-action="'+id+'" '+(disabled?'disabled':'')+' class="'+(!i?'primary':'')+'">'+label+'</button>';
    const next=graph().nodes[id],{type,title,side}=info(next),trap=roadName(n.edges[i]);
    const direction=n.edges.length>1?(n.edges.length===3&&i===1?'中':i===0?'左':'右'):'↑';
    return '<button data-move="'+id+'" class="choice">'+badge(type)+'<div>'+title+(side?'<small>'+side+'</small>':'')+(trap?'<small style="color:#b0532b">⚠ '+trap+'</small>':'')+'</div><small>'+direction+'</small></button>';
  }).join('');
  const chances=s.phase==='fight'&&!f.boss?'<details><summary>今回の編成候補と確率</summary><table>'+
    run.formations().map(option=>'<tr><td>'+option.names.map(esc).join('・')+'</td><td>'+(100*option.chance).toFixed(1)+'%</td></tr>').join('')+
    '</table><small>順序違いは合算。同じ危険度の前回編成は他候補があれば除外。</small></details>':'';
  $('step').innerHTML='<span class="cap">深度 '+String(n.d).padStart(2,'0')+'　 /　 '+labels[n.kind]+'</span><h2>'+title+'</h2><div class="bodyText">'+body+'</div>'+chances+buttons;
  $('journal').innerHTML='<h3>行動履歴</h3><ol>'+s.log.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ol>';
}
function refresh(scroll=false){
  draw();panel();
  if(scroll){focus();$('playScroll').scrollTop=0;}
}
$('restart').onclick=()=>{run=createRun(c,seed,game);refresh(true);};
$('undo').onclick=()=>{run.undo();refresh(true);};
document.querySelector('main').addEventListener('click',e=>{
  const b=e.target.closest('[data-move],[data-action]');
  if(b && run.act(b.dataset.move||b.dataset.action)) refresh(true);
});
document.querySelector('main').addEventListener('pointerover',e=>{
  const b=e.target.closest('[data-move]'), tip=e.target.closest('[data-tip]');
  for(const t of document.querySelectorAll('[data-move]')) t.classList.toggle('active',!!b && b.dataset.move===t.dataset.move);
  const h=$('hint');h.hidden=!tip;
  if(tip){
    h.textContent=tip.dataset.tip;
    h.style.left=Math.min(innerWidth-h.offsetWidth-10,e.clientX+16)+'px';
    h.style.top=(e.clientY>innerHeight-95?e.clientY-h.offsetHeight-12:e.clientY+20)+'px';
  }
});
$('scroll').onpointerleave=$('scroll').onscroll=()=>{$('hint').hidden=true;};

function dialog(title,body){
  $('title').textContent=title;$('article').innerHTML=body;
  $('popup').showModal();$('article').scrollTop=0;
}
$('close').onclick=()=>$('popup').close();
$('guide').onclick=()=>dialog('使い方と試作の範囲',`
<h3>1　マップを作る</h3>
<p>「設定を適用」で入力シードを使って再生成し、「再生成」で新しいシードを引きます。どちらも探索をリセットします。視界だけは即時反映です。適用した設定とシードはこのブラウザで復元します。進行状況は保存しません。「設定を書出」は未適用の値も含む、このページ専用のJSONです。</p>
<h3>2　下から上へ進む</h3>
<p>金色が現在地、緑が選べる行き先。数字は危険度です。道の「!」は通過時に1度発動し、再挑戦では繰り返しません。移動コストは通常0です。戻すと直前の操作を取り消し、最初からで同じ地形をやり直せます。</p>
<h3>3　脇道を探す</h3>
<p>紫の扉は専用入口、小さな扉は併設入口。併設はマスを解決してから入れます。専用入口は見送って物資を得る設定も可能です。踏破・敗北帰還ともに元のマスに戻り、入口は閉じます。途中で得た報酬・負傷は持ち越し、ステージ効果は解除します。</p>
<p>「経路分析」は視界に関係なく全体を集計します。入口を多く通る行き先をマップに重ねることもできます。</p>
<h3>4　模擬戦と報酬</h3>
<p>通常戦は生成時点の本体ステージ1の敵と本体の抽選処理を使用。危険度は深度で上昇し、脇道では入口の深度を基準にします。戦闘直前に編成を決め、同じ危険度で直前と同じ組み合わせは他に候補がある場合に除外します。</p>
<p>戦闘操作・カード報酬・状態異常は簡略化し、手動の勝敗、HP、報酬ポイント、負傷、疲労で表現します。HPは最低1。敗北時の数値変更は脱出を選んだ時点で確定します。ボスはスライム群生体の仮編成です。本体のセーブや設定には影響しません。</p>`);
const summary={battle:'通常戦',risk:'危険度合計',event:'イベント',rest:'休憩',trap:'罠マス',road:'道中の罠',gate:'入口'};
const range=([lo,hi])=>lo===hi?lo:lo+' ～ '+hi;
function analyze(){
  const g=graph(),r=routes(g);
  const rows=Object.entries(summary).map(([key,name])=>'<tr><td>'+name+'</td><td>'+range(r[key])+'</td></tr>').join('');
  dialog('経路分析 ／ '+(g.side?sides[g.side].name:'監獄'),
    '<p>適用中のマップを出発点から全経路集計。視界外も含み、ボスと他ステージへの寄り道を除きます。</p>'+
    '<h3>全 '+r.count.toLocaleString()+' 経路　・　'+Object.keys(g.nodes).length+' マス</h3>'+
    '<table><tr><th>1経路あたり</th><th>最小 ～ 最大</th></tr>'+rows+'</table>'+
    (g.side?'':'<button id="trace">'+(trace?'案内を消す':'今から最も多くの入口を通れる道を示す')+'</button>')+
    '<h3>本筋の生成テスト</h3><p>適用中の設定でシードを変え、入口を全部通れる地形の割合、経路数、通常戦の回数を確認します。探索はそのままです。</p>'+
    '<div class="bar"><button id="hundred">100回</button><button id="thousand">1,000回</button></div><p id="result" aria-live="polite"></p>');
  if($('trace'))$('trace').onclick=()=>{trace=!trace;if(trace)inspect=true;$('popup').close();refresh();if(trace)toast('紫の道が入口を最も多く通れる経路です。「視界に戻す」で解除します。');};
  $('hundred').onclick=()=>sample(100);
  $('thousand').onclick=()=>sample(1000);
}
async function sample(count){
  const out=$('result');
  $('hundred').disabled=$('thousand').disabled=true;
  let valid=0,all=0,low=Infinity,high=0,total=0,why='';
  for(let i=0;i<count;i++){
    try{
      const r=routes(generate(c,seed+'/sample/'+i));
      valid++;total+=r.count;
      if(r.gate[1]===c.entrances) all++;
      low=Math.min(low,r.battle[0]);high=Math.max(high,r.battle[1]);
    }catch(err){why=err.message;}
    if(i%20===0){
      out.textContent=(i+1)+' / '+count;
      await new Promise(done=>setTimeout(done,0));
      if(!out.isConnected||!$('popup').open)return;
    }
  }
  out.textContent='生成成功 '+valid+' / '+count+'。'+(valid?'全入口を通れる地形 '+(100*all/valid).toFixed(1)+'%。平均 '+(total/valid).toFixed(1)+' 経路、通常戦 '+range([low,high])+' 回。':'')+why;
  $('hundred').disabled=$('thousand').disabled=false;
}
$('stats').onclick=analyze;
function traceGates(g,n){
  const chain=new Set();
  if(trace && inspect && !g.side){
    let here=n;
    while(here.edges.length){
      const best=here.edges.map(e=>({id:e.to,score:routes(g,e.to).gate[1]})).sort((x,y)=>y.score-x.score)[0];
      if(!best.score)break;
      here=g.nodes[best.id];chain.add(here.id);
    }
  }
  return chain;
}
let trace=false;
let previous=null;
try{previous=JSON.parse(localStorage.getItem(storageKey));}catch{}
let saved=false;
if(previous?.seed)try{saved=apply(validate(previous.config),previous.seed);}catch{}
if(!saved) {
  if(__THEATRE__)apply({...defaults,...battleSample.settings},battleSample.seed);
  else apply(defaults,'0059');
}
new ResizeObserver(()=>{draw();focus();}).observe($('scroll'));

// The theatre and overview operate on a single run, including retries and fog.
export function mapSession(){
  return {
    get run(){return run;},get seed(){return seed;},get config(){return c;},get enemies(){return game.enemies;},
    get inspect(){return inspect;},get maxHp(){return game.maxHp;},
    act(id){if(!run.act(id))return false;refresh(true);return true;},
    undo(){run.undo();refresh(true);},
    restart(){run=createRun(c,seed,game);refresh(true);},
    example(sample={seed:'0059',settings:{}}){
      if(!apply({...defaults,...sample.settings},sample.seed))return;
      run.act('1-0');run.act('win');refresh(true);
    },
    showOverview(){refresh(true);},toast
  };
}
