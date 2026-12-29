import { buildVoiceIndex } from '../../scripts/voice-index.mjs';
import fs from 'node:fs';
import path from 'node:path';

export function validateEventModels(root, conversations, battles, sprites, statuses) {
  const issues = [];
  let voices;
  const read=name=>JSON.parse(fs.readFileSync(path.join(root,'src/data',name+'.json'),'utf8'));
  const entries = (model, name) => model.declarations.find(d => d.name === name)?.node.entries ?? [];
  const add = (model, node, message) => issues.push({ file: model.file, line: model.source.slice(0, node.start).split('\n').length, code: 'CONFIG', message });
  const fields = node => Object.fromEntries((node.entries ?? []).map(e => [e.key, e.node]));
  const pages = entries(conversations, 'CONVERSATIONS'), ids = new Set(pages.map(e => e.key));
  const files = fs.readdirSync(path.join(root, 'assets/image/character')).filter(f => /^.+_.+_[1-9]\d*\.png$/.test(f));
  const portraits = new Set(files.flatMap(f => [f, f.slice(0, -4)]));
  for (const entry of entries(sprites, 'CHARACTER_PORTRAITS')) if (entry.key) { portraits.add(entry.key); portraits.add(entry.key + '.png'); }
  for (const event of pages) {
    if (event.node.kind === 'array' && !event.node.items.length) add(conversations, event.node, `${event.key}: 会話ページを1件以上追加してください。`);
    for (const page of event.node.items ?? []) {
      const p = fields(page);
      if (p.showWhen) {
        const condition = fields(p.showWhen);
        for (const key of ['minBattleTurn', 'maxBattleTurn']) {
          const value = condition[key];
          if (value?.kind === 'number' && (!Number.isInteger(value.value) || value.value < 0)) add(conversations, value, `showWhen.${key}は0以上の整数（戦闘ターン数）で指定してください。`);
        }
        if (condition.minBattleTurn?.kind === 'number' && condition.maxBattleTurn?.kind === 'number'
          && condition.minBattleTurn.value > condition.maxBattleTurn.value) add(conversations, p.showWhen, 'showWhenのminBattleTurnはmaxBattleTurn以下にしてください。');
      }
      if (p.backgroundTransition) {
        const config = fields(p.backgroundTransition);
        for (const [key, max] of [['originX', 1], ['originY', 1], ['feather', 0.9], ['duration', Infinity], ['delayMs', Infinity], ['textDelayMs', Infinity], ['shakeStartMs', Infinity], ['shakeDurationMs', Infinity]]) {
          const value = config[key];
          if (value?.kind === 'number' && (value.value < 0 || value.value > max)) add(conversations, value, `backgroundTransition.${key}は0以上${max === Infinity ? '' : max + '以下'}で指定してください。`);
        }
      }
      for (const group of ['heartbeat','pageMotion','pageFlash']) {
        for(const {key,node} of p[group]?.entries??[]) {
          if(node.kind!=='number')continue;
          const min=key==='cycleMs'||key==='zoom'||(key==='count'&&group==='pageFlash')?1:0;
          if(node.value<min || ((key.endsWith('Ms')||key==='count')&&!Number.isInteger(node.value)))
            add(conversations,node,group+'.'+key+'は'+min+'以上'+(key.endsWith('Ms')||key==='count'?'の整数':'')+'で指定してください。');
        }
      }
      if(p.baseVoice || p.voiceClips) {
        voices??=buildVoiceIndex(read('voiceSilence'),read('voiceReview'));
        if(p.baseVoice && !voices[p.baseVoice.value]?.starts?.length)
          add(conversations,p.baseVoice,'ベースボイスに使用できる音源・開始点がありません。');
        const find=(v,kind)=>{
          const list=voices[v.file?.value]?.[kind];
          return Array.isArray(list) && list.find(r=>r.start===v.start?.value && r.end===v.end?.value);
        };
        for(const clip of p.voiceClips?.items??[]){
          const v=fields(clip), kind=v.kind?.value, r=find(v,kind);
          if(kind==='base'){
            if(!voices[v.file?.value]?.starts?.length)add(conversations,clip,'ランダム開始点のある音源を選んでください。');
            if(!Number.isSafeInteger(v.count?.value)||v.count.value<1)add(conversations,clip,'切り出す区間数は1以上の整数で指定してください。');
          } else if(!r)add(conversations,clip,'ボイス試聴の登録区間と一致しません。音源・種類・開始終了位置を再選択してください。');
          if(v.delayMs && (!Number.isInteger(v.delayMs.value)||v.delayMs.value<0))
            add(conversations,v.delayMs,'区間の開始時刻は0以上の整数（ms）で指定してください。');
          if(v.coreOnly?.value && !r?.climax)add(conversations,v.coreOnly,'本絶頂区間の登録が必要です。');
          if(v.ending && (kind!=='peaks'||!find(fields(v.ending),'ends')))
            add(conversations,v.ending,'絶頂区間に続ける登録済みの絶頂終了区間を選んでください。');
        }
      }
      for(const item of p.se?.items??[]){
        const delay=fields(item).delayMs;
        if(delay && (!Number.isSafeInteger(delay.value)||delay.value<0))
          add(conversations,delay,'効果音の開始時刻は0以上の整数（ms）で指定してください。');
      }
      if (p.seDurationMs) {
        if (!p.se?.items?.length) add(conversations, p.seDurationMs, 'seDurationMsには効果音（se）が必要です。');
        if (p.seDurationMs.kind === 'number' && (!Number.isInteger(p.seDurationMs.value) || p.seDurationMs.value < 1))
          add(conversations, p.seDurationMs, 'seDurationMsは1以上の整数（ms）で指定してください。');
      }
      for (const { key,node } of p.smogSettings?.entries ?? []) {
        if (node.kind !== 'number') continue;
        if (key.endsWith('Ms') && (!Number.isInteger(node.value) || node.value < 0))
          add(conversations,node,'煙の時間は0以上の整数（ms）で指定してください。');
        if (key === 'scale' && node.value <= 0) add(conversations,node,'煙の倍率は0より大きくしてください。');
      }
      if (p.backgroundDimDelayMs && (!Number.isSafeInteger(p.backgroundDimDelayMs.value)||p.backgroundDimDelayMs.value<0))
        add(conversations,p.backgroundDimDelayMs,'backgroundDimDelayMsは0以上の整数（ms）で指定してください。');
      if (p.backgroundDim?.kind === 'number' && (p.backgroundDim.value < 0 || p.backgroundDim.value > 1)) add(conversations, p.backgroundDim, 'backgroundDimは0以上1以下で指定してください。');
      if (p.portrait?.kind === 'string' && p.portrait.value && !portraits.has(p.portrait.value)) add(conversations, p.portrait, `${event.key}: 立ち絵の命名形式と画像ファイルを確認してください: ${p.portrait.value}`);
      if (p.background?.kind === 'string' && p.background.value) {
        const imageRoot = path.resolve(root, 'assets/image'), file = path.resolve(imageRoot, p.background.value);
        if (!file.startsWith(imageRoot + path.sep) || !/\.(png|webp|jpe?g)$/i.test(file) || !fs.existsSync(file)) add(conversations, p.background, `${event.key}: assets/image内に背景画像がありません: ${p.background.value}`);
      }
    }
  }
  for (const entry of entries(conversations, 'DEFEAT_CONVERSATIONS')) if (entry.node.kind === 'string' && !ids.has(entry.node.value)) add(conversations, entry.node, `敗北会話IDが未登録です: ${entry.node.value}`);
  const defeatEnemies = new Set();
  const defaultDefeat = entries(conversations, 'DEFEAT_CONVERSATIONS').find(entry => entry.key === 'default')?.node.value;
  const statusDefinitions = new Map((statuses ? entries(statuses, 'STATUS_DESCRIPTIONS') : []).map(({ key, node }) =>
    [key, fields(node.args?.[0] ?? node)]));
  for (const entry of entries(conversations, 'CONVERSATION_EVENTS')) {
    const metadata = fields(entry.node);
    if (metadata.defeatFlavor && !metadata.defeatStatuses?.items?.length) {
      add(conversations, metadata.defeatFlavor, 'defeatFlavorを表示するにはdefeatStatusesを1件以上設定してください。');
    }
    if (metadata.defeatStatuses && (metadata.category?.value !== 'normal'
        || !(metadata.defeatEnemyId || metadata.defeatWhen || entry.key === defaultDefeat))) {
      add(conversations, metadata.defeatStatuses, 'defeatStatusesは通常の敗北イベントに指定してください。');
    }
    for (const status of metadata.defeatStatuses?.items ?? []) {
      const { effect, stacks, defeatMark } = fields(status);
      if (!Number.isInteger(stacks?.value) || stacks.value < 1) add(conversations, status, 'defeatStatusesのstacksは正の整数です。');
      if (/^[ABCVM]SensitivityLv\d+$/.test(effect?.value) && (!effect.value.endsWith('Lv1') || stacks?.value !== 1)) {
        add(conversations, status, '敗北刻印は対象部位のSensitivityLv1をstacks=1で指定してください。');
      }
      if (defeatMark?.value === true && (stacks?.value !== 1 || !/^(?:[ABCVM]SensitivityLv1|Horny)$/.test(effect?.value))) {
        add(conversations, status, '敗北刻印には感度Lv1またはHornyをstacks=1で指定してください。');
      }
      const def = statusDefinitions.get(effect?.value);
      if (def && (def.remain?.value !== 1 || !def.allowedOwners?.items?.some(owner => owner.value === 'player'))) {
        add(conversations, status, 'defeatStatusesはremainが1のプレイヤー用状態を指定してください。');
      }
    }
    const thumbnail = metadata.thumbnail?.value;
    if (thumbnail && (!/^(event|background)\/[^/\\]+\.png$/i.test(thumbnail) || !fs.existsSync(path.join(root, 'assets/image', thumbnail)))) {
      add(conversations, metadata.thumbnail, `${entry.key}: event/またはbackground/直下にあるPNGを指定してください: ${thumbnail}`);
    }
    if (metadata.defeatWhen || metadata.defeatEnemyId) {
      if (metadata.category?.value !== 'normal') add(conversations, entry.node, '敵別・特殊敗北イベントのcategoryはnormalを指定してください。');
      if (metadata.defeatWhen && metadata.defeatEnemyId) add(conversations, entry.node, 'defeatWhenとdefeatEnemyIdはどちらか一方を指定してください。');
      if (metadata.defeatEnemyId?.kind === 'string') {
        const enemyId = metadata.defeatEnemyId.value;
        if (defeatEnemies.has(enemyId)) add(conversations, metadata.defeatEnemyId, `敵別敗北会話が重複しています: ${enemyId}`);
        defeatEnemies.add(enemyId);
      }
    }
    if (!ids.has(entry.key)) add(conversations, entry.node, `イベント一覧の会話IDが未登録です: ${entry.key}`);
    if (metadata.category?.kind === 'string' && !['prologue', 'normal'].includes(metadata.category.value)) {
      add(conversations, metadata.category, `イベント区分はprologueまたはnormalです: ${metadata.category.value}`);
    }
  }
  for (const entry of entries(battles, 'EVENT_BATTLES')) {
    const b = fields(entry.node);
    for (const key of ['introConversationId', 'battleStartConversationId', 'victoryConversationId']) {
      if (b[key]?.kind === 'string' && !ids.has(b[key].value)) add(battles, b[key], `会話IDが未登録です: ${b[key].value}`);
    }
    for (const rule of b.defeatConversations?.items ?? []) {
      const r = fields(rule);
      if (r.conversationId?.kind === 'string' && !ids.has(r.conversationId.value)) add(battles, r.conversationId, `会話IDが未登録です: ${r.conversationId.value}`);
    }
    if (b.initialHp?.kind === 'number' && b.initialHp.value <= 0) add(battles, b.initialHp, 'initialHpは正の数値を指定してください。');
    for (const key of ['deckIds', 'enemyIds']) if (b[key]?.kind === 'array' && !b[key].items.length) add(battles, b[key], `${key}は1件以上必要です。`);
    if (b.enemyIds?.items?.length > 3) add(battles, b.enemyIds, 'enemyIdsに指定できる敵は最大3体です。');
    for (const event of b.beforeDrawEvents?.items ?? []) {
      const e = fields(event);
      if (e.turn?.kind === 'number' && (!Number.isInteger(e.turn.value) || e.turn.value < 1)) add(battles, e.turn, 'turnは1以上の整数を指定してください。');
      if (e.conversationId?.kind === 'string' && !ids.has(e.conversationId.value)) add(battles, e.conversationId, `会話IDが未登録です: ${e.conversationId.value}`);
    }
  }
  return issues;
}
