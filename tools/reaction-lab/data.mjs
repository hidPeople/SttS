import fs from 'node:fs';
import ts from 'typescript';
import {createHash} from 'node:crypto';

const eventNames = {PlayerOrgasmFatalQuote:'初回絶頂',PlayerEpDamageQuote:'被快感',PlayerOrgasmFirstQuote:'初回絶頂',PlayerOrgasmRepeatQuote:'連続絶頂'};
const fatalRoles={DesperateToCum:'craving',MultipleOrgasmsTorture:'torture',OrgasmsHell:'hell'};
const shapes = ['normal','sharp','twitch','double','loose','waist','lean'];
const headings = ['現状維持','叫び Lv1 鋭角','叫び Lv2 ひきつり','叫び Lv3 二重の角','ふにゃ Lv1 緩み','ふにゃ Lv2 くびれ','ふにゃ Lv3 片寄り'];
export const here = new URL('../../',import.meta.url);
export const read = path => fs.readFileSync(new URL(path,here),'utf8');
// Import layout constants without booting user settings or Phaser.
export const layoutConstants={name:'layout-constants',setup(ctx){
  for(const [filter,file,key] of [
    [/[\\/]data[\\/]player\.ts$/,'src/data/player.ts','PLAYER_PORTRAIT'],
    [/[\\/]ui[\\/]cardPresentation\.ts$/,'src/ui/cardPresentation.ts','CARD_HEIGHT'],
  ])ctx.onLoad({filter},()=>({
    loader:'ts',contents:read(file).split('\n').filter(s=>s.startsWith('export const '+key+' ')||
      (key==='CARD_HEIGHT'&&s.startsWith('export const CARD_WIDTH '))).join('\n')
  }));
}};
const parse=(file,sources={})=>ts.createSourceFile(file,sources["src/data/"+file]??read('src/data/'+file),ts.ScriptTarget.Latest,true);
const prop=(obj,key)=>obj?.properties?.find(p=>p.name?.text===key)?.initializer;
const definition=(source,key)=>source.statements.flatMap(s=>s.declarationList?.declarations??[]).find(d=>d.name.text===key).initializer;
const lineOf=node=>node.getSourceFile().getLineAndCharacterOfPosition(node.getStart()).line+1;
const ja=node=>node?.arguments?.[1]?.text??prop(node,'ja')?.text;
// The editor may preview unsaved geometry, but draft TypeScript must never execute.
export function reactionAppearance(sources){
  const source=parse('reactions.ts',sources);
  function literal(node){
    if(ts.isAsExpression(node)||ts.isParenthesizedExpression(node)||ts.isSatisfiesExpression(node))return literal(node.expression);
    if(ts.isStringLiteralLike(node))return node.text;
    if(ts.isNumericLiteral(node))return Number(node.text);
    if(node.kind===ts.SyntaxKind.TrueKeyword)return true;
    if(node.kind===ts.SyntaxKind.FalseKeyword)return false;
    if(ts.isPrefixUnaryExpression(node)&&node.operator===ts.SyntaxKind.MinusToken)return -literal(node.operand);
    if(ts.isArrayLiteralExpression(node))return node.elements.map(literal);
    if(ts.isObjectLiteralExpression(node))return Object.fromEntries(node.properties.map(p=>[p.name.text,literal(p.initializer)]));
    throw Error('吹き出し形状の値を読み取れません。'+node.getText(source));
  }
  return ['REACTION_UI','REACTION_SHAPES'].map(k=>'export const '+k+'='+JSON.stringify(literal(definition(source,k)))+';').join('\n');
}
export const stateNames=(sources={})=>Object.fromEntries(definition(parse('playerStates.ts',sources),'PLAYER_STATE_CONDITIONS').properties.map(p=>
  [p.name.text,ja(prop(p.initializer.expression??p.initializer,'name'))]));
function checks(nodes){
  return nodes.map(c=>{
    const [kind,op,opt]=c.arguments;
    const key=prop(opt,'statuses')?.elements.map(x=>x.text)??prop(opt,'status')?.text??prop(opt,'valueKey')?.text??prop(opt,'playerState')?.text;
    const value=prop(opt,'value');
    if(!key||!['status','playerState','flavorValue'].includes(kind.text)||!['has','notHas','eq','gte','lt','lte'].includes(op.text))
      throw Error('Unsupported reaction condition at '+lineOf(c));
    return [kind.text,op.text,key,value?JSON.parse(value.getText()):null];
  });
}

