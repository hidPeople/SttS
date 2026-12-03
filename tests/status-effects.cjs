const { openTestGame } = require('./helpers/browser-game.cjs');
// Browser is only a module host for Phaser-dependent combat logic. No UI operations or visual assertions.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ ...(process.env.BROWSER_EXECUTABLE ? { executablePath: process.env.BROWSER_EXECUTABLE } : {}), headless: true });
  try {
    const page = await browser.newPage();
    await openTestGame(page);
    const result = await page.evaluate(async () => {
      const { BattleScene } = await import('/src/scenes/BattleScene.ts');
      const { Enemy, Player } = await import('/src/models/Combatants.ts');
      const { ENEMY_DEFINITIONS } = await import('/src/data/enemies.ts');
      const { PLAYER_DEFINITION } = await import('/src/data/player.ts');
      const { effect } = await import('/src/data/effectBuilders.ts');
      const { StatusRuntime } = await import('/src/models/statusRuntime.ts');
      const { EFFECT_TIMINGS } = await import('/src/models/types.ts');
      const { SETTINGS_STATE } = await import('/src/models/localization.ts');
      const s = new BattleScene();
      s.battleRandom = () => 0.5;
      // Stub presentation boundaries, leaving target resolution, chance, damage and status hooks real.
      for (const key of ['updateHud', 'playStatusAppliedMotion', 'syncPlayerFaintedPose', 'refreshHandCardUsabilities', 'addGlobalFlavorEvent', 'playDamageEffect', 'showDamageNumber', 'addPlayerEpDamageQuote', 'addEpDamageBattleLog', 'playerEpDamageMotion']) s[key] = () => {};
      s.addFlavorEvent = () => new Set();
      for (const key of ['pulseStatusIcon', 'addStatusApplicationLog', 'runStatusTriggerVisuals', 'wait', 'runEnemyReactionsForPlayerSelfEpDamage']) s[key] = async () => {};
      s.addEffectCardsToHand = async () => ({ count: 0 });
      s.relicTriggersForTiming = () => [];
      s.playerEffectY = () => 0;
      const fresh = (definitions = [ENEMY_DEFINITIONS.grunt]) => {
        s.player = new Player(PLAYER_DEFINITION); s.player.statuses.clear();
        s.enemies = definitions.map(d => new Enemy(d)); s.enemy = s.enemies[0];
        s.enemyViews = s.enemies.map(enemy => ({ enemy }));
        s.statusRuntime = new StatusRuntime(); s.isPlayerTurn = true;
        s.statusRuntime.advance(s.player, s.enemies, 0);
      };
      const apply = (target, status) => s.applyStatusToCombatantWithTriggers(target, status, 1);
      const state = 'Aphrodisiac', cardSpread = [], contacts = [], slimeContacts = [], rolls = [], idle = [];
      for (const contact of ['InsertA', 'InsertV', 'InsertM', 'IntrudedA', 'IntrudedV', 'IntrudedM']) {
        fresh(); await apply(s.player, state); await apply(s.enemy, contact);
        contacts.push([s.enemy.hasStatus(contact), s.enemy.statuses.get(state)]);
      }
      for (const [part, amount, source, chance] of [['M', .1, 'card', 1], ['V', .1, 'card', 1], ['A', .1, 'card', 1], ['B', .1, 'card', 1], ['C', .1, 'card', 1], ['M', 0, 'card', 1], ['M', .1, 'status', 1], ['M', .1, 'card', 0]]) {
        fresh([ENEMY_DEFINITIONS.grunt, ENEMY_DEFINITIONS.grunt, ...['softBody', 'sexToy'].map(trait => ({ ...ENEMY_DEFINITIONS.grunt, traits: [trait] })), { ...ENEMY_DEFINITIONS.grunt, maxEp: 0 }]);
        // The other grunt is connected but was not hit by this card.
        s.enemies[1].statuses.set('IntrudedV', 1);
        await apply(s.player, state);
        const damageResult = { messages: [], causedPlayerOrgasm: false, damagedEnemies: new Map() };
        for (const [index, enemy] of s.enemies.entries()) if (index !== 1) s.addEnemyDamage(damageResult, enemy, 1);
        const selfHit = effect('epDamage', 'player', amount, { epDamageParts: [part], chance });
        await s.executeEffect(selfHit, s.battleEventContext({ source, actor: s.player }), damageResult);
        cardSpread.push(s.enemies.map(e => e.hasStatus(state)));
      }
      fresh(); await apply(s.player, state); await apply(s.enemy, state);
      const multipliers = [s.playerNonArousalEpDamageMultiplier(), s.modifiedEnemyEpDamage(4, s.enemy, false)];
      for (const contact of ['IntrudedA', 'IntrudedV', 'IntrudedM']) {
        fresh([ENEMY_DEFINITIONS.aphrodisiacSlime]);
        const reaction = s.enemy.definition.reactionRules.find(rule => rule.effects.some(e => e.status === contact));
        await s.executeEffects(reaction.effects.filter(e => e.kind === 'status'), s.battleEventContext({ source: 'enemyIntent', actor: s.enemy }));
        const immediate = s.player.statuses.get(state);
        s.player.consumeStatus(state, 1);
        s.statusRuntime.advance(s.player, s.enemies, 0);
        await s.runStatusTriggersForTiming(EFFECT_TIMINGS.TurnStart, {}, { skipEffectKinds: new Set(['hpDamage', 'epDamage', 'addCardToHand']) });
        slimeContacts.push([immediate, s.player.statuses.get(state), s.enemy.hasStatus(state)]);
      }
      for (const part of ['A', 'V']) for (const stacks of [1, 2, 10]) for (const passes of [true, false]) {
        fresh(); const damage = [];
        s.applyPlayerEpDamage = async amount => { damage.push(amount); return false; };
        s.player.statuses.set(`Infested${part}_AphrodisiacSlime`, stacks);
        const threshold = 1 - .85 ** stacks;
        const roll = threshold + (passes ? -1e-6 : 1e-6);
        const random = s.battleRandom; s.battleRandom = () => roll;
        try { await s.runStatusTriggersForTiming(EFFECT_TIMINGS.PlayerActionStart); }
        finally { s.battleRandom = random; }
        rolls.push([damage, s.player.hasStatus(state)]);
      }
      fresh();
      const chances = [0, 1, 2, 10].map(statusStacks => s.effectChance(effect('status', 'player', 1, { chance: .15, chancePerStack: true }), s.battleEventContext({ source: 'status', statusStacks })));
      const ordinaryChance = s.effectChance(effect('status', 'player', 1, { chance: .15 }), s.battleEventContext({ source: 'status', statusStacks: 10 }));
      const tips = {};
      s.playerStatusIcons = {};
      const previousLanguage = SETTINGS_STATE.language;
      try {
        for (const language of ['ja', 'en']) {
          SETTINGS_STATE.language = language;
          for (const owner of ['player', 'enemy']) {
            s.showStatusTooltipText = text => { tips[`${language}:${owner}`] = text; };
            s.showStatusTooltip(state, 3, 0, 0, owner === 'player' ? s.playerStatusIcons : {});
          }
        }
      } finally { SETTINGS_STATE.language = previousLanguage; }
      for (const history of [[0, 0], [0, 1], [1, 0]]) {
        fresh(); await apply(s.player, state);
        s.statusRuntime.advance(s.player, s.enemies, history[0]);
        await s.runTurnStartHooks(); const first = s.player.hasStatus('Horny');
        s.statusRuntime.advance(s.player, s.enemies, history[1]);
        await s.runTurnStartHooks(); idle.push([first, s.player.hasStatus('Horny')]);
      }
      return { contacts, cardSpread, multipliers, slimeContacts, rolls, idle, chances, ordinaryChance, tips };
    });
    assert.deepEqual(result.contacts, Array(6).fill([true, 3]));
    assert.deepEqual(result.cardSpread, [...Array(3).fill([true, false, false, false, false]), ...Array(5).fill(Array(5).fill(false))]);
    assert.deepEqual(result.multipliers, [1.5, 6]);
    assert.deepEqual(result.slimeContacts, Array(3).fill([3, 3, false]));
    assert.deepEqual(result.rolls, Array(2).fill([1, 2, 10].flatMap(n => [[[n], true], [[n], false]])).flat());
    assert.equal(result.chances[0], 0); assert.equal(result.chances[1], .15);
    assert.ok(Math.abs(result.chances[2] - .2775) < 1e-12);
    assert.ok(Math.abs(result.chances[3] - .8031255956592774) < 1e-12);
    assert.equal(result.ordinaryChance, .15);
    assert.match(result.tips['ja:player'], /・プレイヤーはターン開始時のEP自然回復を停止する。\n・粘膜接触した相手も媚薬状態にする。/);
    assert.doesNotMatch(result.tips['ja:enemy'], /自然回復|伝播|プレイヤー/);
    assert.match(result.tips['ja:enemy'], /EPダメージ/);
    assert.ok(result.tips['en:player'].includes('• You do not recover EP at turn start.\n• Mucosal contact spreads Aphrodisiac to your partner.'));
    assert.doesNotMatch(result.tips['en:enemy'], /recovery|transfer|Player/);
    assert.match(result.tips['en:enemy'], /EP damage/);
    assert.deepEqual(result.idle, [[false, true], [false, false], [false, false]]);
    console.log('PASS combat hooks: transfer to damaged targets, immunity, multipliers, contact refresh, independent per-stack chance, two-turn history');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exit(1); });
