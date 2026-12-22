import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({ optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom' });
const { Player, Enemy } = await server.ssrLoadModule('/src/models/Combatants.ts');
const { PLAYER_DEFINITION } = await server.ssrLoadModule('/src/data/player.ts');
const { ENEMY_DEFINITIONS } = await server.ssrLoadModule('/src/data/enemies.ts');
const { evaluateConditions, playerStateValues } = await server.ssrLoadModule('/src/models/conditions.ts');
const { PortraitSelection } = await server.ssrLoadModule('/src/models/portraitSelection.ts');
const { PORTRAIT_FACTORS } = await server.ssrLoadModule('/src/data/portraitFactors.ts');
await server.close();

function setup() {
  const player = new Player(PLAYER_DEFINITION);
  const enemy = new Enemy(ENEMY_DEFINITIONS.grunt);
  const context = { source: 'system', sourceName: 'test', actor: player, player, enemies: [enemy] };
  const state = playerState => evaluateConditions([{ kind: 'playerState', operator: 'has', playerState }], context);
  return { player, enemy, state, context };
}

test('Invasion includes live connections and combined parasite stacks', () => {
  const { player, enemy, state, context } = setup();
  assert.equal(state('Invasion'), false);
  for (const status of ['InsertV', 'IntrudedM', 'IntrudedA']) {
    enemy.statuses.clear();
    enemy.addStatus(status);
    assert.equal(state('Invasion'), true);
  }
  enemy.hp = 0;
  assert.equal(state('Invasion'), false);
  player.statuses.set('InfestedV_Slime', 2);
  player.statuses.set('InfestedA_AphrodisiacSlime', 1);
  assert.equal(playerStateValues(context).Infestation, 3);
  assert.equal(state('Invasion'), true);
});

test('Battered includes 10% HP, starvation and extreme fatigue', () => {
  const { player, state } = setup();
  player.hp = player.maxHp * 0.1;
  assert.equal(state('Battered'), true);
  player.hp += 1;
  assert.equal(state('Battered'), false);
  for (const status of ['Starvation', 'ExtremeFatigue']) {
    player.statuses.clear();
    player.addStatus(status);
    assert.equal(state('Battered'), true);
  }
});

test('Desire thresholds use the same rank for flavor conditions and portraits', () => {
  const { player, state, context } = setup();
  const selector = new PortraitSelection(['P_normal_idle_1','P_normal_Desire_1','P_normal_Desiregte3_1'], PORTRAIT_FACTORS);
  assert.ok(selector.usesPlayerStates);
  assert.equal(state('Desire'),false);
  for (const [id,level] of [['Aphrodisiac',1],['TurnedOn',1],['InHeat',2],['Frustrated',3],['DesperateToCum',4]]) {
    player.statuses.set(id, 2);
    const stateLevels = playerStateValues(context);
    assert.equal(stateLevels.Desire,level);
    assert.equal(evaluateConditions([{kind:'playerState',operator:'gte',playerState:'Desire',value:3}],context),level >= 3);
    const selected = selector.select({playerId:'P',category:'normal',statuses:new Set(),relics:new Set(),hpRatio:1,epRatio:0,stateLevels});
    assert.equal(selected,level >= 3 ? 'P_normal_Desiregte3_1' : 'P_normal_Desire_1');
  }
});

test('Breathless combines continuous-orgasm states with high Aftershocks', () => {
  const { player, state } = setup();
  assert.equal(state('Breathless'), false);
  player.addStatus('Aftershocks', 9); assert.equal(state('Breathless'), false);
  player.addStatus('Aftershocks', 1); assert.equal(state('Breathless'), true);
  player.statuses.clear(); player.addStatus('OrgasmsHell'); assert.equal(state('Breathless'), true);
});

test('Aroused accepts 80% EP or any qualifying status, never Aftershocks alone', () => {
  const { player, state } = setup();
  player.ep = player.effectiveMaxEp * 0.79; assert.equal(state('Aroused'), false);
  player.ep = player.effectiveMaxEp * 0.80; assert.equal(state('Aroused'), true);
  player.ep = 0; player.addStatus('Aftershocks', 1); assert.equal(state('Aroused'), false);
  player.addStatus('Aftershocks', 9); assert.equal(state('Aroused'), false);
  for (const id of ['Horny','InHeat','Frustrated','DesperateToCum','TurnedOn','Aphrodisiac']) {
    player.statuses.clear(); player.addStatus(id); assert.equal(state('Aroused'), true, id);
  }
});

test('Breathless vetoes all Aroused alternatives, including high EP and Aphrodisiac', () => {
  const {player,state}=setup();
  for(const status of ['Aftershocks','MultipleOrgasms','OrgasmsHell','MultipleOrgasmsTorture']){
    player.statuses.clear();
    player.ep=player.effectiveMaxEp;
    player.addStatus('Aphrodisiac');
    player.addStatus(status,status==='Aftershocks'?10:1);
    assert.equal(state('Breathless'),true);
    assert.equal(state('Aroused'),false);
    player.statuses.delete(status);
    assert.equal(state('Aroused'),true);
  }
});

test('Gagged accepts enemy insertion or intrusion at M and supports notHas', () => {
  const { enemy, state } = setup();
  assert.equal(state('Gagged'), false);
  enemy.addStatus('InsertM'); assert.equal(state('Gagged'), true);
  enemy.statuses.clear(); enemy.addStatus('IntrudedM'); assert.equal(state('Gagged'), true);
});
