import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import { EditorSession, applyEditorDrafts, previewDraft, hasPreviewChanges, samePreviewValue, savePreviewDraft } from '../public/editor-session.js';
const source=fs.readFileSync('tools/data-editor/public/app.js','utf8');
const ast=ts.createSourceFile('app.js',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
const code=names=>names.map(name=>ast.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name.text===name).getText(ast)).join('\n');
const deferred=()=>{let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});return {promise,resolve,reject};};
const model=(file,source='old')=>({file,source,sourceHash:source,base:'old',declarations:[{name:'DATA',exported:true,node:{}}],issues:[]});
function fixture(names=['saveSource','saveLiteral','unwrap','load']) {
 const session=new EditorSession(),a=model('a'),b=model('b');session.remember(a);session.remember(b);
 const calls=[],requests=[],renders=[];
 const context=vm.createContext({session,model:a,file:'a',declaration:'DATA',entry:'first',focused:null,fullFile:false,codeNeedsRefresh:false,
  catalog:{files:[{file:'a'},{file:'b'}]},api:(...args)=>{calls.push(args);const req=deferred();requests.push(req);return req.promise;},
  branchTab:null, $:()=>({}), document:{body:{classList:{remove(){}}}}, notice:()=>{},render:()=>renders.push(context.file+':'+context.entry),renderTabs:()=>{},sourceLiteral:v=>String(v),isSpriteChecker:()=>false,
  updateLiteralModel:(m,n,replacement,value,hash)=>{m.source=replacement;m.sourceHash=hash;n.value=value;},
 });
 context.voiceTab = null;
 vm.runInContext(code([...names,'closeVoiceReview','renderAfterWrite']),context);
 return {session,a,b,calls,requests,renders,context};
}
test('preview edits are local, only saving and applying serialize, retained batches run once',async()=>{
 const button={textContent:'下書きへ反映'};
 const log=[];
 let count=0;
 const p=previewDraft('画像',()=>count,()=>{log.push('serialize');return {value:42};});
 const update=p.bind(button);
 assert.ok(button.disabled);
 for(count=1;count<=100;count++)update();
 assert.equal(button.textContent,'下書きへ反映（未保存 100件）');
 assert.ok(hasPreviewChanges(p));assert.deepEqual(log,[]);
 const save=async(edit,v)=>{assert.equal(edit.value,v);log.push('saved');};
 await savePreviewDraft(p,save);
 const retained=previewDraft('立ち絵',()=>2,()=>({value:2}),async edit=>log.push('batch '+edit.value));
 await applyEditorDrafts(p,save,async()=>log.push('apply'),false,[retained]);
 assert.deepEqual(log,['serialize','saved','serialize','saved','batch 2','apply']);
 p.retained=true;log.length=0;
 await applyEditorDrafts(p,save,async()=>log.push('apply'),true,[retained]);
 assert.deepEqual(log,['batch 2','apply']);
 count=0;update();assert.ok(button.disabled);assert.equal(button.textContent,'下書きへ反映');
 const invalid=previewDraft('立ち絵',()=>1,()=>{throw Error('invalid');});
 await assert.rejects(applyEditorDrafts(null,save,assert.fail,false,[invalid]),/invalid/);
 assert.ok(samePreviewValue({b:1,a:[{x:0}]},{a:[{x:0}],b:1}));
 assert.ok(!samePreviewValue({a:1},{a:NaN}));
 assert.ok(!samePreviewValue(['A','B'],['B','A']));
});
test('a structural edit cannot silently reset a pending preview or change selection on cancellation',async()=>{
 const f=fixture(['replace','saveSource','confirmLeavingPreview']);
 const cancelledOperation=Symbol();
 const preview=previewDraft('画像',()=>1,assert.fail);
 f.session.preview=preview;
 Object.assign(f.context,{hasPreviewChanges,cancelledOperation,confirm:()=>false,codeDirty:false,parsingCode:false});
 await assert.rejects(f.context.replace({start:0,end:3},'new',f.a,{select:'second'}),e=>e===cancelledOperation);
 assert.equal(f.context.entry,'first');
 assert.equal(f.calls.length,0);
 f.context.confirm=()=>true;
 const write=f.context.replace({start:0,end:3},'new',f.a,{select:'second'});
 assert.equal(f.context.entry,'first');
 f.requests[0].resolve(model('a','new'));
 await write;
 assert.equal(f.context.entry,'second');
});
test('apply waits for the shape draft, keeps the selection and stops if saving fails',async()=>{
 for(const build of [false,true]){
  const f=fixture(['replace','saveSource']);
  const pos={mode:'thought',style:'wing',portrait:'sample',together:true};
  const studio={pendingDraft:()=>({start:0,end:3,value:'new'}),position:()=>pos};
  Object.assign(f.context,{activeStudio:studio,declaration:'REACTION_SHAPES',restoringPage:undefined,codeDirty:false,parsingCode:false,
    render:()=>assert.equal(f.context.restoringPage.position,pos)});
  const apply=applyEditorDrafts(studio,f.context.replace,f.context.api,build);
  assert.equal(f.calls.length,1);
  assert.equal(f.calls[0][0],'analyze');
  assert.equal(f.calls[0][1].source,'new');
  f.requests[0].resolve(model('a','new'));
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(f.calls[1],['apply',{build}]);
  f.requests[1].resolve({ok:true});
  assert.ok((await apply).ok);
  await assert.rejects(applyEditorDrafts(studio,async()=>{throw Error('conflict');},f.context.api,build),/conflict/);
  assert.equal(f.calls.length,2);
  const clean=applyEditorDrafts({pendingDraft:()=>undefined},assert.fail,f.context.api,build);
  assert.deepEqual(f.calls[2],['apply',{build}]);
  f.requests[2].resolve({ok:true});
  await clean;
 }
});
test('saving a draft while navigating never replaces the destination model or selection',async()=>{
 const f=fixture();const save=vm.runInContext("saveSource('new',1)",f.context);
 f.session.navigate();await vm.runInContext("load('b')",f.context);f.context.entry='second';
 f.requests[0].resolve({...model('a','new')});await save;
 assert.equal(f.calls[0][1].file,'a');assert.equal(f.context.model,f.b);assert.equal(f.context.entry,'second');
 assert.equal(f.session.models.get('a').source,'new');assert.equal(f.context.catalog.files[0].dirty,true);
 await vm.runInContext("load('a')",f.context);assert.equal(f.context.model.source,'new');
});
test('completion in the same tab preserves the newly selected item',async()=>{
 const f=fixture();const save=vm.runInContext("saveSource('new')",f.context);
 f.session.navigate();f.context.entry='other';f.requests[0].resolve(model('a','new'));await save;
 assert.equal(f.context.entry,'other');assert.equal(f.context.model.source,'new');
 assert.deepEqual(f.renders,['a:other']);
});
test('queued scalar saves use their captured file after navigation and use its latest hash',async()=>{
 const f=fixture();f.context.target=f.a;f.context.node={source:'old',start:0,end:3};
 f.context.model=f.b;f.context.file='b';
 const save=vm.runInContext("saveLiteral(node,12,{},'value',{},target)",f.context);
 assert.equal(f.calls[0][1].file,'a');f.requests[0].resolve({sourceHash:'12',dirty:true});await save;
 assert.equal(f.context.model,f.b);assert.equal(f.a.source,'12');
});
test('out-of-order tab loads only show the last requested tab',async()=>{
 const f=fixture();f.session.models.clear();
 f.session.navigate();const first=vm.runInContext("load('a')",f.context);
 f.session.navigate();const second=vm.runInContext("load('b')",f.context);
 f.requests[1].resolve(f.b);await second;f.requests[0].resolve(f.a);assert.equal(await first,false);
 assert.equal(f.context.file,'b');assert.equal(f.renders.length,1);
});
test('a late read cannot overwrite a newer saved model',async()=>{
 const session=new EditorSession(),request=deferred();
 const reading=session.read('a',()=>request.promise);const latest=model('a','new');session.remember(latest);
 request.resolve(model('a'));assert.equal(await reading,latest);
});

