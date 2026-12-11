import type { VoiceChoice } from '../models/voiceSelection';
import type { BattleVoice, VoiceClip } from '../platform/battleVoice';
import { historyLabel, VoiceHistory } from './voiceHistory';
import { onPrimaryClick } from '../ui/pointerActions';
import { selectedVoiceConditions, playingSection } from './voiceReadout';
import { BGM } from '../platform/bgm';
import { GAME_FONT } from '../ui/fonts';
import { isDebugMode } from './debugMode';
import type { BattleScene } from '../scenes/BattleScene';
import { installPortraitReadout } from './portraitReadout';

// DEBUG_MODE_START
const width = 252, waveHeight = 36;
const eventLabels = { base: 'ベース', card: 'カード', touch: 'タッチ', status: '状態付与', hp: 'HPダメージ',
  ep: 'EPダメージ', peak: '絶頂', end: '絶頂終了', breath: '余韻消費' };
const seconds = (ms: number) => (ms / 1000).toFixed(2);

export function installBattleAudioMonitor(scene: BattleScene, voice: BattleVoice): void {
  if (!isDebugMode()) return;
  installPortraitReadout(scene);
  const root = scene.add.container(1270 - width, 54).setDepth(5999);
  const waveBg = scene.add.rectangle(0, 0, width, waveHeight, 0x11151e, .88).setOrigin(0);
  const wave = scene.add.graphics();
  const highlight = scene.add.rectangle(0, 0, 1, waveHeight, 0x66ddae, .48).setOrigin(0);
  const wrapped = scene.add.rectangle(0, 0, 1, waveHeight, 0x66ddae, .48).setOrigin(0);
  const cursor = scene.add.rectangle(0, 0, 1, waveHeight, 0xffffff).setOrigin(0);
  const style = {fontFamily: GAME_FONT, fontSize: '13px', color: '#fff', stroke: '#171b23', strokeThickness: 3};
  const name = scene.add.text(5, 0, '', style);
  const interval = scene.add.text(5, 18, '', style);
  const condition = scene.add.text(0, waveHeight, '', {...style, backgroundColor: '#252831',
    padding: {x: 4, y: 2}, wordWrap: {width: width - 8, useAdvancedWrap: true}});
  const music = scene.add.text(0, waveHeight, '', {...style, color: '#ffdf98', backgroundColor: '#252831', padding: {x: 4, y: 2}});
  root.add([waveBg, wave, highlight, wrapped, cursor, name, interval, condition, music]);
  const history = new VoiceHistory(voice);
  scene.events.once('shutdown', () => history.dispose());
  const tooltip = scene.add.text(0, -3, '', {...style, backgroundColor: '#252831',
    padding: {x: 4, y: 2}}).setOrigin(.5, 1).setVisible(false);
  let hovered = -1;
  // Slot zero is nearest the waveform; older files move to the left.
  const slots = Array.from({length: 4}, (_, index) => {
    const x = -20 - index * 36;
    const bg = scene.add.rectangle(x, waveHeight / 2, 32, 30, 0x242a34);
    const label = scene.add.text(x, waveHeight / 2, '', style).setOrigin(.5);
    const slot = {bg, label, clip: undefined as VoiceClip | undefined};
    bg.on('pointerover', () => {
      hovered = index;
      if (slot.clip) tooltip.setX(x).setText(slot.clip.choice.file).setVisible(true);
    });
    bg.on('pointerout', () => { hovered = -1; tooltip.setVisible(false); });
    onPrimaryClick(bg, () => { if (slot.clip) void history.toggle(slot.clip, index); });
    root.add([bg,label]);
    return slot;
  });
  root.add(tooltip);
  let waveRequest: AbortController | undefined;
  scene.events.once('shutdown', () => waveRequest?.abort());
  let previousDirectory: string | undefined, previousChoice: VoiceChoice | undefined;
  let phase = '';
  const update = () => {
    const live = voice.playback;
    const entries = history.entries(!!live);
    for (const [index, slot] of slots.entries()) {
      const clip = entries[index];
      if (slot.clip !== clip) {
        slot.clip = clip;
        slot.label.setText(clip ? historyLabel(clip.choice.file) : '');
        if (clip) slot.bg.setInteractive({useHandCursor: true});
        else slot.bg.disableInteractive();
        if (hovered === index) tooltip.setText(clip?.choice.file ?? '').setVisible(!!clip);
      }
      slot.bg.setFillStyle(clip && history.selected === clip ? 0x437b67 : clip ? 0x394553 : 0x242a34);
    }
    if (history.selected && !slots.some(slot => slot.clip === history.selected)) history.stop();
    const p = playingSection(history.playback ?? live);
    if (p?.track.directory !== previousDirectory) {
      previousDirectory = p?.track.directory;
      waveRequest?.abort();
      wave.clear();
      if (p) {
        const request = waveRequest = new AbortController();
        void fetch(p.track.directory + 'wave.bin',{signal:request.signal}).then(async response => {
          if (!response.ok) return;
          const peaks = new Uint8Array(await response.arrayBuffer());
          if (request.signal.aborted) return;
          wave.lineStyle(1, 0xb4c9d7, .8);
          peaks.forEach((peak,x) => {
            const height = Math.max(.5, peak / 255 * (waveHeight / 2 - 1));
            wave.lineBetween(x, waveHeight / 2 - height, x, waveHeight / 2 + height);
          });
        }).catch(error => { if (!request.signal.aborted) console.warn('Voice waveform unavailable',error); });
      }
    }
    if (p?.choice !== previousChoice || phase !== (p?.event ?? 'idle')) {
      previousChoice = p?.choice;
      phase = p?.event ?? 'idle';
      name.setText(p?.choice.file ?? 'ボイス再生なし');
      if (p) {
        const terms = selectedVoiceConditions(p.choice);
        const reason = terms.length ? terms.join(' · ') : p.choice.rule ? '追加条件なし' : '勝利時の音源';
        condition.setText(eventLabels[p.event] + ' · ' + reason);
      }
      condition.setVisible(!!p);
      music.y = waveHeight + (p ? condition.height : 0) + 1;
    }
    wrapped.setVisible(!!p && p.start >= p.end);
    highlight.setVisible(!!p); cursor.setVisible(!!p); interval.setVisible(!!p);
    if (p) {
      const scale = width / p.track.duration;
      highlight.x = p.start * scale;
      const right = wrapped.visible ? width : p.end * scale;
      highlight.displayWidth = Math.max(1, right - highlight.x);
      if (wrapped.visible) wrapped.displayWidth = Math.max(1, p.end * scale);
      highlight.setFillStyle(p.event === 'peak' ? 0xf581b3 : p.event === 'end' ? 0xe89b56 : 0x66ddae, .48);
      cursor.x = Math.min(width - 1, p.position * scale);
      interval.setText(seconds(p.start) + ' – ' + seconds(p.end) + ' 秒');
    }
    const elapsed = BGM.elapsedSeconds;
    const showMusic = BGM.state.status === 'playing' && elapsed !== undefined && elapsed < 10;
    music.setVisible(showMusic);
    if (showMusic) music.setText('BGM  ' + BGM.state.id);
  };
  update();
  scene.time.addEvent({ delay: 100, loop: true, callback: update });
}
// DEBUG_MODE_END
