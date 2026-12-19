import ts from 'typescript';

// Only inspect saved drafts when the list opens. Compare direct, navigable children.
function snapshot(file, text) {
    const ast=ts.createSourceFile(file,text,ts.ScriptTarget.Latest);
    const nodes=new Map();
    for(const statement of ast.statements.filter(ts.isVariableStatement)){
        for(const d of statement.declarationList.declarations){
            if(!d.initializer||!ts.isIdentifier(d.name))continue;
            let n=d.initializer;
            while(ts.isAsExpression(n)||ts.isSatisfiesExpression(n)||ts.isParenthesizedExpression(n))n=n.expression;
            if(ts.isCallExpression(n)&&['defineCardRegistry','defineRelicRegistry'].includes(n.expression.text))n=n.arguments[0]??n;
            const entries=new Map();
            if(ts.isObjectLiteralExpression(n)){
                for(const prop of n.properties)if(prop.name?.text)entries.set(prop.name.text,prop.getText(ast));
            }else if(ts.isArrayLiteralExpression(n))n.elements.forEach((p,i)=>entries.set(String(i),p.getText(ast)));
            nodes.set(d.name.text,{text:d.getText(ast),entries});
        }
    }
    return nodes;
}
export function draftPages(drafts) {
    const pages=[];
    for(const [file,{source,base}] of Object.entries(drafts)){
        if(source===base)continue;
        const old=snapshot(file,base),current=snapshot(file,source);
        const start=pages.length;
        for(const declaration of new Set([...current.keys(),...old.keys()])){
            const a=old.get(declaration),b=current.get(declaration);
            if(a?.text===b?.text)continue;
            const count=pages.length;
            if(a&&b)for(const key of new Set([...b.entries.keys(),...a.entries.keys()])){
                if(a.entries.get(key)===b.entries.get(key))continue;
                const removed=!b.entries.has(key);
                pages.push({file,declaration,key,entry:removed?null:key,kind:removed?'削除':a.entries.has(key)?'変更':'追加'});
            }
            if(count===pages.length)pages.push({file,declaration,entry:null,kind:!b?'削除':!a?'追加':'変更'});
        }
        if(pages.length===start)pages.push({file,kind:'ファイル変更'});
    }
    return pages;
}