test('discard reload preserves a surviving declaration and entry, and clears stale code focus', async () => {
 const f=fixture();
 f.a.declarations.push({name:'OTHER',node:{kind:'object',entries:[{key:'kept',node:{}}]}});
 f.context.declaration='OTHER';f.context.entry='kept';f.context.focused={start:20};f.context.fullFile=true;f.context.codeNeedsRefresh=true;
 await vm.runInContext("load('a', {preserveSelection:true})",f.context);
 assert.equal(f.context.declaration,'OTHER');assert.equal(f.context.entry,'kept');
 assert.equal(f.context.focused,null);assert.equal(f.context.fullFile,false);assert.equal(f.context.codeNeedsRefresh,false);
});

test('discard reload falls back to the group when the draft-only entry disappears', async () => {
 const f=fixture();
 f.a.declarations.push({name:'OTHER',node:{kind:'object',entries:[{key:'kept',node:{}}]}});
 f.context.declaration='OTHER';f.context.entry='draftOnly';
 await vm.runInContext("load('a', {preserveSelection:true})",f.context);
 assert.equal(f.context.declaration,'OTHER');assert.equal(f.context.entry,null);
 f.context.declaration='DRAFT_ONLY_GROUP';f.context.entry='kept';
 await vm.runInContext("load('a', {preserveSelection:true})",f.context);
 assert.equal(f.context.declaration,'DATA');assert.equal(f.context.entry,null);
});

