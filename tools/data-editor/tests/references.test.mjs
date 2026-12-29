import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { REFERENCE_FIELDS, referenceKey, referenceFieldRule } from '../public/reference-fields.js';

test('portrait groups use their own factor references without affecting other definitions',()=>{
 for(const [type,group] of Object.entries({states:'playerStates',statuses:'statuses',cards:'cards',relics:'relics'})){
  const parent={entries:[{key:'type',node:{value:type}}]};
  const key=referenceKey('factors',parent,'PORTRAIT_FACTORS');
  assert.deepEqual(referenceFieldRule(key,'PORTRAIT_FACTORS'),[group,'key']);
  assert.equal(referenceKey('factors',parent,'OTHER'),'factors');
 }
});

const parse=file=>ts.createSourceFile(file,fs.readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
test('title voice references are scoped to title settings',()=>{
 for(const key of ['base','touchB','touchBTurnedOn','sigilTurnedOn']){
  assert.deepEqual(referenceFieldRule(key,'TITLE_VOICES'),['voices','key']);
  assert.notDeepEqual(referenceFieldRule(key,'OTHER'),['voices','key']);
 }
});
test('cooldown files use voice definitions only inside the cooldown settings',()=>{
 for(const key of ['strongReleaseFile','files']){
  assert.deepEqual(referenceFieldRule(key,'VOICE_COOLDOWN'),['voices','key']);
  assert.equal(referenceFieldRule(key,'OTHER'),undefined);
 }
});
test('editor reference map serves the same dropdown and validation fields',()=>{
 const server=parse('tools/data-editor/server.mjs'),app=parse('tools/data-editor/public/app.js');
 for(const source of [server,app]) {
  assert.ok(source.statements.some(node=>ts.isImportDeclaration(node)&&node.importClause?.namedBindings?.elements?.some(e=>e.name.text==='referenceFieldRule')));
 }
 assert.ok(Object.values(REFERENCE_FIELDS).every(([group,field])=>group&&['key','id'].includes(field)));
});
test('every browser module dependency, including shared reference fields, has a static server route',()=>{
 const source=parse('tools/data-editor/server.mjs');let allowed,shared;
 const visit=(node,name)=>{
  if(ts.isForOfStatement(node)&&ts.isArrayLiteralExpression(node.expression)&&node.initializer.declarations?.[0]?.name.getText(source)==='name'){
   for(const item of node.expression.elements)visit(node.statement,item.text);
   return;
  }
  if(ts.isVariableDeclaration(node)&&node.name.getText(source)==='allowed')allowed=new Function('return '+node.initializer.getText(source))();
  if(ts.isVariableDeclaration(node)&&node.name.getText(source)==='sharedModules')shared=new Function('return '+node.initializer.getText(source))();
  if(allowed&&ts.isBinaryExpression(node)&&node.operatorToken.kind===ts.SyntaxKind.EqualsToken&&ts.isElementAccessExpression(node.left)&&node.left.expression.getText(source)==='allowed'){
   const read=expr=>new Function('name','return '+expr.getText(source))(name);
   allowed[read(node.left.argumentExpression)]=read(node.right);
  }
  ts.forEachChild(node,child=>visit(child,name));
 };
 visit(source);assert.ok(allowed);
 const visited=new Set();
 const walk=route=>{
  if(visited.has(route))return;visited.add(route);
  if(shared[route])return assert.ok(fs.existsSync(shared[route]),shared[route]);
  assert.ok(allowed[route],route+' is served');
  const [file,mime]=allowed[route];assert.equal(mime,'text/javascript');
  const module=parse(path.join('tools/data-editor/public',file));
  const follow=node=>{
   const specifier=ts.isImportDeclaration(node)?node.moduleSpecifier:
    ts.isCallExpression(node)&&node.expression.kind===ts.SyntaxKind.ImportKeyword?node.arguments[0]:null;
   if(specifier&&ts.isStringLiteral(specifier)&&(specifier.text.startsWith('.')||specifier.text.startsWith('/shared/')))walk(path.posix.resolve(path.posix.dirname(route),specifier.text));
   ts.forEachChild(node,follow);
  };
  follow(module);
 };
 walk('/app.js');
 for(const file of ['reference-fields','page-search','text-studio','presentation-stage'])assert.ok(visited.has('/'+file+'.js'),file);
});
