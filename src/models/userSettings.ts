import type { RenderResolution } from './renderResolution';
import { AUDIO_SETTINGS } from '../data/bgm';
import { reportStorageError } from './storageErrors';
import { isPrologueEnding } from './prologueEndings';
import type { Language } from './localization';
import type { ConversationDesign } from '../data/conversationAppearance';

export const AUDIO_CHANNELS = ['master', 'bgm', 'voice', 'se'] as const;
export type AudioChannel = typeof AUDIO_CHANNELS[number];
type AudioPreferences = Record<AudioChannel, number> & { muted: AudioChannel[]; orgasmSe: boolean; pauseOnBlur: boolean };

export function audioGain(audio: AudioPreferences, channel: Exclude<AudioChannel, 'master'>, maxVolume = AUDIO_SETTINGS.maxVolume): number {
  if (audio.muted.includes('master') || audio.muted.includes(channel)) return 0;
  const level = (value: number) => Math.max(0, Math.min(maxVolume, value)) / maxVolume;
  return level(audio.master) * level(audio[channel]);
}

export interface UserSettings {
  audio: AudioPreferences;
  language: Language;
  renderResolution: RenderResolution;
  cardHoverLevel: 0 | 1 | 2;
  battleLogHeight?: number;
  newGameUnlocked?: true; // Manual unlock, independent of prologue ending history.
  // Unset fields follow the editable defaults in CONVERSATION_APPEARANCE.
  conversation: { design?: ConversationDesign; opacity?: number };
  gallery: {
    clearedPrologueEndingIds: string[];
    seenConversationIds: string[];
    seenPortraitIds: string[];
    forcedEventsUnlocked: boolean;
    forcedPortraitsUnlocked: boolean;
  };
}

/** Platform boundary: an exe host can supply app-config/user-settings.json I/O. */
export interface UserSettingsStorage {
  read(): Promise<string | null>;
  write(contents: string): Promise<void>;
  remove(): Promise<void>;
}

export const USER_SETTINGS_STORAGE_KEY = 'stts.user-settings';
const USER_SETTINGS_VERSION = 5;
const SAVE_DEBOUNCE_MS = 150;
const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};

export function normalizeUserSettings(value: unknown): UserSettings {
  const source = record(value), conversation = record(source.conversation), gallery = record(source.gallery);
  const audio = record(source.audio);
  const muted = Array.isArray(audio.muted) ? audio.muted : [];
  const volume = (value: unknown, fallback: number) => typeof value === 'number' && Number.isFinite(value)
    ? Math.max(0, Math.min(AUDIO_SETTINGS.maxVolume, Math.round(value))) : fallback;
  const design = conversation.design;
  const stringArray = (candidate: unknown): string[] => Array.isArray(candidate)
    ? [...new Set(candidate.filter((entry): entry is string => typeof entry === 'string' && entry.length > 0))]
    : [];
  return {
    audio: {
      master: volume(audio.master, AUDIO_SETTINGS.defaultMaster),
      bgm: volume(audio.bgm, AUDIO_SETTINGS.defaultBgm),
      voice: volume(audio.voice, AUDIO_SETTINGS.defaultVoice),
      se: volume(audio.se, AUDIO_SETTINGS.defaultSe),
      muted: AUDIO_CHANNELS.filter(channel => muted.includes(channel)),
      orgasmSe: audio.orgasmSe !== false,
      pauseOnBlur: typeof audio.pauseOnBlur === 'boolean' ? audio.pauseOnBlur : AUDIO_SETTINGS.pauseOnBlur,
    },
    renderResolution: source.renderResolution === 'fhd' ? 'fhd' : 'hd',
    language: source.language === 'en' ? 'en' : 'ja',
    cardHoverLevel: source.cardHoverLevel === 1 || source.cardHoverLevel === 2 ? source.cardHoverLevel : 0,
    ...(source.newGameUnlocked === true ? { newGameUnlocked: true as const } : {}),
    ...(typeof source.battleLogHeight === 'number' && Number.isFinite(source.battleLogHeight) && source.battleLogHeight > 0
      ? { battleLogHeight: Math.round(source.battleLogHeight) } : {}),
    conversation: {
      ...(design === 'graphite' || design === 'paper' || design === 'night' ? { design } : {}),
      ...(typeof conversation.opacity === 'number' && Number.isFinite(conversation.opacity)
        ? { opacity: Math.max(0, Math.min(1, conversation.opacity)) } : {}),
    },
    gallery: {
      // Older versions used the gallery's seen conversations for the title indicators.
      clearedPrologueEndingIds: gallery.clearedPrologueEndingIds === undefined
        ? stringArray(gallery.seenConversationIds).filter(isPrologueEnding)
        : stringArray(gallery.clearedPrologueEndingIds),
      seenConversationIds: stringArray(gallery.seenConversationIds),
      seenPortraitIds: stringArray(gallery.seenPortraitIds),
      forcedEventsUnlocked: gallery.forcedEventsUnlocked === true,
      forcedPortraitsUnlocked: gallery.forcedPortraitsUnlocked === true,
    },
  };
}

