import { peakRiseTail } from '../models/peakTiming';
import { EP_HEART_EFFECT } from '../data/epPresentation';
import type Phaser from 'phaser';
import { CARD_DEFINITIONS } from '../data/cards';
import { MAP_DISPLAY } from '../data/map';
import { RELIC_DEFINITIONS } from '../data/relics';
import { STATUS_DESCRIPTIONS } from '../data/statuses';
import { RELIC_HUD_LAYOUT } from '../data/ui';
import { statusApplicationSound } from '../data/soundEffects';
import { localizeGameText } from '../models/gameText';
import { SETTINGS_STATE } from '../models/localization';
import { statusUsesTurns } from '../models/statusCountUnit';
import { statusLabelTone } from '../models/statusLabel';
import { playSe } from '../platform/soundEffects';
import { flyCard } from '../ui/cardMotion';
import { createDataIcon, setRelicIconGlowPulse } from '../ui/dataIcon';
import { GAME_FONT } from '../ui/fonts';
import { createPilePreview } from '../ui/pileBrowser';
import type { MapEffects } from './effects';
import type { mapHud } from './hud';

type Group = Phaser.GameObjects.Container;
type Changes = ReturnType<MapEffects['changesSince']>;
type Hud = ReturnType<typeof mapHud>;
type DeckButton = (root: Group, count: number) => Phaser.GameObjects.Text;

export async function animateMapRise(scene: Phaser.Scene,hud:Hud,start:number,end:number,max:number,
  peak:boolean,index:number,voiceDelay=()=>0,display=MAP_DISPLAY,shake?:(value:number)=>void,progress?:(value:number,atPeak:boolean)=>void){
    const duration=display.epRiseMs/(index?2:1);
    const value=scene.add.text(280,79,'+'+(end-start),{fontFamily:GAME_FONT,fontSize:23,stroke:'#201126',strokeThickness:4}).setOrigin(.5).setColor('#ff9dc7').setDepth(40);
    const tween=(ms:number,update:(t:number)=>void)=>new Promise<void>(resolve=>scene.tweens.addCounter({
      from:0,to:1,duration:ms,onUpdate:t=>update(t.getValue()??0),onComplete:()=>resolve()
    }));
    const fill=(t:number)=>{
      const ep=start+(end-start)*t;
      hud.setEp(ep,max);
      progress?.(ep/max,false);
    };
    if(peak){
      if(duration>0){
        await tween(duration/2,t=>{fill(t/2);hud.ribbon.peakRise(t,'head');});
        const tail=peakRiseTail(duration/2,voiceDelay(),EP_HEART_EFFECT.travelDuration);
        await tween(tail.duration,t=>{fill((1+tail.ease(t))/2);hud.ribbon.peakRise(t,tail);});
      }else fill(1);
      progress?.(1,true);
      hud.epFill.setFillStyle(0xffd1ea);
      for(let i=0;display.flashMs>0&&i<Math.max(1,4-index);i++){
        hud.ribbon.beginFlash('normal');
        await tween(display.flashMs*2,t=>{
          hud.epFill.setAlpha(.3+.7*Math.abs(2*t-1));
          shake?.(Math.sin(6*Math.PI*t)*(1-.45*t));
        });
        shake?.(0);
      }
      hud.epFill.setFillStyle(0xf14694).setAlpha(1);
      hud.ribbon.peakRise(0);
    }else if(duration>0)await tween(duration,t=>{fill(t);hud.ribbon.damageRise(t,end-start);});
    else fill(1);
    value.destroy();
}

