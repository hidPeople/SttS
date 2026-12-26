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
        if(file.endsWith('.json')){pages.push({file,kind:'ファイル変更'});continue;}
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

// Mark the current AST nodes themselves, including their ancestors. Match unchanged
// array entries in order so inserting a page does not mark every subsequent page.
export function changedStarts(file,base,source) {
    if(!base||base===source)return [];
    const parse=text=>ts.createSourceFile(file,text,ts.ScriptTarget.Latest,true);
    const old=parse(base), current=parse(source), starts=new Set();
    const key=n=>n.name?.text ?? n.declarationList?.declarations?.[0]?.name?.text;
    function visit(a,b){
        if(!b || a?.getText(old)===b.getText(current))return;
        starts.add(b.getStart(current));
        if(!a || a.kind!==b.kind){
            ts.forEachChild(b,n=>visit(undefined,n));return;
        }
        if(ts.isObjectLiteralExpression(b)||ts.isSourceFile(b)){
            const lookup=new Map([...(a.properties??a.statements)].map(n=>[key(n),n]));
            for(const n of b.properties??b.statements)visit(lookup.get(key(n)),n);
        }else if(ts.isArrayLiteralExpression(b)){
            const x=a.elements,y=b.elements;
            let left=0,right=x.length,tail=y.length;
            while(left<right&&left<tail&&x[left].getText(old)===y[left].getText(current))left++;
            while(right>left&&tail>left&&x[right-1].getText(old)===y[tail-1].getText(current)){right--;tail--;}
            const byText=new Map();
            for(let i=left;i<right;i++){
                const t=x[i].getText(old);
                if(!byText.has(t))byText.set(t,[]);
                byText.get(t).push(i);
            }
            let cursor=left;
            for(let i=left;i<tail;i++){
                const match=byText.get(y[i].getText(current))?.find(j=>j>=cursor);
                if(match!=null)cursor=match+1;
                else visit(x.length===y.length?x[i]:undefined,y[i]);
            }
        }else{
            const prev=[];ts.forEachChild(a,n=>{prev.push(n);});
            let i=0;ts.forEachChild(b,n=>visit(prev[i++],n));
        }
    }
    visit(old,current);return [...starts];
}
