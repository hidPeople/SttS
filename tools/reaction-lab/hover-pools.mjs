// Evaluate the game's card hover selector at build time. Only the resulting
// Japanese lines travel to the standalone playback page.
import {reactionOptions} from '../../src/models/reactions.ts';
import {CARD_DEFINITIONS} from '../../src/data/cards.ts';
import {scenarioStatuses} from '../../src/models/quoteReaction.ts';

const card=CARD_DEFINITIONS.rubOneOut;
export const pools={};
for(const state of ['',...Object.values(scenarioStatuses),'Aroused','Breathless']){
  const status=Object.keys(scenarioStatuses).find(k=>scenarioStatuses[k]===state);
  for(const gag of [false,true])for(const held of [false,true]){
    const key=JSON.stringify([state,gag,held]);
    const variants=pools[key]=[];
    for(const [repeat,peak] of [[false,false],[true,false],[true,true],[false,true]]){
      const statuses=new Map();
      if(status)statuses.set(status,1);
      if(state==='Breathless')statuses.set('Aftershocks',10);
      if(state==='Aroused'||repeat)statuses.set('Horny',1);
      const player={hp:21,maxHp:30,ep:peak?8:4,maxEp:10,energy:3,statuses,hasStatus:k=>statuses.has(k)};
      const enemies=gag?[{statuses:new Map([['InsertM',1]])}]:[];
      const pool=reactionOptions({player,card,enemies,actor:player},{
        event:'card',willPeak:()=>peak,held,previousCardName:repeat?card.name:undefined,
      });
      if(!pool.length)throw Error('No hover reactions for '+key);
      variants.push(pool);
    }
  }
}
