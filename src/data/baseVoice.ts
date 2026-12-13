/** Measured tempo and integrated loudness, with the reviewed perceptual intensity. */
export const FAINTED_BASE_VOICE = '13_吐息.mp3';
type BaseRequirement = "eventOnly"|"oralCard"|"mouthInsertion"|"starvation"|"maxDesire";
export const BASE_VOICE_PROFILES: Record<string, { intensity:number; bpm:number|null; lufs:number; requires?:BaseRequirement | BaseRequirement[] }> = {
  "01_ディープキス.mp3": { intensity:12, bpm:8.2, lufs:-40.6, requires:"eventOnly" },
  "02_ディープキス(激しく).mp3": { intensity:28, bpm:13.9, lufs:-34, requires:"eventOnly" },
  "03_フェラ音.mp3": { intensity:14, bpm:10.9, lufs:-39.6, requires:"oralCard" },
  "04_フェラ音.mp3": { intensity:22, bpm:12.8, lufs:-33.4, requires:"oralCard" },
  "05_フェラ音.mp3": { intensity:17, bpm:10, lufs:-37.8, requires:"oralCard" },
  "06_フェラ音.mp3": { intensity:20, bpm:12, lufs:-36.9, requires:"mouthInsertion" },
  "07_フェラ音(激しめ).mp3": { intensity:30, bpm:43.6, lufs:-34.6, requires:"mouthInsertion" },
  "08_フェラ音(咥えて吸う激しめ).mp3": { intensity:53, bpm:13.9, lufs:-28.2, requires:["mouthInsertion","maxDesire"] },
  "09_フェラ音(イマラチオ).mp3": { intensity:35, bpm:60.6, lufs:-33 },
  "10_フェラ音(イマラチオ).mp3": { intensity:49, bpm:81.3, lufs:-33.3 },
  "11_フェラ音(イマラチオ).mp3": { intensity:56, bpm:null, lufs:-30 },
  "12_フェラ音(イマラチオ).mp3": { intensity:75, bpm:null, lufs:-27.1 },
  "13_吐息.mp3": { intensity:10, bpm:30.6, lufs:-41.5 },
  "14_吐息.mp3": { intensity:16, bpm:51.9, lufs:-45 },
  "15_息.mp3": { intensity:22, bpm:57.8, lufs:-36.8 },
  "16_喘ぎ声(極小).mp3": { intensity:24, bpm:39.7, lufs:-39.7 },
  "17_喘ぎ声(極小).mp3": { intensity:28, bpm:39.2, lufs:-37.6 },
  "18_喘ぎ声(極小).mp3": { intensity:27, bpm:35.8, lufs:-36.9 },
  "19_喘ぎ声(小).mp3": { intensity:40, bpm:38.8, lufs:-31.4 },
  "20_喘ぎ声(小).mp3": { intensity:39, bpm:35.7, lufs:-34.5 },
  "21_喘ぎ声(中).mp3": { intensity:48, bpm:34.7, lufs:-27.4 },
  "22_喘ぎ声(中).mp3": { intensity:30, bpm:53.5, lufs:-35.2 },
  "23_喘ぎ声(中).mp3": { intensity:52, bpm:69.2, lufs:-29.8 },
  "24_喘ぎ声(大).mp3": { intensity:60, bpm:88, lufs:-25.2 },
  "25_喘ぎ声(大).mp3": { intensity:68, bpm:118, lufs:-22.9 },
  "26_喘ぎ声(大).mp3": { intensity:75, bpm:150.8, lufs:-24.8 },
  "27_喘ぎ声(大).mp3": { intensity:72, bpm:152.9, lufs:-23.8 },
  "28_喘ぎ声(特大).mp3": { intensity:78, bpm:126.9, lufs:-22 },
  "29_喘ぎ声(特大).mp3": { intensity:78, bpm:55.1, lufs:-23 },
  "30_喘ぎ声(オホ声).mp3": { intensity:84, bpm:32.4, lufs:-25 },
  "31_喘ぎ声(オホ声).mp3": { intensity:88, bpm:46.1, lufs:-22.8 },
  "32_喘ぎ声(オホ声).mp3": { intensity:91, bpm:120.3, lufs:-22.9 },
  "33_喘ぎ声(オホ声).mp3": { intensity:96, bpm:138.4, lufs:-21.7 },
  "34_喘ぎ声(オホ声).mp3": { intensity:100, bpm:170.4, lufs:-22.2 },
  "35_喘ぎ声(3P).mp3": { intensity:30, bpm:48.7, lufs:-37.6 },
  "36_喘ぎ声(3P).mp3": { intensity:40, bpm:81.4, lufs:-36.3 },
  "37_喘ぎ声(3P).mp3": { intensity:65, bpm:94.6, lufs:-32.3 },
  "38_喘ぎ声(3P).mp3": { intensity:82, bpm:120.2, lufs:-31.3 },
  "39_喘ぎ声(泣き).mp3": { intensity:43, bpm:40.7, lufs:-28.7, requires:"starvation" },
  "40_喘ぎ声(泣き).mp3": { intensity:46, bpm:51.6, lufs:-30.1, requires:"starvation" },
  "41_喘ぎ声(泣き).mp3": { intensity:58, bpm:66.6, lufs:-27.3, requires:"starvation" },
  "42_喘ぎ声(泣き).mp3": { intensity:70, bpm:67.5, lufs:-24.8, requires:"starvation" },
  "43_セリフ(3Pで絶頂).mp3": { intensity:75, bpm:null, lufs:-27.8 },
  "44_セリフ(可愛い感じで絶頂).mp3": { intensity:58, bpm:null, lufs:-23.1 },
  "45_セリフ(普通に感じて絶頂).mp3": { intensity:52, bpm:null, lufs:-25 },
  "46_セリフ(激しく感じて絶頂).mp3": { intensity:68, bpm:null, lufs:-23 },
  "47_セリフ(激しく感じて絶頂).mp3": { intensity:68, bpm:null, lufs:-25 },
  "48_セリフ(オホ声からの絶頂).mp3": { intensity:86, bpm:null, lufs:-23.5 },
  "49_セリフ(オホ声からの絶頂).mp3": { intensity:96, bpm:null, lufs:-22.7 },
  "50_セリフ(我慢しながら絶頂).mp3": { intensity:63, bpm:null, lufs:-27.1 },
  "フィニッシュパターン1.mp3": { intensity:52, bpm:null, lufs:-21.5 },
  "フィニッシュパターン2.mp3": { intensity:65, bpm:null, lufs:-22 },
  "フィニッシュパターン3.mp3": { intensity:52, bpm:null, lufs:-19.8 },
  "喘ぎパターン1.mp3": { intensity:45, bpm:null, lufs:-25.6 },
  "喘ぎパターン2.mp3": { intensity:38, bpm:38.9, lufs:-27.2, requires:"maxDesire" },
  "喘ぎパターン3.mp3": { intensity:45, bpm:null, lufs:-25.5 },
};

export const weights={
  desire:[0,10,17,24,38], turnedOn:14, blendGain:1.4, blendLimit:80, desireLoudness:6,
  epBreath:10, epBonus:[0,2,4], floorBonus:[0,1,2],
  after:[0,24,26,28,52,55,78,84], chain:[0,48,60,84],
  chainMotion:[0,24,13,4],chainSecond:[0,3,3,2],chainResidual:[0,0,24,12],
  insertion:1, intrusion:0.65, parasiteCap:0.34, parasiteHalf:2,
  starvation:{base:[22,28,39],desireGain:0.4,afterBonus:2,max:47,bpm:[56,40,43]},
};
export const oralProfiles=[
  [14,11,-40],[17,10,-38],[20,12,-37],[22,13,-33],[30,44,-35],[53,14,-28]
];

export const afters = [0,1,2,3,6,10,12,20];
export const epThresholds = [0,50,80];
export const reserves = [0,20,50];
