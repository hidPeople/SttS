import { literal } from './sprite-values.js';
import { arraySource, objectSource, propertyKey, sourceValue } from './source-format.js';

export const child = (node, name) => node?.entries?.find(e => e.key === name)?.node;
export const lineText = node => node?.args ? { en:node.args[0], ja:node.args[1] } : { en:child(node,'en'), ja:child(node,'ja') };
export function readPage(node) {
    const fields = literal(node);
    const text = lineText(child(node,'text'));
    return { ...fields, text:{ ja:text.ja?.value ?? '', en:text.en?.value ?? '' } };
}

// Change only the requested properties; retain neighboring expressions, comments and language order.
export function patchFields(node, changes, replacements) {
    const entries = node.entries.map(e => {
        const replacement = replacements?.get(e.node);
        const raw = replacement === undefined ? node.source.slice(e.start-node.start,e.end-node.start)
            : node.source.slice(e.start-node.start,e.node.start-node.start) + replacement + node.source.slice(e.node.end-node.start,e.end-node.start);
        return {...e,raw};
    });
    for (const [key,value] of Object.entries(changes)) {
        const i = entries.findIndex(e=>e.key === key);
        if (value === undefined) {
            if (i >= 0) entries.splice(i,1);
            continue;
        }
        const old = entries[i];
        const source = old?.node.kind === 'object' && value && typeof value === 'object' && !Array.isArray(value)
            ? patchFields(old.node,value) : sourceValue(value && typeof value==='object' && !Array.isArray(value)
                ? Object.fromEntries(Object.entries(value).filter(([,v])=>v!==undefined)) : value);
        if (old) {
            const start = old.node.start-old.start;
            old.raw = old.raw.slice(0,start) + source + old.raw.slice(start+old.node.source.length);
        } else entries.push({key,keySource:propertyKey(key),node:{source}});
    }
    return objectSource(node,entries);
}

export function editPages(list, index, action, source) {
    const items = [...list.items];
    let next = index;
    if (action === 'new' || action === 'copy') {
        next = items.length ? index+1 : 0;
        const indent=list.source.match(/\n([ \t]*)\{/)?.[1]??'    ';
        const text = action === 'copy' ? items[index].source : "{ speaker: 'quote', text: l(\n"+indent+"  '',\n"+indent+"  '') }";
        items.splice(next,0,{source:text});
    } else if (action === 'delete') {
        items.splice(index,1);
        next = Math.max(0,Math.min(index,items.length-1));
    } else {
        next += action === 'up' ? -1 : 1;
        if (next < 0 || next >= items.length) throw Error('移動先のページがありません。');
        [items[next],items[index]] = [items[index],items[next]];
    }
    return {next,source:arraySource(items,list,source)};
}

export function transitionFor(before, page, battle=false) {
    if (battle && page.backgroundTransition) return page.backgroundTransition;
    if (!before?.background || !page.background) {
        const textDelayMs=page.backgroundTransition?.textDelayMs;
        return textDelayMs==null?{type:'cut'}:{type:'cut',textDelayMs};
    }
    return page.backgroundTransition ?? {type:before.background === page.background ? 'cut' : 'crossfade'};
}
export const transitions = { cut:'即時切り替え', crossfade:'クロスフェード', flash:'白フラッシュ', radial:'中心から広がる', pageTurn:'ページめくり', fade:'暗転', blink:'まばたき', jaggedPan:'ギザギザの上昇パン', wake:'目覚め', faint:'意識消失（ぼかし暗転）', rewind:'時戻し（時計）' };
export const shakePatterns={smooth:'滑らかな上下振動',horizontal:'滑らかな左右振動',tremble:'沈み込みと上端の震え',bounce:'2回バウンド'};
export const speakers = { quote:'サキュバス', narration:'地の文', user:'操作者' };
export function timingFor(type, style, previous) {
    const duration = type==='cut'?0:previous?.duration ?? style.durations[type] ?? 0;
    const frames = style.flashFrames;
    const start = type === 'flash' ? frames.filter((f,i)=>f.alpha === 0 && frames[i+1]?.alpha > 0).at(-1)?.at ?? 0 : 0;
    return {shakeStartMs:(previous?.delayMs??0)+Math.round(duration*start), shakeDurationMs:Math.max(500,Math.round(duration*.625))};
}

// Keep both endpoints anchored in time, with a distinct sample between adjacent nodes.
export function moveFrame(frames,index,axis,at,value) {
    const round=(v,places)=>Number(v.toFixed(places));
    const point=frames[index];
    if(index>0&&index<frames.length-1){
        const min=frames[index-1].at+.001,max=frames[index+1].at-.001;
        if(min<=max)point.at=round(Math.max(min,Math.min(max,round(at,3))),6);
    }
    point[axis]=axis==='alpha'?round(Math.max(0,Math.min(1,value)),2):Math.round(value);
    return point;
}
