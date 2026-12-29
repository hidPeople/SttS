import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import {conversationVoiceCatalog} from '../tools/data-editor/voice-review.mjs';
import {ranges,soundGroup} from '../tools/data-editor/public/conversation-audio.js';

function module(path,deps={}) {
  const exports={};
  const js=ts.transpileModule(fs.readFileSync(path,'utf8'),{compilerOptions:{
    module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022
  }}).outputText;
  new Function('require','exports',js)(id=>deps[id],exports);
  return exports;
}
const logic=module('src/models/conversationVoice.ts');
const peak={file:'a',start:1000,end:3000,kind:'peaks'};
const ending={file:'b',start:200,end:800};
const index={
  a:{starts:[50],peaks:[{...peak,climax:{start:1350,end:2000}}]},
  b:{starts:[100],ends:[ending]}
};
const combo={...peak,coreOnly:true,ending,delayMs:200};
test('selected core and cross-file ending form one cue and a later start permanently supersedes it',()=>{
  const cues=logic.conversationVoicePlan([combo],index);
  assert.equal(cues[0].duration,1250);
  assert.equal(logic.voiceAt(cues,199),undefined);
  assert.equal(logic.voiceAt(cues,200).range.start,1350);
  assert.equal(logic.voiceAt(cues,850).range.file,'b');
  assert.equal(logic.voiceAt(cues,1450),undefined);
  const overlap=logic.conversationVoicePlan([combo,peak],index);
  assert.equal(logic.voiceAt(overlap,200).cue.index,0);
  assert.equal(logic.voiceAt(overlap,1450),undefined);
  assert.deepEqual(logic.conversationVoicePlan([{...peak,start:5}],index),[]);
});
test('same base stays live across pages, active cue survives until replaced, unsounded cues are dropped',()=>{
  const streams=[],active=[];
  class Stream{
    constructor(clip,track,cache,ctx,gain,onStart,onEnd){Object.assign(this,{clip,track,onEnd});streams.push(this);}
    fill(){} stop(){this.stopped=true;}
  }
  const {ConversationVoice}=module('src/platform/conversationVoice.ts',{
    'virtual:voice-index':{default:index},
    '../models/conversationVoice':logic,
    '../models/userSettings':{audioGain:()=>1,USER_SETTINGS:{value:{audio:{}},subscribe:()=>()=>{}}},
    './bgm':{gameAudioContext:()=>({createGain:()=>({gain:{},connect(){},disconnect(){}})})},
    './voiceStream':{VoicePieceCache:class {clear(){}},VoiceStream:Stream,voiceMedia:{a:1,b:2}}
  });
  const v=new ConversationVoice(flag=>active.push(flag));
  v.enter({baseVoice:'a'});
  v.enter({baseVoice:'a',voiceClips:[combo, {...peak,delayMs:500}]});
  v.update(199);
  assert.equal(streams.length,1);
  v.update(1);
  assert.equal(streams[0].stopped,true);
  assert.equal(streams[1].clip.offset,1350);
  assert.equal(streams[1].clip.endingTrack,2);
  v.enter({baseVoice:'b'});v.update(1000);
  assert.equal(streams[1].stopped,undefined);
  assert.equal(streams.length,2);
  streams[1].onEnd();
  assert.equal(streams[2].track,2);
  v.enter({});
  assert.equal(streams[2].stopped,true);
  assert.equal(active.at(-1),false);
  v.enter({voiceClips:[peak]});
  v.enter({voiceClips:[peak,{...ending,kind:'ends'}]});
  assert.equal(streams[3].stopped,true);
  assert.equal(streams[4].track,2);
  streams[3].onEnd();assert.equal(active.at(-1),true);
  v.skip();assert.equal(streams[4].stopped,true);
  v.dispose();
});
test('editor and game agree on every selectable range in the local catalog',async()=>{
  const tracks=await conversationVoiceCatalog(process.cwd());
  const rows=ranges(tracks);
  assert.ok(rows.length>0);
  assert.equal(logic.conversationVoicePlan(rows,tracks).length,rows.length);
  for(const [id,group] of Object.entries({hover:'UI系',draw:'戦闘行動系',strike:'ダメージ系',walk:'その他'}))
    assert.equal(soundGroup(id),group);
});

