<script setup lang="ts">
import { doors, type Door } from './monty-hall';
defineProps<{step:number;prize:Door;first?:Door;opened?:Door;final?:Door;interactive?:boolean}>();
const emit=defineEmits<{choose:[door:Door]}>();
</script>
<template>
<div class="space-scene" aria-label="三扇门实验场景">
  <div class="stars" aria-hidden="true"></div><div class="orbit" aria-hidden="true"></div><div class="orbit inner" aria-hidden="true"></div>
  <header class="scene-caption"><span>PLEX · MONTY HALL</span><small>三扇门后：两只山羊，一辆豪车</small></header>
  <div class="doors">
    <button v-for="d in doors" :key="d" class="door-choice" :class="{chosen:first===d&&step>0,final:step===3&&final===d}" :disabled="!interactive" :aria-label="interactive?'选择'+(d+1)+'号门':(d+1)+'号门'+(step>=1&&opened===d?'，已打开，山羊':step===3&&prize===d?'，豪车':step===3?'，山羊':'，关闭')+(first===d?'，你的初选':'')" @click="emit('choose',d)">
      <span class="door-scene" :class="{opened:step===3||step>=1&&opened===d}">
        <span class="treasure" :class="{visible:step===3||step>=1&&opened===d}">
          <svg v-if="prize===d" class="reward-car" viewBox="0 0 260 150" aria-hidden="true">
            <defs><linearGradient id="monty-car-paint" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#f6ac8a"/><stop offset=".48" stop-color="#b64b62"/><stop offset="1" stop-color="#512c52"/></linearGradient><linearGradient id="monty-car-glass" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#bff4f0"/><stop offset="1" stop-color="#245779"/></linearGradient></defs>
            <ellipse cx="131" cy="131" rx="112" ry="10" fill="#0008" stroke="none"/>
            <path d="M23 96q5-12 24-15l25-5 25-28q9-11 25-12l61-1q17 0 27 13l21 29q18 4 22 16l-1 23q-4 8-15 8H29q-11 0-12-11Z" fill="url(#monty-car-paint)" stroke="#fff0d0" stroke-width="3"/>
            <path d="m99 77 19-28q4-5 13-5h47q10 0 16 8l17 25Z" fill="url(#monty-car-glass)" stroke="#d8fff7" stroke-width="2"/>
            <path d="M154 44v34M27 100q68 8 224-3M66 90h167" fill="none" stroke="#ffe0b2" stroke-width="2" opacity=".75"/>
            <path d="M17 106h43l-6 12H22m211-14h20l-2 14h-22" fill="#203348" stroke="#ffdba7" stroke-width="2"/>
            <path d="m25 89 22-5 8 9-31 4m194-13 23 6 9 8-31-3" fill="#f2efd7" stroke="#fff8da" stroke-width="2"/>
            <path d="M112 108h50l-6 10h-38Z" fill="#172c42" stroke="#e9bd8c" stroke-width="2"/>
            <circle cx="67" cy="119" r="19" fill="#142a3d" stroke="#e7cba0" stroke-width="3"/><circle cx="67" cy="119" r="9" fill="#a8d5d7" stroke="#f6e5c7" stroke-width="2"/>
            <circle cx="207" cy="119" r="19" fill="#142a3d" stroke="#e7cba0" stroke-width="3"/><circle cx="207" cy="119" r="9" fill="#a8d5d7" stroke="#f6e5c7" stroke-width="2"/>
          </svg>
          <svg v-else class="reward-sheep" viewBox="0 0 220 170" aria-hidden="true">
            <ellipse cx="110" cy="157" rx="70" ry="8" fill="#0006" stroke="none"/>
            <path d="M57 118v29q8 8 15 0l3-23m72-4v27q8 8 15 0l2-31" fill="#b89078" stroke="#f9dec4" stroke-width="3"/>
            <g fill="#fff6e9" stroke="#cfbdad" stroke-width="3"><circle cx="67" cy="79" r="26"/><circle cx="88" cy="62" r="27"/><circle cx="119" cy="60" r="29"/><circle cx="149" cy="72" r="27"/><circle cx="166" cy="96" r="24"/><circle cx="137" cy="112" r="27"/><circle cx="101" cy="115" r="29"/><circle cx="71" cy="106" r="25"/></g>
            <path d="M77 56q-18-26-28-9-4 12 20 21m74-10q21-28 31-11 2 13-22 23" fill="#f3beac" stroke="#8b6b67" stroke-width="3"/>
            <path d="M78 68q6-20 26-24l24 1q21 8 24 28l-5 26q-10 20-37 21-29-1-38-21Z" fill="#f0c9aa" stroke="#8b6b67" stroke-width="3"/>
            <path d="M83 58q-5-25 18-27 11 1 16 12 13-18 28-5 6 9 0 21-14-8-25-4-18-7-37 3Z" fill="#fff8ec" stroke="#cfbdad" stroke-width="3"/>
            <ellipse cx="91" cy="81" rx="7" ry="9" fill="#26394c" stroke="none"/><ellipse cx="130" cy="81" rx="7" ry="9" fill="#26394c" stroke="none"/>
            <circle cx="93" cy="78" r="2.4" fill="#fff" stroke="none"/><circle cx="132" cy="78" r="2.4" fill="#fff" stroke="none"/>
            <ellipse cx="110" cy="98" rx="8" ry="5" fill="#ad7777" stroke="none"/><path d="M110 102q-8 11-15 1m15-1q8 11 15 1" fill="none" stroke="#7c5a61" stroke-width="2.5" stroke-linecap="round"/>
            <circle cx="77" cy="98" r="5" fill="#eaa49d" opacity=".65" stroke="none"/><circle cx="144" cy="98" r="5" fill="#eaa49d" opacity=".65" stroke="none"/>
          </svg>
          <small>{{prize===d?'豪车':'山羊'}}</small>
        </span>
        <span class="leaf left"><i>0{{d+1}}</i><span class="door-panel upper"><span></span><span></span><span></span></span><span class="door-divider"></span><span class="door-panel lower"><span></span></span><b></b></span>
      </span>
      <strong>{{d+1}} 号门</strong><small class="door-note">{{step===3&&final===d?'你的最终选择':step>0&&first===d?'你的初选':step>=1&&opened===d?'小E打开 · 山羊':''}}</small>
    </button>
  </div>
  <div class="guide"><img src="/brand/little-e.png" alt="小E"><span>小E · {{step===0?'先选一扇门':step===1?'这扇门后是山羊，决定是否换门':step===2?'确认选择后揭晓结果':'结果已经揭晓'}}</span></div>
