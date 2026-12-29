<script setup lang="ts">
import {onMounted,onBeforeUnmount,ref} from 'vue'
const props=defineProps<{paused:boolean;meteors?:boolean;shelf?:boolean}>()
const surface=ref<HTMLCanvasElement>()
let stop=()=>{}
onMounted(()=>{
 const canvas=surface.value!,ctx=canvas.getContext('2d')
 if(!ctx)return
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 const stars=Array.from({length:props.shelf?(innerWidth<700?125:360):460},()=>({x:Math.random(),y:Math.random(),r:Math.random()**3*1.5+.32}))
 // Reuse one soft sprite for the bright stars and shooting-star heads.
 const glow=document.createElement('canvas')
 glow.width=glow.height=64
 const brush=glow.getContext('2d')!
 const light=brush.createRadialGradient(32,32,0,32,32,32)
 light.addColorStop(0,'#fff');light.addColorStop(.13,'#9ce8ffac')
 light.addColorStop(.4,'#4792ff50');light.addColorStop(1,'#415dff00')
 brush.fillStyle=light;brush.fillRect(0,0,64,64)
 function shoot(c:CanvasRenderingContext2D,t:number){
  const k=Math.floor(t/3600),u=(t%3600)/1440
  if(u>=1)return
  // Rotate between several tracks, with one luminous head and a tapered trail.
  const span=Math.min(w*.43,h*.83)
  const x=w*(.51+.44*((.59+k*.618)%1))-span*u
  const y=h*(.065+.115*(k%4))+span*u*.49
  const len=Math.min(195,span*.52)
  c.save();c.translate(x,y);c.rotate(-.456)
  c.globalAlpha=Math.sin(u*Math.PI)**.7
  const tail=c.createLinearGradient(0,0,len,0)
  tail.addColorStop(0,'#ffffff');tail.addColorStop(.18,'#88ddffec')
  tail.addColorStop(.58,'#609cffa0');tail.addColorStop(1,'#7155ff00')
  c.fillStyle=tail;c.beginPath();c.moveTo(0,-1.55);c.lineTo(len,0);c.lineTo(0,1.55);c.fill()
  c.drawImage(glow,-21,-21,42,42);c.drawImage(glow,-7,-7,14,14)
  c.restore()
 }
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
  if(active&&props.meteors&&props.shelf)shoot(c,t)
  else if(active&&props.meteors){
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
   if(props.shelf){
    const depth=s.r/1.82
    const px=mx<0?0:mx/w-.5,py=mx<0?0:my/h-.5
    x=(s.x*(w+48)+t*(.003+.01*depth))%(w+48)-24+px*depth*17
    y+=Math.sin(t*.00064+s.y*23)*depth*11+py*depth*12
   }
   const d=Math.hypot(x-mx,y-my),f=active?Math.max(0,1-d/72):0
   x+=(mx-x)*f*.6;y+=(my-y)*f*.6
   if(f>.18){c.strokeStyle='rgba(105,201,255,'+f*.65+')';c.beginPath();c.moveTo(mx,my);c.lineTo(x,y);c.stroke()}
   c.globalAlpha=Math.min(1,.58+.32*Math.sin(t*.0015+s.y*80)+f)
   if(props.shelf && s.r>1.2){
    const size=5*s.r*(1+c.globalAlpha)+6*f
    c.drawImage(glow,x-size,y-size,size*2,size*2)
    if(s.r>1.63){
     const arm=size*c.globalAlpha*.65
     c.fillStyle='#cceeff'
     c.fillRect(x-.5,y-arm,1,arm*2);c.fillRect(x-arm,y-.5,arm*2,1)
    }
   }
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