test('cross-file tail schedules the second track at the exact end of the first',async()=>{
  const {VoiceStream}=module('src/platform/voiceStream.ts',{
    'virtual:voice-media':{pieceMs:4000,leadMs:50,default:{}},'./bgm':{}
  });
  const first={directory:'a',duration:20000},second={directory:'b',duration:10000};
  const scheduled=[],cache={read:async track=>track.directory};
  const ctx={currentTime:5,createBufferSource:()=>({
    connect(){},start(...args){scheduled.push([this.buffer,...args]);}
  })};
  const stream=new VoiceStream({offset:1000,range:peak,ending,endingTrack:second},first,cache,ctx,{},()=>{},assert.ifError);
  await stream.fill();
  assert.deepEqual(scheduled,[['a',5,1,2],['b',7,0.2,0.6]]);
});

test('editor transport preserves same base and active excerpt, cancels future starts and stops on disposal',async()=>{
  const played=[],requests=[];
  class Media {
    pause(){this.paused=true;}
    async play(){this.paused=false;played.push(this);}
  }
  const src=fs.readFileSync('tools/data-editor/public/conversation-audio.js','utf8')
    .replace(/^import .+$/gm,'').replaceAll('export function','function')
    .replace("import('/shared/conversationVoice.js')",'Promise.resolve(planner)');
  const create=new Function('planner','Audio','document','fetch','literal',src+'\nreturn createConversationAudio;')(
    logic,Media,{querySelector:()=>({content:'test'})},
    async url=>{requests.push(url);return {ok:true,arrayBuffer:async()=>new ArrayBuffer(1)};},()=>({}));
  const editor=create({api:async()=>index,readModel:async()=>({declarations:[]}),state:{}});
  const one=await editor.timeline({baseVoice:'a',voiceClips:[combo,{...peak,delayMs:550}]});
  const run=async (page,ms)=>{page.sync(ms,1,assert.fail);await new Promise(resolve=>setImmediate(resolve));};
  await run(one,0);
  const base=played[0];
  assert.equal(base.loop,true);
  one.carry(100);
  const two=await editor.timeline({baseVoice:'a',voiceClips:[combo]});
  await run(two,0);assert.equal(played.length,1);
  await run(two,200);assert.equal(base.paused,true);
  const clip=played.at(-1);
  assert.equal(clip.currentTime,1.35);
  two.carry(300);
  const next=await editor.timeline({baseVoice:'b'});
  await run(next,0);assert.equal(played.at(-1),clip);
  await run(next,550);assert.equal(played.at(-1).currentTime,0.2);
  await run(next,1150);assert.equal(played.at(-1).loop,true);
  assert.equal(requests.length,2);
  editor.dispose();assert.equal(played.at(-1).paused,true);
});

test('base cuts choose only random starts, count stop-only boundaries and wrap only where configured',()=>{
  const track={starts:[200,850],stops:[200,700,850],duration:1000};
  assert.deepEqual(logic.baseCut(track,1,()=>0),{start:200,end:700});
  assert.deepEqual(logic.baseCut(track,1,()=>.9),{start:850,end:1200});
  assert.deepEqual(logic.baseCut(track,4,()=>.9),{start:850,end:2200});
  assert.deepEqual(logic.baseCut({...track,stops:[0,...track.stops]},1,()=>.9),{start:850,end:1000});
  assert.equal(logic.baseCut(track,0),undefined);
  const [cue]=logic.conversationVoicePlan([{kind:'base',file:'a',count:3,delayMs:400}],{a:track});
  assert.equal(cue.at,400);assert.equal(cue.duration,1000);
});
test('finite base excerpt streams through the file boundary exactly once and completes',async()=>{
  const {VoiceStream}=module('src/platform/voiceStream.ts',{
    'virtual:voice-media':{pieceMs:4000,leadMs:50,default:{}},'./bgm':{}
  });
  const starts=[],nodes=[];
  const ctx={currentTime:0,createBufferSource(){const node={connect(){},disconnect(){},start(...args){starts.push(args);}};nodes.push(node);return node;}};
  let ended=0;
  const stream=new VoiceStream({offset:850,lengthMs:350},{duration:1000},{read:async()=>({})},ctx,{},()=>{},()=>ended++);
  await stream.fill();
  assert.deepEqual(starts,[[0,.85,.15],[.15,0,.2]]);
  nodes.forEach(n=>n.onended());assert.equal(ended,1);
});
