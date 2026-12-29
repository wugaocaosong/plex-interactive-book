<script setup lang="ts">
import {Plus,SlidersHorizontal,Pencil,Eraser,MousePointer2,Type,RectangleHorizontal,Circle,MoveUpRight,Undo2,Redo2,Trash2,ImagePlus,Download} from "lucide-vue-next";
import {ref,computed,onMounted,onBeforeUnmount,nextTick} from 'vue';
import {getLearning,putLearning} from './learning-store';
import {registerLearningFlush} from './learning-flush';
import {boardWorkspace,createBoard,MAX_BOARDS,probabilityTemplate,type BlackboardMark as Mark,type BlackboardWorkspace,type BlackboardDocument,type DrawingBoard} from './blackboard-model';
import {orbitSketch} from './orbit-sketch';
import BoardBuddy from './BoardBuddy.vue'
import RoughMark from './RoughMark.vue';
import type {MontyHallSession} from './monty-hall';
const toolIcons:Record<string,any>={pen:Pencil,brush:Pencil,stroke:Pencil,eraser:Eraser,select:MousePointer2,text:Type,rectangle:RectangleHorizontal,ellipse:Circle,arrow:MoveUpRight};
const props=defineProps<{sectionId:string;compact?:boolean}>();
const workspace=ref<BlackboardWorkspace>(boardWorkspace(props.sectionId));
const board=computed(()=>workspace.value.boards.find(b=>b.id===workspace.value.activeId)!);
const marks=computed({get:()=>board.value.marks,set:(v:Mark[])=>board.value.marks=v});
const loaded=ref(false),tool=ref('pen'),color=ref('#ffffff'),thickness=ref(5),fontSize=ref(28),label=ref(''),selected=ref(''),status=ref(''),svg=ref<SVGSVGElement>(),upload=ref<HTMLInputElement>();
const colors=['#ffffff','#008aff','#000000','#FF809B','#A5DD78','#BFACFF'];
const nameInput=ref<HTMLInputElement>();
const settingsOpen=ref(false),renaming=ref(false);
const tools=[['select','选择 / 移动','V'],['pen','画笔','B'],['eraser','橡皮','E'],['text','文字','T'],['rectangle','矩形','R'],['ellipse','圆圈','O'],['arrow','箭头','A']];
const histories=new Map<string,{undo:DrawingBoard[];redo:DrawingBoard[]}>();
const tick=ref(0);
const history=computed(()=>{void tick.value;return histories.get(board.value.id)||{undo:[],redo:[]}});
const selectedMark=computed(()=>marks.value.find(m=>m.id===selected.value));
const sizeW=ref(1000),sizeH=ref(600),deleted=ref<DrawingBoard>();
const key='blackboard:'+props.sectionId;
let disposed=false,timer:ReturnType<typeof setTimeout>|undefined,active:Mark|undefined,drag:{x:number;y:number;dx:number;dy:number}|undefined;
function copy<T>(v:T):T{if(Array.isArray(v))return v.map(copy) as T;if(v&&typeof v==='object')return Object.fromEntries(Object.entries(v).map(([k,x])=>[k,copy(x)])) as T;return v;}
function checkpoint(){const h=histories.get(board.value.id)||{undo:[],redo:[]};h.undo.push(copy(board.value));if(h.undo.length>40)h.undo.shift();h.redo=[];histories.set(board.value.id,h);tick.value++;}
async function save(){clearTimeout(timer);if(!loaded.value)return;try{workspace.value.updatedAt=new Date().toISOString();await putLearning(key,workspace.value);status.value='已保存到本机';}catch{status.value='保存失败，画面仍保留；请重试或导出 PNG。';}}
function changed(){clearTimeout(timer);timer=setTimeout(()=>void save(),500);}
function switchBoard(id:string){active=undefined;drag=undefined;workspace.value.activeId=id;selected.value='';label.value='';sizeW.value=board.value.width;sizeH.value=board.value.height;changed();}
function fitNewBoard(document:DrawingBoard){
 const stage=svg.value?.parentElement;
 if(stage&&stage.clientWidth>0&&stage.clientHeight>0){
  document.height=Math.max(240,Math.min(1800,Math.round(document.width*stage.clientHeight/stage.clientWidth)));
 }
}
function documentNameInput(){const input=nameInput.value;input?.focus();input?.select();}
function addBoard(){if(workspace.value.boards.length>=MAX_BOARDS)return;const b=createBoard('小黑板 '+(workspace.value.boards.length+1));fitNewBoard(b);workspace.value.boards.push(b);switchBoard(b.id);}
function deleteBoard(){if(workspace.value.boards.length===1)return;deleted.value=copy(board.value);workspace.value.boards=workspace.value.boards.filter(b=>b.id!==board.value.id);switchBoard(workspace.value.boards[0].id);}
function restoreBoard(){if(!deleted.value||workspace.value.boards.length>=MAX_BOARDS)return;workspace.value.boards.push(deleted.value);switchBoard(deleted.value.id);deleted.value=undefined;}
function undoStep(){const h=history.value;if(!h.undo.length)return;h.redo.push(copy(board.value));Object.assign(board.value,h.undo.pop());selected.value='';tick.value++;changed();}
function redoStep(){const h=history.value;if(!h.redo.length)return;h.undo.push(copy(board.value));Object.assign(board.value,h.redo.pop());selected.value='';tick.value++;changed();}
function point(e:PointerEvent){const p=svg.value!.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const v=p.matrixTransform(svg.value!.getScreenCTM()!.inverse());return [Math.max(0,Math.min(board.value.width,v.x)),Math.max(0,Math.min(board.value.height,v.y))];}
function hit(e:PointerEvent){return document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-mark]')?.getAttribute('data-mark')||'';}
function erase(e:PointerEvent){const id=hit(e);if(id)marks.value=marks.value.filter(m=>m.id!==id);}
function choose(id:string){selected.value=id;const m=selectedMark.value;if(m){color.value=m.color;thickness.value=m.strokeWidth||5;fontSize.value=m.fontSize||28;label.value=m.kind==='text'?m.text||'':'';}}
function start(e:PointerEvent){
 if(e.button!==0||!loaded.value)return;e.preventDefault();svg.value!.focus({preventScroll:true});const [x,y]=point(e);
 if(tool.value==='select'){choose(hit(e));if(selectedMark.value){checkpoint();active=selectedMark.value;drag={x,y,dx:active.dx||0,dy:active.dy||0};}}
 else {if(marks.value.length>=300&&tool.value!=='eraser'){status.value='每块画板最多 300 个对象，请新建画板或导出。';return;}
 checkpoint();selected.value='';
 if(tool.value==='eraser')erase(e);
 else if(tool.value==='text'){addText(x,y,false);}
 else {marks.value.push({id:crypto.randomUUID(),kind:tool.value==='pen'?'stroke':'shape',shape:tool.value as Mark['shape'],x,y,width:0,height:0,seed:Math.floor(Math.random()*2147483646)+1,color:color.value,strokeWidth:thickness.value,points:[[x,y]]});active=marks.value.at(-1);}
 }svg.value!.setPointerCapture(e.pointerId);changed();
}
function move(e:PointerEvent){if(!svg.value?.hasPointerCapture(e.pointerId))return;const [x,y]=point(e);
 if(drag&&active){active.dx=drag.dx+x-drag.x;active.dy=drag.dy+y-drag.y;}
 else if(tool.value==='eraser')erase(e);
 else if(active?.kind==='shape'){active.width=x-active.x!;active.height=y-active.y!;}
 else if(active?.points&&active.points.length<4000)active.points.push([x,y]);changed();}
