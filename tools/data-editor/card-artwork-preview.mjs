import path from 'node:path';
import ts from 'typescript';
import { analyze, additionTree } from './schema.mjs';
import { literal } from './public/sprite-values.js';
import { resolveCardArtworkSource } from './card-artwork-reference.mjs';

/** Read data/geometry literals from the current drafts; never execute edited source. */
export function cardArtworkPreviewConfig(program, root, cardId, draftBase, activeModel) {
  const appearanceFile = 'src/data/cardAppearance.ts';
  const model = activeModel?.file === appearanceFile ? activeModel : analyze(program, root, appearanceFile);
  const appearance = Object.fromEntries(model.declarations.filter(d => !d.typeDefinition).map(d => [d.name, literal(d.node)]));
  // These three files only provide static labels and geometry. Avoid inferring
  // the types of thousands of effects, flavours and Phaser methods for each edit.
  const declarations = relative => {
    const source = program.getSourceFile(path.join(root, relative));
    const values = source.statements.filter(ts.isVariableStatement).flatMap(s => s.declarationList.declarations);
    return key => values.find(d => d.name.getText(source) === key)?.initializer;
  };
  const read = n => n && additionTree(n.getText(n.getSourceFile()));
  const cards = declarations('src/data/cards.ts')('CARD_DEFINITIONS');
  const registry = ts.isCallExpression(cards) ? cards.arguments[0] : cards;
  const card = read(registry.properties?.find(p => p.name?.text === cardId)?.initializer);
  const input = card?.kind === 'call' ? card.args[0] : card;
  const data = literal(input) ?? {};
  const name = input?.entries?.find(e => e.key === 'name')?.node;
  const ui = declarations('src/ui/cardPresentation.ts');
  const layout = Object.fromEntries(['CARD_WIDTH','CARD_HEIGHT','CARD_NAME_PANEL','CARD_BODY_Y','CARD_BODY_PANEL_HEIGHT'].map(key => [key, literal(read(ui(key)))]));
  const artwork = resolveCardArtworkSource(cardId, appearance.CARD_ARTWORK);
  if (artwork.error !== undefined) throw Error(artwork.error);
  const colors = literal(read(declarations('src/data/cardCategories.ts')('CARD_CATEGORY_COLORS')));
  const file = path.join(root, 'src/data/cardAppearance.ts');
  const base = draftBase === undefined ? program.getSourceFile(file) : ts.createSourceFile(file, draftBase, ts.ScriptTarget.Latest);
  return {
    originalSlots: originalSlots(base, cardId),
    artworkCardId: artwork.cardId, artworkSettings: artwork.settings, artworkReferences: artwork.chain.slice(1), artworkParts: appearance.CARD_ARTWORK_VARIANTS?.[artwork.cardId] ?? [],
    width: layout.CARD_WIDTH, height: layout.CARD_HEIGHT, title: layout.CARD_NAME_PANEL,
    bodyY: layout.CARD_BODY_Y, bodyHeight: layout.CARD_BODY_PANEL_HEIGHT,
    frame: appearance.CARD_FRAME, finish: appearance.CARD_RARITY_FINISH[data.rarity ?? 'common'],
    accent: colors[data.categories?.[0]] ?? colors.utility,
    name: name?.kind === 'call' ? literal(name.args[1]) : data.name?.ja ?? cardId,
    cost: data.cost ?? 0,
  };
}

// Read the same base the draft was created against, retaining exact TS values.
function originalSlots(file, cardId) {
  const table = file.statements.filter(ts.isVariableStatement).flatMap(s => s.declarationList.declarations)
    .find(d => d.name.getText(file) === 'CARD_ARTWORK')?.initializer;
  if (!table || !ts.isObjectLiteralExpression(table)) return null;
  const card = table.properties.find(p => p.name?.text === cardId);
  if (!card) return {};
  if (!ts.isPropertyAssignment(card) || !ts.isObjectLiteralExpression(card.initializer)) return null;
  return Object.fromEntries(card.initializer.properties.filter(ts.isPropertyAssignment).map(p => [p.name.text, p.initializer.getText(file)]));
}
