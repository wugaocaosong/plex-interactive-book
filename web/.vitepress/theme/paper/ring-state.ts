export const crew = [1,2,3,4,5,6,7]
export const total = (crew.length-1)*3
// An integer checkpoint is sufficient to recover the exact count, including
// a partly counted round. Never restore a live timer or trust a saved queue.
export function ringAt(step:number){
  const alive=crew.slice(), gone:number[]=[]
  let cursor=0, last=0
  for(let count=1;count<=Math.min(step,total);count++){
    last=alive[cursor]
    if(count%3===0) gone.push(...alive.splice(cursor,1))
    else cursor++
    cursor%=alive.length
  }
  const finished=alive.length===1
  return {alive,gone,last,finished,next:alive[cursor],
    target:finished ? 0 : alive[(cursor+2-step%3)%alive.length],
    focus:finished || step%3===0 ? alive[cursor] : last}
}
export function restoreRing(input:unknown){
  const entry=input as {step?:number; pick?:number}
  const n=entry?.step, p=entry?.pick
  const step=typeof n==='number' && Number.isInteger(n) && n>=0 && n<=total ? n : 0
  const pick=step!==total && p && ringAt(step).alive.includes(p) ? p : 0
  return {step,pick}
}
