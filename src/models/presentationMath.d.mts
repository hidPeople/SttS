import type { PortraitMark } from './portraitOverlay';
import type { PortraitOverlayRule, PORTRAIT_OVERLAY_STYLE } from '../data/epPresentation';
import type { NOVEL_AUTO } from '../data/conversationAppearance';
import type { END_TURN_PROMPT, CARD_INSPECTION, PLAYER_PORTRAIT_FLASH } from '../data/ui';
type XY = { x: number; y: number };
type Flight = XY & { scale:number; angle:number };
export function flightPose(start:Flight,end:Flight,arc:number,t:number):Flight;
export function portraitStamp(mark:PortraitMark,rule:PortraitOverlayRule,style:typeof PORTRAIT_OVERLAY_STYLE,height:number,art:Pick<HTMLImageElement,'naturalWidth'|'naturalHeight'>,a:XY,b:XY): XY & {stampW:number;stampH:number};
export function repeatVolume(mix:{gapMs?:number;repeatGain?:number}|undefined,elapsed:number):number|undefined;
export function autoWait(text:string,c:typeof NOVEL_AUTO):number;
export function holdProgress(t:number,c:typeof CARD_INSPECTION):number;
export function promptBrightness(t:number,c:typeof END_TURN_PROMPT):number;
export function tintMs(c:typeof PLAYER_PORTRAIT_FLASH,cycle:number):number;

import type { SpriteEffectDefinition } from './types';
export function spriteCount(effect:SpriteEffectDefinition,amount:number,explicitCount?:number):number;
export function spriteTravel(motion:NonNullable<SpriteEffectDefinition['motion']>,width:number,angle:number,scale?:number):XY;
