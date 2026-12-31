import {mapTitles,mapLabels} from './map-fields.js';
import { fieldNames, inspectionTitles, pageNames } from './inspection-values.js';
import { groupTitle } from './data-overview.js';
import { textGroups } from './text-studio.js';
import { studioTitles } from './presentation-values.js';

import { reactionStyles, reactionGroups, reactionTables, reactionSettings } from './reaction-labels.js';

const first=[...Object.keys(mapTitles),'REACTION_TABLES','REACTION_ROUTES','REACTION_UI','REACTION_SHAPES','TUTORIAL_TIPS','CARD_SYSTEM_TERMS','CARD_ARTWORK','CARD_DEFINITIONS','RELIC_DEFINITIONS','STATUS_DESCRIPTIONS','ENEMY_DEFINITIONS','ENCOUNTER_RULES','EP_HEART_EFFECT','PORTRAIT_SIGIL_EFFECT',
    'CONVERSATIONS','CONVERSATION_EVENTS','EVENT_BATTLES','CHARACTER_PORTRAITS','PORTRAIT_FACTORS','ENEMY_SPRITES',
    'EFFECT_SPRITES','UI_SPRITES','SE_FILES','SE_MIX','BGM_TRACKS','VOICE_TRACKS','BASE_VOICE_PROFILES'];
