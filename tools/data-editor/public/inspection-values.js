import {repeatVolume} from '../../../src/models/presentationMath.mjs';
// Business-facing destinations. Structural edits continue to use the schema editor.
export const inspectionTitles={
    CARD_ARTWORK_VARIANTS:'部位ごとのカード画像候補',CHARACTER_PORTRAIT_CARD_ALIASES:'カードと立ち絵の対応',
    SLIME_OVERLAY_EXCLUSIONS:'部位ごとに除外する付着素材',BLOCK_SOUND_GAP_MS:'打撃と盾の音の間隔',
    TURN_START_VOICE_STATUSES:'ターン開始時に引き継ぐ状態',
    CARD_TEXT_RENDERING:'カード文字の解像度',CARD_FRAME:'カードの枠',CARD_RARITY_FINISH:'レアリティの縁取り',
    CONVERSATION_WINDOW:'会話ウインドウの開閉',NOVEL_PRESENTATION:'ノベルの明転と暗転',NOVEL_CONTROLS:'ノベルの操作割り当て',
    SMOG_DEFAULTS:'煙の標準値',SMOG_LAYERS:'煙の重なりと回転',
    PLAYER_PORTRAIT:'立ち絵の共通倍率',PLAYER_DEFINITION:'開始時の能力・デッキ・レリック',
    TURN_START_DRAW_COUNT:'ターン開始時のドロー',TURN_START_EP_RECOVERY:'ターン開始時の快感値減少',
    DEFAULT_CHARACTER_PLACEMENT:'立ち絵の標準配置',DEFAULT_PORTRAIT_EP_POINTS:'標準の快感値発生位置',
    PORTRAIT_OVERLAY_RULES:'立ち絵への付着条件',PORTRAIT_OVERLAY_STYLE:'立ち絵の付着位置と濃さ',
    DAMAGE_SPRITE_EFFECTS:'攻撃演出の動きと消え方',EVENT_BATTLES:'イベント戦闘',
    BODY_PART_ALIASES:'部位の別名',BODY_PART_TOKENS:'会話の部位置換',TIP_PLAIN_PHRASES:'用語リンクの対象外',
    BODY_PART_STAT_PART:'感度を共有する部位',BODY_PART_NAMES:'感度別の部位名',BODY_PART_DEFAULT_NAMES:'標準の部位名',
    PART_SENSITIVITY_LEVELS:'感度の上昇条件と倍率',MARKED_SENSITIVITY_MULTIPLIER:'敗北刻印と上限超過',
    PLAYER_STATE_CONDITIONS:'共通状態の成立条件',GLOBAL_FLAVORS:'共通台詞と発生条件',
    TIP_STATUS_GROUPS:'Tipsでまとめて表示する状態',CARD_BOOLEAN_CONDITIONS:'条件の成立・不成立時の文章',
    CARD_BLOCK_CARRY_DESCRIPTION:'持ち越しブロックの説明',CARD_SYSTEM_TERM_COLOR:'用語の文字色',
    DEFEAT_CONVERSATIONS:'敗北時の会話割り当て',ENEMY_TRAIT_REACTIONS:'敵の特性による反応',
    ENEMY_AFTERSHOCKS_OVERLOAD:'敵の余韻と行動不能',ENEMY_ORGASM_AFTERSHOCKS_INTENT:'敵の余韻中の行動',
    BGM_BINDINGS:'場面ごとのBGM',AUDIO_SETTINGS:'初期音量と再生設定',SE_MIX:'効果音の音量と間隔',
    hover:'ホバー音の連打間隔',intrusionRemoval:'共通の侵入解除音',parasite:'寄生の抽選候補',intrusion:'侵入の重ね方',
    slimeInfestations:'付与まで音を繰り返す状態',REPEAT_INTENT_UNTIL_APPLIED:'付与待ちの対象',STATUS_TRIGGER_SOUNDS:'状態発動時の効果音',
    TURN_REWIND_SE:'ターンの巻き戻し音',CARD_IMPACTS:'カードの命中音',ENEMY_IMPACTS:'敵の命中音',
    ENEMY_SELECTION_SOUNDS:'敵の選択音',STATUS_REMOVAL_SOUNDS:'状態解除音',OVERLAY_SOUNDS:'付着時の音',
    statusSoundOverrides:'状態付与音の個別指定',gruntAttacks:'下級兵の攻撃音',commonSlime:'スライムの共通攻撃音',
    failedIntentSounds:'行動失敗時の音',attackSounds:'攻撃音の割り当て',intentSounds:'行動音の割り当て',
    VOICE_TRACKS:'ボイスの割り当て',VOICE_FACTORS:'ボイスの優先順',VOICE_RESTRICTIONS:'発声の制約',
    VOICE_COOLDOWN:'クールダウンの音声遷移',TITLE_VOICES:'タイトルのボイス',VICTORY_DEFAULT_VOICE:'勝利時の標準ボイス',
    BASE_VOICE_PROFILES:'ベース音声の指標',weights:'ベースボイスの重み',oralProfiles:'口の状態による目標値',
    afters:'余韻の境界値',epThresholds:'快感値の境界値',reserves:'快感値下限の境界値',FAINTED_BASE_VOICE:'失神時の音源',
};
export const pageNames={
    RIBBON_HUD:{fps:'ゲージの更新頻度',resolution:'ゲージの内部解像度',nameGap:'名前とHPの間隔',retainedBlockRelicIds:'維持色のレリック',blockDuration:'ブロックの減少時間',blockBreakDuration:'盾の破壊時間'},
    PLAYER_DEFINITION:{initialEpProgress:'部位ごとの初期値',startingDeckIds:'初期デッキ',relics:'初期レリック',maxHp:'最大HP',maxEp:'最大EP',maxEnergy:'エナジー上限'},
    NOVEL_CONTROLS:{advance:'次へ',log:'バックログ',hide:'非表示',skip:'スキップ'},
    CONVERSATION_WINDOW:{openDuration:'開く時間',closeDuration:'閉じる時間',backgroundDimDuration:'暗くする時間'},
    NOVEL_PRESENTATION:{fadeInDuration:'明転',fadeOutDuration:'暗転'},
    VOICE_COOLDOWN:{releaseThreshold:'解除音のしきい値',strongReleaseFile:'強い解除音',bands:'指標別の音源'},
    VOICE_RESTRICTIONS:{Death:'死亡',Fainted:'失神',Gagged:'口が塞がっているとき'},
};
export const unwrap=n=>n?.kind==='wrap'?unwrap(n.inner):n;
export const entries=n=>unwrap(n)?.entries?.filter(e=>e.key!=null)??unwrap(n)?.items?.map((node,i)=>({key:String(i),node}))??[];
export const definition=(model,id)=>unwrap(model.declarations.find(d=>d.name===id)?.node);
export function sensitivity(levels,ep,count,bonus){
    let level=0;
    for(const [key,c] of Object.entries(levels)){
        const hit=count>=c.requiredOrgasmCount,full=ep>=c.requiredEpDamage;
        if(c.conditionMode==='and'?hit&&full:hit||full)level=Math.max(level,Number(key));
    }
    return Math.min(5,level)+(bonus>0?1:0);
}
export function bindings(actions){
    const keys=new Map(),mouse=['左クリック','中クリック','右クリック','戻る','進む'];
    for(const [key,c] of Object.entries(actions)){
        if(!c)continue;
        for(const input of [...(c.keys??[]),...(c.buttons??[]).map(b=>mouse[b]??'ボタン '+b),...(['up','down'].includes(c.wheel)?[c.wheel==='up'?'ホイール上':'ホイール下']:[])]){
            const labels=keys.get(input)??new Set();
            labels.add(pageNames.NOVEL_CONTROLS[key]??key);keys.set(input,labels);
        }
    }
    return [...keys].map(([name,items])=>[name,[...items].join(' / '),items.size>1?'重複':'']);
}
export function summarizeDeck(ids){
    const counts=new Map();
    for(const id of ids??[])counts.set(id,(counts.get(id)??0)+1);
    return [...counts].sort((a,b)=>b[1]-a[1]);
}
export function pairLayers(args){
    const [first,second,delayMs,gain=.46]=args;
    return [typeof first==='string'?{sound:first}:first,{sound:second,delayMs,gain}];
}

