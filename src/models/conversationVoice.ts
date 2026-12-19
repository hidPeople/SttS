import type { ConversationVoiceClip, ConversationVoiceRange } from '../data/conversations';

type Range = { start:number; end:number; climax?: {start:number; end:number} };
type Index = Record<string, Record<ConversationVoiceClip['kind'], readonly Range[]>>;
export interface VoiceCue {
  at:number;
  index:number;
  range:ConversationVoiceRange;
  ending?:ConversationVoiceRange;
  duration:number;
}

// Resolve the approved boundaries again, never silently substitute a different take.
export function conversationVoicePlan(clips:readonly ConversationVoiceClip[] = [], index:Index) {
  const result: VoiceCue[] = [];
  const find = (range:ConversationVoiceRange, kind:ConversationVoiceClip['kind']) =>
    index[range.file]?.[kind]?.find(r => r.start===range.start && r.end===range.end);
  clips.forEach((clip,i)=>{
    const found=find(clip,clip.kind);
    if(!found || (clip.coreOnly && !found.climax)) return;
    const {start,end}=clip.coreOnly ? found.climax! : found;
    const ending=clip.kind==='peaks' && clip.ending && find(clip.ending,'ends') ? clip.ending : undefined;
    const duration=end-start+(ending ? ending.end-ending.start : 0);
    result.push({index:i,at:Math.max(0,clip.delayMs??0),range:{file:clip.file,start,end},ending,duration});
  });
  return result.sort((a,b)=>a.at-b.at);
}

export function voiceAt(cues:readonly VoiceCue[], ms:number) {
  for(let i=cues.length-1;i>=0;i--) {
    const cue=cues[i];
    if(ms<cue.at)continue;
    const offset=ms-cue.at;
    if(offset>=cue.duration)return;
    const length=cue.range.end-cue.range.start;
    if(cue.ending && offset>=length)return { cue,range:cue.ending,offset:offset-length };
    return {cue,range:cue.range,offset,ending:cue.ending};
  }
}