const titles={...mapTitles,
    ...studioTitles,...inspectionTitles,...reactionGroups,
    CHARACTER_IMAGE_DIRECTORY:'立ち絵フォルダ',CHARACTER_IMAGE_EXTENSION:'立ち絵の拡張子',GRUNT_DEFINITION:'下級兵の共通定義',
    BODY_PART_NAME_BY_PART:'感度別名称の参照表',BODY_PART_DEFAULT_NAME_BY_PART:'標準名称の参照表',TIP_CATALOG:'Tipsの参照表',
    EP_DAMAGE_PARTS:'快感値の部位',FLAVOR_EVENTS:'台詞の発生タイミング',EFFECT_TIMINGS:'効果の発動タイミング',
    sigilFiles:'淫紋の候補音',HEAD_TOUCH_VOICE_RULE:'頭タッチの発声条件',
    ...textGroups,
    CARD_SYSTEM_TERM_COLOR:'用語の文字色',TIP_PLAIN_PHRASES:'用語にしないフレーズ',CARD_TEXT_RENDERING:'カード文字の解像度',SELECTION_GLOW:'カード選択時の発光',
    HAND_BACKGROUND:'手札背景の煙とターン色',
    PORTRAIT_TOUCH:'立ち絵タッチの範囲と反応',CARD_ARTWORK:'カード画像',CARD_FRAME:'カードの枠',CARD_RARITY_FINISH:'レアリティの縁取り',CARD_ARTWORK_VARIANTS:'部位ごとの画像切り替え',
    SE_FILES:'効果音の登録と試聴',SE_MIX:'音量と連続再生',CARD_IMPACTS:'カードの命中音',ENEMY_IMPACTS:'敵の命中音',
    ENEMY_SELECTION_SOUNDS:'敵を選んだときの音',STATUS_REMOVAL_SOUNDS:'状態解除音',OVERLAY_SOUNDS:'付着時の音',
    STATUS_TRIGGER_SOUNDS:'状態発動音',statusSoundOverrides:'状態付与音の個別指定',intentSounds:'敵の行動音',failedIntentSounds:'敵の行動失敗音',
    PORTRAIT_FACTORS:'立ち絵の優先順',CHARACTER_PORTRAITS:'立ち絵の配置',DEFAULT_CHARACTER_PLACEMENT:'標準の配置',
    ENEMY_SPRITES:'敵の動き',EFFECT_SPRITES:'演出素材',UI_SPRITES:'画面部品の動き',BODY_PART_ALIASES:'部位の別名',BODY_PART_TOKENS:'部位の置換文字',
    CONVERSATION_WINDOW:'テキストウインドウ',CONVERSATION_TRANSITIONS:'背景切り替えの標準値',SMOG_DEFAULTS:'煙の標準値',SMOG_LAYERS:'煙の重なりと回転',
    EVENT_BATTLES:'イベント戦闘',BATTLE_BACKGROUNDS:'戦闘背景',BATTLE_ENTRANCE:'戦闘開始の演出',RIBBON_HUD:'ゲージとブロック',
    BGM_TRACKS:'楽曲',VOICE_TRACKS:'ボイスの割り当て',BASE_VOICE_PROFILES:'ベース音声の指標',TITLE_VOICES:'タイトルのボイス',
};
export const outlineTitle=name=>groupTitle(name)??(Object.hasOwn(titles,name)?titles[name]:name);
export function orderedDeclarations(items) {
    const rank=d=>first.includes(d.name)?first.indexOf(d.name):first.length+(d.exported?0:1);
    return [...items].sort((a,b)=>rank(a)-rank(b));
}
export function entryTitle(group,key,fallback,refs) {
    if(group==='REACTION_TABLES')return reactionTables[key]??key;
    if(group==='REACTION_SHAPES')return reactionStyles[key]??key;
    if(group==='REACTION_UI')return reactionSettings[key]??key;
    if(group==='REACTION_ROUTES')return '判定 '+(Number(key)+1);
    if(group==='SILENT_REACTION'||group==='NO_SPEECH')return ({bubble:'吹き出しの枠',quotes:'反応の候補',gagged:'口が塞がっている時'})[key]??key;
    if(Object.hasOwn(pageNames[group]??{},key))return pageNames[group][key];
    if(Object.hasOwn(inspectionTitles,group)&&Object.hasOwn(fieldNames,key))return fieldNames[key];
    if(group==='CONVERSATION_TRANSITIONS')return ({shakeFrames:'滑らかな上下振動',trembleFrames:'沈み込みと上端の震え',bounceFrames:'2回バウンド',jaggedHeight:'ギザギザの高低差',jaggedTeeth:'ギザギザの山の数',wakeDarkAt:'目覚めの暗転位置',wakeFeather:'目覚めの境界幅'})[key]??fallback;
    if(group==='ENEMY_INTENT_TEXT')return ({fontSize:'行動名',numberFontSize:'ダメージ',epFontSize:'快感値',selfLabelFontSize:'self の文字',selfHpFontSize:'敵自身のダメージ',selfEpFontSize:'敵自身の快感値',separatorFontSize:'区切り /',bracketFontSize:'括弧 ( )'})[key]??fallback;
    if(group==='RIBBON_HUD')return ({epResidue:'快感値の液跡と雫',epRim:'黒枠の汚れと雫',playerDrain:'快感値が溢れる演出',epFlex:'ゲージの収縮・膨張',enemyPulses:'敵の放出タイミング',enemyEjection:'敵の放出量'})[key]??fallback;
    if(group?.startsWith('MAP_')&&mapLabels[key])return group==='MAP_SIDES'&&key==='trap'?'道中の罠の補正（ポイント）':group==='MAP_EVENTS'&&key==='battle'?'選択後に戦闘':mapLabels[key];
    const table=({MAP_STAGES:'mapStages',MAP_CUES:'enemies',MAP_EVENTS:'mapEvents',MAP_SIDES:'mapSides',MAP_TRAPS:'mapTraps',INTENT_POOL_NAMES:'intentPools',CARD_ARTWORK:'cards',CARD_DEFINITIONS:'cards',RELIC_DEFINITIONS:'relics',ENEMY_DEFINITIONS:'enemies',
        STATUS_DESCRIPTIONS:'statuses',ENEMY_SELECTION_SOUNDS:'enemies',STATUS_REMOVAL_SOUNDS:'statuses',statusSoundOverrides:'statuses'})[group];
    const item=refs?.[table]?.find(r=>r.key===key);
    return item?[...new Set([item.label,item.english].filter(Boolean))].join(' · ')||fallback:fallback;
}
const pref=(file,name)=>'stts.outline.'+file+'.'+name;
const opened=new Set();
export function readExpanded(file,name) {
    try{return localStorage.getItem(pref(file,name))==='1';}catch{return opened.has(pref(file,name));}
}
export function rememberExpanded(file,name,value) {
    if(value)opened.add(pref(file,name));else opened.delete(pref(file,name));
    try{localStorage.setItem(pref(file,name),value?'1':'0');}catch{/* Browser storage is optional. */}
}
