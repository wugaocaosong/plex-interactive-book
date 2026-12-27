<script setup lang="ts">
import {onBeforeUnmount,onMounted,ref,defineAsyncComponent} from 'vue'
import {sound} from './sound'
import {library} from '../library'
const Captain=defineAsyncComponent(()=>import('../HandbookRobot.vue'))
const props=defineProps<{closing:boolean}>()
const emit=defineEmits<{finish:[]}>()
const stars=Array.from({length:17},(_,i)=>[115+(i*149)%770,135+(i*43+Math.sin(i*7)*102+100)%305])
const screen=ref<HTMLDivElement>()
let done=0,cue=0
onMounted(()=>{
 screen.value?.focus({preventScroll:true})
 sound(props.closing?'fold':'orbit')
 cue=window.setTimeout(()=>sound(props.closing?'success':'page'),props.closing?2950:2200)
 done=window.setTimeout(()=>emit('finish'),props.closing?6200:6500)
})
onBeforeUnmount(()=>{clearTimeout(done);clearTimeout(cue)})
</script>
<template>
 <div class="sp-space" ref="screen" tabindex="-1" role="dialog" aria-modal="true" :aria-label="closing?'片尾':'开场'" :class="{farewell:closing}" @click.stop="emit('finish')">
  <div class="sp-bound">
   <svg class="sp-atlas" viewBox="0 0 1000 620" aria-hidden="true">
    <g stroke="#e9c989" fill="none" stroke-width=".7" transform="rotate(-16 500 285)">
     <ellipse v-for="n in 5" :key="n" cx="500" cy="285" :rx="160+n*60" :ry="69+n*16" :stroke-dasharray="n%2?'2 4':''"/>
    </g>
    <polyline :points="stars.map(v=>v.join(',')).join(' ')" stroke="#f5d398" fill="none" opacity=".67" pathLength="1"/>
    <g v-for="([x,y],i) in stars" :key="x" :transform="'translate('+x+' '+y+')'">
     <path :style="{animationDelay:i*.07+'s'}" d="M0 -11L2 -2L10 0 2 2 0 11 -2 2 -10 0 -2 -2Z" fill="#ffebb5"/>
    </g>
   </svg>
   <div class="sp-book">
    <div class="sp-edge"></div>
    <div class="sp-paper sp-east"></div>
    <div class="sp-paper sp-west">
      <div class="sp-cover"><img :src="library.books[0].cover!" alt="Genius 算法"/><i/></div>
    </div>
   </div>
   <div class="sp-rise">
    <i class="sp-saturn"></i>
    <i class="sp-moon"></i>
    <div v-if="!closing" class="sp-captain"><Captain state="encourage" idle="peek"/></div>
   </div>
   <h2 v-if="closing">PLEX<span>Genius Algorithms</span></h2>
   <h2 v-else>把好奇心写成代码</h2>
  </div>
  <button @click.stop="emit('finish')">{{closing?'返回':'跳过'}}</button>
 </div>
