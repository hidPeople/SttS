import type { LocalizedText } from '../models/localization';
import { text as l } from '../models/localization';
import type { StatusEffect } from '../models/types';

export type TutorialTipEvent = 'enemyOrgasmDrain' | 'portraitTouch'; // 敵絶頂のHPドレイン完了後／通常の立ち絵タッチの代わりに表示。
export type TutorialEnemyState = 'inserted' | 'orgasmAftershocks';
export interface TutorialTipPage {
  text: LocalizedText;
  position: {
    anchor: 'endTurn' | 'card' | 'enemyIntent' | 'enemy' | 'playerEp' | 'screen';
    cardId?: string; // card時に必須。手札内の同IDカードを基準にする。
    x: number; // screen時は画面座標。それ以外は基準位置からの補正px。
    y: number;
  };
  relatedCardIds?: string[]; // 本文で名前にホバーするとカードを表示する。省略時はカードリンクなし。
  highlightCardId?: string; // 同IDの手札カードをすべて暗転から除外。
  highlightPlayerBars?: ('hp' | 'ep')[]; // プレイヤーの指定バーを数値・下限・ブロック表示ごと強調。
  highlightPlayerStatuses?: StatusEffect[]; // 指定の状態アイコンを強調し、Tips表示中もホバー説明を確認可能にする。
  highlightEnemyBars?: ('hp' | 'ep')[]; // 条件またはイベント対象の敵の指定バーを強調。
  highlightEnemy?: boolean; // 条件に一致した敵のSpriteを暗転から除外。
}

export interface TutorialTipDefinition {
  id: string; // 1戦につき1回。配列の上から優先して表示。
  battleId: string; // normalで通常戦闘全体。イベント戦闘はeventBattles.tsのID（例：prologue）。
  turn?: number; // 指定したターンのみ。
  untilTurn?: number; // このターンまで（当該ターンを含む）。
  delayMs?: number; // そのターンで操作可能になってからのゲーム内時間。Ctrl早送り対象。メニュー・Tips中は数えない。
  event?: TutorialTipEvent; // 指定イベントの完了時に表示。通常の操作可能待ちは行わない。
  enemyState?: TutorialEnemyState; // 生存敵のうち、この状態の敵が初めている操作可能時点。
  pages: TutorialTipPage[]; // 1ページ以上。文章・位置・強調をページごとに設定。
}

