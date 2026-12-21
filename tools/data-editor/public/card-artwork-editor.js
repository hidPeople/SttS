import {previewDraft,samePreviewValue} from './editor-session.js';
import {draftBadge} from './draft-badge.js';
import { literal } from './sprite-values.js';
import { bindVisualRange, syncVisualRange } from './visual-range.js';
import { bindStepButton } from './step-button.js';
import { artworkNumberKeys, artworkStep, stepArtworkValue, validateArtworkValues, flipArtworkValues, dragArtworkValues } from './card-artwork-edit.js';
import { drawCardFrame, drawCardArtwork } from '/shared/cardArtworkCanvas.js';
import { cardArtworkPlacement } from '/shared/cardArtworkGeometry.js';
import { cardArtworkSlot, cardArtworkCandidates } from '/shared/cardArtworkVariants.js';

const el = (tag, text) => { const node = document.createElement(tag); if (text !== undefined) node.textContent = text; return node; };
const css = n => '#' + n.toString(16).padStart(6, '0');
const selectedSlots = new Map();
export const artworkPosition=id=>selectedSlots.get(id)??'normal';
export function createCardArtworkEditor({ position,changedPage=()=>{},cardId, node, catalog, api, registerPreview, prepare, discard, pending, refresh, report, goToSource }) {
  const readOnly = node.kind === 'string';
  const panel = el('div'); panel.className = 'preview card-artwork-editor';
  panel.append(el('h3', 'カード画像の配置'));
  const hint = el('p', readOnly ? '参照元の画像・配置を表示します。配置を変える場合は下の参照元リンクから編集してください。' : '左のつまみでサイズ、下のつまみで回転、画像のドラッグで位置を調整できます。数値欄の空欄は自動値。上部の適用ボタンでも、このカードの全区分の調整をまとめて保存します。'); hint.className = 'hint'; panel.append(hint);
  // History is recorded before the preview request completes.
  if(position)selectedSlots.set(cardId,position);
  let selected = 'normal';
  const choices = new Set(['normal', ...(node.entries ?? []).map(e => e.key).filter(Boolean), ...(catalog.refs.battles ?? []).map(b => b.key)]);
  const strip = el('div'); strip.className = 'artwork-slots'; strip.dataset.wheelStrip = '';
  strip.setAttribute('role','group'); strip.setAttribute('aria-label','カード画像の戦闘区分・部位');
  panel.append(strip);
  function showSlots() {
    const b = [...strip.children].find(item => item.value === selected);
    for (const item of strip.children) {
      item.classList.toggle('primary', item === b);
      item.setAttribute('aria-pressed', String(item === b));
      item.classList.toggle('pending',edits.has(item.value));
    }
    if (b && (b.offsetLeft < strip.scrollLeft || b.offsetLeft + b.offsetWidth > strip.scrollLeft + strip.clientWidth))
      strip.scrollLeft = b.offsetLeft - (strip.clientWidth - b.offsetWidth) / 2;
  }
  const info = el('p'); info.className = 'hint'; panel.append(info);
  const stage = el('div'); stage.className = 'card-artwork-stage';
  const size = el('input'); size.type = 'range'; size.min = '0.001'; size.max = '2'; size.step = '0.001';
  size.className = 'card-artwork-size-slider'; size.setAttribute('aria-label', 'カード画像の倍率'); size.title = '上下につまみを動かして画像サイズを調整';
  const canvas = el('canvas'); canvas.style.touchAction = 'none'; canvas.style.cursor = 'grab';
  stage.append(size, canvas); panel.append(stage);
  const rotationLabel = el('label', '回転（度）'); rotationLabel.className = 'card-artwork-rotation';
  const rotation = el('input'); rotation.type = 'range'; rotation.min = '-180'; rotation.max = '180'; rotation.step = '0.1'; rotation.setAttribute('aria-label', 'カード画像の回転つまみ');
  const rotationValue = el('output'); rotationLabel.append(rotation, rotationValue); panel.append(rotationLabel);
  const reference = el('p'); reference.className = 'hint'; reference.hidden = !readOnly; panel.append(reference);
  if (readOnly) canvas.style.cursor = 'default';
  const controls = el('div'); controls.className = 'controls'; panel.append(controls);
  const captions = { focusX: '中心に合わせる画像X', focusY: '中心に合わせる画像Y', scale: '倍率', offsetX: '左右位置', offsetY: '上下位置', rotation: '回転（度）', edgeFade: '端のぼかし（px）' };
  const inputs = new Map(), edits = new Map(pending);
  const modeLabel = el('label', '画像の端の処理'), mode = el('select');
  mode.disabled = readOnly;
  mode.append(new Option('縮小ぼかし', 'shrink'), new Option('拡散ぼかし', 'diffuse'));
  mode.onchange = () => {
    if (mode.value === 'shrink') delete values.edgeMode;
    else values.edgeMode = mode.value;
    changed();
  };
  modeLabel.append(mode); controls.append(modeLabel);
  const modeHint = el('p'); modeHint.className = 'hint'; panel.append(modeHint);
  let defaults = {};
  let config, values = {}, image, imageVersion = 0, overlays = true, drag;
  // Snapshot once per slot selection. Dragging only compares the edited fields.
  let initial = {};
  function changed() {
    const wasPending=edits.has(selected);
    if(samePreviewValue(initial,values))edits.delete(selected);
    else edits.set(selected,{...values});
    if(wasPending!==edits.has(selected)){syncDraft?.();showSlots();}
    draw();
  }
  function sync() { mode.value = values.edgeMode ?? 'shrink'; for (const [key, input] of inputs) input.value = values[key] ?? ''; flip.checked = !!values.flipX; }
  for (const key of artworkNumberKeys) {
    const label = el('label', captions[key]), input = el('input'); input.type = 'number'; input.step = String(artworkStep(key)); input.placeholder = '自動'; input.setAttribute('aria-label', `card artwork ${key}`);
    input.disabled = readOnly;
    if (key === 'scale') input.min = '0.001'; if (key === 'edgeFade') input.min = '0';
    input.oninput = () => { if (input.validity.badInput) return; if (input.value === '') delete values[key]; else values[key] = Number(input.value); changed(); };
    const step = direction => {
      const current = values[key] ?? defaults[key];
      if (readOnly || !Number.isFinite(current)) return;
      const next = stepArtworkValue(key, current, direction);
      if (next === current) return;
      values[key] = next;
      input.value = String(next);
      changed();
    };
    input.onkeydown = e => {
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
      e.preventDefault();
      step(e.key === 'ArrowUp' ? 1 : -1);
    };
    const field = el('div'), row = el('div');
    row.className = 'artwork-number';
    label.append(input); row.append(label);
    for (const dir of [1, -1]) {
      const button = el('button', dir > 0 ? '▲' : '▼');
      button.type = 'button'; button.disabled = readOnly;
      button.title = captions[key] + (dir > 0 ? 'を増やす' : 'を減らす') + '（長押しで加速）';
      button.setAttribute('aria-label', button.title);
      bindStepButton(button, () => step(dir)); row.append(button);
    }
    field.append(row); controls.append(field); inputs.set(key, input);
    if (key !== 'scale' && key !== 'rotation') bindVisualRange(input,field,key,{
      group:'CARD_ARTWORK',title:captions[key],automatic:()=>defaults[key],
      dynamic:key.startsWith('focus'), min:key.startsWith('focus') ? 0 : undefined,
      get max(){ return key==='focusX' ? image?.naturalWidth : key==='focusY' ? image?.naturalHeight : undefined; }
    });
  }
  const flipLabel = el('label', '左右反転'), flip = el('input'); flip.type = 'checkbox'; flip.disabled = readOnly;
  flip.setAttribute('aria-label', 'カード画像の左右反転');
  flip.title = 'カード中心を軸に現在の切り抜きを左右反転します。位置の設定値を保ち、回転角の符号も切り替えます。';
  flip.onchange = () => { values = flipArtworkValues(values); sync(); changed(); }; flipLabel.prepend(flip); controls.append(flipLabel);
  size.oninput = () => { values.scale = Number(size.value); sync(); changed(); };
  rotation.oninput = () => { values.rotation = Number(rotation.value); sync(); changed(); };
  const showLabel = el('label', '名前・説明欄を重ねる（文字は簡略表示）'), show = el('input'); show.type = 'checkbox'; show.checked = true;
  show.onchange = () => { overlays = show.checked; draw(); }; showLabel.prepend(show); panel.append(showLabel);
  const actions = el('div'); actions.className = 'controls';
  const apply = el('button', 'プレビュー値を下書きへ反映'); apply.className = 'primary'; apply.title = '変更した戦闘区分の配置だけを下書きへ保存します。本体ソースはまだ変更しません。';
  const syncDraft = !readOnly ? registerPreview(previewDraft('カード画像の配置',()=>edits.size,()=>{
    for(const input of inputs.values())if(input.validity.badInput)throw Error('数値欄を確認してください。');
    for(const v of edits.values())validateArtworkValues(v);
    return prepare(edits);
  }),apply) : undefined;
  const reset = el('button', 'この画像の下書きを破棄');
  reset.disabled = true;
  reset.title = '選択中の戦闘区分・部位だけ、本体へ適用済みの配置に戻します。ほかの画像の調整は保持します。';
  reset.onclick = () => {
    const slot = selected;
    if (!window.confirm(cardId + ' / ' + slot + ' の下書きとプレビュー調整を破棄しますか？ ほかの画像は変更しません。')) return;
    const remaining = new Map(edits);
    remaining.delete(slot);
    discard(slot, config.originalSlots, remaining);
  };
  const reload = el('button', '下書きから再読込'); reload.title = 'フォームで変更した値を読み直します。このカードの全区分の未反映のプレビュー調整を破棄します。保存済みの下書きは残ります。'; reload.onclick = () => {
    if(!edits.size||confirm('このカードの未保存の調整を破棄して下書きから再読込しますか？'))refresh();
  };
  if (!readOnly) actions.append(apply);
  actions.append(reload); if (!readOnly) actions.append(reset); panel.append(actions);
  function choose() {
    const sourceId = config?.artworkCardId ?? cardId;
    let slot = cardArtworkSlot(sourceId, selected, config?.artworkParts ?? []);
    const candidates = cardArtworkCandidates(sourceId, slot.battleId, config?.artworkParts ?? [], slot.part);
    const fallback = candidates.find(candidate => (catalog.imageFiles ?? []).includes('card/' + candidate.file));
    // An alias preview shows the same normal fallback as the game, without editing the alias.
    if (readOnly && fallback) slot = fallback;
    initial = readOnly ? config?.artworkSettings[slot.slot] ?? {} : literal(node.entries?.find(e=>e.key===selected)?.node)??{};
    values = { ...(edits.get(selected) ?? initial) }; sync(); image = undefined;
    const file = slot.file, version = ++imageVersion;
    if (!(catalog.imageFiles ?? []).includes('card/' + file)) {
      info.textContent = `画像未配置: assets/image/card/${file}。この配置は準備できます。${fallback ? `実ゲームの代替は${fallback.file}（配置: ${fallback.slot}）です。` : '実ゲームも背景のみです。'}`; draw(); return;
    }
    info.textContent = `読込中: ${file}`;
    const next = new Image();
    next.onload = () => { if (version !== imageVersion) return; image = next; info.textContent = `${file} · ${next.naturalWidth} × ${next.naturalHeight}px${readOnly ? ' · 参照表示' : ' · ドラッグは左右・上下位置を変更'}`; draw(); };
    next.onerror = () => { if (version === imageVersion) info.textContent = `読み込めませんでした: ${file}`; };
    next.src = '/asset?name=' + encodeURIComponent('card/' + file); draw();
  }
  function draw() {
    if (!config) return;
    const { width: w, height: h, frame, finish, accent } = config;
    size.disabled = readOnly || !image;
    rotation.disabled = readOnly;
    const inset = frame.rimWidth + frame.decorationWidth / 2;
    modeHint.textContent = mode.value === 'diffuse'
      ? '画像の縁の色を余白全体に広げます。端のぼかしを0にしても背景は残ります。'
      : '画像の端をカードの背景色になじませます。';
    const auto = image && cardArtworkPlacement({}, image.naturalWidth, image.naturalHeight, w - inset * 2, h - inset * 2);
    defaults = { focusX: auto?.focusX, focusY: auto?.focusY, scale: auto?.scale, offsetX: 0, offsetY: 0, rotation: 0, edgeFade: frame.imageEdgeFade };
    for (const [key, input] of inputs) {
      const value = defaults[key];
      syncVisualRange(input);
      input.placeholder = value === undefined ? '自動' : '自動 ' + Number(value.toFixed(5));
      input.title = value === undefined ? '画像の読み込み後に自動値が決まります。' : '空欄で自動（' + value + '）に戻ります。';
      for (const button of input.parentElement.parentElement.querySelectorAll('button')) button.disabled = readOnly || (value === undefined && values[key] === undefined);
    }
    const scale = values.scale ?? auto?.scale;
    if (Number.isFinite(scale) && scale > 0) {
      size.max = String(Math.max(2, Number(size.max), Math.ceil(scale)));
      size.value = String(scale);
      size.setAttribute('aria-valuetext', `倍率 ${scale}`);
    }
    const angle = Number.isFinite(values.rotation) ? values.rotation : 0;
    const limit = Math.max(180, Number(rotation.max), Math.ceil(Math.abs(angle)));
    rotation.min = String(-limit); rotation.max = String(limit); rotation.value = String(angle); rotationValue.textContent = `${angle}°`;
    canvas.width = w * 3; canvas.height = h * 3;
    const ctx = canvas.getContext('2d'); ctx.scale(3, 3);
    drawCardFrame(ctx, w, h, frame, finish);
    if (image) {
      try {
        validateArtworkValues(values);
        const artCanvas = document.createElement('canvas'); artCanvas.width = canvas.width; artCanvas.height = canvas.height;
        const artCtx = artCanvas.getContext('2d'); artCtx.scale(3, 3);
        const inset = frame.rimWidth + frame.decorationWidth / 2;
        const pose = cardArtworkPlacement(values, image.naturalWidth, image.naturalHeight, w - inset * 2, h - inset * 2);
        drawCardArtwork(artCtx, image, w, h, frame, values, pose);
        ctx.drawImage(artCanvas, 0, 0, w, h);
      } catch { /* Invalid input stays editable and is rejected on save. */ }
    }
    ctx.strokeStyle = css(accent); ctx.lineWidth = frame.decorationWidth;
    ctx.beginPath(); ctx.roundRect(frame.rimWidth, frame.rimWidth, w - frame.rimWidth * 2, h - frame.rimWidth * 2, frame.cornerRadius); ctx.stroke();
    if (overlays) {
      ctx.translate(w / 2, h / 2);
      const title = config.title; ctx.fillStyle = css(accent); ctx.globalAlpha = 0.9;
      ctx.beginPath(); ctx.roundRect(title.x, title.y, title.width, title.height, title.radius); ctx.fill(); ctx.globalAlpha = 1;
      ctx.fillStyle = '#f1e8d7'; ctx.beginPath(); ctx.roundRect(-71, config.bodyY - config.bodyHeight / 2, 142, config.bodyHeight, 5); ctx.fill();
      ctx.fillStyle = '#141c29'; ctx.beginPath(); ctx.arc(-64, -101, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = 'bold 16px sans-serif'; ctx.fillStyle = '#fff5df'; ctx.fillText(String(config.cost), -64, -101);
      ctx.fillStyle = '#202938'; ctx.font = 'bold 13px sans-serif'; ctx.fillText(config.name, 5, -94, 114);
      ctx.font = '12px sans-serif'; ctx.fillText('効果説明', 0, config.bodyY);
    }
  }
  canvas.onpointerdown = e => { if (readOnly || e.button !== 0 || !image || !config) return; canvas.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY, values: { ...values } }; e.preventDefault(); };
  canvas.onpointermove = e => { if (!drag) return; const rect = canvas.getBoundingClientRect(); values = dragArtworkValues(drag.values, (e.clientX - drag.x) * config.width / rect.width, (e.clientY - drag.y) * config.height / rect.height); sync(); changed(); };
  canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = () => { drag = undefined; };

  api('card-artwork-preview?entry=' + encodeURIComponent(cardId)).then(result => {
    config = result;
    const slots = new Set([...Object.keys(config.originalSlots ?? {}), ...Object.keys(config.artworkSettings), ...['normal', ...(catalog.refs.battles ?? []).map(b => b.key)].flatMap(battle => config.artworkParts.map(part => battle + part))]);
    for (const slot of slots) choices.add(slot);
    for (const slot of choices) {
      const b = el('button',slot === 'normal' ? 'normal（通常）' : slot === 'prologue' ? 'prologue（プロローグ）' : slot);
      b.value = slot;
      b.onclick = () => {
        if(selected === b.value)return;
        selected = b.value;
        selectedSlots.set(cardId,b.value); showSlots(); choose();changedPage();
      };
      strip.append(draftBadge(b,node.entries?.find(e=>e.key===b.value)?.node));
    }
    reset.disabled = !config.originalSlots;
    if(!choices.has(selectedSlots.get(cardId)))selectedSlots.delete(cardId);
    if (choices.has(selectedSlots.get(cardId))) selected = selectedSlots.get(cardId);
    showSlots();
    if (readOnly) {
      reference.append('参照元: ');
      config.artworkReferences.forEach((id, index) => {
        if (index) reference.append(' → ');
        const link = el('button', id); link.className = 'definition-link'; link.title = '画像と配置を共有する参照元の編集位置へ移動します。';
        link.onclick = () => Promise.resolve(goToSource(id)).catch(report); reference.append(link);
      });
    }
    choose();
  }).catch(report);
  return panel;
}
