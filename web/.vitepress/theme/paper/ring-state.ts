export const crew = [1,2,3,4,5,6,7]
export const maxCrew = 9
export const total = (crew.length-1)*3

// Save only a permutation, count rule and checkpoint. Older records omit both rules.
export function ringRules(input:unknown){
  const entry=input as {seats?:number[];every?:number}
  const a=entry?.seats,k=entry?.every
  const seats=Array.isArray(a)&&a.length>=3&&a.length<=maxCrew&&new Set(a).size===a.length&&
    a.every(n=>Number.isInteger(n)&&n>0&&n<=a.length)?a.slice():crew.slice()
  const every=typeof k==='number'&&Number.isInteger(k)&&k>=2&&k<=9?k:3
  return {seats,every}
}
export function ringAt(step:number,seats=crew,every=3){
  const alive=seats.slice(),gone:number[]=[]
  let cursor=0,last=0
  for(let count=1;count<=Math.min(step,(seats.length-1)*every);count++){
    last=alive[cursor]
    if(count%every===0)gone.push(...alive.splice(cursor,1))
    else cursor++
    cursor%=alive.length
  }
  const finished=alive.length===1
  return {alive,gone,last,finished,next:alive[cursor],
    target:finished?0:alive[(cursor+every-1-step%every)%alive.length],
    focus:finished||step%every===0?alive[cursor]:last}
}
export function restoreRing(input:unknown){
  const entry=input as {step?:number; pick?:number}
  const {seats,every}=ringRules(input),limit=(seats.length-1)*every
  const n=entry?.step,p=entry?.pick
  const step=typeof n==='number' && Number.isInteger(n) && n>=0 && n<=limit ? n : 0
  const pick=step!==limit && p && ringAt(step,seats,every).alive.includes(p) ? p : 0
  return {step,pick}
}
