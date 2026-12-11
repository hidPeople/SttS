/** Each entry is keyed by its filename in assets/voice. Rows are alternatives.
 * Arguments within a row are ANDed. An array in one argument means any of its alternatives. */
export type VoiceEvent = 'base' | 'card' | 'ep' | 'hp' | 'peak' | 'status' | 'breath' | 'touch';
export interface VoiceRule {
  event: VoiceEvent;
  when: (string | readonly string[])[];
  intervals?: 'headTouch' | 'aftershockBreath' | 'hpDamage' | 'normalCue'; // normalCueは通常の開始点から処理中は継続し、完了後の次の区切りで停止。他の指定は同名の登録区間。
}
/** ボイス専用の比較順。上位から照合し、未登録の条件は cause と同順位で扱う。 */
export const VOICE_FACTORS: string[] = [
  'Death', 'Fainted', 'Gagged',
  'Starvation', 'MultipleOrgasmsTorture', 'OrgasmsHell', 'MultipleOrgasms',
  'DesperateToCum', 'Frustrated', 'InHeat', 'Horny', 'Aftershocks', 'Hunger',
  'TurnedOn', 'paid', 'turnHpDamage', 'cause',
  'inserted', 'intruded', 'infested', 'source', 'EP', 'HP', 'EPReserve', 'level', 'part',
];

// 成立中の制約をすべて満たす音源だけを許可する。空配列は無音。explicitはその状態を必須条件にした用途のみ。
export const VOICE_RESTRICTIONS: Record<string, 'explicit' | string[]> = {
  Death: [],
  Fainted: 'explicit',
  Gagged: [
    '03_フェラ音.mp3',
    '04_フェラ音.mp3',
    '05_フェラ音.mp3',
    '06_フェラ音.mp3',
    '07_フェラ音(激しめ).mp3',
    '08_フェラ音(咥えて吸う激しめ).mp3',
    '09_フェラ音(イマラチオ).mp3',
    '10_フェラ音(イマラチオ).mp3',
    '11_フェラ音(イマラチオ).mp3',
    '12_フェラ音(イマラチオ).mp3',
    '35_喘ぎ声(3P).mp3',
    '36_喘ぎ声(3P).mp3',
    '37_喘ぎ声(3P).mp3',
    '38_喘ぎ声(3P).mp3',
    '43_セリフ(3Pで絶頂).mp3',
  ],
};
const rule = (event: VoiceEvent) => (...when: VoiceRule['when']): VoiceRule => ({event, when});
const base = rule('base'), ep = rule('ep'), peak = rule('peak'), card = rule('card');
const breath = rule('breath');
const breathRange = (...when: VoiceRule['when']): VoiceRule => ({...breath(...when), intervals:'aftershockBreath'});
const hpRange = (minimum: number, gagged: boolean): VoiceRule => ({
  event: 'hp', when: [gagged ? 'Gagged' : 'Gagged=0', `turnHpDamage>=${minimum}`], intervals: 'hpDamage',
});
const horny = ['TurnedOn', 'Horny', 'InHeat', 'Frustrated', 'DesperateToCum'];
const connected = ['inserted', 'intruded', 'infested'];
const intense = ['inserted', 'intruded>=2', 'infested>=2'];
const cravingOrConnected = ['DesperateToCum', ...connected];
const lower = ['InsertV', 'InsertA', 'IntrudedV', 'IntrudedA'];
const v = ['InsertV', 'IntrudedV'], a = ['InsertA', 'IntrudedA'];
const multiple = 'MultipleOrgasms', hell = 'OrgasmsHell', torture = 'MultipleOrgasmsTorture';
export const TURN_START_VOICE_STATUSES = [torture, hell, multiple] as const;
const frenzy = ['InHeat', 'Frustrated'];
const specialPeak = ['cause:Focused', 'newConnection', 'card:pullout', 'card:purge'];
const after = (n: number) => 'Aftershocks>=' + n;
const epOrAfter = ['EP>=50', after(1)], high = ['EP>=70', 'EPReserve>=20', after(2)];
const oral = 'card:blowjob', deep = 'card:noHandsDeepthroat';
const two = 'inserted>=2';

