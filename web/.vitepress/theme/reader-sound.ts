import {ref} from 'vue'
import {readStore,saveStore} from './storage'
export const soundOn=ref(readStore('reader-sound',false))
let current:HTMLAudioElement|undefined
export function sound(name:'paper'|'verify'|'badge'){
 if(!soundOn.value||typeof Audio==='undefined'||document.hidden)return
 current?.pause()
 current=new Audio('/brand/'+name+'.wav')
 current.volume=name==='paper'?.17:.32
 void current.play().catch(()=>{})
}
export function toggleSound(){
 current?.pause()
 soundOn.value=!soundOn.value
 saveStore('reader-sound',soundOn.value)
 sound('verify')
}
