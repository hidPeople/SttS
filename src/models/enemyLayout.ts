// Resting formation, in logical pixels. Attack and entrance tweens do not change it.
export function enemySlot(count:number,index:number,giant=false) {
  return {x:910+(index-(count-1)/2)*220,y:giant&&count===1?446:395+(index%2)*44};
}

export function enemyBottomLift(count:number) {
  return count>=2?22:0;
}

export function enemyDisplayScale(height:number,lift:number) {
  return Math.min(1,Math.max(.65,(height-lift)/height));
}

export function enemyRestLeft(x:number,hit:{x:number;width:number},scale=1) {
  return x+(hit.x-hit.width/2)*scale;
}