export const sceneGroups=new Set(['SLIME_OVERLAY_EXCLUSIONS','CARD_TEXT_RENDERING','CARD_FRAME','CARD_RARITY_FINISH','CONVERSATION_WINDOW','NOVEL_PRESENTATION','SMOG_DEFAULTS','SMOG_LAYERS','PLAYER_PORTRAIT','PLAYER_DEFINITION','TURN_START_DRAW_COUNT','TURN_START_EP_RECOVERY','DEFAULT_CHARACTER_PLACEMENT','DEFAULT_PORTRAIT_EP_POINTS','PORTRAIT_OVERLAY_RULES','PORTRAIT_OVERLAY_STYLE','DAMAGE_SPRITE_EFFECTS','EVENT_BATTLES']);
export const fieldNames={
    chainMotion:'連続時の動き',chainSecond:'2か所目の補正',chainResidual:'連続時の余韻補正',desireLoudness:'欲情による声量',epBreath:'呼吸の基準',
    base:'基本値',desireGain:'欲情の加点倍率',afterBonus:'余韻加点',max:'上限',fadeOutSeconds:'フェードアウト（秒）',pauseOnBlur:'非アクティブ時に停止',
    retryCount:'再試行回数',retryDelayMs:'再試行まで（ms）',loadTimeoutMs:'読み込み期限（ms）',bAnchorY:'Bの縦方向の基準',
    scaleResolutions:'表示倍率ごとの文字解像度',cardScale:'カード倍率',resolution:'HD 描画倍率',fhdResolution:'FHD 描画倍率',
    seconds:'1周（秒）',startScale:'登場倍率',minScale:'最小倍率',anchorX:'中心 X',anchorY:'基準 Y',x:'横位置',y:'縦位置',
    delayMs:'開始待ち（ms）',intervalMs:'間隔（ms）',fadeMs:'出現（ms）',shrinkMs:'収縮（ms）',expandMs:'拡大（ms）',
    exitDelayMs:'消去待ち（ms）',exitFadeMs:'消去（ms）',exitIntervalMs:'消去間隔（ms）',mirrorX:'左右反転',
    battleScale:'戦闘中の倍率',displayHeight:'表示高（px）',offsetX:'横補正（px）',offsetY:'縦補正（px）',
    initialHp:'開始時HP',initialEp:'開始時EP',deckIds:'山札',enemyIds:'敵の並び',statuses:'付与する状態',beforeDrawEvents:'ドロー前の進行',
    gapMs:'最短間隔（ms）',repeatGain:'連打時の倍率',intensity:'激しさ',bpm:'テンポ（BPM）',lufs:'声量（LUFS）',requires:'必要条件',gain:'音量倍率',cooldownMs:'再生間隔（ms）',
    heightRatio:'高さ比率',opacity:'不透明度',partScale:'部位別の倍率',maxMarks:'付着上限',turns:'残るターン',spreadRatio:'横ずれの割合',
    rimWidth:'枠の幅',decorationWidth:'縁取り幅',cornerRadius:'角丸',textureResolution:'内部倍率',imageEdgeFade:'画像端のぼかし',
    requiredEpDamage:'必要な累計快感値',requiredOrgasmCount:'必要な絶頂回数',epDamageMultiplier:'感度倍率',conditionMode:'条件の組み合わせ',
    desire:'欲情Lv',turnedOn:'発情',blendGain:'組み合わせの加点',blendLimit:'加点上限',after:'余韻',starvation:'飢餓',chain:'連続絶頂',
    insertion:'挿入',intrusion:'侵入',parasiteCap:'寄生上限',parasiteHalf:'寄生の半飽和数',epBonus:'快感値補正',floorBonus:'下限補正',
    defaultMaster:'マスター',defaultSe:'効果音',defaultVoice:'ボイス',defaultBgm:'BGM',maxVolume:'音量上限',defaultBgmBaseVolume:'BGM基準倍率',
};
export function soundValue(node,model,pending,seen=new Set()){
    const n=unwrap(node);
    if(!n||seen.has(n))return;
    if(pending?.has(n))return pending.get(n);
    const read=x=>soundValue(x,model,pending,new Set([...seen,n]));
    if(n.kind==='object'){
        const result={};
        for(const e of n.entries){
            if(e.key==null)Object.assign(result,read(e.node.inner??e.node));
            else result[e.key]=read(e.node);
        }
        return result;
    }
    if(n.items)return n.items.map(read);
    if(n.callee==='pair')return pairLayers(n.args.map(read));
    if(n.value!==undefined)return n.value;
    return read(definition(model,n.source?.replace(/^\.\.\./,'')));
}
export function soundRows(cue,label='',rows=[]){
    if(typeof cue==='string')rows.push([label,[{sound:cue}]]);
    else if(cue?.sound)rows.push([label,[cue]]);
    else if(Array.isArray(cue)&&cue.length&&cue.every(i=>i?.sound))rows.push([label,cue]);
    else if(cue?.choices)cue.choices.forEach((part,i)=>soundRows(part,label+' 候補 '+(i+1),rows));
    else if(cue&&typeof cue==='object')for(const [k,v] of Object.entries(cue))soundRows(v,[label,k].filter(Boolean).join(' / '),rows);
    return rows;
}

// Match the two consecutive plays in the game for the selected channel.
export function soundPair(sound,mix,delayMs){
    const take=[{sound}];
    const gain=repeatVolume(mix,delayMs);
    if(gain!==undefined)take.push({sound,delayMs,gain});
    return take;
}
