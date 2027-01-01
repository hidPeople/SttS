import type { SoundEffect } from '../data/soundEffects';
import { ConversationVoice } from '../platform/conversationVoice';
import { playPageEffects } from './conversationPageEffects';
import { fitBackground } from './backgroundFrame';
import { SE_FILES, TURN_REWIND_SE } from '../data/soundEffects';
import { playSe, playSyncedSe, prepareSe } from '../platform/soundEffects';
import { BGM } from '../platform/bgm';
import { conversationBgm, type BgmSelection } from '../models/bgm';
import { SCREEN_WIDTH, SCREEN_HEIGHT, SCREEN_CENTER_X, SCREEN_CENTER_Y } from './layout';
import type Phaser from 'phaser';
import { CONVERSATIONS, CONVERSATION_WINDOW, type ConversationPage } from '../data/conversations';
import { PLAYER_DEFINITION, PLAYER_PORTRAIT } from '../data/player';
import { characterPortraitAssets, portraitGalleryId } from '../models/portraitAssets';
import { CHARACTER_IMAGE_EXTENSION } from '../data/characterPortraits';
import { PLAYER_STATUS_HUD_LAYOUT } from '../data/ui';
import { localizeGameText as localize } from '../models/gameText';
import { text as l } from '../models/localization';
import { applyPlayerPortrait, hidePlayerPortrait } from './playerPortrait';
import { ConversationControls, type NovelAction } from './conversationControls';
import { ConversationLog, type ConversationLogEntry } from './conversationLog';
import { ConversationSurface } from './conversationSurface';
import { createSmog, preloadSmog } from './smog';
import { preloadSprites } from './sprites';
import { preloadConversationGraphite } from './conversationGraphite';
import { NovelPlayback, type NovelPlaybackMode } from '../models/novelPlayback';
import { setSceneFastForward } from './gameSpeed';
import { backgroundTransitionSettings } from '../models/conversationTransition';
import { captureConversationBattle, transitionConversationBackground } from './conversationBackgroundTransition';
import { USER_SETTINGS } from '../models/userSettings';
import { selectConversationPages, type ConversationContext } from '../models/conversationPages';

