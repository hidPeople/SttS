import path from 'node:path';
import ts from 'typescript';
import { referenceFieldRule } from './public/reference-fields.js';

// Use structured keys only. A translated line or a move with the same name is not a reference.
const targets = {
    bgm:'BGM_TRACKS', cards:'CARD_DEFINITIONS', enemies:'ENEMY_DEFINITIONS', relics:'RELIC_DEFINITIONS',
    statuses:'STATUS_DESCRIPTIONS', battles:'EVENT_BATTLES', conversations:'CONVERSATIONS', playerStates:'PLAYER_STATE_CONDITIONS',
    enemySprites:'ENEMY_SPRITES', effectSprites:'EFFECT_SPRITES', characterSprites:'CHARACTER_PORTRAITS',
    intentPools:'INTENT_POOL_NAMES', soundEffects:'SE_FILES', voices:'VOICE_TRACKS',
};
const fields = {
    status:'STATUS_DESCRIPTIONS', statuses:'STATUS_DESCRIPTIONS', requiredStatus:'STATUS_DESCRIPTIONS',
    attackAttribute:'DAMAGE_SPRITE_EFFECTS', portrait:'CHARACTER_PORTRAITS', enemyId:'ENEMY_DEFINITIONS',
    sound:'SE_FILES', categories:'CARD_CATEGORY_NAMES', rarity:'CARD_RARITY_FINISH',
};
const sameKey = {
    CARD_ARTWORK:'CARD_DEFINITIONS', CARD_ARTWORK_VARIANTS:'CARD_ARTWORK', CARD_CATEGORY_COLORS:'CARD_CATEGORY_NAMES',
    CONVERSATION_EVENTS:'CONVERSATIONS', SE_MIX:'SE_FILES', BASE_VOICE_PROFILES:'VOICE_TRACKS',
    ENEMY_SELECTION_SOUNDS:'ENEMY_DEFINITIONS', attackSounds:'ENEMY_DEFINITIONS', intentSounds:'ENEMY_DEFINITIONS',
    failedIntentSounds:'ENEMY_DEFINITIONS', STATUS_TRIGGER_SOUNDS:'STATUS_DESCRIPTIONS',
    STATUS_REMOVAL_SOUNDS:'STATUS_DESCRIPTIONS', statusSoundOverrides:'STATUS_DESCRIPTIONS',
};
const cues=new Set(['TURN_REWIND_SE','OVERLAY_SOUNDS','STATUS_TRIGGER_SOUNDS','statusSoundOverrides','STATUS_REMOVAL_SOUNDS',
    'intrusionRemoval','parasite','intrusion','gruntAttacks','commonSlime','attackSounds','intentSounds','failedIntentSounds',
    'ENEMY_SELECTION_SOUNDS','CARD_IMPACTS','ENEMY_IMPACTS']);
