import { normalizeSave, SAVE_VERSION } from './saveCompatibility';
import { reportStorageError } from './storageErrors';
import type { RunStateSnapshot } from './RunState';

export const RUN_SAVE_STORAGE_KEY = 'stts.run-saves';
export const RUN_SAVE_SLOT_COUNT = 100;
export const RUN_SAVE_PAGE_SIZE = 10;

export type RunSaveScene = 'battle' | 'reward' | 'novel' | 'defeat';

export interface RunSavePreview {
  kind: RunSaveScene;
  /** 256x144 WebP/JPEG data URL. Kept inside the slot so overwrite/delete cannot orphan it. */
  image?: string;
  hp?: number;
  maxHp?: number;
  ep?: number;
  maxEp?: number;
  turn?: number;
}

export interface BattleOrigin {
  run: RunStateSnapshot;
  seed: number;
}

export interface RunSaveSlot {
  locked?: boolean;
  battleOrigin?: BattleOrigin;
  slot: number;
  savedAt: string;
  floor: number;
  scene: RunSaveScene;
  run: RunStateSnapshot;
  sceneState?: unknown;
  bgm?: string | null; // 未指定は旧セーブの場面既定値、nullは無音。再生位置は保存しない。
  preview: RunSavePreview;
  compatibility?: { repaired: boolean; restartedBattle: boolean };
}

export interface RunSaveStorage {
  read(): Promise<string | null>;
  write(contents: string): Promise<void>;
  remove(): Promise<void>;
}

type CaptureProvider = (defeat: boolean) => Omit<RunSaveSlot, 'slot' | 'savedAt'>;

const record = (value: unknown): Record<string, unknown> => value && typeof value === 'object' && !Array.isArray(value)
  ? value as Record<string, unknown> : {};

// Public slot numbers are local to their list. Only the in-memory map uses composite keys.
const slotKey = (slot: number, defeat: boolean) => defeat ? RUN_SAVE_SLOT_COUNT + slot : slot;

export class RunSaveStore {
  private slots = new Map<number, RunSaveSlot>();
  private originals = new Map<number, unknown>();
  private storage?: RunSaveStorage;
  private captureProvider?: CaptureProvider;
  private writes: Promise<unknown> = Promise.resolve();
  async waitForPendingWrites(): Promise<void> { await this.writes; }
  private readFailure?: unknown;
  private retrySave?: RunSaveSlot;
  private battleGeneration = 0;
  lastPage = 0;
  defeatLastPage = 0;
  battleOrigin?: BattleOrigin;

  async initialize(storage: RunSaveStorage): Promise<void> {
    this.storage = storage;
    this.slots.clear(); this.originals.clear(); this.readFailure = undefined; this.lastPage = this.defeatLastPage = 0; this.invalidateRetry();
    try {
      const raw = await storage.read();
      if (!raw) return;
      const saved = record(JSON.parse(raw));
      if (!Array.isArray(saved.slots)) throw new SyntaxError('Invalid save container');
      this.lastPage = clampPage(saved.lastPage);
      this.defeatLastPage = clampPage(saved.defeatLastPage);
      if (saved.defeatSlots !== undefined && !Array.isArray(saved.defeatSlots)) throw new SyntaxError('Invalid defeat saves');
      // Older files mixed defeat records into slots. Move them without renumbering.
      for (const candidate of [...saved.slots, ...(saved.defeatSlots ?? [])]) {
        const result = normalizeSave(candidate);
        if (!result) continue;
        const previous = record(record(candidate).compatibility);
        if (saved.version !== SAVE_VERSION || result.repaired || previous.repaired) result.save.compatibility = {
          repaired: true, restartedBattle: result.restartedBattle || previous.restartedBattle === true,
        };
        const key = slotKey(result.save.slot, result.save.scene === 'defeat');
        this.slots.set(key, result.save);
        this.originals.set(key, { ...record(candidate), compatibility: result.save.compatibility });
      }
    } catch (error) {
      this.readFailure = error;
      reportStorageError(error, 'read');
    }
  }

  list(defeat = false): RunSaveSlot[] {
    return [...this.slots.values()].filter(save => (save.scene === 'defeat') === defeat).sort((a, b) => a.slot - b.slot);
  }
  get(slot: number, defeat = false): RunSaveSlot | undefined {
    if (slot < Number(defeat) || slot >= RUN_SAVE_SLOT_COUNT + Number(defeat)) return;
    return this.slots.get(slotKey(slot, defeat));
  }
  hasEligibleBodySave(): boolean { return this.list(true).length > 0; }
  hasLocks(): boolean { return [...this.slots.values()].some(save => save.locked); }
  invalidateRetry(): number { this.battleOrigin = undefined; this.retrySave = undefined; return ++this.battleGeneration; }
  get retryGeneration(): number { return this.battleGeneration; }
  canRetry(save: RunSaveSlot): boolean { return save === this.retrySave; }
  enableRetry(save: RunSaveSlot, generation: number): void {
    if (generation === this.battleGeneration && this.get(0) === save) this.retrySave = save;
  }

  setCaptureProvider(provider: CaptureProvider): () => void {
    this.captureProvider = provider;
    return () => { if (this.captureProvider === provider) this.captureProvider = undefined; };
  }
  capture(defeat = false): Omit<RunSaveSlot, 'slot' | 'savedAt'> | undefined {
    const captured = this.captureProvider?.(defeat);
    if (captured && !captured.run.eventBattleId && (captured.scene === 'battle' || captured.scene === 'novel') && this.battleOrigin)
      captured.battleOrigin = this.battleOrigin;
    return captured;
  }

