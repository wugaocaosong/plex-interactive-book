<script setup lang="ts">
import {ref,onMounted,computed} from 'vue'
import {Eye, EyeOff, UserRound, LockKeyhole, ArrowRight, X} from 'lucide-vue-next'
import LittleE from './LittleE.vue'
import PulianMark from './PulianMark.vue'
import type {Mood} from './little-e'

const props=defineProps<{gate?:boolean;afterLogin?:string}>()
const email=ref(''),bookSession=ref(false)
type Site='link'|'omnia'
type Account={pid:string;name:string;username:string;role:string;links:{site:Site;account?:string;role?:string;bound:boolean}[]}
const names={link:'LINK 临客',omnia:'Omnia 万象志'}
const local=typeof window!=='undefined' && !!(window as Window & {__PID_LOCAL__?:boolean}).__PID_LOCAL__
const panel=ref<HTMLDialogElement>(),user=ref<Account|null>(null)
const mode=ref<'login'|'register'|'bind'|'profile'>('login'),site=ref<Site>('link')
const username=ref(''),password=ref(''),notice=ref(''),busy=ref(false),open=ref(false)
const focus=ref(''),revealed=ref(false),finish=ref<Mood>()
const emit=defineEmits<{change:[value:Account|null,roots:Record<string,string>];dialog:[open:boolean]}>()
const mood=computed<Mood>(()=>finish.value||(focus.value==='secret'||revealed.value?'cover':notice.value?'error':focus.value==='name'?'watch':'idle'))
function reset(){email.value='';password.value='';username.value='';notice.value='';revealed.value=false;focus.value='';finish.value=undefined}
function show(which?:Site){
  if(busy.value)return
  reset()
  mode.value=user.value?'profile':'login'
  if(which)site.value=which
  open.value=true;emit('dialog',true);panel.value?.showModal()
}
defineExpose({show})
function close(){open.value=false;reset();emit('dialog',false)}
async function call(action:string,target?:Site){
  if(busy.value)return
  busy.value=true;notice.value=''
  try{
    const r=await fetch((local?'/__pid/':'/__plex/')+action,action==='me'?{cache:'no-store'}:{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify(action==='logout'?{}:{...(local?{site:target}:{}),username:username.value.trim(),password:password.value,...(props.gate&&action==='register'&&email.value.trim()?{email:email.value.trim()}:{})})
    })
    const data=await r.json()
    if(!r.ok)throw Error(data.message||'操作未完成')
    if(action==='logout'||action==='login'||action==='register'){
      if(action!=='logout'){
        password.value='';revealed.value=false
        finish.value=action==='register'?'born':'success'
        if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
          await new Promise(done=>setTimeout(done,action==='register'?1400:980))
      }
      if(!local){
        if(action==='logout'){
          sessionStorage.removeItem('plex-account')
          sessionStorage.removeItem('plex-session')
          location.replace('/sign-in')
          return
        }
        const raw=props.afterLogin||new URL(location.href).searchParams.get('next')||'/'
        let next=new URL('/',location.origin)
        try{next=new URL(raw,location.origin)}catch{}
        const safe=next.origin===location.origin&&!next.pathname.startsWith('//')&&!/^\/(?:__plex|api|sign-in|gate)(?:\/|$)/.test(next.pathname)&&!(data.user.role==='student'&&next.pathname==='/manage')
        sessionStorage.setItem('plex-account',JSON.stringify(data.user))
        if(!sessionStorage.getItem('plex-legacy-choice:'+data.user.id))sessionStorage.setItem('plex-check-guest','1')
        location.replace(safe?next.pathname+next.search+(next.hash||location.hash):'/')
        return
      }
      if(action==='logout')history.replaceState(history.state,'',location.pathname)
      location.reload()
      return
    }
    user.value=data.user
    mode.value=data.user?'profile':'login'
    emit('change',data.user,data.roots)
    reset()
  }catch(e){focus.value='';revealed.value=false;notice.value=e instanceof Error?e.message:'本地 PID 暂时无法连接'}
  finally{busy.value=false;password.value=''}
}
function bind(target:Site){reset();site.value=target;mode.value='bind'}
onMounted(()=>{
  if(local){void call('me');return}
  if(props.gate||!(window as Window & {__PLEX_BOOK_SESSION__?:boolean}).__PLEX_BOOK_SESSION__)return
  const account=JSON.parse(sessionStorage.getItem('plex-account')||'null')
  if(!Number.isInteger(account?.id))return
  bookSession.value=true
  user.value={pid:'book-'+account.id,name:account.real_name||account.username,role:account.role,username:account.username,links:[]}
  emit('change',user.value,{link:'https://link.wuyeni.cn',omnia:'https://omnia.wuyeni.cn'})
})
</script>
<template>
  <button v-if="local||gate||bookSession" class="pid-open" @click="show()" aria-haspopup="dialog">
    <UserRound :size="21"/><span>{{ user?.name || (local?'登录 PID':'登录') }}</span>
  </button>
  <dialog ref="panel" aria-labelledby="pid-title" @close="close" @cancel="busy&&$event.preventDefault()">
    <div v-if="open" class="entry" :class="{account:mode==='profile'}">
      <div class="horizon"></div>
      <PulianMark class="brand"/>
      <button class="pid-close" aria-label="关闭" @click="panel?.close()" :disabled="busy"><X :size="26"/></button>
      <div class="greeter"><LittleE :mood="mood" :tracking=".38+Math.min(.57,username.length*.045)"/><span class="spark" :class="{launch:finish}">✦</span></div>
      <div class="credentials">
        <h2 id="pid-title">{{ mode==='bind'?'关联 '+names[site]:mode==='profile'?user?.name:mode==='login'?(local?'登录 PID':'登录谱联宇宙'):(local?'创建 PID':'创建学生账号') }}</h2>
        <template v-if="mode==='profile' && user">
          <p v-if="bookSession">星轨书库 · {{user.username}}</p>
          <code v-else>{{ user.pid }}</code>
          <p v-if="local">书库与 PLEX 已登录。关联已有账号可保留原站身份和记录。</p>
          <section v-for="item in user.links" :class="{chosen:site===item.site&&!item.bound}" :key="item.site">
            <b>{{ names[item.site] }}</b>
            <span v-if="item.account">{{ item.account }} {{ item.role==='teacher'?'· 教师':'' }}</span>
            <span v-else-if="item.bound">已关联，请检查原账号状态</span>
            <div v-else class="pair">
              <button :disabled="busy" @click="bind(item.site)">关联原账号</button>
              <button :disabled="busy" @click="call('create',item.site)">新建学习档案</button>
            </div>
          </section>
          <button class="submit" :disabled="busy" @click="call('logout')">{{local?'退出 PID':'退出账号'}}</button>
        </template>
        <form v-else @submit.prevent="call(mode,site)">
          <p v-if="mode==='bind'">请使用该站原账号验证。同名账号不会自动合并。</p>
          <label><UserRound/><input required v-model="username" maxlength="64" autocomplete="username" aria-label="用户名" :placeholder="mode==='login'?(local?'用户名或本机 PLEX 账号':'用户名或邮箱'):'用户名'" @focus="focus='name'" @blur="focus=''" @input="notice=''"/></label>
          <label><LockKeyhole/><input required v-model="password" :type="revealed?'text':'password'" aria-label="密码" :minlength="mode==='register'?8:1" maxlength="128" :autocomplete="mode==='register'?'new-password':'current-password'" :placeholder="mode==='register'?'密码，至少 8 位':'密码'" @focus="focus='secret'" @blur="focus=''" @input="focus='secret';notice=''"/>
            <button type="button" @mousedown.prevent @click="revealed=!revealed" :aria-label="revealed?'隐藏密码':'显示密码'"><EyeOff v-if="revealed"/><Eye v-else/></button>
          </label>
          <label v-if="gate&&mode==='register'"><UserRound/><input v-model="email" type="email" autocomplete="email" aria-label="邮箱（选填）" placeholder="邮箱（选填）"/></label>
          <p v-if="notice" role="alert">{{ notice }}</p>
          <button class="submit primary" :disabled="busy">{{ finish?'欢迎进入':busy?'正在验证…':mode==='register'?'注册并登录':mode==='bind'?'验证并关联':'登录' }} <ArrowRight/></button>
          <button type="button" class="toggle link" :disabled="busy" @click="reset();mode=mode==='bind'?'profile':mode==='register'?'login':'register'">{{ mode==='bind'?'返回账号':mode==='register'?'已有账号，去登录':local?'创建 PID':'注册学生账号' }}</button>
        </form>
        <a v-if="gate&&mode==='login'" href="/manage" class="management">管理入口 ↗</a>
        <p v-if="notice&&mode==='profile'" role="alert">{{ notice }}</p>
      </div>
    </div>
  </dialog>
