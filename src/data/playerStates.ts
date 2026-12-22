import type { ConditionDefinition, StatusEffect } from '../models/types';
import { text as l, type LocalizedText } from '../models/localization';

export interface PlayerStateDefinition {
  name: LocalizedText;
  /** OR groups. Every condition inside one group must match. */
  anyOf: ConditionDefinition[][];
  /** Optional numeric sources. Use the largest of matching groups (1), rank and stack sum. */
  rankGroup?: string;
  sumStacks?: StatusEffect[];
}

/** Named player states shared by conditions, portraits and voices. */
export const PLAYER_STATE_CONDITIONS = {
  Infestation: {
    name: l('Infestation', '寄生合計'),
    anyOf: [],
    sumStacks: ['InfestedA_Slime', 'InfestedV_Slime', 'InfestedA_AphrodisiacSlime', 'InfestedV_AphrodisiacSlime'],
  } as PlayerStateDefinition,
  Invasion: {
    name: l('Invasion', '侵襲'),
    anyOf: [
      [{ kind: 'bodyPartStatus', operator: 'has', parts: ['V', 'A', 'M'], bodyPartStatusKinds: ['insert', 'intruded'] } as ConditionDefinition],
      [{ kind: 'playerState', operator: 'has', playerState: 'Infestation' } as const],
    ],
  },
  Battered: {
    name: l('Battered', '満身創痍'),
    anyOf: [
      [{ kind: 'status', operator: 'has', target: 'player', statuses: ['Starvation', 'ExtremeFatigue'] }],
      [{ kind: 'hpPercent', operator: 'lte', target: 'player', value: 10 }],
    ],
  } as PlayerStateDefinition,
  Desire: {
    name: l('Desire', '欲求'),
    anyOf: [
      [{ kind: 'status', operator: 'has', target: 'player', statuses: ['TurnedOn', 'Aphrodisiac'] }],
    ],
    rankGroup: 'arousal',
  } as PlayerStateDefinition,
  Breathless: {
    name: l('Breathless', '息も絶え絶え'),
    anyOf: [
      [{ kind: 'status', operator: 'has', target: 'player', statuses: ['MultipleOrgasms', 'OrgasmsHell', 'MultipleOrgasmsTorture'] }],
      [{ kind: 'status', operator: 'gte', target: 'player', status: 'Aftershocks', value: 10 }],
    ],
  } as PlayerStateDefinition,
  Aroused: {
    name: l('Aroused', '興奮状態'),
    anyOf: [
      [
        { kind: 'epPercent', operator: 'gte', target: 'player', value: 80 as number } as const,
        { kind: 'playerState', operator: 'notHas', playerState: 'Breathless' } as const,
      ],
      [
        { kind: 'status', operator: 'has', target: 'player', statuses: ['Horny', 'InHeat', 'Frustrated', 'DesperateToCum', 'TurnedOn', 'Aphrodisiac'] as StatusEffect[] } as const,
        { kind: 'playerState', operator: 'notHas', playerState: 'Breathless' } as const,
      ],
    ],
  },
  Gagged: {
    name: l('Gagged', '口がふさがれている'),
    anyOf: [
      [{ kind: 'bodyPartStatus', operator: 'has', parts: ['M'], bodyPartStatusKinds: ['insert'] }],
      [{ kind: 'bodyPartStatus', operator: 'has', parts: ['M'], bodyPartStatusKinds: ['intruded'] }],
      [{ kind: 'activeCardSelfEpPart', operator: 'has', parts: ['M'] }],
    ],
  } as PlayerStateDefinition,
  BoundOrConnected: {
    name: l('Bound or connected', '拘束・挿入・侵入のいずれか'),
    anyOf: [
      [{ kind: 'status', operator: 'has', target: 'player', status: 'Bound' }],
      [{ kind: 'bodyPartStatus', operator: 'has', parts: ['V', 'A', 'M'], bodyPartStatusKinds: ['insert', 'intruded'] }],
    ],
  } as PlayerStateDefinition,
};

export type PlayerState = keyof typeof PLAYER_STATE_CONDITIONS;
