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
      conditions: [condition('flavorValue', 'eq', { valueKey: 'touchCount', value: 1 })],
      lines: [
        { kind: 'quote', text: l('"...?"', '「……？」') },
        { kind: 'quote', text: l('"Hm?"', '「ん？」') },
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
      conditions: [condition('flavorValue', 'gte', { valueKey: 'touchCount', value: 2 }), condition('playerState', 'has', { playerState: 'Aroused' })],
      lines: [
        { kind: 'quote', cry: 'sharp', text: l('"Mmm♡"', '「んん♡」') },
        { kind: 'quote', text: l('"Are you... petting me?♡"', '「撫でられてるの……？♡」') },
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
      conditions: [condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', text: l('"(Nngh... I\'m going to cum...!)"', '「（……んっ……イく……っ！）」') },
        { kind: 'quote', text: l('"(I\'m going to cum... I\'m cumming!)"', '「（イっちゃう………………イくっ！）」') },
        { kind: 'quote', text: l('"(No...! I\'m going to cum♡)"', '「（だめ…………っ！……イく♡）」') },
        { kind: 'quote', text: l('"(I\'m cumming! I\'m going to cum!)"', '「（イきます！……イっく！）」') },
        { kind: 'quote', text: l('"(I\'m about to cum... I\'m cumming!)"', '「（イきそう……イく！）」') },
        { kind: 'quote', text: l('"(Wait♡ just a second♡ I\'m going to cum!)"', '「（ちょっと♡ 待って♡ イくっ！）」') },
        { kind: 'quote', text: l('"(This is bad... I\'m cumming... nnngh♡!)"', '「（ヤバっ……イくっ……んんっ♡！）」') },
        { kind: 'quote', text: l('"(I\'m cumming! ...hah...♡ hah...♡!)"', '「（イくっ！……っ……はぁ……♡ はぁ……♡！）」') },
        { kind: 'quote', text: l('"(Nngh, aaahhh♡)"', '「（んっ、～ぁ～～～っ♡）」') },
        { kind: 'quote', text: l('"(Ah... ah! Ah, aah, nnhaaah♡♡)"', '「（あ…っ……あっ！あっ、ぁ、んあぁ～～♡♡）」') },
      ],
    },
    {
      lines: [
        { kind: 'quote', text: l('"Nngh... I\'m going to cum...!"', '「……んっ……イく……っ！」') },
        { kind: 'quote', text: l('"I\'m going to cum... I\'m cumming!"', '「イっちゃう………………イくっ！」') },
        { kind: 'quote', text: l('"No...! I\'m going to cum♡"', '「だめ…………っ！……イく♡」') },
        { kind: 'quote', text: l('"I\'m cumming! I\'m going to cum!"', '「イきます！……イっく！」') },
        { kind: 'quote', text: l('"I\'m about to cum... I\'m cumming!"', '「イきそう……イく！」') },
        { kind: 'quote', text: l('"Wait♡ just a second♡ I\'m going to cum!"', '「ちょっと♡ 待って♡ イくっ！」') },
        { kind: 'quote', text: l('"This is bad... I\'m cumming... nnngh♡!"', '「ヤバっ……イくっ……んんっ♡！」') },
        { kind: 'quote', text: l('"I\'m cumming! ...hah...♡ hah...♡!"', '「イくっ！……っ……はぁ……♡ はぁ……♡！」') },
        { kind: 'quote', text: l('"Nngh, aaahhh♡"', '「んっ、～ぁ～～～っ♡」') },
        { kind: 'quote', text: l('"Ah... ah! Ah, aah, nnhaaah♡♡"', '「あ…っ……あっ！あっ、ぁ、んあぁ～～♡♡」') },
      ],
    },
  ],
  [FLAVOR_EVENTS.Battle.PlayerOrgasmFirst]: [
    { kind: 'system', text: l('{player} has cum', '{player}はイってしまった') },
  ],
  [FLAVOR_EVENTS.Battle.PlayerOrgasmRepeatQuote]: [
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'flashCount', value: 4 }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', text: l('"(Again?...Ngh♡! I\'ve just cum...!)"', '「（ぁ、また…？……っぐ♡！ さっきイったばかりなのに……！）」') },
        { kind: 'quote', text: l('"(Ngh... it is coming again♡♡!)"', '「（んっ……また、キちゃう～～♡♡！）」') },
        { kind: 'quote', text: l('"(Wait...♡ I have not recovered yet...!)"', '「（待って……♡ まだ戻れてないのに……！）」') },
        { kind: 'quote', text: l('"(No...♡♡ another orgasm already...! ...Ngh!♡)"', '「（だめ……♡♡ もう次が……！ ……ぃぐぅ！♡）」') },
        { kind: 'quote', text: l('"(Hah...♡ hah...♡♡♡ (I can\'t slow it down...!))"', '「（はっ……♡ はっ……♡♡♡ (イくのを止める暇がない……！)）」') },
        { kind: 'quote', text: l('"(It keeps♡ rising...♡ again and again...!)"', '「（また♡ 上がってくる……♡ 何度も……！）」') },
        { kind: 'quote', text: l('"(Nn...♡♡ I\'m going to cum again...!)"', '「（んん……♡♡ またイくっ……！）」') },
        { kind: 'quote', text: l('"(My body has... not calmed down yet...!)"', '「（から、だが……まだ落ち着いてないのに……！）」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'flashCount', value: 4 })],
      lines: [
        { kind: 'quote', text: l('"Again?...Ngh♡! I\'ve just cum...!"', '「ぁ、また…？……っぐ♡！ さっきイったばかりなのに……！」') },
        { kind: 'quote', text: l('"Ngh... it is coming again♡♡!"', '「んっ……また、キちゃう～～♡♡！」') },
        { kind: 'quote', text: l('"Wait...♡ I have not recovered yet...!"', '「待って……♡ まだ戻れてないのに……！」') },
        { kind: 'quote', text: l('"No...♡♡ another orgasm already...! ...Ngh!♡"', '「だめ……♡♡ もう次が……！ ……ぃぐぅ！♡」') },
        { kind: 'quote', text: l('"Hah...♡ hah...♡♡♡ (I can\'t slow it down...!)"', '「はっ……♡ はっ……♡♡♡ (イくのを止める暇がない……！)」') },
        { kind: 'quote', text: l('"It keeps♡ rising...♡ again and again...!"', '「また♡ 上がってくる……♡ 何度も……！」') },
        { kind: 'quote', text: l('"Nn...♡♡ I\'m going to cum again...!"', '「んん……♡♡ またイくっ……！」') },
        { kind: 'quote', text: l('"My body has... not calmed down yet...!"', '「から、だが……まだ落ち着いてないのに……！」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'flashCount', value: 3 }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', text: l('"(Again...♡ again...♡♡! I can\'t stop it...!)"', '「（また……♡ また……♡♡！ 止められない……！）」') },
        { kind: 'quote', text: l('"(Ngh... my head is going blank...!)"', '「（んっ……頭がぼうっとする……！）」') },
        { kind: 'quote', text: l('"(No♡, no...!!♡♡ I am losing control...!)"', '「（だめ♡、だめ～～！！♡♡ ……理性が……！）」') },
        { kind: 'quote', text: l('"(I\'ve just cum... why again...♡!)"', '「（今イったのに……なんでまた……♡！）」') },
        { kind: 'quote', text: l('"(Hah...Ngh♡♡♡ it will not give me a break...!)"', '「（はぁっ……っぐ♡♡♡ 休ませてくれない……！）」') },
        { kind: 'quote', text: l('"(Nnhaa...♡♡ the next wave is already here...♡!)"', '「（んんぁ……♡♡ もう次のすごいのが……♡！）」') },
        { kind: 'quote', text: l('"(♡♡!! (I can\'t tell where one orgasm ends anymore...!))"', '「（♡♡っ！！(どこでイき終わったのか分からない……！)）」') },
        { kind: 'quote', text: l('"(Ah...♡ I\'m cumming again...♡ again...♡♡!)"', '「（あっ……♡ またイく……♡ っまた……♡♡！）」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'flashCount', value: 3 })],
      lines: [
        { kind: 'quote', text: l('"Again...♡ again...♡♡! I can\'t stop it...!"', '「また……♡ また……♡♡！ 止められない……！」') },
        { kind: 'quote', text: l('"Ngh... my head is going blank...!"', '「んっ……頭がぼうっとする……！」') },
        { kind: 'quote', text: l('"No♡, no...!!♡♡ I am losing control...!"', '「だめ♡、だめ～～！！♡♡ ……理性が……！」') },
        { kind: 'quote', text: l('"I\'ve just cum... why again...♡!"', '「今イったのに……なんでまた……♡！」') },
        { kind: 'quote', text: l('"Hah...Ngh♡♡♡ it will not give me a break...!"', '「はぁっ……っぐ♡♡♡ 休ませてくれない……！」') },
        { kind: 'quote', text: l('"Nnhaa...♡♡ the next wave is already here...♡!"', '「んんぁ……♡♡ もう次のすごいのが……♡！」') },
        { kind: 'quote', text: l('"♡♡!! (I can\'t tell where one orgasm ends anymore...!)"', '「♡♡っ！！(どこでイき終わったのか分からない……！)」') },
        { kind: 'quote', text: l('"Ah...♡ I\'m cumming again...♡ again...♡♡!"', '「あっ……♡ またイく……♡ っまた……♡♡！」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'flashCount', value: 2 }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', text: l('"(Aah...♡ no...♡♡ it will not stop...♡♡♡!)"', '「（あぁ……♡ だめ……♡♡ 止まらない……♡♡♡！）」') },
        { kind: 'quote', text: l('"(N♡ghaa♡♡... another one is breaking through...!)"', '「（ん♡がぁ♡♡……また飛んじゃう……！）」') },
        { kind: 'quote', text: l('"(I\'m cumming... I can\'t think...♡!)"', '「（ぁ…ぁ……イってるっ……なにも考えられない……♡！）」') },
        { kind: 'quote', text: l('"(Hahh...♡ I am falling apart again...♡♡!)"', '「（はぁっ……♡ また……堕ちる……♡♡！）」') },
        { kind: 'quote', text: l('"(Again... can\'t breathe... I\'m going to cum again...!)"', '「（またなのっ……息も……またイく……！）」') },
        { kind: 'quote', text: l('"(Ahh... my body is moving on its own...♡♡♡♡!)"', '「（あぁっ……体が勝手に……♡♡♡♡！）」') },
        { kind: 'quote', text: l('"(Nnngh...♡♡ I can\'t come back...!)"', '「（んんっ……♡♡ 戻ってこられない……！）」') },
        { kind: 'quote', text: l('"(Again♡, again♡, again...♡♡ I\'m cumming...!)"', '「（また♡、また♡、っまた……♡♡ イぐ……！）」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'flashCount', value: 2 })],
      lines: [
        { kind: 'quote', text: l('"Aah...♡ no...♡♡ it will not stop...♡♡♡!"', '「あぁ……♡ だめ……♡♡ 止まらない……♡♡♡！」') },
        { kind: 'quote', text: l('"N♡ghaa♡♡... another one is breaking through...!"', '「ん♡がぁ♡♡……また飛んじゃう……！」') },
        { kind: 'quote', text: l('"I\'m cumming... I can\'t think...♡!"', '「ぁ…ぁ……イってるっ……なにも考えられない……♡！」') },
        { kind: 'quote', text: l('"Hahh...♡ I am falling apart again...♡♡!"', '「はぁっ……♡ また……堕ちる……♡♡！」') },
        { kind: 'quote', text: l('"Again... can\'t breathe... I\'m going to cum again...!"', '「またなのっ……息も……またイく……！」') },
        { kind: 'quote', text: l('"Ahh... my body is moving on its own...♡♡♡♡!"', '「あぁっ……体が勝手に……♡♡♡♡！」') },
        { kind: 'quote', text: l('"Nnngh...♡♡ I can\'t come back...!"', '「んんっ……♡♡ 戻ってこられない……！」') },
        { kind: 'quote', text: l('"Again♡, again♡, again...♡♡ I\'m cumming...!"', '「また♡、また♡、っまた……♡♡ イぐ……！」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'flashCount', value: 1 }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', text: l('"(Aaah♡♡... again... no, AaaAAAh♡♡...  again...♡!)"', '「（あぁ゛♡♡……また……だめ、あ゛ぁぁ゛♡♡……また……♡！）」') },
        { kind: 'quote', text: l('"(Ng♡haa♡... I can\'t stop cumming...♡!)"', '「（んが♡ぁ゛♡……イくのが止まらない……♡！）」') },
        { kind: 'quote', text: l('"(Haaah... I can\'t take it... I\'m losing my mind...♡!)"', '「（はぁ゛……くるしいっ♡ ……もう…おかしく……♡！）」') },
        { kind: 'quote', text: l('"(Again♡, again♡, again...♡♡ I\'m cumming...!)"', '「（また♡、また♡、っまた……♡♡ イぐ……！）」') },
        { kind: 'quote', text: l('"(Aah... aah... I am breaking...♡!)"', '「（あ゛……あぁ～～……壊れる……♡！）」') },
        { kind: 'quote', text: l('"(Nnngh... Ooogh... (that can\'t be my voice...♡!))"', '「（ん゛んっ……お゛ぉ゛っ！(こんな声、あたしのじゃないっ……♡！)）」') },
        { kind: 'quote', text: l('"(Cumming...♡ cumming...♡♡ I can\'t come back...♡!)"', '「（イぐ♡……イぐ♡♡……戻れない……♡！）」') },
        { kind: 'quote', text: l('"(Aaah... no pause... no end...♡♡♡!)"', '「（あぁ゛……ずっとイっでるぅ……♡♡♡！）」') },
        { kind: 'quote', text: l('"(...♡! I\'m going to cum again...! ...♡♡♡!!)"', '「（……っ♡！ またイく……♡ ……っ♡♡♡！！）」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'flashCount', value: 1 })],
      lines: [
        { kind: 'quote', text: l('"Aaah♡♡... again... no, AaaAAAh♡♡...  again...♡!"', '「あぁ゛♡♡……また……だめ、あ゛ぁぁ゛♡♡……また……♡！」') },
        { kind: 'quote', text: l('"Ng♡haa♡... I can\'t stop cumming...♡!"', '「んが♡ぁ゛♡……イくのが止まらない……♡！」') },
        { kind: 'quote', text: l('"Haaah... I can\'t take it... I\'m losing my mind...♡!"', '「はぁ゛……くるしいっ♡ ……もう…おかしく……♡！」') },
        { kind: 'quote', text: l('"Again♡, again♡, again...♡♡ I\'m cumming...!"', '「また♡、また♡、っまた……♡♡ イぐ……！」') },
        { kind: 'quote', text: l('"Aah... aah... I am breaking...♡!"', '「あ゛……あぁ～～……壊れる……♡！」') },
        { kind: 'quote', text: l('"Nnngh... Ooogh... (that can\'t be my voice...♡!)"', '「ん゛んっ……お゛ぉ゛っ！(こんな声、あたしのじゃないっ……♡！)」') },
        { kind: 'quote', text: l('"Cumming...♡ cumming...♡♡ I can\'t come back...♡!"', '「イぐ♡……イぐ♡♡……戻れない……♡！」') },
        { kind: 'quote', text: l('"Aaah... no pause... no end...♡♡♡!"', '「あぁ゛……ずっとイっでるぅ……♡♡♡！」') },
        { kind: 'quote', text: l('"...♡! I\'m going to cum again...! ...♡♡♡!!"', '「……っ♡！ またイく……♡ ……っ♡♡♡！！」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'flashCount', value: 0 }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', text: l('"(Ooohh♡♡♡♡)"', '「（お゛お゛おぉ゛ぉ♡♡♡♡）」') },
        { kind: 'quote', text: l('"(...♡! ...♡♡♡!!)"', '「（……っ♡！……っ♡♡♡！！）」') },
        { kind: 'quote', text: l('"(Ngh...♡!aaah ...♡♡♡!!)"', '「（……うっ♡！あぁ～ …………っううっ♡♡♡！！）」') },
        { kind: 'quote', text: l('"(Nghhh-aaah♡♡♡)"', '「（ぅ゛っ～～～ぁ～～♡♡♡）」') },
        { kind: 'quote', text: l('"(Breaking...♡ I am breaking...♡♡)"', '「（壊れる……♡ 壊れるっ……♡♡）」') },
        { kind: 'quote', text: l('"(No more...♡♡ I can\'t...♡♡ ...♡!)"', '「（もぅ無理……♡♡ 無理ぃい……♡♡ ……っ♡！）」') },
        { kind: 'quote', text: l('"(Help...♡♡ I can\'t...♡♡)"', '「（助げでっ♡！ もう無理ぃ……♡♡）」') },
        { kind: 'quote', text: l('"(Aahh♡♡ ah, ahh♡♡)"', '「（あ゛ぁ♡♡ あ、ぁあ♡♡）」') },
        { kind: 'quote', text: l('"(Nnngh♡♡♡ ...ngh♡!)"', '「（ん゛ん゛♡♡♡ ……っ♡！）」') },
        { kind: 'quote', text: l('"(I\'ve cum...♡ I\'ve already cum...♡♡ again...♡)"', '「（イっだ……♡ もぅイっだのに……♡♡ また……♡）」') },
        { kind: 'quote', text: l('"(Hahh♡♡ no... no...♡♡)"', '「（はぁ゛♡♡ だめ……だめぇ……♡♡）」') },
        { kind: 'quote', text: l('"(Aaaah♡♡♡ I can\'t come back♡)"', '「（あぁ゛ぁ♡♡♡ 戻れな゛い♡）」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'flashCount', value: 0 })],
      lines: [
        { kind: 'quote', text: l('"Ooohh♡♡♡♡"', '「お゛お゛おぉ゛ぉ♡♡♡♡」') },
        { kind: 'quote', text: l('"...♡! ...♡♡♡!!"', '「……っ♡！……っ♡♡♡！！」') },
        { kind: 'quote', text: l('"Ngh...♡!aaah ...♡♡♡!!"', '「……うっ♡！あぁ～ …………っううっ♡♡♡！！」') },
        { kind: 'quote', text: l('"Nghhh-aaah♡♡♡"', '「ぅ゛っ～～～ぁ～～♡♡♡」') },
        { kind: 'quote', text: l('"Breaking...♡ I am breaking...♡♡"', '「壊れる……♡ 壊れるっ……♡♡」') },
        { kind: 'quote', text: l('"No more...♡♡ I can\'t...♡♡ ...♡!"', '「もぅ無理……♡♡ 無理ぃい……♡♡ ……っ♡！」') },
        { kind: 'quote', text: l('"Help...♡♡ I can\'t...♡♡"', '「助げでっ♡！ もう無理ぃ……♡♡」') },
        { kind: 'quote', text: l('"Aahh♡♡ ah, ahh♡♡"', '「あ゛ぁ♡♡ あ、ぁあ♡♡」') },
        { kind: 'quote', text: l('"Nnngh♡♡♡ ...ngh♡!"', '「ん゛ん゛♡♡♡ ……っ♡！」') },
        { kind: 'quote', text: l('"I\'ve cum...♡ I\'ve already cum...♡♡ again...♡"', '「イっだ……♡ もぅイっだのに……♡♡ また……♡」') },
        { kind: 'quote', text: l('"Hahh♡♡ no... no...♡♡"', '「はぁ゛♡♡ だめ……だめぇ……♡♡」') },
        { kind: 'quote', text: l('"Aaaah♡♡♡ I can\'t come back♡"', '「あぁ゛ぁ♡♡♡ 戻れな゛い♡」') },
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
        { kind: 'quote', text: l('"(11, 13, 17, 19...)"', '「（11、13、17、19……）」') },
        { kind: 'quote', text: l('"(23, 29, 31... So far, so good...)"', '「（23、29、31……よしよし……）」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'lt', { valueKey: 'epHoldCardRoll_countPrimes', value: 0.3 }), condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 44 })],
      lines: [
        { kind: 'quote', text: l('"(11, 13... 17, 19...!)"', '「（11、13……17、19……！）」') },
        { kind: 'quote', text: l('"(23, 29... Next is 31...!)"', '「（23、29……次は31……！）」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'lt', { valueKey: 'epHoldCardRoll_countPrimes', value: 0.3 }), condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 88 })],
      lines: [
        { kind: 'quote', text: l('"(11, 13... Um, 17...!)"', '「（11、13……えっと、17……！）」') },
        { kind: 'quote', text: l('"(19, 23... What comes next... 29!)"', '「（19、23……次、次は……29！）」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'lt', { valueKey: 'epHoldCardRoll_countPrimes', value: 0.3 }), condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 143 })],
      lines: [
        { kind: 'quote', text: l('"(11, 13, 15... No, 17!)"', '「（11、13、15……違う、17っ！）」') },
        { kind: 'quote', text: l('"(23... Wait, what\'s next again...!?)"', '「（23……え、次いくつだっけ……！？）」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'lt', { valueKey: 'epHoldCardRoll_countPrimes', value: 0.3 }), condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 242 })],
      lines: [
        { kind: 'quote', text: l('"(11, 13, 17... 17... 17...!)"', '「（11、13、17……17……17……！）」') },
        { kind: 'quote', text: l('"(19, 21... No! That\'s wrong...!)"', '「（19、21……違う！　違うってば……！）」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'lt', { valueKey: 'epHoldCardRoll_countPrimes', value: 0.3 }), condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 484 })],
      lines: [
        { kind: 'quote', text: l('"(11, 12, 13... Huh...?)"', '「（11、12、13……あれ……？）」') },
        { kind: 'quote', text: l('"(2, 3, 5... Start over... 2, 3...!)"', '「（2、3、5……もう一回……2、3……！）」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'lt', { valueKey: 'epHoldCardRoll_countPrimes', value: 0.3 })],
      lines: [
        { kind: 'quote', text: l('"(2... 2... two...?)"', '「（2……2……に……？）」') },
        { kind: 'quote', text: l('"(...What\'s a prime number again...?)"', '「（……素数って、なんだっけ……）」') },
        { kind: 'quote', text: l('"(...One... two... lots...)"', '「（……いち……に……いっぱい……）」') },
      ],
    },
    // Before the gauge fills, mix in restrained reactions from the ordinary pool.
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldArmed', value: true }), condition('playerState', 'has', { playerState: 'Gagged' }), condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 11 })],
      lines: [
        { kind: 'quote', text: l('"(...I\'m still fine.)"', '「（……まだ平気。）」') },
        { kind: 'quote', text: l('"(...Okay. I held on.)"', '「（……よし、耐えた。）」') },
        { kind: 'quote', text: l('"(...!)"', '「（……っ）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: false })] },
        { kind: 'quote', text: l('"(Nn...)"', '「（んん…）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: false })] },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldArmed', value: true }), condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 11 })],
      lines: [
        { kind: 'quote', text: l('"...I\'m still fine."', '「……まだ平気。」') },
        { kind: 'quote', text: l('"...Okay. I held on."', '「……よし、耐えた。」') },
        { kind: 'quote', text: l('"...!"', '「……っ」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: false })] },
        { kind: 'quote', text: l('"Nn..."', '「んん…」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: false })] },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldArmed', value: true }), condition('playerState', 'has', { playerState: 'Gagged' }), condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 44 })],
      lines: [
        { kind: 'quote', text: l('"(Phew... That was close...)"', '「（ふぅ……危なかった……）」') },
        { kind: 'quote', text: l('"(...I\'m still okay...!)"', '「（……まだ、大丈夫……！）」') },
        { kind: 'quote', text: l('"(Nnh... wait...)"', '「（んっ……まって…）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: false })] },
        { kind: 'quote', text: l('"(Hah... this might be too much...)"', '「（はっ……だめかも…）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: false })] },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldArmed', value: true }), condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 44 })],
      lines: [
        { kind: 'quote', text: l('"Phew... That was close..."', '「ふぅ……危なかった……」') },
        { kind: 'quote', text: l('"...I\'m still okay...!"', '「……まだ、大丈夫……！」') },
        { kind: 'quote', text: l('"Nnh... wait..."', '「んっ……まって…」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: false })] },
        { kind: 'quote', text: l('"Hah... this might be too much..."', '「はっ……だめかも…」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: false })] },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldArmed', value: true }), condition('playerState', 'has', { playerState: 'Gagged' }), condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 88 })],
      lines: [
        { kind: 'quote', text: l('"(...I\'m not giving in now...!)"', '「（……ここで負けるもんか……！）」') },
        { kind: 'quote', text: l('"(Calm down... Get a grip, girl...!)"', '「（落ち着け……落ち着け、あたし……！）」') },
        { kind: 'quote', text: l('"(Hah... no, not yet...)"', '「（はっ……だめ、まだ…）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: false })] },
        { kind: 'quote', text: l('"(Hah... hah... I can still hold it...)"', '「（はっ……はっ……我慢っ…）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: false })] },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldArmed', value: true }), condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 88 })],
      lines: [
        { kind: 'quote', text: l('"...I\'m not giving in now...!"', '「……ここで負けるもんか……！」') },
        { kind: 'quote', text: l('"Calm down... Get a grip, girl...!"', '「落ち着け……落ち着け、あたし……！」') },
        { kind: 'quote', text: l('"Hah... no, not yet..."', '「はっ……だめ、まだ…」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: false })] },
        { kind: 'quote', text: l('"Hah... hah... I can still hold it..."', '「はっ……はっ……我慢っ…」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: false })] },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldArmed', value: true }), condition('playerState', 'has', { playerState: 'Gagged' }), condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 143 })],
      lines: [
        { kind: 'quote', text: l('"(...Ngh, just barely...!)"', '「（……っ、なんとか……！）」') },
        { kind: 'quote', text: l('"(Whoa... That was way too close...!)"', '「（危なっ……今のは危なかった……！）」') },
        { kind: 'quote', text: l('"(...I can still hold on...!)"', '「（……まだ、耐えられる……！）」') },
        { kind: 'quote', text: l('"(Ah... no, I am close...)"', '「（あっ……だめ、もうっ…）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: false })] },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldArmed', value: true }), condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 143 })],
      lines: [
        { kind: 'quote', text: l('"...Ngh, just barely...!"', '「……っ、なんとか……！」') },
        { kind: 'quote', text: l('"Whoa... That was way too close...!"', '「危なっ……今のは危なかった……！」') },
        { kind: 'quote', text: l('"...I can still hold on...!"', '「……まだ、耐えられる……！」') },
        { kind: 'quote', text: l('"Ah... no, I am close..."', '「あっ……だめ、もうっ…」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldTriggered', value: false })] },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldArmed', value: true }), condition('playerState', 'has', { playerState: 'Gagged' }), condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 242 })],
      lines: [
        { kind: 'quote', text: l('"(...I did it... I held on...!)"', '「（……っ、耐えた……耐えたぞ……！）」') },
        { kind: 'quote', text: l('"(...I deserve a medal for holding out through that...)"', '「（……今のを耐えたあたし、偉すぎ……）」') },
        { kind: 'quote', text: l('"(...I don\'t think I can do that again...)"', '「（……もう一回は、無理かも……）」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldArmed', value: true }), condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 242 })],
      lines: [
        { kind: 'quote', text: l('"...I did it... I held on...!"', '「……っ、耐えた……耐えたぞ……！」') },
        { kind: 'quote', text: l('"...I deserve a medal for holding out through that..."', '「……今のを耐えたあたし、偉すぎ……」') },
        { kind: 'quote', text: l('"...I don\'t think I can do that again..."', '「……もう一回は、無理かも……」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldArmed', value: true }), condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 484 })],
      lines: [
        { kind: 'quote', text: l('"(...Wait, I held out through that...?)"', '「（……え、あたし今の耐えたの……？）」') },
        { kind: 'quote', text: l('"(...Clear my mind... Don\'t think about anything...!)"', '「（……何も考えるな……何も考えるな……！）」') },
        { kind: 'quote', text: l('"(...I\'m still... okay... I think...)"', '「（……まだ……大丈夫……たぶん……）」') },
        { kind: 'quote', text: l('"(...Please, let me catch my breath...)"', '「（……お願い、ちょっと休ませて……）」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'eq', { valueKey: 'epHoldArmed', value: true })],
      lines: [
        { kind: 'quote', text: l('"(...No way... I made it...?)"', '「（……うそ……耐えた……？）」') },
        { kind: 'quote', text: l('"(...My mind\'s gone blank...)"', '「（……頭、真っ白……）」') },
        { kind: 'quote', text: l('"(...I can\'t even think anymore...)"', '「（……もう、何も考えられない……）」') },
        { kind: 'quote', text: l('"(...I did pretty well, right...?)"', '「（……あたし、頑張ったよね……？）」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 11 }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', text: l('"(...!)"', '「（……っ）」') },
        { kind: 'quote', text: l('"(Ah...)"', '「（あっ…）」') },
        { kind: 'quote', text: l('"(Ngh...)"', '「（んっ…）」') },
        { kind: 'quote', text: l('"(Hah...)"', '「（はっ…）」') },
        { kind: 'quote', text: l('"(...mm.)"', '「（……ん）」') },
        { kind: 'quote', text: l('"(Aah...)"', '「（ぁ…）」') },
        { kind: 'quote', text: l('"(Nn...)"', '「（んん…）」') },
        { kind: 'quote', text: l('"(Hn...!)"', '「（ひゃ…っ）」') },
        { kind: 'quote', text: l('"(Oh...)"', '「（お…っ）」') },
        { kind: 'quote', text: l('"(...ah.)"', '「（……あ）」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 11 })],
      lines: [
        { kind: 'quote', text: l('"...!"', '「……っ」') },
        { kind: 'quote', text: l('"Ah..."', '「あっ…」') },
        { kind: 'quote', text: l('"Ngh..."', '「んっ…」') },
        { kind: 'quote', text: l('"Hah..."', '「はっ…」') },
        { kind: 'quote', text: l('"...mm."', '「……ん」') },
        { kind: 'quote', text: l('"Aah..."', '「ぁ…」') },
        { kind: 'quote', text: l('"Nn..."', '「んん…」') },
        { kind: 'quote', text: l('"Hn...!"', '「ひゃ…っ」') },
        { kind: 'quote', text: l('"Oh..."', '「お…っ」') },
        { kind: 'quote', text: l('"...ah."', '「……あ」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 44 }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', text: l('"(Ah... ngh...)"', '「（あっ……んっ…）」') },
        { kind: 'quote', text: l('"(Nnh... wait...)"', '「（んっ……まって…）」') },
        { kind: 'quote', text: l('"(Hah... that hit me...)"', '「（はっ……きた…）」') },
        { kind: 'quote', text: l('"(Ah, there...)"', '「（あっ、そこ……）」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epDamageFromEnemy', value: true })] },
        { kind: 'quote', text: l('"(Ngh... that feels... kind of good...)"', '「（んっ……気持ちいぃ…かも…）」') },
        { kind: 'quote', text: l('"(Haa... ah...)"', '「（はぁ……あっ…）」') },
        { kind: 'quote', text: l('"(Mm... it is building...)"', '「（ん……この感じっ…）」') },
        { kind: 'quote', text: l('"(Ah... my body...?)"', "「（あっ……身体が…？）」") },
        { kind: 'quote', text: l('"(Nn... my body...)"', '「（んん……あたしの身体…）」') },
        { kind: 'quote', text: l('"(Hah... this might be too much...)"', '「（はっ……だめかも…）」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 44 })],
      lines: [
        { kind: 'quote', text: l('"Ah... ngh..."', '「あっ……んっ…」') },
        { kind: 'quote', text: l('"Nnh... wait..."', '「んっ……まって…」') },
        { kind: 'quote', text: l('"Hah... that hit me..."', '「はっ……きた…」') },
        { kind: 'quote', text: l('"Ah, there..."', '「あっ、そこ……」'), conditions: [condition('flavorValue', 'eq', { valueKey: 'epDamageFromEnemy', value: true })] },
        { kind: 'quote', text: l('"Ngh... that feels... kind of good..."', '「んっ……気持ちいぃ…かも…」') },
        { kind: 'quote', text: l('"Haa... ah..."', '「はぁ……あっ…」') },
        { kind: 'quote', text: l('"Mm... it is building..."', '「ん……この感じっ…」') },
        { kind: 'quote', text: l('"Ah... my body...?"', "「あっ……身体が…？」") },
        { kind: 'quote', text: l('"Nn... my body..."', '「んん……あたしの身体…」') },
        { kind: 'quote', text: l('"Hah... this might be too much..."', '「はっ……だめかも…」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 88 }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', text: l('"(Ahh... it is getting strong...)"', '「（あぁっ……すごい…）」') },
        { kind: 'quote', text: l('"(Ngh... (my knees...))"', '「んっ……(膝が…震えて…)」') },
        { kind: 'quote', text: l('"(Hah... no, not yet...)"', '「（はっ……だめ、まだ…）」') },
        { kind: 'quote', text: l('"(Ah... that is too much...)"', '「（あっ……強いぃ…）」') },
        { kind: 'quote', text: l('"(Nnhaa... I can feel it...)"', '「（んんぁ……感じちゃう…）」') },
        { kind: 'quote', text: l('"(Haa... (my head is going blank...))"', '「はぁ……(頭がぼうっとする…)」') },
        { kind: 'quote', text: l('"(Ah♡ wait...)"', '「（あっ♡ 待って…）」') },
        { kind: 'quote', text: l('"(Ngh... it is rising...)"', '「（んっ……なんかキそう…）」') },
        { kind: 'quote', text: l('"(No... I\'m so close...)"', '「（だめ……イきそう…）」') },
        { kind: 'quote', text: l('"(Hah... hah... I can still hold it...)"', '「（はっ……はっ……我慢っ…）」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 88 })],
      lines: [
        { kind: 'quote', text: l('"Ahh... it is getting strong..."', '「あぁっ……すごい…」') },
        { kind: 'quote', text: l('"Ngh... (my knees...)"', '「んっ……(膝が…震えて…)」') },
        { kind: 'quote', text: l('"Hah... no, not yet..."', '「はっ……だめ、まだ…」') },
        { kind: 'quote', text: l('"Ah... that is too much..."', '「あっ……強いぃ…」') },
        { kind: 'quote', text: l('"Nnhaa... I can feel it..."', '「んんぁ……感じちゃう…」') },
        { kind: 'quote', text: l('"Haa... (my head is going blank...)"', '「はぁ……(頭がぼうっとする…)」') },
        { kind: 'quote', text: l('"Ah♡ wait..."', '「あっ♡ 待って…」') },
        { kind: 'quote', text: l('"Ngh... it is rising..."', '「んっ……なんかキそう…」') },
        { kind: 'quote', text: l('"No... I\'m so close..."', '「だめ……イきそう…」') },
        { kind: 'quote', text: l('"Hah... hah... I can still hold it..."', '「はっ……はっ……我慢っ…」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 143 }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', text: l('"(Ahh♡ this is bad...!)"', '「（あぁっ♡これ、ヤバい…！）」') },
        { kind: 'quote', text: l('"(Ngh... I am going to lose control...)"', '「（んっ……おかしくなるぅ…）」') },
        { kind: 'quote', text: l('"(Hah♡ this is so intense...!)"', '「（はぁっ♡ こんな…すごいの…！）」') },
        { kind: 'quote', text: l('"(Ah... no, I am close...)"', '「（あっ……だめ、もうっ…）」') },
        { kind: 'quote', text: l('"(Nnhaa♡ (I have no strength left...))"', "「んんぁ～♡ (もう…力が入らない…)」") },
      ],
    },
    {
      conditions: [condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 143 })],
      lines: [
        { kind: 'quote', text: l('"Ahh♡ this is bad...!"', '「あぁっ♡これ、ヤバい…！」') },
        { kind: 'quote', text: l('"Ngh... I am going to lose control..."', '「んっ……おかしくなるぅ…」') },
        { kind: 'quote', text: l('"Hah♡ this is so intense...!"', '「はぁっ♡ こんな…すごいの…！」') },
        { kind: 'quote', text: l('"Ah... no, I am close..."', '「あっ……だめ、もうっ…」') },
        { kind: 'quote', text: l('"Nnhaa♡ (I have no strength left...)"', "「んんぁ～♡ (もう…力が入らない…)」") },
      ],
    },
    {
      conditions: [condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 242 }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', text: l('"(Aah♡ no, no more...!)"', '「（あぁっ♡だめ、これ以上は…！）」') },
        { kind: 'quote', text: l('"(Nghaa... it is too intense...!)"', '「（んがぁ……強すぎる…！）」') },
        { kind: 'quote', text: l('"(Hah♡ (my body is shaking...!))"', '「はぁっ♡ (体が震える…！)」') },
        { kind: 'quote', text: l('"(Ahh... I can\'t hold back...!)"', '「（あぁ……我慢できない…！）」') },
        { kind: 'quote', text: l('"(Nnnh♡ I am breaking...!)"', '「（んんっ♡ 壊れそう…！）」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 242 })],
      lines: [
        { kind: 'quote', text: l('"Aah♡ no, no more...!"', '「あぁっ♡だめ、これ以上は…！」') },
        { kind: 'quote', text: l('"Nghaa... it is too intense...!"', '「んがぁ……強すぎる…！」') },
        { kind: 'quote', text: l('"Hah♡ (my body is shaking...!)"', '「はぁっ♡ (体が震える…！)」') },
        { kind: 'quote', text: l('"Ahh... I can\'t hold back...!"', '「あぁ……我慢できない…！」') },
        { kind: 'quote', text: l('"Nnnh♡ I am breaking...!"', '「んんっ♡ 壊れそう…！」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 484 }), condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', text: l('"(Aahh♡ it hurts... but I feel it...!)"', '「（あぁぁ♡ 苦しい……感じちゃう…！）」') },
        { kind: 'quote', text: l('"(Nghaa... no, I can\'t take this...!)"', '「（かはっ……だめ、耐えられない…！）」') },
        { kind: 'quote', text: l('"(Hahh♡ my mind is melting...!)"', '「（はぁぁ♡ 頭がバカになるぅ…！）」') },
        { kind: 'quote', text: l('"(Aah... stop... I\'m going to cum...!)"', '「（あぁ……止めて……こんなのすぐイっちゃう…！）」') },
        { kind: 'quote', text: l('"(Nnhaa♡ I can\'t breathe...♡)"', '「（んはぁ♡ 息がっ、できないっ♡）」') },
      ],
    },
    {
      conditions: [condition('flavorValue', 'lte', { valueKey: 'epDamagePercentOfRange', value: 484 })],
      lines: [
        { kind: 'quote', text: l('"Aahh♡ it hurts... but I feel it...!"', '「あぁぁ♡ 苦しい……感じちゃう…！」') },
        { kind: 'quote', text: l('"Nghaa... no, I can\'t take this...!"', '「かはっ……だめ、耐えられない…！」') },
        { kind: 'quote', text: l('"Hahh♡ my mind is melting...!"', '「はぁぁ♡ 頭がバカになるぅ…！」') },
        { kind: 'quote', text: l('"Aah... stop... I\'m going to cum...!"', '「あぁ……止めて……こんなのすぐイっちゃう…！」') },
        { kind: 'quote', text: l('"Nnhaa♡ I can\'t breathe...♡"', '「んはぁ♡ 息がっ、できないっ♡」') },
      ],
    },
    {
      conditions: [condition('playerState', 'has', { playerState: 'Gagged' })],
      lines: [
        { kind: 'quote', text: l('"(Aaaagh♡♡ no, I can\'t endure this...!)"', '「（あ゛ぁぁ♡♡ だめ、こんな゛の！耐えられな゛い…！）」') },
        { kind: 'quote', text: l('"(Nghaaah...♡ my body is going numb...!)"', '「（ん゛がらだ……♡ 体がっ♡ しびれてるっ…！）」') },
        { kind: 'quote', text: l('"(Haaah♡♡♡ I am falling apart♡...!)"', '「（はぁ゛ぁ♡♡♡ おかしくなる♡…！）」') },
        { kind: 'quote', text: l('"(Aah, aahh♡ no more, no more...!)"', '「（あ゛、あぁっ♡ もう、無理……！）」') },
        { kind: 'quote', text: l('"(Nnngh♡ I can\'t even think♡♡♡...!)"', '「（ん゛んっ♡何も考えられな゛い♡♡♡…！）」') },
      ],
    },
    {
      lines: [
        { kind: 'quote', text: l('"Aaaagh♡♡ no, I can\'t endure this...!"', '「あ゛ぁぁ♡♡ だめ、こんな゛の！耐えられな゛い…！」') },
        { kind: 'quote', text: l('"Nghaaah...♡ my body is going numb...!"', '「ん゛がらだ……♡ 体がっ♡ しびれてるっ…！」') },
        { kind: 'quote', text: l('"Haaah♡♡♡ I am falling apart♡...!"', '「はぁ゛ぁ♡♡♡ おかしくなる♡…！」') },
        { kind: 'quote', text: l('"Aah, aahh♡ no more, no more...!"', '「あ゛、あぁっ♡ もう、無理……！」') },
        { kind: 'quote', text: l('"Nnngh♡ I can\'t even think♡♡♡...!"', '「ん゛んっ♡何も考えられな゛い♡♡♡…！」') },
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
