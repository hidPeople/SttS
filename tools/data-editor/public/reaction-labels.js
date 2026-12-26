export const reactionStyles = { cloud:'白墨のわた雲', wing:'小悪魔の羽', milk:'いちごミルク', heart:'とろけるハート', honey:'蜜のゲージ', memo:'ちぎり紙のメモ', pant:'息も絶え絶え', dizzy:'立ちくらみ', pulse:'最後の鼓動', splash:'紅蜜のしぶき', avalanche:'ハート雪崩', breach:'蜜の決壊', overload:'感覚の飽和', rupture:'裂ける脈拍', bleed:'滲む思考', nectar:'とろける雫', burst:'恋の破裂音', gasp:'かすれた息' };
export const reactionGroups = {
    REACTION_TABLES:'場面別の反応', REACTION_ROUTES:'カードの判定順', REACTION_UI:'位置・時間・タッチ', REACTION_SHAPES:'形状・しっぽ',
    SILENT_REACTION:'失神時', NO_SPEECH:'発話できない時の代替',
};
export const touchEvents={
    head:{label:'頭タッチ',entry:'battle.portraitHeadTouch'},
    sigil:{label:'淫紋タッチ',entry:'battle.portraitSigilTouch'},
    body:{label:'部位タッチ',entry:'battle.portraitBodyTouch'},
};
export const reactionTables = {
    idle:'放置', portrait:'立ち絵ホバー', blocked:'使用不可', exhaustion:'疲弊時の共通反応', craving:'快楽渇望',
    remedy:'対処・自身に快感値',escape:'脱出',focus:'対処・その他',damage:'敵にダメージ',
    enemyEp:'敵に快感値',bothEp:'双方に快感値',selfEp:'自身に快感値',heldSelf:'我慢値ありの自傷',hold:'イキ我慢',utility:'補助',
    physiology:'生理',charm:'誘惑',
};
export const cryNames={sharp:'叫び Lv1 鋭角',twitch:'叫び Lv2 ひきつり',double:'叫び Lv3 二重の角',loose:'ふにゃ Lv1 緩み',waist:'ふにゃ Lv2 くびれ',lean:'ふにゃ Lv3 片寄り'};
export const reactionSettings = {
    verticalJa:'日本語を縦書きにする',
    touchGap:'タッチ範囲との間隔（px）', enemyLimit:'右位置上限',
    thoughtTransparency:'思考の枠の透明度（%）',speechTransparency:'台詞の枠の透明度（%）',
    thoughtTextTransparency:'思考の文字の透明度（%）',speechTextTransparency:'台詞の文字の透明度（%）',
    thoughtLength:'思考の全体長（%）', bodyToMiddle:'本体から中丸（px）', middleToSmall:'中丸から小丸（px）', speechLength:'台詞の基準長（px）', thoughtFollow:'思考の自動追尾（%）', speechFollow:'台詞の自動追尾（%）',
    thoughtLeadMs:'本体が出るまで（ms）', fontSize:'文字サイズ（px）', left:'部位未設定時の左端（px）', cardGap:'手札との間隔（px）',
    idleMs:'放置と再抽選の間隔（ms）', idleIntensityBelow:'放置する声の指標（未満）', touchMs:'タッチの表示時間（ms）',
    touchHeartFrom:'繰り返しに切り替える回数', head:'頭', headExcited:'頭（息も絶え絶え・興奮状態）', body:'刺激部位・淫紋', repeated:'繰り返し',
};
export const flags={
    Invasion:'侵襲',Desire:'欲求',Infestation:'寄生合計',BoundOrConnected:'拘束・接続中',attack:'攻撃',lust:'欲情',caress:'愛撫',noMotion:'不動',skill:'スキル',
    Aroused:'興奮状態',Gagged:'口が塞がっている',Battered:'満身創痍',Breathless:'息も絶え絶え',
    DesperateToCum:'快楽渇望',Frustrated:'快楽焦燥',MultipleOrgasmsTorture:'連続アクメ拷問',
    sameCardName:'直前と同名のカード',selfOnly:'自身だけに快感値',orgasmCrisis:'連続アクメ拷問またはイキ地獄',
    sexToy:'性玩具',male:'男性型',softBody:'軟体',willPeak:'自身が絶頂予定',edgingAddiction:'寸止め中毒あり',arousalLevel:'欲情Lv1以上',heldFull:'我慢値が最大EP以上',held:'我慢値あり',
    enemyHp:'敵にダメージ',selfEp:'自身に快感値',enemyEp:'敵に快感値',remedy:'対処',utility:'補助',
    physiology:'生理',hold:'イキ我慢を付与',escape:'脱出中を付与',charm:'誘惑を付与',energy:'エナジー不足',
    peakedThisTurn:'このターンに絶頂',paidAftershocks:'余韻で消費',cravingLock:'快楽渇望で不可',boundLock:'拘束で不可',mouthLock:'口が使えない',
    connectionLock:'部位・拘束条件が不一致',arousalLock:'興奮条件が不一致',
};
export const reactionWhen = row => (row?.entries?.find(e=>e.key==='when')?.node.items??[])
    .map(n=>flags[n.value]??n.value).join(' ＋ ') || '指定なし';
