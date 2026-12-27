<script setup lang="ts">
import {ref,computed,onMounted,onBeforeUnmount,nextTick,watch} from 'vue';
import {Settings2,Maximize2,EyeOff,RotateCcw} from 'lucide-vue-next';
import ChatOptions from './ChatOptions.vue'
import {setLabProfile} from './voyage/profile'
import {personalChat,loadPicture,type Profile} from './personal-chat'
import {usePetMotion} from './pet-motion'
import {fromSection} from './voyage/catalog'
import {lastStep} from './fieldbook/tutoring'
import {launch,remember,recollections} from './fieldbook/hub'
import {petHost} from './pet-host';
import {petAppearance,clampPet,nextIdle} from './space-model';
import {readingMaterial,startFrame,offerQa} from './reading-context';
import RobotRig from "./HandbookRobot.vue";
import {forecasts,lastPrediction} from './forecast'
import {bookChat} from './ebook-chat';
import ReadingPlan from "./ReadingPlan.vue";
import {activeCodeProvider,snapshotVersion} from "./code-context";
import {account,plex} from './plex-client';
import {getLearning,putLearning} from './learning-store';
import {registerLearningFlush} from './learning-flush';
import type {SensorHandle} from './input-sensors';
const props=defineProps<{sectionId:string;sectionTitle:string;suspended:boolean;bottomInset?:number;topInset?:number}>();
const emit=defineEmits<{open:[value:boolean];dictating:[value:boolean];login:[]}>();
const opened=ref(false),position=ref({x:0,y:0}),viewport=ref({w:1200,h:800}),ready=ref(false),busy=ref(false),draft=ref(''),error=ref(''),voiceStatus=ref(''),partial=ref(''),listening=ref(false),volume=ref(0),messages=ref<{role:'user'|'assistant';content:string;source?:string;codeVersion?:string;citation?:string;sectionName?:string}[]>([]),log=ref<HTMLElement>(),input=ref<HTMLTextAreaElement>(),pet=ref<HTMLButtonElement>();
const chapter=computed(()=>fromSection(props.sectionId))
const activeRecall=computed(()=>remember.value?recollections.value.find(r=>r.chapter===chapter.value):undefined)
function tutor(){
 const id=chapter.value
 if(id==null)return
 close()
 launch('tutor',id,null,0,false,props.sectionId)
}
function liveContext(){
 const id=chapter.value
 if(id==null||!document.querySelector('.paper-ready .paper-live'))return ''
 const step=lastStep.get(id)?.step
 return step?'\n当前操作：'+step.text+' '+(step.reason||''):''
}
const localTask=computed(()=>forecasts.get(props.sectionId))
const hintStep=ref(0),proactive=ref(true)
const attempt=computed(()=>lastPrediction.value?.id===props.sectionId?lastPrediction.value:undefined)
watch(()=>props.sectionId,()=>{hintStep.value=0})
onMounted(async()=>{proactive.value=!await getLearning('prompt:disabled',false).catch(()=>false)})
function syncQuestions(e:Event){proactive.value=!(e as CustomEvent).detail}
onMounted(()=>window.addEventListener('plex-prompt-setting',syncQuestions))
onBeforeUnmount(()=>window.removeEventListener('plex-prompt-setting',syncQuestions))
function switchQuestions(){
 proactive.value=!proactive.value
 window.dispatchEvent(new CustomEvent('plex-prompt-setting',{detail:!proactive.value}))
 void putLearning('prompt:disabled',!proactive.value)
 void putLearning('pet:questions',proactive.value).catch(()=>{error.value='本次偏好仅临时生效。'})
}
function predictionContext(){
 const task=localTask.value,a=attempt.value
 return task&&a?'\n本节预测题：'+task.question+' 我的预测：'+a.value+(a.passed?'（正确，请追问理由）':'（待改进，请先给思路，不直接给答案）'):''
}
const appearance=ref(petAppearance()),settingsOpen=ref(false),idleAction=ref(''),motionPaused=ref(false),reduced=ref(false);
let appearanceDirty=false;
let conversation:{key:string;id:string}|undefined
function pageExcerpt(){
 const study=document.querySelector('.study-reader')
 if(study){
   const box=study.getBoundingClientRect()
   const article=Array.from(study.querySelectorAll<HTMLElement>('.study-article')).find(el=>el.dataset.section===props.sectionId)
   return Array.from(article?.querySelectorAll<HTMLElement>('.paper-spread,[data-block]')||[])
     .filter(el=>{const r=el.getBoundingClientRect();return r.bottom>box.top&&r.top<box.bottom&&r.width>0})
     .map(el=>el.innerText).join('\n').slice(0,1100)
 }
 const stage=document.querySelector<HTMLElement>('.paper-spread')
 if(stage?.getClientRects().length)return stage.innerText.slice(0,1100)
 const leaves=Array.from(document.querySelectorAll<HTMLElement>('.book-host .book-leaf[aria-hidden="false"] .leaf-content'))
 return leaves.map(el=>el.innerText.slice(0,Math.floor(1100/leaves.length))).join('\n')
}
let lastTurn:{signature:string;id:string}|undefined;const stageLabel=ref('');
let idleTimer:ReturnType<typeof setTimeout>|undefined,idleEnd:ReturnType<typeof setTimeout>|undefined,lastIdle='',motionQuery:MediaQueryList,prefTimer:ReturnType<typeof setTimeout>|undefined;
const size=computed(()=>({width:108*appearance.value.scale,height:140*appearance.value.scale}));
// The reader reserves a fixed slot for small screens. The galaxy landing page
// has no bottom bar and continues to use the draggable companion.
const docked = computed(() => props.sectionId !== 'library' &&
  (viewport.value.w < 960 || viewport.value.h < 540));
