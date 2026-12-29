// The game reads src/data/reactionPlacement.json directly. The editor writes the same file.
export const tuningFields = [
  ["joinWindowMs","連結の最大間隔（0 は表示中いつでも）",0,6000,50,"ms"],
  ["batchJoinMinMs","背面の連結・最短",10,500,5,"ms"],
  ["batchJoinMaxMs","背面の連結・最長",10,1000,5,"ms"],
  ["certainPenalty","連結確定時の余白優先度",0,5,0.05,""],
  ["possiblePenalty","連結候補時の余白優先度",0,5,0.05,""],
  ["singlePenalty","単独時に端を優先する強さ",0,5,0.05,""],
  ["leadMs","本体が出るまで",0,500,5,"ms"],
  ["avoidExitMs","消え始めた枠を避ける時間",0,500,5,"ms"],
  ["batchRiseMs","背面の登場時間",10,600,5,"ms"],
  ["defeatFadeMs","HP 0・失神時のフェード",10,800,5,"ms"],
  ["handoffMs","専用台詞の最短表示（登場後）",0,2000,10,"ms"],
  ["lightFlash","軽量化する点滅数の上限",-1,5,1,"回"],
  ["busyCount","背面の更新を制限する表示数",1,20,1,"組"],
  ["batchFps","混雑時の背面全体",5,60,1,"fps"],
  ["batchArtFps","背面の枠",5,60,1,"fps"],
  ["openingFps","前面の登場中",5,60,1,"fps"],
  ["restingFps","前面の登場後",5,60,1,"fps"],
  ["openingMs","前面の登場時の更新期間",0,1500,10,"ms"],
  ["lightSettleMs","前面の描画を続ける最短時間",0,3000,10,"ms"],
  ["batchSettleMs","背面の連結後の描画時間",0,1500,10,"ms"],
];
export const switches=['batchJoin','joinHits','joinAcross','joinPeaks','predictJoin','keepInitial'];
export const tuningKeys=[...switches,...tuningFields.map(f=>f[0])];
// Links use a single frame and contour, so mixed designs stay separate.
export function canJoin(s,elapsed,behind,previous=null,current=null){
  if(!s.join || s.joinWindowMs && elapsed>s.joinWindowMs)return false;
  if(behind)return s.batchJoin;
  if((previous==null)!==(current==null))return s.joinAcross;
  return previous==null?s.joinHits:s.joinPeaks;
}
export const batchDelay=(s,elapsed)=>Math.max(s.batchJoinMinMs,Math.min(s.batchJoinMaxMs,elapsed));
export const lightArt=(s,flash,initial,behind)=>flash!=null && flash<=s.lightFlash && (!s.keepInitial || !initial || behind);
export const settleMs=(s,behind,single,duration)=>behind ? (single?0:s.leadMs+s.batchSettleMs) : s.leadMs+Math.max(s.lightSettleMs,duration);
export const frameMs=(s,behind,age)=>1000/(behind?s.batchArtFps:age<s.leadMs+s.openingMs?s.openingFps:s.restingFps);

