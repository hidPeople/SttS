import type { RunStateSnapshot } from './RunState';
import type { BattleSceneSaveState } from './battleSave';

export interface BattleTurnStart {
  run: RunStateSnapshot;
  sceneState: BattleSceneSaveState;
  bgm?: string | null;
}

/** Two player decision points, scoped to a single live battle. Never stored in a save slot. */
export class BattleTurnHistory {
  private current?: BattleTurnStart;
  private previous?: BattleTurnStart;

  record({ run, sceneState, bgm }: BattleTurnStart): void {
    if (!sceneState.isPlayerTurn || !sceneState.canEndTurn) return;
    if (this.current?.sceneState.turn === sceneState.turn) return;
    this.previous = this.current?.sceneState.turn === sceneState.turn - 1 ? this.current : undefined;
    this.current = { run, sceneState, bgm };
  }

  rewind(turn: number, cardsPlayed: number, inProgress = false): BattleTurnStart | undefined {
    if (!this.current) return;
    const recorded = this.current.sceneState;
    // Turn counters advance before start-of-turn effects and draws finish.
    if (turn !== recorded.turn && !(inProgress && turn === recorded.turn + 1)) return;
    // On a mid-turn load the checkpoint already includes the cards played before saving.
    if (!inProgress && cardsPlayed === recorded.cardsPlayedThisTurn) {
      if (!this.previous) return;
      // Discard the abandoned future. A new playthrough will record its own next turn.
      this.current = this.previous;
      this.previous = undefined;
    }
    // The resumed scene can mutate its voice counters and individual card overrides.
    return structuredClone(this.current);
  }
}