export const TUTORIAL_TIPS: TutorialTipDefinition[] = [
  {
    id: 'endFirstTurn', battleId: 'prologue', turn: 1, delayMs: 20000,
    pages: [{
      text: l(
        'Your status effects seem to prevent you from acting. End the turn.',
        '状態異常により何もできない様だ。ターン終了しよう。'),
      position: { anchor: 'endTurn', x: 0, y: -12 },
      highlightPlayerStatuses: ['Starvation', 'ExtremeFatigue'],
    }],
  },
  {
    id: 'playerEpBasics', battleId: 'prologue', turn: 2,
    pages: [
      {
        text: l(
          'Enemy lewd attacks increase your Pleasure (EP).\nYou reach orgasm when your Pleasure reaches its maximum.',
          '敵からの性的な責めを受けると、快感値（EP）が上昇する。\n快感値がMAXになるとイってしまう。'),
        position: { anchor: 'playerEp', x: 12, y: 0 },
        highlightPlayerBars: ['ep'],
      },
      {
        text: l(
          'Starvation limits the Pleasure you gain to 1.\nNormally, you gain the amount shown above the enemy.',
          '今は飢餓の影響で受ける快感値が1に抑えられているが、\n通常は敵の頭上の数値分だけ快感値が上がるぞ。'),
        position: { anchor: 'playerEp', x: 12, y: 0 },
        highlightPlayerBars: ['ep'],
        highlightPlayerStatuses: ['Starvation'],
      },
      {
        text: l(
          'Your Pleasure decreases by {turnStartEpRecovery} at the start of each turn.',
          '快感値は毎ターン開始時に-{turnStartEpRecovery}される。'),
        position: { anchor: 'playerEp', x: 12, y: 0 },
        highlightPlayerBars: ['ep'],
      },
    ],
  },
  {
    id: 'useSeduction', battleId: 'prologue', turn: 3,
    pages: [{
      text: l(
        'Select an enemy, then click a card to use it. \nGive {player} your instructions.',
        'カードは、敵を選択した後クリックで使用できるぞ。\n{player}ちゃんに指示を与えよう。'),
      position: { anchor: 'card', cardId: 'seduction', x: 5, y: -5 },
      highlightCardId: 'seduction',
    }],
  },
  {
    id: 'pullout', battleId: 'prologue', enemyState: 'inserted',
    pages: [
      {
        text: l(
          'While inserted, \nyou can pull out if you withstand the pleasure. ',
          '挿入時は快感に耐えれば\n引き抜くこともできるぞ。'
        ),
        position: { anchor: 'card', cardId: 'pullout', x: 5, y: -5 },
        highlightCardId: 'pullout',
      },
      {
        text: l(
          'As I want to milk him this time, \nit seems better to leave things as they are.',
          '今回は搾精したいので、このカードは使わず\nこのまま動いてもらえば良さそうだ。'
        ),
        position: { anchor: 'card', cardId: 'pullout', x: 5, y: -5 },
        highlightCardId: 'pullout',
      },
      {
        text: l(
          'You can tempt the enemy currently inside you to make their movements more intense, \nor even tempt other enemies as well.',
          '挿入中の敵を誘惑して動きを激しくしたり、\n更に他の敵を誘惑する事も出来るぞ。'
        ),
        position: { anchor: 'card', cardId: 'seduction', x: 5, y: -5 },
        highlightCardId: 'seduction',
      }
    ],
  },
  {
    id: 'enemyAftershocks', battleId: 'prologue', enemyState: 'orgasmAftershocks',
    pages: [{
      text: l(
        'An enemy cannot act for one turn after orgasm. \nSeduction can make them act anyway.',
        '敵をイかせると、1ターンの間行動不能にできる。\n誘惑することで、強制的に行動させることもできるぞ。'
      ),
      position: { anchor: 'enemyIntent', x: 0, y: -12 },
      highlightCardId: 'seduction', highlightEnemy: true,
    }],
  },
  {
    id: 'firstFaint', battleId: 'prologue',
    pages: [
      {
        text: l(
          'You have been causing orgasm on purpose, haven’t you? Once the per-turn orgasm limit is exceeded, you can allow {player} to faint.',
          'さてはわざとイかせまくってるな？ 1ターンの絶頂回数限界を超えた時、失神を許可できるぞ。'
        ),
        position: { anchor: 'card', cardId: 'faint', x: 5, y: -5 },
        highlightCardId: 'faint',
      },
      {
        text: l(
          'Fainting brings your Pleasure way down and lets the aftershocks subside. However, {player} will be defenseless against enemies while unconscious, so be careful!',
          '失神すると快感値がぐっと下がって、絶頂の余韻も収まるぞ。ただし失神中は敵に対して無防備になってしまうので注意だ！'
        ),
        position: { anchor: 'card', cardId: 'faint', x: 5, y: -5 },
        highlightCardId: 'faint',
      },
      {
        text: l(
          'By the way, a mysterious power prevents {player} from losing consciousness without permission. Poor thing...',
          'ちなみに{player}ちゃんは謎の力で勝手に気を失うことは出来ない。可哀想だね…'
        ),
        position: { anchor: 'card', cardId: 'faint', x: 5, y: -5 },
        highlightCardId: 'faint',
      },
    ],
  },
  {
    id: 'firstEnemyOrgasmDrain', battleId: 'prologue', event: 'enemyOrgasmDrain',
    pages: [{
      text: l(
        'When a succubus makes an enemy reach orgasm, she can drain HP equal to that enemy’s maximum Pleasure.',
        'サキュバスが敵をイかせると、敵の快感値の最大値分だけHPを吸収できるぞ。'),
      position: { anchor: 'enemy', x: 0, y: -12 },
      highlightEnemy: true,
      highlightPlayerBars: ['hp'],
      highlightEnemyBars: ['hp', 'ep'],
    }],
  },
  {
    id: 'prologueTouch1', battleId: 'prologue', event: 'portraitTouch', untilTurn: 2,
    pages: [{
      text: l('Should I intervene...?\nLet me watch a little longer.', '手を出すべきか……\nもう少し様子を見よう。'),
      position: { anchor: 'screen', x: 365, y: 280 },
    }],
  },
  {
    id: 'prologueTouch2', battleId: 'prologue', event: 'portraitTouch', untilTurn: 2,
    pages: [{
      text: l('Let me wait and see.\nI have yet to choose this succubus.', '様子を見よう。\nまだこの淫魔に決めたわけではない。'),
      position: { anchor: 'screen', x: 365, y: 280 },
    }],
  },
  {
    id: 'prologueTouch3', battleId: 'prologue', event: 'portraitTouch', untilTurn: 2,
    pages: [{
      text: l('Obey me, right hand!!\n(Or left hand, if I’m left-handed!!)', 'いうことを聞け！俺の右手！！\n(左利きの場合は左手！！)'),
      position: { anchor: 'screen', x: 365, y: 280 },
    }],
  },
  {
    id: 'prologueTouch4', battleId: 'prologue', event: 'portraitTouch', untilTurn: 2,
    pages: [{
      text: l('Have I really grown\nthis fond of her...?', '私はそんなにも\nこの娘が気に入っているのか……'),
      position: { anchor: 'screen', x: 365, y: 280 },
    }],
  },
  {
    id: 'prologueTouch5', battleId: 'prologue', event: 'portraitTouch', untilTurn: 2,
    pages: [{
      text: l('Very well.\nShe shall be my vessel.', 'よかろう。\n依り代はこの娘で決まりだ。'),
      position: { anchor: 'screen', x: 365, y: 280 },
    }],
  },
];