const groupLabels={PlayerOrgasmFatalQuote:'HP0直前',SILENT_REACTION:'HP0後・失神',NO_SPEECH:'発話不可の代替',
  PortraitHeadTouch:'頭タッチ',PortraitBodyTouch:'部位タッチ',PortraitSigilTouch:'淫紋タッチ',
  idle:'放置',portrait:'立ち絵ホバー',blocked:'使用不可',exhaustion:'消耗時',craving:'快楽渇望',remedy:'対処',
  escape:'脱出',focus:'集中',damage:'ダメージ',enemyEp:'敵の快感値',bothEp:'双方の快感値',heldSelf:'我慢値あり',
  selfEp:'自身の快感値',hold:'イキ我慢',utility:'補助',physiology:'生理',charm:'誘惑'};
// Resolve overrides by definition, conditions and text. Adding unrelated lines must not shift the keys.
export function dedicated(sources={}){
  const list=[],seen=new Map(),slots=new Map();
  function add(node,scope,condition,text,bubble,cry='normal',gag=false,requirement=''){
    if(!text||!scope||!bubble)throw Error('Unknown fixed reaction at '+lineOf(node));
    const file=node.getSourceFile().fileName;
    const hash=createHash('sha256').update(JSON.stringify([file,scope,condition,text,gag])).digest('hex').slice(0,20);
    const n=seen.get(hash)??0;
    seen.set(hash,n+1);
    const key=scope+'-'+hash+(n?'-'+n:'');
    const category=groupLabels[scope]??scope;
    const group=JSON.stringify([file,scope,text]),slot=slots.get(group)??0;
    slots.set(group,slot+1);
    list.push({slot,file,scope,category,condition,requirement,id:50000+list.length,row:lineOf(node),text,gag,event:category,state:'一般',fixed:{key,bubble,cry}});
  }
  const reactions=parse('reactions.ts',sources);
  function collect(rule,scope){
    const when=prop(rule,'when')?.elements.map(x=>x.text)??[];
    for(const kind of ['quotes','gagged'])for(const q of prop(rule,kind)?.elements??[]){
      add(q,scope,when.join(' + '),ja(q),prop(rule,'bubble').text,prop(q,'cry')?.text??prop(rule,'cry')?.text,kind==='gagged'||when.includes('Gagged'));
    }
  }
  for(const scope of ['SILENT_REACTION','NO_SPEECH'])collect(definition(reactions,scope),scope);
  for(const table of definition(reactions,'REACTION_TABLES').properties)
    for(const rule of table.initializer.elements)collect(rule,table.name.text);
  for(const file of ['flavorCatalog.ts','cards.ts']){
    function visit(node,scope,conditions){
      if(file!=='cards.ts'&&ts.isPropertyAssignment(node)&&node.name.expression?.name)scope=node.name.expression.name.text;
      if(file==='cards.ts'&&ja(prop(node,'name')))scope='カード固有・'+ja(prop(node,'name'));
      const tests=prop(node,'conditions')?.elements;
      if(tests)conditions=[...conditions,...tests];
      if(prop(node,'bubble')&&prop(node,'text')){
        const condition=conditions.map(c=>c.getText().replace(/\s+/g,' ')).join(' + ');
        const labels={MultipleOrgasmsTorture:'連続アクメ拷問',OrgasmsHell:'イキ地獄',DesperateToCum:'快楽渇望',
          touchCount:'タッチ回数',prologueTouch:'プロローグ',sigilAroused:'淫紋発情'};
        const requirement=conditions.map(c=>{
          const opt=c.arguments?.[2],op=c.arguments?.[1]?.text;
          const value=prop(opt,'value')?.getText();
          const names=prop(opt,'statuses')?.elements.map(x=>x.text)??[prop(opt,'playerState')?.text??prop(opt,'status')?.text??prop(opt,'valueKey')?.text];
          if(!names[0])return c.getText();
          return names.map(n=>labels[n]??n).join(' または ')+(op==='notHas'||value==='false'?' なし':
            value==='true'?' あり':value?' '+value+({lte:'以下',gte:'以上'}[op]??''):'');
        }).join(' ＋ ');
        add(node,scope,condition,ja(prop(node,'text')),prop(node,'bubble').text,prop(node,'cry')?.text,
          conditions.some(c=>prop(c.arguments?.[2],'playerState')?.text==='Gagged'&&c.arguments[1].text==='has'),requirement);
      }
      ts.forEachChild(node,child=>visit(child,scope,conditions));
    }
    visit(parse(file,sources),'',[]);
  }
  return list;
}