test('discard reload supports array entries and declaration headers', async () => {
 const f=fixture();f.a.declarations[0].node={kind:'wrap',inner:{kind:'array',items:[{},{}]}};
 f.context.entry='1';await vm.runInContext("load('a', {preserveSelection:true})",f.context);
 assert.equal(f.context.entry,'1');
 f.context.entry=null;await vm.runInContext("load('a', {preserveSelection:true})",f.context);
 assert.equal(f.context.entry,null);
});

test('discard read keeps a newer selection in the same file and never returns from another tab', async () => {
 const f=fixture();f.session.models.delete('a');
 const fresh=model('a','restored');fresh.declarations[0].node={kind:'object',entries:[{key:'newSelection',node:{}}]};
 const reload=vm.runInContext("load('a', {preserveSelection:true})",f.context);
 f.session.navigate();f.context.entry='newSelection';f.requests[0].resolve(fresh);await reload;
 assert.equal(f.context.entry,'newSelection');assert.equal(f.context.model.source,'restored');
 f.session.models.delete('a');
 const second=vm.runInContext("load('a', {preserveSelection:true})",f.context);
 f.session.navigate();await vm.runInContext("load('b')",f.context);f.context.entry='destination';
 f.requests[1].resolve(fresh);assert.equal(await second,false);
 assert.equal(f.context.file,'b');assert.equal(f.context.entry,'destination');
});
test('failed save leaves destination and previous cached data intact',async()=>{
 const f=fixture();const save=vm.runInContext("saveSource('bad')",f.context);
 f.context.model=f.b;f.context.file='b';f.requests[0].reject(Error('invalid'));
 await assert.rejects(save,/invalid/);assert.equal(f.context.model,f.b);assert.equal(f.session.models.get('a'),f.a);
});
test('navigation proceeds while a guarded save is awaiting its response',async()=>{
 const saving=deferred(),session=new EditorSession(),locked={dataset:{},closest:()=>null},nav={dataset:{navigation:'true'}};
 const visits=[];
 const context=vm.createContext({session,entry:null,recordPage(){visits.push(context.entry);},busy:false,codeNeedsRefresh:false,codeDirty:false,preparation:undefined,releasePreparation:undefined,writeLocked:new Set(),literalQueue:Promise.resolve(),failedLiterals:new Map(),
  document:{activeElement:null,body:{classList:{add(){},remove(){}}},querySelectorAll:()=>[locked,nav],querySelector:()=>null},
  $:()=>({querySelector:()=>null}),confirmCodeNavigation(){},notice(){},dialog(){},cancelledOperation:Symbol(),saving,hasPreviewChanges,
 });
 vm.runInContext(code(['updateWriteLock','guard','confirmLeavingPreview','navigate']),context);
 const task=vm.runInContext('guard(() => saving.promise)',context);await Promise.resolve();
 assert.equal(locked.inert,true);assert.notEqual(nav.inert,true);
 await vm.runInContext('navigate(() => { navigated = true; entry = "other"; })',context);
 assert.equal(context.navigated,true);assert.equal(context.busy,true);
 saving.resolve();await task;assert.equal(locked.inert,false);assert.equal(context.busy,false);
 assert.deepEqual(visits,['other']);
 let warnings=0;
 session.preview=previewDraft('カード画像',()=>1,()=>{throw Error('navigation must not serialize');});
 context.confirm=()=>{warnings++;return false;};
 await vm.runInContext('navigate(() => { entry = "lost"; })',context);
 assert.equal(context.entry,'other');
 await vm.runInContext('navigate(() => { entry = "preview"; },true)',context);
 assert.equal(context.entry,'preview');
 assert.equal(warnings,1);
});
