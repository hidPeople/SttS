import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import ts from 'typescript';

function functions(file, names) {
  const source = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
  const declarations = source.statements.filter(n => ts.isFunctionDeclaration(n) && names.includes(n.name.text));
  return ts.transpileModule(declarations.map(n => n.getText(source).replace(/^export /, '')).join('\n'),
    { compilerOptions: { target: ts.ScriptTarget.ES2020 } }).outputText;
}
const code = functions('src/ui/pointerActions.ts', ['onPrimaryClick', 'onBackdropClick'])
  + functions('src/ui/runSettings.ts', ['populateRunSettings']);
const populate = new Function('GAME_FONT', 'SETTINGS_STATE', 'playSe', 'runMenuButton', code + ';return populateRunSettings;')(
  'test', { language: 'ja' }, () => {}, (_scene, _x, _y, _w, _h, label, action) => ({label, action}));
const hit = () => Object.assign(new EventEmitter(), {
  setInteractive() { this.interactive = true; return this; },
  setStrokeStyle() { return this; }, setOrigin() { return this; },
});

test('map and battle settings close on a backdrop click, never on a panel click or drag out', () => {
  for (const battle of [false, true]) {
    let closed = 0;
    const children = [];
    const menu = {scene: {add: {rectangle: hit, text: hit}}, setVisible() {}, add(nodes) { children.push(...[nodes].flat()); }};
    const special = battle ? hit().setInteractive() : undefined;
    populate(menu, {shade: special, close: () => closed++, saves: {}, restart: battle ? {enabled: true} : undefined});
    const [shade, panel] = children;
    if (battle) assert.equal(shade, special);
    assert.ok(shade.interactive && panel.interactive);
    const click = (from, to, downTime) => {
      from.emit('pointerdown', {button: 0, downTime});
      to.emit('pointerup', {button: 0, downTime});
    };
    click(panel, panel, 1);
    click(panel, shade, 2);
    click(shade, panel, 3);
    assert.equal(closed, 0);
    click(shade, shade, 4);
    assert.equal(closed, 1);
    children.at(-1).action();
    assert.equal(closed, 2);
  }
});
