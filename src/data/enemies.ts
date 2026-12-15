import { EFFECT_TIMINGS, FLAVOR_EVENTS, type EnemyDefinition, type EnemyReactionRule, type EnemyTrait, type EpDamagePart, type StatusApplication, type StatusEffect } from '../models/types';
import { text as l } from '../models/localization';
import { condition, defineEnemyIntent, effect } from './effectBuilders';

const intruded: StatusEffect[] = ['IntrudedA', 'IntrudedV', 'IntrudedM'];
const inserted: StatusEffect[] = ['InsertA', 'InsertV', 'InsertM'];
const notIntruded = [condition('status', 'notHas', { target: 'self', statuses: intruded })];
const hasIntruded = [condition('status', 'has', { target: 'self', statuses: intruded })];
const hasIntrudedA = [condition('status', 'has', { target: 'self', status: 'IntrudedA' })];
const hasIntrudedV = [condition('status', 'has', { target: 'self', status: 'IntrudedV' })];
const notIntrudedM = [condition('status', 'notHas', { target: 'self', status: 'IntrudedM' })];
const notInserted = [condition('status', 'notHas', { target: 'self', statuses: inserted })];
const hasInserted = [condition('status', 'has', { target: 'self', statuses: inserted })];
const hasInsertedAV = [condition('status', 'has', { target: 'self', statuses: ['InsertA', 'InsertV'] })];
const hasInsertedM = [condition('status', 'has', { target: 'self', status: 'InsertM' })];
const hasBothIntruded = [...hasIntrudedA, ...hasIntrudedV];
const hasOnlyIntrudedA = [...hasIntrudedA, condition('status', 'notHas', { target: 'self', status: 'IntrudedV' })];
const hasOnlyIntrudedV = [...hasIntrudedV, condition('status', 'notHas', { target: 'self', status: 'IntrudedA' })];
const playerNotBound = [condition('status', 'notHas', { target: 'player', status: 'Bound' })];
const noInsertAt = (part: Extract<EpDamagePart, 'A' | 'V' | 'M'>) => [
  condition('bodyPartStatus', 'notHas', { parts: [part], bodyPartStatusKinds: ['insert'] }),
];
const noInsertOrIntrusionAt = (part: Extract<EpDamagePart, 'A' | 'V' | 'M'>) => [
  condition('bodyPartStatus', 'notHas', { parts: [part], bodyPartStatusKinds: ['insert', 'intruded'] }),
];
const hasInsertOrIntrusionAt = (part: Extract<EpDamagePart, 'A' | 'V' | 'M'>) => [
  condition('bodyPartStatus', 'has', { parts: [part], bodyPartStatusKinds: ['insert', 'intruded'] }),
];
const manIntrusionPart = l('{enemy}\'s penis', '{enemy}のペニス');
const dildoIntrusionPart = l('{enemy}\'s dildo', '{enemy}のディルド');
const bodyIntrusionPart = l('{enemy}\'s body', '{enemy}の体');
const partOfIntrusionPart = l('part of {enemy}', '{enemy}の一部');

// Applied instead of resting when a second orgasm interrupts the forced action.
export const ENEMY_AFTERSHOCKS_OVERLOAD: StatusApplication = { effect: 'Charm', stacks: 1 };
export const ENEMY_ORGASM_AFTERSHOCKS_INTENT = defineEnemyIntent({
  id: 'orgasmAftershocks',
  label: l('Orgasm Aftershocks', '絶頂余韻'),
  effects: [],
  flavors: {
    [FLAVOR_EVENTS.Enemy.Intent]: [
      { kind: 'narration', text: l('{enemy} is panting in the aftershocks of orgasm.', '{enemy}は絶頂の余韻で呼吸を荒げている。') },
      { kind: 'narration', text: l('{enemy} is dazed by the aftershocks of orgasm.', '{enemy}は絶頂の余韻でボーっとしている。') },
      { kind: 'narration', text: l('{enemy} seems exhausted from the intense orgasm.', '{enemy}は激しい絶頂で疲れている様だ。') },
    ],
    [FLAVOR_EVENTS.Enemy.OrgasmAftershocksOverload]: [
      { kind: 'narration', text: l('{enemy} is driven wild as {player} forces more pleasure into him.', '{enemy}は{player}に強制的に快感を流し込まれ暴走している。') },
      { kind: 'narration', text: l('{enemy} is aroused by the further pleasure from {player}.', '{enemy}は{player}からのさらなる快感に発情した。') },
      { kind: 'narration', text: l('{enemy} is obsessed with the pleasure {player} gives him.', '{enemy}は{player}が与える快感に夢中になっている。') },
    ],
  },
});

function selfEpReaction(
  id: string,
  parts: EpDamagePart[],
  effects: EnemyReactionRule['effects'],
  options: {
    conditions?: EnemyReactionRule['conditions'];
    priority?: number;
    cardIds?: string[];
    categories?: EnemyReactionRule['trigger']['categories'];
    timing?: EnemyReactionRule['timing'];
    flavors?: EnemyReactionRule['flavors'];
  } = {},
): EnemyReactionRule {
  return {
    id,
    trigger: {
      kind: 'playerSelfEpDamage',
      parts,
      minBaseAmount: 0.1,
      cardIds: options.cardIds,
      categories: options.categories ?? ['caress'],
    },
    effects,
    conditions: options.conditions,
    priority: options.priority,
    timing: options.timing,
    flavors: options.flavors,
  };
}

function softBodyIntrusionReaction(part: Extract<EpDamagePart, 'A' | 'V' | 'M'>, status: StatusEffect): EnemyReactionRule {
  return selfEpReaction(`softBodyIntrusion${part}`, [part], [
    effect('epDamage', 'player', 4, { attackAttribute: 'love', epDamageParts: [part] }),
    effect('status', 'self', 1, { status, stacks: 1 }),
  ], {
    conditions: [...notIntruded, ...noInsertAt(part)],
    priority: 80,
    flavors: {
      [FLAVOR_EVENTS.Enemy.Intent]: [
        { kind: 'narration', text: l(`{enemy} reacts and presses {intrusionPart} in {default${part}I}.`, `{enemy}が反応し、{default${part}I}に{intrusionPart}を押し込んできた。`) },
      ],
    },
  });
}

function maleInsertReaction(part: Extract<EpDamagePart, 'V'>): EnemyReactionRule {
  return selfEpReaction(`maleInsert${part}`, [part], [
    effect('status', 'self', 1, { status: 'InsertV', stacks: 1 }),
  ], {
    conditions: [...notInserted, ...noInsertOrIntrusionAt(part)],
    priority: 90,
    timing: 'beforePlayerSelfEpDamage',
    flavors: {
      [FLAVOR_EVENTS.Enemy.Intent]: [
        { kind: 'narration', text: l('{player} lowers herself onto {intrusionPart}.', '{player}は{intrusionPart}に腰を下ろした。') },
      ],
    },
  });
}

function maleInsertFallbackAReaction(): EnemyReactionRule {
  return selfEpReaction('maleInsertAWhenVOccupied', ['V'], [
    effect('status', 'self', 1, { status: 'InsertA', stacks: 1 }),
  ], {
    conditions: [...notInserted, ...hasInsertOrIntrusionAt('V'), ...noInsertOrIntrusionAt('A')],
    priority: 89,
    timing: 'beforePlayerSelfEpDamage',
    flavors: {
      [FLAVOR_EVENTS.Enemy.Intent]: [
        { kind: 'narration', text: l('{enemy} found {defaultV} occupied and inserted into {defaultA}.', '{enemy}は{defaultV}が埋まっていたので{defaultA}に挿入してきた。') },
      ],
    },
  });
}

export const ENEMY_TRAIT_REACTIONS: Partial<Record<EnemyTrait, EnemyReactionRule[]>> = {
  male: [{
    id: 'maleInsertMReaction',
    trigger: { kind: 'playerSelfEpDamage', parts: ['M'] },
    conditions: [condition('status', 'has', { target: 'self', status: 'Charm' }), ...notInserted, ...noInsertOrIntrusionAt('M')],
    timing: 'afterCardPlay',
    priority: 90,
    effects: [effect('status', 'self', 1, { status: 'InsertM', stacks: 1 })],
    flavors: {
      [FLAVOR_EVENTS.Enemy.Intent]: [
        { kind: 'narration', text: l("{enemy} grabs {player}'s head and thrusts into her {defaultMI}.", '{enemy}は{player}の頭を掴んで{defaultMI}に突き入れてきた。') },
      ],
    },
  }],
};

function sexToyRubOneReaction(): EnemyReactionRule {
  return {
    id: 'sexToyRubOneInsert',
    trigger: {
      kind: 'playerSelfEpDamage',
      minBaseAmount: 0.1,
      cardIds: ['rubOneOut', 'rubOne'],
    },
    conditions: notInserted,
    priority: 100,
    variants: [
      {
        id: 'insertV',
        effects: [effect('status', 'self', 1, { status: 'InsertV', stacks: 1 })],
        conditions: noInsertOrIntrusionAt('V'),
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [
            { kind: 'narration', text: l('{player} lowers herself onto {intrusionPart}.', '{player}は{intrusionPart}に腰を下ろした。') },
          ],
        },
      },
      {
        id: 'insertA',
        effects: [effect('status', 'self', 1, { status: 'InsertA', stacks: 1 })],
        conditions: noInsertOrIntrusionAt('A'),
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [
            { kind: 'narration', text: l('{player} lowers herself onto {intrusionPart}.', '{player}は{intrusionPart}に腰を下ろした。') },
          ],
        },
      },
    ],
  };
}

