import type {HandPoint} from './reader-controls'

// Normalize against palm width so moving a hand closer to the lens cannot
// enlarge text. Only an established two-finger pinch can arm magnification.
export class PinchLens {
  private since:number|undefined
  private anchor?:{x:number;y:number}
  reset(){this.since=undefined;this.anchor=undefined}
  update(hand:HandPoint[],now:number){
    if(hand.length!==21||hand.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y))){
      this.reset();return
    }
    const length=(a:number,b:number)=>Math.hypot(hand[a].x-hand[b].x,hand[a].y-hand[b].y)
    const span=length(5,17)
    const folded=[12,16,20].every(i=>length(i,0)<length(i-2,0)*1.12)
    if(span<.055||!folded||length(8,0)<length(6,0)*.98){this.reset();return}
    const gap=length(4,8)/span
    if(!this.anchor){
      if(gap>.36){this.reset();return}
      this.since??=now
      if(now-this.since<280)return
      this.anchor={x:1-(hand[4].x+hand[8].x)/2,y:(hand[4].y+hand[8].y)/2}
    }
    return {...this.anchor,scale:1+Math.min(.72,Math.max(0,(gap-.36)*.67))}
  }
}
