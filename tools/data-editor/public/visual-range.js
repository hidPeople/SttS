import {numericPolicy} from './field-policy.js';

// Generic detail forms share the same controls as the dedicated previews.
// Keep gameplay, probability and audio values out of the visual editor.
const visualGroups = new Set([
    'MAP_DISPLAY','MAP_TRAPS',
    'BATTLE_ENTRANCE','BATTLE_ACTION_TIMING','BLOCK_PRESENTATION','CARD_ARTWORK','CARD_FRAME','CARD_RARITY_FINISH',
    'CARD_TACTICS_UI','DEFAULT_PORTRAIT_EP_POINTS','DEFAULT_CHARACTER_PLACEMENT','CHARACTER_PORTRAITS',
    'CONVERSATION_THEMES','CONVERSATION_APPEARANCE','NOVEL_AUTO','CONVERSATION_TRANSITIONS','SMOG_LAYERS',
    'SMOG_DEFAULTS','CONVERSATION_WINDOW','NOVEL_PRESENTATION','NOVEL_CONTROLS','ENEMY_SPRITES',
    'PORTRAIT_OVERLAY_RULES','PORTRAIT_OVERLAY_STYLE','EP_HEART_EFFECT','PORTRAIT_SIGIL_EFFECT','PLAYER_PORTRAIT','PORTRAIT_TOUCH',
    'REACTION_UI','EFFECT_SPRITES','DAMAGE_SPRITE_EFFECTS','ENEMY_INTENT_TEXT','CRAYON_ANIMATION',
    'HAND_BACKGROUND','END_TURN_PROMPT','CARD_HOVER','CARD_INSPECTION','PLAYER_PORTRAIT_RENDERING',
    'PORTRAIT_IDLE_MOTION','CARD_TEXT_RENDERING','SELECTION_GLOW','RELIC_HUD_LAYOUT','PLAYER_STATUS_HUD_LAYOUT',
    'PLAYER_PORTRAIT_FLASH','PLAYER_PORTRAIT_HOVER','TUTORIAL_TIP_PRESENTATION','ICON_HUD_LAYOUT','ICON_APPEARANCE','RIBBON_HUD',
]);
export const visualField = (group,key) => visualGroups.has(group) ||
    (['TUTORIAL_TIPS','ENEMY_DEFINITIONS','GRUNT_DEFINITION','CONVERSATIONS'].includes(group)
    && /^(?:x|y|width|height|displayHeight|battleScale|attackAnimationTimeScale|offset[XY]|scale|backgroundDim|shakeDurationMs|shakeStartMs)$/.test(key));

// These are convenient travel distances, not validation rules. Keep a stable
// track while dragging and extend it for values typed beyond the initial span.
export function visualBounds(key,value,{group,min,max,step,title=''}={}) {
    const policy=numericPolicy(key,{declaration:group});
    const unit=Number(step)||Number(policy.step)||(/scale|ratio|alpha|zoom|resolution|strength|opacity/i.test(key) ? .01 : 1);
    const signed=/offset|shift|speed|angle|drift|rotation|anchor|^x$|^y$|^bottomYStep$/i.test(key);
    const size=Math.abs(value);
    let span;
    if((/(Ms|Duration|Stagger)$/.test(key)&&key!=='redrawDuration')||/ms/i.test(title))span=size>600?2400:600;
    else if(group==='TUTORIAL_TIPS'&&(key==='x'||key==='y'))span=key==='x'?1280:720;
    else if(key==='anchorX')span=1280;
    else if(key==='anchorY')span=720;
    else if(/angle|rotation/i.test(key))span=180;
    else if(/frameRate|^fps$/i.test(key))span=60;
    else if(/fontSize/i.test(key))span=48;
    else if(/scale|zoom|resolution|strength/i.test(key)&&size<5)span=3;
    else if(/speed/i.test(key))span=120;
    else if(/count|stacks|columns|samples/i.test(key))span=24;
    else if(unit<1&&size<=1)span=1;
    else if(unit<1&&size<=5)span=5;
    else if(size<=32)span=64;
    else if(size<=128)span=256;
    else span=/Y$|height/i.test(key)?720:1280;
    const start=min??(policy.exclusiveMin?policy.min+unit:policy.min)??(signed||value<0?-span:0);
    const end=max??policy.max??Math.max(span,Math.ceil(size*1.5),start+unit*20);
    return {min:start,max:end,step:unit};
}

const bindings=new WeakMap();
export function syncVisualRange(input) { bindings.get(input)?.(); }

export function bindVisualRange(input,host,key,options={}) {
    const range=host.ownerDocument.createElement('input');
    range.type='range';
    range.className='visual-range';
    const title=options.title||input.getAttribute('aria-label')||key;
    range.setAttribute('aria-label',title+' スライダー');
    let bounds;
    function sync() {
        const value=input.value===''?options.automatic?.():input.valueAsNumber;
        range.disabled=input.disabled||!Number.isFinite(value);
        if(range.disabled)return;
        if(!bounds||options.dynamic){
            const min=input.min!==''?Number(input.min):undefined;
            const max=input.max!==''?Number(input.max):undefined;
            bounds=visualBounds(key,value,{min,max,step:input.step,...options});
        }
        // If an outlying value was typed, do not shorten the track again
        // on the first pointer move. Keep the same tick grid on both sides.
        const {step}=bounds;
        if(value<bounds.min)bounds.min=+(bounds.min-Math.ceil((bounds.min-value)/step)*step).toFixed(9);
        if(value>bounds.max)bounds.max=+(bounds.max+Math.ceil((value-bounds.max)/step)*step).toFixed(9);
        const {min,max}=bounds;
        if(+range.min!==min||range.min==='')range.min=min;
        if(+range.max!==max||range.max==='')range.max=max;
        if(+range.step!==step)range.step=step;
        if(range.valueAsNumber!==value)range.value=value;
        range.title=title+'　'+value+'（'+min+' ～ '+max+'）';
        range.setAttribute('aria-valuetext',String(value));
    }
    // The number remains the only editor. Never save the draft just by
    // opening the page, or once per frame during a drag.
    range.oninput=()=>{
        input.value=range.value;
        input.dispatchEvent(new Event('input',{bubbles:true}));
    };
    range.onchange=()=>input.dispatchEvent(new Event('change',{bubbles:true}));
    input.addEventListener('input',sync);
    input.addEventListener('change',sync);
    bindings.set(input,sync);
    host.append(range);
    sync();
    return range;
}