function clearIdle(){clearTimeout(idleTimer);clearTimeout(idleEnd);idleAction.value='';}
function scheduleIdle(){clearIdle();if(!ready.value||reduced.value||motionPaused.value||props.suspended||!appearance.value.visible||!appearance.value.idleMotion||busy.value||held.value||opened.value)return;idleTimer=setTimeout(()=>{idleAction.value=nextIdle(lastIdle,Math.random());lastIdle=idleAction.value;idleEnd=setTimeout(scheduleIdle,3200);},10000+Math.random()*15000);}
function motionChange(){reduced.value=motionQuery.matches;scheduleIdle();}
async function saveAppearance(){clearTimeout(prefTimer);if(!ready.value||!appearanceDirty)return;const saved={...appearance.value};try{await putLearning('pet:appearance',saved);if(JSON.stringify(saved)===JSON.stringify(appearance.value))appearanceDirty=false;}catch{error.value='小E外观保存失败，请重试。';}}
function show(){appearance.value.visible=true;settingsOpen.value=false;clamp();scheduleIdle();}
watch([ready,()=>appearance.value.visible],([initialized,visible])=>{
 petHost.ready=initialized;
 petHost.visible=initialized&&visible;
},{immediate:true,flush:'sync'});
function toggleVisibility(){if(appearance.value.visible)void hide();else show();}
function coachChat(e:Event){
  const brief=String((e as CustomEvent).detail||'')
  show();if(!opened.value){moved=false;toggle()}
  if(!brief||draft.value.includes(brief))return
  if(busy.value||draft.value.length+brief.length+1>4000){error.value='请先完成当前对话或整理草稿，再添加实验问题。';return}
  draft.value=[draft.value,brief].filter(Boolean).join('\n')
  void saveDraft()
}
onMounted(()=>window.addEventListener('plex-coach-chat',coachChat))
onBeforeUnmount(()=>window.removeEventListener('plex-coach-chat',coachChat))
function discuss(e:Event){coachChat(new CustomEvent('discuss',{detail:(e as CustomEvent).detail+'\n我的想法是：'}))}
onMounted(()=>window.addEventListener('plex-book-discuss',discuss));onBeforeUnmount(()=>window.removeEventListener('plex-book-discuss',discuss));
const floor=()=>clampPet(0,innerHeight,appearance.value.scale,innerWidth,innerHeight-(props.bottomInset||0)).y
const options=ref(false),streamText=ref(''),scanning=ref(false),upload=ref<HTMLInputElement>()
const speaking=ref(''),speechHint=ref('')
let talkId=0
function quiet(){
 talkId++
 if(speaking.value)window.speechSynthesis?.cancel()
 speaking.value=''
}
function readReply(text:string){
 const same=speaking.value===text
 quiet();speechHint.value=''
 if(same||!text)return
 const synth=window.speechSynthesis
 const voices=synth?.getVoices().filter(v=>v.localService&&/^zh[-_]CN/i.test(v.lang))||[]
 const voice=voices.find(v=>v.name.includes(profile.value.voice))||voices[0]
 if(!voice){speechHint.value='设备没有可用的本地中文语音';return}
 const id=talkId
 const parts=text.replace(/```[\s\S]*?```/g,'代码请看屏幕。').replace(/[*#`]/g,'').match(/[^。！？；\n]{1,120}[。！？；]?/g)||[]
 speaking.value=text
 function next(){
 if(id!==talkId)return
 const part=parts.shift()
 if(!part){speaking.value='';return}
 const line=new SpeechSynthesisUtterance(part)
 line.lang='zh-CN';line.voice=voice;line.rate=profile.value.speed
 line.onend=next;line.onerror=()=>{if(id===talkId){quiet();speechHint.value='朗读中断，可重新播放'}}
 synth.speak(line)
 }
 next()
}
onMounted(()=>{window.speechSynthesis?.getVoices();window.addEventListener('pointerdown',interruptRead,true)})
function interruptRead(e:PointerEvent){if(speaking.value&&!(e.target as Element).closest('.pet-messages article button'))quiet()}
onBeforeUnmount(()=>window.removeEventListener('pointerdown',interruptRead,true))
onBeforeUnmount(quiet)
watch(()=>props.suspended,v=>{if(v)quiet()})
watch(opened,v=>{if(!v)quiet()})
const profile=ref<Profile>({voice:'Yaoyao',speed:1,custom:false,url:'',key:'',model:''})
function clearChat(){quiet();messages.value=[];conversation=undefined;lastTurn=undefined;streamText.value='';sessionStorage.removeItem(historyKey())}
const historyKey=()=> 'plex-chat-tab-'+account()?.id
onMounted(()=>{
 if(!account())return
 try{messages.value=JSON.parse(sessionStorage.getItem(historyKey())||'[]').slice(-30)}catch{}
})
watch(messages,v=>{
 if(profile.value.custom||!account())return
 try{sessionStorage.setItem(historyKey(),JSON.stringify(v.slice(-30)))}catch{}
},{deep:true})
const preferenceKey=()=> 'plex-voice-'+account()?.id
onMounted(()=>{try{const v=JSON.parse(localStorage.getItem(preferenceKey())||'null');if(v&&['Yaoyao','Kangkang','silent'].includes(v.voice)&&v.speed>=.85&&v.speed<=1.25){profile.value.voice=v.voice;profile.value.speed=v.speed;profile.value.read=!!v.read}}catch{}})
function applyProfile(p:Profile){
 setLabProfile(p)
 const old=profile.value
 if(old.custom!==p.custom||old.url!==p.url||old.model!==p.model||old.key!==p.key){
  cancel();conversation=undefined;lastTurn=undefined;messages.value=[];readingMaterial.value=null;error.value=''
 }
 quiet();profile.value=p;options.value=false
 try{localStorage.setItem(preferenceKey(),JSON.stringify({voice:p.voice,speed:p.speed,read:p.read}))}catch{}
}
async function attach(){
 const file=upload.value?.files?.[0];if(!file)return
 upload.value!.value='';scanning.value=true;error.value=''
 const id=props.sectionId,owner=account()?.id
 try{
 const picture=await loadPicture(file,!profile.value.custom)
 if(disposed||id!==props.sectionId||owner!==account()?.id)return
 readingMaterial.value={...picture,version:crypto.randomUUID(),section_id:id,block_id:'upload',latex:''}
 if(!draft.value)draft.value='请帮我讲解图片中的问题'
 }catch(e){error.value='无法读取图片，请换一张图片。'}finally{scanning.value=false}
}
const motion=usePetMotion(position,floor,
 ()=>ready.value&&!docked.value&&!props.suspended&&!motionPaused.value&&!opened.value&&!held.value&&!settingsOpen.value&&!busy.value&&appearance.value.visible&&appearance.value.idleMotion&&!pet.value?.matches(':hover')&&!document.querySelector('.blackboard,.content-dialog,.navigation-dialog'),
 ()=>reduced.value,()=>{
  landing.value=true;clearTimeout(landingTimer);landingTimer=setTimeout(()=>landing.value=false,350)
  void putLearning('pet:position',position.value).catch(()=>error.value='位置保存失败')
 },()=>profile.value)
const {walking,greeting,falling}=motion
watch(walking,v=>{if(!v&&ready.value)clamp()})
function summon(){
 show()
 if(opened.value||greeting.value)return
 moved=false
 if(!docked.value){
  hasPosition=true
  position.value={x:innerWidth-size.value.width-16,y:floor()}
 }
 motion.greet(()=>{if(!props.suspended&&!opened.value)toggle()})
}
async function hide(){close();settingsOpen.value=false;appearance.value.visible=false;clearIdle();await Promise.all([saveDraft(),saveAppearance()]);}
function resetAppearance(){appearance.value.scale=1;clamp();}
let resizing:{y:number;scale:number}|undefined;
function resizeStart(e:PointerEvent){if(e.button!==0)return;e.preventDefault();clearIdle();resizing={y:e.clientY,scale:appearance.value.scale};(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);}
function resizeMove(e:PointerEvent){if(!resizing)return;appearance.value.scale=Math.max(.7,Math.min(2,resizing.scale+(e.clientY-resizing.y)/140));clamp();}
function resizeEnd(e:PointerEvent){resizing=undefined;const el=e.currentTarget as HTMLElement;if(el.hasPointerCapture(e.pointerId))el.releasePointerCapture(e.pointerId);void saveAppearance();scheduleIdle();}
function resizeKey(e:KeyboardEvent){if(['ArrowUp','ArrowRight','ArrowDown','ArrowLeft','Home'].includes(e.key)){e.preventDefault();appearance.value.scale=e.key==='Home'?1:Math.max(.7,Math.min(2,appearance.value.scale+(['ArrowUp','ArrowRight'].includes(e.key)?.05:-.05)));}}
watch(appearance,()=>{if(!ready.value)return;appearanceDirty=true;clamp();scheduleIdle();clearTimeout(prefTimer);prefTimer=setTimeout(()=>void saveAppearance(),300);},{deep:true});
const failurePose=ref(false);let failureTimer:ReturnType<typeof setTimeout>|undefined;
watch(error,v=>{if(v){failurePose.value=true;clearTimeout(failureTimer);failureTimer=setTimeout(()=>failurePose.value=false,1800);}});
const held=ref(false),landing=ref(false),answer=ref(false),swing=ref(0),includeOutput=ref(false),includeErrors=ref(false),selectionOnly=ref(false);
const contextPreview=computed(()=>activeCodeProvider.value?.());
const reaction=ref('')
let reactionTimer=0
function react(e:Event){
 const action=(e as CustomEvent).detail.action
 reaction.value=action==='solve'?'encourage':action==='retry'?'error':action==='observe'?'thinking':''
 clearTimeout(reactionTimer);reactionTimer=window.setTimeout(()=>reaction.value='',2400)
}
onMounted(()=>window.addEventListener('plex-coach-step',react))
onBeforeUnmount(()=>{clearTimeout(reactionTimer);window.removeEventListener('plex-coach-step',react)})
const actionState=computed(()=>held.value?'grabbed':landing.value?'landing':busy.value?'thinking':failurePose.value?'error':answer.value?'answer':reaction.value||'idle');
let landingTimer:ReturnType<typeof setTimeout>|undefined,answerTimer:ReturnType<typeof setTimeout>|undefined;
function openCode(){readingMaterial.value=null;show();opened.value=true;emit('open',true);includeOutput.value=false;includeErrors.value=false;selectionOnly.value=false;}
const bubble=computed(()=>{
 const {w,h}=viewport.value,{x,y}=position.value;
 const topInset=props.topInset??8;
 const above=y-topInset-12,below=h-y-size.value.height-30,placeAbove=above>=below;
 const height=Math.min(650,h-topInset-8,Math.max(Math.min(490,h-topInset-8),placeAbove?above:below));
 return {left:Math.max(8,Math.min(x-270,w-Math.min(380,w-16)-8))+'px',top:Math.max(topInset,Math.min(placeAbove?y-height-12:y+size.value.height+30,h-height-8))+'px',height:height+'px'};
});
let dragging:{x:number;y:number;px:number;py:number}|undefined,moved=false,request:AbortController|undefined,serial=0,speechAbort:AbortController|undefined,speech:SensorHandle|undefined,speechSeq=0,lastResult=0,saveTimer:ReturnType<typeof setTimeout>|undefined,disposed=false;
// A narrow window should never overwrite a preferred desktop position.
let hasPosition = false;
function clamp() {
  viewport.value = {w: innerWidth, h: innerHeight};
  if (docked.value) return;
  const {x,y} = hasPosition ? position.value : {x: innerWidth - 144, y: innerHeight - 250};
  position.value = clampPet(x, y, appearance.value.scale, innerWidth, innerHeight - (props.bottomInset || 0));
}
watch(() => props.sectionId === 'library', () => { if (ready.value) clamp(); });
function dragStart(e:PointerEvent){if(e.button!==0)return;motion.cancel();moved=false;if(docked.value)return;clearIdle();held.value=true;dragging={x:e.clientX,y:e.clientY,px:position.value.x,py:position.value.y};(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);}
function dragMove(e:PointerEvent){if(!dragging)return;const dx=e.clientX-dragging.x,dy=e.clientY-dragging.y;if(Math.hypot(dx,dy)>5)moved=true;if(!moved)return;hasPosition=true;swing.value=Math.max(-25,Math.min(25,dx/3));position.value={x:dragging.px+dx,y:dragging.py+dy};clamp();}
function dragEnd(e:PointerEvent){if(!dragging)return;held.value=false;landing.value=false;dragging=undefined;const target=e.currentTarget as HTMLElement;if(target.hasPointerCapture(e.pointerId))target.releasePointerCapture(e.pointerId);if(moved)motion.fall();}
function toggle(){clearIdle();if(moved){moved=false;return;}motion.cancel();opened.value=!opened.value;emit('open',opened.value);if(opened.value)nextTick(()=>input.value?.focus({preventScroll:true}));else{stopSpeech();cancel();pet.value?.focus({preventScroll:true});}}
function close(){options.value=false;motion.cancel();if(opened.value){opened.value=false;emit('open',false);stopSpeech();cancel();pet.value?.focus({preventScroll:true});}}
function petKey(e:KeyboardEvent){if(docked.value)return;if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();hasPosition=true;position.value.x+=e.key==='ArrowLeft'?-16:e.key==='ArrowRight'?16:0;position.value.y+=e.key==='ArrowUp'?-16:e.key==='ArrowDown'?16:0;clamp();void putLearning('pet:position',position.value).catch(()=>{});}}
async function saveDraft(){clearTimeout(saveTimer);if(!ready.value)return;await putLearning('pet:draft',{text:draft.value}).catch(()=>error.value='草稿保存失败，关闭前请复制文字。');}
watch(draft,()=>{clearTimeout(saveTimer);saveTimer=setTimeout(()=>void saveDraft(),500);});
function cancel(){streamText.value='';const waiting=busy.value;serial++;request?.abort();busy.value=false;answer.value=false;if(waiting&&!disposed){failurePose.value=true;clearTimeout(failureTimer);failureTimer=setTimeout(()=>failurePose.value=false,1200);}}
function frame(){close();startFrame();}
function reviewEvent(e:Event){draft.value=String((e as CustomEvent).detail||'请复查代码的正确性、边界、复杂度和可读性。');}
function shareAnswer(text:string){close();offerQa(props.sectionId,text,true);}
onMounted(()=>window.addEventListener('plex-review-code',reviewEvent));
onBeforeUnmount(()=>{window.removeEventListener('plex-review-code',reviewEvent);readingMaterial.value=null;});
async function send(){quiet();if(busy.value||scanning.value||!draft.value.trim())return;
 if(readingMaterial.value?.block_id==='upload'&&!profile.value.custom&&!readingMaterial.value.text.trim()){error.value='未识别出文字，请补充图片说明或选择支持视觉的 API';return}error.value='';if(!account()){error.value='请先登录 PLEX 学生账号；你的输入和离线语音仍可使用。';return;}const reading=readingMaterial.value?{...readingMaterial.value}:undefined;const live=reading?undefined:activeCodeProvider.value?.();
 const material=live?{...live,code:selectionOnly.value?live.selection:live.code,selection:selectionOnly.value?live.selection:'',output:includeOutput.value?live.output:'',diagnostics:includeErrors.value?live.diagnostics:''}:undefined;
 if(material&&(!material.code.trim()||Array.from(material.code).length>20000)){error.value='代码为空或超过 20000 字符，请在编辑器中选择片段后发送。';return;}
 if(material)material.version=snapshotVersion(material.code);
 stopSpeech()
 const text=draft.value.trim(),own=++serial
 const key=JSON.stringify([account()?.id,props.sectionId])
 const session_id=!material&&conversation?.key===key?conversation.id:undefined
 const source=reading?.block_id==='upload'?'':reading?.text||pageExcerpt()
 const signature=JSON.stringify([key,session_id,text,source,predictionContext(),liveContext(),reading?.version,reading?.text,material])
 const retry=lastTurn?.signature===signature
 const history=messages.value.slice(retry?-19:-18,retry?-1:undefined).map(m=>({role:m.role,content:m.content}))
 if(lastTurn?.signature!==signature){lastTurn={signature,id:crypto.randomUUID()};messages.value.push({role:'user',content:text});}request=new AbortController();busy.value=true;stageLabel.value='正在核对教材';await nextTick();log.value?.scrollTo({top:log.value.scrollHeight});
 try{const sourceUrl=location.pathname+(reading?.block_id?'#'+encodeURIComponent(reading.block_id)+'@0':location.hash);
 const sectionName=props.sectionTitle;const body={session_id,request_id:lastTurn!.id,message:`当前阅读《星轨编程》：${props.sectionTitle}（${props.sectionId}）。\n教材摘录：${source.slice(0,1100)}${predictionContext()}${liveContext()}\n我的问题：${text}`,history,...(material?{code_context:material}:{}),...(reading?{reading_context:reading.block_id==='upload'&&!profile.value.custom?{...reading,image:''}:reading}:{})}
 const delta=(s:string)=>{
  if(disposed||own!==serial)return
  const el=log.value,follow=!el||el.scrollHeight-el.scrollTop-el.clientHeight<65
  streamText.value+=s
  if(follow)void nextTick(()=>log.value?.scrollTo({top:log.value.scrollHeight}))
 }
 const value=profile.value.custom?await personalChat(profile.value,body,request.signal,delta):await bookChat(body,request.signal,()=>{if(own===serial)stageLabel.value='正在阅读教材…'},delta);
 if(disposed||own!==serial)return;if(typeof value.reply!=='string'||!value.reply.trim())throw Error('服务端未返回有效答复，请重试');lastTurn=undefined;if(!material&&value.session_id)conversation={key,id:value.session_id};messages.value.push({role:'assistant',citation:source?sourceUrl:undefined,sectionName,codeVersion:material?.version,content:profile.value.custom?value.reply:(reading?.block_id==='upload'?'基于图片提取的文字\n':reading?(value.reading_context_version!==reading.version||!value.reading_text_used?'本次未能核对选区。\n':reading.image&&!value.reading_image_used?'仅参考了文字，未读取图片。\n':''):'')+(material&&(value.code_context_version!==material.version||!value.code_context_used)?'本次未能核对代码。\n':'')+value.reply,source:profile.value.custom?'自定义模型':['llm','llm_reviewed','spark','xfyun_agent','llm_stream'].includes(value.source||'')?'小 E':value.source==='rules'||value.source==='rag'?'教材提示':'小 E'});if(reading?.block_id==='upload')readingMaterial.value=null;streamText.value='';if(profile.value.read&&profile.value.voice!=='silent')readReply(messages.value.at(-1)!.content);answer.value=true;clearTimeout(answerTimer);answerTimer=setTimeout(()=>answer.value=false,5000);messages.value=messages.value.slice(-30);if(draft.value.trim()===text)draft.value='';await saveDraft();await nextTick();log.value?.scrollTo({top:log.value.scrollHeight});}
 catch(e){if(own===serial&&!disposed)error.value='连接中断，问题已保留。';if(localTask.value)void nextTick(()=>log.value?.scrollTo({top:0}));}finally{if(own===serial){busy.value=false;streamText.value=''}}}
function stopSpeech(){speechSeq++;speechAbort?.abort();speech?.stop();speech=undefined;listening.value=false;partial.value='';volume.value=0;emit('dictating',false);}
async function dictate(){quiet();if(listening.value){stopSpeech();voiceStatus.value='语音输入已停止';return;}stopSpeech();error.value='';voiceStatus.value='加载本机中文模型…';listening.value=true;emit('dictating',true);const own=++speechSeq;speechAbort=new AbortController();const abort=speechAbort;lastResult=0;
 try{const {startVoice}=await import('./input-sensors');if(abort.signal.aborted)return;speech=await startVoice('',abort.signal,(text,final,id)=>{if(own!==speechSeq||abort.signal.aborted)return;const cleaned=text.replace(/\s+/g,'').trim();if(!final){partial.value=cleaned;return;}if(id<=lastResult)return;lastResult=id;partial.value='';if(cleaned)draft.value=(draft.value+(draft.value?'\n':'')+cleaned).slice(0,4000);},v=>volume.value=v,e=>{stopSpeech();voiceStatus.value='识别失败：'+String(e);});if(abort.signal.aborted){speech?.stop();return;}voiceStatus.value='正在听 · 说完后稍停，文字会填入输入框';}
 catch(e){if(!abort.signal.aborted){stopSpeech();voiceStatus.value='语音输入未启动，请检查麦克风权限。';}}
}
function background(){if(document.hidden){quiet();motion.cancel()}motionPaused.value=document.hidden||!document.hasFocus();scheduleIdle();if(motionPaused.value){held.value=false;landing.value=false;dragging=undefined;answer.value=false;stopSpeech();voiceStatus.value='离开页面后已停止录音；返回可重新开启。';}}
function expired(){quiet();sessionStorage.removeItem(historyKey());profile.value.key='';profile.value.custom=false;options.value=false;readingMaterial.value=null;conversation=undefined;lastTurn=undefined;cancel();stopSpeech();messages.value=[];error.value='登录失效，请重新登录；当前输入已保留。';}
watch(()=>props.bottomInset,clamp);
watch(()=>props.suspended,v=>{if(v){motion.cancel();stopSpeech()}scheduleIdle();});
watch([busy,held,opened],scheduleIdle);
onMounted(async()=>{motionQuery=matchMedia('(prefers-reduced-motion: reduce)');reduced.value=motionQuery.matches;motionQuery.addEventListener('change',motionChange);try{appearance.value=petAppearance(await getLearning('pet:appearance',undefined));const p=await getLearning<{x:number;y:number}|undefined>('pet:position',undefined);if(p&&Number.isFinite(p.x)&&Number.isFinite(p.y)){position.value=p;hasPosition=true;}const d=await getLearning('pet:draft',{text:''});if(disposed)return;draft.value=typeof d.text==='string'?d.text.slice(0,4000):'';}catch{error.value='无法读取小E设置，已使用默认外观。';}if(disposed)return;clamp();ready.value=true;scheduleIdle();window.addEventListener('plex-pet-toggle',toggleVisibility);window.addEventListener('plex-pet-show',show);window.addEventListener('plex-pet-open',summon);window.addEventListener('focus',background);window.addEventListener('plex-code-assistant',openCode);window.addEventListener('resize',clamp);window.addEventListener('blur',background);document.addEventListener('visibilitychange',background);window.addEventListener('plex-session-expired',expired);});
const unregister=registerLearningFlush(async()=>{await saveDraft();await saveAppearance();});onBeforeUnmount(()=>{disposed=true;clearIdle();clearTimeout(prefTimer);motionQuery?.removeEventListener('change',motionChange);petHost.ready=false;window.removeEventListener('plex-pet-toggle',toggleVisibility);window.removeEventListener('plex-pet-show',show);window.removeEventListener('plex-pet-open',summon);window.removeEventListener('focus',background);unregister();void saveDraft();cancel();stopSpeech();window.removeEventListener('plex-code-assistant',openCode);clearTimeout(landingTimer);clearTimeout(answerTimer);clearTimeout(failureTimer);window.removeEventListener('resize',clamp);window.removeEventListener('blur',background);document.removeEventListener('visibilitychange',background);window.removeEventListener('plex-session-expired',expired);});
watch(()=>props.topInset,(v,old)=>{
 if(old===96&&v!==96&&!reduced.value)nextTick(()=>pet.value?.animate([{transform:'translate(-35vw,-30vh) scale(.45)'},{transform:'translate(-10vw,-13vh) rotate(12deg)'},{transform:'none'}],{duration:700,easing:'ease-out'}))
})
function resetDialogue(){close();clearChat();draft.value='';readingMaterial.value=null;void saveDraft()}
onMounted(()=>window.addEventListener('plex-reset-dialogue',resetDialogue))
onBeforeUnmount(()=>window.removeEventListener('plex-reset-dialogue',resetDialogue))
defineExpose({open:summon});
</script>
<template><div v-show="ready&&!suspended&&appearance.visible" class="ebook-pet" :class="{'motion-paused':motionPaused,docked}" :inert="suspended">
 <div class="pet-anchor" :class="{'tools-open':opened || settingsOpen,walking,falling,peeking:!!greeting}" :style="docked ? undefined : {left:position.x+'px',top:position.y+'px',width:size.width+'px'}">
   <div class="hello-signal" v-if="greeting" role="status">{{greeting}}</div>
   <button ref="pet" type="button" class="pet-character" :style="docked ? undefined : {width:size.width+'px',height:size.height+'px'}"
     :aria-label="docked ? '小艺阅读助手，点击聊天' : '小艺阅读助手，点击聊天，拖动移动'" :aria-expanded="opened"
     @pointerdown="dragStart" @pointermove="dragMove" @pointerup="dragEnd" @pointercancel="dragEnd" @click="toggle" @keydown.stop="petKey">
     <RobotRig :paused="motionPaused || !appearance.idleMotion || suspended || !appearance.visible" :listening="listening"
       :state="greeting||speaking?'answer':actionState"  :direction="swing" :idle="actionState==='idle'?idleAction:''" :style="docked ? undefined : {height:size.height+'px'}"/>
   </button>
   <div class="pet-mini-tools" :style="docked ? undefined : {left:Math.max(8,Math.min(position.x+(size.width-138)/2,viewport.w-146))+'px',top:(position.y+size.height)+'px'}">
     <button aria-label="小E外观设置" title="小E外观设置" :aria-expanded="settingsOpen" @click="settingsOpen=!settingsOpen"><Settings2 :size="15"/></button>
     <button v-if="!docked" role="slider" aria-label="调整小E大小" aria-valuemin="70" aria-valuemax="200" :aria-valuenow="Math.round(appearance.scale*100)" title="拖动缩放小E" @pointerdown="resizeStart" @pointermove="resizeMove" @pointerup="resizeEnd" @pointercancel="resizeEnd" @keydown.stop="resizeKey"><Maximize2 :size="15"/></button>
     <button aria-label="隐藏小E" title="隐藏小E" @click="hide"><EyeOff :size="15"/></button>
   </div>
 </div>
 <section v-if="settingsOpen" class="pet-settings" aria-label="小E外观设置" :style="docked ? undefined : {left:Math.max(8,Math.min(position.x,viewport.w-264))+'px',top:Math.max(8,Math.min(position.y-185,viewport.h-230))+'px'}" @keydown.esc.stop="settingsOpen=false"><strong>小E · 外观</strong><label>{{docked ? '桌面角色大小' : '角色大小'}} {{Math.round(appearance.scale*100)}}%<input aria-label="小E缩放比例" v-model.number="appearance.scale" type="range" min="0.7" max="2" step="0.01"/></label><label><input type="checkbox" v-model="appearance.idleMotion"/>随机小动作</label><button @click="resetAppearance"><RotateCcw :size="14"/>恢复默认大小</button><button @click="settingsOpen=false">完成</button></section>
 <section v-if="opened" class="pet-bubble" :style="docked ? undefined : bubble" role="dialog" aria-label="小 E 聊天" @keydown.esc.stop.prevent="close" @keydown.stop>
 <div class="pet-bubble-heading"><div><strong>小 E</strong><span v-if="profile.custom">{{profile.model}}</span></div><aside><button v-if="messages.length" :disabled="busy" @click="clearChat" aria-label="清空当前对话">清空</button><button aria-label="小 E 设置" :disabled="busy||scanning" @click="options=true"><Settings2 :size="16"/></button></aside><button aria-label="关闭聊天气泡" @click="close">×</button></div>
 <ChatOptions v-if="options" :profile="profile" @apply="applyProfile" @close="options=false"/><p class="pet-context">{{sectionTitle}} <button v-if="!account()" @click="close();emit('login')">登录 PLEX</button></p>
 <details v-if="readingMaterial" :open="readingMaterial.block_id==='upload'" class="pet-code-preview"><summary>{{readingMaterial.block_id==='upload'?'图片附件':'阅读选区'}}</summary><img v-if="readingMaterial.image" :src="readingMaterial.image" alt="选区预览" style="max-width:100%;max-height:160px"/><textarea v-if="readingMaterial.block_id==='upload'&&!profile.custom" aria-label="识别文字" placeholder="校对或补充图片文字" v-model="readingMaterial.text" maxlength="1700"/><pre v-else>{{readingMaterial.text}}</pre><pre>{{readingMaterial.latex}}</pre><button v-for="prompt in ['解释这里','讲解图示','推导公式','给个例子']" @click="draft=prompt">{{prompt}}</button><button @click="readingMaterial=null">移除选区</button></details><details v-if="contextPreview&&!readingMaterial" class="pet-code-preview"><summary>待发送：{{contextPreview.file}} · {{contextPreview.language}}</summary><p>{{contextPreview.source==='history'?'将发送历史版本。':'将发送当前代码。'}}</p><label><input type="checkbox" v-model="selectionOnly"/>仅发送选中片段</label><label><input type="checkbox" v-model="includeOutput"/>附带输出</label><label><input type="checkbox" v-model="includeErrors"/>附带错误</label><pre>{{selectionOnly?contextPreview.selection:contextPreview.code}}</pre><button @click="activeCodeProvider=null">移除代码上下文</button></details>
 <div ref="log" class="pet-messages" role="log" aria-label="小 E 对话记录" aria-live="polite"><ReadingPlan :section="sectionId"/><button v-if="chapter!=null" class="pet-walk" @click="tutor">带我走一遍　↗</button>
 <p v-if="activeRecall&&!messages.length">上次的难点　{{activeRecall.idea}}</p>
 <div v-if="localTask&&(!messages.length||error)" class="pet-welcome">
 <button :aria-pressed="proactive" @click="switchQuestions">主动提问 · {{proactive?'开':'关'}}</button>
 <button @click="hintStep=(hintStep+1)%3">{{['给我提示','看推导','收起提示'][hintStep]}}</button>
 <div v-if="proactive||hintStep||error"><small>教材提示</small>
 {{localTask.question}}<div v-if="attempt">你上次填了 {{attempt.value}}。{{attempt.passed?'能解释每一步吗？':'哪一步需要再检查？'}}</div>
 <div v-if="hintStep||error">{{localTask.hint}}。</div>
 <div v-if="hintStep===2">{{localTask.reason}}，答案为 {{localTask.answer}}。</div>
 </div></div><p v-if="!messages.length&&!localTask" class="pet-welcome">想从哪里开始？</p><article v-for="(m,i) in messages" :key="i" :class="m.role"><small>{{m.role==='user'?'你':m.source}}</small><small v-if="m.codeVersion&&contextPreview&&m.codeVersion!==contextPreview.version">针对历史版本，当前编辑内容已变化。</small><p>{{m.content}}</p><button v-if="m.role==='assistant'&&profile.voice!=='silent'" @click="readReply(m.content)">{{speaking===m.content?'停止朗读':'朗读'}}</button><a v-if="m.citation" :href="m.citation">回到教材 · {{m.sectionName}}</a><button v-if="m.role==='assistant'&&sectionId.startsWith('chapter_divide_and_conquer/')" @click="shareAnswer(m.content)">转为问答草稿（需确认发布）</button></article><article v-if="busy&&streamText" class="assistant"><small>小 E</small><p>{{streamText}} ▍</p></article><p v-else-if="busy" role="status">{{stageLabel||'正在等待 PLEX 回复…'}}</p></div>
 <p v-if="error" class="pet-error" role="alert">{{error}}</p><small v-if="speechHint">{{speechHint}}</small><div class="ask-row"><button v-show="!messages.length" v-for="q in ['讲解本页','举个例子','考考我']" :disabled="busy" @click="draft=q;input?.focus()">{{q}}</button><button v-if="sectionId!=='library'" @click="frame">框选</button></div><div class="pet-compose"><label class="pet-label" for="pet-message">发消息给小 E</label><textarea id="pet-message" ref="input" v-model="draft" maxlength="4000" placeholder="输入问题…" @keydown.enter.exact="e=>{if(!e.isComposing){e.preventDefault();send()}}" @keydown.ctrl.enter.prevent="send" @keydown.meta.enter.prevent="send"/><p v-if="partial" class="pet-partial">识别中：{{partial}}</p><p v-if="voiceStatus" class="pet-voice-status" role="status">{{voiceStatus}}</p><meter v-if="listening" :value="volume" min="0" max="0.3" aria-label="语音输入音量"/><div class="pet-actions"><input type="file" ref="upload" hidden accept="image/png,image/jpeg,image/webp" @change="attach"/><button :disabled="busy||scanning" @click="upload?.click()">{{scanning?'处理中…':'上传图片'}}</button><button :disabled="busy" @click="dictate">{{listening?'停止录音':'语音输入'}}</button><button v-if="busy" @click="cancel">停止等待</button><button :disabled="busy||scanning||!draft.trim()" @click="send">{{error&&lastTurn?'重试':'发送'}}</button></div></div>
 </section></div></template>
<style>
.pet-anchor{position:fixed;z-index:690}.pet-mini-tools{pointer-events:none;position:fixed;width:138px;display:flex;justify-content:center;gap:3px;opacity:0;transition:opacity .2s}@media(hover:hover){.pet-anchor:hover .pet-mini-tools{opacity:1;pointer-events:auto}}
.pet-anchor.tools-open .pet-mini-tools,.pet-anchor:has(:focus-visible) .pet-mini-tools{opacity:1;pointer-events:auto}
.pet-mini-tools button{display:grid;place-items:center;min-width:44px;min-height:44px;border-radius:50%;border:1px solid #5c94ad;background:#0b2337;color:#c2ebf6;cursor:pointer;touch-action:none}.pet-settings{position:fixed;z-index:710;width:250px;padding:14px;border:1px solid #75c6d6;background:#0f2539;color:#e2f4fc;border-radius:14px;box-shadow:0 12px 35px #0008;font:12px sans-serif}.pet-settings label{display:block;margin:13px 0}.pet-settings input[type=range]{width:100%;accent-color:#79dfe7}.pet-settings button{padding:8px;border:1px solid #5793ac;background:#183b53;color:#ecfaff;border-radius:6px;margin-right:7px;cursor:pointer}.pet-settings svg{vertical-align:middle;margin-right:5px}
.ebook-pet .pet-anchor .pet-character,
.ebook-pet .pet-anchor .pet-character:is(:hover,:focus,:active) {
  display: block;
  position: relative;
  appearance: none;
  -webkit-tap-highlight-color: transparent;
  padding: 0;
  margin: 0;
  border: 0;
  border-radius: 0;
  background: transparent;
  box-shadow: none;
  outline: none;
  touch-action: none;
  user-select: none;
  cursor: grab;
}
.ebook-pet .pet-anchor .pet-character:active {cursor:grabbing}
.ebook-pet .pet-character:focus-visible .handbook-robot {
  filter: drop-shadow(1px 0 1px #fff) drop-shadow(-1px 0 1px #fff) drop-shadow(0 0 3px #426aff);
}
.pet-bubble{position:fixed;z-index:700;width:min(380px,calc(100vw - 16px));max-height:calc(100dvh - 16px);height:520px;display:flex;flex-direction:column;background:#10283b;color:#e7f6fc;border:2px solid #73c7dd;border-radius:18px;box-shadow:0 16px 70px #0009;overflow:hidden}.pet-bubble .pet-bubble-heading{display:flex;align-items:center;justify-content:space-between;padding:12px 16px;background:#194158}.pet-bubble .pet-bubble-heading div{display:flex;flex-direction:column;gap:3px}.pet-bubble .pet-bubble-heading small,.pet-bubble .pet-bubble-heading span{font-size:11px;color:#b7dce9}.ebook-pet .pet-bubble button{transition:none;font:inherit;font-size:12px;padding:7px 12px;color:#e9f9ff;background:#1b455c;border:1px solid #78a9be;border-radius:7px}.pet-bubble .pet-bubble-heading>button{font-size:20px;line-height:1}.pet-context{font-size:11px;margin:8px 14px;color:#c2d8e3}.pet-messages{overflow:auto;overscroll-behavior:contain;min-height:72px;flex:1;padding:6px 14px}.pet-welcome{font-size:13px;line-height:1.8}.pet-welcome small{display:block;color:#b0ccd8;font-size:11px;margin-top:8px}.pet-messages article{border-radius:9px;background:#173c51;padding:9px 12px;margin:8px 14px 8px 0}.pet-messages article.user{background:#245164;margin:8px 0 8px 20px}.pet-messages article small{font-size:10px;color:#9fe5f1}.pet-messages article p{font-size:13px;line-height:1.7;white-space:pre-wrap;overflow-wrap:anywhere;margin:4px 0}.pet-compose{padding:10px 14px;border-top:1px solid #365c71;overflow:auto;flex-shrink:0;max-height:50%}.pet-label{display:block;font-size:11px;margin-bottom:5px}.pet-compose textarea{width:100%;min-height:64px;max-height:140px;resize:vertical;border:1px solid #6b98ac;border-radius:7px;background:#0b1e2f;color:#effaff;font:inherit;font-size:13px;padding:9px}.pet-actions{display:flex;gap:8px;justify-content:space-between;margin:8px 0}.ebook-pet .pet-bubble .pet-actions button:last-child,.ebook-pet .pet-bubble .pet-actions button:last-child:hover{background:#96e1ee;color:#092333;font-weight:700}.pet-bubble button:disabled{opacity:.5}.pet-compose>small,.pet-partial,.pet-voice-status{font-size:10px;color:#bed5e0;margin:5px 0}.pet-error{font-size:12px;line-height:1.5;color:#ffca9f;padding:8px 14px;margin:0;max-height:92px;overflow:auto}.ebook-pet :focus-visible{outline:3px solid #ffe48f;outline-offset:2px}.pet-code-preview{padding:6px 14px;font-size:11px;max-height:40%;overflow:auto;flex-shrink:0}.pet-code-preview pre{max-height:150px;overflow:auto;white-space:pre;font-size:10px}.pet-code-preview label{display:block;margin:5px 0}
</style>

<style>
.ebook-pet .pet-bubble{background:#0c1e37;color:#f3f5fb;border:1px solid #63758d;border-radius:13px;line-height:1.55;font-size:16px}
.ebook-pet .pet-bubble-heading{background:#0f2441;min-height:46px;padding:8px 14px}
.ebook-pet .pet-bubble :is(button,small,.pet-context,.pet-messages small,.pet-partial,.pet-error,.pet-bubble-heading span){font-size:14px;line-height:1.4}
.ebook-pet .pet-bubble button{border-color:#7389aa70;padding:6px 9px;background:#183252}
.ebook-pet .pet-bubble button:hover{background:#284a70}
.ebook-pet .pet-messages article{background:transparent;margin:0 0 12px;padding:6px 0}
.ebook-pet .pet-messages article.user{background:#243e60;margin:10px 0 10px 28px;padding:8px 14px}
.ebook-pet .pet-bubble :is(.pet-welcome,.pet-messages article p,textarea,.reading-plan){font-size:16px}
.ebook-pet .pet-bubble .pet-walk{background:none;color:#f9d798}
.ebook-pet .pet-label{position:absolute;width:1px;height:1px;clip-path:inset(50%);overflow:hidden}
.ebook-pet .pet-actions{flex-wrap:wrap;gap:5px;margin-bottom:0}
.ebook-pet .pet-compose{padding:8px 12px}
.ebook-pet .pet-bubble .ask-row{display:flex;gap:5px;padding:4px 12px;flex-wrap:wrap}
.ebook-pet .pet-bubble .pet-compose textarea{min-height:56px}
.ebook-pet .pet-bubble .pet-context{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex-shrink:0}
</style>
