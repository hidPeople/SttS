// Only the data imports of the shared renderer are redirected here.
// Keep the objects captured by ribbonMotion at module initialization stable.
export const RIBBON_HUD={epFlex:{},epRim:{},enemyPulses:[]};
export const CARD_HOVER={};
export const BATTLE_BACKGROUNDS={},BATTLE_ENTRANCE={};
export function bindPresentation(group,config){
    if(group==='CARD_HOVER') Object.assign(CARD_HOVER,config);
    if(group==='RIBBON_HUD'){
        const {epFlex,epRim,...rest}=config;
        Object.assign(RIBBON_HUD.epFlex,epFlex);
        Object.assign(RIBBON_HUD.epRim,epRim);
        Object.assign(RIBBON_HUD,rest);
    }
}

// Tool previews pass the selected HD/FHD scale and the edited points explicitly.
export const renderScale=1, CARD_TEXT_RENDERING={scaleResolutions:[]};