function end(e:PointerEvent){active=undefined;drag=undefined;if(svg.value?.hasPointerCapture(e.pointerId))svg.value.releasePointerCapture(e.pointerId);void save();}
function addText(x=60,y=70,remember=true){if(!label.value.trim()||marks.value.length>=300)return;if(remember)checkpoint();const m:Mark={id:crypto.randomUUID(),kind:'text',text:label.value.slice(0,2000),x,y,color:color.value,fontSize:fontSize.value};marks.value.push(m);selected.value=m.id;tool.value='select';changed();}
function editText(){if(selectedMark.value?.kind!=='text')return;checkpoint();selectedMark.value.text=label.value.slice(0,2000);selectedMark.value.fontSize=fontSize.value;changed();}
function styleSelection(){if(!selectedMark.value)return;checkpoint();Object.assign(selectedMark.value,{color:color.value,strokeWidth:thickness.value,fontSize:fontSize.value});changed();}
function removeSelected(){if(!selected.value)return;checkpoint();marks.value=marks.value.filter(m=>m.id!==selected.value);selected.value='';changed();}
function duplicate(){if(!selectedMark.value||marks.value.length>=300)return;checkpoint();const m=copy(selectedMark.value);m.id=crypto.randomUUID();m.dx=(m.dx||0)+20;m.dy=(m.dy||0)+20;marks.value.push(m);selected.value=m.id;changed();}
function layer(front:boolean){if(!selectedMark.value)return;checkpoint();const m=selectedMark.value;marks.value=marks.value.filter(v=>v.id!==m.id);front?marks.value.push(m):marks.value.unshift(m);changed();}
function addShape(){if(marks.value.length>=300)return;checkpoint();const m:Mark={id:crypto.randomUUID(),kind:'shape',shape:['rectangle','ellipse','arrow'].includes(tool.value)?tool.value as Mark['shape']:'rectangle',x:80,y:80,width:240,height:140,seed:123,color:color.value,strokeWidth:thickness.value};marks.value.push(m);selected.value=m.id;changed();}
async function scene(){const state=await getLearning<MontyHallSession|undefined>('lab:monty-hall',undefined);if(!state){status.value='请先完成一次选门。';return;}if(marks.value.length>=300)return;checkpoint();marks.value.push({id:crypto.randomUUID(),kind:'scene',color:'#D9B873',scene:copy(state)});changed();}
function resizeCanvas(){checkpoint();board.value.width=Math.round(Math.max(320,Math.min(2400,Number(sizeW.value)||1000)));board.value.height=Math.round(Math.max(240,Math.min(1800,Number(sizeH.value)||600)));sizeW.value=board.value.width;sizeH.value=board.value.height;changed();}
async function insertImage(e:Event){const input=e.target as HTMLInputElement,file=input.files?.[0];input.value='';if(!file)return;if(!/^image\/(png|jpeg|webp|gif)$/.test(file.type)||file.size>5*1024*1024){status.value='请选择 5 MB 以内的 PNG、JPEG、WebP 或 GIF 图片。';return;}
 const target=board.value;const url=URL.createObjectURL(file);try{const im=new Image();im.src=url;await im.decode();if(disposed)return;if(im.width*im.height>32_000_000)throw Error('图片像素过大');const c=document.createElement('canvas'),scale=Math.min(1,1600/Math.max(im.width,im.height));c.width=Math.round(im.width*scale);c.height=Math.round(im.height*scale);c.getContext('2d')!.drawImage(im,0,0,c.width,c.height);const src=c.toDataURL('image/png');if(src.length>8_000_000)throw Error('图片过大，请压缩后重试');if(target.id!==board.value.id||marks.value.length>=300)throw Error('画板已切换或对象已达上限，请重新插入');checkpoint();const ratio=Math.min(1,(target.width-80)/c.width,(target.height-80)/c.height);const m:Mark={id:crypto.randomUUID(),kind:'image',color:'#F7EEDB',src,x:40,y:40,width:c.width*ratio,height:c.height*ratio};marks.value.push(m);choose(m.id);tool.value='select';changed();}catch(e){status.value='图片未插入：'+String(e);}finally{URL.revokeObjectURL(url);}}
