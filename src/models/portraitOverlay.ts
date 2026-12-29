import { PORTRAIT_OVERLAY_RULES, PORTRAIT_OVERLAY_STYLE, type PortraitOverlayRule } from '../data/epPresentation';
import { EP_DAMAGE_PARTS, type EnemyDefinition, type EpDamagePart, type StatusEffect } from './types';

export interface PortraitMark {
  material: string;
  file: string;
  part: EpDamagePart;
  blend: number; // B1とB2の間の位置
  dx: number;
  dy: number;
  size: number;
  age: number;
  besideM?: true; // 部位も接続もなかったときの付着。dxで選んだ左右を保存する。
}

export function overlayRules(trigger: 'enemyHit' | 'enemyOrgasm', enemy: EnemyDefinition): PortraitOverlayRule[] {
  return PORTRAIT_OVERLAY_RULES.filter(rule => rule.trigger === trigger
    && (!rule.enemyIds || rule.enemyIds.includes(enemy.id))
    && (!rule.trait || enemy.traits?.includes(rule.trait)));
}

export function statusDamageOrgasmRule(status: StatusEffect): PortraitOverlayRule | undefined {
  return PORTRAIT_OVERLAY_RULES.find(rule => rule.trigger === 'statusDamageOrgasm' && rule.statuses?.includes(status));
}

/** The first player turn after application stays at full strength. */
export function portraitMarkStrength(age: number, turns = PORTRAIT_OVERLAY_STYLE.turns): number {
  if (turns <= 0) return 0;
  return Math.max(0, 1 - Math.max(0, age - 1) / Math.max(1, turns - 1));
}

export function savedPortraitMarks(value: unknown): PortraitMark[] {
  if (!Array.isArray(value)) return [];
  return value.slice(-PORTRAIT_OVERLAY_STYLE.maxMarks).filter((m): m is PortraitMark => m
    && PORTRAIT_OVERLAY_RULES.some(rule => rule.material === m.material)
    && typeof m.file === 'string' && EP_DAMAGE_PARTS.includes(m.part)
    && [m.blend, m.dx, m.dy, m.size].every(n => Number.isFinite(n) && n >= 0 && n <= 1)
    && Number.isInteger(m.age) && m.age >= 0 && portraitMarkStrength(m.age) > 0);
}

export interface OverlayPlacement {
  rule: PortraitOverlayRule;
  part: EpDamagePart;
  besideM?: true;
}

/** Plan all simultaneous placements of one material before committing any of them. */
export function chooseOverlayFiles(files: readonly string[], parts: readonly EpDamagePart[],
  previous: ReadonlyMap<EpDamagePart, string>, random = Math.random,
  excludeByPart?: PortraitOverlayRule['excludeByPart']): (string | undefined)[] {
  if (!files.length) return [];
  const last = new Map(previous);
  const chosen: (string | undefined)[] = [];
  for (let start = 0; start < parts.length; start += files.length) {
    const round = parts.slice(start, start + files.length);
    const options = round.map((part, index) => {
      const excluded = excludeByPart?.[part];
      const allowed = files.filter(file => !excluded?.includes(Number(file.match(/_(\d+)\.png$/i)?.[1])));
      const pool = allowed.length > 1 && round.indexOf(part) === index
        ? allowed.filter(file => file !== last.get(part)) : allowed;
      const first = Math.floor(random() * pool.length);
      return [...pool.slice(first), ...pool.slice(0, first)];
    });
    // Reassign an earlier stamp if a more restricted part needs its variant.
    const owner = new Map<string, number>();
    const assign = (index: number, visited: Set<string>): boolean => {
      for (const file of options[index]) {
        if (visited.has(file)) continue;
        visited.add(file);
        const other = owner.get(file);
        if (other !== undefined && !assign(other, visited)) continue;
        owner.set(file, index);
        return true;
      }
      return false;
    };
    round.forEach((_, index) => assign(index, new Set()));
    const distinct = new Map([...owner].map(([file, index]) => [index, file]));
    round.forEach((part, index) => {
      const file = distinct.get(index) ?? options[index].find(f => f !== last.get(part)) ?? options[index][0];
      chosen.push(file);
      if (file) last.set(part, file);
    });
  }
  return chosen;
}

/** Either side of an action can resolve first. Pair each peak with each distinct hit part once. */
export class ActionOverlayHits {
  private parts = new Set<EpDamagePart>();
  private peaks: { rule: PortraitOverlayRule; connected: EpDamagePart[] }[] = [];

  constructor(private place: (placements: OverlayPlacement[]) => void) {}

  hit(parts: EpDamagePart[]): void {
    const placements: OverlayPlacement[] = [];
    for (const part of parts) {
      if (this.parts.has(part)) continue;
      this.parts.add(part);
      for (const { rule } of this.peaks) placements.push({ rule, part });
    }
    if (placements.length) this.place(placements);
  }

  peak(rule: PortraitOverlayRule, connected: EpDamagePart[]): void {
    this.peaks.push({ rule, connected });
    if (this.parts.size) this.place([...this.parts].map(part => ({ rule, part })));
  }

  finish(): void {
    if (this.parts.size) return;
    const placements: OverlayPlacement[] = [];
    for (const { rule, connected } of this.peaks) {
      for (const part of new Set(connected)) placements.push({ rule, part });
      if (!connected.length && rule.unconnectedMOffsetRatio !== undefined) placements.push({ rule, part: 'M', besideM: true });
    }
    if (placements.length) this.place(placements);
  }
}
