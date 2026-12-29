import { configureFlavors } from '../models/reactionOverrides';
import { FLAVOR_EVENTS, type BattleFlavorEntry, type BattleFlavorEvent, type BattleFlavorSet } from '../models/types';
import { text as l } from '../models/localization';
import { condition } from './effectBuilders';

export const GLOBAL_FLAVORS: BattleFlavorSet = {
  [FLAVOR_EVENTS.Battle.PortraitSigilTouch]: [
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'sigilAroused', value: false }), condition('flavorValue', 'lte', { valueKey: 'touchCount', value: 2 }), condition('status', 'has', { target: 'player', status: 'MultipleOrgasmsTorture' }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', bubble: 'pulse', cry: 'lean', text: l('(No, deep inside again!)', '（うそ、また奥がっ！）') },
        { kind: 'quote', bubble: 'pulse', cry: 'lean', text: l('(...What is this!?)', '（……なんなのぉっ！？）') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'sigilAroused', value: false }), condition('flavorValue', 'lte', { valueKey: 'touchCount', value: 2 }), condition('status', 'has', { target: 'player', status: 'MultipleOrgasmsTorture' })],
      lines: [
        { kind: 'quote', bubble: 'pulse', cry: 'waist', text: l('"I’m at my limit...♡ But it aches...♡"', '「限界、なのに……♡ 疼いて……♡」') },
        { kind: 'quote', bubble: 'pulse', cry: 'waist', text: l('"Ah... Aaaah..."', '「あ゛っ…… ぁぁあぁ…」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'sigilAroused', value: false }), condition('flavorValue', 'eq', { valueKey: 'touchCount', value: 3 }), condition('status', 'has', { target: 'player', status: 'MultipleOrgasmsTorture' }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', bubble: 'pulse', cry: 'lean', text: l('(I’m already at my limit♡)', '（もぉ゛限界なのにっ♡）') },
        { kind: 'quote', bubble: 'pulse', cry: 'lean', text: l('(Don’t mess with my body...)', '（身体おがじぐ しないでよぉっ…）') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'sigilAroused', value: false }), condition('flavorValue', 'eq', { valueKey: 'touchCount', value: 3 }), condition('status', 'has', { target: 'player', status: 'MultipleOrgasmsTorture' })],
      lines: [
        { kind: 'quote', bubble: 'pulse', cry: 'double', text: l('"I can’t take any more...♡"', '「もぉ゛限界なんですっ……♡」') },
        { kind: 'quote', bubble: 'pulse', cry: 'double', text: l('"Stop messing with my body...!♡"', '「身体おがじぐ しないでよぉっ…… ！♡」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'gte', { valueKey: 'touchCount', value: 1 }), condition('status', 'has', { target: 'player', status: 'DesperateToCum' })],
      lines: [
        { kind: 'quote', bubble: 'heart', cry: 'waist', text: l('(I want to come♡ So badly♡♡)', '（イきたい♡イきたいイきたい♡♡）') },
        { kind: 'quote', bubble: 'heart', cry: 'waist', text: l('(I want to come♡)', '（イきたい♡）') },
        { kind: 'quote', bubble: 'heart', cry: 'waist', text: l('(I want to come, I want to come♡♡)', '（イきたいイきたい♡♡）') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'sigilAroused', value: false }), condition('flavorValue', 'gte', { valueKey: 'touchCount', value: 1 }), condition('playerState', 'has', { playerState: 'Aroused' })],
      lines: [
        { kind: 'quote', bubble: 'heart', cry: 'waist', text: l('(I’m scared of what else this will do to me)', '（これ以上変にされるの怖いよぉ）') },
        { kind: 'quote', bubble: 'heart', cry: 'waist', text: l('(That mark♡ It’s too much♡♡)', '（いんもんっ♡ ヤバすぎるよっ♡♡）') },
        { kind: 'quote', bubble: 'heart', cry: 'waist', text: l('(This is bad♡♡)', '（これダメなやつだ♡♡）') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'sigilAroused', value: true }), condition('flavorValue', 'gte', { valueKey: 'touchCount', value: 1 }), condition('playerState', 'has', { playerState: 'Aroused' })],
      lines: [
        { kind: 'quote', bubble: 'heart', cry: 'waist', text: l('(This...♡ This feeling...♡♡)', '（このっ…♡ こんなのっ…♡♡）') },
        { kind: 'quote', bubble: 'heart', cry: 'waist', text: l('(My god♡ Take this mark off♡♡)', '（淫神さまっ♡ 淫紋取ってよっ♡♡）') },
        { kind: 'quote', bubble: 'heart', cry: 'waist', text: l('(I...♡♡ can’t think anymore...♡)', '（もう…♡♡ なにも 考えられない……♡）') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'sigilAroused', value: false }), condition('flavorValue', 'eq', { valueKey: 'touchCount', value: 1 }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', text: l('"Ngh."', '「んっ」') },
        { kind: 'quote', cry: 'twitch', text: l('"Mmph!?"', '「んぶっ！？」') },
        { kind: 'quote', cry: 'sharp', text: l('"...!?"', '「…！？」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'sigilAroused', value: false }), condition('flavorValue', 'eq', { valueKey: 'touchCount', value: 1 })],
      lines: [
        { kind: 'quote', text: l('"Ngh."', '「んっ」') },
        { kind: 'quote', cry: 'sharp', text: l('"What!?"', '「何！？」') },
        { kind: 'quote', cry: 'sharp', text: l('"...!?"', '「…！？」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'sigilAroused', value: false }), condition('flavorValue', 'eq', { valueKey: 'touchCount', value: 2 }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', cry: 'loose', text: l('"(It is getting hot inside...)"', '「(奥が…熱いっ)」') },
        { kind: 'quote', cry: 'loose', text: l('"Ngh♡"', '「んっ♡」') },
        { kind: 'quote', cry: 'sharp', text: l('"...!♡"', '「…っ！♡」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'sigilAroused', value: false }), condition('flavorValue', 'eq', { valueKey: 'touchCount', value: 2 })],
      lines: [
        { kind: 'quote', cry: 'sharp', text: l('"It is getting hot inside..."', '「奥が…熱いっ」') },
        { kind: 'quote', cry: 'loose', text: l('"Ngh♡"', '「んっ♡」') },
        { kind: 'quote', cry: 'sharp', text: l('"...!♡"', '「…っ！♡」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'sigilAroused', value: false }), condition('flavorValue', 'eq', { valueKey: 'touchCount', value: 3 }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', cry: 'waist', text: l('"(No... I cannot control it♡)"', '「(ダメ……制御できないっ♡)」') },
        { kind: 'quote', cry: 'twitch', text: l('"(Nnhaa♡... why all of a sudden!?)"', '「(んぁあっ♡……なんで急にっ！？)」') },
        { kind: 'quote', cry: 'loose', text: l('"(My body... feels strange♡)"', '「(体が……変っ♡)」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'sigilAroused', value: false }), condition('flavorValue', 'eq', { valueKey: 'touchCount', value: 3 })],
      lines: [
        { kind: 'quote', cry: 'waist', text: l('"No... I cannot control it♡"', '「ダメ……制御できないっ♡」') },
        { kind: 'quote', cry: 'twitch', text: l('"Nnhaa♡... why all of a sudden!?"', '「んぁあっ♡……なんで急にっ！？」') },
        { kind: 'quote', cry: 'sharp', text: l('"My body... feels strange♡"', '「体が……変っ♡」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'sigilAroused', value: true }), condition('flavorValue', 'eq', { valueKey: 'touchCount', value: 1 })],
      lines: [
        { kind: 'quote', text: l('"......♡"', '「……♡」') },
        { kind: 'quote', cry: 'sharp', text: l('"...!?"', '「…っ！？」') },
        { kind: 'quote', cry: 'sharp', text: l('"No♡"', '「いやっ♡」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'sigilAroused', value: true }), condition('flavorValue', 'eq', { valueKey: 'touchCount', value: 2 }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', text: l('"......♡♡"', '「……♡♡」') },
        { kind: 'quote', cry: 'waist', text: l('"(I might not be able to take this...)"', '「(ダメ…かも…)」') },
        { kind: 'quote', cry: 'loose', text: l('"(Something is wrong with my body...♡)"', '「(体がおかしいよ…♡)」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'sigilAroused', value: true }), condition('flavorValue', 'eq', { valueKey: 'touchCount', value: 2 })],
      lines: [
        { kind: 'quote', text: l('"......♡♡"', '「……♡♡」') },
        { kind: 'quote', cry: 'waist', text: l('"I might not be able to take this..."', '「ダメ…かも…」') },
        { kind: 'quote', cry: 'sharp', text: l('"Something is wrong with my body...♡"', '「体がおかしいよ…♡」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'sigilAroused', value: true }), condition('flavorValue', 'eq', { valueKey: 'touchCount', value: 3 }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', cry: 'waist', text: l('"(I know I should not...♡)"', '「(ダメなのに……♡)」') },
        { kind: 'quote', cry: 'waist', text: l('"(Ah... please...♡)"', '「(あぁ……お願い……♡)」') },
        { kind: 'quote', cry: 'twitch', text: l('"(I cannot hold back!!♡)"', '「(我慢できないっ！！♡)」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'sigilAroused', value: true }), condition('flavorValue', 'eq', { valueKey: 'touchCount', value: 3 })],
      lines: [
        { kind: 'quote', cry: 'sharp', text: l('"I know I should not...♡"', '「ダメなのに……♡」') },
        { kind: 'quote', cry: 'waist', text: l('"Ah... please...♡"', '「あぁ……お願い……♡」') },
        { kind: 'quote', cry: 'twitch', text: l('"I cannot hold back!!♡"', '「我慢できないっ！！♡」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'sigilAroused', value: true }), condition('flavorValue', 'gte', { valueKey: 'touchCount', value: 4 }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', cry: 'loose', text: l('"(I cannot take it anymore♡ I cannot hold back♡♡)"', '「（もうだめ♡我慢無理♡♡）」') },
        { kind: 'quote', cry: 'twitch', text: l('"(Nnngh♡♡♡♡)"', '「（～～っ♡♡♡♡）」') },
        { kind: 'quote', cry: 'waist', text: l('"(...Hahh♡♡ ...hahh♡♡)"', '「（…はあっ♡♡ ……っはあっ♡♡）」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'sigilAroused', value: true }), condition('flavorValue', 'gte', { valueKey: 'touchCount', value: 4 })],
      lines: [
        { kind: 'quote', cry: 'twitch', text: l('"I cannot take it anymore♡ I cannot hold back♡♡"', '「もうだめ♡我慢無理♡♡」') },
        { kind: 'quote', cry: 'twitch', text: l('"Nnngh♡♡♡♡"', '「～～っ♡♡♡♡」') },
        { kind: 'quote', cry: 'waist', text: l('"...Hahh♡♡ ...hahh♡♡"', '「…はあっ♡♡ ……っはあっ♡♡」') },
      ],
    },
  ],
  [FLAVOR_EVENTS.Battle.PortraitBodyTouch]: [
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'prologueTouch', value: false }), condition('flavorValue', 'eq', { valueKey: 'touchCount', value: 1 }), condition('status', 'has', { target: 'player', status: 'MultipleOrgasmsTorture' }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', bubble: 'pulse', cry: 'lean', text: l('"Mmph♡"', '「お゛ごっ♡」') },
        { kind: 'quote', bubble: 'pulse', cry: 'lean', text: l('(Too many times!? My body moves on its own♡)', '（イキすぎて変っ！？ 身体が勝手にっ♡）') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'prologueTouch', value: false }), condition('flavorValue', 'eq', { valueKey: 'touchCount', value: 1 }), condition('status', 'has', { target: 'player', status: 'MultipleOrgasmsTorture' })],
      lines: [
        { kind: 'quote', bubble: 'honey', cry: 'double', text: l('"Ohh♡♡"', '「ぉお゛っ♡♡」') },
        { kind: 'quote', bubble: 'honey', cry: 'double', text: l('"Aah... Aaaah♡♡"', '「ぁあ゛っ……ぁあ゛あ゛あ♡♡」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'prologueTouch', value: false }), condition('flavorValue', 'eq', { valueKey: 'touchCount', value: 2 }), condition('status', 'has', { target: 'player', status: 'MultipleOrgasmsTorture' }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', bubble: 'pulse', cry: 'lean', text: l('(I’m...♡ broken...♡)', '（あたしっ…♡ 壊れちゃった…♡）') },
        { kind: 'quote', bubble: 'pulse', cry: 'lean', text: l('(Aah♡♡ I can’t breathe♡♡)', '（ぁああっ♡♡ 息が出来ないっ♡♡）') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'prologueTouch', value: false }), condition('flavorValue', 'eq', { valueKey: 'touchCount', value: 2 }), condition('status', 'has', { target: 'player', status: 'MultipleOrgasmsTorture' })],
      lines: [
        { kind: 'quote', bubble: 'honey', cry: 'double', text: l('"Nnnghh♡♡"', '「んぉお゛お゛お゛っ♡♡」') },
        { kind: 'quote', bubble: 'honey', cry: 'double', text: l('"I’m already... coming♡♡"', '「もぉ゛っ……イっでるってぇ゛♡♡」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'prologueTouch', value: false }), condition('flavorValue', 'gte', { valueKey: 'touchCount', value: 1 }), condition('flavorValue', 'lte', { valueKey: 'touchCount', value: 2 }), condition('status', 'has', { target: 'player', status: 'DesperateToCum' }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', bubble: 'heart', cry: 'waist', text: l('(There it is♡♡)', '（来たぁああ♡♡）') },
        { kind: 'quote', bubble: 'heart', cry: 'waist', text: l('(So good♡ More♡♡)', '（気持ちぃっ♡ もっとっ♡♡）') },
        { kind: 'quote', bubble: 'heart', cry: 'waist', text: l('(This is amazing♡♡)', '（これすごいっ♡♡）') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'prologueTouch', value: false }), condition('flavorValue', 'gte', { valueKey: 'touchCount', value: 1 }), condition('flavorValue', 'lte', { valueKey: 'touchCount', value: 2 }), condition('status', 'has', { target: 'player', status: 'DesperateToCum' })],
      lines: [
        { kind: 'quote', bubble: 'honey', cry: 'double', text: l('"Nnaaaah♡♡"', '「んぁああああっ♡♡」') },
        { kind: 'quote', bubble: 'honey', cry: 'double', text: l('"Ah♡♡ More♡♡"', '「ぁあっ♡♡ もっとっ♡♡」') },
        { kind: 'quote', bubble: 'honey', cry: 'double', text: l('"It’s incredible♡♡"', '「すごいのぉっ♡♡」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'touchCount', value: 1 }), condition('flavorValue', 'eq', { valueKey: 'prologueTouchDebilitated', value: true }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', text: l('"(...Mm...?)"', '「（……ん…？）」') },
        { kind: 'quote', text: l('"(...What...?)"', '「（……なに……）」') },
        { kind: 'quote', text: l('"(...?)"', '「（……？）」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'touchCount', value: 1 }), condition('flavorValue', 'eq', { valueKey: 'prologueTouchDebilitated', value: true })],
      lines: [
        { kind: 'quote', text: l('"...Mm...?"', '「……ん…？」') },
        { kind: 'quote', text: l('"...What...?"', '「……なに……」') },
        { kind: 'quote', text: l('"...?"', '「……？」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'touchCount', value: 1 }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', text: l('"Mm...?"', '「ん……？」') },
        { kind: 'quote', text: l('"(...? It feels like someone is touching me.)"', '「(……？ 触られてるような？)」') },
        { kind: 'quote', cry: 'sharp', text: l('"Mmmph!"', '「んむぅ！」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'touchCount', value: 1 })],
      lines: [
        { kind: 'quote', text: l('"Mm...?"', '「ん……？」') },
        { kind: 'quote', text: l('"(...? It feels like someone is touching me.)"', '「(……？ 触られてるような？)」') },
        { kind: 'quote', cry: 'loose', text: l('"Huh... something feels strange..."', '「あれ……なんか変…」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'touchCount', value: 2 }), condition('flavorValue', 'eq', { valueKey: 'prologueTouchDebilitated', value: true }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', cry: 'loose', text: l('"(......)"', '「（……っ）」') },
        { kind: 'quote', cry: 'lean', text: l('"(...Stop...)"', '「（……やめ……て……）」') },
        { kind: 'quote', cry: 'waist', text: l('"(My body... will not move...)"', '「（身体……動かない、のに……）」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'touchCount', value: 2 }), condition('flavorValue', 'eq', { valueKey: 'prologueTouchDebilitated', value: true })],
      lines: [
        { kind: 'quote', cry: 'loose', text: l('"......"', '「……っ」') },
        { kind: 'quote', cry: 'lean', text: l('"...Stop..."', '「……やめ……て……」') },
        { kind: 'quote', cry: 'twitch', text: l('"My body... will not move..."', '「身体……動かない、のに……」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'touchCount', value: 2 }), condition('flavorValue', 'eq', { valueKey: 'touchPartIsM', value: false }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', cry: 'twitch', text: l('"Mmph... mmmph!!"', '「んぶっ…んむぅう！！」') },
        { kind: 'quote', cry: 'twitch', text: l('"Nngh...! (What are you doing!?)"', '「んぐっ……！（なにしてるのっ！？）」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'touchCount', value: 2 }), condition('flavorValue', 'eq', { valueKey: 'touchPartIsM', value: false }), condition('playerState', 'has', { playerState: 'Breathless' })],
      lines: [
        { kind: 'quote', cry: 'twitch', text: l('"Hah... hah... hah!!"', '「はぁ…はぁ…はぁっ！！」') },
        { kind: 'quote', cry: 'twitch', text: l('"No... my body is acting strange!"', '「いやっ……身体っ…おかしくなってる！」') },
        { kind: 'quote', cry: 'twitch', text: l('"I hate this already..."', '「もうっ…嫌なのに……」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'touchCount', value: 2 }), condition('flavorValue', 'eq', { valueKey: 'touchPartIsM', value: false })],
      lines: [
        { kind: 'quote', cry: 'sharp', text: l('"Ngh...!!"', '「んっ…！！」') },
        { kind: 'quote', cry: 'sharp', text: l('"(...!? Someone is definitely touching me!)"', '「(……！？ 絶対触られてるっ！)」') },
        { kind: 'quote', cry: 'twitch', text: l('"No... my body is moving on its own!"', '「いやっ……身体が勝手に！」') },
        { kind: 'quote', cry: 'loose', text: l('"It might feel good..."', '「きもちいいかも……」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'touchCount', value: 2 }), condition('flavorValue', 'eq', { valueKey: 'touchPartIsM', value: true }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', cry: 'sharp', text: l('"Mmmwah♡... slurp♡"', '「んぢゅっ♡…じゅる♡」') },
        { kind: 'quote', cry: 'waist', text: l('"(The back of my throat is... tingling...♡)"', '「(喉の奥が…痺れて……♡)」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'touchCount', value: 2 }), condition('flavorValue', 'eq', { valueKey: 'touchPartIsM', value: true })],
      lines: [
        { kind: 'quote', cry: 'sharp', text: l('"Mmmwah...♡"', '「んちゅ…っ♡」') },
        { kind: 'quote', cry: 'waist', text: l('"(My tongue is... tingling...♡)"', '「(舌が…痺れて……♡)」') },
      ],
    },
  ],
  [FLAVOR_EVENTS.Battle.PortraitHeadTouch]: [
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'prologueTouch', value: false }), condition('flavorValue', 'gte', { valueKey: 'touchCount', value: 1 }), condition('status', 'has', { target: 'player', status: 'MultipleOrgasmsTorture' }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', bubble: 'pulse', cry: 'lean', text: l('"Mmph♡"', '「お゛ごっ♡」') },
        { kind: 'quote', bubble: 'pulse', cry: 'lean', text: l('"Nnghh..."', '「ぅぐう゛っ……」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'prologueTouch', value: false }), condition('flavorValue', 'gte', { valueKey: 'touchCount', value: 1 }), condition('status', 'has', { target: 'player', status: 'MultipleOrgasmsTorture' })],
      lines: [
        { kind: 'quote', bubble: 'pulse', cry: 'waist', text: l('"Ohh...♡"', '「ぅお゛……♡」') },
        { kind: 'quote', bubble: 'pulse', cry: 'waist', text: l('"Ah... Aah..."', '「あ゛っ……ぁあ゛っ…」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'prologueTouch', value: false }), condition('flavorValue', 'gte', { valueKey: 'touchCount', value: 1 }), condition('status', 'has', { target: 'player', status: 'DesperateToCum' })],
      lines: [
        { kind: 'quote', bubble: 'heart', cry: 'waist', text: l('(I want to come♡ So badly♡♡)', '（イきたい♡イきたいイきたい♡♡）') },
        { kind: 'quote', bubble: 'heart', cry: 'waist', text: l('(I want to come♡)', '（イきたい♡）') },
        { kind: 'quote', bubble: 'heart', cry: 'waist', text: l('(I want to come, I want to come♡♡)', '（イきたいイきたい♡♡）') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'prologueBeforeTurn3', value: true })],
      lines: [
        { kind: 'quote', text: l('"......"', '「……」') },
        { kind: 'quote', text: l('"...?"', '「……？」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'prologueBeforeTurn3', value: false }), condition('flavorValue', 'eq', { valueKey: 'prologueTouchDebilitated', value: true }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', text: l('"(...Huh...?)"', '「（……え…？）」') },
        { kind: 'quote', text: l('"(...What...?)"', '「（……なに……？）」') },
        { kind: 'quote', text: l('"(Are you... touching me...?)"', '「（……触ってる、の……？）」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'prologueBeforeTurn3', value: false }), condition('flavorValue', 'eq', { valueKey: 'prologueTouchDebilitated', value: true })],
      lines: [
        { kind: 'quote', text: l('"...Huh...?"', '「……え…？」') },
        { kind: 'quote', text: l('"...What...?"', '「……なに……？」') },
        { kind: 'quote', text: l('"Are you... touching me...?"', '「……触ってる、の……？」') },
      ],
    },
    {
      conditions: [condition('bodyPartStatus', 'has', { parts: ['V', 'A'], bodyPartStatusKinds: ['insert', 'intruded'] }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', text: l('"(Ngh...)"', '「（んっ…）」') },
        { kind: 'quote', text: l('"(...!)"', '「（…っ！）」') },
        { kind: 'quote', text: l('"(What’s happening to me!?)"', '「（なにされてるのっ！？）」') },
      ],
    },
    {
      conditions: [condition('bodyPartStatus', 'has', { parts: ['V', 'A'], bodyPartStatusKinds: ['insert', 'intruded'] }), condition('flavorValue', 'eq', { valueKey: 'touchCount', value: 1 })],
      lines: [
        { kind: 'quote', text: l('"Ngh..."', '「んっ…」') },
        { kind: 'quote', text: l('"...!"', '「…っ！」') },
        { kind: 'quote', text: l('"What’s happening to me!?"', '「なにされてるのっ！？」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'touchCount', value: 1 }), condition('flavorValue', 'eq', { valueKey: 'touchHeldOrBreathless', value: true }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', text: l('(...Don’t♡)', '（…だめっ♡）') },
        { kind: 'quote', text: l('"Nnh..."', '「んっ…」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'touchCount', value: 1 }), condition('flavorValue', 'eq', { valueKey: 'touchHeldOrBreathless', value: true })],
      lines: [
        { kind: 'quote', text: l('"...Don’t♡"', '「…だめっ♡」') },
        { kind: 'quote', text: l('"Nnh..."', '「んっ…」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'touchCount', value: 1 }), condition('playerState', 'has', { playerState: 'Aroused' }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', text: l('(...Something feels...♡)', '（…なんか…♡）') },
        { kind: 'quote', text: l('"Nnh...♡"', '「んっ…♡」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'touchCount', value: 1 }), condition('playerState', 'has', { playerState: 'Aroused' })],
      lines: [
        { kind: 'quote', text: l('"...Aah♡"', '「……ぁあ♡」') },
        { kind: 'quote', text: l('"Nnh...♡"', '「んっ…♡」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'touchCount', value: 1 })],
      lines: [
        { kind: 'quote', text: l('"...?"', '「……？」') },
        { kind: 'quote', text: l('"Hm?"', '「ん？」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'gte', { valueKey: 'touchCount', value: 2 }), condition('flavorValue', 'eq', { valueKey: 'touchHeld', value: true }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', text: l('(I’m about to come...♡)', '（…今イきそうなのにっ♡）') },
        { kind: 'quote', text: l('(No... I can feel that all over...♡)', '（だめ…からだ、響いて…♡）') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'gte', { valueKey: 'touchCount', value: 2 }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', text: l('"Mmmm~"', '「んん～」') },
        { kind: 'quote', cry: 'sharp', text: l('"Mngh."', '「んぐっ」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'gte', { valueKey: 'touchCount', value: 2 }), condition('playerState', 'has', { playerState: 'Breathless' })],
      lines: [
        { kind: 'quote', cry: 'sharp', text: l('"Hah♡ hah♡"', '「はっ♡ はっ♡」') },
        { kind: 'quote', cry: 'loose', text: l('"Hah... hah... hah..."', '「はぁ…はぁ…はぁっ」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'gte', { valueKey: 'touchCount', value: 2 }), condition('flavorValue', 'eq', { valueKey: 'touchHeld', value: true })],
      lines: [
        { kind: 'quote', text: l('"...I’m trying not to come right now♡"', '「…今イくの我慢してるからっ♡」') },
        { kind: 'quote', text: l('"Wait, not now...♡"', '「まっ、今ダメっ…♡」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'gte', { valueKey: 'touchCount', value: 2 }), condition('playerState', 'has', { playerState: 'Aroused' })],
      lines: [
        { kind: 'quote', cry: 'sharp', text: l('"Mmm♡"', '「んん♡」') },
        { kind: 'quote', text: l('"Are you... petting me?♡"', '「撫でられてるの……？♡」') },
      ],
    },
    {
      conditions: [condition('bodyPartStatus', 'has', { parts: ['V', 'A'], bodyPartStatusKinds: ['insert', 'intruded'] })],
      lines: [
        { kind: 'quote', text: l('"Ngh..."', '「んっ…」') },
        { kind: 'quote', text: l('"...!"', '「…っ！」') },
        { kind: 'quote', text: l('"What’s happening to me!?"', '「なにされてるのっ！？」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'gte', { valueKey: 'touchCount', value: 2 })],
      lines: [
        { kind: 'quote', text: l('"......"', '「……。」') },
        { kind: 'quote', text: l('"Hehe..."', '「えへへ…」') },
        { kind: 'quote', text: l('"Mm."', '「んっ」') },
        { kind: 'quote', text: l('"Come on..."', '「も～…」') },
        { kind: 'quote', text: l('"Mmm."', '「んー」') },
      ],
    },
  ],
  [FLAVOR_EVENTS.Battle.PlayerEpDamageUnfelt]: [
    {
      conditions: [condition('flavorValue', 'gte', { valueKey: 'partCount', value: 2 })],
      lines: [{ kind: 'narration', text: l("{player}'s body does not seem to feel it yet.", '{player}の身体はまだ感じないようだ。') }],
    },
    {
      lines: [{ kind: 'narration', text: l("{player} does not seem to feel anything in her {defaultPart} yet.", '{player}の{defaultPart}はまだ感じないようだ。') }],
    },
  ],
  [FLAVOR_EVENTS.Battle.Won]: [
    { kind: 'system', text: l('Battle won', '戦闘に勝利') },
  ],
  [FLAVOR_EVENTS.Battle.PlayerTurnStart]: [
    { kind: 'system', text: l('==== Your turn ====', '==== あなたのターン ====') },
  ],
  [FLAVOR_EVENTS.Battle.EnemyTurnStart]: [
    { kind: 'system', text: l('==== Enemy turn ====', '==== 敵のターン ====') },
  ],
  [FLAVOR_EVENTS.Battle.ContinuousOrgasms]: [
    { kind: 'narration', text: l(
      'She is swept away by relentless waves of orgasm, unable to come back to herself.',
      '絶え間なく押し寄せる絶頂の波にのまれ戻ってこられない。',
    ) },
  ],
  [FLAVOR_EVENTS.Battle.PlayerOrgasmAfterglow]: [
    { kind: 'system', text: l(
      'The afterglow of the previous orgasm leaves her unable to hold back.',
      '前回の絶頂の余韻で、イくのを我慢できない。',
    ) },
  ],
  [FLAVOR_EVENTS.Battle.PlayerOrgasmFirstQuote]: [
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'cravingReleased', value: true }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', text: l('"(Nnngh!♡♡ ...I came!♡ I came already!♡)"', '「（んぅううう！♡♡ ……イった！♡ もうイった！♡ ）」') },
        { kind: 'quote', text: l('"(Nnnooh... I get it... enough!♡♡)"', '「（んお゛おっ……わがっだ…もぉ゛いい！♡♡）」') },
        { kind: 'quote', text: l('"(I’m coooming♡♡♡ ...Hah♡ Hah...♡)"', '「（いくぅううう♡♡♡ ……はぁ♡ はぁ…♡）」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'cravingReleased', value: true })],
      lines: [
        { kind: 'quote', text: l('"Nnngh!♡♡ ...I came!♡ I came already!♡"', '「んぅううう！♡♡ ……イった！♡ もうイった！♡ 」') },
        { kind: 'quote', text: l('"Nnnooh... I get it... enough!♡♡"', '「んお゛おっ……わがっだ…もぉ゛いい！♡♡」') },
        { kind: 'quote', text: l('"I’m coooming♡♡♡ ...Hah♡ Hah...♡"', '「いくぅううう♡♡♡ ……はぁ♡ はぁ…♡」') },
      ],
    },
    {
      conditions: [condition('status', 'has', { target: 'player', statuses: ['ExtremeFatigue', 'Starvation'] }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', text: l('"(...No strength left...)"', '「（……力が……）」') },
      ],
    },
    {
      conditions: [condition('status', 'has', { target: 'player', statuses: ['ExtremeFatigue', 'Starvation'] })],
      lines: [
        { kind: 'quote', text: l('"...Ah..."', '「……ぁ……っ」') },
      ],
    },
    {
      conditions: [condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', text: l('"(Nngh... I\'m going to cum...!)"', '「（……んっ……イく……っ！）」'), acting: ['breathless', 'battered', 'general'] },
        { kind: 'quote', text: l('"(I\'m going to cum... I\'m cumming!)"', '「（イっちゃう………………イくっ！）」'), acting: ['aroused', 'general'] },
        { kind: 'quote', text: l('"(No...! I\'m going to cum♡)"', '「（だめ…………っ！……イく♡）」'), acting: ['breathless', 'aroused', 'general'] },
        { kind: 'quote', text: l('"(I\'m cumming! I\'m going to cum!)"', '「（イきます！……イっく！）」'), acting: ['general'] },
        { kind: 'quote', text: l('"(I\'m about to cum... I\'m cumming!)"', '「（イきそう……イく！）」'), acting: ['aroused'] },
        { kind: 'quote', text: l('"(Wait♡ just a second♡ I\'m going to cum!)"', '「（ちょっと♡ 待って♡ イくっ！）」'), acting: ['breathless'], conditions: [condition('flavorValue', 'eq', { valueKey: 'epDamageFromCard', value: false })] },
        { kind: 'quote', text: l('"(This is bad... I\'m cumming... nnngh♡!)"', '「（ヤバっ……イくっ……んんっ♡！）」'), acting: ['aroused', 'general'] },
        { kind: 'quote', text: l('"(I\'m cumming! ...hah...♡ hah...♡!)"', '「（イくっ！……っ……はぁ……♡ はぁ……♡！）」'), acting: ['breathless', 'battered', 'aroused'] },
        { kind: 'quote', text: l('"(Nngh, aaahhh♡)"', '「（んっ、～ぁ～～～っ♡）」'), acting: ['craving', 'aroused', 'general'] },
        { kind: 'quote', text: l('"(Ah... ah! Ah, aah, nnhaaah♡♡)"', '「（あ…っ……あっ！あっ、ぁ、んあぁ～～♡♡）」'), acting: ['craving', 'aroused'] },
        { kind: 'quote', text: l('"(Oooooh!!♡♡)"', '「（おおお゛お゛お゛っ！！♡♡）」'), acting: ['hell', 'torture'] },
        { kind: 'quote', text: l('"(I’m cooooming!!!♡)"', '「（いぐううう゛う゛う゛う゛！！！♡）」'), acting: ['hell', 'torture'] },
        { kind: 'quote', text: l('"(No♡ Oh...♡ I’m coming!!)"', '「（ぃ゛やっ♡、お゛っ…♡ いぐっ！！）」'), acting: ['hell', 'torture'] },
        { kind: 'quote', text: l('"(Please... have mercy...!)"', '「（お願い……もう、許して……！）」'), acting: ['torture'] },
        { kind: 'quote', text: l('"(It had finally settled down...)"', '「（せっかく……おさまってきたのに……）」'), acting: ['hell'] },
        { kind: 'quote', text: l('"(I’ve been waiting for this...♡)"', '「（これ……待ってたんだ……♡）」'), acting: ['craving'] },
      ],
    },
    {
      lines: [
        { kind: 'quote', text: l('"Nngh... I\'m going to cum...!"', '「……んっ……イく……っ！」'), acting: ['breathless', 'battered', 'general'] },
        { kind: 'quote', text: l('"I\'m going to cum... I\'m cumming!"', '「イっちゃう………………イくっ！」'), acting: ['aroused', 'general'] },
        { kind: 'quote', text: l('"No...! I\'m going to cum♡"', '「だめ…………っ！……イく♡」'), acting: ['breathless', 'aroused', 'general'] },
        { kind: 'quote', text: l('"I\'m cumming! I\'m going to cum!"', '「イきます！……イっく！」'), acting: ['general'] },
        { kind: 'quote', text: l('"I\'m about to cum... I\'m cumming!"', '「イきそう……イく！」'), acting: ['aroused'] },
        { kind: 'quote', text: l('"Wait♡ just a second♡ I\'m going to cum!"', '「ちょっと♡ 待って♡ イくっ！」'), acting: ['breathless'], conditions: [condition('flavorValue', 'eq', { valueKey: 'epDamageFromCard', value: false })] },
        { kind: 'quote', text: l('"This is bad... I\'m cumming... nnngh♡!"', '「ヤバっ……イくっ……んんっ♡！」'), acting: ['aroused', 'general'] },
        { kind: 'quote', text: l('"I\'m cumming! ...hah...♡ hah...♡!"', '「イくっ！……っ……はぁ……♡ はぁ……♡！」'), acting: ['breathless', 'battered', 'aroused'] },
        { kind: 'quote', text: l('"Nngh, aaahhh♡"', '「んっ、～ぁ～～～っ♡」'), acting: ['craving', 'aroused', 'general'] },
        { kind: 'quote', text: l('"Ah... ah! Ah, aah, nnhaaah♡♡"', '「あ…っ……あっ！あっ、ぁ、んあぁ～～♡♡」'), acting: ['craving', 'aroused'] },
        { kind: 'quote', text: l('"Oooooh!!♡♡"', '「おおお゛お゛お゛っ！！♡♡」'), acting: ['hell', 'torture'] },
        { kind: 'quote', text: l('"I’m cooooming!!!♡"', '「いぐううう゛う゛う゛う゛！！！♡」'), acting: ['hell', 'torture'] },
        { kind: 'quote', text: l('"No♡ Oh...♡ I’m coming!!"', '「ぃ゛やっ♡、お゛っ…♡ いぐっ！！」'), acting: ['hell', 'torture'] },
        { kind: 'quote', text: l('"Ahh... no more...!"', '「あ゛っ……もぉ、やだぁっ……！」'), acting: ['torture'] },
        { kind: 'quote', text: l('"Oh no... it’s starting again!"', '「うそ……また始まるの……っ！」'), acting: ['hell'] },
        { kind: 'quote', text: l('"Finally...♡"', '「やっと……っ♡」'), acting: ['craving'] },
      ],
    },
  ],
  [FLAVOR_EVENTS.Battle.PlayerOrgasmFirst]: [
    { kind: 'system', text: l('{player} has cum', '{player}はイってしまった') },
  ],
  [FLAVOR_EVENTS.Battle.PlayerOrgasmRepeatQuote]: [
    {
      conditions: [condition('status', 'has', { target: 'player', statuses: ['ExtremeFatigue', 'Starvation'] }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', text: l('"(...No strength left...)"', '「（……力が……）」') },
      ],
    },
    {
      conditions: [condition('status', 'has', { target: 'player', statuses: ['ExtremeFatigue', 'Starvation'] })],
      lines: [
        { kind: 'quote', text: l('"...Ah..."', '「……ぁ……っ」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'flashCount', value: 4 }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', text: l('"(Again?...Ngh♡! I\'ve just cum...!)"', '「（ぁ、また…？……っぐ♡！ さっきイったばかりなのに……！）」'), acting: ['breathless', 'general'] },
        { kind: 'quote', text: l('"(Ngh... it is coming again♡♡!)"', '「（んっ……また、キちゃう～～♡♡！）」'), acting: ['craving', 'aroused', 'general'] },
        { kind: 'quote', text: l('"(Wait...♡ I have not recovered yet...!)"', '「（待って……♡ まだ戻れてないのに……！）」'), acting: ['breathless', 'battered'], conditions: [condition('flavorValue', 'eq', { valueKey: 'epDamageFromCard', value: false })] },
        { kind: 'quote', text: l('"(No...♡♡ another orgasm already...! ...Ngh!♡)"', '「（だめ……♡♡ もう次が……！ ……ぃぐぅ！♡）」'), acting: ['breathless', 'general'] },
        { kind: 'quote', text: l('"(Hah...♡ hah...♡♡♡ (I can\'t slow it down...!))"', '「（はっ……♡ はっ……♡♡♡ (イくのを止める暇がない……！)）」'), acting: ['breathless'] },
        { kind: 'quote', text: l('"(It keeps♡ rising...♡ again and again...!)"', '「（また♡ 上がってくる……♡ 何度も……！）」'), acting: ['craving', 'aroused'] },
        { kind: 'quote', text: l('"(Nn...♡♡ I\'m going to cum again...!)"', '「（んん……♡♡ またイくっ……！）」'), acting: ['craving', 'aroused', 'general'] },
        { kind: 'quote', text: l('"(My body has... not calmed down yet...!)"', '「（から、だが……まだ落ち着いてないのに……！）」'), acting: ['breathless', 'battered'] },
        { kind: 'quote', text: l('"(Coming!♡ So cruel... I can’t...)"', '「（いぐうう゛っ！♡ ひどぃっ……もうむりぃ…）」'), acting: ['hell'] },
        { kind: 'quote', text: l('"(Coming!♡♡ Help... help me!)"', '「（いぐっ！♡♡ 助けっ…助けてっ）」'), acting: ['hell'] },
        { kind: 'quote', text: l('"(I just came... nguuuuh!♡)"', '「（イっだばっか、んぐぅううっ！♡）」'), acting: ['hell'] },
        { kind: 'quote', text: l('"(Oh... oh! Nnnooh!!)"', '「（おお…、おお゛お゛！、んぉ゛お゛！！）」'), acting: ['torture'] },
        { kind: 'quote', text: l('"(Help me!♡ Oh... help me!♡♡)"', '「（だずげでっ！♡ お゛っ…だずげでっ！♡♡）」'), acting: ['torture'] },
        { kind: 'quote', text: l('"(Help me!♡ I’m coming again!♡)"', '「（だずげでっ！♡ まだイ゛ぐぅう゛！♡）」'), acting: ['torture'] },
        { kind: 'quote', text: l('"(Another one... I can’t hold out...!)"', '「（次が来る……もうもたないっ……）」'), acting: ['torture'] },
        { kind: 'quote', text: l('"(Again... how long will this last?)"', '「（まただ……どこまで続くの……？）」'), acting: ['hell'] },
        { kind: 'quote', text: l('"(I don’t want this to end...♡)"', '「（まだ……終わらなくていい……♡）」'), acting: ['craving'] },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'flashCount', value: 4 })],
      lines: [
        { kind: 'quote', text: l('"Again?...Ngh♡! I\'ve just cum...!"', '「ぁ、また…？……っぐ♡！ さっきイったばかりなのに……！」'), acting: ['breathless', 'general'] },
        { kind: 'quote', text: l('"Ngh... it is coming again♡♡!"', '「んっ……また、キちゃう～～♡♡！」'), acting: ['craving', 'aroused', 'general'] },
        { kind: 'quote', text: l('"Wait...♡ I have not recovered yet...!"', '「待って……♡ まだ戻れてないのに……！」'), acting: ['breathless', 'battered'], conditions: [condition('flavorValue', 'eq', { valueKey: 'epDamageFromCard', value: false })] },
        { kind: 'quote', text: l('"No...♡♡ another orgasm already...! ...Ngh!♡"', '「だめ……♡♡ もう次が……！ ……ぃぐぅ！♡」'), acting: ['breathless', 'general'] },
        { kind: 'quote', text: l('"Hah...♡ hah...♡♡♡ (I can\'t slow it down...!)"', '「はっ……♡ はっ……♡♡♡ (イくのを止める暇がない……！)」'), acting: ['breathless'] },
        { kind: 'quote', text: l('"It keeps♡ rising...♡ again and again...!"', '「また♡ 上がってくる……♡ 何度も……！」'), acting: ['craving', 'aroused'] },
        { kind: 'quote', text: l('"Nn...♡♡ I\'m going to cum again...!"', '「んん……♡♡ またイくっ……！」'), acting: ['craving', 'aroused', 'general'] },
        { kind: 'quote', text: l('"My body has... not calmed down yet...!"', '「から、だが……まだ落ち着いてないのに……！」'), acting: ['breathless', 'battered'] },
        { kind: 'quote', text: l('"Coming!♡ So cruel... I can’t..."', '「いぐうう゛っ！♡ ひどぃっ……もうむりぃ…」'), acting: ['hell'] },
        { kind: 'quote', text: l('"Coming!♡♡ Help... help me!"', '「いぐっ！♡♡ 助けっ…助けてっ」'), acting: ['hell'] },
        { kind: 'quote', text: l('"I just came... nguuuuh!♡"', '「イっだばっか、んぐぅううっ！♡」'), acting: ['hell'] },
        { kind: 'quote', text: l('"Oh... oh! Nnnooh!!"', '「おお…、おお゛お゛！、んぉ゛お゛！！」'), acting: ['torture'] },
        { kind: 'quote', text: l('"Help me!♡ Oh... help me!♡♡"', '「だずげでっ！♡ お゛っ…だずげでっ！♡♡」'), acting: ['torture'] },
        { kind: 'quote', text: l('"Help me!♡ I’m coming again!♡"', '「だずげでっ！♡ まだイ゛ぐぅう゛！♡」'), acting: ['torture'] },
        { kind: 'quote', text: l('"Wait... can’t... breathe...!"', '「待っ……息、できな……！」'), acting: ['torture'] },
        { kind: 'quote', text: l('"I knew it... it won’t stop!"', '「やっぱり……止まらないっ！」'), acting: ['hell'] },
        { kind: 'quote', text: l('"I can go again?♡"', '「もう一回……いいのっ？♡」'), acting: ['craving'] },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'flashCount', value: 3 }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', text: l('"(Again...♡ again...♡♡! I can\'t stop it...!)"', '「（また……♡ また……♡♡！ 止められない……！）」'), acting: ['aroused', 'general'] },
        { kind: 'quote', text: l('"(Ngh... my head is going blank...!)"', '「（んっ……頭がぼうっとする……！）」'), acting: ['breathless', 'battered', 'aroused'] },
        { kind: 'quote', text: l('"(No♡, no...!!♡♡ I am losing control...!)"', '「（だめ♡、だめ～～！！♡♡ ……理性が……！）」'), acting: ['breathless', 'general'] },
        { kind: 'quote', text: l('"(I\'ve just cum... why again...♡!)"', '「（今イったのに……なんでまた……♡！）」'), acting: ['breathless', 'general'] },
        { kind: 'quote', text: l('"(Hah...Ngh♡♡♡ it will not give me a break...!)"', '「（はぁっ……っぐ♡♡♡ 休ませてくれない……！）」'), acting: ['hell', 'breathless'], conditions: [condition('flavorValue', 'eq', { valueKey: 'epDamageFromCard', value: false })] },
        { kind: 'quote', text: l('"(Nnhaa...♡♡ the next wave is already here...♡!)"', '「（んんぁ……♡♡ もう次のすごいのが……♡！）」'), acting: ['craving', 'aroused'] },
        { kind: 'quote', text: l('"(♡♡!! (I can\'t tell where one orgasm ends anymore...!))"', '「（♡♡っ！！(どこでイき終わったのか分からない……！)）」'), acting: ['hell', 'breathless'] },
        { kind: 'quote', text: l('"(Ah...♡ I\'m cumming again...♡ again...♡♡!)"', '「（あっ……♡ またイく……♡ っまた……♡♡！）」'), acting: ['craving', 'aroused', 'general'] },
        { kind: 'quote', text: l('"(Oh... uuugh!♡ Nnghh!♡♡)"', '「（お゛っ…、ぅ゛お゛っ！♡ んぐぅ゛う゛！♡♡）」'), acting: ['torture'] },
        { kind: 'quote', text: l('"(Help me!♡ No more... nnngh!♡♡)"', '「（だずげでっ！♡ も゛ぉ無゛理っ…んん゛っ！♡♡）」'), acting: ['torture'] },
        { kind: 'quote', text: l('"(Help me!♡ I can’t... can’t... nnghh!♡)"', '「（だずげでっ！♡ む゛り、むりで、んぐぅう゛！♡）」'), acting: ['torture'] },
        { kind: 'quote', text: l('"(Another one... I can’t hold out...!)"', '「（次が来る……もうもたないっ……）」'), acting: ['torture'] },
        { kind: 'quote', text: l('"(I don’t want this to end...♡)"', '「（まだ……終わらなくていい……♡）」'), acting: ['craving'] },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'flashCount', value: 3 })],
      lines: [
        { kind: 'quote', text: l('"Again...♡ again...♡♡! I can\'t stop it...!"', '「また……♡ また……♡♡！ 止められない……！」'), acting: ['aroused', 'general'] },
        { kind: 'quote', text: l('"Ngh... my head is going blank...!"', '「んっ……頭がぼうっとする……！」'), acting: ['breathless', 'battered', 'aroused'] },
        { kind: 'quote', text: l('"No♡, no...!!♡♡ I am losing control...!"', '「だめ♡、だめ～～！！♡♡ ……理性が……！」'), acting: ['breathless', 'general'] },
        { kind: 'quote', text: l('"I\'ve just cum... why again...♡!"', '「今イったのに……なんでまた……♡！」'), acting: ['breathless', 'general'] },
        { kind: 'quote', text: l('"Hah...Ngh♡♡♡ it will not give me a break...!"', '「はぁっ……っぐ♡♡♡ 休ませてくれない……！」'), acting: ['hell', 'breathless'], conditions: [condition('flavorValue', 'eq', { valueKey: 'epDamageFromCard', value: false })] },
        { kind: 'quote', text: l('"Nnhaa...♡♡ the next wave is already here...♡!"', '「んんぁ……♡♡ もう次のすごいのが……♡！」'), acting: ['craving', 'aroused'] },
        { kind: 'quote', text: l('"♡♡!! (I can\'t tell where one orgasm ends anymore...!)"', '「♡♡っ！！(どこでイき終わったのか分からない……！)」'), acting: ['hell', 'breathless'] },
        { kind: 'quote', text: l('"Ah...♡ I\'m cumming again...♡ again...♡♡!"', '「あっ……♡ またイく……♡ っまた……♡♡！」'), acting: ['craving', 'aroused', 'general'] },
        { kind: 'quote', text: l('"Oh... uuugh!♡ Nnghh!♡♡"', '「お゛っ…、ぅ゛お゛っ！♡ んぐぅ゛う゛！♡♡」'), acting: ['torture'] },
        { kind: 'quote', text: l('"Help me!♡ No more... nnngh!♡♡"', '「だずげでっ！♡ も゛ぉ無゛理っ…んん゛っ！♡♡」'), acting: ['torture'] },
        { kind: 'quote', text: l('"Help me!♡ I can’t... can’t... nnghh!♡"', '「だずげでっ！♡ む゛り、むりで、んぐぅう゛！♡」'), acting: ['torture'] },
        { kind: 'quote', text: l('"Wait... can’t... breathe...!"', '「待っ……息、できな……！」'), acting: ['torture'] },
        { kind: 'quote', text: l('"I can go again?♡"', '「もう一回……いいのっ？♡」'), acting: ['craving'] },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'flashCount', value: 2 }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', text: l('"(Aah...♡ no...♡♡ it will not stop...♡♡♡!)"', '「（あぁ……♡ だめ……♡♡ 止まらない……♡♡♡！）」'), acting: ['breathless', 'general'] },
        { kind: 'quote', text: l('"(N♡ghaa♡♡... another one is breaking through...!)"', '「（ん♡がぁ♡♡……また飛んじゃう……！）」'), acting: ['hell'] },
        { kind: 'quote', text: l('"(I\'m cumming... I can\'t think...♡!)"', '「（ぁ…ぁ……イってるっ……なにも考えられない……♡！）」'), acting: ['breathless', 'battered', 'aroused'] },
        { kind: 'quote', text: l('"(Hahh...♡ I am falling apart again...♡♡!)"', '「（はぁっ……♡ また……堕ちる……♡♡！）」'), acting: ['craving', 'aroused'] },
        { kind: 'quote', text: l('"(Again... can\'t breathe... I\'m going to cum again...!)"', '「（またなのっ……息も……またイく……！）」'), acting: ['breathless'] },
        { kind: 'quote', text: l('"(Ahh... my body is moving on its own...♡♡♡♡!)"', '「（あぁっ……体が勝手に……♡♡♡♡！）」'), acting: ['craving', 'aroused', 'general'] },
        { kind: 'quote', text: l('"(Nnngh...♡♡ I can\'t come back...!)"', '「（んんっ……♡♡ 戻ってこられない……！）」'), acting: ['hell', 'breathless', 'battered'] },
        { kind: 'quote', text: l('"(Again♡, again♡, again...♡♡ I\'m cumming...!)"', '「（また♡、また♡、っまた……♡♡ イぐ……！）」'), acting: ['craving', 'aroused'] },
        { kind: 'quote', text: l('"(Oh... ngh!♡ Ngh... ugh!♡♡)"', '「（お゛っ…、…゛っ゛っ！♡ んぐ゛…っ、う゛っ！♡♡）」'), acting: ['torture'] },
        { kind: 'quote', text: l('"(Coming, coming!♡ Enough!♡♡ I’m coooming!♡♡)"', '「（イぐイぐいぐ！♡ も゛ぉ！♡♡ イぎゅう゛う゛う゛！♡♡）」'), acting: ['torture'] },
        { kind: 'quote', text: l('"(Help me!♡ I’m dying... gonna... cooome!♡)"', '「（だずげでっ！♡ じぬ、しんじゃ、イ゛ぐぅ゛う゛！♡）」'), acting: ['torture'] },
        { kind: 'quote', text: l('"(I can’t even make a sound...!)"', '「（もう……声も出ない……！）」'), acting: ['torture'] },
        { kind: 'quote', text: l('"(I don’t want this to end...♡)"', '「（まだ……終わらなくていい……♡）」'), acting: ['craving'] },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'flashCount', value: 2 })],
      lines: [
        { kind: 'quote', text: l('"Aah...♡ no...♡♡ it will not stop...♡♡♡!"', '「あぁ……♡ だめ……♡♡ 止まらない……♡♡♡！」'), acting: ['breathless', 'general'] },
        { kind: 'quote', text: l('"N♡ghaa♡♡... another one is breaking through...!"', '「ん♡がぁ♡♡……また飛んじゃう……！」'), acting: ['hell'] },
        { kind: 'quote', text: l('"I\'m cumming... I can\'t think...♡!"', '「ぁ…ぁ……イってるっ……なにも考えられない……♡！」'), acting: ['breathless', 'battered', 'aroused'] },
        { kind: 'quote', text: l('"Hahh...♡ I am falling apart again...♡♡!"', '「はぁっ……♡ また……堕ちる……♡♡！」'), acting: ['craving', 'aroused'] },
        { kind: 'quote', text: l('"Again... can\'t breathe... I\'m going to cum again...!"', '「またなのっ……息も……またイく……！」'), acting: ['breathless'] },
        { kind: 'quote', text: l('"Ahh... my body is moving on its own...♡♡♡♡!"', '「あぁっ……体が勝手に……♡♡♡♡！」'), acting: ['craving', 'aroused', 'general'] },
        { kind: 'quote', text: l('"Nnngh...♡♡ I can\'t come back...!"', '「んんっ……♡♡ 戻ってこられない……！」'), acting: ['hell', 'breathless', 'battered'] },
        { kind: 'quote', text: l('"Again♡, again♡, again...♡♡ I\'m cumming...!"', '「また♡、また♡、っまた……♡♡ イぐ……！」'), acting: ['craving', 'aroused'] },
        { kind: 'quote', text: l('"Oh... ngh!♡ Ngh... ugh!♡♡"', '「お゛っ…、…゛っ゛っ！♡ んぐ゛…っ、う゛っ！♡♡」'), acting: ['torture'] },
        { kind: 'quote', text: l('"Coming, coming!♡ Enough!♡♡ I’m coooming!♡♡"', '「イぐイぐいぐ！♡ も゛ぉ！♡♡ イぎゅう゛う゛う゛！♡♡」'), acting: ['torture'] },
        { kind: 'quote', text: l('"Help me!♡ I’m dying... gonna... cooome!♡"', '「だずげでっ！♡ じぬ、しんじゃ、イ゛ぐぅ゛う゛！♡」'), acting: ['torture'] },
        { kind: 'quote', text: l('"Help... aaaah!"', '「たすけ……っ、あ゛ぁっ！」'), acting: ['torture'] },
        { kind: 'quote', text: l('"I can go again?♡"', '「もう一回……いいのっ？♡」'), acting: ['craving'] },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'flashCount', value: 1 }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', text: l('"(Aaah♡♡... again... no, AaaAAAh♡♡...  again...♡!)"', '「（あぁ゛♡♡……また……だめ、あ゛ぁぁ゛♡♡……また……♡！）」'), acting: ['hell', 'breathless'] },
        { kind: 'quote', text: l('"(Ng♡haa♡... I can\'t stop cumming...♡!)"', '「（んが♡ぁ゛♡……イくのが止まらない……♡！）」'), acting: ['hell'] },
        { kind: 'quote', text: l('"(Haaah... I can\'t take it... I\'m losing my mind...♡!)"', '「（はぁ゛……くるしいっ♡ ……もう…おかしく……♡！）」'), acting: ['torture', 'hell', 'breathless', 'battered'] },
        { kind: 'quote', text: l('"(Again♡, again♡, again...♡♡ I\'m cumming...!)"', '「（また♡、また♡、っまた……♡♡ イぐ……！）」'), acting: ['craving', 'aroused', 'general'] },
        { kind: 'quote', text: l('"(Aah... aah... I am breaking...♡!)"', '「（あ゛……あぁ～～……壊れる……♡！）」'), acting: ['torture', 'hell'] },
        { kind: 'quote', text: l('"(Nnngh... Ooogh... (that can\'t be my voice...♡!))"', '「（ん゛んっ……お゛ぉ゛っ！(こんな声、あたしのじゃないっ……♡！)）」'), acting: ['hell', 'general'] },
        { kind: 'quote', text: l('"(Cumming...♡ cumming...♡♡ I can\'t come back...♡!)"', '「（イぐ♡……イぐ♡♡……戻れない……♡！）」'), acting: ['hell', 'breathless'] },
        { kind: 'quote', text: l('"(Aaah... no pause... no end...♡♡♡!)"', '「（あぁ゛……ずっとイっでるぅ……♡♡♡！）」'), acting: ['craving', 'aroused'] },
        { kind: 'quote', text: l('"(...♡! I\'m going to cum again...! ...♡♡♡!!)"', '「（……っ♡！ またイく……♡ ……っ♡♡♡！！）」'), acting: ['craving', 'aroused', 'general'] },
        { kind: 'quote', text: l('"(Oh... ngh...!♡ Ghh... ngh!♡♡)"', '「（お゛…、…゛……゛っ！♡ ぐ゛………っ、…゛っ！♡♡）」'), acting: ['torture'] },
        { kind: 'quote', text: l('"(Coming... can’t... no, coming!♡ Coming, coming, coming♡♡♡)"', '「（イぐ……無理イぐ……だめいぐ！♡  イぐイぐイぐ♡♡♡）」'), acting: ['torture'] },
        { kind: 'quote', text: l('"(I’m scared!! I can’t get back... ohhhh!♡)"', '「（ごわいよぉ゛お゛お゛！！戻れな、っ、ぉお゛お゛お゛お゛！♡）」'), acting: ['torture'] },
        { kind: 'quote', text: l('"(I’m going... going crazy... coooming!!♡♡)"', '「（くるぅ、狂うっ…おがじぐなるっ…いぐう゛う゛う゛！！♡♡）」'), acting: ['torture'] },
        { kind: 'quote', text: l('"(Still not enough...♡)"', '「（足りない……まだ……♡）」'), acting: ['craving'] },
        { kind: 'quote', text: l('"(Let me breathe...!)"', '「（息っ……させてよ……っ！）」'), acting: ['breathless'] },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'flashCount', value: 1 })],
      lines: [
        { kind: 'quote', text: l('"Aaah♡♡... again... no, AaaAAAh♡♡...  again...♡!"', '「あぁ゛♡♡……また……だめ、あ゛ぁぁ゛♡♡……また……♡！」'), acting: ['hell', 'breathless'] },
        { kind: 'quote', text: l('"Ng♡haa♡... I can\'t stop cumming...♡!"', '「んが♡ぁ゛♡……イくのが止まらない……♡！」'), acting: ['hell'] },
        { kind: 'quote', text: l('"Haaah... I can\'t take it... I\'m losing my mind...♡!"', '「はぁ゛……くるしいっ♡ ……もう…おかしく……♡！」'), acting: ['torture', 'hell', 'breathless', 'battered'] },
        { kind: 'quote', text: l('"Again♡, again♡, again...♡♡ I\'m cumming...!"', '「また♡、また♡、っまた……♡♡ イぐ……！」'), acting: ['craving', 'aroused', 'general'] },
        { kind: 'quote', text: l('"Aah... aah... I am breaking...♡!"', '「あ゛……あぁ～～……壊れる……♡！」'), acting: ['torture', 'hell'] },
        { kind: 'quote', text: l('"Nnngh... Ooogh... (that can\'t be my voice...♡!)"', '「ん゛んっ……お゛ぉ゛っ！(こんな声、あたしのじゃないっ……♡！)」'), acting: ['hell', 'general'] },
        { kind: 'quote', text: l('"Cumming...♡ cumming...♡♡ I can\'t come back...♡!"', '「イぐ♡……イぐ♡♡……戻れない……♡！」'), acting: ['hell', 'breathless'] },
        { kind: 'quote', text: l('"Aaah... no pause... no end...♡♡♡!"', '「あぁ゛……ずっとイっでるぅ……♡♡♡！」'), acting: ['craving', 'aroused'] },
        { kind: 'quote', text: l('"...♡! I\'m going to cum again...! ...♡♡♡!!"', '「……っ♡！ またイく……♡ ……っ♡♡♡！！」'), acting: ['craving', 'aroused', 'general'] },
        { kind: 'quote', text: l('"Oh... ngh...!♡ Ghh... ngh!♡♡"', '「お゛…、…゛……゛っ！♡ ぐ゛………っ、…゛っ！♡♡」'), acting: ['torture'] },
        { kind: 'quote', text: l('"Coming... can’t... no, coming!♡ Coming, coming, coming♡♡♡"', '「イぐ……無理イぐ……だめいぐ！♡  イぐイぐイぐ♡♡♡」'), acting: ['torture'] },
        { kind: 'quote', text: l('"I’m scared!! I can’t get back... ohhhh!♡"', '「ごわいよぉ゛お゛お゛！！戻れな、っ、ぉお゛お゛お゛お゛！♡」'), acting: ['torture'] },
        { kind: 'quote', text: l('"I’m going... going crazy... coooming!!♡♡"', '「くるぅ、狂うっ…おがじぐなるっ…いぐう゛う゛う゛！！♡♡」'), acting: ['torture'] },
        { kind: 'quote', text: l('"More... more...♡"', '「もっと……まだっ……♡」'), acting: ['craving'] },
        { kind: 'quote', text: l('"Please... have mercy...!"', '「お願い……もう、許して……！」'), acting: ['breathless'] },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'flashCount', value: 0 }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', text: l('"(Ooohh♡♡♡♡)"', '「（お゛お゛おぉ゛ぉ♡♡♡♡）」'), acting: ['torture', 'hell'] },
        { kind: 'quote', text: l('"(...♡! ...♡♡♡!!)"', '「（……っ♡！……っ♡♡♡！！）」'), acting: ['common'] },
        { kind: 'quote', text: l('"(Ngh...♡!aaah ...♡♡♡!!)"', '「（……うっ♡！あぁ～ …………っううっ♡♡♡！！）」'), acting: ['hell', 'breathless', 'battered'] },
        { kind: 'quote', text: l('"(Nghhh-aaah♡♡♡)"', '「（ぅ゛っ～～～ぁ～～♡♡♡）」'), acting: ['hell', 'aroused'] },
        { kind: 'quote', text: l('"(Breaking...♡ I am breaking...♡♡)"', '「（壊れる……♡ 壊れるっ……♡♡）」'), acting: ['torture', 'hell'] },
        { kind: 'quote', text: l('"(No more...♡♡ I can\'t...♡♡ ...♡!)"', '「（もぅ無理……♡♡ 無理ぃい……♡♡ ……っ♡！）」'), acting: ['torture', 'hell', 'breathless'] },
        { kind: 'quote', text: l('"(Help...♡♡ I can\'t...♡♡)"', '「（助げでっ♡！ もう無理ぃ……♡♡）」'), acting: ['torture'] },
        { kind: 'quote', text: l('"(Aahh♡♡ ah, ahh♡♡)"', '「（あ゛ぁ♡♡ あ、ぁあ♡♡）」'), acting: ['craving', 'aroused'] },
        { kind: 'quote', text: l('"(Nnngh♡♡♡ ...ngh♡!)"', '「（ん゛ん゛♡♡♡ ……っ♡！）」'), acting: ['common'] },
        { kind: 'quote', text: l('"(I\'ve cum...♡ I\'ve already cum...♡♡ again...♡)"', '「（イっだ……♡ もぅイっだのに……♡♡ また……♡）」'), acting: ['hell', 'breathless'] },
        { kind: 'quote', text: l('"(Hahh♡♡ no... no...♡♡)"', '「（はぁ゛♡♡ だめ……だめぇ……♡♡）」'), acting: ['hell', 'breathless'] },
        { kind: 'quote', text: l('"(Aaaah♡♡♡ I can\'t come back♡)"', '「（あぁ゛ぁ♡♡♡ 戻れな゛い♡）」'), acting: ['hell'] },
        { kind: 'quote', text: l('"(Still not enough...♡)"', '「（足りない……まだ……♡）」'), acting: ['craving'] },
        { kind: 'quote', text: l('"(Let me breathe...!)"', '「（息っ……させてよ……っ！）」'), acting: ['breathless'] },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'flashCount', value: 0 })],
      lines: [
        { kind: 'quote', text: l('"Ooohh♡♡♡♡"', '「お゛お゛おぉ゛ぉ♡♡♡♡」'), acting: ['torture', 'hell'] },
        { kind: 'quote', text: l('"...♡! ...♡♡♡!!"', '「……っ♡！……っ♡♡♡！！」'), acting: ['common'] },
        { kind: 'quote', text: l('"Ngh...♡!aaah ...♡♡♡!!"', '「……うっ♡！あぁ～ …………っううっ♡♡♡！！」'), acting: ['hell', 'breathless', 'battered'] },
        { kind: 'quote', text: l('"Nghhh-aaah♡♡♡"', '「ぅ゛っ～～～ぁ～～♡♡♡」'), acting: ['hell', 'aroused'] },
        { kind: 'quote', text: l('"Breaking...♡ I am breaking...♡♡"', '「壊れる……♡ 壊れるっ……♡♡」'), acting: ['torture', 'hell'] },
        { kind: 'quote', text: l('"No more...♡♡ I can\'t...♡♡ ...♡!"', '「もぅ無理……♡♡ 無理ぃい……♡♡ ……っ♡！」'), acting: ['torture', 'hell', 'breathless'] },
        { kind: 'quote', text: l('"Help...♡♡ I can\'t...♡♡"', '「助げでっ♡！ もう無理ぃ……♡♡」'), acting: ['torture'] },
        { kind: 'quote', text: l('"Aahh♡♡ ah, ahh♡♡"', '「あ゛ぁ♡♡ あ、ぁあ♡♡」'), acting: ['craving', 'aroused'] },
        { kind: 'quote', text: l('"Nnngh♡♡♡ ...ngh♡!"', '「ん゛ん゛♡♡♡ ……っ♡！」'), acting: ['common'] },
        { kind: 'quote', text: l('"I\'ve cum...♡ I\'ve already cum...♡♡ again...♡"', '「イっだ……♡ もぅイっだのに……♡♡ また……♡」'), acting: ['hell', 'breathless'] },
        { kind: 'quote', text: l('"Hahh♡♡ no... no...♡♡"', '「はぁ゛♡♡ だめ……だめぇ……♡♡」'), acting: ['hell', 'breathless'] },
        { kind: 'quote', text: l('"Aaaah♡♡♡ I can\'t come back♡"', '「あぁ゛ぁ♡♡♡ 戻れな゛い♡」'), acting: ['hell'] },
        { kind: 'quote', text: l('"More... more...♡"', '「もっと……まだっ……♡」'), acting: ['craving'] },
        { kind: 'quote', text: l('"Just... one breath..."', '「息っ……させてよ……っ」'), acting: ['breathless'] },
        { kind: 'quote', text: l('"Please... have mercy...!"', '「お願い……もう、許して……！」'), acting: ['breathless'] },
      ],
    },
  ],
  [FLAVOR_EVENTS.Battle.PlayerOrgasmRepeat]: [
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'flashCount', value: 4 })],
      lines: [{ kind: 'system', text: l('{player} has cum again and again.', '{player}は連続でイってしまった') }],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'flashCount', value: 3 })],
      lines: [{ kind: 'system', text: l('{player} cannot resist the repeating orgasms.', '{player}は繰り返す絶頂に抵抗できない') }],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'flashCount', value: 2 })],
      lines: [{ kind: 'system', text: l('{player}\'s orgasms will not stop.', '{player}の絶頂は止まらない') }],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'flashCount', value: 1 })],
      lines: [{ kind: 'system', text: l('{player} keeps cumming again and again without pause.', '{player}は間隔を置かず何度もイき続けている') }],
    },
  ],
  [FLAVOR_EVENTS.Battle.EnemyOrgasm]: [
    { kind: 'system', text: l('Made {enemy} orgasm', '{enemy}をイかせた') },
  ],
  [FLAVOR_EVENTS.Battle.PlayerEpDamageQuote]: [
    {
      conditions: [condition('status', 'has', { target: 'player', statuses: ['ExtremeFatigue', 'Starvation'] }), condition('flavorValue', 'eq', { valueKey: 'epSpecialRank', value: 1 }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', text: l('"(...Already...?)"', '「（……もう……っ？）」') },
      ],
    },
    {
      conditions: [condition('status', 'has', { target: 'player', statuses: ['ExtremeFatigue', 'Starvation'] }), condition('flavorValue', 'eq', { valueKey: 'epSpecialRank', value: 1 })],
      lines: [
        { kind: 'quote', text: l('"...Already...?"', '「……もう……っ？」') },
      ],
    },
    {
      conditions: [condition('status', 'has', { target: 'player', statuses: ['ExtremeFatigue', 'Starvation'] }), condition('flavorValue', 'eq', { valueKey: 'epSpecialRank', value: 2 }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', text: l('"(Ah... no, already...)"', '「（ぁ……だめ、もう……）」') },
      ],
    },
    {
      conditions: [condition('status', 'has', { target: 'player', statuses: ['ExtremeFatigue', 'Starvation'] }), condition('flavorValue', 'eq', { valueKey: 'epSpecialRank', value: 2 })],
      lines: [
        { kind: 'quote', text: l('"Ah... no, already..."', '「ぁ……だめ、もう……」') },
      ],
    },
    {
      conditions: [condition('status', 'has', { target: 'player', statuses: ['ExtremeFatigue', 'Starvation'] }), condition('flavorValue', 'eq', { valueKey: 'epSpecialRank', value: 3 }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', text: l('"(Ah... I’m fading...)"', '「（あっ……意識、が……）」') },
      ],
    },
    {
      conditions: [condition('status', 'has', { target: 'player', statuses: ['ExtremeFatigue', 'Starvation'] }), condition('flavorValue', 'eq', { valueKey: 'epSpecialRank', value: 3 })],
      lines: [
        { kind: 'quote', text: l('"Ah... I’m fading..."', '「あっ……意識、が……」') },
      ],
    },
    {
      conditions: [condition('status', 'has', { target: 'player', statuses: ['ExtremeFatigue', 'Starvation'] }), condition('flavorValue', 'eq', { valueKey: 'epSpecialRank', value: 4 }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', text: l('"(...Hah... haa...)"', '「（……はっ……はぁ……）」') },
      ],
    },
    {
      conditions: [condition('status', 'has', { target: 'player', statuses: ['ExtremeFatigue', 'Starvation'] }), condition('flavorValue', 'eq', { valueKey: 'epSpecialRank', value: 4 })],
      lines: [
        { kind: 'quote', text: l('"...Hah... haa..."', '「……はっ……はぁ……」') },
      ],
    },
    {
      conditions: [condition('status', 'has', { target: 'player', status: 'ExtremeFatigue' }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', text: l('"(......)"', '「（……）」') },
        { kind: 'quote', text: l('"(...mm...)"', '「（……ん…）」') },
        { kind: 'quote', text: l('"(...no...)"', '「（……ぃ…ゃ……）」') },
      ],
    },
    {
      conditions: [condition('status', 'has', { target: 'player', status: 'ExtremeFatigue' })],
      lines: [
        { kind: 'quote', text: l('"......"', '「……」') },
        { kind: 'quote', text: l('"...mm..."', '「……ん…」') },
        { kind: 'quote', text: l('"...no..."', '「……ぃ…ゃ……」') },
      ],
    },
    {
      conditions: [condition('status', 'has', { target: 'player', status: 'Starvation' }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', text: l('"(...Ahh...)"', '「（……あぁ…）」') },
        { kind: 'quote', text: l('"(...Nn... ah...)"', '「（……ん…ぁ…）」') },
        { kind: 'quote', text: l('"(...This... is rough...)"', '「（……これ…きつい……）」') },
      ],
    },
    {
      conditions: [condition('status', 'has', { target: 'player', status: 'Starvation' })],
      lines: [
        { kind: 'quote', text: l('"...Ahh..."', '「……あぁ…」') },
        { kind: 'quote', text: l('"...Nn... ah..."', '「……ん…ぁ…」') },
        { kind: 'quote', text: l('"...This... is rough..."', '「……これ…きつい……」') },
      ],
    },
    // A single source-card roll selects the pool. Band limits apply to the full incoming amount.
    {
      conditions: [condition('flavorValue', 'lt', { valueKey: 'epHoldCardRoll_countPrimes', value: 0.3 }), condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 11 })],
      lines: [
        { kind: 'quote', text: l('"(11, 13, 17, 19...)"', '「（11、13、17、19……）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: false })] },
        { kind: 'quote', text: l('"(23, 29, 31... So far, so good...)"', '「（23、29、31……よしよし……）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: false })] },
        { kind: 'quote', text: l('"(...17! ...Whew, 19.)"', '「（……17っ！ ……ふぅ、19。）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"(23, 29...! That scared me...)"', '「（23、29……っ！ びっくりしたぁ……）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
      ],
    },
    {
      conditions: [condition('flavorValue', 'lt', { valueKey: 'epHoldCardRoll_countPrimes', value: 0.3 }), condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 44 })],
      lines: [
        { kind: 'quote', text: l('"(11, 13... 17, 19...!)"', '「（11、13……17、19……！）」') },
        { kind: 'quote', text: l('"(23, 29... Next is 31...!)"', '「（23、29……次は31……！）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: false })] },
        { kind: 'quote', text: l('"(29, thir... ngh! ...31, yes!)"', '「（29、さ……んっ！ ……31、よしっ）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
      ],
    },
    {
      conditions: [condition('flavorValue', 'lt', { valueKey: 'epHoldCardRoll_countPrimes', value: 0.3 }), condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 88 })],
      lines: [
        { kind: 'quote', text: l('"(11, 13... Um, 17...!)"', '「（11、13……えっと、17……！）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: false })] },
        { kind: 'quote', text: l('"(19, 23... Ngh♡... What, what\'s next... 29!)"', '「（19、23……ぅぐ♡……次、次は……29！）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"(31, thir—! ...Ah, no, hold... back!♡)"', '「（31、さんじゅ……っ！ ……ぁ、だめ、が…まんっ！♡）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
      ],
    },
    {
      conditions: [condition('flavorValue', 'lt', { valueKey: 'epHoldCardRoll_countPrimes', value: 0.3 }), condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 143 })],
      lines: [
        { kind: 'quote', text: l('"(11, 13, fifteeeen♡... No, 17!)"', '「（11、13、じゅうごおっ♡……違う、17っ！）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"(23... Nnh, what\'s next again...!?)"', '「（23……んっ、次いくつだっけ……！？）」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'lt', { valueKey: 'epHoldCardRoll_countPrimes', value: 0.3 }), condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 242 })],
      lines: [
        { kind: 'quote', text: l('"(11, 13, 17...! 17... Ah♡ 17...!)"', '「（11、13、17……っ！ 17……あっ♡ 17……！）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"(19, aaah!♡ Next, 21... No! I can\'t tell anymore...!♡)"', '「（19、～～っ！♡ つぎ、21……違う！　もうわかんないっ……！♡）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
      ],
    },
    {
      conditions: [condition('flavorValue', 'lt', { valueKey: 'epHoldCardRoll_countPrimes', value: 0.3 }), condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 484 })],
      lines: [
        { kind: 'quote', text: l('"(...Aah!♡  11, 12, ...ngh... 13... Huh...?)"', '「（…ああっ！♡  11、12、…んっ…13……あれ……？）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"(2, 3, 5... No♡♡ Start over... 2, 3...!)"', '「（2、3、5……ダメっ♡♡ もう一回……2、3……！）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
      ],
    },
    {
      conditions: [condition('flavorValue', 'lt', { valueKey: 'epHoldCardRoll_countPrimes', value: 0.3 })],
      lines: [
        { kind: 'quote', text: l('"(2... 2... two...?)"', '「（2……2……に……？）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"(...What\'s a prime number again...?)"', '「（……素数って、なんだっけ……）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"(...One... two... lots... I can\'t anymore♡♡...)"', '「（……いち……に……いっぱい……もうむりぃ♡♡……）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
      ],
    },
    // Before the gauge fills, mix in restrained reactions from the ordinary pool.
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldArmed', value: true }), condition('playerState', 'has', { playerState: 'Gagged' }), condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 11 })],
      lines: [
        { kind: 'quote', text: l('"(...I\'m still fine.)"', '「（……まだ平気。）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: false })] },
        { kind: 'quote', text: l('"(...Okay. I held on.)"', '「（……よし、耐えた。）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"(...!)"', '「（……っ）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: false })] },
        { kind: 'quote', text: l('"(Nn...)"', '「（んん…）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: false })] },
        { kind: 'quote', text: l('"(No way! That was enough?!)"', '「（うそっ 今ので！？）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"(...! Just barely...)"', '「（……っ！ ぎりぎり……）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"(Yeah, I\'m still okay.)"', '「（うん、まだ平気そう。）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: false })] },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldArmed', value: true }), condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 11 })],
      lines: [
        { kind: 'quote', text: l('"...I\'m still fine."', '「……まだ平気。」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: false })] },
        { kind: 'quote', text: l('"...Okay. I held on."', '「……よし、耐えた。」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"...!"', '「……っ」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: false })] },
        { kind: 'quote', text: l('"Nn..."', '「んん…」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: false })] },
        { kind: 'quote', text: l('"Huh? From just that...?!"', '「えっ、今ので……！？」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"...That was close!"', '「……っぶな！」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"Mm... I can handle this much."', '「ん……このくらいなら。」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: false })] },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldArmed', value: true }), condition('playerState', 'has', { playerState: 'Gagged' }), condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 44 })],
      lines: [
        { kind: 'quote', text: l('"(Phew... That was close...)"', '「（ふぅ……危なかった……）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"(...I\'m still okay...!)"', '「（……まだ、大丈夫……！）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: false })] },
        { kind: 'quote', text: l('"(Nnh... wait...)"', '「（んっ……まって…）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: false })] },
        { kind: 'quote', text: l('"(Hah... this might be too much...)"', '「（はっ……だめかも…）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: false })] },
        { kind: 'quote', text: l('"(Ngh... I-it passed...!)"', '「（んっ……と、止まった……！）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"(...! I even held my breath...)"', '「（……っ！ 息まで止めちゃった……）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"(Slowly... Breathe through my nose...)"', '「（ゆっくり……鼻で息して……）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: false })] },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldArmed', value: true }), condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 44 })],
      lines: [
        { kind: 'quote', text: l('"Phew... That was close..."', '「ふぅ……危なかった……」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"...I\'m still okay...!"', '「……まだ、大丈夫……！」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: false })] },
        { kind: 'quote', text: l('"Nnh... wait..."', '「んっ……まって…」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: false })] },
        { kind: 'quote', text: l('"Hah... this might be too much..."', '「はっ……だめかも…」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: false })] },
        { kind: 'quote', text: l('"Ah... Whew. Safe..."', '「あ、っ……ふぅ。せーふ……」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"...Hah! I was holding my breath..."', '「……はぁっ。今、息止めてた……」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"Ngh... Not yet, not yet..."', '「んっ……まだ、まだよ……」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: false })] },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldArmed', value: true }), condition('playerState', 'has', { playerState: 'Gagged' }), condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 88 })],
      lines: [
        { kind: 'quote', text: l('"(...I\'m not giving in now...!)"', '「（……ここで負けるもんか……！）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"(Calm down... Get a grip, girl...!)"', '「（落ち着け……落ち着け、あたし……！）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: false })] },
        { kind: 'quote', text: l('"(Hah... no, not yet...)"', '「（はっ……だめ、まだ…）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: false })] },
        { kind: 'quote', text: l('"(Hah... hah... I can still hold it...)"', '「（はっ……はっ……我慢っ…）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: false })] },
        { kind: 'quote', text: l('"(I... I held out! Good job, me!)"', '「（い、今のっ…… よく耐えた、あたし！）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"(Mmph...! I squeezed my eyes shut...)"', '「（んんっ……！ 目、ぎゅってしちゃった……）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"(Not yet... If I let my guard down now...)"', '「（まだっ…… ここで気を抜いたら……）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: false })] },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldArmed', value: true }), condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 88 })],
      lines: [
        { kind: 'quote', text: l('"...I\'m not giving in now...!"', '「……ここで負けるもんか……！」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"Calm down... Get a grip, girl...!"', '「落ち着け……落ち着け、あたし……！」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: false })] },
        { kind: 'quote', text: l('"Hah... no, not yet..."', '「はっ……だめ、まだ…」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: false })] },
        { kind: 'quote', text: l('"Hah... hah... I can still hold it..."', '「はっ……はっ……我慢っ…」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: false })] },
        { kind: 'quote', text: l('"Ah, I\'m co—! ...I held it in!"', '「あっ、イ……っ！ ……我慢っ！」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"Hah... That was close, huh?"', '「っはぁ……今の、ヤバかった？」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"I... It\'s getting a little hard..."', '「ちょ…… ちょっと、きついかも……」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: false })] },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldArmed', value: true }), condition('playerState', 'has', { playerState: 'Gagged' }), condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 143 })],
      lines: [
        { kind: 'quote', text: l('"(...Ngh, just barely...!)"', '「（……っ、なんとか……！）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"(Whoa... That was way too close...!)"', '「（危なっ……今のは危なかった……！）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"(...I can still hold on...!)"', '「（……まだ、耐えられる……！）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: false })] },
        { kind: 'quote', text: l('"(Ah... no, I am close...)"', '「（あっ……だめ、もうっ…）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: false })] },
        { kind: 'quote', text: l('"(Ah...?! Wait, I... didn\'t come...?)"', '「（あっ……！？ 今の、イって……ない……！）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"(No...! ...I-it passed...)"', '「（だめっ……っ！ ……と、止まったぁ……）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"(I can do this...! I\'m shaking, but I can...)"', '「（まだいける……！ 震えてるけど、まだ……）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: false })] },
        { kind: 'quote', text: l('"(Think about something else...! I-I need a distraction...!)"', '「（何か別のこと……っ！ き、気を紛らわせなきゃ……！）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: false })] },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldArmed', value: true }), condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 143 })],
      lines: [
        { kind: 'quote', text: l('"...Ngh, just barely...!"', '「……っ、なんとか……！」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"Whoa... That was way too close...!"', '「危なっ……今のは危なかった……！」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"...I can still hold on...!"', '「……まだ、耐えられる……！」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: false })] },
        { kind: 'quote', text: l('"Ah... no, I am close..."', '「あっ……だめ、もうっ…」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: false })] },
        { kind: 'quote', text: l('"I di... didn\'t come! Not yet...!"', '「イっ……て、ないっ！ まだっ……！」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"Nnngh... Hah! Just a little more and..."', '「んんっ……はぁっ！ あと、ほんのちょっとで……」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"Heh, hehe... I\'m still hanging in there..."', '「ふ、ふふ…… まだ頑張れてる……」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: false })] },
        { kind: 'quote', text: l('"Ngh... At this rate I\'ll come in no time...!"', '「っ……こんなの、すぐイっちゃう……っ！」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: false })] },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldArmed', value: true }), condition('playerState', 'has', { playerState: 'Gagged' }), condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 242 })],
      lines: [
        { kind: 'quote', text: l('"(...I did it... I held on...!)"', '「（……っ、耐えた……耐えたぞ……！）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"(...I deserve a medal for holding out through that...)"', '「（……今のを耐えたあたし、偉すぎ……）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"(...I don\'t think I can do that again...)"', '「（……もう一回は、無理かも……）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"(I was sure... I\'d come that time...!)"', '「（今のっ…… 絶対イったと思った……！）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"(Hey, did you see?! I held back through all that!)"', '「（ねえ、見てた！？ 今の我慢したんだよっ！）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"(It passed... but I\'m still so close...!)"', '「（止まった……のにっ まだ、すぐそこ……！）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldArmed', value: true }), condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 242 })],
      lines: [
        { kind: 'quote', text: l('"...I did it... I held on...!"', '「……っ、耐えた……耐えたぞ……！」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"...I deserve a medal for holding out through that..."', '「……今のを耐えたあたし、偉すぎ……」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"...I don\'t think I can do that again..."', '「……もう一回は、無理かも……」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"Ah, aaah...! ...Huh? I actually held back?!"', '「あっ、ああっ……！ ……え、止められたの！？」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"Hah, hah... Did you see?! Did you see me...?!"', '「っはぁ、はぁ…… 見た！？ 今のあたし……！」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"W-wait... I\'m still right on the edge...!"', '「ま、待って…… まだ、ぎりぎりのままっ……」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldArmed', value: true }), condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 484 })],
      lines: [
        { kind: 'quote', text: l('"(...Wait, I held out through that...?)"', '「（……え、あたし今の耐えたの……？）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"(...Clear my mind... Don\'t think about anything...!)"', '「（……何も考えるな……何も考えるな……！）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"(...I\'m still... okay... I think...)"', '「（……まだ……大丈夫……たぶん……）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"(...Please, let me catch my breath...)"', '「（……お願い、ちょっと休ませて……）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"Agh...! ...H-hah... What just happened...?"', '「あ゛っ……！ ……は、はぁっ…… いま、何が……？」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true }), condition('playerState', 'notHas', { playerState: 'Gagged' })] },
        { kind: 'quote', text: l('"(Breathe...! ...Oh, I held it in...)"', '「（息っ……！ ……あ、あたし、止めたんだ……）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true }), condition('playerState', 'has', { playerState: 'Gagged' })] },
        { kind: 'quote', text: l('"Nnngh... If I move now... That\'s all it\'ll take...!"', '「～～っ……今、動いたら…… それだけでっ……！」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true }), condition('playerState', 'notHas', { playerState: 'Gagged' })] },
        { kind: 'quote', text: l('"(No...! Just breathing in is enough...!)"', '「（だめっ……！ 息を吸うだけで、もう……！）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true }), condition('playerState', 'has', { playerState: 'Gagged' })] },
        { kind: 'quote', text: l('"Ugh... I-I can\'t... stay on my feet..."', '「ぅぐっ……も、もう…… 立って、られない……っ」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true }), condition('playerState', 'notHas', { playerState: 'Gagged' })] },
        { kind: 'quote', text: l('"(Stop... My legs are still shaking...)"', '「（止まってよぉ…… まだ脚が震えてる……）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true }), condition('playerState', 'has', { playerState: 'Gagged' })] },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldArmed', value: true })],
      lines: [
        { kind: 'quote', text: l('"(...No way... I made it...?)"', '「（……うそ……耐えた……？）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"(...My mind\'s gone blank...)"', '「（……頭、真っ白……）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"(...I can\'t even think anymore...)"', '「（……もう、何も考えられない……）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"(...I did pretty well, right...?)"', '「（……あたし、頑張ったよね……？）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true })] },
        { kind: 'quote', text: l('"Agh...! ...D-did I... hold on...?"', '「ぁ゛、っ………… ……た、えた……？」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true }), condition('playerState', 'notHas', { playerState: 'Gagged' })] },
        { kind: 'quote', text: l('"(...?! ...I didn\'t... come...?)"', '「（…………っ！？ ……イって、ない……？）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true }), condition('playerState', 'has', { playerState: 'Gagged' })] },
        { kind: 'quote', text: l('"...Hah... Hah... Can\'t hold back anymore..."', '「……っ、は…… はっ……もう、がまんむり……っ」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true }), condition('playerState', 'notHas', { playerState: 'Gagged' })] },
        { kind: 'quote', text: l('"(Breathe... through my nose... How...?)"', '「（息…… 鼻で…… どう、やって……？）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true }), condition('playerState', 'has', { playerState: 'Gagged' })] },
        { kind: 'quote', text: l('"(...Praise me. I earned it this time...)"', '「（……ほめて。 今のは、ほめてよぉ……）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true }), condition('playerState', 'notHas', { playerState: 'Gagged' })] },
        { kind: 'quote', text: l('"(...I can\'t say it... I want to tell you how hard I tried...)"', '「（……言えない…… 頑張ったの、言いたいのに……）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: true }), condition('playerState', 'has', { playerState: 'Gagged' })] },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'epInsert', value: true }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', text: l('"(It reaches that far...?)"', '「（そこまで届くの……？）」'), acting: ['general'], conditions: [condition('flavorValue', 'lte', { valueKey: 'epRank', value: 2 })] },
        { kind: 'quote', text: l('"(How can it reach that far...?)"', '「（こんなに深く……？）」'), acting: ['general'], conditions: [condition('flavorValue', 'gte', { valueKey: 'epRank', value: 3 }), condition('flavorValue', 'lte', { valueKey: 'epRank', value: 4 })] },
        { kind: 'quote', text: l('"(That’s too deep!)"', '「（そこ……深すぎっ！）」'), acting: ['general'], conditions: [condition('flavorValue', 'gte', { valueKey: 'epRank', value: 5 })] },
        { kind: 'quote', text: l('"(If it moved a little more...)"', '「（もう少し動いたら……）」'), acting: ['aroused'], conditions: [condition('flavorValue', 'lte', { valueKey: 'epRank', value: 2 })] },
        { kind: 'quote', text: l('"(Don’t stop there...♡)"', '「（そこ、止まらないで……♡）」'), acting: ['aroused'], conditions: [condition('flavorValue', 'gte', { valueKey: 'epRank', value: 3 }), condition('flavorValue', 'lte', { valueKey: 'epRank', value: 4 })] },
        { kind: 'quote', text: l('"(Don’t stop now♡)"', '「（止まったら……やだっ♡）」'), acting: ['aroused'], conditions: [condition('flavorValue', 'gte', { valueKey: 'epRank', value: 5 })] },
        { kind: 'quote', text: l('"(Hurry... move...)"', '「（早く……動いてよぉ……）」'), acting: ['craving'], conditions: [condition('flavorValue', 'lte', { valueKey: 'epRank', value: 3 })] },
        { kind: 'quote', text: l('"(Keep moving... please♡)"', '「（もっと動いて……お願いっ♡）」'), acting: ['craving'], conditions: [condition('flavorValue', 'gte', { valueKey: 'epRank', value: 4 })] },
        { kind: 'quote', text: l('"(Let me rest...)"', '「（少し休ませて……）」'), acting: ['breathless'], conditions: [condition('flavorValue', 'lte', { valueKey: 'epRank', value: 2 })] },
        { kind: 'quote', text: l('"(Pull out... I need to breathe...)"', '「（抜いて……息、整えたい……）」'), acting: ['breathless'], conditions: [condition('flavorValue', 'gte', { valueKey: 'epRank', value: 3 }), condition('flavorValue', 'lte', { valueKey: 'epRank', value: 4 })] },
        { kind: 'quote', text: l('"(Hurry and pull out... I can’t hold on!)"', '「（早く抜いて……もたないっ！）」'), acting: ['breathless'], conditions: [condition('flavorValue', 'gte', { valueKey: 'epRank', value: 5 })] },
        { kind: 'quote', text: l('"(Every time it moves... again!)"', '「（動くたびに、また……！）」'), acting: ['hell'] },
        { kind: 'quote', text: l('"(Somebody... pull it out!)"', '「（抜いて……もう……！）」'), acting: ['torture'] },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'epInsert', value: true })],
      lines: [
        { kind: 'quote', text: l('"Ngh... so deep..."', '「んっ……深い……」'), acting: ['general'], conditions: [condition('flavorValue', 'lte', { valueKey: 'epRank', value: 2 })] },
        { kind: 'quote', text: l('"Ah... so deep..."', '「あっ、奥……すごい……」'), acting: ['general'], conditions: [condition('flavorValue', 'gte', { valueKey: 'epRank', value: 3 }), condition('flavorValue', 'lte', { valueKey: 'epRank', value: 4 })] },
        { kind: 'quote', text: l('"Wait... I feel it all the way inside!"', '「待ってっ……奥まで響くっ！」'), acting: ['general'], conditions: [condition('flavorValue', 'gte', { valueKey: 'epRank', value: 5 })] },
        { kind: 'quote', text: l('"There... again..."', '「そこ……もう一度……」'), acting: ['aroused'], conditions: [condition('flavorValue', 'lte', { valueKey: 'epRank', value: 2 })] },
        { kind: 'quote', text: l('"Hey... move more♡"', '「ねぇ……もっと動いて♡」'), acting: ['aroused'], conditions: [condition('flavorValue', 'gte', { valueKey: 'epRank', value: 3 }), condition('flavorValue', 'lte', { valueKey: 'epRank', value: 4 })] },
        { kind: 'quote', text: l('"Keep going... move more♡"', '「そのままっ……もっと動いてっ♡」'), acting: ['aroused'], conditions: [condition('flavorValue', 'gte', { valueKey: 'epRank', value: 5 })] },
        { kind: 'quote', text: l('"I can’t wait... move♡"', '「もう待てない……動いて♡」'), acting: ['craving'], conditions: [condition('flavorValue', 'lte', { valueKey: 'epRank', value: 3 })] },
        { kind: 'quote', text: l('"Don’t stop♡ More, more!"', '「止めないでっ♡ もっと、もっとっ！」'), acting: ['craving'], conditions: [condition('flavorValue', 'gte', { valueKey: 'epRank', value: 4 })] },
        { kind: 'quote', text: l('"Wait... stop a moment..."', '「ちょっと……止まって……」'), acting: ['breathless'], conditions: [condition('flavorValue', 'lte', { valueKey: 'epRank', value: 2 })] },
        { kind: 'quote', text: l('"Please stop moving!"', '「お願い……もう動かないでっ」'), acting: ['breathless'], conditions: [condition('flavorValue', 'gte', { valueKey: 'epRank', value: 3 }), condition('flavorValue', 'lte', { valueKey: 'epRank', value: 4 })] },
        { kind: 'quote', text: l('"Pull out... I can’t take it!"', '「もう抜いてっ……無理っ！」'), acting: ['breathless'], conditions: [condition('flavorValue', 'gte', { valueKey: 'epRank', value: 5 })] },
        { kind: 'quote', text: l('"Again... pull out already!"', '「またっ……もう抜いてよぉ！」'), acting: ['hell'] },
        { kind: 'quote', text: l('"P-pull... out!"', '「ぬ、抜い……っ！」'), acting: ['torture'] },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'epIntruded', value: true }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', text: l('"(Was that... inside me?)"', '「（今の……中から？）」'), acting: ['general'], conditions: [condition('flavorValue', 'lte', { valueKey: 'epRank', value: 2 })] },
        { kind: 'quote', text: l('"(Is it deeper than before...?)"', '「（さっきより入ってきた……？）」'), acting: ['general'], conditions: [condition('flavorValue', 'gte', { valueKey: 'epRank', value: 3 }), condition('flavorValue', 'lte', { valueKey: 'epRank', value: 4 })] },
        { kind: 'quote', text: l('"(How far is it going...!?)"', '「（どこまで入るの……！？）」'), acting: ['general'], conditions: [condition('flavorValue', 'gte', { valueKey: 'epRank', value: 5 })] },
        { kind: 'quote', text: l('"(A little deeper, maybe...?)"', '「（もう少し奥なら……？）」'), acting: ['aroused'], conditions: [condition('flavorValue', 'lte', { valueKey: 'epRank', value: 2 })] },
        { kind: 'quote', text: l('"(There’s still room...)"', '「（まだ、奥があるのに……）」'), acting: ['aroused'], conditions: [condition('flavorValue', 'gte', { valueKey: 'epRank', value: 3 }), condition('flavorValue', 'lte', { valueKey: 'epRank', value: 4 })] },
        { kind: 'quote', text: l('"(More... all the way...♡)"', '「（もっと……いっぱいにして……♡）」'), acting: ['aroused'], conditions: [condition('flavorValue', 'gte', { valueKey: 'epRank', value: 5 })] },
        { kind: 'quote', text: l('"(Still not enough...)"', '「（まだ、足りない……）」'), acting: ['craving'], conditions: [condition('flavorValue', 'lte', { valueKey: 'epRank', value: 3 })] },
        { kind: 'quote', text: l('"(All the way... please♡)"', '「（奥まで……満たしてほしいっ♡）」'), acting: ['craving'], conditions: [condition('flavorValue', 'gte', { valueKey: 'epRank', value: 4 })] },
        { kind: 'quote', text: l('"(Don’t move inside me...)"', '「（中で動くの……やだ……）」'), acting: ['breathless'], conditions: [condition('flavorValue', 'lte', { valueKey: 'epRank', value: 2 })] },
        { kind: 'quote', text: l('"(Please... get out!)"', '「（お願い……出てって……）」'), acting: ['breathless'], conditions: [condition('flavorValue', 'gte', { valueKey: 'epRank', value: 3 }), condition('flavorValue', 'lte', { valueKey: 'epRank', value: 4 })] },
        { kind: 'quote', text: l('"(Get out of me... please!)"', '「（身体の中から……出てってよぉ！）」'), acting: ['breathless'], conditions: [condition('flavorValue', 'gte', { valueKey: 'epRank', value: 5 })] },
        { kind: 'quote', text: l('"(If it moves, it’ll start again!)"', '「（動いたら、また始まる……！）」'), acting: ['hell'] },
        { kind: 'quote', text: l('"(Somebody... get it out of me!)"', '「（誰か……取って……！）」'), acting: ['torture'] },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'epIntruded', value: true })],
      lines: [
        { kind: 'quote', text: l('"Huh... something moved inside..."', '「あれ……中で動いた？」'), acting: ['general'], conditions: [condition('flavorValue', 'lte', { valueKey: 'epRank', value: 2 })] },
        { kind: 'quote', text: l('"It moved inside again!"', '「また、中で動いてる……！」'), acting: ['general'], conditions: [condition('flavorValue', 'gte', { valueKey: 'epRank', value: 3 }), condition('flavorValue', 'lte', { valueKey: 'epRank', value: 4 })] },
        { kind: 'quote', text: l('"No way, it went deeper!"', '「うそっ、もっと入ってきた！」'), acting: ['general'], conditions: [condition('flavorValue', 'gte', { valueKey: 'epRank', value: 5 })] },
        { kind: 'quote', text: l('"Ngh... a little more..."', '「んっ……もうちょっと……」'), acting: ['aroused'], conditions: [condition('flavorValue', 'lte', { valueKey: 'epRank', value: 2 })] },
        { kind: 'quote', text: l('"Deeper...♡"', '「もっと……奥まで……♡」'), acting: ['aroused'], conditions: [condition('flavorValue', 'gte', { valueKey: 'epRank', value: 3 }), condition('flavorValue', 'lte', { valueKey: 'epRank', value: 4 })] },
        { kind: 'quote', text: l('"Deeper... fill me up♡"', '「もっと奥までっ……満たして♡」'), acting: ['aroused'], conditions: [condition('flavorValue', 'gte', { valueKey: 'epRank', value: 5 })] },
        { kind: 'quote', text: l('"Come deeper...♡"', '「奥まで来てよぉ……♡」'), acting: ['craving'], conditions: [condition('flavorValue', 'lte', { valueKey: 'epRank', value: 3 })] },
        { kind: 'quote', text: l('"More♡ Fill me up!"', '「もっとっ♡ いっぱいにしてっ！」'), acting: ['craving'], conditions: [condition('flavorValue', 'gte', { valueKey: 'epRank', value: 4 })] },
        { kind: 'quote', text: l('"Wait... don’t move..."', '「待って……動かないで……」'), acting: ['breathless'], conditions: [condition('flavorValue', 'lte', { valueKey: 'epRank', value: 2 })] },
        { kind: 'quote', text: l('"Stop moving inside me!"', '「もう中で動くのやめて！」'), acting: ['breathless'], conditions: [condition('flavorValue', 'gte', { valueKey: 'epRank', value: 3 }), condition('flavorValue', 'lte', { valueKey: 'epRank', value: 4 })] },
        { kind: 'quote', text: l('"Get out... no more!"', '「もう出てってっ……お願い！」'), acting: ['breathless'], conditions: [condition('flavorValue', 'gte', { valueKey: 'epRank', value: 5 })] },
        { kind: 'quote', text: l('"No... it’s still inside!"', '「やだっ……まだ中にいる……！」'), acting: ['hell'] },
        { kind: 'quote', text: l('"Get... out!"', '「出てっ……てぇっ！」'), acting: ['torture'] },
      ],
    },
    {
      conditions: [condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 11 }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', text: l('"(...!)"', '「（……っ）」'), acting: ['common'], epOutcome: 'below', holdApproach: { acting: ['common'], fallback: true } },
        { kind: 'quote', text: l('"(Ah...)"', '「（あっ…）」'), acting: ['aroused', 'general'], epOutcome: 'below' },
        { kind: 'quote', text: l('"(Ngh...)"', '「（んっ…）」'), acting: ['common'], epOutcome: 'below', holdApproach: { acting: ['common'] } },
        { kind: 'quote', text: l('"(Hah...)"', '「（はっ…）」'), acting: ['breathless', 'battered'], epOutcome: 'below', holdApproach: { acting: ['breathless', 'battered'] } },
        { kind: 'quote', text: l('"(...mm.)"', '「（……ん）」'), acting: ['battered', 'general'], epOutcome: 'below' },
        { kind: 'quote', text: l('"(Aah...)"', '「（ぁ…）」'), acting: ['aroused', 'general'], epOutcome: 'below' },
        { kind: 'quote', text: l('"(Nn...)"', '「（んん…）」'), acting: ['common'], epOutcome: 'below' },
        { kind: 'quote', text: l('"(Hn...!)"', '「（ひゃ…っ）」'), acting: ['general'], epOutcome: 'below', holdApproach: { acting: ['general'] } },
        { kind: 'quote', text: l('"(Oh...)"', '「（お…っ）」'), acting: ['breathless', 'general'], epOutcome: 'below', holdApproach: { acting: ['breathless', 'general'] } },
        { kind: 'quote', text: l('"(...ah.)"', '「（……あ）」'), acting: ['battered', 'general'], epOutcome: 'below' },
        { kind: 'quote', text: l('"(...!?)"', '「（……っ！？）」'), acting: ['general', 'battered'], epOutcome: 'peak' },
        { kind: 'quote', text: l('"(No, this is bad!)"', '「（これダメっ）」'), acting: ['general', 'breathless'], epOutcome: 'peak' },
        { kind: 'quote', text: l('"(Wait...!)"', '「（待っ…）」'), acting: ['hell', 'torture', 'breathless'], epOutcome: 'peak', holdApproach: { acting: ['hell', 'torture'] } },
        { kind: 'quote', text: l('"(From just that...♡)"', '「（こんなので…っ♡）」'), acting: ['general', 'aroused'], epOutcome: 'peak' },
        { kind: 'quote', text: l('"(...Oh, come on♡)"', '「（…もうっ♡）」'), acting: ['aroused', 'craving'], epOutcome: 'peak', holdApproach: { acting: ['aroused'] } },
        { kind: 'quote', text: l('"(...Such a tease... It’s building so slowly...!)"', '「（…焦らされて…ゆっくりあがってくるっ……！）」'), holdApproach: { acting: ['craving'], only: true } },
        { kind: 'quote', text: l('"(It’s coming already♡)"', '「（もう、来るっ♡）」'), acting: ['craving'], epOutcome: 'peak' },
        { kind: 'quote', text: l('"(...Ah, already...)"', '「（……ぁ、もう……）」'), acting: ['battered'], epOutcome: 'peak' },
        { kind: 'quote', text: l('"(Again...!?)"', '「（またっ……！？）」'), acting: ['hell', 'torture'], epOutcome: 'peak' },
        { kind: 'quote', text: l('"(...It’s not enough!)"', '「（…足りないっ）」'), acting: ['aroused', 'craving'], epOutcome: 'below' },
        { kind: 'quote', text: l('"(More...)"', '「（もっと…）」'), acting: ['craving'], epOutcome: 'below' },
        { kind: 'quote', text: l('"(It aches so much...♡)"', '「（切ないよぉ…♡）」'), acting: ['aroused', 'craving'], epOutcome: 'below' },
        { kind: 'quote', text: l('"(That’s barely...)"', '「（こんなのじゃ…）」'), acting: ['aroused'], epOutcome: 'below' },
      ],
    },
    {
      conditions: [condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 11 })],
      lines: [
        { kind: 'quote', text: l('"...!"', '「……っ」'), acting: ['common'], epOutcome: 'below', holdApproach: { acting: ['common'], fallback: true } },
        { kind: 'quote', text: l('"Ah..."', '「あっ…」'), acting: ['aroused', 'general'], epOutcome: 'below' },
        { kind: 'quote', text: l('"Ngh..."', '「んっ…」'), acting: ['common'], epOutcome: 'below', holdApproach: { acting: ['common'] } },
        { kind: 'quote', text: l('"Hah..."', '「はっ…」'), acting: ['breathless', 'battered'], epOutcome: 'below', holdApproach: { acting: ['breathless', 'battered'] } },
        { kind: 'quote', text: l('"...mm."', '「……ん」'), acting: ['battered', 'general'], epOutcome: 'below' },
        { kind: 'quote', text: l('"Aah..."', '「ぁ…」'), acting: ['aroused', 'general'], epOutcome: 'below' },
        { kind: 'quote', text: l('"Nn..."', '「んん…」'), acting: ['common'], epOutcome: 'below' },
        { kind: 'quote', text: l('"Hn...!"', '「ひゃ…っ」'), acting: ['general'], epOutcome: 'below', holdApproach: { acting: ['general'] } },
        { kind: 'quote', text: l('"Oh..."', '「お…っ」'), acting: ['breathless', 'general'], epOutcome: 'below', holdApproach: { acting: ['breathless', 'general'] } },
        { kind: 'quote', text: l('"...ah."', '「……あ」'), acting: ['battered', 'general'], epOutcome: 'below' },
        { kind: 'quote', text: l('"...!?"', '「……っ！？」'), acting: ['general', 'battered'], epOutcome: 'peak' },
        { kind: 'quote', text: l('"No, this is bad!"', '「これダメっ」'), acting: ['general', 'breathless'], epOutcome: 'peak' },
        { kind: 'quote', text: l('"Wait...!"', '「待っ…」'), acting: ['hell', 'torture', 'breathless'], epOutcome: 'peak', holdApproach: { acting: ['hell', 'torture'] } },
        { kind: 'quote', text: l('"From just that...♡"', '「こんなので…っ♡」'), acting: ['general', 'aroused'], epOutcome: 'peak' },
        { kind: 'quote', text: l('"...Oh, come on♡"', '「…もうっ♡」'), acting: ['aroused', 'craving'], epOutcome: 'peak', holdApproach: { acting: ['aroused'] } },
        { kind: 'quote', text: l('"Ngh♡ Such a tease..."', '「こんなっ♡ 焦らされてるっ…」'), holdApproach: { acting: ['craving'], only: true } },
        { kind: 'quote', text: l('"It’s coming already♡"', '「もう、来るっ♡」'), acting: ['craving'], epOutcome: 'peak' },
        { kind: 'quote', text: l('"...Ah, already..."', '「……ぁ、もう……」'), acting: ['battered'], epOutcome: 'peak' },
        { kind: 'quote', text: l('"Again...!?"', '「またっ……！？」'), acting: ['hell', 'torture'], epOutcome: 'peak' },
        { kind: 'quote', text: l('"...It’s not enough!"', '「…足りないっ」'), acting: ['aroused', 'craving'], epOutcome: 'below' },
        { kind: 'quote', text: l('"More..."', '「もっと…」'), acting: ['craving'], epOutcome: 'below' },
        { kind: 'quote', text: l('"It aches so much...♡"', '「切ないよぉ…♡」'), acting: ['aroused', 'craving'], epOutcome: 'below' },
        { kind: 'quote', text: l('"That’s barely..."', '「こんなのじゃ…」'), acting: ['aroused'], epOutcome: 'below' },
      ],
    },
    {
      conditions: [condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 44 }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', text: l('"(Ah... ngh...)"', '「（あっ……んっ…）」'), acting: ['aroused', 'general'], epOutcome: 'below', holdApproach: { acting: ['aroused', 'general'] } },
        { kind: 'quote', text: l('"(Nnh... wait...)"', '「（んっ……まって…）」'), acting: ['breathless', 'general'], holdApproach: { acting: ['breathless', 'general'], fallback: true } },
        { kind: 'quote', text: l('"(Hah... that hit me...)"', '「（はっ……きた…）」'), acting: ['aroused', 'general'], epOutcome: 'below' },
        { kind: 'quote', text: l('"(Ah, there...)"', '「（あっ、そこ……）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epDamageFromEnemy', value: true })], acting: ['craving', 'aroused', 'general'], epOutcome: 'below' },
        { kind: 'quote', text: l('"(Ngh... that feels... kind of good...)"', '「（んっ……気持ちいぃ…かも…）」'), acting: ['aroused'], epOutcome: 'below' },
        { kind: 'quote', text: l('"(Haa... ah...)"', '「（はぁ……あっ…）」'), acting: ['breathless', 'battered'], epOutcome: 'below', holdApproach: { acting: ['breathless', 'battered'] } },
        { kind: 'quote', text: l('"(Mmm... this feeling is dangerous...)"', '「（ん……この感じヤバいっ…）」'), acting: ['aroused', 'general'], holdApproach: { acting: ['aroused', 'general'] } },
        { kind: 'quote', text: l('"(No... I’m so close...!)"', '「（いや……もう少しなのに……！）」'), holdApproach: { acting: ['craving'], only: true } },
        { kind: 'quote', text: l('"(Ah... my body...?)"', "「（あっ……身体が…？）」"), acting: ['general'], epOutcome: 'below' },
        { kind: 'quote', text: l('"(Nn... my body...)"', '「（んん……あたしの身体…）」'), acting: ['battered', 'general'], epOutcome: 'below' },
        { kind: 'quote', text: l('"(Hah... this might be too much...)"', '「（はっ……だめかも…）」'), acting: ['breathless', 'general'], holdApproach: { acting: ['breathless', 'general'] } },
        { kind: 'quote', text: l('"(Ahh... I’m coming...♡)"', '「（あぁ…イく…っ♡）」'), acting: ['aroused', 'craving'], epOutcome: 'peak' },
        { kind: 'quote', text: l('"(Ah♡ No...)"', '「（あっ♡ ダメっ……）」'), acting: ['general', 'aroused'], epOutcome: 'peak' },
        { kind: 'quote', text: l('"(No, I’m coming...)"', '「（だめイくっ…………）」'), acting: ['hell', 'torture', 'breathless'], epOutcome: 'peak' },
        { kind: 'quote', text: l('"(Wait, I might... come...)"', '「（まってイく…… かも……）」'), acting: ['general', 'aroused'], epOutcome: 'peak' },
        { kind: 'quote', text: l('"(Ngh... not again...)"', '「（んっ……もぅやだっ…）」'), acting: ['breathless', 'battered'], epOutcome: 'peak', holdApproach: { acting: ['hell', 'torture'] } },
        { kind: 'quote', text: l('"(Finally... I can come♡)"', '「（やっと……イけるっ♡）」'), acting: ['craving'], epOutcome: 'peak' },
        { kind: 'quote', text: l('"(Ah... my strength...)"', '「（あ……力、抜け……っ）」'), acting: ['battered'], epOutcome: 'peak' },
        { kind: 'quote', text: l('"(No way... coming again...!)"', '「（うそっ……また、イく……！）」'), acting: ['hell', 'torture'], epOutcome: 'peak' },
        { kind: 'quote', text: l('"(Mmm... more...)"', '「（んっ……もっと……）」'), acting: ['aroused', 'craving'], epOutcome: 'below' },
        { kind: 'quote', text: l('"(Ahh... please... more...♡)"', '「（ああっ……もぅ……もっと…♡）」'), acting: ['craving'], epOutcome: 'below' },
        { kind: 'quote', text: l('"(Nnh, I’m...♡ I can’t finish...)"', '「（んあっ、イっ♡ ……イけない……）」'), acting: ['aroused', 'craving'], epOutcome: 'below' },
        { kind: 'quote', text: l('"(Oh♡ ...Give me more♡♡)"', '「（おっ♡ ……もっとしてよぉお♡♡）」'), acting: ['craving'], epOutcome: 'below', conditions: [condition('flavorValue', 'eq', { valueKey: 'epDamageFromCard', value: false })] },
        { kind: 'quote', text: l('"(It’s still going...?)"', '「（まだ……続くの……？）」'), acting: ['torture'], epOutcome: 'below', holdApproach: { acting: ['torture'] } },
        { kind: 'quote', text: l('"(I’m still feeling the last one...)"', '「（まだ、さっきのが……）」'), acting: ['hell'], epOutcome: 'below' },
        { kind: 'quote', text: l('"(Just a bit more...)"', '「（もうちょっとだけ……）」'), acting: ['craving'], epOutcome: 'below', conditions: [condition('flavorValue', 'eq', { valueKey: 'epDamageFromEnemy', value: false })] },
      ],
    },
    {
      conditions: [condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 44 })],
      lines: [
        { kind: 'quote', text: l('"Ah... ngh..."', '「あっ……んっ…」'), acting: ['aroused', 'general'], epOutcome: 'below', holdApproach: { acting: ['aroused', 'general'] } },
        { kind: 'quote', text: l('"Nnh... wait..."', '「んっ……まって…」'), acting: ['breathless', 'general'], holdApproach: { acting: ['breathless', 'general'], fallback: true } },
        { kind: 'quote', text: l('"Hah... that hit me..."', '「はっ……きた…」'), acting: ['aroused', 'general'], epOutcome: 'below' },
        { kind: 'quote', text: l('"Ah, there..."', '「あっ、そこ……」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epDamageFromEnemy', value: true })], acting: ['craving', 'aroused', 'general'], epOutcome: 'below' },
        { kind: 'quote', text: l('"Ngh... that feels... kind of good..."', '「んっ……気持ちいぃ…かも…」'), acting: ['aroused'], epOutcome: 'below' },
        { kind: 'quote', text: l('"Haa... ah..."', '「はぁ……あっ…」'), acting: ['breathless', 'battered'], epOutcome: 'below', holdApproach: { acting: ['breathless', 'battered'] } },
        { kind: 'quote', text: l('"Mmm... this feeling is dangerous..."', '「ん……この感じヤバいっ…」'), acting: ['aroused', 'general'], holdApproach: { acting: ['aroused', 'general'] } },
        { kind: 'quote', text: l('"Nnh♡ ...Hold this back...?"', '「んっ♡ ……これ我慢……っ？」'), holdApproach: { acting: ['craving'], only: true } },
        { kind: 'quote', text: l('"Ah... my body...?"', "「あっ……身体が…？」"), acting: ['general'], epOutcome: 'below' },
        { kind: 'quote', text: l('"Nn... my body..."', '「んん……あたしの身体…」'), acting: ['battered', 'general'], epOutcome: 'below' },
        { kind: 'quote', text: l('"Hah... this might be too much..."', '「はっ……だめかも…」'), acting: ['breathless', 'general'], holdApproach: { acting: ['breathless', 'general'] } },
        { kind: 'quote', text: l('"Ahh... I’m coming...♡"', '「あぁ…イく…っ♡」'), acting: ['aroused', 'craving'], epOutcome: 'peak' },
        { kind: 'quote', text: l('"Ah♡ No..."', '「あっ♡ ダメっ……」'), acting: ['general', 'aroused'], epOutcome: 'peak' },
        { kind: 'quote', text: l('"No, I’m coming..."', '「だめイくっ…………」'), acting: ['hell', 'torture', 'breathless'], epOutcome: 'peak' },
        { kind: 'quote', text: l('"Wait, I might... come..."', '「まってイく…… かも……」'), acting: ['general', 'aroused'], epOutcome: 'peak' },
        { kind: 'quote', text: l('"Ngh... not again..."', '「んっ……もぅやだっ…」'), acting: ['breathless', 'battered'], epOutcome: 'peak', holdApproach: { acting: ['hell', 'torture'] } },
        { kind: 'quote', text: l('"Finally... I can come♡"', '「やっと……イけるっ♡」'), acting: ['craving'], epOutcome: 'peak' },
        { kind: 'quote', text: l('"Ah... my strength..."', '「あ……力、抜け……っ」'), acting: ['battered'], epOutcome: 'peak' },
        { kind: 'quote', text: l('"No way... coming again...!"', '「うそっ……また、イく……！」'), acting: ['hell', 'torture'], epOutcome: 'peak' },
        { kind: 'quote', text: l('"Mmm... more..."', '「んっ……もっと……」'), acting: ['aroused', 'craving'], epOutcome: 'below' },
        { kind: 'quote', text: l('"Ahh... please... more...♡"', '「ああっ……もぅ……もっと…♡」'), acting: ['craving'], epOutcome: 'below' },
        { kind: 'quote', text: l('"Nnh, I’m...♡ I can’t finish..."', '「んあっ、イっ♡ ……イけない……」'), acting: ['aroused', 'craving'], epOutcome: 'below' },
        { kind: 'quote', text: l('"Oh♡ ...Give me more♡♡"', '「おっ♡ ……もっとしてよぉお♡♡」'), acting: ['craving'], epOutcome: 'below', conditions: [condition('flavorValue', 'eq', { valueKey: 'epDamageFromCard', value: false })] },
        { kind: 'quote', text: l('"Wait...!"', '「っ……待っ……！」'), acting: ['torture'], epOutcome: 'below', holdApproach: { acting: ['torture'] } },
        { kind: 'quote', text: l('"Huh... again...?"', '「えっ……また……？」'), acting: ['hell'], epOutcome: 'below' },
        { kind: 'quote', text: l('"Mmm... a little more♡"', '「ん……もう少し♡」'), acting: ['craving'], epOutcome: 'below', conditions: [condition('flavorValue', 'eq', { valueKey: 'epDamageFromEnemy', value: false })] },
      ],
    },
    {
      conditions: [condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 88 }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', text: l('"(Ahh... it is getting strong...)"', '「（あぁっ……すごい…）」'), acting: ['aroused', 'general'], epOutcome: 'below' },
        { kind: 'quote', text: l('"(My knees... are shaking...)"', '「（膝が…震えて…）」'), acting: ['battered', 'general'], epOutcome: 'below', holdApproach: { acting: ['battered', 'general'] } },
        { kind: 'quote', text: l('"(Hah... no, not yet...)"', '「（はっ……だめ、まだ…）」'), acting: ['breathless', 'general'], holdApproach: { acting: ['breathless', 'general'] } },
        { kind: 'quote', text: l('"(Ah... that is too much...)"', '「（あっ……強いぃ…）」'), acting: ['hell', 'breathless', 'general'], epOutcome: 'below', holdApproach: { acting: ['hell', 'breathless', 'general'], fallback: true } },
        { kind: 'quote', text: l('"(Nnhaa... I can feel it...)"', '「（んんぁ……感じちゃう…）」'), acting: ['aroused'], epOutcome: 'below' },
        { kind: 'quote', text: l('"(My head is foggy...)"', '「（頭がぼうっとする…）」'), acting: ['breathless', 'battered'], epOutcome: 'below' },
        { kind: 'quote', text: l('"(Ah♡ wait...)"', '「（あっ♡ 待って…）」'), acting: ['breathless', 'aroused', 'general'], holdApproach: { acting: ['breathless', 'aroused', 'general'] } },
        { kind: 'quote', text: l('"(Ngh... it is rising...)"', '「（んっ……なんかキそう…）」'), acting: ['aroused', 'general'], holdApproach: { acting: ['aroused', 'general'] } },
        { kind: 'quote', text: l('"(I don’t want to hold back anymore...!)"', '「（もう……我慢したくないのにっ！）」'), holdApproach: { acting: ['craving'], only: true } },
        { kind: 'quote', text: l('"(No... I\'m so close...)"', '「（だめ……イきそう…）」'), acting: ['breathless', 'general'], holdApproach: { acting: ['breathless', 'general'] } },
        { kind: 'quote', text: l('"(Hah... hah... I can still hold it...)"', '「（はっ……はっ……我慢っ…）」'), acting: ['breathless'], holdApproach: { acting: ['breathless'] } },
        { kind: 'quote', text: l('"(Aah! No, no, no...!!)"', '「（ああっ！だめだめっだめっ……！！）」'), acting: ['general', 'breathless'], epOutcome: 'peak' },
        { kind: 'quote', text: l('"(Nnngh♡♡! I’m coming...)"', '「（～～っ♡♡！ ぃく…………）」'), acting: ['aroused', 'craving'], epOutcome: 'peak' },
        { kind: 'quote', text: l('"(Ah... no, I’m coming...)"', '「（あー…だめいく……）」'), acting: ['battered', 'breathless'], epOutcome: 'peak' },
        { kind: 'quote', text: l('"(Ngh... please, stop... stop...!)"', '「（ん゛んっ……もうやめ、やめてっ…！）」'), acting: ['hell', 'torture', 'breathless'], epOutcome: 'peak', conditions: [condition('flavorValue', 'eq', { valueKey: 'epDamageFromCard', value: false })] },
        { kind: 'quote', text: l('"(Ah... ahhh... ah, ah, ah♡)"', '「（あっ…ああっ…… あ、あ、あっ♡）」'), acting: ['general', 'aroused'], epOutcome: 'peak' },
        { kind: 'quote', text: l('"(Ngh... oh... o-ohhh♡♡)"', '「（んっ…んおっ…… お、お゛、ぉ゛お゛っ♡♡）」'), acting: ['hell', 'torture'], epOutcome: 'peak' },
        { kind: 'quote', text: l('"(Ahh♡ Finally... I’m coming♡)"', '「（あぁっ♡ やっと……イけるぅっ♡）」'), acting: ['craving'], epOutcome: 'peak' },
        { kind: 'quote', text: l('"(Ah... I can’t stay on my feet...)"', '「（あっ……もう、立ってられな……っ）」'), acting: ['battered'], epOutcome: 'peak' },
        { kind: 'quote', text: l('"(Ngh... come on! More!)"', '「（んっ……もおお！ もっとおお！）」'), acting: ['craving'], epOutcome: 'below' },
        { kind: 'quote', text: l('"(I... can’t finish... Why?♡♡)"', '「（ィ…けないっ…… なんでよぉ♡♡）」'), acting: ['aroused', 'craving'], epOutcome: 'below' },
        { kind: 'quote', text: l('"(Ah... ah, ah... ah...)"', '「（あっ…あ、あっ …………ぁ…）」'), acting: ['aroused'], epOutcome: 'below' },
        { kind: 'quote', text: l('"(Oh... I can’t help it... I want more♡)"', '「（おっ……ダメだ… もっと欲しくなっちゃう♡）」'), acting: ['aroused', 'craving'], epOutcome: 'below' },
        { kind: 'quote', text: l('"(It’s still going...?)"', '「（まだ……続くの……？）」'), acting: ['torture'], epOutcome: 'below', holdApproach: { acting: ['torture'] } },
        { kind: 'quote', text: l('"(Huh... over already?)"', '「（あれ……もう終わり？）」'), acting: ['craving'], epOutcome: 'below' },
      ],
    },
    {
      conditions: [condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 88 })],
      lines: [
        { kind: 'quote', text: l('"Ahh... it is getting strong..."', '「あぁっ……すごい…」'), acting: ['aroused', 'general'], epOutcome: 'below' },
        { kind: 'quote', text: l('"Ngh... (my knees...)"', '「んっ……(膝が…震えて…)」'), acting: ['battered', 'general'], epOutcome: 'below', holdApproach: { acting: ['battered', 'general'] } },
        { kind: 'quote', text: l('"Hah... no, not yet..."', '「はっ……だめ、まだ…」'), acting: ['breathless', 'general'], holdApproach: { acting: ['breathless', 'general'] } },
        { kind: 'quote', text: l('"Ah... that is too much..."', '「あっ……強いぃ…」'), acting: ['hell', 'breathless', 'general'], epOutcome: 'below', holdApproach: { acting: ['hell', 'breathless', 'general'], fallback: true } },
        { kind: 'quote', text: l('"Nnhaa... I can feel it..."', '「んんぁ……感じちゃう…」'), acting: ['aroused'], epOutcome: 'below' },
        { kind: 'quote', text: l('"Haa... (my head is going blank...)"', '「はぁ……(頭がぼうっとする…)」'), acting: ['breathless', 'battered'], epOutcome: 'below' },
        { kind: 'quote', text: l('"Ah♡ wait..."', '「あっ♡ 待って…」'), acting: ['breathless', 'aroused', 'general'], holdApproach: { acting: ['breathless', 'aroused', 'general'] } },
        { kind: 'quote', text: l('"Ngh... it is rising..."', '「んっ……なんかキそう…」'), acting: ['aroused', 'general'], holdApproach: { acting: ['aroused', 'general'] } },
        { kind: 'quote', text: l('"Ahh♡ ...I don’t want to hold back!♡"', '「あぁっ♡ ……我慢いやだっ！？♡」'), holdApproach: { acting: ['craving'], only: true } },
        { kind: 'quote', text: l('"No... I\'m so close..."', '「だめ……イきそう…」'), acting: ['breathless', 'general'], holdApproach: { acting: ['breathless', 'general'] } },
        { kind: 'quote', text: l('"Hah... hah... I can still hold it..."', '「はっ……はっ……我慢っ…」'), acting: ['breathless'], holdApproach: { acting: ['breathless'] } },
        { kind: 'quote', text: l('"Aah! No, no, no...!!"', '「ああっ！だめだめっだめっ……！！」'), acting: ['general', 'breathless'], epOutcome: 'peak' },
        { kind: 'quote', text: l('"Nnngh♡♡! I’m coming..."', '「～～っ♡♡！ ぃく…………」'), acting: ['aroused', 'craving'], epOutcome: 'peak' },
        { kind: 'quote', text: l('"Ah... no, I’m coming..."', '「あー…だめいく……」'), acting: ['battered', 'breathless'], epOutcome: 'peak' },
        { kind: 'quote', text: l('"Ngh... please, stop... stop...!"', '「ん゛んっ……もうやめ、やめてっ…！」'), acting: ['hell', 'torture', 'breathless'], epOutcome: 'peak', conditions: [condition('flavorValue', 'eq', { valueKey: 'epDamageFromCard', value: false })] },
        { kind: 'quote', text: l('"Ah... ahhh... ah, ah, ah♡"', '「あっ…ああっ…… あ、あ、あっ♡」'), acting: ['general', 'aroused'], epOutcome: 'peak' },
        { kind: 'quote', text: l('"Ngh... oh... o-ohhh♡♡"', '「んっ…んおっ…… お、お゛、ぉ゛お゛っ♡♡」'), acting: ['hell', 'torture'], epOutcome: 'peak' },
        { kind: 'quote', text: l('"Ahh♡ Finally... I’m coming♡"', '「あぁっ♡ やっと……イけるぅっ♡」'), acting: ['craving'], epOutcome: 'peak' },
        { kind: 'quote', text: l('"Ah... I can’t stay on my feet..."', '「あっ……もう、立ってられな……っ」'), acting: ['battered'], epOutcome: 'peak' },
        { kind: 'quote', text: l('"Ngh... come on! More!"', '「んっ……もおお！ もっとおお！」'), acting: ['craving'], epOutcome: 'below' },
        { kind: 'quote', text: l('"I... can’t finish... Why?♡♡"', '「ィ…けないっ…… なんでよぉ♡♡」'), acting: ['aroused', 'craving'], epOutcome: 'below' },
        { kind: 'quote', text: l('"Ah... ah, ah... ah..."', '「あっ…あ、あっ …………ぁ…」'), acting: ['aroused'], epOutcome: 'below' },
        { kind: 'quote', text: l('"Oh... I can’t help it... I want more♡"', '「おっ……ダメだ… もっと欲しくなっちゃう♡」'), acting: ['aroused', 'craving'], epOutcome: 'below' },
        { kind: 'quote', text: l('"Wait...!"', '「っ……待っ……！」'), acting: ['torture'], epOutcome: 'below', holdApproach: { acting: ['torture'] } },
        { kind: 'quote', text: l('"Mmm... just a little more♡"', '「ん……もうちょっとだけ♡」'), acting: ['craving'], epOutcome: 'below' },
      ],
    },
    {
      conditions: [condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 143 }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', text: l('"(Ahh♡ this is bad...!)"', '「（あぁっ♡これ、ヤバい…！）」'), acting: ['aroused', 'general'], epOutcome: 'peak', holdApproach: { acting: ['aroused', 'general'] } },
        { kind: 'quote', text: l('"(Ngh... I am going to lose control...)"', '「（んっ……おかしくなるぅ…）」'), acting: ['breathless', 'aroused'], epOutcome: 'peak', holdApproach: { acting: ['breathless', 'aroused'] } },
        { kind: 'quote', text: l('"(Hah♡ this is so intense...!)"', '「（はぁっ♡ こんな…すごいの…！）」'), acting: ['craving', 'aroused'], epOutcome: 'peak', holdApproach: { acting: ['craving', 'aroused'] } },
        { kind: 'quote', text: l('"(Ah... no, I am close...)"', '「（あっ……だめ、もうっ…）」'), acting: ['breathless', 'general'], epOutcome: 'peak', holdApproach: { acting: ['breathless', 'general'], fallback: true } },
        { kind: 'quote', text: l('"(I have no strength left...)"', '「（もう…力が入らない…）」'), acting: ['breathless', 'battered'], epOutcome: 'peak', holdApproach: { acting: ['breathless', 'battered'] } },
        { kind: 'quote', text: l('"(Naaagh!? Hah... hah...)"', '「（んぁあ～～っ！！？ はぁ……はあっ……）」'), acting: ['general', 'breathless', 'battered'], epOutcome: 'below' },
        { kind: 'quote', text: l('"(Oh, ngh... no more, please stop!)"', '「（お゛っ…んああ……もうこれ以上やめてっ！）」'), acting: ['hell', 'torture', 'breathless'], epOutcome: 'below' },
        { kind: 'quote', text: l('"(Ah, aaah, ah, ah... ngh...♡)"', '「（ぁあっ、ああっ、あ、あ……んぁ………♡）」'), acting: ['general', 'aroused'], epOutcome: 'below' },
        { kind: 'quote', text: l('"(Ahh...♡ One hit and I’m right on the edge♡♡)"', '「（あっ、んぁあああ～ ……一発で仕上げられちゃった♡♡）」'), acting: ['aroused', 'craving'], epOutcome: 'below' },
        { kind: 'quote', text: l('"(Coming... coming... hey, more, please!)"', '「（ぃく…いくいく………… っねえぇえ、もっとぉおお）」'), acting: ['craving'], epOutcome: 'below', conditions: [condition('flavorValue', 'eq', { valueKey: 'epDamageFromCard', value: false })] },
        { kind: 'quote', text: l('"(Ah... did it stop...? My body’s still...)"', '「（あ゛っ……止まっ、た……？ まだ、身体がっ……）」'), acting: ['hell', 'torture'], epOutcome: 'below' },
        { kind: 'quote', text: l('"(Hah... haa... my knees are shaking...)"', '「（はっ……はぁ……膝、がくがく……）」'), acting: ['battered'], epOutcome: 'below' },
        { kind: 'quote', text: l('"(N-no... coming, coming, coming...)"', '「（だべぇ…いぐぃぐぃぐっ…………）」'), acting: ['hell', 'torture'], epOutcome: 'peak' },
        { kind: 'quote', text: l('"(Oh... ohhhh!)"', '「（お゛っ…お゛お゛お゛ぉおおっ）」'), acting: ['hell', 'torture'], epOutcome: 'peak', holdApproach: { acting: ['hell', 'torture'] } },
        { kind: 'quote', text: l('"(Please... no, I’m...)"', '「（ゆるじでっ……だめ、ィっ……）」'), acting: ['hell', 'torture'], epOutcome: 'peak' },
        { kind: 'quote', text: l('"(Ahh♡ So good♡ I’m so close...♡♡)"', '「（ああっ♡ すごいよっ♡ イきそっ………♡♡）」'), acting: ['craving'], epOutcome: 'peak' },
        { kind: 'quote', text: l('"(Nnnooh... feels so good♡♡♡)"', '「（んぉおおおっ……ぎぼじい♡♡♡）」'), acting: ['craving'], epOutcome: 'peak' },
        { kind: 'quote', text: l('"(Please... just let it stop for a second...!)"', '「（少しでいいから……止まって……！）」'), acting: ['breathless'], epOutcome: 'peak' },
      ],
    },
    {
      conditions: [condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 143 })],
      lines: [
        { kind: 'quote', text: l('"Ahh♡ this is bad...!"', '「あぁっ♡これ、ヤバい…！」'), acting: ['aroused', 'general'], epOutcome: 'peak', holdApproach: { acting: ['aroused', 'general'] } },
        { kind: 'quote', text: l('"Ngh... I am going to lose control..."', '「んっ……おかしくなるぅ…」'), acting: ['breathless', 'aroused'], epOutcome: 'peak', holdApproach: { acting: ['breathless', 'aroused'] } },
        { kind: 'quote', text: l('"Hah♡ this is so intense...!"', '「はぁっ♡ こんな…すごいの…！」'), acting: ['craving', 'aroused'], epOutcome: 'peak', holdApproach: { acting: ['craving', 'aroused'] } },
        { kind: 'quote', text: l('"Ah... no, I am close..."', '「あっ……だめ、もうっ…」'), acting: ['breathless', 'general'], epOutcome: 'peak', holdApproach: { acting: ['breathless', 'general'], fallback: true } },
        { kind: 'quote', text: l('"Nnhaa♡ (I have no strength left...)"', "「んんぁ～♡ (もう…力が入らない…)」"), acting: ['breathless', 'battered'], epOutcome: 'peak', holdApproach: { acting: ['breathless', 'battered'] } },
        { kind: 'quote', text: l('"Naaagh!? Hah... hah..."', '「んぁあ～～っ！！？ はぁ……はあっ……」'), acting: ['general', 'breathless', 'battered'], epOutcome: 'below' },
        { kind: 'quote', text: l('"Oh, ngh... no more, please stop!"', '「お゛っ…んああ……もうこれ以上やめてっ！」'), acting: ['hell', 'torture', 'breathless'], epOutcome: 'below' },
        { kind: 'quote', text: l('"Ah, aaah, ah, ah... ngh...♡"', '「ぁあっ、ああっ、あ、あ……んぁ………♡」'), acting: ['general', 'aroused'], epOutcome: 'below' },
        { kind: 'quote', text: l('"Ahh...♡ One hit and I’m right on the edge♡♡"', '「あっ、んぁあああ～ ……一発で仕上げられちゃった♡♡」'), acting: ['aroused', 'craving'], epOutcome: 'below' },
        { kind: 'quote', text: l('"Coming... coming... hey, more, please!"', '「ぃく…いくいく………… っねえぇえ、もっとぉおお」'), acting: ['craving'], epOutcome: 'below', conditions: [condition('flavorValue', 'eq', { valueKey: 'epDamageFromCard', value: false })] },
        { kind: 'quote', text: l('"Ah... did it stop...? My body’s still..."', '「あ゛っ……止まっ、た……？ まだ、身体がっ……」'), acting: ['hell', 'torture'], epOutcome: 'below' },
        { kind: 'quote', text: l('"Hah... haa... my knees are shaking..."', '「はっ……はぁ……膝、がくがく……」'), acting: ['battered'], epOutcome: 'below' },
        { kind: 'quote', text: l('"N-no... coming, coming, coming..."', '「だべぇ…いぐぃぐぃぐっ…………」'), acting: ['hell', 'torture'], epOutcome: 'peak' },
        { kind: 'quote', text: l('"Oh... ohhhh!"', '「お゛っ…お゛お゛お゛ぉおおっ」'), acting: ['hell', 'torture'], epOutcome: 'peak', holdApproach: { acting: ['hell', 'torture'] } },
        { kind: 'quote', text: l('"Please... no, I’m..."', '「ゆるじでっ……だめ、ィっ……」'), acting: ['hell', 'torture'], epOutcome: 'peak' },
        { kind: 'quote', text: l('"Ahh♡ So good♡ I’m so close...♡♡"', '「ああっ♡ すごいよっ♡ イきそっ………♡♡」'), acting: ['craving'], epOutcome: 'peak' },
        { kind: 'quote', text: l('"Nnnooh... feels so good♡♡♡"', '「んぉおおおっ……ぎぼじい♡♡♡」'), acting: ['craving'], epOutcome: 'peak' },
        { kind: 'quote', text: l('"Please... help me...!"', '「もうっ……助けてよぉ……！」'), acting: ['breathless'], epOutcome: 'peak' },
      ],
    },
    {
      conditions: [condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 242 }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', text: l('"(Aah♡ no, no more...!)"', '「（あぁっ♡だめ、これ以上は…！）」'), acting: ['breathless', 'general'], holdApproach: { acting: ['breathless', 'general'] } },
        { kind: 'quote', text: l('"(Nghaa... it is too intense...!)"', '「（んがぁ……強すぎる…！）」'), acting: ['breathless', 'general'], holdApproach: { acting: ['breathless', 'general'], fallback: true } },
        { kind: 'quote', text: l('"(I’m shaking...!)"', '「（体が震える…！）」'), acting: ['aroused', 'general'], holdApproach: { acting: ['aroused', 'general'] } },
        { kind: 'quote', text: l('"(I’m sorry♡ I don’t want to hold baaack...♡♡)"', '「（ごめんなさいっ♡ 我慢やだあぁ……♡♡）」'), holdApproach: { acting: ['craving'], only: true } },
        { kind: 'quote', text: l('"(Ahh... I can\'t hold back...!)"', '「（あぁ……我慢できない…！）」'), acting: ['battered', 'aroused'] },
        { kind: 'quote', text: l('"(Nnnh♡ I am breaking...!)"', '「（んんっ♡ 壊れそう…！）」'), acting: ['breathless'], holdApproach: { acting: ['breathless'] } },
        { kind: 'quote', text: l('"(Hih... gh... I can’t take any moooore!!)"', '「（ひっ……ぐ……もうだめぇえ゛え゛え゛！！）」'), acting: ['hell', 'torture'] },
        { kind: 'quote', text: l('"(Oh... I’m breaking...)"', '「（お゛っ……壊れるっ……）」'), acting: ['hell', 'torture'], holdApproach: { acting: ['hell', 'torture'] } },
        { kind: 'quote', text: l('"(My limit... nguuuuh!!)"', '「（もっ、限界で…… んぐぅううっ！！）」'), acting: ['hell', 'torture'] },
        { kind: 'quote', text: l('"(Please... just let it stop for a second...!)"', '「（少しでいいから……止まって……！）」'), acting: ['breathless'] },
        { kind: 'quote', text: l('"(Don’t stop... a little more...♡)"', '「（止まっちゃやだ……もう少し……♡）」'), acting: ['craving'] },
        { kind: 'quote', text: l('"(I can barely stand...)"', '「（立ってるのが……やっと……）」'), acting: ['battered'], holdApproach: { acting: ['battered'] } },
      ],
    },
    {
      conditions: [condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 242 })],
      lines: [
        { kind: 'quote', text: l('"Aah♡ no, no more...!"', '「あぁっ♡だめ、これ以上は…！」'), acting: ['breathless', 'general'], holdApproach: { acting: ['breathless', 'general'] } },
        { kind: 'quote', text: l('"Nghaa... it is too intense...!"', '「んがぁ……強すぎる…！」'), acting: ['breathless', 'general'], holdApproach: { acting: ['breathless', 'general'], fallback: true } },
        { kind: 'quote', text: l('"Hah♡ (my body is shaking...!)"', '「はぁっ♡ (体が震える…！)」'), acting: ['aroused', 'general'], holdApproach: { acting: ['aroused', 'general'] } },
        { kind: 'quote', text: l('"Ah♡ I’m coming♡ ...Hold back!? Nngh!♡♡"', '「あっ♡ これいく♡ ……我慢！？ ぐぅっ！♡♡」'), holdApproach: { acting: ['craving'], only: true } },
        { kind: 'quote', text: l('"Ahh... I can\'t hold back...!"', '「あぁ……我慢できない…！」'), acting: ['battered', 'aroused'] },
        { kind: 'quote', text: l('"Nnnh♡ I am breaking...!"', '「んんっ♡ 壊れそう…！」'), acting: ['breathless'], holdApproach: { acting: ['breathless'] } },
        { kind: 'quote', text: l('"Hih... gh... I can’t take any moooore!!"', '「ひっ……ぐ……もうだめぇえ゛え゛え゛！！」'), acting: ['hell', 'torture'] },
        { kind: 'quote', text: l('"Oh... I’m breaking..."', '「お゛っ……壊れるっ……」'), acting: ['hell', 'torture'], holdApproach: { acting: ['hell', 'torture'] } },
        { kind: 'quote', text: l('"My limit... nguuuuh!!"', '「もっ、限界で…… んぐぅううっ！！」'), acting: ['hell', 'torture'] },
        { kind: 'quote', text: l('"Please... help me...!"', '「もうっ……助けてよぉ……！」'), acting: ['breathless'] },
        { kind: 'quote', text: l('"There♡ Again...!"', '「そこっ♡ もう一回……！」'), acting: ['craving'] },
        { kind: 'quote', text: l('"My legs... no strength..."', '「あし……力が……」'), acting: ['battered'], holdApproach: { acting: ['battered'] } },
      ],
    },
    {
      conditions: [condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 484 }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', text: l('"(Aahh♡ it hurts... but I feel it...!)"', '「（あぁぁ♡ 苦しい……感じちゃう…！）」'), acting: ['breathless', 'aroused'], holdApproach: { acting: ['breathless', 'aroused'] } },
        { kind: 'quote', text: l('"(Nghaa... no, I can\'t take this...!)"', '「（かはっ……だめ、耐えられない…！）」'), acting: ['breathless', 'battered'] },
        { kind: 'quote', text: l('"(Hahh♡ my mind is melting...!)"', '「（はぁぁ♡ 頭がバカになるぅ…！）」'), acting: ['craving', 'aroused'], holdApproach: { acting: ['craving', 'aroused'] } },
        { kind: 'quote', text: l('"(Aah... stop... I\'m going to cum...!)"', '「（あぁ……止めて……こんなのすぐイっちゃう…！）」'), acting: ['breathless', 'general'], conditions: [condition('flavorValue', 'eq', { valueKey: 'epDamageFromCard', value: false })] },
        { kind: 'quote', text: l('"(Nnhaa♡ I can\'t breathe...♡)"', '「（んはぁ♡ 息がっ、できないっ♡）」'), acting: ['breathless'], holdApproach: { acting: ['breathless'] } },
        { kind: 'quote', text: l('"(Oh, help... help me...)"', '「（お゛っ、助け……だずげでっ……）」'), acting: ['hell', 'torture'], holdApproach: { acting: ['hell', 'torture'] } },
        { kind: 'quote', text: l('"(Aaah, coming... no, not again...)"', '「（あ゛～いぐ…… だめまだいぐ………っ）」'), acting: ['hell', 'torture'] },
        { kind: 'quote', text: l('"(I said I can’t... uuugh!)"', '「（もう無理だっていっでる、ぅおお゛お゛）」'), acting: ['hell', 'torture'], holdApproach: { acting: ['hell', 'torture'] } },
        { kind: 'quote', text: l('"Ngh... ghah... (I’ll die... I can’t breathe...)"', '「んご…がはっ……（もう死んじゃうっ…息がっ……）」'), acting: ['hell', 'torture'] },
        { kind: 'quote', text: l('"(Ah, aaah... all of it at once...!)"', '「（あっ、ああっ……いっぺんに、こんなっ……！）」'), acting: ['general'], holdApproach: { acting: ['general'], fallback: true } },
        { kind: 'quote', text: l('"(I can barely stand...)"', '「（立ってるのが……やっと……）」'), acting: ['battered'], holdApproach: { acting: ['battered'] } },
      ],
    },
    {
      conditions: [condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 484 })],
      lines: [
        { kind: 'quote', text: l('"Aahh♡ it hurts... but I feel it...!"', '「あぁぁ♡ 苦しい……感じちゃう…！」'), acting: ['breathless', 'aroused'], holdApproach: { acting: ['breathless', 'aroused'] } },
        { kind: 'quote', text: l('"Nghaa... no, I can\'t take this...!"', '「かはっ……だめ、耐えられない…！」'), acting: ['breathless', 'battered'] },
        { kind: 'quote', text: l('"Hahh♡ my mind is melting...!"', '「はぁぁ♡ 頭がバカになるぅ…！」'), acting: ['craving', 'aroused'], holdApproach: { acting: ['craving', 'aroused'] } },
        { kind: 'quote', text: l('"Aah... stop... I\'m going to cum...!"', '「あぁ……止めて……こんなのすぐイっちゃう…！」'), acting: ['breathless', 'general'], conditions: [condition('flavorValue', 'eq', { valueKey: 'epDamageFromCard', value: false })] },
        { kind: 'quote', text: l('"Nnhaa♡ I can\'t breathe...♡"', '「んはぁ♡ 息がっ、できないっ♡」'), acting: ['breathless'], holdApproach: { acting: ['breathless'] } },
        { kind: 'quote', text: l('"Oh, help... help me..."', '「お゛っ、助け……だずげでっ……」'), acting: ['hell', 'torture'], holdApproach: { acting: ['hell', 'torture'] } },
        { kind: 'quote', text: l('"Aaah, coming... no, not again..."', '「あ゛～いぐ…… だめまだいぐ………っ」'), acting: ['hell', 'torture'] },
        { kind: 'quote', text: l('"I said I can’t... uuugh!"', '「もう無理だっていっでる、ぅおお゛お゛」'), acting: ['hell', 'torture'], holdApproach: { acting: ['hell', 'torture'] } },
        { kind: 'quote', text: l('"Ah, aaah... all of it at once...!"', '「あっ、ああっ……いっぺんに、こんなっ……！」'), acting: ['general'], holdApproach: { acting: ['general'], fallback: true } },
        { kind: 'quote', text: l('"My legs... no strength..."', '「あし……力が……」'), acting: ['battered'], holdApproach: { acting: ['battered'] } },
      ],
    },
    {
      conditions: [condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', text: l('"(Aaaagh♡♡ no, I can\'t endure this...!)"', '「（あ゛ぁぁ♡♡ だめ、こんな゛の！耐えられな゛い…！）」'), acting: ['breathless'] },
        { kind: 'quote', text: l('"(Nghaaah...♡ my body is going numb...!)"', '「（ん゛がらだ……♡ 体がっ♡ しびれてるっ…！）」'), acting: ['battered', 'general'], holdApproach: { acting: ['battered', 'general'], fallback: true } },
        { kind: 'quote', text: l('"(Haaah♡♡♡ I am falling apart♡...!)"', '「（はぁ゛ぁ♡♡♡ おかしくなる♡…！）」'), acting: ['breathless', 'craving', 'aroused'], holdApproach: { acting: ['breathless', 'craving', 'aroused'] } },
        { kind: 'quote', text: l('"(Aah, aahh♡ no more, no more...!)"', '「（あ゛、あぁっ♡ もう、無理……！）」'), acting: ['breathless'] },
        { kind: 'quote', text: l('"(Nnngh♡ I can\'t even think♡♡♡...!)"', '「（ん゛んっ♡何も考えられな゛い♡♡♡…！）」'), acting: ['battered', 'aroused'], holdApproach: { acting: ['battered', 'aroused'] } },
        { kind: 'quote', text: l('"(Oh... ooooh... oooh...)"', '「（お゛っ…ぉお゛お゛っ……お゛お゛ぉ゛……）」'), acting: ['hell', 'torture'], holdApproach: { acting: ['hell', 'torture'] } },
        { kind: 'quote', text: l('"(I’m dying... I’m gonna die...)"', '「（じぬぅ……じんじゃうう゛う゛う゛）」'), acting: ['hell', 'torture'] },
        { kind: 'quote', text: l('"(G-guhhhhhh...)"', '「（ぎ、ぐぅう゛う゛う゛う゛う゛う゛）」'), acting: ['hell', 'torture'], holdApproach: { acting: ['hell', 'torture'] } },
        { kind: 'quote', text: l('"(If I... hold this back♡♡ I’ll breeeak!!!♡)"', '「（こん、なの…我慢したらっ♡♡ 壊゛れるぅ゛う゛う゛！！！♡）」'), holdApproach: { acting: ['torture'], only: true } },
        { kind: 'quote', text: l('"(I’m breaking... losing my mind...)"', '「（ごわれ゛るっ…お゛がじぐなるっ……）」'), acting: ['hell', 'torture'] },
        { kind: 'quote', text: l('"(Ah, my body’s all wrong... stooop!!)"', '「（あっ、もう身体変なんです……っやべでえ゛え゛え゛！！）」'), acting: ['hell', 'torture'], conditions: [condition('flavorValue', 'eq', { valueKey: 'epDamageFromCard', value: false })] },
        { kind: 'quote', text: l('"(I can barely stand...)"', '「（立ってるのが……やっと……）」'), acting: ['battered'] },
      ],
    },
    {
      lines: [
        { kind: 'quote', text: l('"Aaaagh♡♡ no, I can\'t endure this...!"', '「あ゛ぁぁ♡♡ だめ、こんな゛の！耐えられな゛い…！」'), acting: ['breathless'] },
        { kind: 'quote', text: l('"Nghaaah...♡ my body is going numb...!"', '「ん゛がらだ……♡ 体がっ♡ しびれてるっ…！」'), acting: ['battered', 'general'], holdApproach: { acting: ['battered', 'general'], fallback: true } },
        { kind: 'quote', text: l('"Haaah♡♡♡ I am falling apart♡...!"', '「はぁ゛ぁ♡♡♡ おかしくなる♡…！」'), acting: ['breathless', 'craving', 'aroused'], holdApproach: { acting: ['breathless', 'craving', 'aroused'] } },
        { kind: 'quote', text: l('"Pleas—♡ Please♡♡ Let me cooome♡♡"', '「おねが、っ♡ お願いします♡♡ いがぜでぇえ゛え゛♡♡」'), holdApproach: { acting: ['craving'], only: true } },
        { kind: 'quote', text: l('"Aah, aahh♡ no more, no more...!"', '「あ゛、あぁっ♡ もう、無理……！」'), acting: ['breathless'] },
        { kind: 'quote', text: l('"Nnngh♡ I can\'t even think♡♡♡...!"', '「ん゛んっ♡何も考えられな゛い♡♡♡…！」'), acting: ['battered', 'aroused'], holdApproach: { acting: ['battered', 'aroused'] } },
        { kind: 'quote', text: l('"Oh... ooooh... oooh..."', '「お゛っ…ぉお゛お゛っ……お゛お゛ぉ゛……」'), acting: ['hell', 'torture'], holdApproach: { acting: ['hell', 'torture'] } },
        { kind: 'quote', text: l('"I’m dying... I’m gonna die..."', '「じぬぅ……じんじゃうう゛う゛う゛」'), acting: ['hell', 'torture'] },
        { kind: 'quote', text: l('"G-guhhhhhh..."', '「ぎ、ぐぅう゛う゛う゛う゛う゛う゛」'), acting: ['hell', 'torture'], holdApproach: { acting: ['hell', 'torture'] } },
        { kind: 'quote', text: l('"If I... hold this back♡♡ I’ll breeeak!!!♡"', '「こん、なの…我慢したらっ♡♡ 壊゛れるぅ゛う゛う゛！！！♡」'), holdApproach: { acting: ['torture'], only: true } },
        { kind: 'quote', text: l('"I’m breaking... losing my mind..."', '「ごわれ゛るっ…お゛がじぐなるっ……」'), acting: ['hell', 'torture'] },
        { kind: 'quote', text: l('"Ah, my body’s all wrong... stooop!!"', '「あっ、もう身体変なんです……っやべでえ゛え゛え゛！！」'), acting: ['hell', 'torture'], conditions: [condition('flavorValue', 'eq', { valueKey: 'epDamageFromCard', value: false })] },
        { kind: 'quote', text: l('"My legs... no strength..."', '「あし……力が……」'), acting: ['battered'] },
      ],
    },
  ],
  [FLAVOR_EVENTS.Battle.HeldEpDecay]: [
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'heldAtLeastMax', value: true })],
      lines: [
        { kind: 'narration', text: l('{player} struggles to keep the pent-up pleasure from spilling over.', '{player}は押しとどめた快感が溢れない様必死に我慢している。') },
        { kind: 'narration', text: l('On the verge of climax, {player} tries desperately to calm down.', '{player}は今にもイきそうな身体を何とか落ち着かせようとしている。') },
        { kind: 'narration', text: l('{player} fights to hold on at the brink of climax.', '{player}はイきかけの身体で必死に耐えている。') },
      ],
    },
    {
      lines: [
        { kind: 'narration', text: l('{player} hugs her trembling body.', '{player}は震える体を抱きしめている。') },
        { kind: 'narration', text: l('{player} holds back the pleasure welling up inside her.', '{player}は溢れそうな快感を押さえつけている。') },
        { kind: 'narration', text: l('{player} endures the lingering effects of holding back.', '{player}は我慢の余韻に耐えている。') },
      ],
    },
  ],
  [FLAVOR_EVENTS.Battle.AftershocksAfterConsumption]: [
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'playerFainted', value: true })],
      lines: [
        { kind: 'narration', text: l(
          'Unconscious, {player} breathes raggedly, each breath a struggle.',
          '意識を失った{player}の呼吸が苦しげに乱れている。',
        ) },
      ],
    },
    {
      conditions: [condition('flavorValue', 'gte', { valueKey: 'remainingStacks', value: 50 })],
      lines: [
        { kind: 'quote', text: l('"...! ...!!"', '「……！ ……！！」') },
        { kind: 'narration', text: l('{player} is convulsing with rolled-back eyes.', '{player}は白目を剥いて痙攣している。') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'gte', { valueKey: 'remainingStacks', value: 20 })],
      lines: [
        { kind: 'quote', text: l('"...ah... aah..."', '「……あ……ぁ……」') },
        { kind: 'narration', text: l("{player} is limp and motionless.", '{player}はぐったりとして動かない。') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'gt', { valueKey: 'remainingStacks', value: 5 })],
      lines: [
        { kind: 'quote', text: l('"...hah♡... hah♡... hah♡..."', '「……はっ♡……はっ♡…はっ♡…」') },
        { kind: 'narration', text: l("{player} can only manage shallow breaths.", "{player}は浅い呼吸を繰り返すのがやっとだ。") },
      ],
    },
    {
      conditions: [condition('flavorValue', 'gt', { valueKey: 'remainingStacks', value: 0 })],
      lines: [
        { kind: 'quote', text: l('"...hhaa♡... hhaa♡..."', '「……ふーっ♡……ふーっ♡……」') },
        { kind: 'narration', text: l('{player} is almost out of breath.', '{player}は息も絶え絶えだ。') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'gt', { valueKey: 'playerEnergy', value: 0 })],
      lines: [
        { kind: 'quote', text: l('"Hah... hah..."', '「はぁ……はぁ……」') },
        { kind: 'narration', text: l('{player} steadies her ragged breathing.', '{player}は乱れた呼吸を整えた。') },
      ],
    },
    {
      lines: [
        { kind: 'quote', text: l('"...hah♡... hah♡..."', '「……はぁっ♡……はぁっ♡……」') },
        { kind: 'narration', text: l('{player} struggles to suppress the lingering waves of pleasure.', '{player}は絶頂の余韻を押し殺すのに精一杯だ。') },
      ],
    },
  ],
  [FLAVOR_EVENTS.Battle.SensitivityLevelUp]: [
    {
      conditions: [condition('flavorValue', 'gte', { valueKey: 'sensitivityLevel', value: 5 })],
      lines: [
        { kind: 'important', text: l(
          'Even the slightest touch to her fully developed {part} is too much for {player} to bear.',
          '{player}の{part}は、開発し尽されてわずかな刺激にも耐えられない。',
        ) },
      ],
    },
    {
      lines: [
        { kind: 'important', text: l(
          '{player} feels heightened sensitivity in her {defaultPart}.',
          '{player}の{defaultPart}は開発され、{sensitivityAdverb}敏感になってしまった。',
        ) },
      ],
    },
  ],
  [FLAVOR_EVENTS.Effect.AddCardToHand]: [
    { kind: 'system', text: l('{source}: add {amount} {card}', '{source}：カード[{card}]を{amount}枚手札に追加') },
  ],
  [FLAVOR_EVENTS.Effect.DrawCards]: [
    { kind: 'system', text: l('{source}: draw {amount}', '{source}：カードを{amount}枚ドロー') },
  ],
  [FLAVOR_EVENTS.Effect.DiscardHand]: [
    { kind: 'system', text: l('{source}: discard hand', '{source}：手札を捨てる') },
  ],
  [FLAVOR_EVENTS.Effect.SetEpReserveRatio]: [
    { kind: 'system', text: l('{source}: Pleasure floor set to {amount}', '{source}：快感値下限を{amount}に変更') },
  ],
  [FLAVOR_EVENTS.Effect.SetEp]: [
    { kind: 'system', text: l('{source}: set Pleasure to {amount}', '{source}：快感値を{amount}に変更') },
  ],
  [FLAVOR_EVENTS.Effect.SetEpRatio]: [
    { kind: 'system', text: l('{source}: set Pleasure to {amount}', '{source}：快感値を{amount}に変更') },
  ],
  [FLAVOR_EVENTS.Effect.SetEpReserve]: [
    { kind: 'system', text: l('{source}: set Pleasure floor {amount}', '{source}：快感値下限を{amount}に変更') },
  ],
  [FLAVOR_EVENTS.Effect.RetainBlock]: [
    { kind: 'system', text: l('{source}: retain block', '{source}：ブロックを維持') },
  ],
  [FLAVOR_EVENTS.Effect.EpReserveHeal]: [
    { kind: 'system', text: l('{source}: Pleasure floor decreased', '{source}：快感値下限が減少') },
  ],
  [FLAVOR_EVENTS.Effect.EnergyChange]: [
    {
      conditions: [condition('flavorValue', 'gt', { valueKey: 'energySpent', value: 0 })],
      lines: [{ kind: 'system', text: l('{source}: {signedAmount} energy', '{source}：エナジー消耗 {energySpent}') }],
    },
    { lines: [{ kind: 'system', text: l('{source}: {signedAmount} energy', '{source}：エナジー{signedAmount}') }] },
  ],
  [FLAVOR_EVENTS.Effect.HpHeal]: [
    { kind: 'system', text: l('{target} heals {amount} HP', '{target}がHPを{amount}回復') },
  ],
  [FLAVOR_EVENTS.Effect.EpHeal]: [
    { kind: 'system', text: l('{target}: Pleasure -{amount}', '{target}に快感値-{amount}') },
  ],
  [FLAVOR_EVENTS.Effect.BlockGain]: [
    { kind: 'system', text: l('{target} gains {amount} Block', '{target}がブロックを{amount}得る') },
  ],
  [FLAVOR_EVENTS.Effect.HpDamage]: [
    {
      conditions: [
        condition('flavorValue', 'lte', { valueKey: 'actualHpDamage', value: 0 }),
        condition('flavorValue', 'gt', { valueKey: 'incomingHpDamage', value: 0 }),
      ],
      lines: [{ kind: 'system', text: l('{target} blocks {incomingHpDamage} damage', '{target}が{incomingHpDamage}ダメージをブロック') }],
    },
    {
      lines: [{ kind: 'system', text: l('{target} takes {actualHpDamage} damage', '{target}に{actualHpDamage}ダメージ') }],
    },
  ],
  [FLAVOR_EVENTS.Effect.EpDamage]: [
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'epReleased', value: true })],
      lines: [{ kind: 'system', text: l('{target} releases stored Pleasure +{amount}', '{target}は我慢していた快感値+{amount}を解放') }],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'epHeld', value: true })],
      lines: [{ kind: 'system', text: l('{target} holds back Pleasure +{amount}', '{target}は快感値+{amount}を我慢') }],
    },
    { kind: 'system', text: l('{target}: Pleasure +{amount}', '{target}に快感値+{amount}') },
  ],
  [FLAVOR_EVENTS.Effect.HpDrain]: [
    { kind: 'system', text: l('{enemy} is drained for {amount} HP', '{enemy}からHPを{amount}ドレイン') },
  ],
  [FLAVOR_EVENTS.Status.Apply]: [
    { kind: 'status', text: l('{source}: apply {status} to {target}', '{source}：{target}に{status}を付与') },
  ],
  [FLAVOR_EVENTS.Status.ApplyImportant]: [
    { kind: 'important', text: l('{source}: apply {status} to {target}', '{source}：{target}に{status}を付与') },
  ],
  [FLAVOR_EVENTS.Status.Infest]: [
    { kind: 'important', text: l('{source}: {enemy} infests {player}\'s {part}', '{source}：{enemy}が{player}の{part}に寄生') },
  ],
  [FLAVOR_EVENTS.Status.ApplyMiss]: [
    { kind: 'status', text: l('{source}: {status} missed', '{source}：{status}は失敗した') },
  ],
  [FLAVOR_EVENTS.Status.Change]: [
    { kind: 'status', text: l('{source}: {fromStatus} changed into {toStatus}', '{source}：{fromStatus}→{toStatus}に変化') },
  ],
  [FLAVOR_EVENTS.Status.ChangeImportant]: [
    { kind: 'important', text: l('{source}: {fromStatus} changed into {toStatus}', '{source}：{fromStatus}→{toStatus}に変化') },
  ],
  [FLAVOR_EVENTS.Status.Remove]: [
    {
      conditions: [
        condition('flavorValue', 'eq', { valueKey: 'statusIsImportant', value: true }),
        condition('flavorValue', 'eq', { valueKey: 'sourceIsStatus', value: true }),
      ],
      suppressKinds: ['status'],
      lines: [{ kind: 'important', text: l('{source}: removed', '{source}：解除') }],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'statusIsImportant', value: true })],
      suppressKinds: ['status'],
      lines: [{ kind: 'important', text: l('{source}: removed {status}', '{source}：{status}を解除') }],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'sourceIsStatus', value: true })],
      lines: [{ kind: 'status', text: l('{source}: removed', '{source}：解除') }],
    },
    {
      lines: [{ kind: 'status', text: l('{source}: removed {status}', '{source}：{status}を解除') }],
    },
  ],
  [FLAVOR_EVENTS.Enemy.IntentFallback]: [
    { kind: 'narration', text: l('{enemy} uses {intent}.', '{enemy}の{intent}。') },
  ],
  [FLAVOR_EVENTS.Enemy.IntentWarning]: [
    { kind: 'narration', text: l('{enemy} is looking for a chance to bind {player}.', '{enemy}は{player}の拘束を狙っている。') },
  ],
  [FLAVOR_EVENTS.Enemy.IntentFailed]: [
    { kind: 'system', text: l('{enemy}\'s {intent} failed', '{enemy}の{intent}は失敗した') },
  ],
  [FLAVOR_EVENTS.Enemy.DeathHpDamage]: [
    { kind: 'narration', text: l('{enemy} was defeated.', '{enemy}を倒した。') },
  ],
  [FLAVOR_EVENTS.Enemy.DeathHpDrain]: [
    { kind: 'narration', text: l('{enemy} was drained dry.', '{enemy}の精気を吸いつくした。') },
  ],
  [FLAVOR_EVENTS.Card.PurgeFailed]: [
    { kind: 'system', text: l('{card} failed', '{card}は失敗した') },
  ],
  [FLAVOR_EVENTS.Card.RejectEnergy]: [
    { kind: 'system', text: l('Not enough energy', 'エナジーが足りない') },
  ],
  [FLAVOR_EVENTS.Card.RejectBound]: [
    { kind: 'system', text: l('Bound too tightly to move', '拘束されていて手足が動かせない。') },
  ],
  [FLAVOR_EVENTS.Card.RejectCraving]: [
    { kind: 'system', text: l('I can think only of orgasm now', '今は絶頂の事しか考えられない') },
  ],
  [FLAVOR_EVENTS.Card.RejectCondition]: [
    { kind: 'system', text: l('Cannot play now', '今は使用できない') },
  ],
  [FLAVOR_EVENTS.Battle.FirstHoldRelease]: [
    {
      lines: [
        { kind: 'quote', text: l('"Maybe it feels good... after holding back...♡"', '「我慢の後イくの……気持ちいいかも……♡」') },
        { kind: 'important', text: l('{player} discovers the pleasure of holding back.', '{player}は絶頂を我慢する快感を知った。') },
      ],
    },
  ],
  [FLAVOR_EVENTS.Battle.PlayerOrgasmFatalQuote]: [
    {
      conditions: [condition('status', 'has', { target: 'player', status: 'DesperateToCum' }), condition('status', 'has', { target: 'player', statuses: ['MultipleOrgasmsTorture', 'OrgasmsHell'] }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', text: l('"(I’m at my limit... and I still want more...?)"', '「（もう限界……なのに、まだ……？）」'), bubble: 'dizzy', cry: 'lean' },
      ],
    },
    {
      conditions: [condition('status', 'has', { target: 'player', status: 'DesperateToCum' }), condition('status', 'has', { target: 'player', statuses: ['MultipleOrgasmsTorture', 'OrgasmsHell'] })],
      lines: [
        { kind: 'quote', text: l('"No... stop... and yet..."', '「もう……やめ……なのに……」'), bubble: 'pulse', cry: 'lean' },
      ],
    },
    {
      conditions: [condition('status', 'has', { target: 'player', status: 'DesperateToCum' }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', text: l('"(Just... a little more...)"', '「（もう少し……だけ……）」'), bubble: 'dizzy', cry: 'lean' },
      ],
    },
    {
      conditions: [condition('status', 'has', { target: 'player', status: 'DesperateToCum' })],
      lines: [
        { kind: 'quote', text: l('"I still... want..."', '「まだ……欲し……」'), bubble: 'pulse', cry: 'lean' },
      ],
    },
    {
      lines: [
        { kind: 'quote', bubble: 'pulse', cry: 'lean', text: l('"I... can’t..."', '「もう……だめ……」'), conditions: [condition('playerState', 'notHas', { playerState: 'Gagged' })] },
        { kind: 'quote', bubble: 'pulse', cry: 'lean', text: l('"...Ah..."', '「……あ……」'), conditions: [condition('playerState', 'notHas', { playerState: 'Gagged' })] },
        { kind: 'quote', bubble: 'dizzy', cry: 'lean', text: l('"(...I’m fading...)"', '「（意識が……遠く……）」') },
        { kind: 'quote', bubble: 'dizzy', cry: 'lean', text: l('"(...I can’t feel a thing...)"', '「（もう……何も……）」') },
      ],
    },
  ],
};

export function globalFlavorEntries(event: BattleFlavorEvent): BattleFlavorEntry[] {
  return GLOBAL_FLAVORS[event] ?? [];
}

configureFlavors(GLOBAL_FLAVORS);
