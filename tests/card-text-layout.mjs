import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
const module={exports:{}};
new Function('exports',ts.transpileModule(fs.readFileSync('src/models/cardTextLayout.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText)(module.exports);
const {fitCardTextLayout,cardLineMetrics}=module.exports;
test('long text uses the available panel height while short cards keep normal leading',()=>{
 const full=cardLineMetrics(4,13,13,70);
 assert.equal(full.lineHeight,16);
 const fitted=fitCardTextLayout(70,size=>cardLineMetrics(7,size,Math.ceil(size),70));
 assert.equal(fitted.fontSize,8.5);
 assert.ok(fitted.height<=70);
 assert.ok(fitted.lineHeight>=Math.ceil(fitted.fontSize)+1);
});
test('long descriptions reflow to more characters per line instead of uniformly shrinking a narrow block',()=>{
 let calls=0;
 const layout=size=>{calls++;const charsPerLine=Math.floor(130/size),count=Math.ceil(125/charsPerLine);return{height:count*(size+3*Math.min(1,size/10)),charsPerLine,count};};
 const old=layout(10),result=fitCardTextLayout(64,layout);
 assert.ok(result.height<=64);assert.ok(result.fontSize<10);assert.ok(result.charsPerLine>old.charsPerLine);assert.ok(result.count<old.count);
 assert.ok(layout(result.fontSize+.5).height>64);assert.ok(calls<=9);
});
test('short descriptions stay full size and excessive content terminates with a safe lower bound',()=>{
 let calls=0;assert.equal(fitCardTextLayout(64,size=>{calls++;return{height:size};}).fontSize,13);assert.equal(calls,1);
 calls=0;assert.equal(fitCardTextLayout(64,()=>{calls++;return{height:1000};}).fontSize,1);assert.ok(calls<=7);
});

test('card wrapping measures fractional widths with Phaser rounding and reuses font metrics',()=>{
 const source=fs.readFileSync('src/ui/cardText.ts','utf8');
 const measureCode=ts.transpileModule(source.slice(source.indexOf('const cardFonts =')),{
   compilerOptions:{target:ts.ScriptTarget.ES2020}
 }).outputText;
 const canvas={font:'',measureText(text){return {width:text.length*(this.font==='bold'?6.3:5.1)};}};
 const document={createElement:()=>({getContext:()=>canvas})};
 const widths=(lines,limit,measure)=>lines.map(line=>line.map(measure));
 const wrap=new Function('document','CARD_FONT','wrapTextSegments',measureCode+';return wrapCardEffectLines;')(document,'test',widths);
 let created=0,destroyed=0;
 const scene={make:{text({style},add){
   assert.equal(add,false);created++;
   let font=style.fontStyle;
   return {style:{syncFont(_,ctx){ctx.font=font;}},height:style.fontSize,
     setFontStyle(value){font=value;this.height=style.fontSize+1;},
     destroy(){destroyed++;}};
 }}};
 const lines=[[{text:'test'},{text:'test',bold:true},{text:'A'}]];
 for(let i=0;i<10;i++)assert.deepEqual(wrap(scene,lines,130,12.5),{lines:[[21,26,6]],glyphHeight:13.5});
 assert.equal(created,1);
 assert.equal(destroyed,1);
 assert.equal(wrap(scene,lines,130,13).glyphHeight,14);
 assert.equal(created,2);
 const layout={};
 new Function('exports',ts.transpileModule(fs.readFileSync('src/ui/textLayout.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText)(layout);
 const reflow=new Function('document','CARD_FONT','wrapTextSegments',measureCode+';return wrapCardEffectLines;')(document,'test',layout.wrapTextSegments);
 const condition=[[{text:'使用条件：挿入中、侵入中、'},{text:'拘束',term:'Bound'}]];
 const width=condition[0].reduce((sum,s)=>sum+Math.ceil(s.text.length*5.1),0);
 assert.deepEqual(reflow(scene,condition,width-2,13).lines,condition);
 assert.equal(reflow(scene,condition,width-8,13).lines.length,2);
 assert.equal(reflow(scene,[[{text:'説明。\n'},{text:'次'}]],width,13).lines.length,2);
 assert.equal(created,3);
 assert.equal(destroyed,created);
});