</div>
</template>
<style scoped>
.space-scene{position:relative;isolation:isolate;overflow:hidden;margin:18px 0;padding:clamp(20px,4vw,40px) clamp(10px,3vw,28px) 18px;border:1px solid #29485e;border-radius:8px;background:radial-gradient(ellipse at 50% 55%,#18334b,#081524 75%);color:#eff7fc}.stars{position:absolute;inset:0;z-index:-2;opacity:.62;background-image:radial-gradient(1px 1px at 12% 17%,#c3ecff 99%,transparent),radial-gradient(1px 1px at 34% 68%,#8ac9ef 99%,transparent),radial-gradient(1.5px 1.5px at 74% 23%,#e6f7ff 99%,transparent),radial-gradient(1px 1px at 89% 78%,#93c5e8 99%,transparent),radial-gradient(1px 1px at 52% 11%,#c3ecff 99%,transparent);background-size:160px 130px,210px 170px,240px 190px,190px 150px,280px 220px}.orbit{position:absolute;z-index:-1;left:50%;top:57%;width:95%;height:58%;border:1px solid #5dd4e355;border-radius:50%;transform:translate(-50%,-50%) rotate(-7deg)}.orbit.inner{width:74%;height:80%;transform:translate(-50%,-50%) rotate(8deg);border-color:#ffe3a52d}.scene-caption{display:flex;justify-content:space-between;gap:12px;max-width:860px;margin:0 auto 20px}.scene-caption span{font:10px monospace;letter-spacing:.2em;color:#76d6e5}.scene-caption small{color:#b6cad7}.doors{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(8px,2vw,22px);max-width:900px;margin:auto}.door-choice{min-width:0;padding:4px!important;border:0!important;background:transparent!important;color:#eef6fa!important;opacity:1!important;text-align:center;cursor:pointer}.door-choice:disabled{cursor:default}.door-choice:focus-visible{outline:2px solid #7be2ef!important;outline-offset:3px;border-radius:6px}.door-scene{display:block;position:relative;height:clamp(130px,20vw,210px);perspective:900px;filter:drop-shadow(0 12px 10px #0008)}.treasure{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;opacity:0;transform:scale(.9);transition:opacity .4s ease .12s,transform .45s ease .12s;color:#ffe5ac}.treasure.visible{opacity:1;transform:scale(1)}.treasure svg{width:min(76%,150px);height:72%;fill:#efc681;stroke:#fff0c8;stroke-width:2.3;stroke-linecap:round;stroke-linejoin:round;filter:drop-shadow(0 0 14px #ffd98a55)}.treasure svg .window{fill:#80d8e6;stroke:#f6e9c4}.treasure small{font-size:12px;letter-spacing:.14em}.leaf{position:absolute;top:0;bottom:0;width:50%;z-index:2;background:linear-gradient(100deg,#15364c,#214b62 55%,#122c41);border:2px solid #9ad7e4;box-shadow:inset 0 0 0 5px #0b1c2c,inset 0 0 0 7px #69c6d555;transform-style:preserve-3d;transition:transform .82s cubic-bezier(.2,.72,.2,1)}.leaf.left{left:0;transform-origin:left center;border-radius:7px 0 0 2px}.leaf.right{right:0;transform-origin:right center;border-radius:0 7px 2px 0}.opened .leaf.left{transform:rotateY(-108deg)}.opened .leaf.right{transform:rotateY(108deg)}.leaf i{position:absolute;top:10px;left:10px;color:#b7e7ee;background:#0b1c2c;padding:4px 7px;font:12px monospace;font-style:normal}.leaf b{position:absolute;top:53%;width:8px;height:8px;border-radius:50%;background:#f2d58d;box-shadow:0 0 0 4px #f2d58d24}.leaf.left b{right:9px}.leaf.right b{left:9px}.door-choice strong{display:block;margin-top:8px;font-size:14px}.door-note{display:block;min-height:1.6em;margin-top:4px;color:#8bd9e6;font-size:11px}.door-choice.chosen{outline:1px solid #ffe1a0;outline-offset:2px}.door-choice.final{outline-color:#ffe1a0}.guide{display:flex;align-items:center;justify-content:center;gap:10px;margin:12px auto 0;color:#bed5e0;font-size:13px}.guide img{width:42px;height:42px;object-fit:contain}@media(prefers-reduced-motion:reduce){.leaf,.treasure{transition:none}}@media(max-width:520px){.space-scene{padding:16px 7px}.scene-caption{align-items:flex-start;flex-direction:column;margin-bottom:15px}.doors{gap:4px}.door-scene{height:118px}.leaf i{left:5px;top:6px}.leaf b{width:6px;height:6px}.door-choice strong{font-size:12px}.treasure small{font-size:10px}}
.door-choice{display:flex!important;flex-direction:column;align-items:stretch;width:100%}.door-scene{width:100%}.leaf.left{width:100%;border-radius:7px 7px 2px 2px}.leaf.left b{right:16%}.leaf.right,.opened .leaf.right{display:none!important}
.space-scene{margin:0;padding:clamp(16px,3vh,34px) clamp(12px,3vw,34px) 10px;border:0;border-radius:0;background:transparent;overflow:visible}
.door-scene{background:linear-gradient(135deg,#1f2939,#111a2a);border:5px solid #b78752;border-radius:8px;box-shadow:inset 0 0 0 4px #4e3428,0 16px 28px #0008}
.leaf.left{inset:0;width:100%;border:5px solid #704223;border-radius:4px;background:repeating-linear-gradient(97deg,transparent 0 11px,#f1c68c14 12px 14px,transparent 15px 25px,#2f180d24 27px 29px),linear-gradient(90deg,#653b23 0%,#a76d3a 18%,#c38b4e 46%,#9b6033 75%,#633a23 100%);box-shadow:inset 0 0 0 3px #d8a667,inset 0 0 0 7px #6d4127,8px 3px 13px #0008;backface-visibility:hidden}
.door-panel{position:absolute;left:14%;right:14%;border:3px solid #6c3e22;border-radius:8px;background:repeating-linear-gradient(92deg,#9f6636 0 13px,#af7741 15px 27px,#965b31 29px 36px);box-shadow:inset 0 0 0 3px #d4a166,inset 0 0 11px #47271399,0 1px 3px #3a211999}
.door-panel.upper{top:19%;height:27%}.door-panel.lower{bottom:10%;height:31%}
.door-rail{position:absolute;top:53%;left:12%;right:12%;height:5%;border-top:2px solid #d4a166;border-bottom:2px solid #673a23;background:#9b6235}
.leaf i{top:9px;left:50%;transform:translateX(-50%);min-width:34px;padding:3px 7px;border:1px solid #e8bb7f;border-radius:999px;background:#49301f;color:#fff0ce;text-align:center;font-weight:700}
.leaf.left b{right:9%;top:53%;width:16px;height:16px;border:3px solid #855529;border-radius:50%;background:radial-gradient(circle at 30% 25%,#fff1ba,#d49b43 48%,#8d5d2a 85%);box-shadow:0 0 0 5px #704521,inset 0 1px 2px #fff8;z-index:3}
.treasure{background:radial-gradient(ellipse at 50% 68%,#264254,#12263a 70%);border-radius:3px}
.treasure svg{width:min(88%,230px);height:78%;stroke:none;filter:drop-shadow(0 5px 8px #0008)}
.treasure .reward-sheep{width:min(75%,180px);height:78%}
.treasure small{padding:2px 11px;border:1px solid #d8bc8b99;border-radius:999px;background:#112436dc;color:#fff1d5;font-size:13px;font-weight:700}
.door-choice:hover:not(:disabled) .leaf.left{filter:brightness(1.1)}
@media(max-width:520px){.door-panel{left:11%;right:11%}.leaf.left b{width:12px;height:12px}.treasure small{font-size:10px}}
/* Upright rosewood doors follow the proportions and recessed panels of the reference. */
.doors{max-width:700px;gap:clamp(12px,2.3vw,34px)}
.door-scene{width:min(100%,202px);height:clamp(250px,33vh,335px);margin:0 auto;border:5px solid #8d6255;border-radius:3px;box-shadow:inset 0 0 0 3px #352731,0 17px 25px #0009}
.leaf.left{border:5px solid #603d39;border-radius:1px;background:repeating-linear-gradient(91deg,transparent 0 22px,#f6c7ae0c 23px 25px,transparent 26px 42px,#492c3420 43px 44px),linear-gradient(110deg,#9b665e,#c48b7a 42%,#ad746c 72%,#8b5a56);box-shadow:inset 0 0 0 3px #d2a08a,inset 0 0 0 8px #76504a,5px 3px 12px #0008}
.door-panel{left:12%;right:12%;border:3px solid #69443d;border-radius:2px;background:#af776d;box-shadow:inset 0 0 0 3px #c48e7d,inset 0 0 12px #59393366,0 1px 3px #4a2d3280}
.door-panel.upper{top:13%;height:32%;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5%;padding:6px}
.door-panel.upper span{min-width:0;border:3px solid #7c5048;background:linear-gradient(90deg,#a77166,#c18a79 52%,#9d685e);box-shadow:inset 2px 1px 4px #5c3a3e55,inset -1px -1px 2px #e8b7a755}
.door-panel.lower{top:57%;bottom:9%;height:auto;display:flex;align-items:center;justify-content:center}
.door-panel.lower span{width:46%;height:55%;border:4px solid #87584e;background:linear-gradient(110deg,#ae7569,#c18c7e);box-shadow:inset 0 0 0 3px #ca9786,inset 2px 3px 6px #613e4066}
.door-divider{position:absolute;left:12%;right:12%;top:50%;height:3px;background:#81534b;box-shadow:0 2px 0 #d5a18e}
.leaf i{top:3%;min-width:29px;padding:2px 5px;border-color:#bd8c79;border-radius:3px;background:#51393b;color:#ffe9d5;font-size:10px}
.leaf.left b{left:13%;right:auto;top:51%;width:16px;height:16px;border:3px solid #5d5151;background:radial-gradient(circle at 35% 30%,#f4f5ee,#c7d0cb 58%,#6d8e98);box-shadow:0 0 0 2px #6b443e,inset 0 1px 2px #fff8}
@media(max-width:700px){.doors{gap:7px}.door-scene{width:min(100%,150px);height:clamp(180px,31vh,260px)}.door-panel.upper{padding:3px}.door-panel.upper span{border-width:2px}}
</style>