</template>
<style scoped>
button{background:none;color:inherit;border:0;cursor:pointer;font:inherit;display:flex;align-items:center;justify-content:center}
button:disabled{cursor:wait}
.management{display:block;text-align:center;color:#c3d7ed;font-size:.87em}
.pid-open{position:absolute;right:3.3%;top:max(18px,3.4dvh);z-index:5;gap:10px;padding:4px 0;font-size:clamp(15px,1.2vw,21px);max-width:24vw;white-space:nowrap}
.pid-open span{overflow:hidden;text-overflow:ellipsis}
.pid-open svg{box-sizing:content-box;padding:6px;border:1px solid #e1f3ff80;border-radius:50%;flex-shrink:0}
dialog{width:100vw;height:100dvh;max-height:none;max-width:none;margin:0;padding:0;overflow:auto;background:transparent;color:inherit;border:0;font:inherit}
dialog::backdrop{backdrop-filter:blur(6px);background:#03102390}
.entry{position:relative;isolation:isolate;min-height:100%;display:flex;align-items:center;background:radial-gradient(ellipse at 25% 60%,#25436c57,transparent 45%),linear-gradient(110deg,#04102228,#030b1bc9 70%);overflow:hidden}
.entry:before{content:"";position:absolute;inset:0;z-index:-1;background-image:radial-gradient(#fff8 .8px,transparent 1px),radial-gradient(#97ccff66 .7px,transparent 1px);background-position:7px 65px,79px 35px;background-size:157px 137px,97px 103px;mask-image:linear-gradient(120deg,black,transparent)}
.horizon{position:absolute;width:170vw;height:48vw;left:-26vw;top:89%;transform:rotate(-5deg);border-radius:50%;background:linear-gradient(#1b497b,#081936 16%,transparent);border-top:2px solid #acdfff;box-shadow:0 -7px 29px #559bf98c,0 -36px 100px #275bb779,inset 0 8px 14px #94caff61;z-index:-1}
.brand{width:clamp(156px,14vw,254px);position:absolute;top:3.5vh;left:3vw}
.pid-close{width:44px;height:44px;position:absolute;top:3vh;right:3vw;z-index:4}
.greeter{position:absolute;width:min(46vw,75dvh);aspect-ratio:1;left:27%;top:49%;transform:translate(-50%,-50%);filter:drop-shadow(0 12px 38px #399aff25)}
@media(prefers-reduced-motion:no-preference){
  .spark.launch{animation:launch .94s ease-in forwards}
  @keyframes launch{40%{scale:1.6}to{transform:translate(14vw,-32vh) scale(.26);opacity:0}}
}
.spark{position:absolute;right:3%;top:31%;font-size:min(5vw,7vh);color:#ffefc6;text-shadow:0 0 10px #ffc674,0 0 35px #fcad42}
.credentials{position:relative;margin:110px 0 85px 60%;width:min(32vw,436px);font-size:clamp(15px,1.1vw,19px);overflow-wrap:anywhere}
h2{font-size:clamp(32px,3vw,54px);font-weight:600;line-height:1.22;letter-spacing:.05em;margin:0 0 1.02em;color:#fff6e8}
.account h2{font-size:30px;margin-bottom:12px}
p{color:#c0cfe1;line-height:1.7}code{font-size:14px;color:#b5dce7;user-select:text}
label,section{display:flex;align-items:center;margin:1.15em 0;gap:.8em}
label{border:1px solid #c1d5ea80;border-radius:16px;padding:0 1em;background:#07152a66;color:#cddbe8}
label:focus-within{border-color:#bce4ff;box-shadow:0 0 20px #91ceff15}
label svg{width:1.3em;flex-shrink:0;stroke-width:1.55}
input{color:white;min-width:0;flex:1;height:3.65em;font:inherit;background:none;outline:none;border:0}
input::placeholder{color:#c4cedc}
.submit,.toggle{width:100%;gap:1.2em;padding:.92em}
.submit{background:linear-gradient(160deg,#fff6e4,#ecd4aa);color:#102133;font-weight:600;letter-spacing:.12em;border-radius:40px;margin-top:2em}
.submit:hover{filter:brightness(1.06)}
.toggle{margin-top:.5em;text-decoration:underline;text-underline-offset:.36em}
section{border-top:1px solid #7790af44;padding-top:1em;align-items:start;flex-direction:column}
section span,.pair{display:flex;gap:8px;color:#bcd5eb}
section.chosen b{color:#ffdf9f}
section button{border:1px solid #7196be78;border-radius:12px;padding:.5em .72em;font-size:.94em}
[role=alert]{color:#ffbd99}
@media(max-width:710px) and (orientation:portrait){
.pid-open{right:4vw;top:16px;font-size:14px;max-width:38vw}
.pid-open svg{width:17px;height:17px}
.entry{flex-direction:column;justify-content:center;padding-top:65px}
.greeter{position:relative;transform:none;left:auto;top:auto;width:min(66vw,33dvh)}
.credentials{width:min(84vw,390px);margin:0 0 8vh}
.brand{top:21px;left:5%}.pid-close{top:15px}
h2{text-align:center;margin:0 0 .58em;font-size:28px}.submit{margin-top:1.3em}
.account .greeter{display:none}.account .credentials{margin-top:36px}
}
@media(max-height:540px) and (orientation:landscape){.credentials{margin:46px 0 20px 54%;width:38%;font-size:14px}h2{font-size:26px;margin-bottom:12px}}
</style>
