<script setup lang="ts">
import {ref,computed,onMounted,onBeforeUnmount,nextTick,watch,shallowRef} from 'vue';
import {Settings2,Maximize2,EyeOff,RotateCcw,Gamepad2,Orbit,Footprints,Mountain,Sparkles} from 'lucide-vue-next';
import {Armchair} from 'lucide-vue-next'
import {usePetLife} from './pet-life'
import PetPuzzle from './PetPuzzle.vue'
import PetQuestion from './PetQuestion.vue'
import {onPreview} from './paper/reel-demo'
import {excursion,perchPath,fit,showPath,type PilotCue,type Point} from './pet-path'
import {bookRect,findTopic,topicVisible,type PetVisit} from './pet-visit'
import ChatOptions from './ChatOptions.vue'
import {setLabProfile} from './voyage/profile'
import {personalChat,loadPicture,type Profile} from './personal-chat'
import {usePetMotion} from './pet-motion'
import {fromSection,missions} from './voyage/catalog'
import {lastStep} from './fieldbook/tutoring'
import {launch,remember,recollections} from './fieldbook/hub'
import {petHost} from './pet-host';
import {petAppearance,clampPet,nextIdle} from './space-model';
import {readingMaterial,startFrame,offerQa} from './reading-context';
import RobotRig from "./HandbookRobot.vue";
import {starValues} from './binary-values'
import {startStarCue,finishStarCue} from './binary-spreads'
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
const hintStep=ref(0),proactive=ref(false)
const attempt=computed(()=>lastPrediction.value?.id===props.sectionId?lastPrediction.value:undefined)
watch(()=>props.sectionId,()=>{hintStep.value=0})
onMounted(async()=>{proactive.value=!await getLearning('prompt:disabled',false).catch(()=>false)})
function syncQuestions(e:Event){proactive.value=!(e as CustomEvent).detail}
onMounted(()=>window.addEventListener('plex-prompt-setting',syncQuestions))
onBeforeUnmount(()=>window.removeEventListener('plex-prompt-setting',syncQuestions))
function switchQuestions(){
 proactive.value=!proactive.value
 window.dispatchEvent(new CustomEvent('plex-prompt-setting',{detail:!proactive.value}))
 void putLearning('prompt:disabled',!proactive.value).catch(()=>{error.value='本次偏好仅临时生效。'})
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
  (viewport.value.w < 960 || viewport.value.h < 540 ||
    ((viewport.value.w < 1120 || viewport.value.h < 712) &&
      typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches)));
function clearIdle(){clearTimeout(idleTimer);clearTimeout(idleEnd);idleAction.value='';}
function scheduleIdle(){clearIdle();if(!ready.value||reduced.value||motionPaused.value||props.suspended||!appearance.value.visible||!appearance.value.idleMotion||busy.value||held.value||opened.value)return;idleTimer=setTimeout(()=>{idleAction.value=lastIdle!=='nap'&&Math.random()<.33?'nap':nextIdle(lastIdle,Math.random());lastIdle=idleAction.value;idleEnd=setTimeout(scheduleIdle,3200);},10000+Math.random()*15000);}
function motionChange(){reduced.value=motionQuery.matches;if(reduced.value)resetTrip();scheduleIdle();}
async function saveAppearance(){clearTimeout(prefTimer);if(!ready.value||!appearanceDirty)return;const saved={...appearance.value};try{await putLearning('pet:appearance',saved);if(JSON.stringify(saved)===JSON.stringify(appearance.value))appearanceDirty=false;}catch{error.value='小E外观保存失败，请重试。';}}
function show(){appearance.value.visible=true;settingsOpen.value=false;clamp();scheduleIdle();}
watch([ready,()=>appearance.value.visible],([initialized,visible])=>{
 petHost.ready=initialized;
 petHost.visible=initialized&&visible;
},{immediate:true,flush:'sync'});
watch(()=>appearance.value.idleMotion,v=>petHost.allowMotion=v,{immediate:true})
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
 ()=>reduced.value,(persist)=>{
  landing.value=true;clearTimeout(landingTimer);landingTimer=setTimeout(()=>landing.value=false,550)
  if(persist)void putLearning('pet:position',position.value).catch(()=>error.value='位置保存失败')
 },()=>profile.value)