export class UserSettingsStore {
  private listeners = new Set<() => void>();
  subscribe(listener: () => void): () => void { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; }
  private notify(): void { this.listeners.forEach(listener => listener()); }
  private current = normalizeUserSettings(undefined);
  private storage?: UserSettingsStorage;
  private timer?: ReturnType<typeof setTimeout>;
  private dirty = false;
  private futureVersion = false;
  private writes: Promise<void> = Promise.resolve();
  get value(): Readonly<UserSettings> { return this.current; }

  async initialize(storage: UserSettingsStorage): Promise<void> {
    this.storage = storage;
    try {
      const raw = await storage.read();
      if (!raw) return;
      const saved = record(JSON.parse(raw));
      this.futureVersion = typeof saved.version === 'number' && saved.version > USER_SETTINGS_VERSION;
      // Do not overwrite settings saved by a newer executable.
      if (typeof saved.version === 'number' && saved.version <= USER_SETTINGS_VERSION) {
        this.current = normalizeUserSettings(saved.settings);
        this.notify();
      }
    } catch (error) { this.futureVersion = true; reportStorageError(error, 'read'); }
  }

  update(patch: Partial<UserSettings>): void {
    const next = normalizeUserSettings({ ...this.current, ...patch,
      audio: { ...this.current.audio, ...patch.audio },
      conversation: { ...this.current.conversation, ...patch.conversation },
      gallery: { ...this.current.gallery, ...patch.gallery } });
    if (JSON.stringify(next) === JSON.stringify(this.current)) return;
    this.current = next;
    this.notify();
    this.dirty = true;
    if (!this.storage || this.futureVersion) return;
    // Unlocks occur once per new entry, not every frame. Persist immediately so
    // closing a private browsing session cannot discard a debounce-only change.
    if (patch.gallery || patch.newGameUnlocked || patch.renderResolution) { void this.flush(); return; }
    clearTimeout(this.timer);
    this.timer = setTimeout(() => { void this.flush(); }, SAVE_DEBOUNCE_MS);
  }

  toggleAudioMute(channel: AudioChannel): void {
    const audio = this.current.audio;
    const muted = audio.muted.includes(channel) ? audio.muted.filter(id => id !== channel) : [...audio.muted, channel];
    this.update({ audio: { ...audio, muted } });
  }

  setVolume(channel: AudioChannel, level: number): void {
    const audio = this.current.audio;
    const value = Math.max(0, Math.min(AUDIO_SETTINGS.maxVolume, Math.round(level)));
    if (!Number.isFinite(value) || value === audio[channel]) return;
    this.update({ audio: { ...audio, [channel]: value, muted: audio.muted.filter(id => id !== channel) } });
  }

  markConversationSeen(id: string, reachedEnding = false): boolean {
    const gallery = this.current.gallery;
    const firstViewing = !!id && !gallery.seenConversationIds.includes(id);
    const firstEnding = reachedEnding && isPrologueEnding(id) && !gallery.clearedPrologueEndingIds.includes(id);
    if (firstViewing || firstEnding) {
      this.update({ gallery: {
        ...gallery,
        ...(firstViewing && { seenConversationIds: [...gallery.seenConversationIds, id] }),
        ...(firstEnding && { clearedPrologueEndingIds: [...gallery.clearedPrologueEndingIds, id] }),
      } });
    }
    return reachedEnding ? firstEnding : firstViewing;
  }

  markPortraitSeen(id: string): void {
    if (!id || this.current.gallery.seenPortraitIds.includes(id)) return;
    this.update({ gallery: { ...this.current.gallery, seenPortraitIds: [...this.current.gallery.seenPortraitIds, id] } });
  }

  unlockAllEvents(ids: readonly string[]): void {
    this.update({ gallery: {
      ...this.current.gallery,
      seenConversationIds: [...new Set([...this.current.gallery.seenConversationIds, ...ids])],
      clearedPrologueEndingIds: [...new Set([...this.current.gallery.clearedPrologueEndingIds, ...ids.filter(isPrologueEnding)])],
      forcedEventsUnlocked: true,
    } });
  }

  unlockAllPortraits(ids: readonly string[]): void {
    this.update({ gallery: {
      ...this.current.gallery,
      seenPortraitIds: [...new Set([...this.current.gallery.seenPortraitIds, ...ids])],
      forcedPortraitsUnlocked: true,
    } });
  }

  async reset(): Promise<void> {
    clearTimeout(this.timer); this.timer = undefined;
    await this.writes;
    if (this.storage) await this.storage.remove();
    this.current = normalizeUserSettings(undefined);
    this.notify();
    this.dirty = false; this.futureVersion = false;
  }

  flush(): Promise<void> {
    clearTimeout(this.timer); this.timer = undefined;
    if (!this.dirty || !this.storage || this.futureVersion) return this.writes;
    this.dirty = false;
    const contents = JSON.stringify({ version: USER_SETTINGS_VERSION, settings: this.current });
    const storage = this.storage;
    this.writes = this.writes.then(() => storage.write(contents)).catch(error => {
      this.dirty = true;
      reportStorageError(error, 'settings');
    });
    return this.writes;
  }
}

export const USER_SETTINGS = new UserSettingsStore();
