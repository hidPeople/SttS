import type Phaser from 'phaser';
import { TURN_START_DRAW_COUNT, TURN_START_EP_RECOVERY } from '../data/player';
import type { Player } from '../models/Combatants';
import { cardTermDescription } from '../models/cardDescription';
import { SETTINGS_STATE } from '../models/localization';
import { relicStatusConsumptionBonus } from '../models/relicRules';
import { GAME_FONT } from './fonts';
import type { MakeButton } from './menuConfirmation';
import { openMenuPage } from './menuPage';
import { onPrimaryClick } from './pointerActions';

export function openRunHelp(menu: Phaser.GameObjects.Container, player: Player, button: MakeButton): void {
  const uiText = (en: string, ja: string) => SETTINGS_STATE.language === 'ja' ? ja : en;
  openMenuPage(menu, (page, close) => {
    const panel = menu.scene.add.rectangle(640, 360, 820, 560, 0x242a33, 0.98);
    panel.setStrokeStyle(3, 0x758195, 0.9);
    panel.setInteractive();
    onPrimaryClick(panel, (pointer: Phaser.Input.Pointer) => pointer.event?.stopPropagation());
    const title = menu.scene.add.text(640, 115, uiText('Help', 'ヘルプ'), {
      fontFamily: GAME_FONT,
      fontSize: '32px',
      fontStyle: 'bold',
      color: '#f8fafc',
    });
    title.setOrigin(0.5);

    const helpText = menu.scene.add.text(
      275,
      160,
      SETTINGS_STATE.language === 'ja'
        ? [
            'プレイヤーHP：体力。0になると敗北する。',
            `プレイヤーEP：快感値。通常はターン開始時に-${TURN_START_EP_RECOVERY}。最大値に達すると絶頂し、絶頂余韻が付く。`,
            'エナジー：カード使用に消費する。コスト0のカードはエナジー0でも使用できる。',
            cardTermDescription('block', player.relicIds.includes('livingClothes'), 'ja'),
            '',
            '敵HP：敵の体力。全ての敵HPを0にすると勝利。',
            '敵EP：快感値。最大値に達するとイかせることができる。',
            'バフ/デバフ：同じ状態はスタック可能。発動時に1スタック消費されるものがある。',
            cardTermDescription('Charm', false, 'ja'),
            cardTermDescription('Aftershocks', false, 'ja', undefined, status => relicStatusConsumptionBonus(player, status)),
            '',
            `山札：通常はターン開始時に${TURN_START_DRAW_COUNT}枚引く。山札が空になると、捨て札をシャッフルして山札に戻す。`,
          ]
        : [
            'Player HP: Your health. If it reaches 0, you lose.',
            `Player EP normally drops by ${TURN_START_EP_RECOVERY} at turn start. Reaching maximum EP causes an orgasm and applies Orgasm Aftershocks.`,
            'Energy: Spent to play cards. Cards with cost 0 can be played with 0 energy.',
            cardTermDescription('block', player.relicIds.includes('livingClothes'), 'en'),
            '',
            'Enemy HP: Enemy health. If all enemies reach 0 HP, you win.',
            'Enemy EP: Enemy Pleasure. If it reaches max, orgasm effects trigger.',
            'Buffs/Debuffs: The same status can stack. One stack may be consumed when that status takes effect.',
            cardTermDescription('Charm', false, 'en'),
            cardTermDescription('Aftershocks', false, 'en', undefined, status => relicStatusConsumptionBonus(player, status)),
            '',
            `Draw pile: Normally, you draw ${TURN_START_DRAW_COUNT} cards at turn start. When the draw pile runs out, shuffle the discard pile back in.`,
          ],
      {
        fontFamily: GAME_FONT,
        fontSize: '18px',
        color: '#e5edf7',
        wordWrap: { width: 730, useAdvancedWrap: true },
        lineSpacing: 7,
      },
    );

    const back = button(640, 610, 220, 42, uiText('Back', '戻る'), close, true, 'back');
    page.add([panel, title, helpText, back]);
  });
}