const {gait,direction,greeting,falling}=motion
const initialRelay=ref(false),puzzle=ref(false),visit=shallowRef<PetVisit>(),verdict=ref<boolean>()
const reading=computed(()=>props.sectionId!=='library')
// On the opening spread, use the visible stars instead of an unrelated sample array.
const visitQuiz=computed(()=>{
  if(visit.value && props.sectionId==='chapter_searching/binary_search' &&
    document.querySelector('.book-leaf[aria-hidden="false"] .bs-choose')){
    const mid=Math.floor((starValues.length-1)/2)
    const value=starValues[mid]
    return {
      question:'要找星标 11。第一次看到 '+value+' 时，能一次排除几颗星？',
      answer:mid+1,
      hint:'数数 '+value+' 左边的星，别忘了 '+value+' 自己',
      reason:starValues.slice(0,mid+1).join('、')+' 都比 11 小',
    }
  }
  return localTask.value
})
const question=computed(()=>visitQuiz.value?.question ||
  (chapter.value!=null && missions[chapter.value]?.section===props.sectionId ? missions[chapter.value].question : '') ||
  '读到「'+(visit.value?.title||props.sectionTitle)+'」，你能举一个生活里的例子吗？')
const questionPosition=computed(()=>{
  if(docked.value)return {right:'12px',bottom:'90px'}
  const {x,y}=position.value,{width,height}=size.value
  const side=x+width*.5<viewport.value.w/2
  const edge=visit.value?.point.x
  const space=edge&&side===(edge<viewport.value.w/2)?(side?edge:viewport.value.w-edge):300
  const cardWidth=fit(space-22,170,274)
  const left=side?fit(x+width*.5-cardWidth/2,10,space-cardWidth-10):
    fit(x+width*.5-cardWidth/2,Math.min(viewport.value.w-space+10,viewport.value.w-cardWidth-10),viewport.value.w-cardWidth-10)
  const above=y>=viewport.value.h-y-height
  return {width:cardWidth+'px',left:left+'px',top:above?undefined:(y+height+2)+'px',
    bottom:above?(viewport.value.h-y+3)+'px':undefined,
    maxHeight:Math.max(115,above?y-16:viewport.value.h-y-height-16)+'px'}
})
const tripBounds=()=>({left:8,top:Math.min(floor(),reading.value?72:16),right:innerWidth-size.value.width-12,bottom:floor()})
let home:Point|undefined,inspection=0,relaxUntil=0,visitUntil=0,nextMove=0,previousWalk=false
const seated=ref(false), seatSide=ref(1), seatScale=ref(1)
const seatMargin=ref(false)
let seatTimer=0,tripCount=0
function sitOnBook(){
  settingsOpen.value=false
  clearIdle()
  resetTrip()
  motion.cancel()
  const book=bookRect(), width=size.value.width, height=size.value.height
  if(!book||reduced.value||docked.value)return false
  const blocked=[]
  // Reserve a small stretch of the actual top edge, clear of the reader tools.
  for(const el of document.querySelectorAll<HTMLElement>('.reader-toolbar :is(button,a),.section-heading :is(button,input),.pilot-tab,.paper-bar')){
    const r=el.getBoundingClientRect()
    if(r.width&&r.height&&r.top<book.top&&r.bottom>0)blocked.push(r)
  }
  const route=perchPath(position.value,tripBounds(),book,width,height,blocked)
  if(!route)return false
  hasPosition=true;home={...position.value}
  seatScale.value=route.scale;seatSide.value=route.side
  seatMargin.value=route.seat.x+width/2<book.left+book.width*.31
  const section=props.sectionId
  motion.move(route.legs,route.bounds,()=>{
    if(props.sectionId!==section||!bookRect()){resetTrip();return}
    seated.value=true
    seatTimer=window.setTimeout(()=>{
      const destination=home
      if(!seated.value||!destination)return
      seated.value=false
      motion.move([{gait:'fly',to:destination,duration:1250,arc:26}],route.bounds,()=>{
        resetTrip();scheduleIdle()
      })
    },10000)
  })
  return true
}
const seen=new Set<string>()
let stars:ReturnType<typeof startStarCue>
onPreview('search',n=>{
 if(n===1&&stars){stars.advance();dismissVisit()}
 if(n===2)finishStarCue()
},()=>{})
function answerVisit(passed:boolean) {
  verdict.value=passed
  if (passed) stars?.advance()
}
function resetTrip(restore=true){
  clearTimeout(seatTimer);seated.value=false;seatMargin.value=false;seatScale.value=1
  clearLife()
  stars?.release()
  stars=undefined
  if(gait.value)motion.cancel()
  if(home&&restore)position.value=home
  home=undefined
  visit.value=undefined
  verdict.value=undefined
  clearInterval(inspection)
  relaxUntil=performance.now()+12000
}
function dismissVisit(){
  const start=home
  resetTrip(false)
  if(!start||docked.value)return
  if(reduced.value||!appearance.value.idleMotion){position.value=start;return}
  home=start
  motion.move([{gait:'fly',to:start,duration:1120,arc:38}],tripBounds(),()=>{home=undefined})
}
function talkAbout(text:string){
  resetTrip()
  discuss(new CustomEvent('discuss',{detail:text}))
}
function startPuzzle(relay=false){
  initialRelay.value=relay
  resetTrip()
  settingsOpen.value=false
  close()
  puzzle.value=true
}
function toggleSettings(){
  if(opened.value)close()
  settingsOpen.value=!settingsOpen.value
}
function finishPuzzle(){
  puzzle.value=false
  nextTick(()=>pet.value?.focus({preventScroll:true}))
}
function travel(kind:'walk'|'climb'|'fly'|'visit',manual=true,pilot?:'sequence'|'visit'){
  const topic=kind==='visit'?findTopic(props.sectionId):undefined
  if(kind==='visit'&&!manual&&!topic)return
  settingsOpen.value=false
  clearIdle()
  resetTrip()
  motion.cancel()
  if(!docked.value)hasPosition=true
  home={...position.value}
  const section=props.sectionId, b=tripBounds()
  const book=bookRect()
  const path=excursion(kind,home,b,size.value.width,size.value.height,book,topic?.point)
  const legs=pilot==='sequence'?showPath('sequence',home,b,path.at(-1)?.to,book,size.value.width):path
  function arrive(){
    if(kind!=='visit'){home=undefined;scheduleIdle();return}
    if(section!==props.sectionId || (topic&&!topicVisible(topic))){resetTrip();return}
    const anchor=topic??{node:pet.value!,title:props.sectionTitle,point:{x:0,y:0}}
    if(pilot)stars=startStarCue()
    seen.add(section)
    visit.value=anchor
    visitUntil=performance.now()+75000
    const end=performance.now()+22000
    inspection=window.setInterval(()=>{
      if(topic&&!topicVisible(topic)){resetTrip();return}
      if(!pilot&&performance.now()>end&&!document.querySelector('.pet-question:is(:hover,:focus-within)'))dismissVisit()
    },300)
  }
  if(docked.value||reduced.value)arrive()
  else motion.move(legs,b,arrive)
}
function wander(){
  const now=performance.now()
  if(seated.value||now<relaxUntil||now<nextMove||!ready.value||docked.value||props.suspended||motionPaused.value||
    held.value||opened.value||settingsOpen.value||puzzle.value||busy.value||!appearance.value.visible||
    !appearance.value.idleMotion||reduced.value||gait.value||greeting.value||falling.value||visit.value||
    document.hidden||!document.hasFocus()||!getSelection()?.isCollapsed||
    document.activeElement?.matches('input,textarea,[contenteditable=true]')||
    document.querySelector('.pilot-room,.ebook-pet :hover,.blackboard,.content-dialog,.navigation-dialog,.quickpad,.paper-spread,.book-holder.loading,dialog[open],[aria-modal=true],.in-projection,.book-prompt,.guest-import,.panel-index[open]'))return
  if(proactive.value&&reading.value&&now>=visitUntil&&!seen.has(props.sectionId)&&findTopic(props.sectionId)){
    travel('visit',false)
  }else{
    if(reading.value&&++tripCount%4===2&&sitOnBook()){nextMove=now+25000;return}
    const kind=previousWalk?(reading.value&&Math.random()<.6?'climb':'fly'):'walk'
    previousWalk=!previousWalk
    travel(kind,false)
  }
  nextMove=now+18000+Math.random()*9000
}
let stroll=0
onMounted(()=>{
  relaxUntil=performance.now()+12000
  stroll=window.setInterval(wander,2400)
  window.addEventListener('resize',resetAfterResize)
})
function resetAfterResize(){resetTrip();clamp()}
onBeforeUnmount(()=>{clearTimeout(seatTimer);stars?.release();clearInterval(stroll);clearInterval(inspection);window.removeEventListener('resize',resetAfterResize)})
watch([()=>props.sectionId,()=>props.suspended,()=>props.bottomInset,()=>appearance.value.scale,
  ()=>appearance.value.visible,()=>appearance.value.idleMotion,motionPaused,opened,settingsOpen],()=>{
  resetTrip()
  if(props.suspended||!appearance.value.visible){puzzle.value=false;settingsOpen.value=false}
},{flush:'sync'})
watch(proactive,enabled=>{if(!enabled)resetTrip()})
function summon(){
 resetTrip()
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
const {assist,gaze,voiceLevel,reaction,side,words,clear:clearLife}=usePetLife({
  enabled:()=>ready.value&&appearance.value.visible&&!props.suspended&&!motionPaused.value&&
    !opened.value&&!puzzle.value&&!settingsOpen.value&&!visit.value&&!held.value&&!gait.value&&
    !falling.value&&!reduced.value&&appearance.value.idleMotion,
  canLook:()=>ready.value&&!docked.value&&appearance.value.visible&&!props.suspended&&
    !opened.value&&!held.value&&!motionPaused.value&&appearance.value.idleMotion&&!reduced.value,
  center:()=>({x:position.value.x+size.value.width*.5,y:position.value.y+size.value.height*.43}),
  perched:()=>seated.value,section:()=>props.sectionId,
  awake:()=>{if(idleAction.value==='nap')scheduleIdle()},
})
const actionState=computed(()=>held.value?'grabbed':gait.value||(falling.value?'falling':
 seated.value?(reaction.value==='hop'?'hop':'seated'):
 visit.value?(verdict.value===true?'celebrate':verdict.value===false?'thinking':'answer'):
 landing.value?'landing':busy.value?'thinking':failurePose.value?'error':answer.value?'answer':
 reaction.value||(idleAction.value==='nap'?'nap':'idle')))
const displaySide=computed(()=>gait.value?direction.value:seated.value?seatSide.value:held.value?(swing.value<0?-1:1):side.value)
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
function dragStart(e:PointerEvent){if(e.button!==0)return;const wasSeated=seated.value;resetTrip(false);if(wasSeated)clamp();motion.cancel();moved=false;if(docked.value)return;clearIdle();held.value=true;dragging={x:e.clientX,y:e.clientY,px:position.value.x,py:position.value.y};(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);}
function dragMove(e:PointerEvent){if(!dragging)return;const dx=e.clientX-dragging.x,dy=e.clientY-dragging.y;if(Math.hypot(dx,dy)>5)moved=true;if(!moved)return;hasPosition=true;swing.value=Math.max(-25,Math.min(25,dx/3));position.value={x:dragging.px+dx,y:dragging.py+dy};clamp();}
function dragEnd(e:PointerEvent){if(!dragging)return;held.value=false;landing.value=false;dragging=undefined;const target=e.currentTarget as HTMLElement;if(target.hasPointerCapture(e.pointerId))target.releasePointerCapture(e.pointerId);if(moved)motion.fall();}
function toggle(){clearIdle();if(moved){moved=false;return;}motion.cancel();settingsOpen.value=false;opened.value=!opened.value;emit('open',opened.value);if(opened.value)nextTick(()=>input.value?.focus({preventScroll:true}));else{stopSpeech();cancel();pet.value?.focus({preventScroll:true});}}
function close(){options.value=false;motion.cancel();if(opened.value){opened.value=false;emit('open',false);stopSpeech();cancel();pet.value?.focus({preventScroll:true});}}
function petKey(e:KeyboardEvent){if(e.key==='Escape'){dismissVisit();return}if(docked.value)return;if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();resetTrip(false);motion.cancel();hasPosition=true;position.value.x+=e.key==='ArrowLeft'?-16:e.key==='ArrowRight'?16:0;position.value.y+=e.key==='ArrowUp'?-16:e.key==='ArrowDown'?16:0;clamp();void putLearning('pet:position',position.value).catch(()=>{});}}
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
// Only the entitled console receives a reference to this method. The same
// motion controller, lesson question and games are used in normal reading.
async function perform(cue:PilotCue, signal:AbortSignal){
 if(signal.aborted)return
 if(busy.value||scanning.value)throw Error('小 E 正在回复，请稍后再试。')
 resetTrip()
 close()
 settingsOpen.value=false
 if(cue==='lights'||cue==='relay'){
   startPuzzle(cue==='relay')
   return
 }
 const asks=cue==='sequence'||cue==='visit'
 const still=reduced.value||docked.value
 if(still&&!asks)throw Error(reduced.value?'系统已开启减少动态效果，可直接演示提问和小游戏。':'窗口较小，小 E 已停靠。放大窗口后可演示动作。')
 show()
 await nextTick()
 // Let the panel disappear and the live book settle before the first step.
 const limit=performance.now()+1800
 while(!still && pet.value?.querySelector('[data-renderer="portrait"]') && performance.now()<limit && !signal.aborted){
   await new Promise(resolve=>setTimeout(resolve,60))
 }
 await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))
 if(signal.aborted || disposed)return
 if(props.suspended || !ready.value)throw Error('小 E 暂时无法出现，请关闭其他工具后重试。')
 if(!still){
   hasPosition=true
   const b=tripBounds()
   position.value={x:b.right,y:b.bottom}
   if(cue==='sit'){if(!sitOnBook())throw Error('书页上方没有足够空间，请稍微放大窗口。');return}
   if(cue==='walk'||cue==='run'){
     clearIdle()
     motion.move(showPath(cue,position.value,b),b,scheduleIdle)
     return
   }
   if(cue==='drop'){
     position.value={x:b.right,y:b.top}
     motion.fall(false)
     return
   }
 }
 if(asks)travel('visit',true,cue)
 else if(cue==='climb'||cue==='fly')travel(cue)
}
defineExpose({open:summon,perform});
</script>
<template><div v-show="ready&&!suspended&&appearance.visible" class="ebook-pet" :class="{'motion-paused':motionPaused,docked}" :inert="suspended">
 <div class="pet-anchor" :class="{'tools-open':opened || settingsOpen,walking:gait==='walk'||gait==='run',falling,peeking:!!greeting,visiting:!!visit}" :data-escort="!!assist || undefined" :data-gait="gait" :data-perched="seated || undefined" :data-seat-gap="(seated||gait==='pull')&&seatMargin||undefined" :data-gesture="actionState" :style="docked ? undefined : {left:position.x+'px',top:position.y+'px',width:size.width+'px',...assist}">
   <span v-if="words&&!assist&&!greeting&&!docked&&!seated&&!gait&&!held&&!opened&&!visit" class="pet-whisper" :class="{below:position.y<85}" aria-hidden="true">{{words}}</span>
   <div class="hello-signal" v-if="greeting" role="status">{{greeting}}</div>
   <button ref="pet" type="button" class="pet-character" :style="docked ? undefined : {width:size.width+'px',height:size.height+'px'}"
     :aria-label="docked ? '小艺阅读助手，点击聊天' : '小艺阅读助手，点击聊天，拖动移动'" :aria-expanded="opened"
     @pointerdown="dragStart" @pointermove="dragMove" @pointerup="dragEnd" @pointercancel="dragEnd" @click="toggle" @keydown.stop="petKey">
     <RobotRig :paused="motionPaused || (!appearance.idleMotion&&!gait&&!seated&&!held&&!falling&&!landing) || suspended || !appearance.visible || puzzle" :listening="listening"
       :state="greeting||speaking?'answer':actionState" :direction="assist?1:displaySide" :gaze="gaze" :level="listening?volume:voiceLevel" :idle="actionState==='idle'?idleAction:''" :style="docked ? undefined : {height:size.height+'px',scale:seatScale,transformOrigin:'50% 77%'}"/>
   </button>
   <div class="pet-mini-tools" v-show="!assist&&!visit&&!gait&&!seated&&!settingsOpen&&!opened" :style="docked ? undefined : {left:fit(position.x+(size.width-188)/2,8,viewport.w-196)+'px',top:(position.y+size.height)+'px'}">
     <button aria-label="小E外观设置" title="小 E · 动作与外观" :aria-expanded="settingsOpen" @click="toggleSettings"><Orbit :size="19"/></button>
     <button aria-label="益智游戏" title="益智游戏" :disabled="busy||scanning" @click="startPuzzle()"><Gamepad2 :size="19"/></button>
     <button v-if="!docked" role="slider" aria-label="调整小E大小" aria-valuemin="70" aria-valuemax="200" :aria-valuenow="Math.round(appearance.scale*100)" title="拖动缩放小E" @pointerdown="resizeStart" @pointermove="resizeMove" @pointerup="resizeEnd" @pointercancel="resizeEnd" @keydown.stop="resizeKey"><Maximize2 :size="15"/></button>
     <button aria-label="隐藏小E" title="隐藏小E" @click="hide"><EyeOff :size="15"/></button>
   </div>
 </div>
 <PetPuzzle v-if="puzzle" :initial-relay="initialRelay" @close="finishPuzzle"/>
 <PetQuestion v-if="visit" :style="questionPosition" :topic="visit.title||sectionTitle" :quiz="visitQuiz" :question="question"
   @dismiss="dismissVisit" @discuss="talkAbout" @answer="answerVisit"/>
 <section v-if="settingsOpen" class="pet-settings" aria-label="小E外观设置" :style="docked ? undefined : {left:fit(position.x>=312?position.x-301:position.x+size.width+12,8,viewport.w-298)+'px',top:fit(position.y-100,8,viewport.h-328)+'px'}" @keydown.esc.stop="settingsOpen=false">
   <header><strong>小 E</strong><button @click="settingsOpen=false">完成</button></header>
   <div class="pet-trips">
     <button v-if="!docked&&!reduced" @click="travel('walk')"><Footprints :size="19"/>散步</button>
     <button v-if="!docked&&!reduced" @click="travel('fly')"><Orbit :size="19"/>飞一圈</button>
     <button v-if="!docked&&!reduced&&reading" @click="travel('climb')"><Mountain :size="19"/>爬上书页</button>
   </div>
   <div class="pet-trips">
     <button v-if="!docked&&!reduced&&reading" @click="sitOnBook"><Armchair :size="18"/>坐书沿</button>
     <button v-if="reading" @click="travel('visit')"><Sparkles :size="18"/>考考我</button>
     <button @click="startPuzzle()"><Gamepad2 :size="18"/>益智游戏</button>
   </div>
   <label>{{docked ? '桌面角色大小' : '角色大小'}} {{Math.round(appearance.scale*100)}}%
     <input aria-label="小E缩放比例" v-model.number="appearance.scale" type="range" min="0.7" max="2" step="0.01"/>
   </label>
   <footer><label><input type="checkbox" v-model="appearance.idleMotion"/>自由活动</label>
     <label><input type="checkbox" :checked="proactive" @change="switchQuestions"/>主动提问</label>
     <button aria-label="恢复默认大小" title="恢复默认大小" @click="resetAppearance"><RotateCcw :size="15"/></button>
   </footer>
 </section>
 <section v-if="opened" class="pet-bubble" :style="docked ? undefined : bubble" role="dialog" aria-label="小 E 聊天" @keydown.esc.stop.prevent="close" @keydown.stop>
 <div class="pet-bubble-heading"><div><strong>小 E</strong><span v-if="profile.custom">{{profile.model}}</span></div><aside><button aria-label="小 E 动作" title="小 E 动作" :disabled="busy||scanning" @click="toggleSettings"><Orbit :size="18"/></button><button aria-label="与小 E 玩益智游戏" title="益智游戏" :disabled="busy||scanning" @click="startPuzzle()"><Gamepad2 :size="18"/></button><button v-if="messages.length" :disabled="busy" @click="clearChat" aria-label="清空当前对话">清空</button><button aria-label="小 E 设置" :disabled="busy||scanning" @click="options=true"><Settings2 :size="16"/></button></aside><button aria-label="关闭聊天气泡" @click="close">×</button></div>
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
.ebook-pet:not(.docked) .pet-mini-tools{width:188px;gap:4px}
body:has(.ebook-pet:not([inert])) .reader .field-sheet.bs-sky-right::after{background-image:none}
.ebook-pet .pet-mini-tools button{border:1px solid #8fcbff66;background:#0a203cf5;box-shadow:inset 0 2px 6px #5489bc29,0 4px 12px #020b2380}
.ebook-pet .pet-mini-tools button:hover{background:#193e72;color:white}
.ebook-pet .pet-settings{box-sizing:border-box;width:min(290px,100vw - 16px);max-height:calc(100dvh - 16px);overflow:auto;padding:14px 17px;background:radial-gradient(ellipse at top right,#15437b,#081930 80%);border:1px solid #8fcaff70;border-radius:20px;font:500 14px/1.5 'Noto Sans SC',sans-serif;box-shadow:0 16px 50px #0007}
.ebook-pet .pet-settings :is(header,footer,.pet-trips){display:flex;align-items:center;gap:6px;justify-content:space-between}
.ebook-pet .pet-settings header{margin-bottom:12px;font-size:20px}
.ebook-pet .pet-settings .pet-trips{margin-top:6px}
.ebook-pet .pet-settings .pet-trips button{flex:1;flex-direction:column;gap:4px;padding:9px 2px}
.ebook-pet .pet-settings button{display:flex;align-items:center;justify-content:center;border-radius:12px;padding:6px 10px;background:#20446aaa;border-color:#77beff54;font:500 14px/1.55 'Noto Sans SC',sans-serif;margin:0}
.ebook-pet .pet-settings button:hover{background:#265989}
.ebook-pet .pet-settings svg{margin:0;color:#a5e8ff}
.ebook-pet .pet-settings input{accent-color:#84eaff;vertical-align:middle;cursor:pointer}
.ebook-pet .pet-settings input[type=checkbox]{margin-right:5px}
.ebook-pet .pet-settings input[type=range]{margin:9px 0 0}
.ebook-pet .pet-settings footer label{margin:0;cursor:pointer}
.ebook-pet .pet-bubble-heading>div{min-width:0}
.ebook-pet .pet-bubble-heading span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ebook-pet .pet-bubble-heading aside{flex-shrink:0}
@media(prefers-reduced-motion:no-preference) {
  .pet-anchor[data-gait=fly] .pet-character::after{content:'';position:absolute;top:83%;left:32%;width:36%;height:31%;pointer-events:none;border-radius:50%;background:radial-gradient(ellipse at 50% 0%,#d4ffff 2%,#51dcff96 23%,transparent 71%);filter:blur(2px);animation:pet-jet .16s infinite alternate}
  .pet-anchor[data-gait=climb] .pet-character{animation:pet-reach .62s ease-in-out infinite}
  .pet-anchor.visiting .pet-character{animation:pet-look .56s ease-out}
}
@keyframes pet-jet{to{transform:scale(.8,1.2);opacity:.7}}
@keyframes pet-reach{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(4deg)}}
@keyframes pet-look{35%{transform:translateY(-6px) rotate(7deg)}70%{transform:rotate(-3deg)}}
</style>
<style>
@media(min-width:960px){
  body:has(.pet-anchor[data-seat-gap=true]) .reader .section-heading>span{margin-inline-start:clamp(110px,13vw,220px)}
}
.pet-anchor[data-escort=true] *{pointer-events:none!important}
.pet-anchor[data-perched=true] .handbook-robot{filter:drop-shadow(0 2px 2px #070a2175)}
.pet-whisper {position:absolute;left:50%;bottom:98%;transform:translateX(-50%);white-space:nowrap;border:1px solid #ffdb8cb8;border-radius:1em 1em 1em .26em;background:#102747;color:#fce4b4;font:600 16px/1.25 'Noto Sans SC',sans-serif;box-shadow:0 4px 18px #03102666;padding:.4em .68em;pointer-events:none}
.pet-whisper.below {bottom:auto;top:100%}
@media (prefers-reduced-motion:no-preference){
  .pet-anchor .handbook-robot{transition:scale .32s ease}
  .pet-anchor[data-gesture=landing] .handbook-robot{animation:e-settle .54s ease-out}
  .pet-anchor[data-gesture=hop] .handbook-robot,.pet-anchor[data-gesture=celebrate] .handbook-robot{animation:e-bounce .76s ease-in-out}
  .pet-anchor[data-gesture=nap] .handbook-robot{animation:e-rest 3.3s ease-in-out infinite alternate}
  .pet-anchor[data-gesture=nap] .pet-character:after{content:"z z";position:absolute;top:0;right:2%;font:italic bold 16px Georgia,serif;letter-spacing:.1em;color:#a8eeff;text-shadow:0 1px 6px #071932;animation:e-zzz 1.7s ease-in-out infinite}
}
@keyframes e-settle{0%,100%{transform:none}28%{transform:translateY(6%) scale(1.035,.9)}64%{transform:translateY(-2%) rotate(3deg)}}
@keyframes e-bounce{0%,100%{transform:none}15%{transform:translateY(4%)}47%{transform:translateY(-17%) rotate(-4deg)}86%{transform:translateY(2%)}}
@keyframes e-rest{to{transform:translateY(4%) rotate(4deg)}}
@keyframes e-zzz{0%,100%{opacity:0}30%{opacity:1}100%{transform:translate(7px,-12px) scale(1.16)}}
</style>
