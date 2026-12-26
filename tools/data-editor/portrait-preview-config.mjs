import ts from 'typescript';
import path from 'node:path';
import { propertyKey, sourceValue } from './public/source-format.js';

// Read a deliberately small expression subset. Never execute game or draft code in the editor.
function value(node, bindings) {
    if (!node) return undefined;
    if (ts.isParenthesizedExpression(node) || ts.isAsExpression(node) || ts.isTypeAssertionExpression(node)) return value(node.expression, bindings);
    if (ts.isNumericLiteral(node)) return Number(node.text);
    if (ts.isStringLiteralLike(node)) return node.text;
    if (ts.isArrayLiteralExpression(node)) return node.elements.map(item => value(item, bindings));
    if (ts.isIdentifier(node)) return bindings[node.text];
    if (ts.isPropertyAccessExpression(node)) return value(node.expression, bindings)?.[node.name.text];
    if (ts.isPrefixUnaryExpression(node)) return node.operator === ts.SyntaxKind.MinusToken ? -value(node.operand, bindings) : undefined;
    if (ts.isBinaryExpression(node)) {
        const a=value(node.left,bindings),b=value(node.right,bindings);
        if (typeof a!=='number'||typeof b!=='number') return undefined;
        switch(node.operatorToken.kind) {
            case ts.SyntaxKind.PlusToken:return a+b;
            case ts.SyntaxKind.MinusToken:return a-b;
            case ts.SyntaxKind.AsteriskToken:return a*b;
            case ts.SyntaxKind.SlashToken:return a/b;
        }
    }
    if (ts.isObjectLiteralExpression(node)) return Object.fromEntries(node.properties.filter(ts.isPropertyAssignment).map(p=>[p.name.text,value(p.initializer,bindings)]));
}
function variables(scope, inherited={}) {
    const result={...inherited};
    for (const statement of scope.statements ?? []) if(ts.isVariableStatement(statement))
        for(const d of statement.declarationList.declarations) result[d.name.text]=value(d.initializer,result);
    return result;
}
export function portraitDataValues(source) {
    return variables(ts.createSourceFile('portrait-data.ts', source, ts.ScriptTarget.Latest, true));
}
// Source-only reset: no compiler/type-checker or other data tabs are needed.
export function implementationPortraitPlacement(source, id) {
    const bindings = variables(ts.createSourceFile('portraits.ts', source, ts.ScriptTarget.Latest, true));
    const entries = bindings.CHARACTER_PORTRAITS ?? {}, seen = new Set();
    while (typeof entries[id] === 'string') {
        if (seen.has(id)) throw Error('立ち絵の参照が循環しています。');
        seen.add(id); id = entries[id];
    }
    const placement = { ...bindings.DEFAULT_CHARACTER_PLACEMENT, ...entries[id] };
    const result = { displayHeight: placement.displayHeight, offsetX: placement.offsetX ?? 0, offsetY: placement.offsetY ?? 0 };
    if (!(result.displayHeight > 0) || !Object.values(result).every(Number.isFinite)) throw Error('本体の配置が数値として読み取れません。');
    for (const key of ['epPoints', 'sigilPoint']) if (placement[key] !== undefined) result[key] = placement[key];
    return result;
}

