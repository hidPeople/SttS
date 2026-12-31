import {mapRange} from './map-fields.js';
// UI-only guidance. Bounds are warnings, never browser min/max constraints.
export function isColorField(key, declaration) {
    return /colors?$/i.test(key) || ['surface', 'accent'].includes(key) || declaration === 'CARD_CATEGORY_COLORS'
        || declaration === 'BLOCK_PRESENTATION' && ['shieldFill','shieldEdge','highlight'].includes(key)
        || declaration === 'CARD_RARITY_FINISH' && ['base', 'shadow', 'highlight'].includes(key)
        || declaration === 'CARD_FRAME' && key === 'background';
}
// Hex values get a palette even when their type is restricted.
export function paletteValue(node,key,declaration) {
    if(node.kind==='string') {
        if(/^#[\da-f]{6}$/i.test(node.value))return node.value;
        if(isColorField(key,declaration) || declaration==='ENEMY_INTENT_COLORS' ||
            declaration==='CONVERSATION_THEMES' && ['quote','narration','user','outline'].includes(key))return '#000000';
    }
    if(node.kind==='number' && (isColorField(key,declaration)||/^0x[\da-f]{6}$/i.test(node.source))) {
        return Number.isInteger(node.value)&&node.value>=0&&node.value<=0xffffff
            ? '#'+node.value.toString(16).padStart(6,'0') : '#000000';
    }
}
// A union such as number | false | true or SoundId | Layer[] is
// represented by one schema per literal. Keep all alternatives of this kind.
export function scalarVariant(variants, node) {
    if (!['string', 'number', 'boolean'].includes(node?.kind)) return;
    const choices = variants.filter(v => v.kind === 'enum' && v.values.some(x => typeof x === node.kind));
    if (!choices.length) return;
    const selected = choices.find(v => v.values.includes(node.value)) ?? choices[0];
    const values = [...new Set(choices.flatMap(v => v.values).filter(x => typeof x === node.kind))];
    return { ...selected, values };
}

export function numericPolicy(key, context = {}) {
    if(context.declaration?.startsWith('MAP_'))return mapRange(key,context.declaration);
    if (context.declaration === 'REACTION_UI') {
        if (key === 'touchGap') return { step: 1, min: -80 };
        if (key === 'thoughtLength') return {step:1,min:50,max:150};
        if (key === 'bodyToMiddle') return {step:1,min:15,max:55};
        if (key === 'middleToSmall') return {step:1,min:12,max:55};
        if (key === 'speechLength') return {step:1,min:12,max:60};
        if (['thoughtFollow','speechFollow','thoughtTransparency','speechTransparency','thoughtTextTransparency','speechTextTransparency'].includes(key)) return { step: 1, min: 0, max: 100 };
    }
    if (context.declaration === 'REACTION_SHAPES' && ['follow','transparency','textTransparency'].includes(key)) return { step: 1, min: 0, max: 100 };
    if (context.declaration === 'ENEMY_INTENT_TEXT') return { step: 1, min: 1 };
    if (context.declaration==='ENCOUNTER_RULES') {
        if (key==='threatPower') return {step:0.1,min:0,max:8};
        if (key==='maxEnemies') return {step:1,min:1,max:3,integer:true};
    }
    if (context.declaration === 'MARKED_SENSITIVITY_MULTIPLIER' || key === 'MARKED_SENSITIVITY_MULTIPLIER') return { step: 0.1, min: 1 };
    if (['ENEMY_AFTERSHOCKS_OVERLOAD', 'CONVERSATION_EVENTS'].includes(context.declaration) && key === 'stacks') return { step: 1, min: 1, integer: true };
    if (context.declaration === 'SE_MIX' && ['gain','repeatGain'].includes(key)) return { step: 0.01, min: 0 };
    if (context.declaration === 'SE_MIX' && key === 'gapMs') return { step: 1, min: 0 };
    if (context.declaration === 'SE_MIX' && ['startMs','endMs','crossfadeMs','fadeOutMs'].includes(key))
        return { step: 1, min: key === 'endMs' ? 1 : 0, integer: true };
    if (context.declaration==='CONVERSATIONS'){
        if (['zoom','strength','blur'].includes(key))return {step:.01,min:key==='zoom'?1:0};
        if (['delayMs','cycleMs','durationMs','count'].includes(key))return {step:1,min:key==='cycleMs'?1:0,integer:true};
    }
    if (key === 'wakeDarkAt') return { step: 0.01, min: 0.01, max: 0.99 };
    if (key === 'jaggedTeeth') return { step: 1, min: 1, max: 100 };
    if (['jaggedHeight', 'wakeFeather', 'shakeStartMs', 'shakeDurationMs'].includes(key)) return { step: 1, min: 0 };
    if (context.declaration === 'CONVERSATION_TRANSITIONS' && key === 'at') return { step: 0.01, min: 0, max: 1 };
    if (key === 'backgroundDimDelayMs') return { step: 1, min: 0, integer: true };
    if (key === 'seDurationMs') return { step: 1, min: 1, integer: true };
    if (key === 'groupRank') return {step: 1, min: 0, integer: true};
    if (context.declaration === 'VOICE_COOLDOWN') return {step:1, min:0, max:100};
    if (key === 'baseVolume' || key === 'defaultBgmBaseVolume') return {step: .001, min: 0, max: 1};
    if (context.declaration === 'BGM_TRACKS') return {step: .001, min: 0};
    if (context.declaration === 'AUDIO_SETTINGS') {
        if (['defaultMaster', 'defaultBgm', 'defaultVoice', 'defaultSe'].includes(key)) return {step: 1, min: 0, max: 9, integer: true};
        if (key === 'fadeOutSeconds') return {step: .05, min: 0};
        return {step: 1, min: key === 'maxVolume' || key === 'loadTimeoutMs' ? 1 : 0, integer: true};
    }
    if (['reserveRoomRatio', 'overhealBlockRatio'].includes(key)) return { step: 0.01, min: 0, max: 1 };
    if (['hpCost', 'selfAmount', 'selfOnlyEpDamage', 'generatedExhaustDamage', 'retainAtTurnEnd'].includes(key)) return { step: 1, min: 0 };

    if (key === 'epGrowthPerTurn') return { step: 0.01, min: 1 };
    if (key === 'takeCount') return { step: 1, min: 1, max: 10, integer: true };
    if (key === 'growthUses') return { step: 1, min: 0, integer: true };
    if (context.declaration === 'CARD_TACTICS_UI') {
        if (['x', 'y', 'angle'].includes(key)) return { step: 1 };
        if (isColorField(key, context.declaration)) return { step: 1, min: 0, max: 0xffffff, integer: true };
        if (key.endsWith('Alpha')) return { step: 0.01, min: 0, max: 1 };
        if (key.endsWith('Scale')) return { step: 0.01, min: 0, exclusiveMin: true };
        if (key === 'inspectGroupGap') return { step: 1, min: 0, max: 500 };
        return { step: 1, min: 0 };
    }
    if (['minBattleTurn', 'maxBattleTurn'].includes(key)) return { step: 1, min: 0, integer: true };
    if (['CHARACTER_PORTRAITS', 'DEFAULT_PORTRAIT_EP_POINTS', 'DEFAULT_CHARACTER_PLACEMENT'].includes(context.declaration) && ['x', 'y'].includes(key)) return { step: 0.001, min: 0, max: 1 };
    if (context.declaration === 'EP_HEART_EFFECT') {
        if (['singlePartMaxCount', 'multiPartMaxCount'].includes(key)) return { step: 1, min: 0, integer: true };
        if (key === 'fanAngle') return { step: 5, min: 0, max: 180 };
        if (key === 'curveHeight') return { step: 1, min: 0 };
        if (key === 'burstEndVariation') return { step: 0.01, min: 0, max: 0.8 };
        if (key === 'burstEnd') return { step: 0.01, min: 0, max: 0.8, exclusiveMin: true };
        if (key === 'travelDuration') return { step: 10, min: 0, exclusiveMin: true };
        if (['size', 'burstRadius'].includes(key)) return { step: 1, min: 0, exclusiveMin: key === 'size' };
    }
    if (context.declaration === 'PORTRAIT_OVERLAY_RULES' && key === 'heightRatio') return { step: 0.01, min: 0, exclusiveMin: true };
    if (context.declaration === 'PORTRAIT_OVERLAY_RULES' && key === 'anchorY') return { step: 0.01, min: 0, max: 1 };
    if (context.declaration === 'PORTRAIT_OVERLAY_RULES' && key === 'unconnectedMOffsetRatio') return { step: 0.005, min: 0 };
    if (context.declaration === 'PORTRAIT_OVERLAY_STYLE') {
        if (['M','B','C','V','A'].includes(key)) return { step: 0.05, min: 0, exclusiveMin: true };
        if (['turns', 'maxMarks'].includes(key)) return { step: 1, min: key === 'turns' ? 1 : 0, integer: true };
        if (key === 'fadeMs') return { step: 10, min: 0 };
        if (key === 'spreadRatio') return { step: 0.005, min: 0 };
        if (['anchorY', 'bAnchorY', 'opacity'].includes(key)) return { step: 0.01, min: 0, max: 1 };
    }
    if (context.declaration === 'PORTRAIT_SIGIL_EFFECT') {
        if (key === 'alpha') return { step: 0.01, min: 0, max: 1 };
        if (['widthRatio', 'expansion'].includes(key)) return { step: 0.01, min: 0, exclusiveMin: true };
        if (key === 'duration') return { step: 10, min: 0, exclusiveMin: true };
    }
    if (context.declaration === 'RIBBON_HUD') {
        if (['fresh', 'faded', 'faint', 'dropFollow', 'flareChance', 'idleMin', 'idleMax', 'idleVariation',
            'rise', 'tremor', 'flashDip', 'firstEjection', 'betweenEjections'].includes(key))
            return { step: .01, min: 0, max: 1, exclusiveMin: key === 'idleMax' };
        if (['fadeMs', 'appearMs', 'fallMs', 'tremorPeriod', 'resetDuration'].includes(key))
            return { step: 5, min: 0, exclusiveMin: true };
        if (key === 'travel') return { step: .01, min: 0, max: .5, exclusiveMin: true };
        if (['height', 'dropSpacing'].includes(key)) return { step: .1, min: 0, exclusiveMin: true };
        if (['frame', 'frameContraction', 'liquid', 'outward', 'idleSpread', 'slow', 'fast'].includes(key))
            return { step: .05, min: 0 };
        if (key === 'fastBpm') return { step: 1, min: 0, exclusiveMin: true };
        if (['blockTopOffset', 'shieldOffsetX', 'drift'].includes(key)) return { step: .5 };
        if (['start', 'end', 'remaining', 'delay'].includes(key)) return { step: .01, min: 0, max: 1 };
        if (['cycle', 'radius', 'rightBias'].includes(key)) return { step: .01, min: 0, exclusiveMin: true };
        if (['fps', 'outletCount', 'streamCount', 'dropletCount'].includes(key)) return { step: 1, min: 1, integer: true };
        if (key === 'resolution') return { step: .25, min: 1 };
        return { step: .5, min: 0, exclusiveMin: key.endsWith('Duration') || key === 'blockRowHeight' };
    }
    if (context.declaration === 'PORTRAIT_IDLE_MOTION') {
        if (key === 'heldMaxRatePercent') return { step: 1, min: 1, integer: true };
        if (key === 'aftershockMaxRateStacks') return { step: 1, min: 2, integer: true };
        if (key === 'aftershockMaxRate') return { step: 0.1, min: 1 };
        if (key === 'connectionLeadMs') return { step: 10, min: 0 };
        if (key.endsWith('Ms')) return { step: 50, min: 0, exclusiveMin: true };
        return { step: 0.1, min: 0 };
    }
    if (context.declaration === 'HAND_BACKGROUND') {
        if (['backAlpha','frontAlpha'].includes(key)) return { step: 0.01, min: 0, max: 1 };
        if (key === 'turnFadeMs') return { step: 1, min: 0, integer: true };
        if (['backHeight','frontHeight'].includes(key)) return { step: 1, min: 1, max: 720, integer: true };
        if (key === 'solidHeight') return { step: 1, min: 0, max: 720, integer: true };
        if (['backSpeed','frontSpeed'].includes(key)) return { step: 0.5 };
    }
    if (context.declaration === 'CARD_HOVER') {
        if (key === 'nonTargetAlpha') return { step: 0.01, min: 0, max: 1 };
        if (key === 'scales') return { step: 0.01, min: 0, exclusiveMin: true };
        if (['bottomY', 'bottomYStep'].includes(key)) return { step: 1 };
        if (key === 'crowdingStartCount') return { step: 1, min: 0, integer: true };
        if (['leftShiftPerCard', 'resizeDuration'].includes(key)) return { step: 1, min: 0 };
        if (key === 'overshoot') return { step: 0.1, min: 0 };
    }
    if (context.declaration === 'CARD_INSPECTION') {
        if (['detailX', 'detailY', 'offsetX', 'offsetY'].includes(key)) return { step: 1 };
        if (['progressAlpha', 'shadeAlpha', 'alpha'].includes(key)) return { step: 0.01, min: 0, max: 1 };
        if (['spread', 'blur'].includes(key)) return { step: 0.5, min: 0 };
        if (['progressStartMs', 'openMs'].includes(key)) return { step: 50, min: 0, exclusiveMin: key === 'openMs' };
        if (['detailScale', 'holdScale', 'progressRadius', 'progressWidth'].includes(key)) return { step: 0.1, min: 0, exclusiveMin: true };
    }
    if (context.declaration === 'END_TURN_PROMPT') {
        if (key === 'cycleDuration') return { step: 10, min: 0, exclusiveMin: true };
        if (key === 'minBrightness') return { step: 0.01, min: 0, max: 1 };
    }
    if (isColorField(key, context.declaration)) return { step: 1, min: 0, max: 0xffffff, integer: true };
    if (context.declaration === 'ICON_APPEARANCE') {
        if (key === 'scale') return { step: 0.01, min: 1 };
        if (key.endsWith('Duration')) return { step: 10, min: 0 };
        if (key === 'angularSamples') return { step: 4, min: 8, integer: true };
        if (['idleStrength', 'activeStrength', 'spread'].includes(key)) return { step: 0.05, min: 0 };
        if (['borderAlpha', 'alpha'].includes(key)) return { step: 0.01, min: 0, max: 1 };
        if (['offsetX', 'offsetY'].includes(key)) return { step: 1 };
        if (['fallbackTextLength', 'compactCountThreshold', 'maxDisplayedStacks'].includes(key)) return { step: 1, min: 0, integer: true };
        return { step: 1, min: 0 };
    }
    if (context.declaration === 'ICON_HUD_LAYOUT') {
        return key === 'statusColumns' ? { step: 1, min: 1, integer: true } : { step: 1, min: 0 };
    }
    if (context.declaration === 'SELECTION_GLOW') {
        if (['maxAlpha', 'minAlpha', 'dimmedMultiplier'].includes(key)) return { step: 0.01, min: 0, max: key === 'minAlpha' ? context.maxAlpha ?? 1 : 1 };
        if (key === 'strength') return { step: 0.1, min: 0 };
        if (key === 'spread') return { step: 1, min: 0, exclusiveMin: true };
        if (['pulseDuration', 'riseDuration', 'fadeDuration'].includes(key)) return { step: 10, min: 0, exclusiveMin: true };
    }
    if (context.declaration === 'CARD_FRAME') {
        if (['cornerRadius', 'rimWidth', 'decorationWidth', 'imageEdgeFade'].includes(key)) return { step: 1, min: 0 };
        if (key === 'textureResolution') return { step: 0.1, min: 0, exclusiveMin: true };
    }
    if (key === 'scale') return { step: context.declaration === 'CARD_ARTWORK' ? 0.001 : 0.01, min: 0, exclusiveMin: true };
    if (['edgeFade', 'imageEdgeFade'].includes(key)) return { step: 1, min: 0 };
    if (['originX', 'originY', 'flashSwitchAt', 'pageFoldAlpha'].includes(key)) return { step: 0.01, min: 0, max: 1 };
    if (key === 'feather') return { step: 0.01, min: 0, max: 0.9 };
    if (key === 'maskResolution') return { step: 32, min: 32, integer: true };
    if (key === 'pageFoldWidth') return { step: 1, min: 0 };
    if (['gainSilver', 'guardSilver', 'reflectionStrength', 'shieldFillAlpha'].includes(key)) return { step: 0.01, min: 0, max: 1 };
    if (['reflectionWidth', 'reflectionSlant'].includes(key)) return { step: 0.01, min: 0 };
    if (['gainDuration', 'guardDuration', 'guardShieldDuration', 'breakLeadDuration', 'fragmentDuration'].includes(key)) return { step: 10, min: 0 };
    if (['shieldSize', 'edgeWidth', 'riseDistance'].includes(key)) return { step: 1, min: 0 };
    if (key === 'riseCount') return { step: 1, min: 0, max: 16, integer: true };
    if (['shieldFill', 'shieldEdge', 'highlight'].includes(key)) return { step: 1, min: 0, max: 0xffffff, integer: true };
    if (key === 'backgroundOpacity') return { step: 0.01, min: 0, max: 1 };
    if (['baseMs', 'perCharacterMs', 'latinWeight', 'japaneseWeight'].includes(key)) return { step: 1, min: 0 };
    if (key === 'smoothingPixels') return { step: 0.05, min: 0 };
    if (key === 'fhdResolution') return { step: 0.05, min: 1 };
    if (key === 'resolution') return { step: 0.1, min: 1 };
    if (key === 'cardScale') return { step: 0.01, min: 0, exclusiveMin: true };
    if (['playerDuration', 'enemyDuration'].includes(key)) return { step: 10, min: 0 };
    if (key === 'minStartIntervalMs') return { step: 10, min: 0 };
    if (key === 'nextEnemyProgress') return { step: 0.05, min: 0, max: 1 };
    if (key === 'count' && context.hpDrainProgress) return { step: 1, min: 1, integer: true };
    if (key === 'removeAboveHpRatio') return { step: 0.01, min: 0, max: 1 };
    if (['openDuration', 'closeDuration', 'turnStartEnergy', 'receivedEpDamage'].includes(key)) return { step: 1, min: 0 };
    if (['initialHp', 'turn', 'untilTurn'].includes(key)) return { step: 1, min: 1, integer: true };
    if (key === 'tintRatio') return { step: 0.01, min: 0.05, max: 0.9 };
    if (key === 'damageFlashCount') return { step: 1, min: 1, integer: true };
    if (key === 'damageCycleDuration') return { step: 1, min: 0, exclusiveMin: true };
    if (key === 'maxTintDuration') return { step: 1, min: 0 };
    if (['damageColor', 'orgasmColor'].includes(key)) return { step: 1, min: 0, max: 0xffffff, integer: true };
    if (key === 'battleScale') return { step: 0.1, min: 0, exclusiveMin: true };
    if (['durationTurns', 'turns'].includes(key)) return { step: 1, min: 1, integer: true };
    if (key === 'redrawDuration') return { step: 0.01, min: 0 };
    if (key === 'stacksPerEnergy') return { step: 1, min: 1, integer: true };
    if (key === 'initialFreeStacks') return { step: 1, min: 0, integer: true };
    if (['requiredOrgasmCount', 'orgasmCount'].includes(key)) return { step: 1, min: 0, integer: true };
    if (key === 'requiredEpDamage') return { step: 1, min: 0 };
    if (key === 'epDamageTakenMultiplierPerOrgasm') return { step: 0.001, min: 0, exclusiveMin: true };
    if (key === 'orgasmInterval') return { step: 1, min: 1, integer: true };
    if (key === 'epDamageMultiplier') return { step: 0.1, min: 0 };
    if (key === 'repeat') return { step: 1, min: -1 };
    if (key === 'alpha') return { step: 0.01, min: 0, max: 1 };
    if (['scaleMultiplier', 'amountPerSprite'].includes(key)) return { step: 0.1, min: 0, exclusiveMin: true };
    if (['duration', 'distanceRatio', 'verticalRatio'].includes(key)) return { step: 0.1, min: 0 };
    if (key === 'releases' || key === 'cardHolds') return { step: 1, min: 1 };
    if (key === 'chance' || key === 'transformChance' || key === 'holdChance') return { step: 0.01, min: 0, max: 1 };
    // A signed bonus is valid: it can reduce the final chance.
    if (key === 'chanceBonusPerStack') return { step: 0.01 };
    if (key === 'amount' && ['setEpReserveRatio', 'setEpRatio'].includes(context.kind)) return { step: 0.01, min: 0, max: 1 };
    if (['selfHpDamagePercent', 'selfEpDamagePercent'].includes(key) || key === 'amount' && context.percentOf) return { step: 0.01, min: 0 };
    if (key === 'value' && ['hpPercent', 'epPercent'].includes(context.kind)) return { step: 1, min: 0, max: 100 };
    if (key === 'value' && ['hp', 'ep', 'block', 'cardsPlayedThisTurn', 'intentUsageCount', 'playerOrgasmsThisBattle', 'aliveEnemyCount', 'status', 'relic', 'enemyTrait', 'bodyPartStatus'].includes(context.kind)) return { step: 1, min: 0 };
    if (['frameRate', 'attackAnimationTimeScale'].includes(key)) return { step: 0.1, min: 0, exclusiveMin: true };
    if (key === 'maxEp') return { step: 1, min: 0 }; // Zero disables enemy EP.
    if (['frameWidth', 'frameHeight', 'frameCount', 'displayWidth', 'displayHeight', 'size', 'maxHp'].includes(key)) return { step: 1, min: 0, exclusiveMin: true };
    if (['times', 'timesLimit', 'stacks', 'cost', 'counter', 'maxEnergy', 'threat', 'stages', 'hpDamage', 'hpDrain', 'epDamage', 'selfHpDamage', 'selfEpDamage', 'hpHeal', 'epHeal', 'epReserveHeal', 'drawCards', 'energyGain', 'block', 'hpDamageTimes', 'epDamageTimes', 'selfHpDamageTimes', 'selfEpDamageTimes', 'minBaseAmount'].includes(key)) return { step: 1, min: 0 };
    if ((key === 'amount' && context.effect) || (['min', 'max'].includes(key) && context.randomAmount)) return { step: 1, min: 0 };
    if (['left', 'right', 'top', 'bottom'].includes(key)) return { step: 1, min: 0 };
    // Modifiers, priorities, offsets and arbitrary comparison values can be signed.
    return { step: 'any' };
}
export function numericWarnings(value, policy) {
    if (!Number.isFinite(value)) return [];
    const notes = [];
    if (policy.integer && !Number.isInteger(value)) notes.push('整数を指定してください（回数の警告）。');
    if (policy.min !== undefined && (policy.exclusiveMin ? value <= policy.min : value < policy.min)) notes.push(`${policy.min}${policy.exclusiveMin ? 'より大きい' : '以上の'}数値を指定してください（範囲外の警告）。`);
    if (policy.max !== undefined && value > policy.max) notes.push(`${policy.max}以下の数値を指定してください${policy.max === 1 ? '（1 = 100%）' : ''}（範囲外の警告）。`);
    return notes;
}
export function duplicateIdentifierStarts(model) {
    const groups = new Map(), duplicates = new Set();
    function walk(n, scope) {
        if (!n) return;
        // Each collection has its own ID namespace (including each intent pool).
        const nextScope = n.kind === 'array' ? `array:${n.start}` : scope;
        for (const e of n.entries ?? []) {
            if (['id', 'textureKey', 'animationKey'].includes(e.key) && e.node.value !== undefined) {
                const group = `${e.key === 'id' ? nextScope : 'file'}:${e.key}:${e.node.value}`;
                if (!groups.has(group)) groups.set(group, []);
                groups.get(group).push(e.node.start);
            }
            walk(e.node, nextScope);
        }
        for (const child of [...(n.args ?? []), ...(n.items ?? []), ...(n.inner ? [n.inner] : [])]) walk(child, nextScope);
    }
    for (const d of model.declarations.filter(d => !d.template && !d.typeDefinition)) walk(d.node, `declaration:${d.name}`);
    for (const starts of groups.values()) if (starts.length > 1) for (const start of starts) duplicates.add(start);
    return duplicates;
}
// Keep existing node identities so all mounted input handlers retain valid offsets.
export function updateLiteralModel(model, target, source, value, sourceHash) {
    const start = target.start, end = target.end, delta = source.length - (end - start);
    model.source = model.source.slice(0, start) + source + model.source.slice(end);
    const visited = new Set();
    function span(object) {
        if (object.start >= end) object.start += delta;
        if (object.end >= end) object.end += delta;
    }
    function walk(n) {
        if (!n || visited.has(n)) return;
        visited.add(n);
        if (n.start === start && n.end === end) n.value = value;
        span(n);
        if (n.ensureOwner >= end) n.ensureOwner += delta;
        if (n.definition?.file === model.file) span(n.definition);
        n.source = model.source.slice(n.start, n.end);
        for (const e of n.entries ?? []) { span(e); walk(e.node); }
        for (const child of [...(n.args ?? []), ...(n.items ?? []), ...(n.inner ? [n.inner] : [])]) walk(child);
    }
    model.declarations.forEach(d => walk(d.node));
    for (const issue of model.issues ?? []) if (issue.start >= end) issue.start += delta;
    model.sourceHash = sourceHash;
}