  private enqueue<T>(operation: () => Promise<T>): Promise<T> {
    const next = this.writes.then(operation);
    this.writes = next.catch(() => undefined);
    return next;
  }
  private async write(slots: Map<number, RunSaveSlot>, page: number, defeatPage = this.defeatLastPage, lockedKey?: number): Promise<void> {
    if (this.readFailure) throw this.readFailure;
    if (!this.storage) throw { code: 'StorageUnavailable' };
    // Keep untouched slots in their original form, even when a compatibility load was declined.
    const originals = new Map([...slots].map(([id, save]) => [id,
      id === lockedKey ? { ...record(this.originals.get(id)), locked: save.locked } :
      this.slots.get(id) === save ? this.originals.get(id) ?? save : save]));
    const normal: unknown[] = [], defeat: unknown[] = [];
    for (const [id, value] of originals) (slots.get(id)?.scene === 'defeat' ? defeat : normal).push(value);
    await this.storage.write(JSON.stringify({ version: SAVE_VERSION, lastPage: page, slots: normal,
      defeatLastPage: defeatPage, defeatSlots: defeat }));
    this.defeatLastPage = defeatPage;
    this.originals = originals; this.slots = slots; this.lastPage = page;
  }
  save(slot: number, captured: Omit<RunSaveSlot, 'slot' | 'savedAt'>): Promise<RunSaveSlot> {
    return this.store(slot, captured, false);
  }
  saveAuto(captured: Omit<RunSaveSlot, 'slot' | 'savedAt'>): Promise<RunSaveSlot> {
    return this.store(0, { ...captured, battleOrigin: this.battleOrigin }, true);
  }
  private store(slot: number, captured: Omit<RunSaveSlot, 'slot' | 'savedAt'>, auto: boolean): Promise<RunSaveSlot> {
    const snapshot = JSON.parse(JSON.stringify(captured)) as typeof captured;
    return this.enqueue(async () => {
      const defeat = captured.scene === 'defeat';
      const key = slotKey(slot, defeat);
      const page = Math.floor((slot - Number(defeat)) / RUN_SAVE_PAGE_SIZE);
      if (!Number.isInteger(slot) || page < 0 || page >= 10 || (auto && defeat)) throw { code: 'EINVAL' };
      if (this.slots.get(key)?.locked) throw { code: 'EACCES' };
      const value: RunSaveSlot = { ...snapshot, slot, savedAt: new Date().toISOString() };
      const next = new Map(this.slots); next.set(key, value);
      await this.write(next, auto || defeat ? this.lastPage : page, defeat ? page : this.defeatLastPage);
      return value;
    });
  }
  toggleLock(slot: number, defeat = false): Promise<void> {
    return this.enqueue(async () => {
      const current = this.get(slot, defeat);
      if (!current || slot === 0) throw { code: 'EINVAL' };
      const key = slotKey(slot, defeat);
      const next = new Map(this.slots);
      next.set(key, { ...current, locked: !current.locked });
      await this.write(next, this.lastPage, this.defeatLastPage, key);
    });
  }
  delete(slot: number, defeat = false): Promise<void> {
    return this.enqueue(async () => {
      const current = this.get(slot, defeat);
      if (!current) return;
      if (current.locked) throw { code: 'EACCES' };
      const next = new Map(this.slots);
      next.delete(slotKey(slot, defeat));
      await this.write(next, this.lastPage);
    });
  }
  deleteUnlocked(defeat: boolean): Promise<void> {
    return this.enqueue(async () => {
      const next = new Map(this.slots);
      for (const save of this.list(defeat)) if (!save.locked) next.delete(slotKey(save.slot, defeat));
      await this.write(next, defeat ? this.lastPage : 0, defeat ? 0 : this.defeatLastPage);
    });
  }
  setLastPage(page: number): Promise<void> {
    return this.enqueue(() => this.write(new Map(this.slots), clampPage(page)));
  }
  clear(): Promise<void> {
    return this.enqueue(async () => {
      if (!this.storage) throw { code: 'StorageUnavailable' };
      if (this.hasLocks()) throw { code: 'EACCES' };
      await this.storage.remove();
      this.slots.clear(); this.originals.clear(); this.lastPage = this.defeatLastPage = 0; this.readFailure = undefined; this.invalidateRetry();
    });
  }
}

function clampPage(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.min(9, Math.floor(value))) : 0;
}

export const RUN_SAVES = new RunSaveStore();

/** Return slot 0 only when it belongs to the battle represented by the current run state. */
export function retryableBattleAutoSave(run: RunStateSnapshot, from: 'battle' | 'afterBattle'): RunSaveSlot | undefined {
  const save = RUN_SAVES.get(0);
  if (!save || !RUN_SAVES.canRetry(save) || save.scene !== 'battle') return undefined;
  if (from === 'afterBattle' && run.eventBattleId === 'prologue') return undefined;
  const sameEncounter = save.run.encounterEnemyIds.length === run.encounterEnemyIds.length
    && save.run.encounterEnemyIds.every((enemyId, index) => enemyId === run.encounterEnemyIds[index]);
  return save.run.stage === run.stage
    && save.run.battleIndex === run.battleIndex
    && save.run.eventBattleId === run.eventBattleId
    && sameEncounter ? save : undefined;
}

// TODO: マップ／ルート選択／ボス撃破などゲーム全体の進捗が実装された際はRunSaveSlotへ追加する。
// TODO: マップ実装後はマップSceneも既存の画面スナップショット取得経路へ登録する。
