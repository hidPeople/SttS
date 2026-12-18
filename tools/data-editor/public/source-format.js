// Generate TypeScript literals, not JSON. Existing expressions/comments remain untouched.
export function sourceLiteral(value, reference = "''") {
    if (typeof value !== 'string') return JSON.stringify(value);
    if (reference.trimStart().startsWith('"')) return JSON.stringify(value);
    const content = JSON.stringify(value).slice(1, -1).replace(/\\(?:u[0-9a-fA-F]{4}|.)/g, escape => escape === '\\"' ? '"' : escape).replace(/'/g, "\\'");
    return "'" + content + "'";
}
export function propertyKey(key) { return /^[a-zA-Z_$][\w$]*$/.test(key) ? key : sourceLiteral(key); }
export const definitionSeparator = '// ===================================================================';
const sectionedDeclarations = new Set(['CARD_DEFINITIONS', 'RELIC_DEFINITIONS', 'STATUS_DESCRIPTIONS']);
export function definitionEntry(declaration, key, source) {
    const keySource = propertyKey(key);
    if (!sectionedDeclarations.has(declaration)) return { key, keySource, node: { source } };
    const separated = source.includes(definitionSeparator) ? source : source.replace(/^(\s*name: .*?)$/m, `$1\n${definitionSeparator}`);
    return { key, keySource, node: { source: separated }, raw: `\n${definitionSeparator}\n  ${keySource}: ${separated}` };
}
export function sourceValue(value, multiline = false) {
    if (Array.isArray(value)) return '[' + value.map(v => sourceValue(v)).join(', ') + ']';
    if (value && typeof value === 'object') {
        const parts = Object.entries(value).map(([key,v]) => propertyKey(key) + ': ' + sourceValue(v));
        return multiline ? '{\n' + parts.join(',\n') + ',\n}' : '{ ' + parts.join(', ') + ' }';
    }
    return sourceLiteral(value);
}
// Only whitespace between siblings determines whether to put new items on a line.
// A nested call (notably l(en, ja)) can span lines in an otherwise inline object.
function spacing(n, prefixes, index) {
    const indentation=prefixes.map(p=>p.match(/\n([ \t]*)$/)?.[1]).find(i=>i!==undefined);
    const closing=n.source.slice(1,-1).match(/\n([ \t]*)$/)?.[1];
    const newline=n.source.includes('\r\n')?'\r\n':'\n';
    if(indentation!==undefined || !prefixes.length && closing!==undefined)
        return newline+(indentation??closing+'  ');
    if(!index)return prefixes[0]?.match(/^[ \t]*/)[0]??(n.items?'':' ');
    return prefixes.find((v,i)=>i>0 && /^[ \t]*$/.test(v))??' ';
}
function nested(field,prefix) {
    if(!/\n[}\]]$/.test(field))return field;
    const indent=prefix.match(/\n([ \t]*)$/)?.[1]??'';
    return field.replace(/\n(?![}\]]$)/g,'\n'+indent+'  ').replace(/\n([}\]])$/,'\n'+indent+'$1');
}
// An end-of-line comment after the last comma belongs to that member,
// even if a new member is appended below it.
function closeList(parts,tail,afterLast) {
    const comment=tail.match(/^[ \t]*(,?)([ \t]*\/\/[^\r\n]*)(\r?\n)([ \t]*)$/);
    if(comment && afterLast>0 && afterLast<parts.length){
        const next=parts[afterLast];
        parts[afterLast]=comment[2]+(/^\s*\n/.test(next)?next:comment[3]+comment[4]+'  '+next.trimStart());
        tail=comment[1]+comment[3]+comment[4];
    }
    return parts.join(',')+(parts.length?tail:tail.replace(/^\s*,/,''));
}
export function objectSource(n, entries) {
    const last=n.entries.at(-1);
    const tail=n.source.slice(last ? last.end-n.start : 1,-1);
    const prefixes=n.entries.map(e=>n.source.slice(e.start-n.start,e.end-n.start).match(/^\s*/)[0]);
    const originals=new Map(n.entries.map(e=>[e.start,e]));
    const parts=entries.map((e,i)=>{
        if(e.start!=null) {
            const before=originals.get(e.start);
            const raw=e.raw??n.source.slice(e.start-n.start,e.end-n.start);
            if(!before || before.key===e.key || !before.keySource)return raw;
            const at=before.keyStart==null?raw.indexOf(before.keySource):before.keyStart-before.start;
            return raw.slice(0,at)+e.keySource+raw.slice(at+before.keySource.length);
        }
        if(e.raw?.includes(definitionSeparator))return e.raw;
        const prefix=spacing(n,prefixes,i);
        const field=e.raw?.trimStart()??(e.key===null?'...'+e.node.source:e.keySource+': '+e.node.source);
        return prefix+nested(field,prefix);
    });
    return '{'+closeList(parts,tail||(!last&&parts.length?' ':''),last?entries.findIndex(e=>e.start===last.start)+1:0)+'}';
}
export function arraySource(items,n,source=''){
    if(n?.separator)return items.map(i=>i.source??i).join(n.separator);
    if(!n)return '[\n'+items.map(i=>i.source??i).join(',\n')+'\n]';
    const original=n.source??source.slice(n.start,n.end);
    const prefixes=n.items.map((item,i)=>original.slice(i?n.items[i-1].end-n.start:1,item.start-n.start).replace(/^\s*,/,''));
    const positions=new Map(n.items.map((item,i)=>[item.start,i]));
    const parts=items.map((item,i)=>{
        const from=positions.get(item.start);
        const prev=prefixes[from];
        const prefix=from!==undefined && !/^\s*$/.test(prev)?prev:
            from!==undefined && /^\s*$/.test(prefixes[i])?prefixes[i]:spacing(n,prefixes,i);
        const value=item.source??item;
        return prefix+(from===undefined?nested(value,prefix):value);
    });
    const tail=original.slice(n.items.length?n.items.at(-1).end-n.start:1,-1);
    return '['+closeList(parts,tail,n.items.length?items.findIndex(e=>e.start===n.items.at(-1).start)+1:0)+']';
}
export const portraitId = value => String(value ?? '').replace(/\.(png|webp|jpe?g)$/i, '');
export function portraitChoices(refs, current) { return [...new Set(['', ...refs.map(r => portraitId(r.key ?? r.assetFile)), portraitId(current)])]; }

export function callSource(call,args){
    const open=call.source.indexOf('(');
    const body={start:call.start+open,source:call.source.slice(open),items:call.args};
    return call.source.slice(0,open+1)+arraySource(args,body).slice(1,-1)+')';
}