const GRUNT_DEFINITION: EnemyDefinition = {
    id: 'grunt',
    sprite: 'grunt',
    spriteRules: [
      { sprite: 'gruntCharm', conditions: [condition('status', 'has', { target: 'self', statuses: ['Charm', ...inserted] })] },
      { sprite: 'gruntCharm', intentIds: ['orgasmAftershocks'] },
    ],
    name: l('Grunt', '下級兵'),
    maxHp: 54,
    maxEp: 12,
    stages: [1],
    threat: 1,
    traits: ['male'],
    intrusionPart: manIntrusionPart,
    reactionRules: [
      maleInsertReaction('V'),
      maleInsertFallbackAReaction(),
    ],
    deathNarrations: [
      { cause: 'hpDamage', text: l('{enemy} was defeated.', '{enemy}を倒した。') },
      { cause: 'hpDrain', text: l('{enemy} was drained dry.', '{enemy}の精気を吸いつくした。') },
    ],
    intents: [
      defineEnemyIntent({
        label: l('slice', '斬撃'),
        effects: [effect('hpDamage', 'player', 7, { attackAttribute: 'slice' })],
        conditions: notInserted,
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [{ kind: 'narration', text: l('The Grunt swings with desperate force.', '下級兵が必死の力で剣を振るう。') }],
        },
      }),
      defineEnemyIntent({
        label: l('strike', '打撃'),
        effects: [effect('hpDamage', 'player', 4, { attackAttribute: 'strike' })],
        conditions: notInserted,
      }),
      defineEnemyIntent({
        id: 'inOut', label: l('Slamming Hips', '連続ピストン'),
        effects: [
          effect('epDamage', 'player', 5, { attackAttribute: 'love', epDamageParts: ['V'], epDamagePartMode: 'actorIntruded' }),
          effect('epDamage', 'self', 7, { attackAttribute: 'love' }),
        ],
        conditions: hasInsertedAV,
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [
            {
              conditions: [condition('status', 'has', { target: 'actor', status: 'InsertV' })],
              lines: [
                { kind: 'narration', text: l("The grunt thrusts into {player}'s {V}.", "下級兵は{V}に挿入したまま腰を打ち付ける。") },
              ],
            },
            {
              conditions: [condition('status', 'has', { target: 'actor', status: 'InsertA' })],
              lines: [
                { kind: 'narration', text: l("The grunt thrusts into {player}'s {A}.", "下級兵は{A}に挿入したまま腰を打ち付ける。") },
              ],
            },
            {
              lines: [
                { kind: 'narration', text: l("{enemy} moves against the connected part.", "{enemy}は繋がった部位に動きを伝える。") },
              ],
            }
          ],
        },
      }),
      defineEnemyIntent({
        id: 'irrumatio', label: l('Irrumatio', 'イラマチオ'),
        effects: [
          effect('epDamage', 'player', 1, { attackAttribute: 'love', epDamageParts: ['M'] }),
          effect('hpDamage', 'player', 2, { attackAttribute: 'strike' }),
          effect('epDamage', 'self', 7, { attackAttribute: 'love' }),
        ],
        conditions: hasInsertedM,
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [
            { kind: 'narration', text: l("Still inside {player}'s {MI}, the grunt grabs her head and presses it firmly against him.", '下級兵は{MI}に挿入したまま{player}の頭を掴んで強く押し付ける。') },
          ],
        },
      }),
    ],
    intents_E: [
      defineEnemyIntent({
        id: 'insertV', label: l('Fuck', '挿入'),
        effects: [
          effect('epDamage', 'player', 4, { attackAttribute: 'love', epDamageParts: ['V'] }),
          effect('epDamage', 'self', 6, { attackAttribute: 'love' }),
          effect('status', 'self', 1, { status: 'InsertV', stacks: 1 }),
        ],
        conditions: [...notInserted, ...noInsertOrIntrusionAt('V')],
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [
            {
              conditions: [condition('status', 'has', { target: 'player', statuses: ['Fainted', 'Bound'] })],
              lines: [
                { kind: 'narration', text: l("Emboldened by {player}'s inability to resist, {enemy} closes in.", "抵抗できない{player}の様子に勢いづき、{enemy}が迫る。") },
              ],
            },
            { // 飢餓
              conditions: [
                condition('status', 'has', { target: 'player', status: 'Starvation' }),
              ],
              lines: [
                { kind: 'narration', text: l("Led on by her invitation, the grunt plunged right into {player}\'s parched {defaultV}.", '誘われるがまま、下級兵はまだ濡れていない{defaultV}へと突き入れてきた。') }
              ],
            },
            { // 通常
              lines: [
                { kind: 'narration', text: l("Led on by her invitation, the grunt plunged right into her.", '誘われるがまま、下級兵は{V}へと突き入れてきた。') }
              ],
            },
          ],
        },
      }),
      defineEnemyIntent({
        id: 'insertA', label: l('Fuck', '挿入'),
        effects: [
          effect('epDamage', 'player', 4, { attackAttribute: 'love', epDamageParts: ['A'] }),
          effect('epDamage', 'self', 6, { attackAttribute: 'love' }),
          effect('status', 'self', 1, { status: 'InsertA', stacks: 1 }),
        ],
        conditions: [...notInserted, ...hasInsertOrIntrusionAt('V'), ...noInsertOrIntrusionAt('A')],
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [{ kind: 'narration', text: l('{enemy} found {defaultV} occupied and inserted into {defaultA}.', '{enemy}は{defaultV}が埋まっていたので{defaultA}に挿入してきた。') }],
        },
      }),
      defineEnemyIntent({
        id: 'lustfulThrust', label: l('Lustful Thrust', '欲情高速ピストン'),
        effects: [
          effect('epDamage', 'player', 6, { attackAttribute: 'love', epDamageParts: ['V'], epDamagePartMode: 'actorIntruded' }),
          effect('epDamage', 'self', 10, { attackAttribute: 'love' }),
        ],
        conditions: hasInsertedAV,
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [
            {
              conditions: [condition('status', 'has', { target: 'actor', status: 'InsertV' })],
              lines: [
                { kind: 'narration', text: l("Driven by pure lust, the grunt thrusts into {player}'s {V}.", "下級兵は欲望のままに、{player}の{V}に挿入したまま腰を打ち付ける。") },
              ],
            },
            {
              conditions: [condition('status', 'has', { target: 'actor', status: 'InsertA' })],
              lines: [
                { kind: 'narration', text: l("Driven by pure lust, the grunt thrusts into {player}'s {A}.", "下級兵は欲望のままに、{player}の{A}に挿入したまま腰を打ち付ける。") },
              ],
            },
            {
              lines: [
                { kind: 'narration', text: l("{enemy} moves against the connected part.", "{enemy}は繋がった部位に動きを伝える。") },
              ],
            }
          ],
        },
      }),
      defineEnemyIntent({
        id: 'lustfulIrrumatio', label: l('Lustful irrumatio', '欲情高速イラマ'),
        effects: [
          effect('epDamage', 'player', 1, { attackAttribute: 'love', epDamageParts: ['M'] }),
          effect('hpDamage', 'player', 2, { attackAttribute: 'strike' }),
          effect('epDamage', 'self', 10, { attackAttribute: 'love' }),
        ],
        conditions: hasInsertedM,
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [
            { kind: 'narration', text: l("Driven by lust, the grunt thrusts his hips roughly while still inside {player}'s {MI}.", '下級兵は欲望のままに、{player}の{MI}に挿入したまま腰を乱暴に打ち付ける。') },
          ],
        },
      }),
      defineEnemyIntent({
        id: 'fingering', label: l('Fingering', '手マン'),
        effects: [effect('epDamage', 'player', 5, {
          attackAttribute: 'love', epDamageParts: ['V'],
          epDamagePartRules: [{
            conditions: [condition('bodyPartStatus', 'has', { parts: ['V'], bodyPartStatusKinds: ['insert'] })],
            parts: ['C'],
          }],
        })],
        conditions: notInserted,
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [
            { // C：飢餓・EP50%以下かつこの戦闘中の絶頂回数0
              conditions: [
                condition('bodyPartStatus', 'has', { parts: ['V'], bodyPartStatusKinds: ['insert'] }),
                condition('status', 'has', { target: 'player', status: 'Starvation' }),
                condition('epPercent', 'lte', { target: 'player', value: 50 }),
                condition('playerOrgasmsThisBattle', 'eq', { value: 0 }),
              ],
              lines: [
                { kind: 'narration', text: l('The Grunt\'s fingers are kneading {defaultC}!', "下級兵の指が{defaultC}を執拗にこね回す。") },
              ],
            },
            { // C：飢餓・上記以外
              conditions: [
                condition('bodyPartStatus', 'has', { parts: ['V'], bodyPartStatusKinds: ['insert'] }),
                condition('status', 'has', { target: 'player', status: 'Starvation' }),
              ],
              lines: [
                { kind: 'narration', text: l('The Grunt\'s fingers are kneading {defaultC}!', "下級兵の指が、{defaultC}を執拗にこね回す。") },
              ],
            },
            { // C：通常
              conditions: [
                condition('bodyPartStatus', 'has', { parts: ['V'], bodyPartStatusKinds: ['insert'] }),
              ],
              lines: [
                { kind: 'narration', text: l('The Grunt\'s fingers are kneading {defaultC}!', "下級兵の指が、{defaultC}を執拗にこね回す。") },
              ],
            },
            { // V：飢餓・EP50%以下かつこの戦闘中の絶頂回数0
              conditions: [
                condition('bodyPartStatus', 'notHas', { parts: ['V'], bodyPartStatusKinds: ['insert'] }),
                condition('status', 'has', { target: 'player', status: 'Starvation' }),
                condition('epPercent', 'lte', { target: 'player', value: 50 }),
                condition('playerOrgasmsThisBattle', 'eq', { value: 0 }),
              ],
              lines: [
                { kind: 'narration', text: l('The grunt\'s finger stirs inside {player}\'s {defaultVI} as she struggles to react.', '下級兵の指が、反応の鈍い{player}の{defaultVI}をかき回す。') },
              ],
            },
            { // V：飢餓・上記以外
              conditions: [
                condition('bodyPartStatus', 'notHas', { parts: ['V'], bodyPartStatusKinds: ['insert'] }),
                condition('status', 'has', { target: 'player', status: 'Starvation' }),
              ],
              lines: [
                { kind: 'narration', text: l('The grunt\'s finger stirs inside her {defaultVI}.', '下級兵の指が{defaultVI}をかき回す。') },
              ],
            },
            { // V：通常
              conditions: [
                condition('bodyPartStatus', 'notHas', { parts: ['V'], bodyPartStatusKinds: ['insert'] }),
              ],
              lines: [
                { kind: 'narration', text: l('The grunt\'s finger stirs inside her {VI}.', '下級兵の指が{VI}をかき回す。') },
              ],
            },
          ],
        },
      }),
    ],
  };

