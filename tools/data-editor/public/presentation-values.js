export const studioTitles={
    BATTLE_BACKGROUNDS:'戦闘背景の割り当て',BATTLE_ENTRANCE:'戦闘開始の演出',BATTLE_ACTION_TIMING:'敵の行動間隔',
    BLOCK_PRESENTATION:'ブロックの獲得・防御・破壊',REWARD_RARITY_DROP_RATES:'報酬の抽選割合',
    CARD_CATEGORY_NAMES:'カード属性の名前',CARD_CATEGORY_COLORS:'カード属性の色',
    ENEMY_INTENT_COLORS:'行動予告の色',ENEMY_INTENT_TEXT:'行動予告の文字サイズ',
    END_TURN_PROMPT:'ターン終了ボタンの明滅',CARD_HOVER:'手札ホバーと対象外の敵',CARD_INSPECTION:'長押しと一覧のカード拡大',
    PLAYER_PORTRAIT_FLASH:'立ち絵の点滅',TUTORIAL_TIP_PRESENTATION:'チュートリアルの暗転と入力待ち',
    RELIC_HUD_LAYOUT:'レリックの配置',PLAYER_STATUS_HUD_LAYOUT:'状態異常の配置',ICON_HUD_LAYOUT:'アイコンの間隔と折り返し',
    RIBBON_HUD:'ゲージとブロック'
};
export const hex=n=>typeof n==='number'?'#'+n.toString(16).padStart(6,'0'):n;
export const clamp=n=>Math.min(1,Math.max(0,n));
export const ratio=(time,duration)=>duration>0?clamp(time/duration):1;
export const pct=n=>Number((n*100).toFixed(2))+'%';
export const rarityLabels={common:'コモン',uncommon:'アンコモン',rare:'レア'};
// RewardScene rolls in this order. Unallocated probability falls back to common.
export function rewardShares(rates){
    const shares={};let cursor=0,used=0;
    for(const key of Object.keys(rarityLabels)){
        cursor+=rates[key]??0;
        shares[key]=Math.max(0,clamp(cursor)-used);
        used+=shares[key];
    }
    shares.common+=1-used;
    return {shares,total:cursor};
}
export function promptBrightness(t,c){
    const wave=(1-Math.cos(t/Math.max(1,c.cycleDuration)*Math.PI*2))/2;
    return Math.round(255*(1-(1-clamp(c.minBrightness))*wave))/255;
}
export function holdProgress(t,c){
    if(t>=c.openMs)return 1;
    return t<c.progressStartMs?0:ratio(t,Math.max(1,c.openMs));
}
export function tintMs(c,cycle){
    return Math.min(Math.max(1,cycle)*Math.min(.9,Math.max(.05,c.tintRatio)),Math.max(0,c.maxTintDuration));
}
export function actionStarts(minimum,lengths){
    let next=0;
    return lengths.map(duration=>{
        const start=next,wait=Math.max(0,minimum-duration);
        next+=duration+wait;
        return {start,duration,wait};
    });
}
export function reorder(order,from,to){
    const result=order.slice();
    result.splice(to,0,...result.splice(from,1));
    return result;
}

export function pulseBounds(pulses,i,key){
    const p=pulses[i];
    const [min,max]=key==='start'?[pulses[i-1]?.end??0,p.end-.01]:[p.start+.01,pulses[i+1]?.start??1];
    return [Math.max(0,Math.ceil(min*100-1e-8)/100),Math.min(1,Math.floor(max*100+1e-8)/100)];
}
