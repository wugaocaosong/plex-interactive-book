<script setup lang="ts">
import {ref,onMounted,onBeforeUnmount} from 'vue';
import EmblaCarousel from 'embla-carousel';
import {DialogRoot,DialogContent,DialogTitle,DialogDescription} from 'reka-ui';
import '../web/.vitepress/theme/orbit-cursor.css';
import Dashboard from './Dashboard.vue';
const management=location.pathname==='/manage';
const register=ref(false),busy=ref(false),notice=ref(''),index=ref(0),slides=ref<HTMLElement>();
const username=ref(''),password=ref(''),email=ref('');
const images=[['poster','星轨编程'],['p11-stars','星域目录'],['p11-archive','星际实验档案馆'],['p11-mentor','小 E 导学']];
const hovering=ref(false), focused=ref(false);
let carousel:ReturnType<typeof EmblaCarousel>,timer:ReturnType<typeof setInterval>;
function stop(){clearInterval(timer);}
function play(){stop();if(!hovering.value&&!focused.value&&!matchMedia('(prefers-reduced-motion: reduce)').matches)timer=setInterval(()=>carousel?.scrollNext(),9000);}
onMounted(()=>{if(!slides.value)return;carousel=EmblaCarousel(slides.value,{loop:true,breakpoints:{'(prefers-reduced-motion: reduce)':{duration:0}}});carousel.on('select',()=>index.value=carousel.selectedScrollSnap());play();});
onBeforeUnmount(()=>{stop();carousel?.destroy();});
async function enter(){
 if(busy.value)return;busy.value=true;notice.value='';
 try{
  const result=await fetch('/__plex/'+(register.value?'register':'login'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:username.value.trim(),password:password.value,...(register.value && email.value.trim() ? {email:email.value.trim()} : {})})});
  const data=await result.json();if(!result.ok)throw Error(data.message||'登录失败');
  const raw=new URL(location.href).searchParams.get('next')||'/';
  let next=new URL('/',location.origin);
  try { next=new URL(raw,location.origin); } catch { /* An invalid bookmark still opens the shelf. */ }
  const destination=next.origin===location.origin && !next.pathname.startsWith('//') && !/^\/(?:__plex|api|sign-in|gate)(?:\/|$)/.test(next.pathname) && !(data.user.role==='student' && next.pathname==='/manage')?next.pathname+next.search+next.hash:'/';
  sessionStorage.setItem('plex-account',JSON.stringify(data.user));
  if(!sessionStorage.getItem('plex-legacy-choice:'+data.user.id))sessionStorage.setItem('plex-check-guest','1');
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
   await document.querySelector('.window')?.animate([{opacity:1},{opacity:0,transform:'translateY(-10px)'}],{duration:220,fill:'forwards'}).finished.catch(()=>{})
  }
  location.replace(destination+(next.hash?'':location.hash));
 }catch(error){notice.value=error instanceof Error&&!/fetch|[<>{}]|Unexpected|JSON|\b5\d\d\b/i.test(error.message)?error.message:'暂时无法连接，请稍后重试。';}finally{busy.value=false;}
}
</script>
<template><Dashboard v-if="management"/><main v-else class="entry" :class="{'entry-register':register}"><DialogRoot :open="true" :modal="false"><DialogContent class="window" @escape-key-down.prevent @interact-outside.prevent>
<section class="showcase" @mouseenter="hovering=true;stop()" @mouseleave="hovering=false;play()" @focusin="focused=true;stop()" @focusout="focused=false;play()"><div ref="slides" class="stage"><div class="strip"><figure v-for="slide in images" :key="slide[0]"><img :src="'/gate/'+slide[0]+'.jpg'" :alt="slide[1]"/><figcaption>{{slide[1]}}</figcaption></figure></div></div><nav aria-label="切换特色页面"><button v-for="(slide,i) in images" :key="i" :aria-label="slide[1]" :aria-current="index===i" @click="stop();carousel.scrollTo(i)"></button></nav></section>
<form @submit.prevent="enter"><b class="wordmark">PLEX <small>星际科考手册</small></b><DialogTitle :aria-label="register?'创建学生账号':'登录星轨编程'"><span>{{register?'创建':'登录'}}</span><span class="glyph" v-for="(glyph,i) in (register?'学生账号':'星轨编程')" :key="i">{{glyph}}</span></DialogTitle><DialogDescription class="gate-sr-only">{{register?'使用用户名和密码创建学生账号。也可以用邮箱登录。':'使用 PLEX 账号登录'}}</DialogDescription>
<label>用户名<input v-model="username" required autocomplete="username" autocapitalize="none" :spellcheck="false" :placeholder="register?'可使用中文或昵称':undefined"/></label>
<label>密码<input v-model="password" required type="password" :autocomplete="register?'new-password':'current-password'" :placeholder="register?'至少 8 个字符':undefined"/></label>
<label v-if="register">邮箱（选填）<input v-model.trim="email" type="email" autocomplete="email" placeholder="也可使用邮箱登录"/></label>
<p v-if="notice" role="alert">{{notice}}</p><button class="primary" :disabled="busy"><span>{{busy?'正在连接…':register?'注册并进入教材':'进入教材'}}　→</span></button><button type="button" class="link" :disabled="busy" @click="register=!register;notice=''">{{register?'已有账号，去登录':'注册学生账号'}}</button></form></DialogContent></DialogRoot><a class="admin-entry" href="/manage">管理入口 ↗</a></main></template>
<style>
*{box-sizing:border-box}body{margin:0;color:#172c34;background:#101f30;font:15px/1.55 system-ui,'Microsoft YaHei',sans-serif}button,input,select{font:inherit}button,a{cursor:pointer}button:focus-visible,a:focus-visible,input:focus-visible{outline:3px solid #119e99;outline-offset:3px}.entry{min-height:100dvh;display:grid;place-items:center;padding:32px 18px;background:radial-gradient(ellipse at 25% 40%,#234454,#101e30 65%)}.window{width:min(820px,100%);display:grid;grid-template-columns:1.12fr 1fr;background:#faf6ec;border:1px solid #b8bdad;border-radius:8px;overflow:hidden;box-shadow:0 22px 80px #0005}.showcase{background:#132b37;color:#e9efe6;display:flex;flex-direction:column;justify-content:center;padding:22px}.stage{overflow:hidden}.strip{display:flex}.strip figure{margin:0;flex:0 0 100%;min-width:0}.strip img{width:100%;object-fit:contain;aspect-ratio:1.48}.strip figcaption{font:24px/1.5 Georgia,serif;margin:12px 0}.showcase nav{display:flex;gap:9px}.showcase button{width:24px;height:8px;padding:0;border:0;background:#71818b}.showcase button[aria-current=true]{background:#67e8d8}.window form{display:grid;gap:12px;padding:clamp(22px,3vw,42px)}h2{font:600 29px/1.25 Georgia,'SimSun',serif;margin:0}.wordmark{letter-spacing:.16em;color:#006f70}.window form>p{margin:0}.window form>p:first-of-type{color:#59675f}.window label{display:grid;gap:3px}.window input{background:#fffefa;border:1px solid #b2b4a8;border-radius:4px;padding:8px}.primary{background:#075c5e;color:white;border:0;padding:10px;border-radius:4px}.link{background:transparent;border:0;color:#075c5e}.admin-entry{position:fixed;right:18px;bottom:14px;color:white}.window [role=alert]{color:#8d342a}@media(max-width:650px){.window{max-width:390px;grid-template-columns:1fr}.showcase{order:2;padding:12px 22px}.strip img{display:none}.strip figcaption{font-size:16px;margin:3px 0}.entry{padding-bottom:52px}}
</style>
<style src="./entry.css"></style>