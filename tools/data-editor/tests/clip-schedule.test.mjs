import assert from 'node:assert/strict';
import test from 'node:test';
import { soundClips,playClips } from '../public/sound-library.js';

test('card sounds use the animation clock for delays, pause, seek and replay speed',async t=>{
    const starts=[],stops=[];
    t.mock.method(globalThis,'fetch',async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(1)}));
    globalThis.AudioContext=class {
        currentTime=10;
        decodeAudioData(){return {duration:.2};}
        resume(){}
        createGain(){return {gain:{},connect(){}};}
        createBufferSource(){
            return {playbackRate:{},connect:n=>n,start(...args){starts.push(args);},stop(){stops.push(this);}};
        }
    };
    t.after(()=>delete globalThis.AudioContext);
    const node={kind:'object',entries:[{key:'draw',node:{kind:'string',value:'test'}}]};
    const [draw]=await soundClips(['draw'],{declarations:[{name:'SE_FILES',node},{name:'SE_MIX',node:{kind:'object',entries:[]}}]});
    const clips=[draw,{...draw,delayMs:300}];
    const stop=playClips(clips,100,.5);
    assert.deepEqual(starts,[[10,.1,.1],[10.4,0,.2]]);
    stop();
    assert.equal(stops.length,2);
    playClips(clips,400);
    assert.deepEqual(starts.slice(2),[[10,.1,.1]]);
});
