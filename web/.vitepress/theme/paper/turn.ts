import type { PageFlip } from 'page-flip'
import { ref, onBeforeUnmount, onMounted } from 'vue'
import { restoreSound, sound, disposeSound, unlockSound } from './sound'

// Read the same angular position that StPageFlip uses to draw the paper.
// No watch loop remains active after a page settles.
export function useTurn(){
  const amount=ref(0)
  const moving=ref(false)
  let stations:HTMLElement[]=[]
  let frame=0
  let holder:HTMLElement|null=null
  function reset(){
    cancelAnimationFrame(frame)
    for(const scene of stations)scene.style.removeProperty('--station-fold')
    holder?.style.removeProperty('--fold-depth')
    holder=null
    stations=[]
    moving.value=false
    amount.value=0
  }
  function motion(book: PageFlip, state:string){
    if(state==='read'){reset();return}
    if(moving.value)return
    moving.value=true
    sound('page')
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
      holder=book.getUI().getDistElement().closest('.book-holder')
      stations=Array.from(book.getUI().getDistElement().querySelectorAll<HTMLElement>('.book-leaf[aria-hidden=false] .atlas-chain'))
    }
    const sample=()=>{
      const calc=book.getFlipController().getCalculation()
      if(calc){
        const n=calc.getFlippingProgress()
        if(Number.isFinite(n)) amount.value = Math.max(0,Math.min(1,n/100))
        holder?.style.setProperty('--fold-depth',String(Math.sin(amount.value*Math.PI)))
        for(const scene of stations)scene.style.setProperty('--station-fold', Math.min(80,amount.value*175)+'deg')
      }
      if(moving.value)frame=requestAnimationFrame(sample)
    }
    frame=requestAnimationFrame(sample)
  }
  onMounted(()=>{
    restoreSound()
    window.addEventListener('pointerdown',unlockSound,true)
    window.addEventListener('keydown',unlockSound,true)
  })
  onBeforeUnmount(()=>{
    reset()
    window.removeEventListener('pointerdown',unlockSound,true)
    window.removeEventListener('keydown',unlockSound,true)
    disposeSound()
  })
  return {amount,moving,reset,motion}
}