const unwrap=n=>{
    while(n && (ts.isAsExpression(n)||ts.isSatisfiesExpression(n)||ts.isParenthesizedExpression(n)))n=n.expression;
    return n;
};
const variables=file=>file.statements.filter(ts.isVariableStatement).flatMap(s=>[...s.declarationList.declarations]).filter(d=>d.initializer&&ts.isIdentifier(d.name));
function scan(file) {
    const rows=[];
    const isVoice=file.fileName.endsWith('/voices.ts')||file.fileName.endsWith('\\voices.ts');
    for(const d of variables(file)){
        const group=d.name.text;
        let value=unwrap(d.initializer);
        if(ts.isCallExpression(value)&&['defineCardRegistry','defineRelicRegistry'].includes(value.expression.text))
            value=unwrap(value.arguments[0]);
        function row(key,node){
            const refs=[],aliases=[];
            const link=(name,k)=>{if(name&&k)refs.push([name,k]);};
            if(key)link(sameKey[group],key);
            if(group==='CHARACTER_PORTRAITS'&&node&&ts.isStringLiteralLike(node))link(group,node.text);
            if(group==='BATTLE_BACKGROUNDS'&&key==='events')for(const item of node.properties??[])link('EVENT_BATTLES',item.name?.text);
            const fieldTarget=(field)=>targets[referenceFieldRule(field,group)?.[0]]??fields[field];
            function visit(n,target){
                if(!n)return;
                if(ts.isStringLiteralLike(n)){
                    if(target)link(target,n.text);
                    else if(cues.has(group))link('SE_FILES',n.text);
                    else if(isVoice||group==='FAINTED_BASE_VOICE'){
                        const tag=n.text.split(/[<>=]/)[0];
                        if(tag.endsWith('.mp3'))link('VOICE_TRACKS',tag);
                        else if(tag.startsWith('card:'))link('CARD_DEFINITIONS',tag.slice(5));
                        else {
                            link('STATUS_DESCRIPTIONS',tag.replace(/^cause:/,''));
                            link('PLAYER_STATE_CONDITIONS',tag);
                        }
                    }
                    return;
                }
                if(ts.isObjectLiteralExpression(n)&&group==='PORTRAIT_FACTORS'){
                    const type=n.properties.find(p=>p.name?.text==='type')?.initializer?.text;
                    const factors=n.properties.find(p=>p.name?.text==='factors');
                    if(type&&factors){visit(factors.initializer,fieldTarget(type));return;}
                }
                if(ts.isPropertyAssignment(n)){
                    const field=n.name.text;
                    if(field==='comboRules')for(const prop of n.initializer.properties??[])link('RULE_TIP_TEXT','comboRules.'+prop.name?.text);
                    if(field==='backgroundTransition')refs.push(['CONVERSATION_TRANSITIONS',null]);
                    if(group==='CONVERSATIONS' && (field==='heartbeat'||field==='backgroundTransition')){
                        const option=key=>n.initializer.properties?.find(p=>p.name?.text===key)?.initializer;
                        if(field==='heartbeat' && option('sound')?.kind!==ts.SyntaxKind.FalseKeyword)link('SE_FILES',option('tone')?.text??'sigil');
                        if(option('type')?.text==='rewind' && option('rewindSound')?.kind!==ts.SyntaxKind.FalseKeyword)
                            refs.push(['TURN_REWIND_SE',null]);
                    }
                    if(field==='smog'||field==='smogSettings')refs.push(['SMOG_LAYERS',null],['SMOG_DEFAULTS',null]);
                    if(group==='CONVERSATIONS' && (field==='baseVoice'||field==='file'))visit(n.initializer,'VOICE_TRACKS');
                    else visit(n.initializer,fieldTarget(field));
                    return;
                }
                if(ts.isIdentifier(n)){
                    if(n.text!==group)aliases.push([n.text,target]);
                    return;
                }
                if(ts.isPropertyAccessExpression(n)&&ts.isIdentifier(n.expression)){
                    link(n.expression.text,n.name.text);return;
                }
                if(ts.isCallExpression(n)){
                    const helper=n.expression.text;
                    if(helper==='l')return;
                    if(helper==='effect'&&group==='CARD_DEFINITIONS')link('CARD_EFFECT_TEXT',n.arguments[0]?.text);
                    if(helper==='condition'&&group==='CARD_DEFINITIONS')link('CARD_CONDITION_NAMES',n.arguments[0]?.text);
                    for(const [i,arg] of n.arguments.entries()){
                        const kind=helper==='softBodyIntrusionReaction'&&i===1?'STATUS_DESCRIPTIONS':target;
                        visit(arg,kind);
                    }
                    return;
                }
                ts.forEachChild(n,part=>visit(part,target));
            }
            if(node)visit(node,group==='DEFEAT_CONVERSATIONS'?'CONVERSATIONS':fieldTarget(key));
            rows.push({group,key,refs,aliases,value:node&&ts.isStringLiteralLike(node)?node.text:undefined});
        }
        if(ts.isObjectLiteralExpression(value)){
            for(const prop of value.properties)if(ts.isPropertyAssignment(prop)&&prop.name.text)
                row(prop.name.text,prop.initializer);
            row(null,undefined);
        }else if(ts.isArrayLiteralExpression(value)){
            value.elements.forEach((item,i)=>row(String(i),item));
            row(null,undefined);
        }else row(null,value);
    }
    return rows;
}