/** Insert only the independent placement row, keeping nearby comments and the rest of the draft intact. */
export function addPortraitPlacement(source, id, parents = []) {
    const tree = ts.createSourceFile('portraits.ts', source, ts.ScriptTarget.Latest, true);
    const declaration = tree.statements.filter(ts.isVariableStatement).flatMap(s => [...s.declarationList.declarations])
        .find(d => d.name.getText(tree) === 'CHARACTER_PORTRAITS');
    const object = declaration?.initializer;
    if (!object || !ts.isObjectLiteralExpression(object)) throw Error('CHARACTER_PORTRAITS の配置一覧を取得できません。');
    const rows = new Map(object.properties.filter(ts.isPropertyAssignment).map(p => [p.name.text, p]));
    const seen = new Set();
    while (rows.has(id)) {
        if (seen.has(id)) throw Error('立ち絵の参照が循環しています。');
        seen.add(id);
        const value = rows.get(id).initializer;
        if (!ts.isStringLiteralLike(value)) return { id, source };
        id = value.text;
    }
    const family = key => /_\d+$/.test(key) ? key.replace(/_\d+$/, '').replace(/_(idle|hover)(?=_|$)/g, '') : undefined;
    function familyRows(key) {
        const group = family(key);
        return group === undefined ? [] : [...rows.keys()].filter(k => family(k) === group);
    }
    const hover = key => /_hover(?=_|$)/.test(key);
    const peers = familyRows(id);
    // Direct registration has no preview parent. Walk the filename's factors
    // backwards to find the nearest family already present in this draft.
    let base = parents.find(key => rows.has(key));
    if (!base && !peers.length) {
        const families = new Map([...rows.keys()].map(key => [family(key), key]));
        let prefix = family(id) ?? '';
        while (!base && prefix.includes('_')) {
            prefix = prefix.slice(0, prefix.lastIndexOf('_'));
            base = families.get(prefix);
        }
    }
    // Numbered normal variants precede their hover variants. A new family
    // starts below the entire parent family, including all hover variants.
    const anchor = (hover(id) ? peers : peers.filter(k => !hover(k))).at(-1)
        ?? (base && (familyRows(base).at(-1) ?? base));
    let parent = rows.get(anchor) ?? object.properties.at(-1);
    if (!hover(id) && peers.length && peers.every(hover)) {
        const beforeHover = object.properties.indexOf(rows.get(peers[0]));
        parent = object.properties[beforeHover - 1];
    }
    const newline = source.includes('\r\n') ? '\r\n' : '\n';
    const indent = parent && source.slice(0, parent.getStart(tree)).match(/(?:^|\n)([ \t]*)$/)?.[1] || '  ';
    const row = indent + propertyKey(id) + ': ' + sourceValue(implementationPortraitPlacement(source, id)) + ',';
    let at = object.getStart(tree) + 1;
    let prefix = '';
    if (parent) {
        const separator = parent.parent.getChildren(tree).find(n => n.kind === ts.SyntaxKind.SyntaxList)
            ?.getChildren(tree).find(n => n.kind === ts.SyntaxKind.CommaToken && n.pos === parent.end);
        at = separator?.end ?? parent.end;
        prefix = separator ? '' : ',';
    }
    // A comment on the parent's line belongs to that row.
    const tail = source.slice(at).match(/^[ \t]*(?:\/\/[^\r\n]*)?/)[0];
    const end = at + tail.length;
    const after = source.slice(end);
    return { id, source: source.slice(0, at) + prefix + tail + newline + row + (/^[\r\n]/.test(after) ? '' : newline) + after };
}
function find(scope,predicate) {
    let result;
    function visit(node) { if(result) return; if(predicate(node)) result=node; else ts.forEachChild(node,visit); }
    visit(scope); if(!result) throw Error('立ち絵プレビュー: 本体の配置処理が変わっています。tools/data-editor/portrait-preview-config.mjs の参照箇所を更新してください。');
    return result;
}
export function portraitPreviewConfig(program, root) {
    const source=file=>{const s=program.getSourceFile(path.join(root,file));if(!s)throw Error('配置の参照元がありません: '+file);return s;};
    let bindings={};
    for(const file of ['src/ui/layout.ts','src/data/ui.ts','src/data/player.ts','src/data/battlePresentation.ts','src/ui/cardPresentation.ts','src/ui/cardMotion.ts','src/scenes/BattleScene.ts'])
        bindings=variables(source(file),bindings);
    const scene=source('src/scenes/BattleScene.ts');
    const method=name=>find(scene,n=>ts.isMethodDeclaration(n)&&n.name.getText(scene)===name).body;
    const call=(name,expression)=>find(method(name),n=>ts.isCallExpression(n)&&n.expression.getText(scene)===expression);
    const args=(node,start=0,end=node.arguments.length)=>[...node.arguments].slice(start,end).map(n=>value(n,bindings));
    const log=variables(method('createBattleLogPanel'),bindings);
    const logLayout=value(find(scene,n=>ts.isPropertyDeclaration(n)&&n.name.getText(scene)==='logLayout').initializer,bindings);
    const [energyX,energyY,energyWidth,energyHeight]=args(find(method('createEnergyHud'),n=>ts.isNewExpression(n)&&n.expression.getText(scene)==='CrayonPatch'),1,5);
    const [hpX,hpY]=args(call('createHud','this.createHudBars'),0,2);
    const faintOffset=value(find(method('playerVisualY'),ts.isConditionalExpression).whenTrue,bindings);
    const handPose=find(source('src/ui/cardMotion.ts'),n=>ts.isFunctionDeclaration(n)&&n.name?.text==='handPose');
    const {handCenter,handGap,handMaxSpan}=variables(source('src/models/reactionGuards.ts'));
    const curve=value(find(handPose,n=>ts.isReturnStatement(n)).expression,{...bindings,offset:1});
    const clamp=find(handPose,n=>ts.isCallExpression(n));
    const bendRange=value(clamp.arguments[0].right,bindings);
    const config={
        width:bindings.SCREEN_WIDTH,height:bindings.SCREEN_HEIGHT,
        player:{x:bindings.PLAYER_VISUAL_X,y:bindings.PLAYER_VISUAL_Y,scale:bindings.PLAYER_VISUAL_SCALE,faintOffset},
        backgrounds:bindings.BATTLE_BACKGROUNDS,
        log:{x:log.x,y:log.y,width:log.width,height:logLayout.height},
        overlay:bindings.HAND_BACKGROUND,
        energy:{x:energyX-energyWidth/2,y:energyY-energyHeight/2,width:energyWidth,height:energyHeight},
        hp:{x:hpX,y:hpY,width:bindings.BAR_WIDTH,height:bindings.BAR_HEIGHT},
        epOffset: value(find(method('createHudBars'),n=>ts.isVariableDeclaration(n)&&n.name.getText(scene)==='epY').initializer,{...bindings,y:0}),
        statuses:bindings.PLAYER_STATUS_HUD_LAYOUT,relics:bindings.RELIC_HUD_LAYOUT,icons:bindings.ICON_HUD_LAYOUT,
        hand:{y:bindings.HAND_REST_Y,minX:handCenter-handMaxSpan/2,maxX:handCenter+handMaxSpan/2,centerX:handCenter,gap:handGap,width:bindings.CARD_WIDTH,height:bindings.CARD_HEIGHT,bendRange,bendY:curve.y-bindings.HAND_REST_Y,bendAngle:curve.angle},
    };
    function check(o,at='配置') { for(const [k,v] of Object.entries(o)) {
        if(v===undefined||typeof v==='number'&&!Number.isFinite(v)) throw Error(`立ち絵プレビュー: ${at}.${k} を本体ソースから取得できません。portrait-preview-config.mjsの対応を確認してください。`);
        if(v&&typeof v==='object') check(v,at+'.'+k);
    }}
    check(config);return config;
}