</template>
<style>
.sp-space{position:fixed;inset:0;isolation:isolate;z-index:2147483550;background:radial-gradient(ellipse at 50% 57%,#17538866,#060f22b3),url('./midnight.webp') center/cover #060f22;display:grid;place-items:center;overflow:hidden;outline:0;cursor:pointer}
.sp-space .sp-bound{position:relative;width:min(98vw,155dvh);aspect-ratio:100/62;perspective:130cqw;container-type:inline-size;display:grid;place-items:center;filter:drop-shadow(0 10px 32px #0224)}
.sp-atlas{position:absolute;inset:0;width:100%;height:100%;overflow:visible;animation:sp-axis 6.5s both}
.sp-atlas path{filter:drop-shadow(0 0 4px #ffca73);animation:sp-star 1.2s both;transform-origin:center;transform-box:fill-box}
.sp-atlas polyline{stroke-dasharray:1;animation:sp-join 2s both}
.sp-book{position:absolute;width:25%;height:52%;top:25%;transform-style:preserve-3d;animation:sp-unfold 6.5s both}
.sp-paper,.sp-edge,.sp-cover{position:absolute;inset:0;border-radius:.3cqw .7cqw .7cqw .3cqw;background:linear-gradient(to right,#b89e71,#fff3ce 6%,#ffe9bb 86%,#efd39b);border:.35cqw solid #fce9b5;outline:.2cqw solid #aa7833;box-shadow:inset 0 0 0 .3cqw #b98a40,inset 0 0 0 .56cqw #ffdeb3,inset 0 0 0 .65cqw #b99d6b,0 .5cqw #bc904e,0 1cqw #16315c,0 2cqw 2.6cqw #030d21c4}
.sp-paper:before{content:"";position:absolute;inset:6%;border-radius:50%;background:repeating-radial-gradient(ellipse at center,transparent 0 7%,#96744e59 7.3% 7.7%,transparent 8% 12%),repeating-conic-gradient(from 10deg,#af844353 0 .5deg,transparent .6deg 15deg);opacity:.68;mask-image:radial-gradient(ellipse,#000 2%,#000 45%,transparent 70%)}
.sp-paper:after{content:"✦";position:absolute;left:50%;top:48%;color:#96744e93;font:700 5cqw/1 Georgia;transform:translate(-50%,-50%);backface-visibility:visible}
.sp-cover{z-index:1}
.sp-edge{background:#062343;transform:translateZ(-.8cqw)}
.sp-west{transform-origin:left center;transform-style:preserve-3d;animation:sp-hinge 6.5s both}
.sp-cover{transform:translateZ(.3cqw);backface-visibility:hidden;background:#0a2850;box-shadow:none}
.sp-cover img{width:100%;height:100%;display:block;object-fit:cover;border-radius:.32cqw}
.sp-cover i{position:absolute;right:-1.3cqw;top:45%;width:5cqw;height:2.5cqw;background:linear-gradient(#ac682a,#ffe6aa,#77411b);border:.2cqw solid #f4cf90;border-radius:25% 0 0 25%;animation:sp-clasp 6.5s both}
.sp-cover i:before{content:"✦";color:#75491a;display:grid;place-items:center;font-size:1.5cqw}
.sp-rise{position:absolute;inset:0;transform-origin:50% 70%;animation:sp-pop 6.5s both}
.sp-rise i{position:absolute;display:block;aspect-ratio:1;border-radius:50%;box-shadow:inset -1.2cqw -1.2cqw 2cqw #061b3de6,inset .6cqw .6cqw 1.3cqw #fff4bb84,0 0 2.8cqw #ffe6ac75;border:1px solid #ffedb597}
.sp-saturn{width:14%;left:32%;top:40%;background:url('/space/surfaces/2k_saturn.jpg') center/cover;transform:rotate(-19deg)}
.sp-saturn:before{content:"";position:absolute;inset:30% -54%;border:.9cqw double #f8dfaf;border-top-color:transparent;border-radius:100%}
.sp-moon{width:7%;left:63%;top:31%;background:url('/space/surfaces/2k_moon.jpg') center/cover}
.sp-captain{position:absolute;top:35%;left:43%;width:20%;height:35%}
.sp-captain>.handbook-robot{width:100%;height:100%}
.sp-space h2{position:absolute;top:8%;display:grid;place-items:center;color:#ffe8bc;font:700 5.4cqw/1.4 var(--serif);letter-spacing:.06em;border:0;margin:0;animation:sp-title 6.5s both}
.sp-space button{position:absolute;top:4%;right:3%;border-color:transparent;background:none;color:#ffedca;font-size:16px}
.sp-space.farewell :is(.sp-book,.sp-west,.sp-cover i,.sp-rise,.sp-atlas){animation-direction:reverse;animation-duration:5.4s}
.sp-space.farewell h2{top:32%;font:900 italic 10cqw/1 Arial;letter-spacing:.03em;animation:sp-mark 6.2s both}
.farewell h2 span{font:normal 2.3cqw/1.7 Georgia;letter-spacing:.2em}
@keyframes sp-star{from{opacity:0;scale:0}45%{scale:1.65}to{opacity:1;scale:1}}
@keyframes sp-join{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
@keyframes sp-axis{0%{scale:1.22;opacity:0}20%{opacity:1}44%{scale:.38}80%,100%{scale:1;opacity:.75}}
@keyframes sp-unfold{0%,14%{opacity:0;transform:translateZ(-98cqw) rotateX(70deg) rotateZ(-45deg)}30%,40%{opacity:1;transform:rotateX(9deg) rotateY(-12deg) rotateZ(4deg)}70%,100%{opacity:1;transform:translate(50%,31%) rotateX(60deg)}}
@keyframes sp-hinge{0%,37%{transform:rotateY(0)}66%,100%{transform:rotateY(-172deg)}}
@keyframes sp-clasp{0%,28%{transform:none}36%,100%{transform:translateX(120%);opacity:0}}
@keyframes sp-pop{0%,53%{opacity:0;transform:scale(.18) translateY(20%)}74%{opacity:1;transform:scale(1.06)}100%{opacity:1;transform:scale(1)}}
@keyframes sp-title{0%,67%{opacity:0;transform:translateY(1em)}86%,100%{opacity:1;transform:none}}
@keyframes sp-mark{0%,65%{opacity:0;transform:translateY(.4em);letter-spacing:.35em}83%,100%{opacity:1;transform:none;letter-spacing:.03em}}
@media(prefers-reduced-motion:reduce){.sp-space *{animation:none!important}}
</style>