// SourceFile identity survives unrelated edits. Scalar drafts can be newer than the compiler program.
export function relatedIndex(root,files) {
    const cache=new Map();
    let result;
    return (program,drafts)=>{
        const names=[...files,'src/models/cardTactics.ts'];
        for(const file of names){
            const original=program.getSourceFile(path.join(root,file));
            if(!original)continue;
            const text=drafts[file]?.source??original.text;
            if(cache.get(file)?.text===text)continue;
            const source=text===original.text?original:ts.createSourceFile(file,text,ts.ScriptTarget.Latest);
            cache.set(file,{text,rows:scan(source)});
            result=undefined;
        }
        if(result)return result;
        const pages=[],byName=new Map(),edges=new Map(),pending=[];
        for(const [file,{rows}] of cache){
            if(file==='src/models/cardTactics.ts')continue;
            for(const row of rows){
                const {group,key}=row;
                if(!byName.has(group))byName.set(group,new Map());
                const index=pages.length;
                byName.get(group).set(key,index);
                pages.push([file,group,key]);pending.push(row);
            }
        }
        const find=(name,key=null)=>byName.get(name)?.get(key);
        function connect(from,to){
            if(from==null||to==null||from===to)return;
            if(!edges.has(from))edges.set(from,new Set());
            edges.get(from).add(to);
        }
        for(const [id,row] of pending.entries()){
            for(const [name,k] of row.refs)connect(id,find(name,k));
            for(const [alias,target] of row.aliases){
                const idx=find(alias);
                if(idx==null||pending[idx].group===row.group)continue;
                connect(id,idx);
                if(target)for(const member of byName.get(alias).values()){
                    const literal=pending[member].value;
                    if(literal)connect(id,find(target,literal));
                }
            }
        }
        // Follow reusable definitions and the sprite selected by an attack attribute.
        for(const [id,row] of pending.entries()){
            if(row.group==='TIP_CATALOG')continue;
            const seen=new Set([id]);
            function follow(index){
                if(seen.has(index))return;
                seen.add(index);
                for(const to of edges.get(index)??[])connect(id,to);
                for(const [alias] of pending[index].aliases){
                    for(const member of byName.get(alias)?.values()??[])follow(member);
                }
            }
            for(const [alias] of row.aliases)for(const member of byName.get(alias)?.values()??[])follow(member);
            for(const to of edges.get(id)??[]){
                if(pending[to].group==='DAMAGE_SPRITE_EFFECTS'){
                    for(const sprite of edges.get(to)??[])if(pending[sprite].group==='EFFECT_SPRITES')connect(id,sprite);
                }
            }
        }
        // Dependencies of live previews that do not appear in a data field.
        const tactics=cache.get('src/models/cardTactics.ts')?.rows.filter(r=>r.group==='tacticSounds'&&r.value)??[];
        for(const {key,value} of tactics){
            const fields=key==='recall'?['returnFromDiscard']:['shadeAlpha','inspect','take','discard','revealDuration','revealStagger','inspectScale','slotScale','inspectGroupGap','takeColor','discardColor'];
            for(const k of fields)connect(find('CARD_TACTICS_UI',k),find('SE_FILES',value));
        }
        for(const k of ['transformInDuration','transformOutDuration'])connect(find('CARD_TACTICS_UI',k),find('SE_FILES','use'));
        for(const [a,b] of [
            ['CONVERSATION_APPEARANCE','CONVERSATION_THEMES'],['NOVEL_AUTO','CONVERSATION_THEMES'],
            ['CONVERSATIONS','NOVEL_AUTO'],['CONVERSATIONS','CONVERSATION_APPEARANCE'],
            ['BATTLE_ENTRANCE','BATTLE_BACKGROUNDS'],['BATTLE_ENTRANCE','PLAYER_PORTRAIT'],
            ['BATTLE_ACTION_TIMING','ENEMY_DEFINITIONS'],['ENCOUNTER_RULES','ENEMY_DEFINITIONS'],
            ['ENEMY_DEFINITIONS','ENEMY_INTENT_TEXT'],['ENEMY_DEFINITIONS','ENEMY_INTENT_COLORS'],
            ['PORTRAIT_TOUCH','DEFAULT_PORTRAIT_EP_POINTS'],['PORTRAIT_TOUCH','HEAD_TOUCH_VOICE_RULE'],
            ['PORTRAIT_FACTORS','CHARACTER_PORTRAITS'],['CHARACTER_PORTRAITS','DEFAULT_CHARACTER_PLACEMENT'],
            ['CHARACTER_PORTRAITS','DEFAULT_PORTRAIT_EP_POINTS'],['CHARACTER_PORTRAITS','PLAYER_PORTRAIT'],
            ['PLAYER_PORTRAIT_RENDERING','CHARACTER_PORTRAITS'],['PLAYER_PORTRAIT_HOVER','CHARACTER_PORTRAITS'],
            ['PORTRAIT_IDLE_MOTION','CHARACTER_PORTRAITS'],['PLAYER_PORTRAIT_FLASH','CHARACTER_PORTRAITS'],
            ['EP_HEART_EFFECT','DEFAULT_PORTRAIT_EP_POINTS'],['PORTRAIT_OVERLAY_RULES','DEFAULT_PORTRAIT_EP_POINTS'],
            ['TUTORIAL_TIP_PRESENTATION','TUTORIAL_TIPS'],['PLAYER_DEFINITION','TURN_START_DRAW_COUNT'],
            ['PLAYER_DEFINITION','TURN_START_EP_RECOVERY'],['CARD_FRAME','CARD_TEXT_RENDERING'],
            ['CARD_INSPECTION','CARD_FRAME'],['CARD_HOVER','CARD_FRAME'],['CARD_SYSTEM_TERMS','CARD_SYSTEM_TERM_COLOR'],
            ['ENEMY_STATUS_TARGETS','ENEMY_STATUS_TIMINGS'],['BLOCK_PRESENTATION','BLOCK_SOUND_GAP_MS'],
            ['BGM_TRACKS','AUDIO_SETTINGS'],['SE_MIX','AUDIO_SETTINGS'],['VOICE_TRACKS','AUDIO_SETTINGS'],
            ['VOICE_TRACKS','VOICE_RESTRICTIONS'],['VOICE_TRACKS','VOICE_FACTORS'],
            ['BASE_VOICE_PROFILES','weights'],['BASE_VOICE_PROFILES','epThresholds'],['BASE_VOICE_PROFILES','reserves'],
            ['SMOG_DEFAULTS','SMOG_LAYERS'],['RELIC_HUD_LAYOUT','ICON_HUD_LAYOUT'],['PLAYER_STATUS_HUD_LAYOUT','ICON_HUD_LAYOUT'],
            ['ENEMY_INTENT_TEXT','ENEMY_INTENT_COLORS'],['PORTRAIT_OVERLAY_RULES','PORTRAIT_OVERLAY_STYLE'],
            ['CARD_ARTWORK','CARD_FRAME'],['CARD_ARTWORK','CARD_RARITY_FINISH'],['CARD_TACTICS_UI','CARD_FRAME'],
            ['RIBBON_HUD','BLOCK_PRESENTATION'],['CONVERSATIONS','CONVERSATION_WINDOW'],['CONVERSATIONS','CONVERSATION_THEMES']])
            connect(find(a),find(b));
        // Parallel labels for the same part appear in separate editor pages.
        for(const [key,id] of byName.get('BODY_PART_NAMES')??[])if(key)for(const name of ['BODY_PART_DEFAULT_NAMES','BODY_PART_MENU_NAMES','BODY_PART_STAT_PART'])connect(id,find(name,key));
        const used=[...new Set([...edges].flatMap(([i,ids])=>[i,...ids]))];
        const index=new Map(used.map((id,i)=>[id,i]));
        return result={pages:used.map(i=>pages[i]),edges:[...edges].map(([i,ids])=>[index.get(i),...[...ids].map(j=>index.get(j))])};
    };
}
