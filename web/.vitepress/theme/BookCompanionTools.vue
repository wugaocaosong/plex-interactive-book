<script setup lang="ts">
import {ref,onMounted,onBeforeUnmount,watch} from 'vue';import {account,logout} from './plex-client';
import {getLearning,putLearning,copyGuestLearning,hasGuestLearning} from './learning-store';
import {bookEvent,flushActivity} from './book-activity';
const props=defineProps<{path:string}>();const question=ref(''),node=ref(''),importing=ref(false),message=ref('');
const current=account();let disabled=false;const seen=new Set<string>();
async function offer(e:Event){const d=(e as CustomEvent).detail;if(disabled||seen.has(d.node)||await getLearning('prompt:'+d.node,false))return;seen.add(d.node);node.value=d.node;question.value=d.question;await putLearning('prompt:'+d.node,true);}
function respond(){window.dispatchEvent(new CustomEvent('plex-book-discuss',{detail:question.value}));question.value='';}
function syncSetting(e:Event){disabled=!!(e as CustomEvent).detail;if(disabled)question.value=''}
onMounted(()=>window.addEventListener('plex-prompt-setting',syncSetting))
onBeforeUnmount(()=>window.removeEventListener('plex-prompt-setting',syncSetting))
async function silence(){disabled=true;window.dispatchEvent(new CustomEvent('plex-prompt-setting',{detail:true}));question.value='';await putLearning('prompt:disabled',true);}
async function migrate(copy:boolean){try{if(copy)await copyGuestLearning();sessionStorage.setItem('plex-legacy-choice:'+current?.id,'1');importing.value=false;}catch{message.value='合并未完成，请重试。';}}
function visit(path:string){question.value='';const section=path.replace(/^\/read\//,'').replace(/(?:\.html|\/$)/,'');if(path.startsWith('/read/')&&section)bookEvent('read','',section);}
watch(()=>props.path,visit);
onMounted(async()=>{visit(props.path);void flushActivity();window.addEventListener('online',flushActivity);window.addEventListener('plex-book-prompt',offer);disabled=await getLearning('prompt:disabled',false);
 if(sessionStorage.getItem('plex-check-guest')){sessionStorage.removeItem('plex-check-guest');importing.value=await hasGuestLearning();}});
onBeforeUnmount(()=>{window.removeEventListener('online',flushActivity);window.removeEventListener('plex-book-prompt',offer);});
</script><template><nav v-if="path==='/'||path==='/index.html'||path==='/library/'||path==='/library/index.html'" class="ebook-home-links"><button v-if="current" @click="logout">退出账号</button><a href="/manage">管理入口 ↗</a></nav><aside v-if="importing" class="guest-import"><b>此设备有以前的学习记录</b><p>将本机访客的笔记、书签和练习复制到当前账号？</p><button @click="migrate(true)">复制到我的账号</button><button @click="migrate(false)">略过</button>{{message}}</aside><aside v-else-if="question" class="book-prompt" aria-live="polite"><b>小 E 想问你</b><p>{{question}}</p><button @click="respond">和小 E 讨论</button><button @click="question=''">略过</button><button @click="silence">关闭主动提问</button></aside></template>