function scaleImage(factor:number){if(selectedMark.value?.kind!=='image')return;checkpoint();const m=selectedMark.value;m.width=Math.max(16,Math.min(2400,m.width!*factor));m.height=Math.max(16,Math.min(1800,m.height!*factor));changed();}
async function png(){await save();await nextTick();const clone=svg.value!.cloneNode(true) as SVGSVGElement;clone.querySelectorAll('[data-selection]').forEach(el=>el.remove());clone.setAttribute('width',String(board.value.width));clone.setAttribute('height',String(board.value.height));const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)],{type:'image/svg+xml'}));try{const im=new Image();im.src=url;await im.decode();const c=document.createElement('canvas');c.width=board.value.width;c.height=board.value.height;c.getContext('2d')!.drawImage(im,0,0);const a=document.createElement('a');a.href=c.toDataURL('image/png');a.download='PLEX-'+board.value.name.replace(/[\\/:*?"<>|]/g,'-')+'.png';a.click();}catch(e){status.value='导出失败：'+String(e);}finally{URL.revokeObjectURL(url);}}
function keyboard(e:KeyboardEvent){if((e.target as HTMLElement).closest('input,textarea,select,[contenteditable=true]'))return;if(e.ctrlKey||e.metaKey){if(e.key.toLowerCase()==='z'){e.preventDefault();e.stopPropagation();e.shiftKey?redoStep():undoStep();}return;}if(e.altKey)return;if(/^[1-6]$/.test(e.key)){color.value=colors[Number(e.key)-1];styleSelection();}else if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();removeSelected();}else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)&&selectedMark.value){e.preventDefault();checkpoint();const m=selectedMark.value,d=e.shiftKey?10:1;m.dx=(m.dx||0)+(e.key==='ArrowLeft'?-d:e.key==='ArrowRight'?d:0);m.dy=(m.dy||0)+(e.key==='ArrowUp'?-d:e.key==='ArrowDown'?d:0);changed();}else{const t=tools.find(t=>t[2].toLowerCase()===e.key.toLowerCase());if(t){tool.value=t[0];e.preventDefault();}}e.stopPropagation();}
function insertOrbits(){if(marks.value.length>255)return;checkpoint();marks.value.push(...orbitSketch(board.value));changed();}
function template(){if(marks.value.length>294)return;checkpoint();marks.value.push(...probabilityTemplate().map(m=>({...m,id:crypto.randomUUID()})));changed();}
onMounted(async()=>{const old=await getLearning<BlackboardWorkspace|BlackboardDocument|undefined>(key,undefined);if(disposed)return;workspace.value=boardWorkspace(props.sectionId,old);if(!old){fitNewBoard(board.value);board.value.marks=orbitSketch(board.value);}sizeW.value=board.value.width;sizeH.value=board.value.height;loaded.value=true;});
const unregister=registerLearningFlush(save);onBeforeUnmount(()=>{disposed=true;unregister();void save();});
</script>
<template>
<section class="blackboard-panel paint-panel" @keydown="keyboard" aria-label="绘画工具与画布">
 <Teleport to="#board-header-actions" :disabled="compact">
  <div class="board-command-bar">
   <select v-if="!renaming" aria-label="画板" :value="workspace.activeId" @change="switchBoard(($event.target as HTMLSelectElement).value)"><option v-for="b in workspace.boards" :value="b.id" :key="b.id">{{b.name}}</option></select>
   <input v-else ref="nameInput" aria-label="画板名称" :value="board.name" maxlength="40" @keydown.enter="($event.target as HTMLInputElement).blur()" @keydown.esc="renaming=false" @blur="board.name=($event.target as HTMLInputElement).value.trim()||board.name;renaming=false;changed()"/>
   <button aria-label="新建画板" title="新建画板" :disabled="!loaded||workspace.boards.length>=MAX_BOARDS" @click="addBoard"><Plus/></button>
   <button aria-label="重命名画板" title="重命名画板" @click="renaming=true;nextTick(()=>documentNameInput())"><Pencil/></button>
   <template v-if="compact"><button @click="upload?.click()" aria-label="插入图片" title="插入图片"><ImagePlus :size="20" aria-hidden="true"/></button><input ref="upload" hidden type="file" accept="image/png,image/jpeg,image/webp,image/gif" @change="insertImage"/><button @click="png" aria-label="导出 PNG" title="导出 PNG"><Download :size="20" aria-hidden="true"/></button></template>
  </div>
 </Teleport>
 <div class="board-workspace">
 <div class="paint-tools board-rail" :aria-orientation="compact ? 'horizontal' : 'vertical'" role="toolbar" aria-label="画图工具"><button v-for="[id,name,key] in tools" :key="id" :aria-pressed="tool===id" :aria-label="name" :title="name+' ('+key+')'" @click="tool=id"><component :is="toolIcons[id]||Pencil" :size="20" aria-hidden="true"/></button><button :disabled="!history.undo.length" @click="undoStep" aria-label="撤销" title="撤销"><Undo2 :size="20" aria-hidden="true"/></button><button :disabled="!history.redo.length" @click="redoStep" aria-label="重做" title="重做"><Redo2 :size="20" aria-hidden="true"/></button><template v-if="!compact"><button @click="upload?.click()" aria-label="插入图片" title="插入图片"><ImagePlus :size="20" aria-hidden="true"/></button><input ref="upload" hidden type="file" accept="image/png,image/jpeg,image/webp,image/gif" @change="insertImage"/><button @click="png" aria-label="导出 PNG" title="导出 PNG"><Download :size="20" aria-hidden="true"/></button></template></div>
 <aside class="board-properties" aria-label="画笔属性"><div class="paint-tools"><button v-for="(c,i) in colors.slice(0,3)" :key="c" class="paint-color" :style="{background:c}" :aria-label="'颜色 '+(i+1)" :aria-pressed="color===c" @click="color=c;styleSelection()"></button>
 <div class="pen-weights"><button v-for="n in [2,5,10,16]" :key="n" :aria-label="'线宽 '+n" :aria-pressed="thickness===n" @click="thickness=n;styleSelection()"><i :style="{width:(4+n)+'px',height:(4+n)+'px'}"/></button></div>
 <button class="board-settings-trigger" aria-label="画板设置" title="画板设置" :aria-expanded="settingsOpen" @click="settingsOpen=!settingsOpen"><SlidersHorizontal :size="18"/></button></div>
 <div v-if="tool==='text'||selectedMark?.kind==='text'" class="paint-text"><textarea v-model="label" aria-label="板书文字" maxlength="2000" placeholder="输入文字，点击添加；选择工具可拖动文字框"/><button @click="addText()">添加文字</button><button v-if="selectedMark?.kind==='text'" @click="editText">更新文字</button></div>
 <div v-if="selectedMark" class="paint-tools"><span>已选中{{selectedMark.kind==='text'?'文字':selectedMark.kind==='image'?'图片':'对象'}} · 可拖动 / 方向键微调</span><button @click="duplicate">复制对象</button><button @click="removeSelected">删除对象</button><button @click="layer(true)">置顶</button><button @click="layer(false)">置底</button><button v-if="selectedMark.kind==='image'" @click="scaleImage(1.2)">放大图片</button><button v-if="selectedMark.kind==='image'" @click="scaleImage(1/1.2)">缩小图片</button></div>
 </aside>
 <div class="paint-stage" :style="{'--sheet-ratio':board.width/board.height}"><svg ref="svg" class="blackboard-canvas" xmlns="http://www.w3.org/2000/svg" :viewBox="`0 0 ${board.width} ${board.height}`" tabindex="0" role="img" aria-label="小黑板画布，选择工具可以拖动对象" @pointerdown="start" @pointermove="move" @pointerup="end" @pointercancel="end">
 <rect :width="board.width" :height="board.height" :fill="board.background"/>
 <g v-for="m in marks" :key="m.id" :data-mark="m.id" :transform="`translate(${m.dx||0} ${m.dy||0})`">
 <rect v-if="m.kind==='text'" :x="m.x" :y="(m.y||0)-(m.fontSize||28)" :width="Math.max(24,...(m.text||'').split('\n').map(line=>line.length*(m.fontSize||28)))" :height="(m.fontSize||28)*1.35*(m.text||'').split('\n').length" fill="transparent" pointer-events="all"/>
 <RoughMark v-if="m.kind==='shape'" :mark="m"/>
 <circle v-if="m.kind==='stroke'&&m.points?.length===1" :cx="m.points[0][0]" :cy="m.points[0][1]" :r="(m.strokeWidth||5)/2" :fill="m.color"/>
 <polyline v-if="m.kind==='stroke'" :points="m.points?.map(p=>p.join(',')).join(' ')" :stroke="m.color" :stroke-width="m.strokeWidth||5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
 <text v-if="m.kind==='text'" :x="m.x" :y="m.y" :fill="m.color" font-family="sans-serif" :font-size="m.fontSize||28"><tspan v-for="(line,i) in m.text?.split('\n')" :key="i" :x="m.x" :dy="i?(m.fontSize||28)*1.35:0">{{line||' '}}</tspan></text>
 <image v-if="m.kind==='image'" :href="m.src" :x="m.x" :y="m.y" :width="m.width" :height="m.height" preserveAspectRatio="xMidYMid meet"/>
 <g v-if="m.kind==='scene'&&m.scene" font-family="sans-serif" text-anchor="middle"><g v-for="d in [0,1,2]" :key="d"><rect :x="90+d*300" y="200" width="220" height="230" rx="15" fill="#131315" :stroke="m.scene.first===d?'#D9B873':'#4F8D86'" stroke-width="4"/><text :x="200+d*300" y="270" fill="#F7EEDB" font-size="26">{{d+1}} 号舱门</text><text :x="200+d*300" y="350" fill="#D9B873" font-size="28">{{m.scene.step===3&&m.scene.prize===d?'能源核心':m.scene.step>=2&&m.scene.opened===d?'空舱':'尚未揭晓'}}</text></g></g>
 <rect v-if="m.id===selected" data-selection :x="(m.x||0)-5" :y="(m.y||0)-(m.kind==='text'?(m.fontSize||28):0)-5" :width="Math.max(24,Math.abs(m.width||((m.text?.length||3)*(m.fontSize||28))))" :height="Math.max(24,Math.abs(m.height||(m.fontSize||28)*1.5))" fill="none" stroke="#64DCE4" stroke-width="2" stroke-dasharray="6 4" pointer-events="none"/>
 </g></svg><BoardBuddy :compact="compact"/></div></div>
 <section v-if="settingsOpen" class="paint-options" aria-label="画板设置"><div class="board-options-head"><strong>画板设置</strong><button aria-label="关闭设置" @click="settingsOpen=false">×</button></div><div class="paint-tools"><button v-for="(c,i) in colors" :key="c" class="paint-color" :style="{background:c}" :aria-label="'颜色 '+(i+1)" :aria-pressed="color===c" :title="'颜色快捷键 '+(i+1)" @click="color=c;styleSelection()">{{i+1}}</button><label>自选色<input v-model="color" type="color" @change="styleSelection"/></label><label>粗细<input v-model.number="thickness" type="range" min="1" max="40" @change="styleSelection"/>{{thickness}}</label><label>字号<input v-model.number="fontSize" type="number" min="12" max="120" @change="fontSize=Math.max(12,Math.min(120,fontSize||28));styleSelection()"/></label><button @click="checkpoint();marks=[];selected='';changed()" aria-label="清空" title="清空"><Trash2 :size="20" aria-hidden="true"/></button><button :disabled="workspace.boards.length===1" @click="deleteBoard">删除画板</button><button v-if="deleted" @click="restoreBoard">恢复已删画板</button><button @click="insertOrbits">插入星轨示例</button></div><div class="paint-tools"><label>宽<input v-model.number="sizeW" type="number" min="320" max="2400"/></label><label>高<input v-model.number="sizeH" type="number" min="240" max="1800"/></label><button @click="resizeCanvas">应用画布尺寸</button><label>底色<input v-model="board.background" type="color" @change="changed"/></label><button v-if="!compact" @click="template">插入概率分组模板</button><button v-if="!compact" @click="scene">插入三门状态图</button><button @click="addShape">添加所选图形</button></div><p v-if="!compact">1–6 换色 · B 画笔 · V 选择移动 · E 橡皮 · T 文字 · R 矩形 · O 圆圈 · A 箭头 · Ctrl/⌘ Z 撤销 · Ctrl/⌘ Shift Z 重做 · Delete 删除选中对象。改变画布尺寸不删除已有内容，恢复原尺寸即可重新查看。</p></section>
 <p v-if="status && status!=='已保存到本机'" class="paint-status" role="status">{{status}} <button v-if="status.includes('失败')" @click="save">重试保存</button></p>
