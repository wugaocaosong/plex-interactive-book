<script setup lang="ts">
import {onMounted,onBeforeUnmount,ref} from 'vue'
const props=defineProps<{paused:boolean;meteors?:boolean}>()
const surface=ref<HTMLCanvasElement>()
let stop=()=>{}
onMounted(()=>{
 const canvas=surface.value!,ctx=canvas.getContext('2d')
 if(!ctx)return
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 const stars=Array.from({length:460},()=>({x:Math.random(),y:Math.random(),r:Math.random()**3*1.5+.32}))
 let mx=-300,my=-300,last=0,raf=0,w=0,h=0
 function resize(){
  w=canvas!.clientWidth||innerWidth;h=canvas!.clientHeight||innerHeight
  const scale=Math.min(devicePixelRatio,1.6)
  canvas.width=w*scale;canvas.height=h*scale
  ctx!.setTransform(scale,0,0,scale,0,0)
  paint(0)
 }
 function move(e:PointerEvent){const r=surface.value!.getBoundingClientRect();mx=e.clientX-r.left;my=e.clientY-r.top}
 function leave(){mx=my=-300}
 function paint(t:number){
  const c=ctx!
  c.clearRect(0,0,w,h)
  const active=!reduce.matches&&!props.paused
  if(active&&mx>=0){
   const g=c.createRadialGradient(mx,my,0,mx,my,62)
   g.addColorStop(0,'#4baeff44');g.addColorStop(1,'#367aff00');c.fillStyle=g;c.fillRect(mx-150,my-150,300,300)
  }
  if(active&&props.meteors){
   const k=Math.floor(t/2700),u=(t%2700)/1100
   if(u<1){
    const x=w*(.48+.49*((k*.618)%1))-u*w*.44,y=h*(.07+.18*(k%3)+u*.43)
    const tail=c.createLinearGradient(x,y,x+130,y-68)
    tail.addColorStop(0,'#f7fdff');tail.addColorStop(.15,'#6cdcff');tail.addColorStop(1,'#097bff00')
    c.globalAlpha=Math.sin(u*Math.PI);c.strokeStyle=tail;c.lineWidth=2;c.beginPath();c.moveTo(x,y);c.lineTo(x+130,y-68);c.stroke();c.lineWidth=1;c.globalAlpha=1
   }
  }
  for(const s of stars){
   let x=(s.x*w+t*.003*s.r)%w,y=s.y*h+Math.sin(t*.0005+s.x*30)*5
   const d=Math.hypot(x-mx,y-my),f=active?Math.max(0,1-d/72):0
   x+=(mx-x)*f*.6;y+=(my-y)*f*.6
   if(f>.18){c.strokeStyle='rgba(105,201,255,'+f*.65+')';c.beginPath();c.moveTo(mx,my);c.lineTo(x,y);c.stroke()}
   c.globalAlpha=Math.min(1,.58+.32*Math.sin(t*.0015+s.y*80)+f)
   c.fillStyle=s.r>1?'#abdcff':'#fff'
   c.beginPath();c.arc(x,y,s.r+f*2,0,Math.PI*2);c.fill()
  }
  c.globalAlpha=1
 }
 function frame(t:number){
  if(!props.paused&&!reduce.matches&&!document.hidden&&(mx>=0||t-last>30)){paint(t);last=t}
  raf=requestAnimationFrame(frame)
 }
 const observer=new ResizeObserver(resize);observer.observe(canvas);resize();raf=requestAnimationFrame(frame)
 window.addEventListener('resize',resize);window.addEventListener('pointermove',move);document.addEventListener('pointerleave',leave)
 stop=()=>{observer.disconnect();cancelAnimationFrame(raf);window.removeEventListener('resize',resize);window.removeEventListener('pointermove',move);document.removeEventListener('pointerleave',leave)}
})
onBeforeUnmount(()=>stop())
</script>
<template><canvas class="star-dust" ref="surface" aria-hidden="true"/></template>