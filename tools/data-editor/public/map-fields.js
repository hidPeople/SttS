import {literal} from './sprite-values.js';
import {child} from './conversation-fields.js';
export const mapTitles={
  MAP_STAGES:'階層・道・危険度',MAP_SIDES:'脇道と踏破報酬',MAP_TRAPS:'罠の効果・演出',MAP_EVENTS:'イベント・選択肢',MAP_REST:'休憩の効果と文章',MAP_DISPLAY:'移動・ゲージ・獲得の演出',MAP_CUES:'敵ごとの痕跡',
};
export const mapLabels={
  animation:'演出（mist 霧 / pool 沼 / vine 触手 / none なし）',holdMs:'中央での反応時間（ms）',
  coughDegrees:'咳き込む角度（度）',wetMs:'脚を伝う雫の時間（ms）',fallMs:'落下時間（ms）',
  sitMs:'座り込む時間（ms）',riseMs:'立ち上がる時間（ms）',tremor:'絶頂時の震え（%）',
  name:'名前',theme:'舞台（cave 石牢の洞穴 / gallows 城への道 / flood 水牢）',boss:'ボスの編成',sideBoss:'脇道ボスの編成',bossRewards:'ボス勝利で通常報酬を出す',next:'次の階層（省略でクリア）',
  depth:'ボスまでの歩数',width:'横並びの最大マス数',forks:'最大分岐・合流数',branching:'分岐率（%）',branchHelp:'追加接続率（%）',
  avoidConsecutiveRest:'隣り合う休憩を禁止（ボス前・合流元を含む）',prompt:'選択前の問いかけ',team:'固定の敵編成',chooseCard:'カードを選んで獲得',category:'カードの主属性',count:'候補数',minimum:'通常戦の最低回数',streak:'通常戦の連続上限',battle:'戦闘の重み',event:'イベントの重み',rest:'休憩の重み',trap:'罠の重み',
  low:'最低危険度',high:'最高危険度',spread:'危険度の揺れ（±）',entrances:'脇道の入口数',mode:'入口形式（node 専用 / extra 併設 / mixed 混在）',
  gateFrom:'入口の開始深度',gap:'入口同士の最小間隔',together:'全入口を通れる道を作る',length:'脇道の歩数',subBoss:'出口にボスを配置',
  cellBedX:'岩窟の牢・藁床の中心 X（px）',tentMessage:'テントで休んだ後',rareSide:'希少な脇道',rareSideChance:'全入口に占める割合（%・同種は各階1回まで）',
  entrance:'入口の意匠（pink 裂け目 / timber 坑木 / water 水）',description:'入口の説明',goal:'報酬・特徴の案内',
  enemyStage:'敵の出現ステージ',excludeEnemies:'通常戦から除く敵',allowRepeat:'同じ敵編成の連続を許可',noBattleTiles:'通常の戦闘マスを除外（イベント戦は残す）',
  everyRoad:'全ての道に置く罠候補（安全・連続の制限より優先）',stains:'桃色の粘液の痕跡',finalTeam:'最終戦の固定編成',camp:'出口に複数行動できるテント',finalRare:'最終戦の報酬をレアに限定',
  rewardRates:'戦闘報酬の抽選率（合計100%）',common:'コモン（%）',uncommon:'アンコモン（%）',rare:'レア（%）',
  stageEffects:'脇道の補正を有効化',sidePool:'脇道候補',eventPool:'イベント候補',trapPool:'罠候補',road:'道中の罠（%）',
  safe:'ボス直前の道は安全',safeFirst:'出発直後の道は安全',consecutive:'道中での罠の連続を許す',
  layoutSight:'道の表示距離',kindSight:'マス種別の表示距離',gateSight:'入口の表示距離',dangerSight:'危険度の表示距離',
  cueSight:'敵の痕跡の表示距離',roadSight:'道中の罠の表示距離',revealTrap:'罠の名前を開示',
  offset:'危険度補正',reward:'踏破報酬',decline:'入らない場合の選択肢',effect:'効果',choices:'選択肢',conversation:'会話イベント',
  card:'獲得カード',relic:'獲得レリック',hp:'HP',heal:'HP回復量',ep:'快感値加算',epDamageParts:'快感値・絶頂の記録部位（複数可・省略時はC）',stacks:'付与数',healPercent:'最大HPからの回復率（%）',
  epRetainedPercent:'現在値・下限の残存率（%）',purgeEpPercent:'排出時の最大EP比（%）',purgePenalty:'休憩中の絶頂1回ごとの成功率低下（ポイント）',removeCards:'削除枚数上限',
  message:'罠を受けた後の文章',stirMessage:'抵抗の描写（{part}＝部位、{parasite}＝寄生元）',pullSuccess:'引き抜き成功（{parasite}＝寄生元）',pullFailure:'失敗・成功率50%以上（{parasite}＝寄生元）',
  pullTooDeep:'失敗・20%以上50%未満（{parasite}＝寄生元）',pullExhausted:'失敗・20%未満（{parasite}＝寄生元）',pullLimit:'成功率0%の台詞',
  restEnterMs:'休憩姿勢に入る時間（ms・仮眠は1.55倍）',restShiftMs:'低い姿勢のまま移る時間（ms）',
  restExitMs:'立ち上がり（ms）',restPeakMs:'上限到達から反応が収まるまで（ms）',
  restStrainPercent:'片目をつむる表情に変わるEP（最大値の%）',weakWalkPercent:'触手から解放後の脱力の強さ（%）',
  pokeStepPercent:'つついた時に踏みとどまる確率（%・残りは片足）',pokeSpeed:'つつき反応の再生速度（倍）',
  removeHoldMs:'削除前の中央表示（ms）',removeVanishMs:'カードの消滅（ms）',
  sleepMessage:'仮眠後の文章',calmMessage:'鎮静後の文章',walkSpeed:'歩行速度（倍）',defocus:'ぼかし（px）',fadeMs:'戦闘への暗転（ms）',
  epRiseMs:'快感値の上昇（ms）',flashMs:'点滅の半周期（ms）',sword:'直剣',banner:'布巻き剣',aqua:'水色の染み',foam:'水色の泡',
  rewardHoldMs:'カード・レリックの中央表示（ms）',rewardFlightMs:'デッキ・所持欄への移動（ms）',changeMs:'回復・状態変化の表示（ms）',
  rose:'桃色の染み',fizz:'桃色の泡',cluster:'群生の泡溜まり',
};
export function mapRange(key,group){
  if(group==='MAP_TRAPS'){
    if(key==='coughDegrees')return {min:0,max:35,step:1};
    if(key==='tremor')return {min:0,max:200,step:1};
    if(key==='ep')return {min:0,max:100,step:1};
  }
  if(key.endsWith('Sight'))return {min:-1,max:60,step:1};
  if(group==='MAP_SIDES'&&['trap','offset'].includes(key))return {min:-100,max:100,step:1};
  const [min,max,step=1]=({cellBedX:[56,80],count:[1,3],enemyStage:[1,100],depth:[4,60],length:[2,30],forks:[1,3],width:[1,8],gateFrom:[2,60],gap:[1,60],streak:[1,60],minimum:[1,60],
    low:[1,100],high:[1,100],pokeSpeed:[.25,3,.05],walkSpeed:[.1,5,.1],defocus:[0,10,.1],removeCards:[1,24],stacks:[1,100],purgeEpPercent:[1,500]})[key]??[0,key.endsWith('Ms')?5000:100];
  return {min,max,step};
}
export function mapData(model){
  return Object.fromEntries(model.declarations.filter(d=>mapTitles[d.name]).map(d=>[d.name,literal(d.node)]));
}
export function encounterData(model){
  const defs=new Map(model.declarations.map(d=>[d.name,d.node]));
  return {rules:literal(defs.get('ENCOUNTER_RULES')),enemies:defs.get('ENEMY_DEFINITIONS').entries.filter(e=>e.key).map(({key:id,node})=>{
    const base=defs.get(node.kind==='expression'?node.source:node.entries?.find(e=>!e.key)?.node.source);
    const get=k=>literal(child(node,k)??child(base,k));
    return {id,stages:get('stages')??[],threat:get('threat'),isGiant:get('isGiant')};
  })};
}