export const VOICE_TRACKS: Record<string, VoiceRule[]> = {
  '01_ディープキス.mp3': [card('card:seduction')],
  '02_ディープキス(激しく).mp3': [card('card:succubusFluid'), card('card:seduction', horny)],
  '03_フェラ音.mp3': [],
  '04_フェラ音.mp3': [card(oral)],
  '05_フェラ音.mp3': [],
  '06_フェラ音.mp3': [base('Gagged', 'InsertM', ['TurnedOn', 'Horny']), card(oral, ['TurnedOn', 'Horny'])],
  '07_フェラ音(激しめ).mp3': [base('Gagged', 'InsertM', frenzy), card(oral, frenzy)],
  '08_フェラ音(咥えて吸う激しめ).mp3': [base('Gagged', 'InsertM', 'DesperateToCum'), card(deep)], // バキュームフェラ
  '09_フェラ音(イマラチオ).mp3': [card('Gagged', oral), breathRange('Gagged', 'Aftershocks=0')],
  '10_フェラ音(イマラチオ).mp3': [ep('Gagged', 'InsertM', 'part:M')],
  '11_フェラ音(イマラチオ).mp3': [ep('Gagged'), card('Gagged', deep), hpRange(1, true)],
  '12_フェラ音(イマラチオ).mp3': [peak('Gagged'), hpRange(5, true)], // 喉奥まで埋まった絶頂(小)
  '13_吐息.mp3': [base(['TurnedOn', 'Horny', 'paid>=1', 'infested']), base('Fainted')], // 遅いが深めの呼吸
  '14_吐息.mp3': [base(['InHeat', 'paid>=2', 'infested>=2']), breath('Aftershocks=0'), breath('Fainted')], // 荒めの呼吸
  '15_息.mp3': [base(['HP<20', 'Frustrated', 'paid>=3', 'infested>=3']), {...peak('Fainted'), intervals:'normalCue'},
    card('Starvation', ['card:seduction', 'card:rubOneOut', 'card:rubOne'])], // かなり荒い呼吸
  '16_喘ぎ声(極小).mp3': [base(after(1)), ep('Fainted'), breath(after(1))], // 荒めの呼吸と喘ぎ(極小)、快感寄り
  '17_喘ぎ声(極小).mp3': [base(after(3)), base('Starvation', ['InsertV', 'InsertA'])], // 浅めの呼吸と喘ぎ(極小)、快感寄り
  '18_喘ぎ声(極小).mp3': [base(connected), ep('Starvation', 'card:pullout'), breath(after(4))], // 遅めの喘ぎ(極小)、身体反応寄り
  '19_喘ぎ声(小).mp3': [base(cravingOrConnected, epOrAfter), ep(), breath(after(7))], // 喘ぎ(小)、身体反応寄り
  '20_喘ぎ声(小).mp3': [base('DesperateToCum', epOrAfter), base('Starvation', 'InsertV', 'InsertA'), ep()], // 荒めの呼吸と喘ぎ(小)、快感寄り
  '21_喘ぎ声(中).mp3': [base(cravingOrConnected, high), base(after(6)), ep(['inserted', after(2)]), breathRange(after(10))], // 遅めの喘ぎ(中)、身体反応寄り
  '22_喘ぎ声(中).mp3': [base(cravingOrConnected, 'EP<50')], // かなり荒い呼吸とたまに喘ぎ(小)、快感寄り
  '23_喘ぎ声(中).mp3': [base('inserted', ['EP>=50', after(6)]), base(multiple),
    ep('inserted', after(2)), ep(after(4))], // テンポの速い喘ぎ(中)、身体反応
  '24_喘ぎ声(大).mp3': [base(two, epOrAfter), base(connected, ['EPReserve>=50', after(6)]), base(hell), ep('inserted', after(3)), breathRange(after(13))], // テンポの速い喘ぎ(大)、身体反応
  '25_喘ぎ声(大).mp3': [base(two, high), base(['intruded', 'infested'], multiple), ep('inserted', after(4))], // だいぶテンポの速い喘ぎ(大)、身体反応
  '26_喘ぎ声(大).mp3': [base(two, multiple), ep('inserted', after(5))], // 超ハイテンポの速い喘ぎ(大)、身体反応
  '27_喘ぎ声(大).mp3': [base(intense, multiple), ep(['intruded', 'infested'], after(5))], // かなりテンポの速い喘ぎ(大)、身体反応
  '28_喘ぎ声(特大).mp3': [base(two, hell), ep('inserted', after(8))], // だいぶテンポの速い喘ぎ(特大)、微アヘ
  '29_喘ぎ声(特大).mp3': [base(intense, hell), base(after(12)), ep(['intruded', 'infested'], after(8)), hpRange(10, false)], // 遅めの深い喘ぎ(特大)、微オホ
  '30_喘ぎ声(オホ声).mp3': [base(hell, after(10)), base(torture), base(after(20)), ep(after(10))], // かなり遅めの深い喘ぎ(オホ声)、身体反応
  '31_喘ぎ声(オホ声).mp3': [base(intense, torture), ep(intense, after(10))], // 遅めの深い喘ぎ(オホ声)、身体反応寄り
  '32_喘ぎ声(オホ声).mp3': [base(two, hell, after(10)), ep(two, after(10))], // だいぶテンポの速い喘ぎ(オホ声)、身体反応
  '33_喘ぎ声(オホ声).mp3': [base(intense, torture, after(20)), ep(intense, after(16))], // 超ハイテンポの速い喘ぎ(オホ声)、身体反応
  '34_喘ぎ声(オホ声).mp3': [base(two, torture, after(20)), ep(two, after(16))], // 超々高速喘ぎ(オホ声)、身体反応
  '35_喘ぎ声(3P).mp3': [base('Gagged')], // 口内が埋まった喘ぎ(極小)、快感寄り
  '36_喘ぎ声(3P).mp3': [base('Gagged', lower)], // 口内が埋まった喘ぎ(小)、快感寄り
  '37_喘ぎ声(3P).mp3': [base('Gagged', v, a, [multiple, hell, after(12)])], // 喉まで埋まった喘ぎ(大)、身体反応寄り
  '38_喘ぎ声(3P).mp3': [base('Gagged', v, a, [torture, after(20)])], // 喉奥まで埋まった喘ぎ(大)、身体反応寄り
  '39_喘ぎ声(泣き).mp3': [], // かなり荒い呼吸と喘ぎ(小)、快感(苦痛)寄り
  '40_喘ぎ声(泣き).mp3': [ep('Starvation')], // かなり荒い呼吸と喘ぎ(中)、身体反応寄り
  '41_喘ぎ声(泣き).mp3': [ep('Starvation', ['InsertV', 'InsertA']), ep(multiple)], // テンポの速い辛そうな喘ぎ(中)、身体反応寄り
  '42_喘ぎ声(泣き).mp3': [ep([hell, torture])], // テンポの速い辛そうな喘ぎ(大)、快感(苦痛)寄り
  '43_セリフ(3Pで絶頂).mp3': [peak('Gagged'), breathRange('Gagged', after(1)), hpRange(10, true)], // 喉奥まで埋まった絶頂(大)
  '44_セリフ(可愛い感じで絶頂).mp3': [peak(multiple)], // 少し嫌がっている絶頂
  '45_セリフ(普通に感じて絶頂).mp3': [peak()], // 平場の絶頂
  '46_セリフ(激しく感じて絶頂).mp3': [peak(specialPeak)],
  '47_セリフ(激しく感じて絶頂).mp3': [peak(specialPeak)],
  '48_セリフ(オホ声からの絶頂).mp3': [peak(hell), breathRange(after(16))],
  '49_セリフ(オホ声からの絶頂).mp3': [peak(torture)],
  '50_セリフ(我慢しながら絶頂).mp3': [peak('Starvation'), hpRange(5, false)], // 少し苦しそうな絶頂
  'フィニッシュパターン1.mp3': [peak(['source:status', 'part:B', 'part:C'])], // 平場の絶頂(短め)
  'フィニッシュパターン2.mp3': [peak(horny), peak('Starvation', ['Frustrated', 'DesperateToCum'])], // 待ち望んでいた艶のある絶頂
  'フィニッシュパターン3.mp3': [peak(['part:V', 'part:A']), hpRange(1, false)], // 平場の絶頂(長め)
  '喘ぎパターン1.mp3': [ep(), peak('EPReserve<=20')],
  '喘ぎパターン2.mp3': [base('DesperateToCum'), rule('status')('relic:contractSigil', 'applied:TurnedOn'), rule('touch')('touch:sigil')],
  '喘ぎパターン3.mp3': [ep(), peak('EPReserve=0')],
};
// ツールで頭タッチ区間を登録した全音源に適用する。
export const HEAD_TOUCH_VOICE_RULE: VoiceRule = { ...rule('touch')('touch:head'), intervals: 'headTouch' };
export const VICTORY_DEFAULT_VOICE = '13_吐息.mp3';