</section>
</template>
<style>
.paint-panel .paint-stage{position:relative}
.paint-panel{display:flex;flex-direction:column;gap:10px;min-height:0;color:#e2f3f8;padding:12px}.paint-boards,.paint-tools{display:flex;flex-wrap:wrap;align-items:center;gap:6px}.paint-panel button,.paint-panel input,.paint-panel select,.paint-panel textarea{font:inherit;font-size:13px;background:#132c40;color:#eef9ff;border:1px solid #54778e;border-radius:5px;padding:6px 9px;max-width:100%}.paint-tools[role=toolbar] button{min-width:44px;min-height:44px;display:inline-flex;align-items:center;justify-content:center}.paint-panel button:disabled{opacity:.5}.paint-panel button[aria-pressed=true]{outline:2px solid #77d9ee;outline-offset:1px}.paint-panel label{display:inline-flex;align-items:center;gap:6px;font-size:12px}.paint-boards input{width:120px}.paint-panel input[type=number]{width:74px}.paint-panel input[type=range]{width:90px;padding:0}.paint-panel input[type=color]{width:36px;height:30px;padding:2px}.paint-panel .paint-color{width:30px;height:30px;padding:0;color:#102333;border:2px solid transparent;font-weight:800}.paint-text{display:flex;gap:8px;align-items:center}.paint-text textarea{flex:1;min-width:0;resize:vertical;min-height:54px}.paint-stage{overflow:auto;flex:1;min-height:240px;background:#0a1621;border:1px solid #54778e;border-radius:6px}.paint-panel .blackboard-canvas{display:block;width:100%;height:auto;min-height:240px;touch-action:none;user-select:none;border:0}.paint-options{font-size:12px}.paint-options summary{cursor:pointer}.paint-options p{line-height:1.7}.paint-status{font-size:12px;margin:0;color:#b3cbd6}.paint-panel :focus-visible{outline:2px solid #ffe48f;outline-offset:2px}
</style>
<style>
.board-window.floating-tool-window {background:#080c13;border:1px solid #8895a8;border-radius:3px}
.board-window .floating-tool-title {padding:5px 12px;background:#090c13;border-bottom:1px solid #44516a}
.board-window .floating-tool-title small {display:none}
.board-window .floating-tool-title div {flex:1}
.board-window .floating-tool-body {padding:0;overflow:hidden}
.board-window .paint-panel {display:grid;grid-template-rows:auto minmax(0,1fr) auto auto;gap:0;height:100%;min-height:0;padding:0;box-sizing:border-box;background:#090d14;color:#f3f6fc}
.board-window .paint-boards {padding:5px 12px;flex-wrap:nowrap;overflow-x:auto;white-space:nowrap;border-bottom:1px solid #354050}
.board-window .board-workspace {display:grid;grid-template-columns:48px 64px minmax(0,1fr);min-height:0;overflow:hidden}
.board-window .board-rail,.board-window .board-properties {min-height:0;overflow-y:auto;scrollbar-width:thin;border-right:1px solid #354050;padding:3px;box-sizing:border-box}
.board-window .board-rail {display:flex;flex-direction:column;flex-wrap:nowrap;align-items:stretch;gap:2px}
.board-window .board-rail button {flex:none;min-width:0;min-height:35px;border:0;background:transparent;border-radius:0;padding:5px}
.board-window .board-rail button[aria-pressed=true] {background:#1466ea;outline:none}
.board-window .board-properties .paint-tools,.board-window .board-properties label,.board-window .paint-text {display:flex;flex-direction:column;align-items:center;gap:6px}
.board-window .board-properties :is(input,textarea,button){max-width:100%;box-sizing:border-box}
.board-window .board-properties input[type=range]{width:50px}
.board-window .board-properties .paint-color {font-size:0;width:27px;height:27px;border-radius:3px}
.board-window .paint-stage {min-height:0;min-width:0;display:grid;place-items:center;container-type:size;background:#13161b;border:0;border-radius:0;overflow:hidden}
.board-window .paint-stage .blackboard-canvas {width:min(100cqw,calc(100cqh * var(--sheet-ratio)));height:auto;aspect-ratio:var(--sheet-ratio);min-height:0}
.board-window .paint-options {padding:4px 12px;overflow:auto;max-height:25vh}
.board-window .paint-status:not(:empty){padding:2px 12px}
@media(max-width:700px){
 .board-window .board-workspace {grid-template-columns:42px 48px minmax(0,1fr)}
 .board-window .board-properties input[type=range]{width:38px}
 .board-window .paint-boards{padding-inline:6px}
}
</style>
<style>
.board-window.floating-tool-window{container-type:inline-size;color:#fff;border:1px solid #eee;border-radius:0;background:#000;box-shadow:0 0 0 3px #050505,0 12px 50px #0009}
.board-window .floating-tool-title{position:relative;height:clamp(46px,6cqw,62px);box-sizing:border-box;padding:4px 18px 4px 30px;background:#030303;border:0;gap:14px}
.board-window .floating-tool-title:before{content:"";position:absolute;pointer-events:none;inset:0;background:linear-gradient(134deg,transparent 18px,#008aff 18px 24px,transparent 24px) top left/60px 40px no-repeat}
.board-window .floating-tool-title:after{content:"";position:absolute;bottom:0;left:0;right:0;height:8px;background:#eee;clip-path:polygon(0 85%,39% 85%,40% 0,100% 0,100% 14%,40.1% 14%,39.1% 100%,0 100%);pointer-events:none}
.board-window .floating-tool-title>div{flex:none;padding-right:16px;border-right:1px solid #777}
.board-window .floating-tool-title strong{color:white;font-size:clamp(16px,2cqw,24px);font-weight:900}
#board-header-actions{flex:1;min-width:0}
#board-header-actions .board-command-bar{display:flex;flex-direction:row;align-items:center;gap:8px}
.board-window .board-command-bar :is(button,input,select),.board-window .floating-tool-title>button{background:black;border:1px solid #bbb;color:#fff;border-radius:2px}
.board-command-bar :is(select,input){box-sizing:border-box;width:clamp(92px,16cqw,200px);font:700 15px/1.3 sans-serif;height:36px;padding:3px 9px}
.board-window .board-command-bar button{height:36px;width:38px;display:grid;place-items:center}
.board-window .board-command-bar svg{width:21px}
.board-window .floating-tool-title>button{border:0}
.board-window .paint-panel{position:relative;display:flex;min-height:0;background:#000;padding:0}
.board-window .board-workspace{flex:1;grid-template-columns:clamp(48px,6.3cqw,94px) clamp(40px,4.5cqw,66px) minmax(0,1fr)}
.board-window :is(.board-rail,.board-properties){background:#000;border-right:1px solid #aaa;color:white;padding:4px 3px}
.board-window .board-rail{gap:0}
.board-window .board-rail button{display:grid;place-items:center;flex:1;min-height:32px;max-height:82px;color:white;padding:3px;box-shadow:none}
.board-window .board-rail button svg{width:clamp(21px,2.4cqw,36px);height:auto;stroke-width:1.65}
.board-window .board-rail button[aria-pressed=true]{background:#008aff;clip-path:polygon(10% 0,90% 0,100% 13%,100% 88%,90% 100%,10% 100%,0 87%,0 13%)}
.board-window .board-rail button:nth-child(5),.board-window .board-rail button:nth-child(8),.board-window .board-rail button:nth-child(10){border-top:1px solid #444}
.board-window .board-properties>.paint-tools{padding-top:min(2.5cqw,30px);gap:10px}
.board-window .board-properties .paint-color{width:clamp(24px,2.6cqw,37px);height:clamp(24px,2.6cqw,37px);border:1px solid white;box-shadow:inset 0 0 0 2px black}
.board-window .board-properties button[aria-pressed=true]{outline:2px solid #008aff;outline-offset:1px}
.board-window .pen-weights{display:grid;gap:6px;border-top:1px solid #555;padding-top:14px;margin-top:12px}
.board-window .pen-weights button,.board-window .board-settings-trigger{display:grid;place-items:center;width:clamp(26px,3cqw,42px);height:clamp(28px,3cqw,42px);padding:0;background:black;border:0}
.pen-weights i{display:block;border-radius:50%;background:white}
.board-window .paint-stage{background:#000}
.board-window .paint-options,.board-window .board-properties :is(.paint-text,.paint-tools:has(>span)){position:absolute;z-index:3;left:clamp(92px,11cqw,165px);top:8px;width:min(260px,55%);max-height:85%;overflow:auto;padding:12px;background:#090a0d;border:1px solid #999}
.board-window .board-properties .paint-tools:has(>span){top:auto;bottom:8px}
.board-options-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px}
.board-window .paint-status{position:absolute;bottom:6px;right:12px;background:#111}
@container(max-width:540px){.board-window .floating-tool-title{padding:3px 6px 3px 14px;gap:6px}.board-window .floating-tool-title>div{padding-right:6px}.board-window .floating-tool-title>button[aria-pressed]{display:none}.board-window .board-command-bar button{width:30px}.board-window .board-workspace{grid-template-columns:44px 38px minmax(0,1fr)}}
</style>