// Design candidates are authoring material, never conversation assets.
const assets = import.meta.glob(['../../assets/image/**/*.{png,jpg,jpeg,webp}', '!../../assets/image/icon/candidates/**', '!../../assets/image/map/**'], { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const conversationBackgroundTextureKey = (file: string) => `conversation-background:${file}`;
export interface ConversationPresentation {
  fadeInDuration: number;
  fadeOutDuration: number;
}
export function preloadConversationAssets(scene: Phaser.Scene, conversationIds: readonly string[]): void {
  if (!conversationIds.length) return;
  preloadConversationGraphite(scene);
  const queued = new Set<string>();
  const pages = [...new Set(conversationIds)].flatMap(id => CONVERSATIONS[id] ?? []);
  if (pages.some(p=>p.backgroundTransition?.type==='rewind')) {
    for(const kind of ['minute','hour']){
      const key='novel-clock-'+kind;
      if(!scene.textures.exists(key))scene.load.image(key,assets[`../../assets/image/ui/Clock_${kind}.png`]);
    }
  }
  if (pages.some(page => page.smog)) preloadSmog(scene);
  preloadSprites(scene, pages.flatMap(page => {
    const id = page.portrait?.replace(/\.png$/i, '');
    return id && characterPortraitAssets[id] ? [characterPortraitAssets[id]] : [];
  }));
  for (const page of pages) {
    if (!page.background || queued.has(page.background)) continue;
    queued.add(page.background);
    const source = assets[`../../assets/image/${page.background}`];
    if (source && !scene.textures.exists(conversationBackgroundTextureKey(page.background))) scene.load.image(conversationBackgroundTextureKey(page.background), source);
  }
}

/** A modal page sequence; neither the battle nor input callbacks need to know its page count. */
export class ConversationWindow {
  /** One in-place page without a story ID, BGM change, portrait or scene transition. */
  static narration(scene: Phaser.Scene, text: ConversationPage['text'], dismissMs?: number, speaker: ConversationPage['speaker'] = 'narration') {
    let timer: Phaser.Time.TimerEvent | undefined;
    const dialogue = new ConversationWindow(scene, '', undefined, undefined, undefined, 0, undefined, undefined, false, {
      text, speaker, allowSkip: true,
      opened: () => {
        if (dismissMs !== undefined) timer = scene.time.delayedCall(dismissMs, () => {
          if (!dialogue.hidden && !dialogue.log) dialogue.next();
        });
      },
    });
    return dialogue.finished.finally(() => timer?.remove(false));
  }

  readonly root: Phaser.GameObjects.Container;
  readonly finished: Promise<boolean>;
  private finish!: (completed: boolean) => void;
  private window: Phaser.GameObjects.Container;
  private surface: ConversationSurface;
  private playback = new NovelPlayback();
  private portrait?: Phaser.GameObjects.Container;
  private background?: Phaser.GameObjects.Image;
  private scenery: Phaser.GameObjects.Container;
  private matte: Phaser.GameObjects.Rectangle;
  private delayedSe: {sound:SoundEffect;delayMs:number;durationMs?:number}[]=[];
  private seElapsed=0;
  private voice?: ConversationVoice;
  onWindowVisibility?: (visible: boolean) => void;
  private pageSounds?: AbortController;
  private skipping = false;
  private syncedAudio?: AbortController;
  private startPageEffects?: () => void;
  private stopPageEffects?: () => void;
  private backgroundFile?: string;
  private backgroundPageIndex = -1;
  private backgroundTransition?: ReturnType<typeof transitionConversationBackground>;
  private pages: ConversationPage[];
  private index = 0;
  private musicPageIndex = -1;
  private previousMusic: BgmSelection;
  private ready = false;
  private opened = false;
  private textWait = 0;
  private showDuring = true;
  private releaseBattleFrame?: () => void;
  private done = false;
  private restorePortrait?: () => void;
  private tween?: Phaser.Tweens.Tween;
  private shade?: Phaser.GameObjects.Rectangle;
  private backgroundShade: Phaser.GameObjects.Rectangle;
  private dimTween?: Phaser.Tweens.Tween;
  private dimTarget?: number;
  private hideSmog?: ReturnType<typeof createSmog>;
  private controls: ConversationControls;
  private log?: ConversationLog;
  private hidden = false;

  constructor(private scene: Phaser.Scene, readonly id: string, private blocked: () => boolean = () => false, private originalPortrait?: Phaser.GameObjects.Container, private presentation?: ConversationPresentation, initialPage = 0, context?: ConversationContext, initialBgm?: BgmSelection, private keepBackdrop = false,
    private epilogue?: { speaker?: ConversationPage['speaker']; text: ConversationPage['text']; opened: () => void; allowSkip?: boolean }) {
    this.previousMusic = BGM.state.id;
    this.pages = epilogue ? [{ speaker: epilogue.speaker ?? 'narration', text: epilogue.text }] : selectConversationPages(CONVERSATIONS[id] ?? [], context);
    this.index = Math.max(0, Math.min(this.pages.length - 1, initialPage));
    for (const tone of new Set(this.pages.flatMap(p =>
      p.heartbeat && p.heartbeat.sound !== false ? [p.heartbeat.tone ?? 'sigil' as const] : []))) prepareSe(tone);
    if (this.pages.some(p => p.backgroundTransition?.type === 'rewind' && p.backgroundTransition.rewindSound !== false))
      prepareSe(TURN_REWIND_SE);
    const initialMusic = epilogue ? undefined : initialBgm !== undefined ? initialBgm : conversationBgm(id, this.pages, this.index);
    if (initialMusic !== undefined) void BGM.play(initialMusic, initialBgm !== undefined);
    this.musicPageIndex = this.index;
    this.finished = new Promise(resolve => { this.finish = resolve; });
    this.root = scene.add.container(0, 0).setDepth(5500);
    const input = scene.add.rectangle(SCREEN_CENTER_X, SCREEN_CENTER_Y, SCREEN_WIDTH, SCREEN_HEIGHT, 0x000000, 0).setInteractive();
    this.backgroundShade = scene.add.rectangle(SCREEN_CENTER_X, SCREEN_CENTER_Y, SCREEN_WIDTH, SCREEN_HEIGHT, 0x000000, 1).setAlpha(0);
    this.scenery = scene.add.container(0,0);
    this.matte = scene.add.rectangle(SCREEN_CENTER_X, SCREEN_CENTER_Y, SCREEN_WIDTH, SCREEN_HEIGHT, 0).setVisible(false);
    this.root.add([this.matte, this.scenery, input, this.backgroundShade]);
    this.surface = new ConversationSurface(scene, Boolean(originalPortrait), {
      enabled: () => this.ready && !this.done && !this.blocked() && !this.log,
      mode: mode => this.setPlaybackMode(mode),
      hide: () => this.action('hide'), log: () => this.action('log'),
    });
    this.window = this.surface.root.setScale(0.001);
    this.root.add(this.window);
    this.controls = new ConversationControls(scene, {
      enabled: () => !this.done && !this.blocked(),
      owns: object => {
        for (let node: Phaser.GameObjects.GameObject | null = object; node; node = node.parentContainer) {
          if (node === this.root || node === this.log?.root || node === this.shade) return true;
        }
        return false;
      },
      interaction: () => {
        const stopped = this.playback.mode !== 'off';
        this.setPlaybackMode('off');
        return stopped;
      },
      skipTransition: () => {
        if (this.log || (!this.backgroundTransition && !this.textWait)) return false;
        this.textWait = 0;
        this.backgroundTransition?.finish();
        this.syncPageWindow();
        return true;
      },
      action: action => this.action(action),
      skip: () => { if (!this.skipLocked && !this.hidden && !this.log) this.next(); },
      scrollLog: delta => { if (!this.log) return false; this.log.scroll(delta); return true; },
      scrollControl: (pointer, delta) => this.surface.scrollOpacity(pointer, delta),
    });
    scene.events.on('update', this.updatePlayback, this);
    scene.events.once('shutdown', this.cancel, this);
    this.refresh();
    if (presentation) {
      this.window.setVisible(false);
      // Above settings as well: opening/closing fades block all pointer input.
      this.shade = scene.add.rectangle(SCREEN_CENTER_X, SCREEN_CENTER_Y, SCREEN_WIDTH, SCREEN_HEIGHT, 0x000000, 1).setDepth(8000).setInteractive();
      this.tween = scene.tweens.add({ targets: this.shade, alpha: 0, duration: presentation.fadeInDuration, ease: 'Linear', onComplete: () => {
        this.shade?.setVisible(false);
        this.open();
      } });
    } else this.open();
  }

  get transitioning(): boolean { return !this.ready; }
  get logActive(): boolean { return Boolean(this.log); }

  private setPlaybackMode(mode: NovelPlaybackMode): void {
    if (mode !== 'off' && (!this.ready || this.done || this.blocked())) return;
    if (mode === 'skip' && this.skipLocked) return;
    this.playback.setMode(mode);
    this.syncSkip();
    setSceneFastForward(this.scene, mode === 'skip');
    this.surface.setPlayback(mode, 0);
  }

  private get skipLocked() { return !!this.epilogue && !this.epilogue.allowSkip; }

  private syncSkip(): void {
    const skip = !this.done && !this.skipLocked && (this.playback.mode === 'skip' || !!this.controls.skipping);
    if (this.skipping === skip) return;
    this.skipping = skip;
    if (!skip) return;
    this.delayedSe = [];
    this.pageSounds?.abort();
    this.pageSounds = undefined;
    this.syncedAudio?.abort();
    this.voice?.skip();
    this.startPageEffects = undefined;
    this.stopPageEffects?.();
    this.stopPageEffects = undefined;
    this.backgroundTransition?.skipMotion();
    if (this.textWait) {
      this.textWait = 0;
      this.syncPageWindow();
    }
    this.dimTween?.stop();
    this.dimTarget = 0;
    this.backgroundShade.setAlpha(0);
    this.hideSmog?.(undefined, true);
    this.hideSmog = undefined;
  }

  private updatePlayback(_time:number, delta:number): void {
    if (this.done) return;
    this.syncSkip();
    if (this.textWait > 0) {
      this.textWait = Math.max(0, this.textWait - delta);
      if (!this.textWait) this.syncPageWindow();
    }
    if (!this.skipping) {
      this.voice?.update(delta);
      if(this.delayedSe.length){
        this.seElapsed+=delta;
        while(this.delayedSe.length && this.delayedSe[0].delayMs<=this.seElapsed){
          const {sound,durationMs}=this.delayedSe.shift()!;
          playSe([{sound,durationMs}], 1, undefined, this.pageSounds?.signal);
        }
      }
    }
    this.surface.update();
    const now = this.scene.game.loop.now;
    const ready = this.ready && !this.blocked() && !this.hidden && !this.log
      && this.scene.game.scene.getScenes(true).slice(-1)[0] === this.scene;
    if (this.playback.update(now, Boolean(ready))) this.next();
    this.surface.setPlayback(this.playback.mode, this.playback.progress(now));
  }

  private setHidden(hidden: boolean): void {
    if (this.hidden === hidden) return;
    this.hidden = hidden;
    this.onWindowVisibility?.(!hidden);
    this.window.setVisible(!hidden);
    playSe(hidden ? 'hideText' : 'showText');
  }

  private action(action: NovelAction): void {
    this.setPlaybackMode('off');
    if (!this.ready || this.blocked() || this.done) return;
    if (action === 'hide') {
      if (this.log) { this.closeLog(); return; }
      this.setHidden(!this.hidden);
    } else if (action === 'log') {
      this.setHidden(false); this.openLog();
    } else if (!this.log) this.next();
  }

  private pageEntry(page: ConversationPage): ConversationLogEntry {
    return {
      text: localize(page.text).split('{player}').join(localize(PLAYER_DEFINITION.name)),
      name: page.speaker === 'narration' ? '' : page.speaker === 'user' ? localize(l('You', 'あなた')) : localize(PLAYER_DEFINITION.name),
      speaker: page.speaker,
    };
  }

  private openLog(): void {
    if (!this.log) playSe('log');
    this.closeLog(false);
    this.log = new ConversationLog(this.scene, this.pages.slice(0, this.index + 1).map(page => this.pageEntry(page)), localize(l('Message Log', 'メッセージログ')), () => this.closeLog(), this.surface.design);
  }

  private closeLog(byUser = true): void {
    if (!this.log) return;
    if (byUser) playSe('back');
    this.log.destroy();
    this.log = undefined;
  }

  private syncPageWindow(): void {
    if (this.done) return;
    this.window.setVisible(!this.hidden && !this.textWait && (!this.backgroundTransition || this.showDuring));
    if (this.opened && !this.ready && !this.backgroundTransition && !this.textWait) {
      const page = this.pages[this.index];
      if (page) this.playback.page(this.pageEntry(page).text);
      this.ready = true;
    }
  }

  private open(): void {
    this.startPagePresentation();
    this.surface.setOpeningProgress(0);
    this.syncPageWindow();
    const opening = { fraction: 0 };
    this.tween = this.scene.tweens.add({
      targets: opening, fraction: 1, duration: CONVERSATION_WINDOW.openDuration, ease: 'Linear',
      onUpdate: () => this.surface.setOpeningProgress(opening.fraction),
      onComplete: () => {
        this.surface.setOpeningProgress(1);
        this.opened = true;
        this.syncPageWindow();
        this.epilogue?.opened();
        if (!this.pages.length) this.close();
      },
    });
  }

  refresh(): void {
    const page = this.pages[this.index];
    if (!page || this.done) return;
    if (this.musicPageIndex !== this.index) {
      this.musicPageIndex = this.index;
      if (page.bgm !== undefined) void BGM.play(page.bgm);
    }
    const entry = this.pageEntry(page);
    this.surface.setPage(entry.text, entry.name, page.speaker, this.index, this.pages.length);
    this.playback.page(entry.text);
    this.syncSkip();
    const dim = this.skipping ? 0 : Math.max(0, Math.min(1, page.backgroundDim ?? 0));
    if (dim !== this.dimTarget) {
      this.dimTween?.stop();
      if (this.dimTarget === undefined) this.backgroundShade.setAlpha(dim);
      else this.dimTween = this.scene.tweens.add({ targets: this.backgroundShade, alpha: dim, delay: Math.max(0,page.backgroundDimDelayMs ?? 0), duration: CONVERSATION_WINDOW.backgroundDimDuration, ease: 'Linear' });
      this.dimTarget = dim;
    }
    if (!this.skipping && page.smog) this.hideSmog ??= createSmog(this.scene, this.root, true, page.smogSettings);
    else if (this.hideSmog) {
      this.hideSmog(page.smogSettings);
      this.hideSmog = undefined;
    }
    if (this.log) this.openLog();
    const entering = this.backgroundPageIndex !== this.index;
    if(entering){
      this.syncedAudio?.abort();
      this.syncedAudio = (page.heartbeat || page.backgroundTransition?.type === 'rewind') &&
        this.playback.mode !== 'skip' && !this.controls.skipping ? new AbortController() : undefined;
      this.stopPageEffects?.();
      this.stopPageEffects=undefined;
    }
    const previous=this.background;
    if(!entering && this.stopPageEffects) return;
    this.portrait?.destroy(true);
    this.portrait = ConversationWindow.makePortrait(this.scene, page.portrait);
    if (this.portrait) {
      this.restorePortrait ??= hidePlayerPortrait(this.originalPortrait);
      this.root.addAt(this.portrait, this.root.length - 1);
    } else {
      this.restorePortrait?.();
      this.restorePortrait = undefined;
    }
    this.refreshBackground(page);
    if(entering && !this.skipping && (page.heartbeat || page.pageMotion || page.pageFlash)){
      // The first page is prepared behind the opening fade. Start its clock with the SE.
      this.startPageEffects=()=>{
        const tone=page.heartbeat?.tone ?? 'sigil';
        this.stopPageEffects=playPageEffects(this.scene,this.scenery,previous,this.background,this.portrait,page,
          [SE_FILES[tone]].flat(), cue => {
            if (this.syncedAudio && this.playback.mode !== 'skip' && !this.controls.skipping)
              playSyncedSe(tone, cue, this.syncedAudio.signal);
          });
      };
    }
  }

  /** Restore the last visible page behind a saved choice without entering the page again. */
  static restoreBackdrop(scene: Phaser.Scene, id: string, context?: ConversationContext): void {
    const pages = selectConversationPages(CONVERSATIONS[id] ?? [], context);
    const page = pages[pages.length - 1];
    if (!page) return;
    const file = page.background;
    if (file && scene.textures.exists(conversationBackgroundTextureKey(file))) {
      fitBackground(scene.add.image(SCREEN_CENTER_X, SCREEN_CENTER_Y, conversationBackgroundTextureKey(file)),
        file, 'conversation:' + id, SCREEN_WIDTH, SCREEN_HEIGHT);
    }
    if (page.backgroundDim) scene.add.rectangle(SCREEN_CENTER_X, SCREEN_CENTER_Y, SCREEN_WIDTH, SCREEN_HEIGHT, 0, page.backgroundDim);
    ConversationWindow.makePortrait(scene, page.portrait);
  }

  private static makePortrait(scene: Phaser.Scene, file?: string): Phaser.GameObjects.Container | undefined {
    const id = file?.endsWith(CHARACTER_IMAGE_EXTENSION) ? file.slice(0, -CHARACTER_IMAGE_EXTENSION.length) : file;
    if (!id || !characterPortraitAssets[id]) return;
    USER_SETTINGS.markPortraitSeen(portraitGalleryId(id));
    const sprite = scene.add.sprite(0, 0, characterPortraitAssets[id].textureKey);
    applyPlayerPortrait(sprite, id);
    const portrait = scene.add.container(145, PLAYER_STATUS_HUD_LAYOUT.y + PLAYER_STATUS_HUD_LAYOUT.iconSize / 2);
    return portrait.setScale(PLAYER_PORTRAIT.battleScale).add(sprite);
  }

  private refreshBackground(page: ConversationPage): void {
    // Playback is tied to entering a page, not to refreshes or texture changes.
    if (this.backgroundPageIndex === this.index) return;
    this.backgroundPageIndex = this.index;
    const file = page.background || undefined;
    const exchanging = file !== this.backgroundFile;
    if (!exchanging && (this.skipping || !page.backgroundTransition)) return;
    let previous = this.background;
    this.backgroundFile = file;
    this.background = undefined;
    if (file && this.scene.textures.exists(conversationBackgroundTextureKey(file))) {
      this.background = fitBackground(this.scene.add.image(SCREEN_CENTER_X, SCREEN_CENTER_Y, conversationBackgroundTextureKey(file)),
        file, 'conversation:' + this.id, SCREEN_WIDTH, SCREEN_HEIGHT);
      this.scenery.addAt(this.background, 0);
    }
    this.matte.setVisible(!!this.background);
    const config = this.skipping && page.backgroundTransition
      ? { ...page.backgroundTransition, shakeDurationMs: 0, delayMs: 0 }
      : page.backgroundTransition ?? { type: 'crossfade' };
    const options = backgroundTransitionSettings(config);
    this.textWait = this.skipping ? 0 : options.textDelayMs ?? 0;
    this.showDuring = options.textDelayMs != null || options.showText;
    if (this.textWait) this.ready = false;
    let next = this.background;
    if (this.originalPortrait && page.backgroundTransition && options.totalDuration > 0 && (!previous || !next)) {
      const frame = captureConversationBattle(this.scene, this.root);
      if (frame) {
        if (!previous) {
          previous = frame.image();
          this.scenery.add(previous);
        }
        const temporary = next ? undefined : frame.image();
        if (temporary) {
          this.scenery.addAt(temporary, 0);
          next = temporary;
        }
        this.matte.setVisible(true);
        this.releaseBattleFrame = () => {
          temporary?.destroy();
          frame.release();
          this.matte.setVisible(!!this.background);
          this.releaseBattleFrame = undefined;
        };
      }
    }
    if (previous && next && options.totalDuration > 0) {
      this.ready = false;
      this.backgroundTransition = transitionConversationBackground(this.scene, this.scenery, previous, next, config, () => {
        this.backgroundTransition = undefined;
        this.releaseBattleFrame?.();
        this.syncPageWindow();
      }, cue => {
        if (this.syncedAudio && this.playback.mode !== 'skip' && !this.controls.skipping)
          playSyncedSe(TURN_REWIND_SE, cue, this.syncedAudio.signal);
      }, exchanging);
    } else previous?.destroy();
    this.syncPageWindow();
  }

  private startPagePresentation(): void {
    this.delayedSe=[];
    this.seElapsed=0;
    this.syncSkip();
    this.startPageEffects?.();
    this.startPageEffects=undefined;
    const page = this.pages[this.index];
    if (!page || this.playback.mode === 'skip' || this.controls.skipping) {
      this.voice?.skip();
      return;
    }
    if(page.baseVoice || page.voiceClips?.length)
      this.voice ??= new ConversationVoice(active=>this.scene.events.emit('conversation-voice',active));
    this.voice?.enter(page);
    if (!page.se?.length) return;
    // Keep ordinary page turns gapless, but stop even a previous page's tail when skipping.
    this.pageSounds ??= new AbortController();
    const immediate=[];
    for(const item of page.se){
      const {sound,delayMs=0}=typeof item==='string'?{sound:item}:item;
      const cue={sound,durationMs:page.seDurationMs};
      if(delayMs>0){
        prepareSe(sound);
        this.delayedSe.push({...cue,delayMs});
      }
      else immediate.push(cue);
    }
    this.delayedSe.sort((a,b)=>a.delayMs-b.delayMs);
    if(immediate.length)playSe(immediate, 1, undefined, this.pageSounds.signal);
  }

  next(): void {
    if (!this.ready || this.blocked() || this.done) return;
    if (this.log) return;
    if (this.hidden) { this.setHidden(false); return; }
    if (this.index + 1 >= this.pages.length) this.close();
    else { this.index++; this.refresh(); this.startPagePresentation(); }
  }

  snapshot(): { conversationId: string; pageIndex: number; page: ConversationPage | undefined } {
    return { conversationId: this.id, pageIndex: this.index, page: this.pages[this.index] };
  }

  private close(): void {
    this.delayedSe=[];
    this.ready = false;
    this.syncedAudio?.abort();
    this.syncedAudio = undefined;
    this.voice?.skip();
    if (this.presentation && this.shade) {
      this.shade.setVisible(true).setAlpha(0);
      this.tween = this.scene.tweens.add({ targets: this.shade, alpha: 1, duration: this.presentation.fadeOutDuration, ease: 'Linear', onComplete: () => this.dispose(true) });
      return;
    }
    this.tween = this.scene.tweens.add({ targets: this.window, scaleX: 0.001, scaleY: 0.001, duration: CONVERSATION_WINDOW.closeDuration, ease: 'Sine.easeIn', onComplete: () => this.dispose(true) });
  }

  private cancel(): void { this.dispose(false); }
  private dispose(completed: boolean): void {
    if (this.done) return;
    this.done = true; this.ready = false;
    if (this.hidden) this.onWindowVisibility?.(true);
    this.tween?.stop();
    this.dimTween?.stop();
    this.startPageEffects=undefined;
    this.syncedAudio?.abort();
    this.stopPageEffects?.();
    this.voice?.dispose();
    this.backgroundTransition?.cancel();
    this.releaseBattleFrame?.();
    this.backgroundTransition = undefined;
    this.setPlaybackMode('off');
    this.scene.events.off('update', this.updatePlayback, this);
    this.controls.destroy();
    this.closeLog(false);
    this.shade?.destroy();
    this.restorePortrait?.();
    this.scene.events.off('shutdown', this.cancel, this);
    // A following choice can keep the final artwork until scene shutdown.
    if (completed && this.keepBackdrop) this.window.destroy();
    else this.root.destroy(true);
    if (completed && this.originalPortrait && this.scene.sys.isActive()) void BGM.play(this.previousMusic);
    this.finish(completed);
  }
}