/** Display the applied result before resuming walking, dialogue, autosave or combat. */
export async function showMapChanges(scene: Phaser.Scene, hud: Hud, effects: MapEffects, change: Changes,
  deckButton: DeckButton, sleep = false, display = MAP_DISPLAY) {
  const { rewardHoldMs, rewardFlightMs, changeMs } = display;
  const ja = SETTINGS_STATE.language === 'ja';
  const p = effects.player;
  hud.refresh();
  const wait = (ms: number) => new Promise<void>(resolve => scene.time.delayedCall(ms, () => resolve()));
  const label = (x: number, y: number, text: string, color: string, size = 24) =>
    scene.add.text(x, y, text, { fontFamily: GAME_FONT, fontSize: size, fontStyle: 'bold', color,
      stroke: '#21152a', strokeThickness: 6, align: 'center' }).setOrigin(.5).setDepth(2101);
  const pulse = (target: Group) => scene.tweens.add({
    targets: target, scale: 1.18, yoyo: true, ease: 'Sine.easeOut', duration: 110,
  });
  const notice = (x: number, y: number, text: string, color: string) => {
    const message = label(x, y, text, color);
    message.setScale(Math.min(1, 1060 / message.width));
    scene.tweens.add({targets: message, y: y - 24, duration: changeMs, ease: 'Sine.easeOut'});
    scene.tweens.add({targets: message, alpha: 0, delay: changeMs * .72, duration: changeMs * .28,
      onComplete: () => message.destroy()});
  };
  // Do not replay the EP rise or the peak. Only sleep lowers both gauges directly.
  const lower = sleep && (change.ep !== 0 || change.floor !== 0);
  const statuses = change.statuses.filter(s => statusLabelTone(s.id));
  const reward = rewardFlightMs + rewardHoldMs > 0;
  if (reward) for (const id of change.relics) hud.relicIcons.get(id)?.setAlpha(0);
  if (changeMs && (change.hp || change.full || lower || statuses.length || change.owned)) {
    const floor = effects.run.playerEpReserveValue;
    if (change.hp || lower) {
      const fill = (t: number) => {
        if (change.hp) hud.setHp(p.hp - change.hp * (1 - t));
        if (lower) hud.setEp(p.ep - change.ep * (1 - t), p.effectiveMaxEp, floor - change.floor * (1 - t));
      };
      fill(0);
      scene.tweens.addCounter({from: 0, to: 1, duration: changeMs * .65, ease: 'Sine.easeOut',
        onUpdate: t => fill(t.getValue() ?? 0), onComplete: () => fill(1)});
    }
    if (change.hp > 0) {
      playSe('hpHeal');
      for (let i = 0; i < 7; i++) {
        const plus = label(42 + i * 27, 62 + (i % 3) * 7, '+', '#80f0a1', 18 + (i % 3) * 5);
        scene.tweens.add({ targets: plus, y: 14, alpha: 0, duration: changeMs * .62, delay: i * changeMs * .05,
          ease: 'Sine.easeOut', onComplete: () => plus.destroy() });
      }
    }
    if (change.hp || change.full) notice(306, 62, change.hp ? 'HP ' + (change.hp > 0 ? '+' : '') + change.hp
      : ja ? 'HP 満タン' : 'HP full', change.hp < 0 ? '#ff9090' : '#85faa9');
    if (lower) {
      const parts = [change.ep && 'EP ' + change.ep, change.floor && (ja ? '快感値下限 ' : 'EP floor ') + change.floor];
      notice(397, 104, parts.filter(Boolean).join('   '), '#ffa9ce');
    }
    let y = 245;
    for (const {id,from,to} of statuses) {
      const def = STATUS_DESCRIPTIONS[id], tone = statusLabelTone(id)!;
      const icon = hud.statusIcons.get(id);
      if (icon) pulse(icon);
      if (to !== from) playSe(to < from ? 'statusClear' : statusApplicationSound(id, def, tone));
      const suffix = to === from ? (ja ? '変化なし' : 'Unchanged') : !to ? (ja ? '解除' : 'Cleared')
        : def.singleStack ? (ja ? '付与' : 'Applied') : from + ' → ' + to + (statusUsesTurns(def) ? 'T' : '');
      notice(640, y, localizeGameText(def.name) + '  ' + suffix,
        to < from || tone === 'blue' ? '#9bdbff' : tone === 'pink' ? '#ff9bca' : '#ffaaa0');
      y += 38;
    }
    if (change.owned) notice(640, y, localizeGameText(RELIC_DEFINITIONS[change.owned].name)
      + (ja ? '  所持済み' : '  Already owned'), '#ffe099');
    await wait(changeMs);
  }
  if (!reward) return;
  const present = async (view: Group, title: string, scale: number, target: Group, endScale: number, card: boolean) => {
    const shade = scene.add.rectangle(640, 360, 1280, 720, 0x100b21, .54).setDepth(2000).setInteractive();
    const caption = label(640, card ? 165 : 253, title, '#ffe2a6', 28);
    view.setPosition(640, 360).setDepth(2100).setScale(scale * .84).setAlpha(0);
    playSe(card ? 'draw' : 'buff');
    if (rewardHoldMs) {
      scene.tweens.add({ targets: view, scale, alpha: 1, duration: Math.min(190, rewardHoldMs), ease: 'Back.easeOut' });
      await wait(rewardHoldMs);
    }
    view.setAlpha(1).setScale(scale);
    caption.destroy();
    if (rewardFlightMs) {
      scene.tweens.add({ targets: shade, alpha: 0, duration: rewardFlightMs });
      await new Promise<void>(resolve => flyCard(scene, view, {
        x: target.x, y: target.y, angle: card ? -9 : 0, scale: endScale,
      }, { duration: rewardFlightMs, arc: card ? 104 : 48,
        onStart: card ? () => playSe('discard') : undefined, onComplete: resolve }));
    }
    view.destroy();
    shade.destroy();
    target.setAlpha(1);
    pulse(target);
  };
  for (const [i,id] of change.cards.entries()) {
    const target = scene.add.container().setDepth(2050);
    const count = deckButton(target, change.deck + i);
    const view = createPilePreview(scene, CARD_DEFINITIONS[id], 640, 360, 1,
      text => localizeGameText(text, undefined, undefined, hud.context().consumptionBonus));
    await present(view, ja ? 'カード獲得' : 'Card acquired', 1.34, target, .14, true);
    count.setText((ja ? 'デッキ' : 'Deck') + '  ' + (change.deck + i + 1));
    await wait(250);
    target.destroy();
  }
  for (const id of change.relics) {
    const target = hud.relicIcons.get(id);
    if (!target) continue;
    const def = RELIC_DEFINITIONS[id];
    const {group} = createDataIcon(scene, 'Relic', id, def, 96, {interactive:false, counter:def.counter});
    await present(group, (ja ? 'レリック獲得　' : 'Relic acquired   ') + localizeGameText(def.name),
      1, target, RELIC_HUD_LAYOUT.iconSize / 96, false);
    setRelicIconGlowPulse(target, 1);
    await wait(250);
    setRelicIconGlowPulse(target, 0);
  }
}
