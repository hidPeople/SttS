import cues from 'virtual:voice-index';
import type { ConversationPage } from '../data/conversations';
import { conversationVoicePlan, voiceAt, type VoiceCue } from '../models/conversationVoice';
import { audioGain, USER_SETTINGS } from '../models/userSettings';
import { gameAudioContext } from './bgm';
import { voiceMedia, VoicePieceCache, VoiceStream } from './voiceStream';

/** The page owns future starts. The conversation owns the currently playing voice. */
export class ConversationVoice {
  private readonly cache = new VoicePieceCache();
  private gain?: GainNode;
  private stream?: VoiceStream;
  private base?: string;
  private foreground=false;
  private pending:VoiceCue[]=[];
  private elapsed=0;
  private readonly unsubscribe=USER_SETTINGS.subscribe(()=>{
    if(this.gain)this.gain.gain.value=audioGain(USER_SETTINGS.value.audio,'voice');
  });
  constructor(private readonly active:(playing:boolean)=>void) {}

  enter(page:ConversationPage) {
    const next=page.baseVoice;
    if(!this.foreground && this.base!==next)this.stop();
    this.base=next;
    this.pending=conversationVoicePlan(page.voiceClips,cues);
    this.elapsed=0;
    this.update(0);
    this.resume();
  }
  update(delta:number) {
    if(!this.pending.length)return;
    this.elapsed+=delta;
    let cue:VoiceCue|undefined;
    while(this.pending.length && this.pending[0].at<=this.elapsed)cue=this.pending.shift();
    if(!cue)return;
    const part=voiceAt([cue],this.elapsed);
    this.stop();
    if(part && voiceMedia[part.range.file]){
      this.start(part.range.file,{offset:part.range.start+part.offset,
        range:part.cue.loop?undefined:part.range,lengthMs:part.cue.loop?part.cue.duration-part.offset:undefined,
        ending:part.ending,endingTrack:part.ending && voiceMedia[part.ending.file]});
    } else this.resume();
  }
  private resume() {
    if(this.stream)return;
    const file=this.base;
    const starts=file ? cues[file]?.starts : undefined;
    if(!file || !starts?.length || !voiceMedia[file]){this.active(false);return;}
    this.start(file,{offset:starts[Math.floor(Math.random()*starts.length)]});
  }
  private start(file:string, clip:ConstructorParameters<typeof VoiceStream>[0]) {
    const ctx=gameAudioContext();
    if(!this.gain){
      this.gain=ctx.createGain();
      this.gain.gain.value=audioGain(USER_SETTINGS.value.audio,'voice');
      this.gain.connect(ctx.destination);
    }
    this.foreground=!!(clip.range||clip.lengthMs);
    const stream=new VoiceStream(clip,voiceMedia[file],this.cache,ctx,this.gain,()=>{},error=>{
      if(this.stream!==stream)return;
      if(error)console.warn('Conversation voice playback failed',file,error);
      this.stop();
      if(clip.range||clip.lengthMs)this.resume();
      else this.active(false);
    });
    this.stream=stream;
    this.active(true);
    void stream.fill();
  }
  private stop(){
    this.stream?.stop();
    this.stream=undefined;
    this.foreground=false;
  }
  skip(){
    this.pending=[];
    this.base=undefined;
    this.stop();
    this.active(false);
  }
  dispose(){
    this.skip();
    this.unsubscribe();
    this.gain?.disconnect();
    this.cache.clear();
  }
}