export const ENEMY_DEFINITIONS: Record<string, EnemyDefinition> = {
  ForcedOrgasmMachine: {
    id: 'ForcedOrgasmMachine',
    name: l('Forced Orgasm Machine', '鬼イかせマシン'),
    maxHp: 1,
    maxEp: 0,
    stages: [100],
    threat: 100,
    traits: ['sexToy', 'male'],
    intrusionPart: dildoIntrusionPart,
    reactionRules: [
      sexToyRubOneReaction(),
      maleInsertReaction('V'),
      maleInsertFallbackAReaction(),
    ],
    deathNarrations: [
      { cause: 'hpDamage', text: l('{enemy} was destroyed.', '{enemy}を破壊した。') },
    ],
    intents: [
      defineEnemyIntent({
        id: 'idling', label: l('idling', 'アイドリング'),
        effects: [effect('status', 'player', 1, { status: 'Horny', stacks: 1 }),],
        conditions: notInserted,
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [
            {
              conditions: [condition('status', 'has', { target: 'player', statuses: ['DesperateToCum', 'Frustrated'] })],
              lines: [
                { kind: 'narration', text: l('The monotonous movement of the machine is transfixing.', '機械の単調な動きから目が離せない。') },
              ],
            },
            {
              lines: [
                { kind: 'narration', text: l('The machine continues to move slowly.', '機械はゆっくりと動き続けている。') },
              ],
            },
            {
              conditions: [condition('status', 'gte', { target: 'player', status: 'Aftershocks', value: 10 }), condition('playerState', 'has', { playerState: 'Gagged' })],
              lines: [
                { kind: 'quote', text: l('"(N-No, I really can\'t take any more!)"', '「（も、もうこれ以上はヤバい！）」') },
              ],
            },
            {
              conditions: [condition('status', 'gte', { target: 'player', status: 'Aftershocks', value: 10 })],
              lines: [
                { kind: 'quote', text: l('"N-No, I really can\'t take any more!"', '「も、もうこれ以上はヤバい！」') },
              ],
            },
            {
              conditions: [condition('status', 'gte', { target: 'player', status: 'Aftershocks', value: 3 }), condition('playerState', 'has', { playerState: 'Gagged' })],
              lines: [
                { kind: 'quote', text: l('"(I don\'t think I can take any more...)"', '「（……これ以上は無理かも……）」') },
              ],
            },
            {
              conditions: [condition('status', 'gte', { target: 'player', status: 'Aftershocks', value: 3 })],
              lines: [
                { kind: 'quote', text: l('"I don\'t think I can take any more..."', '「……これ以上は無理かも……」') },
              ],
            },
            {
              conditions: [condition('status', 'has', { target: 'player', status: 'DesperateToCum' }), condition('playerState', 'has', { playerState: 'Gagged' })],
              lines: [
                { kind: 'quote', text: l('"(I can\'t hold back anymore! Only one time... It\'s just for one time...!)"', '「（もう我慢できない！1回だけ……1回入れるだけだから……！）」') },
              ],
            },
            {
              conditions: [condition('status', 'has', { target: 'player', status: 'DesperateToCum' })],
              lines: [
                { kind: 'quote', text: l('"I can\'t hold back anymore! Only one time... It\'s just for one time...!"', '「もう我慢できない！1回だけ……1回入れるだけだから……！」') },
              ],
            },
            {
              conditions: [condition('status', 'has', { target: 'player', status: 'Frustrated' }), condition('playerState', 'has', { playerState: 'Gagged' })],
              lines: [
                { kind: 'quote', text: l('"(I\'m just going to put it in once...)"', '「（1回入れるだけなら……）」') },
              ],
            },
            {
              conditions: [condition('status', 'has', { target: 'player', status: 'Frustrated' })],
              lines: [
                { kind: 'quote', text: l('"I\'m just going to put it in once..."', '「1回入れるだけなら……」') },
              ],
            },
            {
              conditions: [condition('status', 'has', { target: 'player', statuses: ['Horny', 'InHeat'] }), condition('playerState', 'has', { playerState: 'Gagged' })],
              lines: [
                { kind: 'quote', text: l('"(Just a little bit... wouldn\'t hurt...)"', '「（ちょっとだけなら……痛くないよね…）」') },
              ],
            },
            {
              conditions: [condition('status', 'has', { target: 'player', statuses: ['Horny', 'InHeat'] })],
              lines: [
                { kind: 'quote', text: l('"Just a little bit... wouldn\'t hurt..."', '「ちょっとだけなら……痛くないよね…」') },
              ],
            },
            {
              conditions: [condition('playerState', 'has', { playerState: 'Gagged' })],
              lines: [
                { kind: 'quote', text: l('"(What if this is inserted into me...?)"', '「（……もしこれを挿入したら……。）」') },
              ],
            },
            {
              lines: [
                { kind: 'quote', text: l('"What if this is inserted into me...?"', '「……もしこれを挿入したら……。」') },
              ],
            },
          ],
        },
      }),
      defineEnemyIntent({
        id: 'forcedOrgasm', label: l('forced Orgasm', '強制アクメピストン'),
        effects: [effect('epDamage', 'player', 150, { attackAttribute: 'love', epDamageParts: ['V'], epDamagePartMode: 'actorIntruded' })],
        conditions: hasInserted,
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [{ kind: 'narration', text: l('The machine relentlessly stimulates her, without emotion.', '機械が無感情に責め立てる。') }],
        },
      }),
    ],
    intents_E: [],
  },
  grunt: GRUNT_DEFINITION,
  prologueGrunt: {
    ...GRUNT_DEFINITION,
    sprite: 'gruntCharm',
    name: l('On-Duty Grunt', '当直の下級兵'),
    id: 'prologueGrunt',
    maxHp: 24,
    stages: [], // イベント専用。通常のエンカウント候補に含めない。
    intents: [
      ...GRUNT_DEFINITION.intents_E.filter(intent => intent.id === 'fingering'),
      ...GRUNT_DEFINITION.intents.filter(intent => intent.id === 'inOut'),
      ...GRUNT_DEFINITION.intents.filter(intent => intent.id === 'irrumatio'),
    ],
    intents_E: GRUNT_DEFINITION.intents_E.filter(intent => intent.id !== 'fingering'),
  },
  slime: {
    id: 'slime',
    name: l('Slime', 'スライム'),
    maxHp: 40,
    maxEp: 0,
    stages: [1],
    threat: 2,
    traits: ['softBody'],
    intrusionPart: bodyIntrusionPart,
    reactionRules: [
      softBodyIntrusionReaction('V', 'IntrudedV'),
      softBodyIntrusionReaction('A', 'IntrudedA'),
      softBodyIntrusionReaction('M', 'IntrudedM'),
      selfEpReaction('softBodyClingB', ['B'], [
        effect('epDamage', 'player', 4, { attackAttribute: 'love', epDamageParts: ['B'] }),
        effect('status', 'self', 1, { status: 'Charm', stacks: 1 }),
      ], {
        conditions: notIntruded,
        priority: 70,
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [
            { kind: 'narration', text: l('{enemy} reacts and clings to {b}.', '{enemy}が反応し、{b}にまとわりついた。') },
          ],
        },
      }),
    ],
    deathNarrations: [
      { cause: 'selfHpDamage', intentIds: ['parasiteA', 'parasiteV'], text: l('{enemy} burrowed deep into {player} and infested her.', '{enemy}は{player}の体内に深く潜り込み寄生した。') },
      { cause: 'hpDamage', requiredStatuses: ['IntrudedM'], text: l("{enemy}'s core breaks. Its body loses its shape and flows out of {connectionParts}.", "{enemy}のコアが砕け、形を失った体が{connectionParts}から流れ出た。") },
      { cause: 'hpDamage', requiredStatuses: ['IntrudedA'], text: l("{enemy}'s core breaks. Its body loses its shape and flows out of {connectionParts}.", "{enemy}のコアが砕け、形を失った体が{connectionParts}から流れ出た。") },
      { cause: 'hpDamage', requiredStatuses: ['IntrudedV'], text: l("{enemy}'s core breaks. Its body loses its shape and flows out of {connectionParts}.", "{enemy}のコアが砕け、形を失った体が{connectionParts}から流れ出た。") },
      { cause: 'hpDamage', text: l('{enemy}\'s core was destroyed, leaving only liquid behind.', '{enemy}のコアを破壊し、ただの液体になった。') },
    ],
    intents: [
      defineEnemyIntent({
        id: 'ramming',
        label: l('Ramming', '飛びつき'),
        effects: [
          effect('hpDamage', 'player', 3, { attackAttribute: 'strike' }),
          effect('epDamage', 'player', 1, { attackAttribute: 'strike', epDamageParts: ['B', 'C'] }),
        ],
        conditions: notIntruded,
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [
            {
              conditions: [condition('playerState', 'has', { playerState: 'Gagged' })],
              lines: [
                { kind: 'quote', text: l('"(Ugh… I\'m covered in slime…)"', '「（うぇえ……体がスライムまみれ……）」') },
              ],
            },
            {
              lines: [
                { kind: 'narration', text: l('{enemy} leaps at {player}, scattering mucus.', '{enemy}が粘液を撒き散らしながら{player}へ飛びついてくる。') },
                { kind: 'quote', text: l("\"Ugh… I'm covered in slime…\"", '「うぇえ……体がスライムまみれ……」') },
              ],
            },
          ],
        },
      }),
      defineEnemyIntent({
        id: 'mucus',
        label: l('mucus', '粘液'),
        effects: [effect('epDamage', 'player', 4, { attackAttribute: 'mucus', epDamageParts: ['B', 'C'] })],
        conditions: notIntruded,
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [
            {
              conditions: [condition('playerState', 'has', { playerState: 'Gagged' })],
              lines: [
                { kind: 'quote', text: l('"(Eek… it’s still moving)"', '「（ひぃ……まだ動いてる……）」') },
              ],
            },
            {
              lines: [
                { kind: 'narration', text: l('{enemy} pours writhing mucus over {player}.', '{enemy}が蠢く粘液を{player}へ浴びせてくる。') },
                { kind: 'quote', text: l("\"Eek… it’s still moving\"", '「ひぃ……まだ動いてる……」') },
              ],
            },
          ],
        },
      }),
      defineEnemyIntent({
        id: 'cling',
        label: l('Cling', 'まとわりつき'),
        effects: [
          effect('epDamage', 'player', 4, { attackAttribute: 'love', epDamageParts: ['B', 'C'] }),
          effect('status', 'self', 1, { status: 'Charm', stacks: 1 }),
        ],
        conditions: notIntruded,
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [{ kind: 'narration', text: l('The slime clings to her body.', 'スライムが体にまとわりついてくる。') }],
        },
      }),
      defineEnemyIntent({
        id: 'jiggle',
        label: l('Jiggle', '蠢き'),
        effects: [effect('epDamage', 'player', 5, { attackAttribute: 'love', epDamageParts: ['B', 'C'], epDamagePartMode: 'actorIntruded' })],
        conditions: hasIntruded,
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [{ kind: 'narration', text: l('The slime writhes inside her body.', 'スライムが体内で蠢いている。') }],
        },
      }),
      defineEnemyIntent({
        id: 'acidOoze',
        label: l('AcidOoz', '酸性粘液'),
        effects: [
          effect('hpDamage', 'player', 3, { attackAttribute: 'love' }),
          effect('epDamage', 'player', 3, { attackAttribute: 'love', epDamageParts: ['B', 'C'], epDamagePartMode: 'actorIntruded' }),
        ],
        conditions: hasIntruded,
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [{ kind: 'narration', text: l('The slime started oozing fluids inside the body.', 'スライムが体内で粘液を吐き出し始めた。') }],
        },
      }),
      defineEnemyIntent({
        id: 'parasiteV',
        label: l('parasiteV', '寄生V'),
        effects: [
          effect('epDamage', 'player', 10, { attackAttribute: 'love', epDamageParts: ['V'] }),
          effect('hpDamage', 'self', 1, { percentOf: 'selfCurrentHp', attackAttribute: 'love' }),
          effect('status', 'player', 1, { status: 'InfestedV_Slime', stacks: 1 }),
        ],
        conditions: hasIntrudedV,
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [{ kind: 'narration', text: l('The slime sends its core deep inside {player}\'s {V}.', 'スライムは{player}の{V}の奥深くに自身のコアを送り込んできた。') }],
        },
      }),
      defineEnemyIntent({
        id: 'parasiteA',
        label: l('parasiteA', '寄生A'),
        effects: [
          effect('epDamage', 'player', 10, { attackAttribute: 'love', epDamageParts: ['A'] }),
          effect('hpDamage', 'self', 1, { percentOf: 'selfCurrentHp', attackAttribute: 'love' }),
          effect('status', 'player', 1, { status: 'InfestedA_Slime', stacks: 1 }),
        ],
        conditions: hasIntrudedA,
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [{ kind: 'narration', text: l('The slime sends its core deep inside {player}\'s {A}.', 'スライムは{player}の{A}の奥深くに自身のコアを送り込んできた。') }],
        },
      }),
    ],
    intents_E: [
      defineEnemyIntent({
        id: 'intrudedV',
        label: l('IntrudedV', '侵入V'),
        effects: [
          effect('epDamage', 'player', 4, { attackAttribute: 'love', epDamageParts: ['V'] }),
          effect('status', 'self', 1, { status: 'IntrudedV', stacks: 1 }),
        ],
        conditions: [...notIntruded, ...noInsertAt('V')],
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [{ kind: 'narration', text: l('The slime intruded and made its way into {V}.', 'スライムは{V}の中に潜り込んできた。') }],
        },
      }),
      defineEnemyIntent({
        id: 'intrudedA',
        label: l('IntrudedA', '侵入A'),
        effects: [
          effect('epDamage', 'player', 4, { attackAttribute: 'love', epDamageParts: ['A'] }),
          effect('status', 'self', 1, { status: 'IntrudedA', stacks: 1 }),
        ],
        conditions: [...notIntruded, ...noInsertAt('A')],
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [{ kind: 'narration', text: l('The slime intruded and made its way into {A}.', 'スライムは{A}の中に潜り込んできた。') }],
        },
      }),
      defineEnemyIntent({
        id: 'jiggle',
        label: l('Jiggle', '蠢き'),
        effects: [effect('epDamage', 'player', 4, { attackAttribute: 'love', epDamageParts: ['B', 'C'], epDamagePartMode: 'actorIntruded' })],
        conditions: hasIntruded,
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [{ kind: 'narration', text: l('The slime writhes inside her body.', 'スライムが体内で蠢いている。') }],
        },
      }),
      defineEnemyIntent({
        id: 'acidOoze',
        label: l('AcidOoz', '酸性粘液'),
        effects: [
          effect('hpDamage', 'player', 3, { attackAttribute: 'love' }),
          effect('epDamage', 'player', 3, { attackAttribute: 'love', epDamageParts: ['B', 'C'], epDamagePartMode: 'actorIntruded' }),
        ],
        conditions: hasIntruded,
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [{ kind: 'narration', text: l('The slime started oozing fluids inside the body.', 'スライムが体内で粘液を吐き出し始めた。') }],
        },
      }),
      defineEnemyIntent({
        id: 'parasiteV',
        label: l('parasiteV', '寄生V'),
        effects: [
          effect('epDamage', 'player', 10, { attackAttribute: 'love', epDamageParts: ['V'] }),
          effect('hpDamage', 'self', 1, { percentOf: 'selfCurrentHp', attackAttribute: 'love' }),
          effect('status', 'player', 1, { status: 'InfestedV_Slime', stacks: 1 }),
        ],
        conditions: hasIntrudedV,
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [{ kind: 'narration', text: l('The slime sends its core deep inside {player}\'s {V}.', 'スライムは{player}の{V}の奥深くに自身のコアを送り込んできた。') }],
        },
      }),
      defineEnemyIntent({
        id: 'parasiteA',
        label: l('parasiteA', '寄生A'),
        effects: [
          effect('epDamage', 'player', 10, { attackAttribute: 'love', epDamageParts: ['A'] }),
          effect('hpDamage', 'self', 1, { percentOf: 'selfCurrentHp', attackAttribute: 'love' }),
          effect('status', 'player', 1, { status: 'InfestedA_Slime', stacks: 1 }),
        ],
        conditions: hasIntrudedA,
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [{ kind: 'narration', text: l('The slime sends its core deep inside {player}\'s {A}.', 'スライムは{player}の{A}の奥深くに自身のコアを送り込んできた。') }],
        },
      }),
    ],
  },
  aphrodisiacSlime: {
    id: 'aphrodisiacSlime', sprite: 'aphrodisiacSlime',
    name: l('Aphrodisiac Slime', '媚毒スライム'),
    maxHp: 40,
    maxEp: 0,
    stages: [1],
    threat: 3,
    traits: ['softBody'],
    intrusionPart: bodyIntrusionPart,
    deathNarrations: [
      { cause: 'selfHpDamage', intentIds: ['parasiteA', 'parasiteV'], text: l('{enemy} burrowed deep into {player} and infested her.', '{enemy}は{player}の体内に深く潜り込み寄生した。') },
      { cause: 'hpDamage', requiredStatuses: ['IntrudedM'], text: l('{enemy}\'s core breaks. Its body loses its shape and flows out of {connectionParts}.', '{enemy}のコアが砕け、形を失った体が{connectionParts}から流れ出た。') },
      { cause: 'hpDamage', requiredStatuses: ['IntrudedA'], text: l('{enemy}\'s core breaks. Its body loses its shape and flows out of {connectionParts}.', '{enemy}のコアが砕け、形を失った体が{connectionParts}から流れ出た。') },
      { cause: 'hpDamage', requiredStatuses: ['IntrudedV'], text: l('{enemy}\'s core breaks. Its body loses its shape and flows out of {connectionParts}.', '{enemy}のコアが砕け、形を失った体が{connectionParts}から流れ出た。') },
      { cause: 'hpDamage', text: l('{enemy}\'s core was destroyed, leaving only liquid behind.', '{enemy}のコアを破壊し、ただの液体になった。') },
    ],
    reactionRules: [
      {
        ...softBodyIntrusionReaction('V', 'IntrudedV'),
        effects: [
          effect('epDamage', 'player', 4, { attackAttribute: 'love', epDamageParts: ['V'] }),
          effect('status', 'self', 1, { status: 'IntrudedV', stacks: 1 }),
          effect('status', 'player', 1, { status: 'Aphrodisiac' }),
        ],
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [
            {
              conditions: [condition('playerState', 'has', { playerState: 'Gagged' })],
              lines: [
                { kind: 'quote', text: l('"(Wait, that slime feels strange...!)"', '「（待って、このスライム変な感じが……！）」') },
              ],
            },
            {
              lines: [
                { kind: 'quote', text: l("\"Wait, that slime feels strange...!\"", '「待って、このスライム変な感じが……！」') },
                { kind: 'narration', text: l('{enemy} reacts and presses its aphrodisiac body into {defaultVI}.', '{enemy}が反応し、媚薬まみれの体を{defaultVI}に押し込んできた。') },
              ],
            },
          ],
        },
      },
      {
        ...softBodyIntrusionReaction('A', 'IntrudedA'),
        effects: [
          effect('epDamage', 'player', 4, { attackAttribute: 'love', epDamageParts: ['A'] }),
          effect('status', 'self', 1, { status: 'IntrudedA', stacks: 1 }),
          effect('status', 'player', 1, { status: 'Aphrodisiac' }),
        ],
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [
            {
              conditions: [condition('playerState', 'has', { playerState: 'Gagged' })],
              lines: [
                { kind: 'quote', text: l('"(Wait, that slime feels strange...!)"', '「（待って、このスライム変な感じが……！）」') },
              ],
            },
            {
              lines: [
                { kind: 'quote', text: l("\"Wait, that slime feels strange...!\"", '「待って、このスライム変な感じが……！」') },
                { kind: 'narration', text: l('{enemy} reacts and presses its aphrodisiac body into {defaultAI}.', '{enemy}が反応し、媚薬まみれの体を{defaultAI}に押し込んできた。') },
              ],
            },
          ],
        },
      },
      {
        ...softBodyIntrusionReaction('M', 'IntrudedM'),
        effects: [
          effect('epDamage', 'player', 4, { attackAttribute: 'love', epDamageParts: ['M'] }),
          effect('status', 'self', 1, { status: 'IntrudedM', stacks: 1 }),
          effect('status', 'player', 1, { status: 'Aphrodisiac' }),
        ],
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [
            {
              conditions: [condition('playerState', 'has', { playerState: 'Gagged' })],
              lines: [
                { kind: 'quote', text: l('"(Ngh... this slime tastes sweet...!)"', '「（んぐっ……このスライム、甘い……！）」') },
              ],
            },
            {
              lines: [
                { kind: 'quote', text: l("\"Ngh... this slime tastes sweet...!\"", '「んぐっ……このスライム、甘い……！」') },
                { kind: 'narration', text: l('{enemy} reacts and pushes its aphrodisiac body deep into {defaultMI}.', '{enemy}が反応し、媚薬まみれの体を{defaultMI}に押し込んできた。') },
              ],
            },
          ],
        },
      },
      selfEpReaction('softBodyClingB', ['B'], [
        effect('epDamage', 'player', 4, { attackAttribute: 'love', epDamageParts: ['B'] }),
        effect('status', 'self', 1, { status: 'Charm', stacks: 1 }),
        effect('status', 'player', 1, { status: 'Aphrodisiac', chance: 0.5 }),
      ], {
        conditions: notIntruded,
        priority: 70,
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [
            {
              conditions: [condition('playerState', 'has', { playerState: 'Gagged' })],
              lines: [
                { kind: 'quote', text: l('"(Its slime is soaking in...!)"', '「（粘液が染み込んでくる……！）」') },
              ],
            },
            {
              lines: [
                { kind: 'quote', text: l("\"Its slime is soaking in...!\"", '「粘液が染み込んでくる……！」') },
                { kind: 'narration', text: l('{enemy} reacts and clings to {b} with aphrodisiac mucus.', '{enemy}が反応し、媚薬まみれの体で{b}にまとわりついた。') },
              ],
            },
          ],
        },
      }),
    ],
    statusTriggers: {
      IntrudedA: [
        { timing: EFFECT_TIMINGS.TurnStart, effects: [effect('status', 'player', 1, { status: 'Aphrodisiac' })] },
      ],
      IntrudedV: [
        { timing: EFFECT_TIMINGS.TurnStart, effects: [effect('status', 'player', 1, { status: 'Aphrodisiac' })] },
      ],
      IntrudedM: [
        { timing: EFFECT_TIMINGS.TurnStart, effects: [effect('status', 'player', 1, { status: 'Aphrodisiac' })] },
      ]
    },
    intents: [
      defineEnemyIntent({
        id: 'ramming',
        label: l('Ramming', '飛びつき'),
        effects: [
          effect('hpDamage', 'player', 3, { attackAttribute: 'strike' }),
          effect('epDamage', 'player', 1, { attackAttribute: 'strike', epDamageParts: ['B', 'C'] }),
          effect('status', 'player', 1, { status: 'Aphrodisiac', chance: 0.15 }),
        ],
        conditions: notIntruded,
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [
            {
              conditions: [condition('playerState', 'has', { playerState: 'Gagged' })],
              lines: [
                { kind: 'quote', text: l('"(Ugh… I\'m covered in slime…)"', '「（うぇえ……体がスライムまみれ……）」') },
              ],
            },
            {
              lines: [
                { kind: 'quote', text: l("\"Ugh… I'm covered in slime…\"", '「うぇえ……体がスライムまみれ……」') },
                { kind: 'narration', text: l('{enemy} leaps at {player}, scattering aphrodisiac mucus.', '{enemy}が媚毒の粘液を撒き散らしながら{player}へ飛びついてくる。') },
              ],
            },
          ],
        },
      }),
      defineEnemyIntent({
        id: 'mucus',
        label: l('mucus', '粘液'),
        effects: [
          effect('epDamage', 'player', 4, { attackAttribute: 'aphrodisiacMucus', epDamageParts: ['B', 'C'] }),
          effect('status', 'player', 1, { status: 'Aphrodisiac', chance: 0.15 }),
        ],
        conditions: notIntruded,
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [
            {
              conditions: [condition('playerState', 'has', { playerState: 'Gagged' })],
              lines: [
                { kind: 'quote', text: l('"(No... this mucus is making me feel strange...!)"', '「（だめ……この粘液、変になる……！）」') },
              ],
            },
            {
              lines: [
                { kind: 'narration', text: l('{enemy} pours aphrodisiac mucus over {player}.', '{enemy}が媚毒の粘液を{player}へ浴びせてくる。') },
                { kind: 'quote', text: l("\"No... this mucus is making me feel strange...!\"", '「だめ……この粘液、変になる……！」') },
              ],
            },
          ],
        },
      }),
      defineEnemyIntent({
        id: 'cling',
        label: l('Cling', 'まとわりつき'),
        effects: [
          effect('epDamage', 'player', 4, { attackAttribute: 'love', epDamageParts: ['B', 'C'] }),
          effect('status', 'self', 1, { status: 'Charm', stacks: 1 }),
          effect('status', 'player', 1, { status: 'Aphrodisiac', chance: 0.5 }),
        ],
        conditions: notIntruded,
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [
            {
              conditions: [condition('playerState', 'has', { playerState: 'Gagged' })],
              lines: [
                { kind: 'quote', text: l('"(It is sticking to me... I can\'t pull it off...!)"', '「（まとわりついて……剥がれない……！）」') },
              ],
            },
            {
              lines: [
                { kind: 'quote', text: l("\"It is sticking to me... I can't pull it off...!\"", '「まとわりついて……剥がれない……！」') },
                { kind: 'narration', text: l('{enemy} clings to {player}, rubbing aphrodisiac mucus into her skin.', '{enemy}が{player}にまとわりつき、媚毒の粘液を肌へ擦り込んでくる。') },
              ],
            },
          ],
        },
      }),
      defineEnemyIntent({
        id: 'jiggle',
        label: l('Jiggle', '蠢き'),
        effects: [
          effect('epDamage', 'player', 5, { attackAttribute: 'love', epDamageParts: ['B', 'C'], epDamagePartMode: 'actorIntruded' }),
          effect('status', 'player', 1, { status: 'Aphrodisiac', chance: 0.5 }),
        ],
        conditions: hasIntruded,
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [
            {
              conditions: [condition('playerState', 'has', { playerState: 'Gagged' })],
              lines: [
                { kind: 'quote', text: l('"(It\'s moving inside me... and spreading something...!)"', '「（中で動いてる……何か広がってる……！）」') },
              ],
            },
            {
              lines: [
                { kind: 'quote', text: l("\"It's moving inside me... and spreading something...!\"", '「中で動いてる……何か広がってる……！」') },
                { kind: 'narration', text: l('{enemy} writhes inside the body, spreading aphrodisiac mucus.', '{enemy}が体内で蠢き、媚毒の粘液を広げている。') },
              ],
            },
          ],
        },
      }),
      defineEnemyIntent({
        id: 'aphrodisiacOoze',
        label: l('AphrodisiacOoz', '媚毒粘液'),
        effects: [
          effect('hpDamage', 'player', 3, { attackAttribute: 'love' }),
          effect('epDamage', 'player', 3, { attackAttribute: 'love', epDamageParts: ['B', 'C'], epDamagePartMode: 'actorIntruded' }),
          effect('status', 'player', 1, { status: 'Aphrodisiac' }),
        ],
        conditions: hasIntruded,
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [
            {
              conditions: [condition('playerState', 'has', { playerState: 'Gagged' })],
              lines: [
                { kind: 'quote', text: l('"(Hot... it\'s melting in...!)"', '「（熱い……溶け込んでくる……！）」') },
              ],
            },
            {
              lines: [
                { kind: 'quote', text: l("\"Hot... it's melting in...!\"", '「熱い……溶け込んでくる……！」') },
                { kind: 'narration', text: l('{enemy} oozes aphrodisiac fluid inside the body.', '{enemy}が体内で媚毒の粘液を吐き出し始めた。') },
              ],
            },
          ],
        },
      }),
      defineEnemyIntent({
        id: 'parasiteV',
        label: l('parasiteV', '寄生V'),
        effects: [
          effect('epDamage', 'player', 10, { attackAttribute: 'love', epDamageParts: ['V'] }),
          effect('hpDamage', 'self', 1, { percentOf: 'selfCurrentHp', attackAttribute: 'love' }),
          effect('status', 'player', 1, { status: 'InfestedV_AphrodisiacSlime', stacks: 1 }),
          effect('status', 'player', 1, { status: 'Aphrodisiac' }),
        ],
        conditions: hasIntrudedV,
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [
            { kind: 'narration', text: l('{enemy} sends its aphrodisiac core deep inside {player}\'s {V}.', '{enemy}は{player}の{V}の奥深くに媚毒を帯びたコアを送り込んできた。') },
          ],
        },
      }),
      defineEnemyIntent({
        id: 'parasiteA',
        label: l('parasiteA', '寄生A'),
        effects: [
          effect('epDamage', 'player', 10, { attackAttribute: 'love', epDamageParts: ['A'] }),
          effect('hpDamage', 'self', 1, { percentOf: 'selfCurrentHp', attackAttribute: 'love' }),
          effect('status', 'player', 1, { status: 'InfestedA_AphrodisiacSlime', stacks: 1 }),
          effect('status', 'player', 1, { status: 'Aphrodisiac' }),
        ],
        conditions: hasIntrudedA,
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [
            { kind: 'narration', text: l('{enemy} sends its aphrodisiac core deep inside {player}\'s {A}.', '{enemy}は{player}の{A}の奥深くに媚毒を帯びたコアを送り込んできた。') },
          ],
        },
      }),
    ],
    intents_E: [
      defineEnemyIntent({
        id: 'intrudedV',
        label: l('IntrudedV', '侵入V'),
        effects: [
          effect('epDamage', 'player', 4, { attackAttribute: 'love', epDamageParts: ['V'] }),
          effect('status', 'self', 1, { status: 'IntrudedV', stacks: 1 }),
          effect('status', 'player', 1, { status: 'Aphrodisiac' }),
        ],
        conditions: [...notIntruded, ...noInsertAt('V')],
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [
            {
              conditions: [condition('playerState', 'has', { playerState: 'Gagged' })],
              lines: [
                { kind: 'quote', text: l('"(It\'s coming in... and it feels strange...!)"', '「（入ってくる……変な感じがする……！）」') },
              ],
            },
            {
              lines: [
                { kind: 'quote', text: l("\"It's coming in... and it feels strange...!\"", '「入ってくる……変な感じがする……！」') },
                { kind: 'narration', text: l('{enemy} slips its aphrodisiac body into {V}.', '{enemy}は媚毒を帯びた体で{V}の中に潜り込んできた。') },
              ],
            },
          ],
        },
      }),
      defineEnemyIntent({
        id: 'intrudedA',
        label: l('IntrudedA', '侵入A'),
        effects: [
          effect('epDamage', 'player', 4, { attackAttribute: 'love', epDamageParts: ['A'] }),
          effect('status', 'self', 1, { status: 'IntrudedA', stacks: 1 }),
          effect('status', 'player', 1, { status: 'Aphrodisiac' }),
        ],
        conditions: [...notIntruded, ...noInsertAt('A')],
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [
            {
              conditions: [condition('playerState', 'has', { playerState: 'Gagged' })],
              lines: [
                { kind: 'quote', text: l('"(It\'s coming in... and it feels strange...!)"', '「（入ってくる……変な感じがする……！）」') },
              ],
            },
            {
              lines: [
                { kind: 'quote', text: l("\"It's coming in... and it feels strange...!\"", '「入ってくる……変な感じがする……！」') },
                { kind: 'narration', text: l('{enemy} slips its aphrodisiac body into {A}.', '{enemy}は媚毒を帯びた体で{A}の中に潜り込んできた。') },
              ],
            },
          ],
        },
      }),
      defineEnemyIntent({
        id: 'jiggle',
        label: l('Jiggle', '蠢き'),
        effects: [
          effect('epDamage', 'player', 4, { attackAttribute: 'love', epDamageParts: ['B', 'C'], epDamagePartMode: 'actorIntruded' }),
          effect('status', 'player', 1, { status: 'Aphrodisiac', chance: 0.5 }),
        ],
        conditions: hasIntruded,
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [
            {
              conditions: [condition('playerState', 'has', { playerState: 'Gagged' })],
              lines: [
                { kind: 'quote', text: l('"(It\'s moving inside me... and spreading something...!)"', '「（中で動いてる……何か広がってる……！）」') },
              ],
            },
            {
              lines: [
                { kind: 'quote', text: l("\"It's moving inside me... and spreading something...!\"", '「中で動いてる……何か広がってる……！」') },
                { kind: 'narration', text: l('{enemy} writhes inside the body, spreading aphrodisiac mucus.', '{enemy}が体内で蠢き、媚毒の粘液を広げている。') },
              ],
            },
          ],
        },
      }),
      defineEnemyIntent({
        id: 'aphrodisiacOoze',
        label: l('AphrodisiacOoz', '媚毒粘液'),
        effects: [
          effect('hpDamage', 'player', 3, { attackAttribute: 'love' }),
          effect('epDamage', 'player', 3, { attackAttribute: 'love', epDamageParts: ['B', 'C'], epDamagePartMode: 'actorIntruded' }),
          effect('status', 'player', 1, { status: 'Aphrodisiac' }),
        ],
        conditions: hasIntruded,
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [
            {
              conditions: [condition('playerState', 'has', { playerState: 'Gagged' })],
              lines: [
                { kind: 'quote', text: l('"(Hot... it\'s melting in...!)"', '「（熱い……溶け込んでくる……！）」') },
              ],
            },
            {
              lines: [
                { kind: 'quote', text: l("\"Hot... it's melting in...!\"", '「熱い……溶け込んでくる……！」') },
                { kind: 'narration', text: l('{enemy} oozes aphrodisiac fluid inside the body.', '{enemy}が体内で媚毒の粘液を吐き出し始めた。') },
              ],
            },
          ],
        },
      }),
      defineEnemyIntent({
        id: 'parasiteV',
        label: l('parasiteV', '寄生V'),
        effects: [
          effect('epDamage', 'player', 10, { attackAttribute: 'love', epDamageParts: ['V'] }),
          effect('hpDamage', 'self', 1, { percentOf: 'selfCurrentHp', attackAttribute: 'love' }),
          effect('status', 'player', 1, { status: 'InfestedV_AphrodisiacSlime', stacks: 1 }),
          effect('status', 'player', 1, { status: 'Aphrodisiac' }),
        ],
        conditions: hasIntrudedV,
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [
            { kind: 'narration', text: l('{enemy} sends its aphrodisiac core deep inside {player}\'s {V}.', '{enemy}は{player}の{V}の奥深くに媚毒を帯びたコアを送り込んできた。') },
          ],
        },
      }),
      defineEnemyIntent({
        id: 'parasiteA',
        label: l('parasiteA', '寄生A'),
        effects: [
          effect('epDamage', 'player', 10, { attackAttribute: 'love', epDamageParts: ['A'] }),
          effect('hpDamage', 'self', 1, { percentOf: 'selfCurrentHp', attackAttribute: 'love' }),
          effect('status', 'player', 1, { status: 'InfestedA_AphrodisiacSlime', stacks: 1 }),
          effect('status', 'player', 1, { status: 'Aphrodisiac' }),
        ],
        conditions: hasIntrudedA,
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [
            { kind: 'narration', text: l('{enemy} sends its aphrodisiac core deep inside {player}\'s {A}.', '{enemy}は{player}の{A}の奥深くに媚毒を帯びたコアを送り込んできた。') },
          ],
        },
      }),
    ],
  },
  slimeColony: {
    id: 'slimeColony',
    name: l('Slime Colony', 'スライム群生体'),
    maxHp: 240,
    maxEp: 0,
    stages: [1],
    threat: 5,
    isGiant: true,
    traits: ['softBody'],
    intrusionPart: partOfIntrusionPart,
    reactionRules: [
      softBodyIntrusionReaction('V', 'IntrudedV'),
      softBodyIntrusionReaction('A', 'IntrudedA'),
      softBodyIntrusionReaction('M', 'IntrudedM'),
    ],
    statusTriggers: {
      Binding: [
        {
          timing: EFFECT_TIMINGS.TurnStart,
          order: 41,
          effects: [effect('epDamage', 'player', 4, { attackAttribute: 'mucus', epDamageParts: ['B', 'C'] })],
          flavors: {
            [FLAVOR_EVENTS.Status.Trigger]: [
              { kind: 'narration', text: l('{player} is continuously squeezed inside the slime colony\'s soft body.', '{player}はスライムの柔らかな体内で、全身を圧搾され続けている。') },
            ],
          },
        },
      ],
    },
    deathNarrations: [
      { cause: 'selfHpDamage', intentIds: ['parasiteA', 'parasiteV', 'doubleParasite'], text: l('{enemy} burrowed deep into {player} and infested her.', '{enemy}は{player}の体内に深く潜り込み寄生した。') },
      { cause: 'hpDamage', requiredStatuses: ['IntrudedM'], text: l("All of {enemy}'s cores break. Its body loses its shape and flows out of {connectionParts}.", "{enemy}のコアがすべて砕け、形を失った体が{connectionParts}から流れ出た。") },
      { cause: 'hpDamage', requiredStatuses: ['IntrudedA'], text: l("All of {enemy}'s cores break. Its body loses its shape and flows out of {connectionParts}.", "{enemy}のコアがすべて砕け、形を失った体が{connectionParts}から流れ出た。") },
      { cause: 'hpDamage', requiredStatuses: ['IntrudedV'], text: l("All of {enemy}'s cores break. Its body loses its shape and flows out of {connectionParts}.", "{enemy}のコアがすべて砕け、形を失った体が{connectionParts}から流れ出た。") },
      { cause: 'hpDamage', text: l('All cores of {enemy} were destroyed, leaving only liquid behind.', '{enemy}のコアを全て破壊し、ただの液体になった。') },
    ],
    intents: [
      defineEnemyIntent({
        id: 'cover',
        label: l('Cover', '覆いかぶさる'),
        chance: 0.2,
        chanceBonusStatus: 'Aftershocks',
        chanceBonusTarget: 'player',
        chanceBonusPerStack: 0.2,
        conditions: playerNotBound,
        effects: [
          effect('status', 'player', 1, { status: 'Bound', stacks: 1 }),
          effect('status', 'self', 1, { status: 'Binding', stacks: 1 }),
          effect('epDamage', 'player', 10, { attackAttribute: 'mucus', epDamageParts: ['B', 'C'] }),
        ],
        flavors: {
          [FLAVOR_EVENTS.Enemy.IntentWarning]: [{ kind: 'narration', text: l('{enemy} is looking for a chance to bind {player}.', '{enemy}は{player}の拘束を狙っている。') }],
          [FLAVOR_EVENTS.Enemy.Intent]: [
            {
              conditions: [condition('status', 'gte', { target: 'player', status: 'Aftershocks', value: 4 })],
              lines: [
                { kind: 'quote', text: l('"...hah♡... hah♡... hah♡..."', '「……はっ♡……はっ♡…はっ♡…」') },
                { kind: 'narration', text: l("{player} breathes shallowly through the aftershocks.", "{player}は絶頂の余韻で、浅い呼吸を繰り返している。") },
              ],
            },
            {
              conditions: [condition('status', 'eq', { target: 'player', status: 'Aftershocks', value: 3 })],
              lines: [
                { kind: 'quote', text: l('"...hhaa♡... hhaa♡..."', '「……ふーっ♡……ふーっ♡……」') },
                { kind: 'narration', text: l("{player} struggles to move, weakened by the aftershocks.", "{player}は絶頂の余韻で、思うように身体を動かせない。") },
              ],
            },
            {
              conditions: [condition('status', 'eq', { target: 'player', status: 'Aftershocks', value: 2 })],
              lines: [
                { kind: 'quote', text: l('"...hah♡... hah♡..."', '「……はぁっ♡……はぁっ♡……」') },
                { kind: 'narration', text: l('{player} is doing all she can to suppress the afterglow of orgasm.', '{player}は絶頂の余韻を押し殺すのに精一杯だ。') },
              ],
            },
            {
              conditions: [condition('status', 'eq', { target: 'player', status: 'Aftershocks', value: 1 })],
              lines: [
                { kind: 'quote', text: l('"Hah... hah..."', '「はぁ……はぁ……」') },
                { kind: 'narration', text: l('{player} is short of breath from the afterglow of orgasm.', '{player}は絶頂の余韻で息が上がっている。') },
              ],
            },
            {
              lines: [
                { kind: 'narration', text: l('The slime colony tries to smother {player}.', 'スライム群生体が{player}に覆いかぶさろうとする。') },
              ],
            },
          ],
          [FLAVOR_EVENTS.Effect.ChanceSuccess]: [
            { kind: 'narration', text: l("The slime colony engulfs {player}.", "スライム群生体が{player}を覆い、包み込んだ。") },
          ],
          [FLAVOR_EVENTS.Effect.ChanceFailure]: [
            { kind: 'narration', text: l("The slime colony fails to engulf {player}.", "スライム群生体は{player}を包み込み損ねた。") },
          ],
        },
      }),
      defineEnemyIntent({
        id: 'mucus',
        label: l('mucus', '粘液'),
        effects: [effect('epDamage', 'player', 4, { attackAttribute: 'mucus', epDamageParts: ['B', 'C'] })],
      }),
      defineEnemyIntent({
        id: 'doubleParasite',
        label: l('Double parasite', '両穴寄生'),
        effects: [
          effect('epDamage', 'player', 10, { attackAttribute: 'love', epDamageParts: ['A', 'V'] }),
          effect('hpDamage', 'self', 80, { attackAttribute: 'love' }),
          effect('status', 'player', 1, { status: 'InfestedA_Slime', stacks: 1 }),
          effect('status', 'player', 1, { status: 'InfestedV_Slime', stacks: 1 }),
        ],
        conditions: hasBothIntruded,
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [{ kind: 'narration', text: l('The slime colony separates two cores and sends them deep into {player}\'s {V} and {A} at the same time.', 'スライム群生体は2つのコアを切り離して、{player}の{V}と{A}の奥深くへ同時に送り込んできた。') }],
        },
      }),
      defineEnemyIntent({
        id: 'parasiteV',
        label: l('parasiteV', '寄生V'),
        effects: [
          effect('epDamage', 'player', 10, { attackAttribute: 'love', epDamageParts: ['V'] }),
          effect('hpDamage', 'self', 40, { attackAttribute: 'love' }),
          effect('status', 'player', 1, { status: 'InfestedV_Slime', stacks: 1 }),
        ],
        conditions: hasIntrudedV,
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [{ kind: 'narration', text: l('The slime detaches and sends its core deep inside {player}\'s {V}.', 'スライム群生体は自身のコアを切り離して、{player}の{V}の奥深くに送り込んできた。') }],
        },
      }),
      defineEnemyIntent({
        id: 'parasiteA',
        label: l('parasiteA', '寄生A'),
        effects: [
          effect('epDamage', 'player', 10, { attackAttribute: 'love', epDamageParts: ['A'] }),
          effect('hpDamage', 'self', 40, { attackAttribute: 'love' }),
          effect('status', 'player', 1, { status: 'InfestedA_Slime', stacks: 1 }),
        ],
        conditions: hasIntrudedA,
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [{ kind: 'narration', text: l('The slime detaches and sends its core deep inside {player}\'s {A}.', 'スライム群生体は自身のコアを切り離して、{player}の{A}の奥深くに送り込んできた。') }],
        },
      }),
    ],
    intents_E: [
      defineEnemyIntent({
        id: 'cover',
        label: l('Cover', '覆いかぶさる'),
        conditions: playerNotBound,
        effects: [
          effect('status', 'player', 1, { status: 'Bound', stacks: 1 }),
          effect('status', 'self', 1, { status: 'Binding', stacks: 1 }),
          effect('epDamage', 'player', 10, { attackAttribute: 'mucus', epDamageParts: ['B', 'C'] }),
        ],
        flavors: {
          [FLAVOR_EVENTS.Enemy.IntentWarning]: [{ kind: 'narration', text: l('{enemy} is looking for a chance to bind {player}.', '{enemy}は{player}の拘束を狙っている。') }],
          [FLAVOR_EVENTS.Enemy.Intent]: [
            {
              conditions: [condition('status', 'has', { target: 'self', status: 'Charm' })],
              lines: [
                { kind: 'narration', text: l('Drawn in by {player}, the slime colony willingly spreads over her.', '{player}に誘惑されるがまま、スライム群生体はその体へ覆いかぶさってきた。') },
              ],
            },
            {
              conditions: [condition('status', 'has', { target: 'player', status: 'Fainted' })],
              lines: [
                { kind: 'narration', text: l('The slime colony spreads over the motionless {player}.', '動かない{player}の体に、スライム群生体が覆いかぶさってきた。') },
              ],
            },
            {
              lines: [
                { kind: 'narration', text: l('The slime colony spreads over {player}.', 'スライム群生体が{player}に覆いかぶさった。') },
              ],
            },
          ],
        },
      }),
      defineEnemyIntent({
        id: 'intrudedV',
        label: l('IntrudedV', '侵入V'),
        effects: [
          effect('epDamage', 'player', 4, { attackAttribute: 'love', epDamageParts: ['V'] }),
          effect('status', 'self', 1, { status: 'IntrudedV', stacks: 1 }),
        ],
        conditions: [...notIntruded, ...noInsertAt('V')],
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [{ kind: 'narration', text: l('The slime colony stretches part of its body and slips it deep into {player}\'s {V}.', 'スライム群生体は体の一部を伸ばし、{player}の{V}へぬるりと潜り込ませてきた。') }],
        },
      }),
      defineEnemyIntent({
        id: 'intrudedA',
        label: l('IntrudedA', '侵入A'),
        effects: [
          effect('epDamage', 'player', 4, { attackAttribute: 'love', epDamageParts: ['A'] }),
          effect('status', 'self', 1, { status: 'IntrudedA', stacks: 1 }),
        ],
        conditions: [...notIntruded, ...noInsertAt('A')],
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [{ kind: 'narration', text: l('The slime colony stretches part of its body and slips it deep into {player}\'s {A}.', 'スライム群生体は体の一部を伸ばし、{player}の{A}へぬるりと潜り込ませてきた。') }],
        },
      }),
      defineEnemyIntent({
        id: 'doubleParasite',
        label: l('Double parasite', '両穴寄生'),
        effects: [
          effect('epDamage', 'player', 10, { attackAttribute: 'love', epDamageParts: ['A', 'V'] }),
          effect('hpDamage', 'self', 80, { attackAttribute: 'love' }),
          effect('status', 'player', 1, { status: 'InfestedA_Slime', stacks: 1 }),
          effect('status', 'player', 1, { status: 'InfestedV_Slime', stacks: 1 }),
        ],
        conditions: hasBothIntruded,
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [{ kind: 'narration', text: l('The slime colony separates two cores and sends them deep into {player}\'s {V} and {A} at the same time.', 'スライム群生体は2つのコアを切り離して、{player}の{V}と{A}の奥深くへ同時に送り込んできた。') }],
        },
      }),
      defineEnemyIntent({
        id: 'parasiteV',
        label: l('parasiteV', '寄生V'),
        effects: [
          effect('epDamage', 'player', 10, { attackAttribute: 'love', epDamageParts: ['V'] }),
          effect('hpDamage', 'self', 40, { attackAttribute: 'love' }),
          effect('status', 'player', 1, { status: 'InfestedV_Slime', stacks: 1 }),
        ],
        conditions: hasIntrudedV,
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [{ kind: 'narration', text: l('The slime detaches and sends its core deep inside {player}\'s {V}.', 'スライム群生体は自身のコアを切り離して、{player}の{V}の奥深くに送り込んできた。') }],
        },
      }),
      defineEnemyIntent({
        id: 'parasiteA',
        label: l('parasiteA', '寄生A'),
        effects: [
          effect('epDamage', 'player', 10, { attackAttribute: 'love', epDamageParts: ['A'] }),
          effect('hpDamage', 'self', 40, { attackAttribute: 'love' }),
          effect('status', 'player', 1, { status: 'InfestedA_Slime', stacks: 1 }),
        ],
        conditions: hasIntrudedA,
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [{ kind: 'narration', text: l('The slime detaches and sends its core deep inside {player}\'s {A}.', 'スライム群生体は自身のコアを切り離して、{player}の{A}の奥深くに送り込んできた。') }],
        },
      }),
    ],
    intents_B: [
      defineEnemyIntent({
        id: 'intrudedM',
        label: l('IntrudedM', '侵入M'),
        effects: [
          effect('epDamage', 'player', 4, { attackAttribute: 'love', epDamageParts: ['M'] }),
          effect('status', 'self', 1, { status: 'IntrudedM', stacks: 1 }),
        ],
        conditions: [...notIntrudedM, ...noInsertAt('M')],
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [
            { kind: 'narration', text: l('The slime pries open {player}\'s mouth and burrows deep into her throat.', 'スライムは口をこじ開け喉の奥まで潜り込んできた。') },
          ],
        },
      }),
      defineEnemyIntent({
        id: 'doubleIntrusion',
        label: l('Double intrusion', '両穴侵入'),
        effects: [
          effect('status', 'self', 1, { status: 'IntrudedA', stacks: 1 }),
          effect('status', 'self', 1, { status: 'IntrudedV', stacks: 1 }),
          effect('epDamage', 'player', 10, { attackAttribute: 'love', epDamageParts: ['A', 'V'] }),
        ],
        conditions: [...noInsertAt('A'), ...noInsertAt('V')],
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [{ kind: 'narration', text: l('The slime colony forces {player}\'s legs open and pushes part of its body into both {V} and {A}.', 'スライム群生体は拘束した{player}の足を開かせ、体の一部を{V}と{A}の両方へ潜り込ませてきた。') }],
        },
      }),
      defineEnemyIntent({
        id: 'doubleParasite',
        label: l('Double parasite', '両穴寄生'),
        effects: [
          effect('epDamage', 'player', 10, { attackAttribute: 'love', epDamageParts: ['A', 'V'] }),
          effect('hpDamage', 'self', 80, { attackAttribute: 'love' }),
          effect('status', 'player', 1, { status: 'InfestedA_Slime', stacks: 1 }),
          effect('status', 'player', 1, { status: 'InfestedV_Slime', stacks: 1 }),
        ],
        conditions: hasBothIntruded,
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [{ kind: 'narration', text: l('The slime colony separates two cores and sends them deep into {player}\'s {V} and {A} at the same time.', 'スライム群生体は2つのコアを切り離して、{player}の{V}と{A}の奥深くへ同時に送り込んできた。') }],
        },
      }),
      defineEnemyIntent({
        id: 'parasiteV',
        label: l('parasiteV', '寄生V'),
        effects: [
          effect('epDamage', 'player', 10, { attackAttribute: 'love', epDamageParts: ['V'] }),
          effect('hpDamage', 'self', 40, { attackAttribute: 'love' }),
          effect('status', 'player', 1, { status: 'InfestedV_Slime', stacks: 1 }),
        ],
        conditions: hasOnlyIntrudedV,
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [{ kind: 'narration', text: l('The slime detaches and sends its core deep inside {player}\'s {V}.', 'スライム群生体は自身のコアを切り離して、{player}の{V}の奥深くに送り込んできた。') }],
        },
      }),
      defineEnemyIntent({
        id: 'parasiteA',
        label: l('parasiteA', '寄生A'),
        effects: [
          effect('epDamage', 'player', 10, { attackAttribute: 'love', epDamageParts: ['A'] }),
          effect('hpDamage', 'self', 40, { attackAttribute: 'love' }),
          effect('status', 'player', 1, { status: 'InfestedA_Slime', stacks: 1 }),
        ],
        conditions: hasOnlyIntrudedA,
        flavors: {
          [FLAVOR_EVENTS.Enemy.Intent]: [{ kind: 'narration', text: l('The slime detaches and sends its core deep inside {player}\'s {A}.', 'スライム群生体は自身のコアを切り離して、{player}の{A}の奥深くに送り込んできた。') }],
        },
      }),
      defineEnemyIntent({
        id: 'acidSea',
        label: l('Sea of acidic mucus', '酸性粘液の海'),
        effects: [
          effect('hpDamage', 'player', 10, { attackAttribute: 'love' }),
          effect('epDamage', 'player', 5, { attackAttribute: 'love', epDamageParts: ['B', 'C', 'V', 'A'] }),
        ],
      }),
    ],
  },};
