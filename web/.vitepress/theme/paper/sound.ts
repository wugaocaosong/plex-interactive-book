import { ref } from 'vue'
import { localLearningKey } from '../learning-scope'
const key = localLearningKey('paper:sound')
export const audible = ref(false)
let context: AudioContext | undefined
export function setSound(value: boolean) {
  audible.value = value
  try { localStorage.setItem(key,value ? '1' : '0') } catch { /* private storage */ }
  if (value) sound('tick')
}
export function restoreSound() {
  try { audible.value = localStorage.getItem(key) === '1' } catch { /* unavailable */ }
}
export function unlockSound() {
  if (!audible.value || !window.AudioContext) return
  try {
    context ??= new AudioContext()
    if (context.state === 'suspended') void context.resume().catch(()=>{})
  } catch { /* optional audio */ }
}
export function disposeSound(){
  if (context) void context.close().catch(()=>{})
  context=undefined
}
export function sound(kind:'page'|'tick'|'success'|'move'){
  if(!audible.value || document.hidden) return
  unlockSound()
  const ctx=context
  if(!ctx || ctx.state==='closed') return
  const t=ctx.currentTime
  const envelope=(time:number,duration:number,volume:number)=>{
    const g=ctx.createGain()
    g.gain.setValueAtTime(.0001,time)
    g.gain.linearRampToValueAtTime(volume,time+duration*.14)
    g.gain.exponentialRampToValueAtTime(.0001,time+duration)
    g.connect(ctx.destination)
    return g
  }
  if(kind==='page'){
    const n=Math.ceil(ctx.sampleRate*.36), b=ctx.createBuffer(1,n,ctx.sampleRate)
    const data=b.getChannelData(0)
    for(let i=0;i<n;i++) data[i]=(Math.random()*2-1)*(.55+.15*Math.sin(i*.003))
    const s=ctx.createBufferSource(), filter=ctx.createBiquadFilter()
    filter.type='bandpass'
    filter.frequency.setValueAtTime(820,t)
    filter.frequency.exponentialRampToValueAtTime(3300,t+.22)
    s.buffer=b
    s.connect(filter).connect(envelope(t,.38,.13))
    s.start()
    return
  }
  const frequencies = kind==='success' ? [554,831,1108] : kind==='tick' ? [734] : [392,523]
  frequencies.forEach((f,i)=>{
    const at=t+i*.074, osc=ctx.createOscillator()
    osc.type=kind==='tick'?'triangle':'sine'
    osc.frequency.value=f
    osc.connect(envelope(at,kind==='tick' ? .085 : .31,.042))
    osc.start(at)
    osc.stop(at+.33)
  })
}