// Review headings are labels only. Resolve the old links by event, text and occurrence,
// and reject ambiguous edits instead of relying on an offset in the TypeScript file.
export function dataset(special=dedicated(),sources={},editor=false){
  const approaches=[];
  const source=ts.createSourceFile('flavorCatalog.ts',sources['src/data/flavorCatalog.ts']??read('src/data/flavorCatalog.ts'),ts.ScriptTarget.Latest,true);
  const table=source.statements.flatMap(s=>s.declarationList?.declarations??[]).find(d=>d.name.text==='GLOBAL_FLAVORS').initializer;
  const prop=(obj,key)=>obj.properties.find(p=>p.name.text===key)?.initializer;
  const rows=[];
  const oldText=new Map([
    ['「（19、23……ぅぐ♡……次、次は……29！）」','「（19、23……次、次は……29！）」'],
    ['「（11、13、じゅうごおっ♡……違う、17っ！）」','「（11、13、15……違う、17っ！）」'],
    ['「（23……んっ、次いくつだっけ……！？）」','「（23……え、次いくつだっけ……！？）」'],
    ['「（11、13、17……っ！ 17……あっ♡ 17……！）」','「（11、13、17……17……17……！）」'],
    ['「（19、～～っ！♡ つぎ、21……違う！　もうわかんないっ……！♡）」','「（19、21……違う！　違うってば……！）」'],
    ['「（…ああっ！♡  11、12、…んっ…13……あれ……？）」','「（11、12、13……あれ……？）」'],
    ['「（2、3、5……ダメっ♡♡ もう一回……2、3……！）」','「（2、3、5……もう一回……2、3……！）」'],
    ['「（……いち……に……いっぱい……もうむりぃ♡♡……）」','「（……いち……に……いっぱい……）」'],
    ['「ん……この感じヤバいっ…」','「ん……この感じっ…」'],
    ['「（ん……この感じヤバいっ…）」','「（ん……この感じっ…）」'],
    ['「（膝が…震えて…）」','「んっ……(膝が…震えて…)」'],
    ['「（頭がぼうっとする…）」','「はぁ……(頭がぼうっとする…)」'],
    ['「（もう…力が入らない…）」','「んんぁ～♡ (もう…力が入らない…)」'],
    ['「（体が震える…！）」','「はぁっ♡ (体が震える…！)」'],
  ]);
  for(const entry of table.properties){
    const event=eventNames[entry.name?.expression?.name?.text];
    if(!event)continue;
    for(const group of entry.initializer.elements){
      const conditions=prop(group,'conditions')?.elements??[];
      const opts=new Map(conditions.map(c=>{
        const opt=c.arguments[2],key=['valueKey','status','playerState'].map(k=>prop(opt,k)?.text).find(Boolean);
        return [key,prop(opt,'value')?.getText(source)??true];
      }));
      for(const line of prop(group,'lines').elements){
        const text=prop(line,'text').arguments[1].text;
        const row=source.getLineAndCharacterOfPosition(line.getStart(source)).line+1;
        const ep=event==='被快感',fatal=entry.name.expression.name.text==='PlayerOrgasmFatalQuote';
        const weak=conditions.some(c=>prop(c.arguments[2],'statuses')?.elements.some(e=>e.text==='ExtremeFatigue'));
        const state=fatal?'HP0直前':opts.has('cravingReleased')?'渇望解除':weak?'極限疲労・飢餓':
          opts.has('epInsert')?'挿入':opts.has('epIntruded')?'侵入':
          opts.has('Starvation')?'飢餓':opts.has('ExtremeFatigue')?'極限疲労':opts.has('epHoldCardRoll_countPrimes')?'素数':opts.has('epHoldArmed')?'我慢':'一般';
        const band=opts.has('epSpecialRank')?Number(opts.get('epSpecialRank')):
          ep&&['我慢','素数','一般'].includes(state)?[11,44,88,143,242,484,Infinity].indexOf(Number(opts.get('epDamagePercentOfRange')??Infinity))+1:null;
        const flash=opts.has('flashCount')?Number(opts.get('flashCount')):null;
        if(band===0||Number.isNaN(flash))throw Error('Unknown trigger at '+row);
        // Fatal lines have direct group-level status checks instead of an acting pool.
        const acting=fatal?conditions.flatMap(c=>{
          const opt=c.arguments[2];
          return [prop(opt,'status'),...prop(opt,'statuses')?.elements??[]].map(x=>fatalRoles[x?.text]).filter(Boolean);
        }):prop(line,'acting')?.elements.map(el=>el.text);
        const epOutcome=prop(line,'epOutcome')?.text??(opts.has('epSpecialRank')?(band===4?'below':'peak'):undefined);
        const tests=prop(line,'conditions')?.elements??[];
        const test=k=>tests.find(c=>prop(c.arguments[2],'valueKey')?.text===k);
        const value=c=>prop(c.arguments[2],'value').getText(source);
        const trigger=test('epHoldTriggered');
        const holdTrigger=trigger?value(trigger)==='true':undefined;
        const limited=holdTrigger===false;
        const origin=test('epDamageFromCard')?'カード除外':test('epDamageFromEnemy')?
          (value(test('epDamageFromEnemy'))==='true'?'敵行動のみ':'敵行動以外'):'';
        const range=[1,7];
        for(const c of tests)if(prop(c.arguments[2],'valueKey')?.text==='epRank')range[c.arguments[1].text==='gte'?0:1]=Number(value(c));
        const mouth=[...conditions,...tests].find(c=>prop(c.arguments[2],'playerState')?.text==='Gagged');
        const gag=mouth?.arguments[1].text==='has'||fatal&&text.startsWith('「（');
        // A prior Gagged group for this rank takes precedence over unguarded lines.
        const sharedMouth=(state==='素数'||state==='我慢')&&!mouth&&
          !rows.some(r=>r.group!==group.pos&&r.state===state&&r.band===band&&r.gag);
        const fixed=special.find(x=>x.file==='flavorCatalog.ts'&&x.row===row&&x.text===text)?.fixed;
        const definition={event,text,row,band,flash,state,gag,sharedMouth,limited,holdTrigger,acting,epOutcome,origin,range,fixed,
          group:group.pos,checks:checks(conditions),tests:checks(tests),useRole:!fatal&&!!acting};
        const pre=prop(line,'holdApproach');
        if(pre&&ep){
          const acting=prop(pre,'acting').elements.map(el=>el.text);
          approaches.push({...definition,acting,epOutcome:undefined,outcome:'イキ我慢発動前',
            holdApproach:{acting,fallback:prop(pre,'fallback')?.getText(source)==='true'},useRole:true});
          if(prop(pre,'only')?.getText(source)==='true')continue;
        }
        rows.push(definition);
      }
    }
  }
  // Editor rows follow the live definitions, independent of the historical review.
  if(editor)return rows.concat(approaches).map((r,i)=>({...r,id:i+1}));
  const queue=new Map();
  let label;
  for(const line of read('docs/outputs/reaction-cry-review.md').split('## 参考　被快感と絶頂のログ')[1].split(/\r?\n/)){
    if(line.startsWith('### '))label=shapes[headings.indexOf(line.slice(4).split('（')[0])];
    for(const [,event,id] of line.matchAll(/(初回絶頂|連続絶頂|被快感) \[(\d+)\]/g)){
      const key=event+line.split('|')[1].trim();
      if(!queue.has(key))queue.set(key,[]);
      queue.get(key).push({review:label,id:+id});
    }
  }
  for(const r of rows){
    const list=queue.get(r.event+(oldText.get(r.text)??r.text));
    if(!list?.length){r.id=10000+rows.indexOf(r);continue;}
    if(oldText.has(r.text))r.revised=true;
    if(!list?.length||!list[0].review||list.some(i=>i.review!==list[0].review))throw Error('Review mismatch at '+r.row);
    Object.assign(r,list.sort((a,b)=>a.id-b.id).shift());
  }
  if((rows.filter(r=>r.review).length!==283||new Set(rows.map(r=>r.id)).size!==rows.length||[...queue.values()].some(q=>q.length)))throw Error('Expected 283 reviewed definitions');
  // Keep the original review IDs intact. A reused line has a separate registration for this phase.
  return rows.concat(approaches.map((r,i)=>({...r,id:20000+i})));
}
