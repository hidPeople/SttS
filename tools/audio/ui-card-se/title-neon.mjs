// node tools/audio/ui-card-se/title-neon.mjs
import assert from 'node:assert/strict';
import {accessSync,readFileSync,writeFileSync} from 'node:fs';
import ts from 'typescript';
import {renderNeon,takes} from './titleNeonSound.mjs';

const file = relative => new URL(relative,import.meta.url);
const read = path => readFileSync(file(path),'utf8').replaceAll('\r\n','\n');
const destination=file('../../../docs/outputs/title-neon.html');
// From docs/outputs the relative paths to assets match those in src/ui.
const motion=ts.transpileModule(read('../../../src/ui/titleLogo.ts'),{
  compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}
}).outputText.replaceAll('import.meta.url','document.baseURI');
const logo=new Function('exports','document',motion+';return exports;')({},{baseURI:destination.href});
const code=[
  'const logo=(()=>{const exports={};',motion,'return exports;})();',
  'const takes='+JSON.stringify(takes)+';',renderNeon.toString()
].join('\n');
const html=read('./title-neon.html').replace('/*SOURCE*/',()=>code);
new Function(html.split('<script>')[1].split('</script>')[0]);
for(const [,asset] of html.matchAll(/['"](\.\.\/\.\.\/assets\/[^'"]+)['"]/g)) {
  accessSync(new URL(asset,destination));
}
const beats=logo.TITLE_BEATS;
const signals=new Set();
for(const [id] of takes){
  const pcm=renderNeon(id,beats);
  const peak=wave=>wave.reduce((p,x)=>Math.max(p,Math.abs(x)),0);
  const starts=beats.map(ms=>peak(pcm.subarray(Math.round(ms*44.1),Math.round((ms+20)*44.1))));
  assert(starts.every(x=>x>.05),id+' missing onset');
  assert(peak(pcm)<.73 && peak(pcm.subarray(-441))<.0001,id+' clipped peak or tail');
  for(const spark of [0,1.8])for(const glass of [0,1.8]){
    const adjusted=renderNeon(id,beats,44100,spark,glass);
    assert(peak(adjusted)<.73 && peak(adjusted.subarray(-441))<.0001,id+' mixer overflow');
    if(!glass)assert(peak(adjusted.subarray(Math.round((beats.at(-1)+500)*44.1)))<.001);
  }
  signals.add(Buffer.from(pcm.buffer,0,4096).toString('base64'));
  console.log(id,'onsets',starts.map(v=>v.toFixed(3)).join(' '),'peak',peak(pcm).toFixed(3));
}
assert.equal(signals.size,takes.length);
writeFileSync(destination,html);

